import type { Metadata, Viewport } from "next";
import { Gothic_A1 } from "next/font/google";
import "./globals.css";

// 한글 글꼴은 Google이 유니코드 범위별 조각으로 나눠 주므로 미리 읽지 않고 필요한 조각만 받는다.
// 제목과 숫자도 같은 고딕의 굵은 무게를 쓴다 (명조 제목의 신문 느낌을 피한다)
const text = Gothic_A1({ weight: ["400", "500", "700", "800"], variable: "--font-text", preload: false, display: "swap" });

export const metadata: Metadata = {
  title: "철새의 길 — 계절마다 지구를 가로지르는 새들의 여정",
  description: "한국을 찾는 철새들의 서식지와 계절별 이동 경로를 3D 지구본에서 따라가 보세요.",
};

export const viewport: Viewport = {
  themeColor: "#26241f",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="ko" className={`h-full antialiased ${text.variable}`}>
      <body className="min-h-full">{children}</body>
    </html>
  );
}
