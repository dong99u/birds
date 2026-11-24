import { doy, wrapDay } from "./time";

/** 24절기. 날짜는 해마다 하루쯤 달라지는 평균값이다 */
const TERMS: [string, string][] = [
  ["소한", "01-05"], ["대한", "01-20"], ["입춘", "02-04"], ["우수", "02-19"], ["경칩", "03-05"], ["춘분", "03-20"],
  ["청명", "04-04"], ["곡우", "04-20"], ["입하", "05-05"], ["소만", "05-21"], ["망종", "06-05"], ["하지", "06-21"],
  ["소서", "07-07"], ["대서", "07-22"], ["입추", "08-07"], ["처서", "08-23"], ["백로", "09-07"], ["추분", "09-23"],
  ["한로", "10-08"], ["상강", "10-23"], ["입동", "11-07"], ["소설", "11-22"], ["대설", "12-07"], ["동지", "12-21"],
];

export const SOLAR_TERMS = TERMS.map(([name, mmdd]) => ({ name, day: doy(mmdd) }));

/** 그날이 속한 절기 */
export function solarTermOf(day: number): string {
  const d = wrapDay(Math.floor(day));
  let current = SOLAR_TERMS[SOLAR_TERMS.length - 1];
  for (const term of SOLAR_TERMS) if (term.day <= d) current = term;
  return current.name;
}
