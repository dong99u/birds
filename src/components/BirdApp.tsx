"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { FeatureCollection, Point } from "geojson";
import Globe, { type CameraTarget } from "./Globe";
import Timeline from "./Timeline";
import SpeciesCard from "./SpeciesCard";
import ExplorePanel from "./ExplorePanel";
import StoryPanel from "./StoryPanel";
import KoreaPanel, { activeHotspotSpecies } from "./KoreaPanel";
import StNotice from "./StNotice";
import { SPECIES, SPECIES_BY_ID } from "@/data/species";
import { TRACKS } from "@/data/tracks";
import type { LngLat, Story } from "@/data/types";
import { dayFromDate, doy, wrapDay } from "@/lib/time";
import { ST_ENABLED } from "@/lib/stDistribution";

type Mode = "explore" | "story" | "korea";

const MODES: { id: Mode; label: string }[] = [
  { id: "explore", label: "탐색" },
  { id: "story", label: "스토리" },
  { id: "korea", label: "지금 한국" },
];

const KOREA_VIEW = { center: [127.6, 36.2] as LngLat, zoom: 5.4 };
const WORLD_VIEW = { center: [135, 25] as LngLat, zoom: 1.5 };
const APPROXIMATE_NOTE = "MVP 근사 데이터: 분포와 궤적은 공개 문헌을 참고해 단순화한 재구성이며 실제 관측값이 아닙니다.";

export default function BirdApp() {
  const [mode, setMode] = useState<Mode>("explore");
  const [day, setDay] = useState(() => dayFromDate(new Date()));
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState(8);
  const [visibleIds, setVisibleIds] = useState(() => new Set(SPECIES.map((s) => s.id)));
  const [focusId, setFocusId] = useState<string | null>(null);
  const [cardId, setCardId] = useState<string | null>(null);
  const [showTracks, setShowTracks] = useState(true);
  const [story, setStory] = useState<Story | null>(null);
  const [stepIndex, setStepIndex] = useState(0);
  const [camera, setCamera] = useState<CameraTarget | null>(null);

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

  // 스토리 장면 전환 시 날짜를 앞으로 흘려 보낸다 (너무 멀면 바로 이동)
  const animateDayTo = useCallback((target: number) => {
    cancelAnimationFrame(tweenRef.current);
    const start = dayRef.current;
    const distance = wrapDay(target - start);
    if (distance > 200) {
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
      setPlaying(false);
      animateDayTo(doy(step.day));
      flyTo(step.camera.center, step.camera.zoom);
    },
    [animateDayTo, flyTo],
  );

  const changeMode = (next: Mode) => {
    setMode(next);
    setStory(null);
    setPlaying(false);
    cancelAnimationFrame(tweenRef.current);
    if (next === "korea") {
      jumpToDay(dayFromDate(new Date()));
      setFocusId(null);
      flyTo(KOREA_VIEW.center, KOREA_VIEW.zoom);
    } else {
      setFocusId(null);
      flyTo(WORLD_VIEW.center, WORLD_VIEW.zoom);
    }
  };

  const focusSpecies = (id: string) => {
    setFocusId(id);
    setCardId(id);
    setVisibleIds((prev) => new Set(prev).add(id));
  };

  const storySpeciesId = story ? story.steps[stepIndex].speciesId : null;

  const visibleSpecies = useMemo(
    () => (storySpeciesId ? [SPECIES_BY_ID[storySpeciesId]] : SPECIES.filter((s) => visibleIds.has(s.id))),
    [storySpeciesId, visibleIds],
  );

  const tracks = useMemo(() => {
    if (storySpeciesId) return TRACKS.filter((t) => t.speciesId === storySpeciesId);
    if (mode === "korea" || !showTracks) return [];
    return TRACKS.filter((t) => visibleIds.has(t.speciesId));
  }, [storySpeciesId, mode, showTracks, visibleIds]);

  const wholeDay = Math.floor(day);
  const hotspots = useMemo<FeatureCollection<Point> | null>(() => {
    if (mode !== "korea") return null;
    return {
      type: "FeatureCollection",
      features: activeHotspotSpecies(wholeDay).map(({ hotspot, species }) => ({
        type: "Feature",
        geometry: { type: "Point", coordinates: hotspot.at },
        properties: { name: hotspot.name, active: species.length },
      })),
    };
  }, [mode, wholeDay]);

  const card = cardId ? SPECIES_BY_ID[cardId] : null;

  return (
    <main className="relative h-dvh w-full overflow-hidden bg-slate-950 text-slate-100">
      <Globe
        day={day}
        visibleSpecies={visibleSpecies}
        focusSpeciesId={focusId}
        tracks={tracks}
        hotspots={hotspots}
        camera={camera}
        onSelectSpecies={focusSpecies}
      />

      <aside className="pointer-events-none absolute top-4 bottom-28 left-4 flex w-80 flex-col">
        <div className="pointer-events-auto flex max-h-full flex-col rounded-2xl border border-white/10 bg-slate-950/80 shadow-2xl backdrop-blur">
          <header className="border-b border-white/10 p-4">
            <h1 className="text-xl font-bold tracking-tight">철새의 길</h1>
            <p className="text-xs text-slate-400">계절마다 지구를 가로지르는 새들의 여정</p>
            <nav className="mt-3 flex rounded-lg bg-white/5 p-1 text-sm">
              {MODES.map((m) => (
                <button
                  key={m.id}
                  onClick={() => changeMode(m.id)}
                  className={`flex-1 rounded-md py-1.5 ${mode === m.id ? "bg-amber-400 font-semibold text-slate-950" : "text-slate-300 hover:text-white"}`}
                >
                  {m.label}
                </button>
              ))}
            </nav>
          </header>
          <div className="overflow-y-auto p-4">
            {mode === "explore" && (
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
                onFocus={focusSpecies}
                onShowTracks={setShowTracks}
              />
            )}
            {mode === "story" && (
              <StoryPanel
                story={story}
                stepIndex={stepIndex}
                onOpen={(s) => {
                  setStory(s);
                  goToStep(s, 0);
                }}
                onStep={(i) => story && goToStep(story, i)}
                onExit={() => {
                  setStory(null);
                  setFocusId(null);
                  flyTo(WORLD_VIEW.center, WORLD_VIEW.zoom);
                }}
              />
            )}
            {mode === "korea" && <KoreaPanel day={day} onFocus={focusSpecies} onFlyTo={(c) => flyTo(c, 9)} />}
          </div>
        </div>
      </aside>

      {card && (
        <div className="pointer-events-none absolute top-4 right-14 bottom-28 flex">
          <SpeciesCard species={card} onClose={() => setCardId(null)} />
        </div>
      )}

      <div className="pointer-events-none absolute right-4 bottom-4 left-4 space-y-1">
        <Timeline
          day={day}
          playing={playing}
          speed={speed}
          onDayChange={(d) => {
            setPlaying(false);
            jumpToDay(d);
          }}
          onTogglePlay={() => setPlaying((p) => !p)}
          onSpeedChange={setSpeed}
          onToday={() => jumpToDay(dayFromDate(new Date()))}
        />
        {ST_ENABLED ? (
          <StNotice approximateNote={APPROXIMATE_NOTE} />
        ) : (
          <p className="inline-block rounded bg-slate-950/70 px-2 py-0.5 text-[10px] text-slate-400">{APPROXIMATE_NOTE}</p>
        )}
      </div>
    </main>
  );
}
