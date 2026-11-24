"use client";

import dynamic from "next/dynamic";

// MapLibre는 브라우저(WebGL) 전용이라 서버 렌더링을 끈다
const BirdApp = dynamic(() => import("./BirdApp"), {
  ssr: false,
  loading: () => (
    <div className="flex h-dvh items-center justify-center bg-slate-950 text-sm text-slate-400">지구본을 불러오는 중…</div>
  ),
});

export default function ClientApp() {
  return <BirdApp />;
}
