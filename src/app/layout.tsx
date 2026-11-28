import type { Metadata, Viewport } from "next";
import { AppProviders } from "@/providers/app-providers";
import "./globals.css";

export const metadata: Metadata = {
  title: "Next.js Hybrid WebView Boilerplate",
  description:
    "Production-ready Next.js boilerplate with Universal WebView Bridge (Flutter & React Native) and OpenAPI type-safe client.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  viewportFit: "cover",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ko">
      <body className="min-h-dvh bg-zinc-950 text-zinc-50 antialiased">
        <AppProviders>{children}</AppProviders>
      </body>
    </html>
  );
}
