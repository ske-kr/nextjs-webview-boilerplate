"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import {
  Activity,
  Bell,
  CheckCircle2,
  Code2,
  KeyRound,
  RefreshCw,
  Send,
  Share2,
  Smartphone,
  Terminal,
  Trash2,
  Vibrate,
} from "lucide-react";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { useWebViewBridge } from "@/lib/webview";
import { useAppStore } from "@/store/use-app-store";

const toastFormSchema = z.object({
  message: z.string().min(2, "메시지는 최소 2자 이상 입력해주세요.").max(80),
  duration: z.enum(["short", "long"]),
});

type ToastFormValues = z.infer<typeof toastFormSchema>;

export default function HomePage() {
  const { platform, isNative, request, logs, clearLogs } = useWebViewBridge();
  const { accessToken, appLifecycleState, setAccessToken } = useAppStore();
  const [deviceInfo, setDeviceInfo] = useState<string | null>(null);
  const [loadingAction, setLoadingAction] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<ToastFormValues>({
    resolver: zodResolver(toastFormSchema),
    defaultValues: {
      message: "안녕하세요! Next.js 웹뷰에서 보낸 네이티브 토스트입니다.",
      duration: "short",
    },
  });

  const handleGetDeviceInfo = async () => {
    setLoadingAction("DEVICE:GET_INFO");
    try {
      const res = await request("DEVICE:GET_INFO");
      setDeviceInfo(JSON.stringify(res, null, 2));
    } finally {
      setLoadingAction(null);
    }
  };

  const handleSyncAuthToken = async () => {
    setLoadingAction("AUTH:GET_TOKEN");
    try {
      const res = await request("AUTH:GET_TOKEN");
      setAccessToken(res.accessToken);
    } finally {
      setLoadingAction(null);
    }
  };

  const handleHaptic = async (type: "light" | "medium" | "heavy" | "success") => {
    await request("UI:HAPTIC_FEEDBACK", { type });
  };

  const handleNativeShare = async () => {
    await request("SHARE:NATIVE_SHARE", {
      title: "Next.js Hybrid WebView Boilerplate",
      text: "Flutter 및 React Native와 호환되는 범용 웹뷰 브릿지 템플릿",
      url: typeof window !== "undefined" ? window.location.href : "https://example.com",
    });
  };

  const onSubmitToast = async (values: ToastFormValues) => {
    await request("UI:SHOW_TOAST", values);
  };

  const simulateNativePushEvent = () => {
    if (typeof window !== "undefined" && window.__WEBVIEW_BRIDGE_DISPATCH__) {
      window.__WEBVIEW_BRIDGE_DISPATCH__({
        action: "AUTH:TOKEN_UPDATED",
        success: true,
        data: {
          accessToken: `native-pushed-jwt-${Math.random().toString(36).slice(2, 8)}`,
        },
        timestamp: Date.now(),
      });
    }
  };

  return (
    <main className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:px-8">
      {/* Header Banner */}
      <header className="mb-8 flex flex-col gap-4 rounded-2xl border border-zinc-800 bg-zinc-900/60 p-6 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2.5">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/10 px-3 py-1 text-xs font-medium text-emerald-400 ring-1 ring-emerald-500/20">
              <Smartphone className="h-3.5 w-3.5" />
              Platform: {platform.toUpperCase()}
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-zinc-800 px-3 py-1 text-xs font-medium text-zinc-300">
              <Activity className="h-3.5 w-3.5 text-sky-400" />
              State: {appLifecycleState}
            </span>
          </div>
          <h1 className="mt-3 text-2xl font-bold tracking-tight text-white sm:text-3xl">
            Next.js Hybrid WebView Boilerplate
          </h1>
          <p className="mt-1 text-sm text-zinc-400">
            Flutter (<code className="text-zinc-300">InAppWebView</code> /{" "}
            <code className="text-zinc-300">webview_flutter</code>) &amp; React Native (
            <code className="text-zinc-300">react-native-webview</code>) 겸용 프론트엔드 템플릿
          </p>
        </div>

        <div className="flex flex-col items-start gap-1.5 rounded-xl border border-zinc-800 bg-zinc-950/80 px-4 py-3 text-xs sm:items-end">
          <span className="text-zinc-400">환경 감지 상태</span>
          <span className="font-semibold text-zinc-200">
            {isNative ? "네이티브 웹뷰 연결됨" : "일반 브라우저 (Mock 시뮬레이터 활성)"}
          </span>
        </div>
      </header>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left Column: Actions & Form */}
        <section className="space-y-6 lg:col-span-7">
          {/* Quick Bridge Actions */}
          <div className="rounded-2xl border border-zinc-800 bg-zinc-900/40 p-6">
            <h2 className="flex items-center gap-2 text-base font-semibold text-white">
              <Send className="h-4 w-4 text-sky-400" />
              Web → Native 브릿지 액션 테스트
            </h2>
            <p className="mt-1 text-xs text-zinc-400">
              일반 브라우저에서 실행 시 자동으로 내장된 Mock 응답기가 150ms 후 네이티브 응답을
              시뮬레이션합니다.
            </p>

            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
              <button
                type="button"
                onClick={handleGetDeviceInfo}
                disabled={loadingAction === "DEVICE:GET_INFO"}
                className="flex items-center justify-center gap-2 rounded-xl border border-zinc-700 bg-zinc-800/80 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-zinc-700/80 disabled:opacity-50"
              >
                <Smartphone className="h-4 w-4 text-sky-400" />
                디바이스 정보 조회
              </button>

              <button
                type="button"
                onClick={handleSyncAuthToken}
                disabled={loadingAction === "AUTH:GET_TOKEN"}
                className="flex items-center justify-center gap-2 rounded-xl border border-zinc-700 bg-zinc-800/80 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-zinc-700/80 disabled:opacity-50"
              >
                <KeyRound className="h-4 w-4 text-amber-400" />
                네이티브 인증 토큰 동기화
              </button>

              <button
                type="button"
                onClick={() => handleHaptic("medium")}
                className="flex items-center justify-center gap-2 rounded-xl border border-zinc-700 bg-zinc-800/80 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-zinc-700/80"
              >
                <Vibrate className="h-4 w-4 text-purple-400" />
                햅틱 피드백 (Medium)
              </button>

              <button
                type="button"
                onClick={handleNativeShare}
                className="flex items-center justify-center gap-2 rounded-xl border border-zinc-700 bg-zinc-800/80 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-zinc-700/80"
              >
                <Share2 className="h-4 w-4 text-emerald-400" />
                네이티브 공유 시트 호출
              </button>
            </div>

            {/* Native -> Web Event Simulator */}
            <div className="mt-4 border-t border-zinc-800 pt-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="text-xs text-zinc-400">
                  <span className="font-medium text-zinc-200">현재 Access Token: </span>
                  <code className="rounded bg-zinc-800 px-1.5 py-0.5 text-amber-300">
                    {accessToken ?? "없음 (미인증)"}
                  </code>
                </div>
                <button
                  type="button"
                  onClick={simulateNativePushEvent}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-sky-500/15 px-3 py-1.5 text-xs font-medium text-sky-300 ring-1 ring-sky-500/30 transition hover:bg-sky-500/25"
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  Native → Web 토큰 갱신 이벤트 시뮬레이션
                </button>
              </div>
            </div>

            {deviceInfo && (
              <div className="mt-4 rounded-xl border border-zinc-800 bg-zinc-950 p-3">
                <div className="mb-1 flex items-center gap-1.5 text-xs font-medium text-emerald-400">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  DEVICE:GET_INFO 응답 결과
                </div>
                <pre className="overflow-x-auto text-xs text-zinc-300">{deviceInfo}</pre>
              </div>
            )}
          </div>

          {/* React Hook Form + Zod Validation Example */}
          <div className="rounded-2xl border border-zinc-800 bg-zinc-900/40 p-6">
            <h2 className="flex items-center gap-2 text-base font-semibold text-white">
              <Bell className="h-4 w-4 text-amber-400" />
              네이티브 토스트 호출 (React Hook Form + Zod 검증)
            </h2>
            <form onSubmit={handleSubmit(onSubmitToast)} className="mt-4 space-y-4">
              <div>
                <label htmlFor="toast-message" className="block text-xs font-medium text-zinc-300">
                  토스트 메시지
                </label>
                <input
                  id="toast-message"
                  type="text"
                  {...register("message")}
                  className="mt-1.5 w-full rounded-xl border border-zinc-700 bg-zinc-950 px-3.5 py-2 text-sm text-white placeholder-zinc-500 focus:border-sky-500 focus:outline-none"
                />
                {errors.message && (
                  <p className="mt-1 text-xs text-rose-400">{errors.message.message}</p>
                )}
              </div>

              <div className="flex items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <label htmlFor="toast-duration" className="text-xs font-medium text-zinc-300">
                    노출 시간:
                  </label>
                  <select
                    id="toast-duration"
                    {...register("duration")}
                    className="rounded-lg border border-zinc-700 bg-zinc-950 px-2.5 py-1.5 text-xs text-white"
                  >
                    <option value="short">Short (2초)</option>
                    <option value="long">Long (4초)</option>
                  </select>
                </div>

                <button
                  type="submit"
                  className="rounded-xl bg-sky-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-sky-500"
                >
                  UI:SHOW_TOAST 전송
                </button>
              </div>
            </form>
          </div>

          {/* Backend OpenAPI Integration Guide */}
          <div className="rounded-2xl border border-zinc-800 bg-zinc-900/40 p-6">
            <h2 className="flex items-center gap-2 text-base font-semibold text-white">
              <Code2 className="h-4 w-4 text-emerald-400" />
              멀티레포 백엔드 연동 (Node.js / Kotlin Spring)
            </h2>
            <p className="mt-1 text-xs text-zinc-400">
              백엔드 레포지토리의 Swagger(OpenAPI 3.0) 스키마로부터 프론트엔드 API 타입을 자동
              생성합니다.
            </p>
            <pre className="mt-3 overflow-x-auto rounded-xl border border-zinc-800 bg-zinc-950 p-3 text-xs text-zinc-300">
              <code>{`# 로컬 또는 원격 백엔드 OpenAPI JSON으로 타입 갱신
pnpm api:gen

# 타입 안전한 API 호출 예시 (src/lib/api/client.ts)
const { data, error } = await apiClient.GET("/api/v1/users/me");`}</code>
            </pre>
          </div>
        </section>

        {/* Right Column: Live Bridge Inspector Log */}
        <section className="lg:col-span-5">
          <div className="flex h-full flex-col rounded-2xl border border-zinc-800 bg-zinc-900/40 p-6">
            <div className="flex items-center justify-between">
              <h2 className="flex items-center gap-2 text-base font-semibold text-white">
                <Terminal className="h-4 w-4 text-emerald-400" />
                실시간 브릿지 패킷 로그
              </h2>
              <button
                type="button"
                onClick={clearLogs}
                className="inline-flex items-center gap-1 rounded-lg border border-zinc-700 px-2.5 py-1 text-xs text-zinc-400 transition hover:bg-zinc-800 hover:text-zinc-200"
              >
                <Trash2 className="h-3.5 w-3.5" />
                비우기
              </button>
            </div>

            <div className="mt-4 flex-1 space-y-2.5 overflow-y-auto rounded-xl border border-zinc-800 bg-zinc-950 p-3.5 font-mono text-xs max-h-[540px]">
              {logs.length === 0 ? (
                <p className="py-12 text-center text-zinc-500">
                  좌측 버튼을 눌러 브릿지 요청을 테스트해 보세요.
                </p>
              ) : (
                logs.map((entry) => (
                  <div
                    key={entry.logId}
                    className="rounded-lg border border-zinc-800/80 bg-zinc-900/70 p-2.5"
                  >
                    <div className="mb-1 flex items-center justify-between">
                      <span
                        className={
                          entry.direction === "OUT"
                            ? "rounded bg-sky-500/20 px-1.5 py-0.5 text-[10px] font-bold text-sky-300"
                            : "rounded bg-emerald-500/20 px-1.5 py-0.5 text-[10px] font-bold text-emerald-300"
                        }
                      >
                        {entry.direction === "OUT" ? "WEB → NATIVE" : "NATIVE → WEB"}
                      </span>
                      <span className="text-[10px] text-zinc-500">
                        {new Date(entry.timestamp).toLocaleTimeString()}
                      </span>
                    </div>
                    <pre className="overflow-x-auto whitespace-pre-wrap break-all text-[11px] text-zinc-300">
                      {JSON.stringify(entry.payload, null, 2)}
                    </pre>
                  </div>
                ))
              )}
            </div>
          </div>
        </section>
      </div>
    </main>
  );
}
