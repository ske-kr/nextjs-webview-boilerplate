"use client";

import { useCallback, useEffect, useState } from "react";
import { webViewBridge } from "./bridge";
import type {
  NativeToWebEvent,
  NativeToWebEventMap,
  WebToNativeAction,
  WebToNativeActionMap,
  WebViewPlatform,
} from "./types";

/**
 * React Hook for interacting with the Universal WebView Bridge
 */
export function useWebViewBridge() {
  const [platform, setPlatform] = useState<WebViewPlatform>("web");
  const [logs, setLogs] = useState(() => webViewBridge.getLogHistory());

  useEffect(() => {
    setPlatform(webViewBridge.detectPlatform());
    setLogs(webViewBridge.getLogHistory());

    return webViewBridge.onHistoryChange(() => {
      setLogs([...webViewBridge.getLogHistory()]);
    });
  }, []);

  const request = useCallback(
    async <K extends WebToNativeAction>(
      action: K,
      payload?: WebToNativeActionMap[K]["request"],
    ): Promise<WebToNativeActionMap[K]["response"]> => {
      return webViewBridge.request(action, payload);
    },
    [],
  );

  const notify = useCallback(
    <K extends WebToNativeAction>(
      action: K,
      payload?: WebToNativeActionMap[K]["request"],
    ): void => {
      webViewBridge.notify(action, payload);
    },
    [],
  );

  const clearLogs = useCallback(() => {
    webViewBridge.clearLogHistory();
  }, []);

  return {
    platform,
    isNative: platform !== "web",
    request,
    notify,
    logs,
    clearLogs,
  };
}

/**
 * React Hook for subscribing to Native -> Web push events
 */
export function useNativeEvent<E extends NativeToWebEvent>(
  event: E,
  handler: (payload: NativeToWebEventMap[E]) => void,
) {
  useEffect(() => {
    const unsubscribe = webViewBridge.subscribe(event, handler);
    return unsubscribe;
  }, [event, handler]);
}
