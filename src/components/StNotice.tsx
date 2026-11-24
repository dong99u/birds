"use client";

import { useEffect, useState } from "react";
import { loadStIndex } from "@/lib/stDistribution";

const DISCLAIMER =
  "This material uses data from the eBird Status and Trends Project at the Cornell Lab of Ornithology, eBird.org. Any opinions, findings, and conclusions or recommendations expressed in this material are those of the author(s) and do not necessarily reflect the views of the Cornell Lab of Ornithology.";

/** eBird Status & Trends 분포를 보여줄 때 붙이는 출처·면책 문구. 파일이 하나도 없으면 근사 데이터 안내만 남긴다 */
export default function StNotice({ approximateNote }: { approximateNote: string }) {
  const [count, setCount] = useState<number | null>(null);
  useEffect(() => {
    loadStIndex().then((index) => setCount(Object.keys(index.species).length));
  }, []);

  if (!count) {
    return (
      <p className="inline-block rounded bg-slate-950/70 px-2 py-0.5 text-[10px] text-slate-400">{approximateNote}</p>
    );
  }

  return (
    <div className="pointer-events-auto max-w-3xl space-y-0.5 rounded bg-slate-950/80 px-2 py-1 text-[10px] text-slate-400">
      <p>
        <span className="mr-1.5 rounded bg-amber-400 px-1 font-semibold text-slate-950">로컬 미리보기, 공개 허가 대기 중</span>
        분포 {count}종은 eBird Status & Trends 주간 상대 개체량입니다. 나머지 종의 분포와 모든 궤적은 공개 문헌을 참고한 근사
        재구성입니다.
      </p>
      <p>
        {DISCLAIMER}{" "}
        <a
          href="https://ebird.org/science/status-and-trends"
          target="_blank"
          rel="noreferrer"
          className="text-sky-300 underline hover:text-sky-200"
        >
          ebird.org/science/status-and-trends
        </a>
      </p>
    </div>
  );
}
