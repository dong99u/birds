import type { Hotspot } from "./types";

/** 국내 주요 탐조지. 종 목록은 이 MVP에 등록된 종만 연결한다. */
export const HOTSPOTS: Hotspot[] = [
  {
    id: "cheonsu",
    name: "천수만 (서산·홍성)",
    at: [126.42, 36.62],
    description: "간척 농경지와 호수가 맞닿은 곳. 가을·봄에 가창오리 군무와 흑두루미 무리를 볼 수 있습니다.",
    speciesIds: ["baikal-teal", "hooded-crane"],
  },
  {
    id: "geum",
    name: "금강하구·유부도 (서천·군산)",
    at: [126.65, 36.02],
    description: "가창오리 월동지이자 도요물떼새의 핵심 중간 기착지. 넓적부리도요가 들르는 곳으로 유명합니다.",
    speciesIds: ["baikal-teal", "spoon-billed-sandpiper", "bar-tailed-godwit", "great-knot"],
  },
  {
    id: "suncheon",
    name: "순천만",
    at: [127.5, 34.85],
    description: "흑두루미 월동지. 갈대숲과 넓은 갯벌, 두루미를 위해 정비한 들녘이 있습니다.",
    speciesIds: ["hooded-crane"],
  },
  {
    id: "cheorwon",
    name: "철원평야",
    at: [127.3, 38.22],
    description: "민간인통제선 인근 논에서 재두루미가 겨울을 납니다.",
    speciesIds: ["white-naped-crane"],
  },
  {
    id: "ganghwa",
    name: "강화 갯벌·한강하구",
    at: [126.45, 37.62],
    description: "저어새의 세계 최대 번식지 인근. 봄~가을 갯벌에서 먹이를 찾는 저어새를 볼 수 있습니다.",
    speciesIds: ["black-faced-spoonbill", "white-naped-crane"],
  },
  {
    id: "nakdong",
    name: "낙동강하구 (부산)",
    at: [128.95, 35.08],
    description: "큰고니를 비롯한 고니류와 오리류의 대표 월동지입니다.",
    speciesIds: ["whooper-swan"],
  },
  {
    id: "donglim",
    name: "고창 동림저수지",
    at: [126.65, 35.45],
    description: "한겨울 가창오리 군무를 볼 수 있는 저수지입니다.",
    speciesIds: ["baikal-teal"],
  },
  {
    id: "gyeongpo",
    name: "강릉 경포호",
    at: [128.9, 37.8],
    description: "동해안 석호. 겨울에 큰고니가 찾아옵니다.",
    speciesIds: ["whooper-swan"],
  },
];
