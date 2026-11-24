export type LngLat = [number, number];

export type RegionRole = "breeding" | "wintering" | "stopover";

export type IucnStatus = "LC" | "NT" | "VU" | "EN" | "CR";

/** 종 단위 분포를 구성하는 계절 지역. 주간 분포는 지역별 체류 창(window)을 시간에 따라 합성해 만든다. */
export interface Region {
  id: string;
  name: string;
  role: RegionRole;
  center: LngLat;
  /** 경도·위도 방향 퍼짐(도). 타원 안에 점을 흩뿌린다 */
  spread: [number, number];
  /** 상대적 개체 비중 (종 내부 비교용, 0~1) */
  weight: number;
  /** "MM-DD" 체류 시작·끝. 연말을 넘어가도 된다 */
  from: string;
  to: string;
  /** 도착·출발 전후로 서서히 늘고 주는 기간(일) */
  ramp: number;
  inKorea?: boolean;
}

export interface Species {
  id: string;
  nameKo: string;
  nameEn: string;
  scientific: string;
  iucn: IucnStatus;
  lengthCm: string;
  color: string;
  /** 한국에서의 체류 유형 */
  koreaStatus: "여름철새" | "겨울철새" | "나그네새";
  summary: string;
  facts: string[];
  breedingSummary: string;
  winteringSummary: string;
  regions: Region[];
  /** Wikipedia(영문) 문서 제목 — 대표 사진을 가져오는 데 쓴다 */
  wikiTitle: string;
}

export interface TrackPoint {
  /** 트랙 시작 연도 기준 일자. 다음 해로 넘어가면 365를 더한 값을 쓴다 */
  day: number;
  at: LngLat;
  place: string;
}

export interface Track {
  id: string;
  speciesId: string;
  label: string;
  note: string;
  points: TrackPoint[];
}

export interface Hotspot {
  id: string;
  name: string;
  at: LngLat;
  description: string;
  speciesIds: string[];
}

export interface StoryStep {
  title: string;
  body: string;
  speciesId: string;
  day: string;
  camera: { center: LngLat; zoom: number };
}

export interface Story {
  id: string;
  title: string;
  subtitle: string;
  steps: StoryStep[];
}
