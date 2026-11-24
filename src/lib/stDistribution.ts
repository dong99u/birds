import type { FeatureCollection, Point } from "geojson";
import type { LngLat } from "@/data/types";
import { DAYS_IN_YEAR, wrapDay } from "./time";

/**
 * eBird Status & Trends 주간 상대 개체량을 쓸지 정한다.
 * 이용약관상 Cornell Lab의 서면 허가 전에는 웹사이트에 쓸 수 없으므로 로컬에서만 켠다.
 * 파일은 scripts/ebirdst/run.sh가 public/data/st/에 만들고, 저장소에는 넣지 않는다.
 */
export const ST_ENABLED = process.env.NEXT_PUBLIC_DATA_SOURCE === "ebirdst";

export interface StSpecies {
  speciesId: string;
  ebirdCode: string;
  version: number;
  resolution: string;
  /** 주간 추정값마다의 0-based 연중 일자 (52개) */
  weekDays: number[];
  cells: LngLat[];
  /** [주차][칸] 0~255 */
  abundance: number[][];
}

interface StIndex {
  version: number;
  /** 앱 종 id → eBird 종 코드. 파일이 있는 종만 들어 있다 */
  species: Record<string, string>;
}

const BASE = "/data/st";

let indexPromise: Promise<StIndex> | null = null;
const speciesCache = new Map<string, Promise<StSpecies | null>>();

/** 파일이 있는 종 목록. 파이프라인을 돌리지 않았으면 빈 목록이다 */
export function loadStIndex(): Promise<StIndex> {
  indexPromise ??= fetch(`${BASE}/index.json`)
    .then((res) => (res.ok ? (res.json() as Promise<StIndex>) : { version: 0, species: {} }))
    .catch(() => ({ version: 0, species: {} }));
  return indexPromise;
}

export function loadStSpecies(speciesId: string): Promise<StSpecies | null> {
  let cached = speciesCache.get(speciesId);
  if (!cached) {
    cached = fetch(`${BASE}/${speciesId}.json`)
      .then((res) => (res.ok ? (res.json() as Promise<StSpecies>) : null))
      .catch(() => null);
    speciesCache.set(speciesId, cached);
  }
  return cached;
}

/** day를 감싸는 두 주차와 보간 비율. 마지막 주차와 다음 해 첫 주차 사이도 잇는다 */
function bracket(weekDays: number[], day: number): [number, number, number] {
  const d = wrapDay(day);
  const n = weekDays.length;
  for (let i = 0; i < n - 1; i++) {
    if (d >= weekDays[i] && d < weekDays[i + 1]) return [i, i + 1, (d - weekDays[i]) / (weekDays[i + 1] - weekDays[i])];
  }
  const last = weekDays[n - 1];
  const span = weekDays[0] + DAYS_IN_YEAR - last;
  const since = d >= last ? d - last : d + DAYS_IN_YEAR - last;
  return [n - 1, 0, since / span];
}

/** distributionAt와 같은 모양. 가까운 두 주차 값을 선형 보간한다 */
export function stDistributionAt(list: StSpecies[], day: number): FeatureCollection<Point> {
  const features: FeatureCollection<Point>["features"] = [];
  for (const st of list) {
    const [a, b, t] = bracket(st.weekDays, day);
    const rowA = st.abundance[a];
    const rowB = st.abundance[b];
    for (let i = 0; i < st.cells.length; i++) {
      const w = (rowA[i] * (1 - t) + rowB[i] * t) / 255;
      if (w <= 0.01) continue;
      features.push({
        type: "Feature",
        geometry: { type: "Point", coordinates: st.cells[i] },
        properties: { species: st.speciesId, w },
      });
    }
  }
  return { type: "FeatureCollection", features };
}
