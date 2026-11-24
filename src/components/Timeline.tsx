"use client";

import { DAYS_IN_YEAR, MONTH_TICKS, formatDay, weekOfDay } from "@/lib/time";

interface Props {
  day: number;
  playing: boolean;
  speed: number;
  onDayChange: (day: number) => void;
  onTogglePlay: () => void;
  onSpeedChange: (speed: number) => void;
  onToday: () => void;
}

const SPEEDS = [3, 8, 20];

export default function Timeline({ day, playing, speed, onDayChange, onTogglePlay, onSpeedChange, onToday }: Props) {
  return (
    <div className="pointer-events-auto rounded-2xl border border-white/10 bg-slate-950/80 px-4 py-3 shadow-2xl backdrop-blur">
      <div className="flex items-center gap-3">
        <button
          onClick={onTogglePlay}
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-amber-400 text-slate-950 hover:bg-amber-300"
          aria-label={playing ? "일시정지" : "재생"}
        >
          {playing ? "❚❚" : "▶"}
        </button>
        <div className="w-28 shrink-0">
          <div className="text-lg font-semibold tabular-nums">{formatDay(day)}</div>
          <div className="text-xs text-slate-400">{weekOfDay(day)}주차</div>
        </div>
        <div className="relative flex-1">
          <input
            type="range"
            min={0}
            max={DAYS_IN_YEAR - 0.01}
            step={0.25}
            value={day}
            onChange={(e) => onDayChange(Number(e.target.value))}
            className="w-full accent-amber-400"
            aria-label="연중 날짜"
          />
          <div className="relative mt-1 h-4 text-[10px] text-slate-500">
            {MONTH_TICKS.map((t) => (
              <span key={t.day} className="absolute -translate-x-1/2" style={{ left: `${(t.day / DAYS_IN_YEAR) * 100}%` }}>
                {t.label}
              </span>
            ))}
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-1">
          {SPEEDS.map((s) => (
            <button
              key={s}
              onClick={() => onSpeedChange(s)}
              className={`rounded-md px-2 py-1 text-xs ${speed === s ? "bg-white/20 text-white" : "text-slate-400 hover:text-white"}`}
            >
              {s}일/초
            </button>
          ))}
          <button onClick={onToday} className="ml-1 rounded-md border border-white/15 px-2 py-1 text-xs hover:bg-white/10">
            오늘
          </button>
        </div>
      </div>
    </div>
  );
}
