"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Globe3D, { type CameraTarget } from "./Globe3D";
import TideCurve from "./TideCurve";
import SpeciesCard from "./SpeciesCard";
import ExplorePanel from "./ExplorePanel";
import StoryPanel from "./StoryPanel";
import KoreaPanel, { activeHotspotSpecies } from "./KoreaPanel";
import StNotice from "./StNotice";
import { SoundOffIcon, SoundOnIcon } from "./Icons";
import { SPECIES, SPECIES_BY_ID } from "@/data/species";
import { TRACKS } from "@/data/tracks";
import { HOTSPOTS } from "@/data/hotspots";
import calls from "@/data/calls.json";
import type { LngLat, Story } from "@/data/types";
import { dayFromDate, doy, formatDay, monthOfDay, wrapDay } from "@/lib/time";
import { speciesInKorea } from "@/lib/distribution";
import { angularDistance } from "@/lib/geo";
import { solarTermOf } from "@/lib/solarTerms";
import { ST_ENABLED } from "@/lib/stDistribution";
import { sound } from "@/lib/sound";
import { useSound } from "@/lib/useSound";
import { flapRate } from "@/lib/globe/bird";
import type { HeadState, ViewInfo } from "@/lib/globe/scene";

type Tab = "korea" | "story" | "species";

const TABS: { id: Tab; label: string }[] = [
  { id: "korea", label: "지금 한국" },
  { id: "story", label: "이야기" },
  { id: "species", label: "모든 종" },
];

const KOREA_VIEW = { center: [127.2, 36.2] as LngLat, zoom: 5.2 };
const WORLD_VIEW = { center: [138, 24] as LngLat, zoom: 1.5 };
/** 서해 갯벌 한가운데. 카메라가 여기 가까이 내려가면 갯벌 소리가 커진다 */
const YELLOW_SEA: LngLat = [125.5, 36.3];
const APPROXIMATE_NOTE = "분포와 궤적은 공개 문헌을 참고해 단순화한 재구성이며 실제 관측값이 아닙니다.";
const CALL_SRC = calls as Record<string, { src: string }>;

