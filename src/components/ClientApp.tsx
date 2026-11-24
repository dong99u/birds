"use client";

import dynamic from "next/dynamic";

// Three.js 지구본은 브라우저(WebGL) 전용이라 서버 렌더링을 끈다
const BirdApp = dynamic(() => import("./BirdApp"), {
  ssr: false,
  loading: () => (
    <div className="tide-sky flex h-dvh items-center justify-center">
      <p className="text-sm text-shell-dim">갯벌에 물이 드는 중…</p>
    </div>
  ),
});

export default function ClientApp() {
  return <BirdApp />;
}
