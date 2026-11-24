"use client";

import type { ComponentType, SVGProps } from "react";
import { HOTSPOTS } from "@/data/hotspots";
import { SPECIES, SPECIES_BY_ID } from "@/data/species";
import { presenceNear, speciesInKorea, type KoreaPhase } from "@/lib/distribution";
import { formatDay } from "@/lib/time";
import { EbbIcon, FloodIcon, SlackIcon, StakeIcon } from "./Icons";
import { SPECIES_NUMBER } from "./Globe3D";

const PHASE: Record<KoreaPhase, { label: string; Icon: ComponentType<SVGProps<SVGSVGElement>> }> = {
  arriving: { label: "도착하는 중", Icon: FloodIcon },
  staying: { label: "머무는 중", Icon: SlackIcon },
  leaving: { label: "떠나는 중", Icon: EbbIcon },
};

interface Props {
  day: number;
  onOpenSpecies: (id: string) => void;
  onFlyTo: (hotspotId: string) => void;
}

export function activeHotspotSpecies(day: number) {
  return HOTSPOTS.map((h) => ({
    hotspot: h,
    species: h.speciesIds.map((id) => SPECIES_BY_ID[id]).filter((s) => presenceNear(s, h.at, day) > 0.15),
  }));
}

/** 물때표 모양으로 정리한 '지금 한국': 와 있는 철새와 이번 주 갈 만한 탐조지 */
export default function KoreaPanel({ day, onOpenSpecies, onFlyTo }: Props) {
  const present = speciesInKorea(SPECIES, Math.floor(day));
  const hotspots = activeHotspotSpecies(Math.floor(day)).filter((h) => h.species.length > 0);

  return (
    <div className="space-y-7">
      <p className="text-[13px] leading-relaxed text-shell-dim">
        {formatDay(day)} 기준으로, 계절 분포에서 추정한 한반도의 철새입니다. 곡선을 끌면 다른 날로 바뀝니다.
      </p>

      <section aria-labelledby="now-birds">
        <h2 id="now-birds" className="mb-2.5 flex items-baseline justify-between text-base font-bold">
          지금 와 있는 철새
          <span className="font-sans text-xs font-normal text-shell-dim tabular">{present.length}종</span>
        </h2>
        {present.length === 0 ? (
          <p className="bg-mud-deep/40 px-3 py-4 text-sm text-shell-dim">
            이 시기에는 등록된 10종 가운데 한국에 머무는 철새가 없습니다. 곡선이 높은 봄·가을로 옮겨 보세요.
          </p>
        ) : (
          <ul className="tide-rows">
            {present.map(({ species, phase, regionNames }) => {
              const { label, Icon } = PHASE[phase];
              return (
                <li key={species.id}>
                  <button
                    type="button"
                    onClick={() => onOpenSpecies(species.id)}
                    className="grid w-full grid-cols-[2rem_1fr_auto] items-center gap-x-3 px-3 py-2.5 text-left transition-colors hover:bg-shell/8"
                  >
                    <span className="flex items-center gap-1.5 text-sm font-bold text-shell-dim tabular">
                      <span className="size-2 shrink-0 rounded-full" style={{ background: species.color }} />
                      {SPECIES_NUMBER[species.id]}
                    </span>
                    <span className="min-w-0">
                      <span className="block text-[15px] font-bold">{species.nameKo}</span>
                      <span className="block truncate text-xs text-shell-dim">{regionNames.join(" · ")}</span>
                    </span>
                    <span className="flex items-center gap-1 text-xs text-tide-light">
                      <Icon className="text-base" />
                      {label}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <section aria-labelledby="now-spots">
        <h2 id="now-spots" className="mb-2.5 text-base font-bold">
          이번 주 갈 만한 탐조지
        </h2>
        {hotspots.length === 0 ? (
          <p className="bg-mud-deep/40 px-3 py-4 text-sm text-shell-dim">이 시기에 추천할 탐조지가 없습니다.</p>
        ) : (
          <ul className="tide-rows">
            {hotspots.map(({ hotspot, species }) => (
              <li key={hotspot.id}>
                <button
                  type="button"
                  onClick={() => onFlyTo(hotspot.id)}
                  className="grid w-full grid-cols-[1.25rem_1fr] gap-x-3 px-3 py-3 text-left transition-colors hover:bg-shell/8"
                >
                  <StakeIcon className="mt-0.5 text-lg text-glasswort-light" />
                  <span>
                    <span className="block text-[15px] font-bold">{hotspot.name}</span>
                    <span className="mt-0.5 block text-xs text-shell">
                      {species.map((s) => s.nameKo).join(" · ")}
                    </span>
                    <span className="mt-1 block text-xs leading-relaxed text-shell-dim">{hotspot.description}</span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>

      <p className="text-xs leading-relaxed text-shell-dim">
        멸종위기종 번식지는 방해를 막기 위해 대략적인 지역만 표시합니다. 탐조할 때는 새와 거리를 두고, 물때를 확인해 갯벌 안쪽으로 들어가지
        마세요.
      </p>
    </div>
  );
}
