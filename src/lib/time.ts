/** 연중 일자(day-of-year, 0~364) 기반 시간 유틸. 서비스 전체가 "평년 1년"을 순환하는 시간축을 쓴다. */

export const DAYS_IN_YEAR = 365;

const MONTH_START = [0, 31, 59, 90, 120, 151, 181, 212, 243, 273, 304, 334];

/** "MM-DD" → 0-based day-of-year (평년 기준) */
export function doy(mmdd: string): number {
  const [m, d] = mmdd.split("-").map(Number);
  return MONTH_START[m - 1] + d - 1;
}

export function wrapDay(day: number): number {
  return ((day % DAYS_IN_YEAR) + DAYS_IN_YEAR) % DAYS_IN_YEAR;
}

export function dayFromDate(date: Date): number {
  const m = date.getMonth();
  const d = date.getDate();
  // 2/29는 2/28로 취급
  return Math.min(MONTH_START[m] + d - 1, DAYS_IN_YEAR - 1);
}

export function monthOfDay(day: number): number {
  const d = wrapDay(day);
  let m = 11;
  while (MONTH_START[m] > d) m--;
  return m;
}

export function formatDay(day: number): string {
  const d = wrapDay(Math.floor(day));
  const m = monthOfDay(d);
  return `${m + 1}월 ${d - MONTH_START[m] + 1}일`;
}

export function weekOfDay(day: number): number {
  return Math.min(Math.floor(wrapDay(day) / 7), 51) + 1;
}

export const MONTH_TICKS = MONTH_START.map((start, i) => ({ day: start, label: `${i + 1}월` }));

/** a에서 b로 순방향(시간이 흐르는 방향)으로 가는 일 수 */
function forwardDistance(a: number, b: number): number {
  return wrapDay(b - a);
}

/**
 * 체류 창(window) 안에서의 존재 강도 0~1.
 * from~to 구간은 1, 앞뒤 ramp 일 동안 선형으로 증감한다. 연말을 넘는 구간(예: 11-01 ~ 03-15)도 처리한다.
 */
export function presenceInWindow(day: number, from: number, to: number, ramp: number): number {
  const span = forwardDistance(from, to);
  const sinceFrom = forwardDistance(from, day);
  if (sinceFrom <= span) return 1;
  const beforeFrom = forwardDistance(day, from);
  const afterTo = forwardDistance(to, day);
  if (ramp <= 0) return 0;
  return Math.max(0, 1 - Math.min(beforeFrom, afterTo) / ramp);
}
