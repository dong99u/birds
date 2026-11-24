"use client";

import { HOTSPOTS } from "@/data/hotspots";
import { SPECIES, SPECIES_BY_ID } from "@/data/species";
import { presenceNear, speciesInKorea, type KoreaPhase } from "@/lib/distribution";
import { formatDay } from "@/lib/time";

const PHASE_LABEL: Record<KoreaPhase, string> = {
  arriving: "도착하는 중",
  staying: "머무는 중",
  leaving: "떠나는 중",
};

interface Props {
  day: number;
  onFocus: (id: string) => void;
  onFlyTo: (center: [number, number]) => void;
}

export function activeHotspotSpecies(day: number) {
  return HOTSPOTS.map((h) => ({
    hotspot: h,
    species: h.speciesIds.map((id) => SPECIES_BY_ID[id]).filter((s) => presenceNear(s, h.at, day) > 0.15),
  }));
}

export default function KoreaPanel({ day, onFocus, onFlyTo }: Props) {
  const present = speciesInKorea(SPECIES, Math.floor(day));
  const hotspots = activeHotspotSpecies(Math.floor(day)).filter((h) => h.species.length > 0);

  return (
    <section className="space-y-4">
      <p className="text-xs text-slate-400">{formatDay(day)} 기준, 계절 분포로 추정한 한반도의 철새입니다.</p>
      <div>
        <h3 className="mb-1.5 text-sm font-semibold">지금 한국에 있는 새 ({present.length})</h3>
        {present.length === 0 && <p className="text-xs text-slate-500">이 시기에는 등록된 종 중 머무는 철새가 없습니다.</p>}
        <ul className="space-y-1">
          {present.map(({ species, phase, regionNames }) => (
            <li key={species.id}>
              <button onClick={() => onFocus(species.id)} className="w-full rounded-lg px-2 py-1.5 text-left hover:bg-white/5">
                <div className="flex items-center gap-2 text-sm">
                  <span className="h-2.5 w-2.5 rounded-full" style={{ background: species.color }} />
                  {species.nameKo}
                  <span className="ml-auto text-[10px] text-amber-300">{PHASE_LABEL[phase]}</span>
                </div>
                <div className="pl-4.5 text-[11px] text-slate-400">{regionNames.join(", ")}</div>
              </button>
            </li>
          ))}
        </ul>
      </div>
      <div>
        <h3 className="mb-1.5 text-sm font-semibold">추천 탐조지</h3>
        <ul className="space-y-1.5">
          {hotspots.map(({ hotspot, species }) => (
            <li key={hotspot.id}>
              <button onClick={() => onFlyTo(hotspot.at)} className="w-full rounded-lg border border-white/10 p-2 text-left hover:bg-white/5">
                <div className="text-sm font-medium text-yellow-200">{hotspot.name}</div>
                <div className="text-[11px] text-slate-300">{species.map((s) => s.nameKo).join(" · ")}</div>
                <div className="mt-0.5 text-[11px] leading-snug text-slate-500">{hotspot.description}</div>
              </button>
            </li>
          ))}
        </ul>
      </div>
      <p className="text-[10px] leading-snug text-slate-500">
        멸종위기종 번식지는 방해를 막기 위해 대략적인 지역만 표시합니다. 탐조 시 거리를 두고 관찰해 주세요.
      </p>
    </section>
  );
}
