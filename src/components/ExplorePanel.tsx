"use client";

import { SPECIES } from "@/data/species";
import { TRACKS } from "@/data/tracks";
import { SPECIES_NUMBER } from "./Globe3D";

interface Props {
  visibleIds: Set<string>;
  focusId: string | null;
  showTracks: boolean;
  onToggle: (id: string) => void;
  onSetAll: (visible: boolean) => void;
  onOpen: (id: string) => void;
  onShowTracks: (show: boolean) => void;
}

const TRACKED = new Set(TRACKS.map((t) => t.speciesId));

function Check({ checked, color }: { checked: boolean; color?: string }) {
  return (
    <span
      aria-hidden="true"
      className="grid size-4 shrink-0 place-items-center border border-shell/50 transition-colors peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-shell"
      style={checked ? { background: color ?? "var(--color-shell)", borderColor: color ?? "var(--color-shell)" } : undefined}
    >
      {checked && (
        <svg viewBox="0 0 12 12" className="size-3 text-mud-ink">
          <path d="M2.5 6.2l2.3 2.3 4.7-5" fill="none" stroke="currentColor" strokeWidth="1.8" />
        </svg>
      )}
    </span>
  );
}

/** 모든 종: 지구에 보일 종을 고르고, 이름을 눌러 종 카드를 연다 */
export default function ExplorePanel({ visibleIds, focusId, showTracks, onToggle, onSetAll, onOpen, onShowTracks }: Props) {
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between text-xs">
        <span className="text-shell-dim">
          <span className="tabular">{visibleIds.size}</span> / {SPECIES.length}종 표시
        </span>
        <span className="flex gap-3">
          <button type="button" onClick={() => onSetAll(true)} className="text-shell-dim hover:text-shell">
            모두 보기
          </button>
          <button type="button" onClick={() => onSetAll(false)} className="text-shell-dim hover:text-shell">
            모두 숨기기
          </button>
        </span>
      </div>
      <ul className="tide-rows">
        {SPECIES.map((s) => {
          const on = visibleIds.has(s.id);
          return (
            <li
              key={s.id}
              className={`grid grid-cols-[auto_1fr] items-center gap-x-3 px-3 transition-colors hover:bg-shell/8 ${focusId === s.id ? "is-focus" : ""}`}
            >
              <label className="flex cursor-pointer items-center py-2.5 pl-0.5">
                <input type="checkbox" checked={on} onChange={() => onToggle(s.id)} className="peer sr-only" aria-label={`${s.nameKo} 지구에 표시`} />
                <Check checked={on} color={s.color} />
              </label>
              <button
                type="button"
                onClick={() => onOpen(s.id)}
                className="grid grid-cols-[1.75rem_1fr_auto] items-baseline gap-x-2 py-2.5 text-left transition-colors hover:text-shell"
              >
                <span className="text-sm font-bold text-shell-dim tabular">{SPECIES_NUMBER[s.id]}</span>
                <span className={`text-[15px] font-bold ${on ? "" : "text-shell-dim"}`}>{s.nameKo}</span>
                <span className="text-xs text-shell-dim">
                  {s.koreaStatus}
                  {TRACKED.has(s.id) && <span className="ml-2 text-tide-light">궤적</span>}
                </span>
              </button>
            </li>
          );
        })}
      </ul>
      <label className="flex cursor-pointer items-center gap-3 pt-1 text-sm">
        <input type="checkbox" checked={showTracks} onChange={(e) => onShowTracks(e.target.checked)} className="peer sr-only" />
        <Check checked={showTracks} />
        3D 새와 개체 궤적 보기
        <span className="text-xs text-shell-dim">재구성 예시</span>
      </label>
    </div>
  );
}
