import type {
  BridgeRequest,
  BridgeResponse,
  NativeToWebEvent,
  NativeToWebEventMap,
  WebToNativeAction,
  WebToNativeActionMap,
  WebViewPlatform,
} from "./types";

type EventListener<T = unknown> = (payload: T) => void;

interface PendingRequest {
  resolve: (value: unknown) => void;
  reject: (reason?: unknown) => void;
  timer: ReturnType<typeof setTimeout>;
}

const DEFAULT_TIMEOUT_MS = 8000;
const FLUTTER_HANDLER_NAME = "AppBridge";

/**
 * Universal WebView Bridge supporting:
 * 1. Flutter (`flutter_inappwebview` via `callHandler` & `webview_flutter` via `FlutterBridge.postMessage`)
 * 2. React Native (`react-native-webview` via `ReactNativeWebView.postMessage`)
 * 3. Browser fallback (Mock responder for local Next.js development outside native app)
 */
class UniversalWebViewBridge {
  private pendingRequests = new Map<string, PendingRequest>();
  private eventListeners = new Map<string, Set<EventListener>>();
  private logHistory: Array<{
    logId: string;
    direction: "OUT" | "IN";
    timestamp: number;
    payload: BridgeRequest | BridgeResponse;
  }> = [];
  private historySubscribers = new Set<() => void>();
  private initialized = false;

  constructor() {
    if (typeof window !== "undefined") {
      this.init();
    }
  }

  public init(): void {
    if (this.initialized || typeof window === "undefined") return;
    this.initialized = true;

    // 1. Direct global callback for Native -> Web (works reliably across Flutter & RN evaluateJavascript)
    window.__WEBVIEW_BRIDGE_DISPATCH__ = (rawMessage: string | BridgeResponse) => {
      this.handleIncomingMessage(rawMessage);
    };

    // 2. Standard window/document message listeners (React Native iOS & Android compatibility)
    const onMessage = (event: MessageEvent) => {
      if (!event.data) return;
      this.handleIncomingMessage(event.data);
    };

    window.addEventListener("message", onMessage);
    document.addEventListener("message", onMessage as EventListenerOrEventListenerObject);
  }

  /**
   * Detect current hosting platform dynamically
   */
  public detectPlatform(): WebViewPlatform {
    if (typeof window === "undefined") return "web";
    if (window.ReactNativeWebView && typeof window.ReactNativeWebView.postMessage === "function") {
      return "react-native";
    }
    if (
      window.flutter_inappwebview &&
      typeof window.flutter_inappwebview.callHandler === "function"
    ) {
      return "flutter-inappwebview";
    }
    if (window.FlutterBridge && typeof window.FlutterBridge.postMessage === "function") {
      return "flutter-channel";
    }
    return "web";
  }

  public isNativeWebView(): boolean {
    return this.detectPlatform() !== "web";
  }

