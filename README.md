# Next.js Hybrid WebView Boilerplate (`nextjs-webview-boilerplate`)

Flutter(`flutter_inappwebview`, `webview_flutter`) 및 React Native(`react-native-webview`) 하이브리드 앱과 완벽하게 호환되는 **Next.js (App Router) 프론트엔드 멀티레포 보일러플레이트**입니다.

---

## ✨ 핵심 기술 스택

- **Framework**: Next.js 16 (App Router, Turbopack), React 19, TypeScript
- **Universal WebView Bridge**: Flutter & React Native 자동 감지, Promise 기반 요청-응답(`request`), 단방향 알림(`notify`), Native → Web 실시간 이벤트 구독(`useNativeEvent`), 웹 브라우저 로컬 개발용 Mock Fallback 내장
- **State Management**:
  - **Server State**: TanStack Query v5 (`@tanstack/react-query`)
  - **Client State**: Zustand v5 (`src/store/use-app-store.ts`)
- **Type-Safe API Client (Multi-repo Ready)**:
  - `openapi-typescript` + `openapi-fetch` 기반으로 백엔드가 **Node.js (NestJS)** 이든 **Kotlin Spring Boot** 이든 Swagger(OpenAPI 3.0) 스키마 하나로 완벽한 타입 안전성 보장
- **Forms & Validation**: React Hook Form + Zod (환경변수 및 폼 스키마 검증)
- **Styling & UI**: Tailwind CSS v4 + `clsx` + `tailwind-merge` + `lucide-react`
- **Code Quality**: Biome (초고속 린터 & 포매터) + Husky + `lint-staged`

---

## 📂 디렉토리 구조

```text
├── openapi/
│   └── schema.json              # 백엔드(NestJS / Spring Boot) OpenAPI 3.0 스키마
├── src/
│   ├── app/                     # Next.js App Router 페이지 및 레이아웃
│   ├── lib/
│   │   ├── api/
│   │   │   ├── client.ts        # 인증 헤더 자동 주입 OpenAPI fetch 클라이언트
│   │   │   └── schema.d.ts      # `pnpm api:gen`으로 자동 생성된 API 타입
│   │   ├── webview/
│   │   │   ├── types.ts         # Web <-> Native 액션 및 이벤트 타입 계약
│   │   │   ├── bridge.ts        # 범용 하이브리드 브릿지 코어 (Flutter / RN / Web Mock)
│   │   │   ├── hooks.ts         # useWebViewBridge, useNativeEvent 훅
│   │   │   └── index.ts
│   │   ├── env.ts               # Zod 기반 런타임 환경변수 검증
│   │   └── utils.ts             # cn() 클래스 병합 유틸리티
│   ├── providers/
│   │   └── app-providers.tsx    # React Query & 네이티브 글로벌 이벤트 리스너
│   └── store/
│       └── use-app-store.ts     # Zustand 전역 상태 (토큰, 플랫폼, 앱 생명주기)
├── biome.json                   # Biome 린터/포매터 설정
└── package.json
```

---

## 🚀 시작하기

```bash
# 의존성 설치
pnpm install

# 로컬 개발 서버 실행 (Turbopack)
pnpm dev

# OpenAPI 스키마 기반 API 타입 자동 생성
pnpm api:gen

# 코드 포매팅 & 린트 검사
pnpm lint:fix

# 프로덕션 빌드
pnpm build
```

---

## 📱 네이티브 앱(Flutter / React Native) 브릿지 연동 가이드

웹(`src/lib/webview/bridge.ts`)과 네이티브 앱은 아래의 JSON 규격(`BridgeRequest` / `BridgeResponse`)으로 통신합니다.

### 1. Flutter (`flutter_inappwebview`) 연동 예시

```dart
InAppWebView(
  initialUrlRequest: URLRequest(url: WebUri("http://localhost:3000")),
  onWebViewCreated: (controller) {
    controller.addJavaScriptHandler(
      handlerName: "AppBridge",
      callback: (args) async {
        final Map<String, dynamic> req = args.first;
        final String id = req["id"];
        final String action = req["action"];

        if (action == "DEVICE:GET_INFO") {
          return {
            "id": id,
            "action": action,
            "success": true,
            "data": {
              "platform": "ios",
              "osVersion": "18.0",
              "appVersion": "1.0.0",
              "deviceModel": "iPhone 16 Pro"
            }
          };
        }
        return {"id": id, "success": true, "data": {}};
      },
    );
  },
)
```

### 2. React Native (`react-native-webview`) 연동 예시

```tsx
import { useRef } from "react";
import { WebView, WebViewMessageEvent } from "react-native-webview";

export function AppWebView() {
  const webViewRef = useRef<WebView>(null);

  const handleMessage = (event: WebViewMessageEvent) => {
    const req = JSON.parse(event.nativeEvent.data);
    const response = {
      id: req.id,
      action: req.action,
      success: true,
      data: { triggered: true },
    };

    webViewRef.current?.injectJavaScript(
      `window.__WEBVIEW_BRIDGE_DISPATCH__(${JSON.stringify(response)}); true;`,
    );
  };

  return (
    <WebView ref={webViewRef} source={{ uri: "http://localhost:3000" }} onMessage={handleMessage} />
  );
}
```
