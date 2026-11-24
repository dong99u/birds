"use client";

import type { Species } from "@/data/types";
import { IUCN_LABEL } from "@/data/species";
import media from "@/data/media.json";
import calls from "@/data/calls.json";
import { sound } from "@/lib/sound";
import { useSound } from "@/lib/useSound";
import { BackIcon, ExternalIcon, PauseIcon, PlayIcon } from "./Icons";
import { SPECIES_NUMBER } from "./Globe3D";

interface Media {
  image: string;
  page: string;
  artist: string;
  license: string;
  licenseUrl: string | null;
}

interface Call {
  src: string;
  kind: string;
  artist: string;
  license: string;
  licenseUrl: string;
  page: string;
  changes: string;
  duration: number;
}

const CALLS = calls as Record<string, Call>;

/** 위협 등급이 높을수록 칠면초색에 가깝게 */
const IUCN_TONE: Record<Species["iucn"], string> = {
  LC: "text-tide-light",
  NT: "text-shell",
  VU: "text-[#e6bf4a]",
  EN: "text-glasswort-light",
  CR: "text-glasswort-light",
};

function CallPlayer({ species }: { species: Species }) {
  const call = CALLS[species.id];
  const { playing } = useSound();
  const xenoCanto = `https://xeno-canto.org/species/${species.scientific.replace(" ", "-")}`;
  const on = playing === species.id;

  if (!call) {
    return (
      <a
        href={xenoCanto}
        target="_blank"
        rel="noreferrer"
        className="flex items-center justify-between border border-[var(--rule-strong)] px-3 py-2.5 text-sm hover:border-shell"
      >
        xeno-canto에서 울음소리 듣기
        <ExternalIcon />
      </a>
    );
  }

  return (
    <div className="border border-[var(--rule-strong)]">
      <button
        type="button"
        onClick={() => (on ? sound.stopCall() : sound.playCall(species.id, call.src))}
        className="flex w-full items-center gap-3 px-3 py-2.5 text-left transition-colors hover:bg-shell/5"
        aria-pressed={on}
      >
        <span className="grid size-9 shrink-0 place-items-center rounded-full bg-glasswort text-base text-shell">
          {on ? <PauseIcon /> : <PlayIcon className="translate-x-px" />}
        </span>
        <span className="flex-1">
          <span className="block text-sm font-bold">{on ? "듣는 중" : `${call.kind} 듣기`}</span>
          <span className="block text-xs text-shell-dim tabular">{Math.round(call.duration)}초 · 실제 녹음</span>
        </span>
        <span className={`flex h-6 items-center gap-[3px] ${on ? "" : "opacity-40"}`} aria-hidden="true">
          {[0.5, 0.9, 0.6, 1, 0.7, 0.4, 0.8].map((h, i) => (
            <span
              key={i}
              className={`w-[3px] bg-tide-light ${on ? "animate-[call_0.9s_ease-in-out_infinite_alternate]" : ""}`}
              style={{ height: `${h * 100}%`, animationDelay: `${i * 0.11}s` }}
            />
          ))}
        </span>
      </button>
      <p className="border-t border-[var(--rule)] px-3 py-2 text-[11px] leading-relaxed text-shell-dim">
        녹음 {call.artist} ·{" "}
        <a href={call.licenseUrl} target="_blank" rel="noreferrer" className="underline hover:text-shell">
          {call.license}
        </a>{" "}
        ·{" "}
        <a href={call.page} target="_blank" rel="noreferrer" className="underline hover:text-shell">
          Wikimedia Commons
        </a>
        . {call.changes}. 더 많은 녹음은{" "}
        <a href={xenoCanto} target="_blank" rel="noreferrer" className="underline hover:text-shell">
          xeno-canto
        </a>
        에 있습니다.
      </p>
    </div>
  );
}

export default function SpeciesCard({ species, onClose }: { species: Species; onClose: () => void }) {
  const photo = (media as Record<string, Media>)[species.id];

  return (
    <article className="space-y-5" aria-labelledby="card-title">
      <button
        type="button"
        onClick={onClose}
        className="inline-flex items-center gap-1 text-xs text-shell-dim transition-colors hover:text-shell"
      >
        <BackIcon /> 목록으로
      </button>

      {photo && (
        <div className="relative -mx-5">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={photo.image} alt={`${species.nameKo} 사진`} className="aspect-[4/3] w-full object-cover" />
          <a
            href={photo.page}
            target="_blank"
            rel="noreferrer"
            className="absolute right-2 bottom-2 max-w-[80%] truncate bg-mud-ink/80 px-1.5 py-0.5 text-[11px] text-shell-dim hover:text-shell"
          >
            사진 {photo.artist} · {photo.license}
          </a>
        </div>
      )}

      <header>
        <h2 id="card-title" className="flex items-baseline gap-2.5 text-3xl leading-none font-extrabold tracking-tight">
          <span className="text-lg text-shell-dim tabular">{SPECIES_NUMBER[species.id]}</span>
          {species.nameKo}
          <span className="size-2.5 self-center rounded-full" style={{ background: species.color }} />
        </h2>
        <p className="mt-2 text-xs text-shell-dim">
          {species.nameEn} · <i>{species.scientific}</i>
        </p>
      </header>

      <CallPlayer species={species} />

      <p className="text-sm leading-relaxed text-shell">{species.summary}</p>

      <p className="flex flex-wrap gap-x-3 gap-y-1 text-[13px] tabular">
        <span className={`font-bold ${IUCN_TONE[species.iucn]}`}>
          IUCN {species.iucn} {IUCN_LABEL[species.iucn]}
        </span>
        <span>{species.koreaStatus}</span>
        <span className="text-shell-dim">몸길이 {species.lengthCm}cm</span>
      </p>

      <ul className="tide-rows text-[13px]">
        <li className="grid grid-cols-[3.5rem_1fr] gap-x-3 px-3 py-2">
          <span className="font-bold text-shell-dim">번식지</span>
          <span className="leading-relaxed">{species.breedingSummary}</span>
        </li>
        <li className="grid grid-cols-[3.5rem_1fr] gap-x-3 px-3 py-2">
          <span className="font-bold text-shell-dim">월동지</span>
          <span className="leading-relaxed">{species.winteringSummary}</span>
        </li>
      </ul>

      <ol className="space-y-3">
        {species.facts.map((f, i) => (
          <li key={f} className="grid grid-cols-[1.25rem_1fr] text-[13px] leading-relaxed">
            <span className="font-bold text-tide-light tabular">{i + 1}</span>
            {f}
          </li>
        ))}
      </ol>
      <p className="text-[11px] text-shell-dim">IUCN 등급은 작성 시점 기준입니다.</p>
    </article>
  );
}
