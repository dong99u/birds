"use client";

import { useMemo, useRef, type KeyboardEvent, type PointerEvent } from "react";
import { SPECIES } from "@/data/species";
import { koreaScore } from "@/lib/distribution";
import { DAYS_IN_YEAR, MONTH_TICKS, formatDay, wrapDay } from "@/lib/time";
import { PauseIcon, PlayIcon } from "./Icons";

interface Props {
  day: number;
  today: number;
  playing: boolean;
  speed: number;
  onDayChange: (day: number) => void;
  onTogglePlay: () => void;
  onSpeedChange: (speed: number) => void;
  onToday: () => void;
}

const SPEEDS = [
  { value: 3, label: "느리게" },
  { value: 8, label: "보통" },
  { value: 20, label: "빠르게" },
];

/** 그날 한국에 머무는 철새 수(종별 존재 강도의 합). 1년 동안의 물때 곡선이 된다 */
function tideOf(day: number) {
  return SPECIES.reduce((sum, s) => sum + koreaScore(s, day), 0);
}

const H = 100;
const TOP = 14;
const BOTTOM = 92;

/**
 * 물때 곡선: 1년 동안 한국에 들고 나는 철새를 밀물·썰물처럼 그린 시간축.
 * 끌거나 화살표 키로 날짜를 옮긴다.
 */
