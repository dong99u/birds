"use client";

import type { Species } from "@/data/types";
import { IUCN_LABEL } from "@/data/species";
import media from "@/data/media.json";

const IUCN_COLOR: Record<Species["iucn"], string> = {
  LC: "bg-emerald-600",
  NT: "bg-lime-600",
  VU: "bg-amber-500",
  EN: "bg-orange-600",
  CR: "bg-red-600",
};

interface Media {
  image: string;
  page: string;
  artist: string;
  license: string;
  licenseUrl: string | null;
}

export default function SpeciesCard({ species, onClose }: { species: Species; onClose: () => void }) {
  const photo = (media as Record<string, Media>)[species.id];
  const xenoCanto = `https://xeno-canto.org/species/${species.scientific.replace(" ", "-")}`;

  return (
    <article className="pointer-events-auto flex max-h-full w-80 flex-col overflow-hidden rounded-2xl border border-white/10 bg-slate-950/85 shadow-2xl backdrop-blur">
      {photo && (
        <figure className="relative">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={photo.image} alt={species.nameKo} className="h-44 w-full object-cover" />
          <figcaption className="absolute inset-x-0 bottom-0 truncate bg-black/60 px-2 py-0.5 text-[10px] text-slate-300">
            <a href={photo.page} target="_blank" rel="noreferrer" className="hover:underline">
              © {photo.artist} · {photo.license}
            </a>
          </figcaption>
        </figure>
      )}
      <div className="flex-1 space-y-3 overflow-y-auto p-4">
        <header className="flex items-start justify-between gap-2">
          <div>
            <h2 className="flex items-center gap-2 text-xl font-bold">
              <span className="h-3 w-3 rounded-full" style={{ background: species.color }} />
              {species.nameKo}
            </h2>
            <p className="text-xs text-slate-400">
              {species.nameEn} · <i>{species.scientific}</i>
            </p>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-white" aria-label="닫기">
            ✕
          </button>
        </header>
        <div className="flex flex-wrap gap-1.5 text-[11px]">
          <span className={`rounded px-1.5 py-0.5 font-semibold ${IUCN_COLOR[species.iucn]}`}>
            IUCN {species.iucn} · {IUCN_LABEL[species.iucn]}
          </span>
          <span className="rounded bg-white/10 px-1.5 py-0.5">한국: {species.koreaStatus}</span>
          <span className="rounded bg-white/10 px-1.5 py-0.5">몸길이 {species.lengthCm}cm</span>
        </div>
        <p className="text-sm leading-relaxed text-slate-200">{species.summary}</p>
        <dl className="grid grid-cols-[3.5rem_1fr] gap-x-2 gap-y-1 text-xs">
          <dt className="text-slate-400">번식지</dt>
          <dd>{species.breedingSummary}</dd>
          <dt className="text-slate-400">월동지</dt>
          <dd>{species.winteringSummary}</dd>
        </dl>
        <ul className="list-disc space-y-1 pl-4 text-xs leading-relaxed text-slate-300">
          {species.facts.map((f) => (
            <li key={f}>{f}</li>
          ))}
        </ul>
        <a
          href={xenoCanto}
          target="_blank"
          rel="noreferrer"
          className="block rounded-lg border border-white/15 px-3 py-2 text-center text-xs hover:bg-white/10"
        >
          🔊 xeno-canto에서 울음소리 듣기
        </a>
      </div>
    </article>
  );
}
