"use client";

import type { Story } from "@/data/types";
import { STORIES } from "@/data/stories";
import { SPECIES_BY_ID } from "@/data/species";
import { BackIcon, NextIcon } from "./Icons";
import { doy, formatDay } from "@/lib/time";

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
      <div className="space-y-4">
        <p className="text-[13px] leading-relaxed text-shell-dim">
          장면마다 카메라와 날짜가 함께 움직입니다. 소리를 켜 두면 장면의 새 울음소리가 함께 나옵니다.
        </p>
        <ul className="tide-rows">
          {STORIES.map((s) => (
            <li key={s.id}>
              <button
                type="button"
                onClick={() => onOpen(s)}
                className="group grid w-full grid-cols-[1fr_auto] items-center gap-3 px-3 py-3.5 text-left transition-colors hover:bg-shell/8"
              >
                <span>
                  <span className="block text-[16px] leading-snug font-bold">{s.title}</span>
                  <span className="mt-0.5 block text-xs text-shell-dim">
                    {s.subtitle} · {s.steps.length}장면
                  </span>
                </span>
                <NextIcon className="text-lg text-shell-dim transition-transform duration-300 ease-[var(--ease-tide)] group-hover:translate-x-1 group-hover:text-shell" />
              </button>
            </li>
          ))}
        </ul>
      </div>
    );
  }

  const step = story.steps[stepIndex];
  const last = stepIndex === story.steps.length - 1;
  const species = SPECIES_BY_ID[step.speciesId];
  return (
    <article aria-live="polite">
      <button
        type="button"
        onClick={onExit}
        className="mb-5 inline-flex items-center gap-1 text-xs text-shell-dim transition-colors hover:text-shell"
      >
        <BackIcon /> {story.title}
      </button>
      <h2 className="text-2xl leading-tight font-extrabold tracking-tight text-balance">{step.title}</h2>
      <p className="mt-4 text-[15px] leading-[1.75] text-shell">{step.body}</p>

      <p className="mt-5 flex flex-wrap items-center gap-x-2 text-[13px] text-shell-dim tabular">
        <span className="text-shell">{formatDay(doy(step.day))}</span>
        <span aria-hidden="true">·</span>
        <span className="inline-flex items-center gap-1.5 text-shell">
          <span className="size-2 rounded-full" style={{ background: species.color }} />
          {species.nameKo}
        </span>
        <span aria-hidden="true">·</span>
        <span>
          장면 {stepIndex + 1}/{story.steps.length}
        </span>
      </p>

      <div className="mt-6 flex gap-1" role="group" aria-label="장면 이동">
        {story.steps.map((s, i) => (
          <button
            key={s.title}
            type="button"
            onClick={() => onStep(i)}
            aria-label={`${i + 1}번째 장면: ${s.title}`}
            aria-current={i === stepIndex ? "step" : undefined}
            className="group h-5 flex-1"
          >
            <span className={`block h-1 transition-colors ${i <= stepIndex ? "bg-tide-light" : "bg-shell/15 group-hover:bg-shell/30"}`} />
          </button>
        ))}
      </div>
      <div className="mt-3 flex items-center justify-between">
        <button
          type="button"
          onClick={() => onStep(stepIndex - 1)}
          disabled={stepIndex === 0}
          className="px-3 py-2 text-sm text-shell-dim transition-colors hover:text-shell disabled:opacity-30"
        >
          이전 장면
        </button>
        <button
          type="button"
          onClick={() => (last ? onExit() : onStep(stepIndex + 1))}
          className="bg-glasswort px-5 py-2 text-sm font-bold text-shell transition-colors hover:bg-glasswort-hover"
        >
          {last ? "이야기 마치기" : "다음 장면"}
        </button>
      </div>
    </article>
  );
}