export default function BirdApp() {
  const [tab, setTab] = useState<Tab>("korea");
  const [today] = useState(() => dayFromDate(new Date()));
  const [day, setDay] = useState(today);
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState(8);
  const [visibleIds, setVisibleIds] = useState(() => new Set(SPECIES.map((s) => s.id)));
  const [focusId, setFocusId] = useState<string | null>(null);
  const [cardId, setCardId] = useState<string | null>(null);
  const [showTracks, setShowTracks] = useState(true);
  const [story, setStory] = useState<Story | null>(null);
  const [stepIndex, setStepIndex] = useState(0);
  const [camera, setCamera] = useState<CameraTarget | null>(null);
  const [heads, setHeads] = useState<HeadState[]>([]);
  const { enabled: soundOn } = useSound();

  const dayRef = useRef(day);
  useEffect(() => {
    dayRef.current = day;
  }, [day]);

  // 진행 중인 스토리 날짜 애니메이션을 멈추지 않고 날짜를 바꾸면 애니메이션이 덮어쓴다
  const tweenRef = useRef(0);
  const jumpToDay = useCallback((target: number) => {
    cancelAnimationFrame(tweenRef.current);
    setDay(target);
  }, []);

  useEffect(() => {
    if (!playing) return;
    cancelAnimationFrame(tweenRef.current);
    let frame = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = (now - last) / 1000;
      last = now;
      setDay((d) => wrapDay(d + dt * speed));
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [playing, speed]);

  // 달이 바뀔 때마다 물때표 눈금 소리
  const month = monthOfDay(day);
  const monthRef = useRef(month);
  useEffect(() => {
    if (monthRef.current !== month) sound.tick(true);
    monthRef.current = month;
  }, [month]);

  // 스토리 장면 전환 시 날짜를 앞으로 흘려 보낸다 (너무 멀면 바로 이동)
  const animateDayTo = useCallback((target: number) => {
    cancelAnimationFrame(tweenRef.current);
    const start = dayRef.current;
    const distance = wrapDay(target - start);
    if (distance > 200 || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setDay(target);
      return;
    }
    const began = performance.now();
    const duration = 2400;
    const step = (now: number) => {
      const t = Math.min(1, (now - began) / duration);
      const eased = t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2;
      setDay(wrapDay(start + distance * eased));
      if (t < 1) tweenRef.current = requestAnimationFrame(step);
    };
    tweenRef.current = requestAnimationFrame(step);
  }, []);

  const flyTo = useCallback((center: LngLat, zoom: number) => {
    setCamera({ center, zoom, key: `${center.join(",")}:${zoom}:${performance.now()}` });
  }, []);

  const goToStep = useCallback(
    (s: Story, index: number) => {
      const step = s.steps[index];
      setStepIndex(index);
      setFocusId(step.speciesId);
      setCardId(null);
      setPlaying(false);
      animateDayTo(doy(step.day));
      flyTo(step.camera.center, step.camera.zoom);
    },
    [animateDayTo, flyTo],
  );

  const changeTab = (next: Tab) => {
    setTab(next);
    setCardId(null);
    if (next !== "story" && story) {
      setStory(null);
      setFocusId(null);
    }
    if (next === "korea") flyTo(KOREA_VIEW.center, KOREA_VIEW.zoom);
  };

  const openSpecies = useCallback((id: string) => {
    setFocusId(id);
    setCardId(id);
    setVisibleIds((prev) => (prev.has(id) ? prev : new Set(prev).add(id)));
  }, []);

  const closeCard = useCallback(() => {
    setCardId(null);
    if (!story) setFocusId(null);
    sound.stopCall();
  }, [story]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && cardId) closeCard();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [cardId, closeCard]);

  const storySpeciesId = story ? story.steps[stepIndex].speciesId : null;

  const visibleSpecies = useMemo(
    () => (storySpeciesId ? [SPECIES_BY_ID[storySpeciesId]] : SPECIES.filter((s) => visibleIds.has(s.id))),
    [storySpeciesId, visibleIds],
  );

  const tracks = useMemo(() => {
    if (storySpeciesId) return TRACKS.filter((t) => t.speciesId === storySpeciesId);
    if (!showTracks) return [];
    return TRACKS.filter((t) => visibleIds.has(t.speciesId));
  }, [storySpeciesId, showTracks, visibleIds]);

  const wholeDay = Math.floor(day);
  const hotspots = useMemo(() => {
    const active = new Map(activeHotspotSpecies(wholeDay).map((h) => [h.hotspot.id, h.species.length]));
    return HOTSPOTS.map((h) => ({ id: h.id, name: h.name, at: h.at, active: active.get(h.id) ?? 0 }));
  }, [wholeDay]);

  const presentCount = useMemo(() => speciesInKorea(SPECIES, wholeDay).length, [wholeDay]);

  // 초점 종이 날고 있으면 날갯짓 소리
  const flying = focusId ? heads.find((h) => h.speciesId === focusId && h.moving) : undefined;
  useEffect(() => {
    if (!flying || !focusId) sound.setWingbeat(0);
    else sound.setWingbeat(flapRate(SPECIES_BY_ID[focusId].lengthCm) * 0.55);
  }, [flying, focusId]);

  const onView = useCallback((view: ViewInfo) => {
    const near = Math.max(0, 1 - angularDistance(view.center, YELLOW_SEA) / (8 * (Math.PI / 180)));
    sound.setView({ distance: view.distance, coast: view.distance < 1.8 ? near : 0 });
  }, []);

  const onHeads = useCallback((next: HeadState[]) => {
    setHeads((prev) =>
      prev.length === next.length && prev.every((h, i) => h.trackId === next[i].trackId && h.moving === next[i].moving)
        ? prev
        : next,
    );
  }, []);

  const card = cardId ? SPECIES_BY_ID[cardId] : null;

  return (
    <main className="tide-sky grid h-dvh w-full grid-rows-[46dvh_minmax(0,1fr)_auto] overflow-hidden text-shell md:grid-cols-[minmax(0,1fr)_400px] md:grid-rows-[minmax(0,1fr)_auto]">
      <section className="relative min-h-0" aria-label="철새 이동 3D 지구본">
        <Globe3D
          day={day}
          visibleSpecies={visibleSpecies}
          focusSpeciesId={focusId}
          tracks={tracks}
          hotspots={hotspots}
          camera={camera}
          onSelectSpecies={openSpecies}
          onSelectHotspot={(id) => {
            const h = HOTSPOTS.find((x) => x.id === id);
            if (h) flyTo(h.at, 7);
          }}
          onView={onView}
          onHeads={onHeads}
        />

        <header className="pointer-events-none absolute top-4 left-5 [text-shadow:0_1px_3px_rgb(27_25_21/0.9)] md:top-6 md:left-7">
          <p className="text-[15px] font-bold tracking-tight">철새의 길</p>
          <p className="mt-3 text-4xl leading-none font-extrabold tracking-[-0.03em] tabular md:mt-5 md:text-[60px]">
            {formatDay(day)}
          </p>
          <p className="mt-2 text-sm text-shell-dim md:mt-3">
            절기 {solarTermOf(day)} · 한국에 철새 <span className="font-bold text-shell tabular">{presentCount}</span>종
          </p>
        </header>

        <div className="absolute top-4 right-4 flex items-center gap-2 md:top-6 md:right-6">
          <div className="hidden border border-[var(--rule)] bg-mud-ink/80 text-xs sm:flex">
            <button type="button" onClick={() => flyTo(WORLD_VIEW.center, WORLD_VIEW.zoom)} className="px-3 py-2 text-shell-dim hover:text-shell">
              이동경로 전체
            </button>
            <button
              type="button"
              onClick={() => flyTo(KOREA_VIEW.center, KOREA_VIEW.zoom)}
              className="border-l border-[var(--rule)] px-3 py-2 text-shell-dim hover:text-shell"
            >
              한반도
            </button>
          </div>
          <button
            type="button"
            onClick={() => sound.setEnabled(!soundOn)}
            aria-pressed={soundOn}
            className={`flex items-center gap-2 border px-3 py-2 text-xs transition-colors ${soundOn ? "border-tide-light bg-tide/30 text-shell" : "border-[var(--rule-strong)] bg-mud-ink/80 text-shell hover:border-shell"}`}
          >
            {soundOn ? <SoundOnIcon className="text-base" /> : <SoundOffIcon className="text-base" />}
            {soundOn ? "소리 끄기" : "소리 켜기"}
          </button>
        </div>

        <div className="pointer-events-none absolute bottom-3 left-5 hidden max-w-[34rem] space-y-2 md:block md:left-7">
          <ul className="flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-shell-dim" aria-label="범례">
            <li className="flex items-center gap-1.5">
              <span className="h-1.5 w-4 bg-[#b9b3a6]" />
              서해 갯벌 (대략적 범위)
            </li>
            <li className="flex items-center gap-1.5">
              <span className="flex gap-0.5">
                <span className="h-0.5 w-1.5 bg-shell" />
                <span className="h-0.5 w-1.5 bg-shell" />
              </span>
              개체 궤적 (재구성 예시)
            </li>
            <li className="flex items-center gap-1.5">
              <span className="size-1.5 rounded-full bg-shell" />
              <span className="size-1.5 rounded-full bg-shell/60" />
              종 분포 (근사)
            </li>
          </ul>
          <div className="pointer-events-auto text-[11px] text-shell-dim">
            {ST_ENABLED ? <StNotice approximateNote={APPROXIMATE_NOTE} /> : <p>{APPROXIMATE_NOTE}</p>}
            <p className="mt-1">해안선 Natural Earth · 사진과 울음소리 저작자는 종 카드에 표시합니다.</p>
          </div>
        </div>
      </section>

      <aside className="flex min-h-0 flex-col border-t border-[var(--rule-strong)] bg-mud md:row-span-1 md:border-t-0 md:border-l" aria-label="물때표">
        <div role="tablist" aria-label="보기" className="mx-5 mt-4 grid shrink-0 grid-cols-3 border border-[var(--rule)]">
          {TABS.map((t) => (
            <button
              key={t.id}
              role="tab"
              type="button"
              id={`tab-${t.id}`}
              aria-selected={tab === t.id}
              aria-controls="sheet"
              onClick={() => changeTab(t.id)}
              className={`py-2 text-sm transition-colors ${tab === t.id ? "bg-mud-deep font-bold text-shell" : "text-shell-dim hover:text-shell"}`}
            >
              {t.label}
            </button>
          ))}
        </div>
        <div id="sheet" role="tabpanel" aria-labelledby={`tab-${tab}`} className="min-h-0 flex-1 overflow-y-auto px-5 py-5">
          {card ? (
            <SpeciesCard species={card} onClose={closeCard} />
          ) : (
            <>
              {tab === "korea" && (
                <KoreaPanel
                  day={day}
                  onOpenSpecies={openSpecies}
                  onFlyTo={(id) => {
                    const h = HOTSPOTS.find((x) => x.id === id);
                    if (h) flyTo(h.at, 7);
                  }}
                />
              )}
              {tab === "story" && (
                <StoryPanel
                  story={story}
                  stepIndex={stepIndex}
                  onOpen={(s) => {
                    setStory(s);
                    goToStep(s, 0);
                    const call = CALL_SRC[s.steps[0].speciesId];
                    if (call && soundOn) sound.playCall(s.steps[0].speciesId, call.src);
                  }}
                  onStep={(i) => story && goToStep(story, i)}
                  onExit={() => {
                    setStory(null);
                    setFocusId(null);
                    flyTo(WORLD_VIEW.center, WORLD_VIEW.zoom);
                  }}
                />
              )}
              {tab === "species" && (
                <ExplorePanel
                  visibleIds={visibleIds}
                  focusId={focusId}
                  showTracks={showTracks}
                  onToggle={(id) =>
                    setVisibleIds((prev) => {
                      const next = new Set(prev);
                      if (next.has(id)) next.delete(id);
                      else next.add(id);
                      return next;
                    })
                  }
                  onSetAll={(v) => setVisibleIds(new Set(v ? SPECIES.map((s) => s.id) : []))}
                  onOpen={openSpecies}
                  onShowTracks={setShowTracks}
                />
              )}
            </>
          )}
        </div>
      </aside>

      <div className="md:col-span-2">
        <TideCurve
          day={day}
          today={today}
          playing={playing}
          speed={speed}
          onDayChange={(d) => {
            setPlaying(false);
            jumpToDay(d);
          }}
          onTogglePlay={() => setPlaying((p) => !p)}
          onSpeedChange={setSpeed}
          onToday={() => jumpToDay(today)}
        />
      </div>
    </main>
  );
}
