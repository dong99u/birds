/** 서해 물때표 월드의 색. CSS 토큰(globals.css)과 같은 값을 3D 장면에서 쓴다 */
export const TIDE = {
  /** 젖은 갯벌 진흙. 화면 바탕과 시트 */
  mud: "#3b3833",
  mudDeep: "#26241f",
  /** 은회 갯벌 */
  silt: "#8c8a82",
  /** 조개껍질 흰색. 글자와 괘선 */
  shell: "#e9e6df",
  /** 물빛 청록. 바다와 물때 곡선의 물 */
  tide: "#2f6f73",
  sea: "#1b3c3e",
  /** 칠면초 붉은색. 오늘과 주 행동에만 */
  glasswort: "#a8322d",
  land: "#5d5850",
  flat: "#b9b3a6",
} as const;
