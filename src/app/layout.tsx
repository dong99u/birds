import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "철새의 길 — 계절마다 지구를 가로지르는 새들의 여정",
  description: "한국을 찾는 철새들의 서식지와 계절별 이동 경로를 3D 지구본에서 따라가 보세요.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="ko" className="h-full antialiased">
      <body className="min-h-full">{children}</body>
    </html>
  );
}
