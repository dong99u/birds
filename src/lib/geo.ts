import type { LngLat } from "@/data/types";

const RAD = Math.PI / 180;

type Vec3 = [number, number, number];

function toVec([lng, lat]: LngLat): Vec3 {
  const φ = lat * RAD;
  const λ = lng * RAD;
  return [Math.cos(φ) * Math.cos(λ), Math.cos(φ) * Math.sin(λ), Math.sin(φ)];
}

function toLngLat([x, y, z]: Vec3): LngLat {
  return [Math.atan2(y, x) / RAD, Math.atan2(z, Math.hypot(x, y)) / RAD];
}

export function angularDistance(a: LngLat, b: LngLat): number {
  const va = toVec(a);
  const vb = toVec(b);
  const dot = Math.min(1, Math.max(-1, va[0] * vb[0] + va[1] * vb[1] + va[2] * vb[2]));
  return Math.acos(dot);
}

export function distanceKm(a: LngLat, b: LngLat): number {
  return angularDistance(a, b) * 6371;
}

export function interpolateGreatCircle(a: LngLat, b: LngLat, t: number): LngLat {
  const ω = angularDistance(a, b);
  if (ω < 1e-9) return a;
  const va = toVec(a);
  const vb = toVec(b);
  const sa = Math.sin((1 - t) * ω) / Math.sin(ω);
  const sb = Math.sin(t * ω) / Math.sin(ω);
  return toLngLat([sa * va[0] + sb * vb[0], sa * va[1] + sb * vb[1], sa * va[2] + sb * vb[2]]);
}

/** 대권 경로를 촘촘한 점들로 나눈다 (끝점 포함) */
export function densify(a: LngLat, b: LngLat, stepKm = 150): LngLat[] {
  const n = Math.max(1, Math.ceil(distanceKm(a, b) / stepKm));
  return Array.from({ length: n + 1 }, (_, i) => interpolateGreatCircle(a, b, i / n));
}

/**
 * 연속된 좌표열을 날짜변경선(±180°)에서 잘라 MultiLineString 조각으로 만든다.
 * 알래스카→뉴질랜드처럼 태평양을 건너는 경로가 지도 반대편으로 그어지는 것을 막는다.
 */
export function splitAtAntimeridian(coords: LngLat[]): LngLat[][] {
  if (coords.length === 0) return [];
  const parts: LngLat[][] = [[coords[0]]];
  for (let i = 1; i < coords.length; i++) {
    const [lng0, lat0] = coords[i - 1];
    const [lng1, lat1] = coords[i];
    const delta = lng1 - lng0;
    if (Math.abs(delta) > 180) {
      // 날짜변경선을 넘는다: 펼친 경도에서 교차 위도를 선형 보간
      const unwrapped1 = delta > 0 ? lng1 - 360 : lng1 + 360;
      const edge = delta > 0 ? -180 : 180;
      const t = (edge - lng0) / (unwrapped1 - lng0);
      const lat = lat0 + (lat1 - lat0) * t;
      parts[parts.length - 1].push([edge, lat]);
      parts.push([[-edge, lat]]);
    }
    parts[parts.length - 1].push(coords[i]);
  }
  return parts;
}