  /**
   * Send a typed request to Native and await a Promise response
   */
  public async request<K extends WebToNativeAction>(
    action: K,
    payload?: WebToNativeActionMap[K]["request"],
    options?: { timeoutMs?: number },
  ): Promise<WebToNativeActionMap[K]["response"]> {
    this.init();

    const id =
      typeof crypto !== "undefined" && "randomUUID" in crypto
        ? crypto.randomUUID()
        : `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;

    const message: BridgeRequest<K, WebToNativeActionMap[K]["request"]> = {
      id,
      action,
      payload,
      timestamp: Date.now(),
    };

    this.recordLog("OUT", message);
    const platform = this.detectPlatform();

    // Case 1: Flutter InAppWebView supports direct Promise return from callHandler
    if (platform === "flutter-inappwebview" && window.flutter_inappwebview) {
      const rawResult = await window.flutter_inappwebview.callHandler(
        FLUTTER_HANDLER_NAME,
        message,
      );
      const parsed = this.parseMessage(rawResult);
      if (parsed) {
        this.recordLog("IN", parsed);
        if (!parsed.success) {
          throw new Error(parsed.error?.message ?? `Native action ${String(action)} failed`);
        }
        return parsed.data as WebToNativeActionMap[K]["response"];
      }
      return rawResult as WebToNativeActionMap[K]["response"];
    }

    // Case 2: React Native WebView or Flutter JavascriptChannel (Async event response)
    const timeoutMs = options?.timeoutMs ?? DEFAULT_TIMEOUT_MS;

    return new Promise<WebToNativeActionMap[K]["response"]>((resolve, reject) => {
      const timer = setTimeout(() => {
        this.pendingRequests.delete(id);
        reject(new Error(`[WebViewBridge] Timeout after ${timeoutMs}ms for action "${action}"`));
      }, timeoutMs);

      this.pendingRequests.set(id, {
        resolve: resolve as (value: unknown) => void,
        reject,
        timer,
      });

      const serialized = JSON.stringify(message);

      if (platform === "react-native" && window.ReactNativeWebView) {
        window.ReactNativeWebView.postMessage(serialized);
        return;
      }

      if (platform === "flutter-channel" && window.FlutterBridge) {
        window.FlutterBridge.postMessage(serialized);
        return;
      }

      // Case 3: Pure Web Browser development fallback (Simulates Native response)
      this.simulateWebFallbackResponse(message);
    });
  }

  /**
   * Fire-and-forget message to Native without waiting for a response
   */
  public notify<K extends WebToNativeAction>(
    action: K,
    payload?: WebToNativeActionMap[K]["request"],
  ): void {
    this.request(action, payload, { timeoutMs: 2000 }).catch(() => {
      // Ignore timeout on fire-and-forget notification
    });
  }

  /**
   * Subscribe to Native -> Web push events
   */
  public subscribe<E extends NativeToWebEvent>(
    event: E,
    listener: EventListener<NativeToWebEventMap[E]>,
  ): () => void {
    this.init();
    const key = String(event);
    const set = this.eventListeners.get(key) ?? new Set();
    set.add(listener as EventListener);
    this.eventListeners.set(key, set);

    return () => {
      const currentSet = this.eventListeners.get(key);
      if (!currentSet) return;
      currentSet.delete(listener as EventListener);
    };
  }

  /**
   * Inspect communication history (for debugging dashboard)
   */
  public getLogHistory() {
    return this.logHistory;
  }

  public clearLogHistory() {
    this.logHistory = [];
    this.notifyHistorySubscribers();
  }

  public onHistoryChange(callback: () => void): () => void {
    this.historySubscribers.add(callback);
    return () => {
      this.historySubscribers.delete(callback);
    };
  }

  private handleIncomingMessage(raw: unknown): void {
    const parsed = this.parseMessage(raw);
    if (!parsed) return;

    this.recordLog("IN", parsed);

    // 1. Check if it resolves a pending request
    if (parsed.id && this.pendingRequests.has(parsed.id)) {
      const pending = this.pendingRequests.get(parsed.id);
      if (pending) {
        clearTimeout(pending.timer);
        this.pendingRequests.delete(parsed.id);
        if (parsed.success) {
          pending.resolve(parsed.data);
        } else {
          pending.reject(
            new Error(parsed.error?.message ?? `Native bridge error (${parsed.error?.code})`),
          );
        }
      }
      return;
    }

    // 2. Otherwise dispatch as a Native -> Web event
    if (parsed.action) {
      const listeners = this.eventListeners.get(parsed.action);
      if (listeners) {
        for (const listener of listeners) {
          listener(parsed.data);
        }
      }
    }
  }

  private parseMessage(raw: unknown): BridgeResponse | null {
    if (!raw) return null;
    if (typeof raw === "string") {
      try {
        const obj = JSON.parse(raw);
        if (obj && typeof obj === "object" && ("id" in obj || "action" in obj)) {
          // Ignore React DevTools or Next.js HMR messages
          if ("source" in obj && typeof obj.source === "string") return null;
          return obj as BridgeResponse;
        }
      } catch {
        return null;
      }
      return null;
    }

    if (typeof raw === "object" && ("id" in raw || "action" in raw)) {
      if ("source" in raw) return null;
      return raw as BridgeResponse;
    }

    return null;
  }

  private simulateWebFallbackResponse(request: BridgeRequest): void {
    setTimeout(() => {
      let mockData: unknown = { ok: true };

      switch (request.action as WebToNativeAction) {
        case "DEVICE:GET_INFO":
          mockData = {
            platform: "web",
            osVersion: typeof navigator !== "undefined" ? navigator.userAgent : "Browser",
            appVersion: "0.1.0-web-mock",
            deviceModel: "Browser Dev Simulator",
          };
          break;
        case "AUTH:GET_TOKEN":
          mockData = {
            accessToken: "mock-jwt-token-from-web-fallback",
            refreshToken: "mock-refresh-token",
          };
          break;
        case "UI:HAPTIC_FEEDBACK":
          mockData = { triggered: true };
          break;
        case "UI:SHOW_TOAST":
          mockData = { shown: true };
          break;
        case "NAVIGATION:CLOSE_WEBVIEW":
          mockData = { closed: true };
          break;
        case "SHARE:NATIVE_SHARE":
          mockData = { shared: true };
          break;
      }

      this.handleIncomingMessage({
        id: request.id,
        action: request.action,
        success: true,
        data: mockData,
        timestamp: Date.now(),
      });
    }, 150);
  }

  private recordLog(direction: "OUT" | "IN", payload: BridgeRequest | BridgeResponse) {
    const logId = `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
    this.logHistory = [
      { logId, direction, timestamp: Date.now(), payload },
      ...this.logHistory.slice(0, 49),
    ];
    this.notifyHistorySubscribers();
  }

  private notifyHistorySubscribers() {
    for (const sub of this.historySubscribers) {
      sub();
    }
  }
}

export const webViewBridge = new UniversalWebViewBridge();
