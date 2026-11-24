"use client";

import { SPECIES } from "@/data/species";
import { TRACKS } from "@/data/tracks";

interface Props {
  visibleIds: Set<string>;
  focusId: string | null;
  showTracks: boolean;
  onToggle: (id: string) => void;
  onSetAll: (visible: boolean) => void;
  onFocus: (id: string) => void;
  onShowTracks: (show: boolean) => void;
}

const TRACKED = new Set(TRACKS.map((t) => t.speciesId));

export default function ExplorePanel({ visibleIds, focusId, showTracks, onToggle, onSetAll, onFocus, onShowTracks }: Props) {
  return (
    <section className="space-y-3">
      <div className="flex items-center justify-between text-xs text-slate-400">
        <span>종 {SPECIES.length}</span>
        <div className="space-x-2">
          <button onClick={() => onSetAll(true)} className="hover:text-white">
            모두 보기
          </button>
          <button onClick={() => onSetAll(false)} className="hover:text-white">
            모두 숨기기
          </button>
        </div>
      </div>
      <ul className="space-y-1">
        {SPECIES.map((s) => (
          <li
            key={s.id}
            className={`flex items-center gap-2 rounded-lg px-2 py-1.5 ${focusId === s.id ? "bg-white/15" : "hover:bg-white/5"}`}
          >
            <input
              type="checkbox"
              checked={visibleIds.has(s.id)}
              onChange={() => onToggle(s.id)}
              className="accent-amber-400"
              aria-label={`${s.nameKo} 표시`}
            />
            <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: s.color }} />
            <button onClick={() => onFocus(s.id)} className="flex-1 text-left text-sm">
              {s.nameKo}
              <span className="ml-1.5 text-[10px] text-slate-500">{s.koreaStatus}</span>
            </button>
            {TRACKED.has(s.id) && <span title="개체 궤적 있음" className="text-[10px] text-slate-500">궤적</span>}
          </li>
        ))}
      </ul>
      <label className="flex items-center gap-2 border-t border-white/10 pt-3 text-xs text-slate-300">
        <input type="checkbox" checked={showTracks} onChange={(e) => onShowTracks(e.target.checked)} className="accent-amber-400" />
        개체 궤적 보기 (재구성 예시)
      </label>
    </section>
  );
}
