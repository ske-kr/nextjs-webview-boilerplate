import { create } from "zustand";
import type { WebViewPlatform } from "@/lib/webview";

interface AppState {
  accessToken: string | null;
  platform: WebViewPlatform;
  appLifecycleState: "active" | "background" | "inactive";
  setAccessToken: (token: string | null) => void;
  setPlatform: (platform: WebViewPlatform) => void;
  setAppLifecycleState: (state: "active" | "background" | "inactive") => void;
}

export const useAppStore = create<AppState>((set) => ({
  accessToken: null,
  platform: "web",
  appLifecycleState: "active",
  setAccessToken: (accessToken) => set({ accessToken }),
  setPlatform: (platform) => set({ platform }),
  setAppLifecycleState: (appLifecycleState) => set({ appLifecycleState }),
}));
