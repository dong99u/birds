import type { FeatureCollection, Point } from "geojson";
import type { Region, Species } from "@/data/types";
import { doy, presenceInWindow } from "./time";
import { distanceKm } from "./geo";
import type { LngLat } from "@/data/types";

export function regionPresence(region: Region, day: number): number {
  return presenceInWindow(day, doy(region.from), doy(region.to), region.ramp);
}

/** 문자열 시드 기반 결정적 난수. 새로고침해도 점 배치가 같다 */
function seededRandom(seed: string): () => number {
  let h = 1779033703 ^ seed.length;
  for (let i = 0; i < seed.length; i++) {
    h = Math.imul(h ^ seed.charCodeAt(i), 3432918353);
    h = (h << 13) | (h >>> 19);
  }
  return () => {
    h = Math.imul(h ^ (h >>> 16), 2246822507);
    h = Math.imul(h ^ (h >>> 13), 3266489909);
    h ^= h >>> 16;
    return (h >>> 0) / 4294967296;
  };
}

function gaussian(rand: () => number): number {
  const u = Math.max(rand(), 1e-9);
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * rand());
}

interface SamplePoint {
  at: LngLat;
  regionIndex: number;
}

const sampleCache = new Map<string, SamplePoint[]>();

/** 지역 타원 안에 점을 흩뿌린다. 개체 비중이 큰 지역일수록 점이 많다 */
function samplePoints(species: Species): SamplePoint[] {
  const cached = sampleCache.get(species.id);
  if (cached) return cached;
  const points: SamplePoint[] = [];
  species.regions.forEach((region, regionIndex) => {
    const rand = seededRandom(`${species.id}:${region.id}`);
    const count = Math.round(12 + region.weight * 90);
    for (let i = 0; i < count; i++) {
      const gx = Math.max(-2, Math.min(2, gaussian(rand))) / 2;
      const gy = Math.max(-2, Math.min(2, gaussian(rand))) / 2;
      points.push({
        at: [region.center[0] + gx * region.spread[0], region.center[1] + gy * region.spread[1]],
        regionIndex,
      });
    }
  });
  sampleCache.set(species.id, points);
  return points;
}

export function distributionAt(speciesList: Species[], day: number): FeatureCollection<Point> {
  const features: FeatureCollection<Point>["features"] = [];
  for (const species of speciesList) {
    const weights = species.regions.map((r) => regionPresence(r, day) * r.weight);
    for (const p of samplePoints(species)) {
      const w = weights[p.regionIndex];
      if (w <= 0.01) continue;
      features.push({
        type: "Feature",
        geometry: { type: "Point", coordinates: p.at },
        properties: { species: species.id, w },
      });
    }
  }
  return { type: "FeatureCollection", features };
}

export function regionLabelsAt(speciesList: Species[], day: number): FeatureCollection<Point> {
  const features: FeatureCollection<Point>["features"] = [];
  for (const species of speciesList) {
    for (const region of species.regions) {
      const presence = regionPresence(region, day);
      if (presence <= 0.05) continue;
      features.push({
        type: "Feature",
        geometry: { type: "Point", coordinates: region.center },
        properties: { name: region.name, role: region.role, presence, color: species.color },
      });
    }
  }
  return { type: "FeatureCollection", features };
}

export type KoreaPhase = "arriving" | "staying" | "leaving";

export interface KoreaPresence {
  species: Species;
  presence: number;
  phase: KoreaPhase;
  regionNames: string[];
}

export function koreaScore(species: Species, day: number): number {
  return Math.max(0, ...species.regions.filter((r) => r.inKorea).map((r) => regionPresence(r, day)));
}

/** 오늘 한반도에 머무는 종 목록. 1주 뒤와 비교해 도착 중인지 떠나는 중인지 판단한다 */
export function speciesInKorea(speciesList: Species[], day: number, threshold = 0.15): KoreaPresence[] {
  return speciesList
    .map((species) => {
      const presence = koreaScore(species, day);
      const next = koreaScore(species, day + 7);
      const phase: KoreaPhase = presence >= 0.99 && next >= 0.99 ? "staying" : next >= presence ? "arriving" : "leaving";
      const regionNames = [
        ...new Set(species.regions.filter((r) => r.inKorea && regionPresence(r, day) > threshold).map((r) => r.name)),
      ];
      return { species, presence, phase, regionNames };
    })
    .filter((x) => x.presence > threshold)
    .sort((a, b) => b.presence - a.presence);
}

/** 탐조지 근처(반경 km) 국내 지역의 존재 강도. 가까운 지역이 없으면 종 전체의 국내 존재 강도를 쓴다 */
export function presenceNear(species: Species, at: LngLat, day: number, radiusKm = 60): number {
  const near = species.regions.filter((r) => r.inKorea && distanceKm(r.center, at) <= radiusKm);
  if (near.length === 0) return koreaScore(species, day);
  return Math.max(...near.map((r) => regionPresence(r, day)));
}
