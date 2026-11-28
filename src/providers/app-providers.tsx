"use client";

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { type ReactNode, useEffect, useState } from "react";
import { useNativeEvent, webViewBridge } from "@/lib/webview";
import { useAppStore } from "@/store/use-app-store";

export function AppProviders({ children }: { children: ReactNode }) {
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            staleTime: 60 * 1000,
            retry: 1,
            refetchOnWindowFocus: false,
          },
        },
      }),
  );

  const setPlatform = useAppStore((s) => s.setPlatform);
  const setAccessToken = useAppStore((s) => s.setAccessToken);
  const setAppLifecycleState = useAppStore((s) => s.setAppLifecycleState);

  useEffect(() => {
    setPlatform(webViewBridge.detectPlatform());
  }, [setPlatform]);

  // Listen to Native -> Web push events globally
  useNativeEvent("AUTH:TOKEN_UPDATED", ({ accessToken }) => {
    setAccessToken(accessToken);
  });

  useNativeEvent("LIFECYCLE:APP_STATE_CHANGE", ({ state }) => {
    setAppLifecycleState(state);
  });

  return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>;
}
