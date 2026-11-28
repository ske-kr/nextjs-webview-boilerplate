import createClient, { type Middleware } from "openapi-fetch";
import { env } from "@/lib/env";
import { useAppStore } from "@/store/use-app-store";
import type { paths } from "./schema";

const authMiddleware: Middleware = {
  async onRequest({ request }) {
    const token = useAppStore.getState().accessToken;
    if (token) {
      request.headers.set("Authorization", `Bearer ${token}`);
    }
    return request;
  },
};

/**
 * Type-safe API client powered by OpenAPI schema (`src/lib/api/schema.d.ts`).
 * Works seamlessly whether the backend is NestJS or Kotlin Spring Boot.
 */
export const apiClient = createClient<paths>({
  baseUrl: env.NEXT_PUBLIC_API_BASE_URL,
});

apiClient.use(authMiddleware);
