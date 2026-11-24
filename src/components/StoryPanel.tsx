"use client";

import type { Story } from "@/data/types";
import { STORIES } from "@/data/stories";

interface Props {
  story: Story | null;
  stepIndex: number;
  onOpen: (story: Story) => void;
  onStep: (index: number) => void;
  onExit: () => void;
}

export default function StoryPanel({ story, stepIndex, onOpen, onStep, onExit }: Props) {
  if (!story) {
    return (
      <ul className="space-y-2">
        {STORIES.map((s) => (
          <li key={s.id}>
            <button
              onClick={() => onOpen(s)}
              className="w-full rounded-xl border border-white/10 p-3 text-left hover:border-amber-400/60 hover:bg-white/5"
            >
              <div className="font-semibold">{s.title}</div>
              <div className="text-xs text-slate-400">
                {s.subtitle} · {s.steps.length}장면
              </div>
            </button>
          </li>
        ))}
      </ul>
    );
  }

  const step = story.steps[stepIndex];
  const last = stepIndex === story.steps.length - 1;
  return (
    <section className="space-y-3">
      <button onClick={onExit} className="text-xs text-slate-400 hover:text-white">
        ← 스토리 목록
      </button>
      <div>
        <div className="text-xs text-amber-300">
          {story.title} · {stepIndex + 1}/{story.steps.length}
        </div>
        <h3 className="mt-1 text-lg font-bold">{step.title}</h3>
      </div>
      <p className="text-sm leading-relaxed text-slate-200">{step.body}</p>
      <div className="flex gap-1">
        {story.steps.map((s, i) => (
          <button
            key={s.title}
            onClick={() => onStep(i)}
            className={`h-1.5 flex-1 rounded-full ${i <= stepIndex ? "bg-amber-400" : "bg-white/15"}`}
            aria-label={`${i + 1}번째 장면`}
          />
        ))}
      </div>
      <div className="flex justify-between">
        <button
          onClick={() => onStep(stepIndex - 1)}
          disabled={stepIndex === 0}
          className="rounded-lg px-3 py-1.5 text-sm hover:bg-white/10 disabled:opacity-30"
        >
          이전
        </button>
        <button
          onClick={() => (last ? onExit() : onStep(stepIndex + 1))}
          className="rounded-lg bg-amber-400 px-4 py-1.5 text-sm font-semibold text-slate-950 hover:bg-amber-300"
        >
          {last ? "마치기" : "다음"}
        </button>
      </div>
    </section>
  );
}
