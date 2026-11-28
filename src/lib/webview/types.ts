/**
 * Supported Native WebView Environments
 */
export type WebViewPlatform = "react-native" | "flutter-inappwebview" | "flutter-channel" | "web";

/**
 * Standard Request Envelope sent from Web -> Native
 */
export interface BridgeRequest<TAction extends string = string, TPayload = unknown> {
  id: string;
  action: TAction;
  payload?: TPayload;
  timestamp: number;
}

/**
 * Standard Response/Event Envelope sent from Native -> Web
 */
export interface BridgeResponse<TResult = unknown> {
  /** Matches BridgeRequest.id for request-response pairs */
  id?: string;
  /** Event or Action name when Native initiates an event to Web */
  action?: string;
  success: boolean;
  data?: TResult;
  error?: {
    code: string;
    message: string;
  };
  timestamp?: number;
}

/**
 * Contract for Web -> Native Actions (Request & Response types)
 * Extend this interface as your app adds new native capabilities.
 */
export interface WebToNativeActionMap {
  "DEVICE:GET_INFO": {
    request: undefined;
    response: {
      platform: "ios" | "android" | "web";
      osVersion: string;
      appVersion: string;
      deviceModel: string;
    };
  };
  "AUTH:GET_TOKEN": {
    request: undefined;
    response: {
      accessToken: string | null;
      refreshToken?: string | null;
    };
  };
  "UI:HAPTIC_FEEDBACK": {
    request: {
      type: "light" | "medium" | "heavy" | "success" | "warning" | "error";
    };
    response: {
      triggered: boolean;
    };
  };
  "UI:SHOW_TOAST": {
    request: {
      message: string;
      duration?: "short" | "long";
    };
    response: {
      shown: boolean;
    };
  };
  "NAVIGATION:CLOSE_WEBVIEW": {
    request: {
      reason?: string;
    };
    response: {
      closed: boolean;
    };
  };
  "SHARE:NATIVE_SHARE": {
    request: {
      title: string;
      text?: string;
      url?: string;
    };
    response: {
      shared: boolean;
    };
  };
}

/**
 * Contract for Native -> Web Push Events
 */
export interface NativeToWebEventMap {
  "LIFECYCLE:APP_STATE_CHANGE": {
    state: "active" | "background" | "inactive";
  };
  "AUTH:TOKEN_UPDATED": {
    accessToken: string | null;
  };
  "NAVIGATION:BACK_PRESSED": {
    canGoBackInWeb: boolean;
  };
  "PUSH:NOTIFICATION_RECEIVED": {
    title: string;
    body: string;
    data?: Record<string, unknown>;
  };
}

export type WebToNativeAction = keyof WebToNativeActionMap;
export type NativeToWebEvent = keyof NativeToWebEventMap;

declare global {
  interface Window {
    /** React Native WebView injected global */
    ReactNativeWebView?: {
      postMessage: (message: string) => void;
    };
    /** Flutter InAppWebView injected global */
    flutter_inappwebview?: {
      callHandler: (handlerName: string, ...args: unknown[]) => Promise<unknown>;
    };
    /** Flutter webview_flutter JavascriptChannel default name */
    FlutterBridge?: {
      postMessage: (message: string) => void;
    };
    /** Global entry point that Native can call directly to dispatch responses/events to Web */
    __WEBVIEW_BRIDGE_DISPATCH__?: (rawMessage: string | BridgeResponse) => void;
  }
}
