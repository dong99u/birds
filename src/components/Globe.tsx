"use client";

import { useEffect, useRef, useState } from "react";
import * as maplibregl from "maplibre-gl";
import type { ExpressionSpecification, GeoJSONSource, StyleSpecification } from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import type { FeatureCollection, Point } from "geojson";
import type { LngLat, Species, Track } from "@/data/types";
import { SPECIES, SPECIES_BY_ID } from "@/data/species";
import { distributionAt, regionLabelsAt } from "@/lib/distribution";
import { ST_ENABLED, loadStIndex, loadStSpecies, stDistributionAt, type StSpecies } from "@/lib/stDistribution";
import { fullPaths, trackFeaturesAt } from "@/lib/tracks";

// MapLibre v6는 워커 위치를 자기 import.meta.url로 찾는데, 번들러를 거치면 그 경로가 틀어진다
maplibregl.setWorkerUrl(new URL("maplibre-gl/dist/maplibre-gl-worker.mjs", import.meta.url).toString());

const BASEMAP = "https://tiles.openfreemap.org/styles/dark";
const EMPTY: FeatureCollection = { type: "FeatureCollection", features: [] };
const DROP_LAYERS = /^(highway|road|railway|aeroway|building|landuse|waterway|place_(other|suburb|village|town))/;
const KO_NAME = ["coalesce", ["get", "name:ko"], ["get", "name_en"], ["get", "name"]];
/** 오버레이 글자도 베이스맵 글리프 서버에 있는 폰트를 써야 한다 (기본값 Open Sans는 404) */
const FONT = ["Noto Sans Regular"];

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
  hotspots: FeatureCollection<Point> | null;
  camera: CameraTarget | null;
  onSelectSpecies: (id: string) => void;
}