export default function TideCurve({ day, today, playing, speed, onDayChange, onTogglePlay, onSpeedChange, onToday }: Props) {
  const trackRef = useRef<HTMLDivElement>(null);
  const dragging = useRef(false);

  const { values, max, area, line } = useMemo(() => {
    const values = Array.from({ length: DAYS_IN_YEAR }, (_, d) => tideOf(d));
    const max = Math.max(...values, 1);
    const y = (v: number) => BOTTOM - (v / max) * (BOTTOM - TOP);
    const pts = values.map((v, d) => `${d},${y(v).toFixed(2)}`);
    pts.push(`${DAYS_IN_YEAR},${y(values[0]).toFixed(2)}`);
    return {
      values,
      max,
      line: `M${pts.join("L")}`,
      area: `M0,${H}L${pts.join("L")}L${DAYS_IN_YEAR},${H}Z`,
    };
  }, []);

  const d = wrapDay(day);
  const level = values[Math.floor(d)];
  const count = Math.round(level);
  const cursorY = BOTTOM - (level / max) * (BOTTOM - TOP);
  const pct = (x: number) => `${(x / DAYS_IN_YEAR) * 100}%`;

  const dayAt = (clientX: number) => {
    const rect = trackRef.current!.getBoundingClientRect();
    return Math.min(DAYS_IN_YEAR - 0.01, Math.max(0, ((clientX - rect.left) / rect.width) * DAYS_IN_YEAR));
  };

  const onPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    dragging.current = true;
    e.currentTarget.setPointerCapture(e.pointerId);
    e.currentTarget.focus();
    onDayChange(dayAt(e.clientX));
  };
  const onPointerMove = (e: PointerEvent<HTMLDivElement>) => {
    if (dragging.current) onDayChange(dayAt(e.clientX));
  };
  const onPointerUp = () => {
    dragging.current = false;
  };

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    const step = e.shiftKey ? 7 : 1;
    const moves: Record<string, number> = {
      ArrowRight: step,
      ArrowUp: step,
      ArrowLeft: -step,
      ArrowDown: -step,
      PageUp: 30,
      PageDown: -30,
    };
    if (e.key in moves) onDayChange(wrapDay(Math.floor(d) + moves[e.key]));
    else if (e.key === "Home") onDayChange(0);
    else if (e.key === "End") onDayChange(DAYS_IN_YEAR - 1);
    else if (e.key === " " || e.key === "Enter") onTogglePlay();
    else return;
    e.preventDefault();
  };

  return (
    <div className="flex items-stretch gap-4 border-t border-[var(--rule)] bg-mud-band px-4 pt-3 pb-2 md:gap-6 md:px-6">
      <div className="flex shrink-0 flex-col items-center justify-center gap-2">
        <button
          type="button"
          onClick={onTogglePlay}
          className="grid size-12 place-items-center rounded-full bg-glasswort text-[22px] text-shell transition-colors duration-200 hover:bg-glasswort-hover active:bg-glasswort-pressed"
          aria-label={playing ? "시간 흐름 멈추기" : "시간 흐르게 하기"}
        >
          {playing ? <PauseIcon /> : <PlayIcon className="translate-x-px" />}
        </button>
        <div className="hidden text-[11px] md:flex" role="group" aria-label="흐르는 빠르기">
          {SPEEDS.map((s) => (
            <button
              key={s.value}
              type="button"
              onClick={() => onSpeedChange(s.value)}
              aria-pressed={speed === s.value}
              className={`px-1.5 py-0.5 transition-colors ${speed === s.value ? "text-shell underline decoration-glasswort-light decoration-2 underline-offset-4" : "text-shell-dim hover:text-shell"}`}
            >
              {s.label}
            </button>
          ))}
        </div>
      </div>

      <div className="relative min-w-0 flex-1">
        <div
          className={`pointer-events-none absolute top-0 hidden items-baseline gap-2 text-[11px] text-shell-dim md:flex ${d < DAYS_IN_YEAR * 0.45 ? "right-0" : "left-0"}`}
        >
          <span>한국에 머무는 철새</span>
          <span className="text-shell-dim/80">곡선이 높을수록 많은 종이 와 있습니다</span>
        </div>
        <div
          ref={trackRef}
          role="slider"
          tabIndex={0}
          aria-label="연중 날짜"
          aria-valuemin={0}
          aria-valuemax={DAYS_IN_YEAR - 1}
          aria-valuenow={Math.floor(d)}
          aria-valuetext={`${formatDay(d)}, 한국에 머무는 철새 약 ${count}종`}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={onPointerUp}
          onKeyDown={onKeyDown}
          className="group relative mt-4 h-[76px] cursor-ew-resize touch-none outline-none"
        >
          <svg viewBox={`0 0 ${DAYS_IN_YEAR} ${H}`} preserveAspectRatio="none" className="absolute inset-0 h-full w-full" aria-hidden="true">
            <defs>
              <linearGradient id="tide-water" x1="0" x2="0" y1="0" y2="1">
                <stop offset="0" stopColor="#6fa7a3" stopOpacity="0.85" />
                <stop offset="1" stopColor="#2f6f73" stopOpacity="0.35" />
              </linearGradient>
            </defs>
            {MONTH_TICKS.map((t) => (
              <line key={t.day} x1={t.day} x2={t.day} y1={0} y2={H} stroke="rgb(233 230 223 / 0.12)" strokeWidth={1} vectorEffect="non-scaling-stroke" />
            ))}
            <path d={area} fill="url(#tide-water)" />
            <path d={line} fill="none" stroke="#e9e6df" strokeOpacity={0.8} strokeWidth={1.25} vectorEffect="non-scaling-stroke" />
            <line x1={0} x2={DAYS_IN_YEAR} y1={H - 0.5} y2={H - 0.5} stroke="rgb(233 230 223 / 0.3)" vectorEffect="non-scaling-stroke" />
          </svg>

          {/* 오늘 */}
          <div className="pointer-events-none absolute -bottom-1 h-2 w-px bg-glasswort-light" style={{ left: pct(today) }} />

          {/* 지금 보고 있는 날 */}
          <div className="pointer-events-none absolute inset-y-0" style={{ left: pct(d) }}>
            <div className="absolute inset-y-0 w-0.5 -translate-x-1/2 bg-glasswort-light" />
            <div
              className="absolute size-3 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-mud-band bg-glasswort-light ring-1 ring-glasswort-light group-focus-visible:ring-2 group-focus-visible:ring-shell"
              style={{ top: `${(cursorY / H) * 100}%` }}
            />
            <div
              className={`absolute -top-5 text-[11px] font-bold whitespace-nowrap text-shell tabular ${d > DAYS_IN_YEAR * 0.85 ? "right-2" : "left-2"}`}
            >
              {formatDay(d)} · {count}종
            </div>
          </div>
        </div>
        <div className="relative mt-1 h-4 text-[11px] text-shell-dim" aria-hidden="true">
          {MONTH_TICKS.map((t) => (
            <span key={t.day} className="absolute pl-1" style={{ left: pct(t.day) }}>
              <span className="md:hidden">{t.label.replace("월", "")}</span>
              <span className="hidden md:inline">{t.label}</span>
            </span>
          ))}
        </div>
      </div>

      <div className="flex shrink-0 items-center">
        <button
          type="button"
          onClick={onToday}
          className="border border-[var(--rule-strong)] px-2 py-1.5 text-xs md:px-3 text-shell transition-colors hover:border-shell disabled:opacity-40"
          disabled={Math.floor(d) === today}
        >
          오늘로
        </button>
      </div>
    </div>
  );
}
