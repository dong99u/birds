"use client";

import { useEffect, useRef, useState } from "react";
import type { LngLat, Species, Track } from "@/data/types";
import { SPECIES, SPECIES_BY_ID } from "@/data/species";
import { regionLabelsAt } from "@/lib/distribution";
import { useDistribution } from "@/lib/useDistribution";
import { GlobeScene, type HeadState, type HotspotPin, type SceneSpecies, type ViewInfo } from "@/lib/globe/scene";

export interface CameraTarget {
  center: LngLat;
  zoom: number;
  /** 같은 위치로 다시 이동할 때도 반응하도록 쓰는 키 */
  key: string;
}

interface Props {
  day: number;
  visibleSpecies: Species[];
  focusSpeciesId: string | null;
  tracks: Track[];
  hotspots: HotspotPin[];
  camera: CameraTarget | null;
  onSelectSpecies: (id: string) => void;
  onSelectHotspot: (id: string) => void;
  onView: (view: ViewInfo) => void;
  onHeads: (heads: HeadState[]) => void;
}

export const SPECIES_NUMBER: Record<string, string> = Object.fromEntries(
  SPECIES.map((s, i) => [s.id, String(i + 1).padStart(2, "0")]),
);

const speciesOf = (id: string): SceneSpecies => {
  const s = SPECIES_BY_ID[id];
  return { id, nameKo: s.nameKo, color: s.color, lengthCm: s.lengthCm, number: SPECIES_NUMBER[id] };
};
const colorOf = (id: string) => SPECIES_BY_ID[id].color;

export default function Globe3D({
  day,
  visibleSpecies,
  focusSpeciesId,
  tracks,
  hotspots,
  camera,
  onSelectSpecies,
  onSelectHotspot,
  onView,
  onHeads,
}: Props) {
  const containerRef = useRef<HTMLDivElement>(null);
  const sceneRef = useRef<GlobeScene | null>(null);
  const handlers = useRef({ onSelectSpecies, onSelectHotspot, onView, onHeads });
  useEffect(() => {
    handlers.current = { onSelectSpecies, onSelectHotspot, onView, onHeads };
  });

  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let scene: GlobeScene;
    try {
      scene = new GlobeScene(containerRef.current!, {
        onSelectSpecies: (id) => handlers.current.onSelectSpecies(id),
        onSelectHotspot: (id) => handlers.current.onSelectHotspot(id),
        onView: (v) => handlers.current.onView(v),
        onContextLost: () => setFailed(true),
      });
    } catch {
      // WebGL을 쓸 수 없는 브라우저: 지구본 자리에 안내만 남기고 나머지 화면은 그대로 쓴다
      queueMicrotask(() => setFailed(true));
      return;
    }
    sceneRef.current = scene;
    return () => {
      scene.dispose();
      sceneRef.current = null;
    };
  }, []);

  const wholeDay = Math.floor(day);
  const points = useDistribution(visibleSpecies, wholeDay);

  useEffect(() => {
    sceneRef.current?.setFocus(focusSpeciesId);
  }, [focusSpeciesId]);

  useEffect(() => {
    sceneRef.current?.setDistribution(points, colorOf);
  }, [points, focusSpeciesId]);

  useEffect(() => {
    const scene = sceneRef.current;
    if (!scene) return;
    const focus = focusSpeciesId ? [SPECIES_BY_ID[focusSpeciesId]] : [];
    scene.setRegionTags(
      regionLabelsAt(focus, wholeDay).features.map((f) => ({
        name: f.properties!.name as string,
        at: f.geometry.coordinates as LngLat,
        presence: f.properties!.presence as number,
      })),
    );
  }, [focusSpeciesId, wholeDay]);

  useEffect(() => {
    const scene = sceneRef.current;
    if (!scene) return;
    scene.setTracks(tracks, speciesOf, day);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- 날짜 변경은 아래 효과가 맡는다
  }, [tracks]);

  useEffect(() => {
    const scene = sceneRef.current;
    if (!scene) return;
    scene.setDay(day);
    handlers.current.onHeads(scene.heads());
  }, [day, tracks]);

  useEffect(() => {
    sceneRef.current?.setHotspots(hotspots);
  }, [hotspots]);

  useEffect(() => {
    if (camera) sceneRef.current?.flyTo(camera.center, camera.zoom);
  }, [camera]);

  return (
    <div ref={containerRef} className="absolute inset-0 overflow-hidden">
      {failed && (
        <div className="absolute inset-0 grid place-items-center p-8 text-center">
          <p className="max-w-sm text-sm leading-relaxed text-shell-dim">
            이 브라우저에서는 3D 지구본을 그릴 수 없습니다. 하드웨어 가속을 켜거나 다른 브라우저로 열어 주세요. 오른쪽 표와 아래 물때 곡선은 그대로
            쓸 수 있습니다.
          </p>
        </div>
      )}
    </div>
  );
}