function rgba(hex: string, alpha: number): string {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${alpha})`;
}

const APPROX_INTENSITY: ExpressionSpecification = ["interpolate", ["linear"], ["zoom"], 0, 0.7, 6, 2];

/**
 * eBird 칸은 27 km 격자라 근사 분포보다 점이 훨씬 촘촘하다. 같은 세기를 쓰면 밀도가 1을 넘어 한 덩어리로 칠해진다.
 * 반경 안에 들어오는 칸 수가 (반경 / 칸 간격)^2에 비례하므로, 줌마다 그 역수로 세기를 맞춘다. 칸을 묶은 파일은 칸 넓이만큼 키운다.
 */
function stIntensity(resolution: string): ExpressionSpecification {
  const area = (parseFloat(resolution) / 27) ** 2;
  return ["interpolate", ["exponential", 2], ["zoom"], 0, 0.04 * area, 3, 0.3 * area, 5, 0.7 * area, 7, 2.5 * area];
}

const colorOf = (id: string) => SPECIES_BY_ID[id].color;
const nameOf = (id: string) => SPECIES_BY_ID[id].nameKo;

/** 베이스맵을 철새 지도에 맞게 덜어낸다: 도로·건물 제거, 지명 한국어화, 지구본·대기 적용 */
function transformBasemap(_prev: StyleSpecification | undefined, next: StyleSpecification): StyleSpecification {
  return {
    ...next,
    projection: { type: "globe" },
    sky: { "atmosphere-blend": ["interpolate", ["linear"], ["zoom"], 0, 1, 5, 1, 7, 0] },
    layers: next.layers
      .filter((layer) => !DROP_LAYERS.test(layer.id))
      .map((layer) => {
        if (layer.type !== "symbol" || !layer.layout?.["text-field"]) return layer;
        const layout = { ...layer.layout, "text-field": KO_NAME };
        // OpenFreeMap 스타일은 스프라이트에 없는 "circle-11"을 가리킨다 (실제 이름은 circle_11)
        if (layout["icon-image"]) {
          layout["icon-image"] = JSON.parse(JSON.stringify(layout["icon-image"]).replaceAll('"circle-11"', '"circle_11"'));
        }
        return { ...layer, layout };
      }) as StyleSpecification["layers"],
  };
}

function addOverlayLayers(map: maplibregl.Map) {
  map.addSource("dist", { type: "geojson", data: EMPTY });
  map.addSource("region-labels", { type: "geojson", data: EMPTY });
  map.addSource("track-full", { type: "geojson", data: EMPTY });
  map.addSource("track-done", { type: "geojson", data: EMPTY });
  map.addSource("track-head", { type: "geojson", data: EMPTY });
  map.addSource("hotspots", { type: "geojson", data: EMPTY });

  for (const species of SPECIES) {
    map.addLayer({
      id: `heat-${species.id}`,
      type: "heatmap",
      source: "dist",
      filter: ["==", ["get", "species"], species.id],
      paint: {
        "heatmap-weight": ["get", "w"],
        "heatmap-intensity": APPROX_INTENSITY,
        "heatmap-radius": ["interpolate", ["linear"], ["zoom"], 0, 7, 3, 16, 7, 40],
        "heatmap-color": [
          "interpolate",
          ["linear"],
          ["heatmap-density"],
          0,
          "rgba(0,0,0,0)",
          0.12,
          rgba(species.color, 0.2),
          0.5,
          rgba(species.color, 0.6),
          1,
          rgba(species.color, 0.95),
        ],
        "heatmap-opacity": 0.85,
      },
    });
  }

  map.addLayer({
    id: "region-labels",
    type: "symbol",
    source: "region-labels",
    layout: { "text-field": ["get", "name"], "text-font": FONT, "text-size": 12, "text-offset": [0, 1.4], "text-allow-overlap": false },
    paint: {
      "text-color": "#f1f5f9",
      "text-halo-color": "rgba(2,6,23,0.9)",
      "text-halo-width": 1.5,
      "text-opacity": ["interpolate", ["linear"], ["get", "presence"], 0, 0.2, 1, 1],
    },
  });

  map.addLayer({
    id: "track-full",
    type: "line",
    source: "track-full",
    layout: { "line-cap": "round" },
    paint: { "line-color": ["get", "color"], "line-width": 1.2, "line-opacity": 0.35, "line-dasharray": [1, 2] },
  });
  map.addLayer({
    id: "track-done",
    type: "line",
    source: "track-done",
    layout: { "line-cap": "round", "line-join": "round" },
    paint: { "line-color": ["get", "color"], "line-width": 2.5, "line-opacity": 0.9 },
  });
  map.addLayer({
    id: "track-head",
    type: "circle",
    source: "track-head",
    paint: {
      "circle-radius": ["case", ["==", ["get", "moving"], 1], 7, 5],
      "circle-color": ["get", "color"],
      "circle-stroke-color": "#ffffff",
      "circle-stroke-width": 2,
    },
  });
  map.addLayer({
    id: "track-head-label",
    type: "symbol",
    source: "track-head",
    layout: {
      "text-field": ["get", "label"],
      "text-font": FONT,
      "text-size": 11,
      "text-anchor": "left",
      "text-offset": [1, 0],
      "text-justify": "left",
    },
    paint: { "text-color": "#ffffff", "text-halo-color": "rgba(2,6,23,0.95)", "text-halo-width": 1.5 },
  });

  map.addLayer({
    id: "hotspots",
    type: "circle",
    source: "hotspots",
    paint: {
      "circle-radius": ["case", [">", ["get", "active"], 0], 8, 5],
      "circle-color": ["case", [">", ["get", "active"], 0], "#facc15", "#475569"],
      "circle-stroke-color": "#0f172a",
      "circle-stroke-width": 2,
    },
  });
  map.addLayer({
    id: "hotspot-labels",
    type: "symbol",
    source: "hotspots",
    layout: { "text-field": ["get", "name"], "text-font": FONT, "text-size": 12, "text-anchor": "left", "text-offset": [1, 0] },
    paint: {
      "text-color": ["case", [">", ["get", "active"], 0], "#fef9c3", "#94a3b8"],
      "text-halo-color": "rgba(2,6,23,0.95)",
      "text-halo-width": 1.5,
    },
  });
}

/** eBird 파일이 있는 종은 실제 주간 개체량을, 나머지는 근사 분포를 쓴다. 읽는 중인 종은 잠시 비운다 */
function speciesDistribution(
  visibleSpecies: Species[],
  day: number,
  stIds: Set<string> | null,
  stData: Record<string, StSpecies | null>,
): FeatureCollection<Point> {
  if (!ST_ENABLED) return distributionAt(visibleSpecies, day);
  if (!stIds) return EMPTY as FeatureCollection<Point>;
  const real: StSpecies[] = [];
  const approx: Species[] = [];
  for (const species of visibleSpecies) {
    const data = stData[species.id];
    if (!stIds.has(species.id) || data === null) approx.push(species);
    else if (data) real.push(data);
  }
  const features = [...distributionAt(approx, day).features, ...stDistributionAt(real, day).features];
  return { type: "FeatureCollection", features };
}

export default function Globe({ day, visibleSpecies, focusSpeciesId, tracks, hotspots, camera, onSelectSpecies }: Props) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const [ready, setReady] = useState(false);
  // eBird 파일이 있는 종 id (null = 목록을 읽는 중). 플래그가 꺼져 있으면 빈 집합이다
  const [stIds, setStIds] = useState<Set<string> | null>(() => (ST_ENABLED ? null : new Set()));
  // 종별 eBird 데이터. null이면 읽기에 실패해 근사 분포를 쓴다
  const [stData, setStData] = useState<Record<string, StSpecies | null>>({});
  const onSelectRef = useRef(onSelectSpecies);
  useEffect(() => {
    onSelectRef.current = onSelectSpecies;
  });

  useEffect(() => {
    const map = new maplibregl.Map({
      container: containerRef.current!,
      center: [135, 25],
      zoom: 1.5,
      attributionControl: { compact: true },
    });
    map.setStyle(BASEMAP, { transformStyle: transformBasemap });
    map.addControl(new maplibregl.NavigationControl({ showCompass: false }), "top-right");
    map.on("load", () => {
      addOverlayLayers(map);
      setReady(true);
    });
    map.on("click", "track-head", (e) => {
      const speciesId = e.features?.[0]?.properties?.speciesId as string | undefined;
      if (speciesId) onSelectRef.current(speciesId);
    });
    map.on("mouseenter", "track-head", () => (map.getCanvas().style.cursor = "pointer"));
    map.on("mouseleave", "track-head", () => (map.getCanvas().style.cursor = ""));
    mapRef.current = map;
    return () => {
      map.remove();
      mapRef.current = null;
    };
  }, []);

  useEffect(() => {
    if (!ST_ENABLED) return;
    loadStIndex().then((index) => setStIds(new Set(Object.keys(index.species))));
  }, []);

  useEffect(() => {
    if (!stIds) return;
    for (const species of visibleSpecies) {
      if (!stIds.has(species.id)) continue;
      loadStSpecies(species.id).then((data) =>
        setStData((prev) => (species.id in prev ? prev : { ...prev, [species.id]: data })),
      );
    }
  }, [stIds, visibleSpecies]);

  useEffect(() => {
    const map = mapRef.current;
    if (!ready || !map) return;
    const visible = new Set(visibleSpecies.map((s) => s.id));
    for (const species of SPECIES) {
      const id = `heat-${species.id}`;
      map.setLayoutProperty(id, "visibility", visible.has(species.id) ? "visible" : "none");
      map.setPaintProperty(id, "heatmap-opacity", !focusSpeciesId || focusSpeciesId === species.id ? 0.85 : 0.2);
    }
    (map.getSource("track-full") as GeoJSONSource).setData(fullPaths(tracks, colorOf));
  }, [ready, visibleSpecies, focusSpeciesId, tracks]);

  useEffect(() => {
    const map = mapRef.current;
    if (!ST_ENABLED || !ready || !map) return;
    for (const species of SPECIES) {
      const data = stData[species.id];
      map.setPaintProperty(`heat-${species.id}`, "heatmap-intensity", data ? stIntensity(data.resolution) : APPROX_INTENSITY);
    }
  }, [ready, stData]);

  // 시간이 흐를 때마다 분포·궤적 갱신. 분포는 하루 단위로만 다시 계산한다
  const wholeDay = Math.floor(day);
  useEffect(() => {
    const map = mapRef.current;
    if (!ready || !map) return;
    (map.getSource("dist") as GeoJSONSource).setData(speciesDistribution(visibleSpecies, wholeDay, stIds, stData));
    const focus = focusSpeciesId ? [SPECIES_BY_ID[focusSpeciesId]] : [];
    (map.getSource("region-labels") as GeoJSONSource).setData(regionLabelsAt(focus, wholeDay));
  }, [ready, visibleSpecies, focusSpeciesId, wholeDay, stIds, stData]);

  useEffect(() => {
    const map = mapRef.current;
    if (!ready || !map) return;
    const { lines, heads } = trackFeaturesAt(tracks, day, colorOf, nameOf);
    (map.getSource("track-done") as GeoJSONSource).setData(lines);
    (map.getSource("track-head") as GeoJSONSource).setData(heads);
  }, [ready, tracks, day]);

  useEffect(() => {
    const map = mapRef.current;
    if (!ready || !map) return;
    (map.getSource("hotspots") as GeoJSONSource).setData(hotspots ?? EMPTY);
  }, [ready, hotspots]);

  useEffect(() => {
    const map = mapRef.current;
    if (!ready || !map || !camera) return;
    map.flyTo({ center: camera.center, zoom: camera.zoom, duration: 2600, essential: true });
  }, [ready, camera]);

  // maplibre-gl.css가 컨테이너에 position: relative를 덮어쓰므로 배치는 바깥 div가 맡는다
  return (
    <div className="absolute inset-0">
      <div ref={containerRef} className="h-full w-full" />
    </div>
  );
}
