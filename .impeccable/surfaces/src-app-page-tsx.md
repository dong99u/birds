---
version: 1
slug: "src-app-page-tsx"
primary_target: "src/app/page.tsx"
related_targets: ["src/components/BirdApp.tsx"]
---

# 철새의 길: 메인 화면 (지구본 앱)

Scope: `/` 전체. 지구본, 물때 곡선 시간축, 물때표 시트(지금 한국 · 이야기 · 모든 종), 종 카드, 소리.
Visitor mode: Experience. 지구 위의 이동 자체가 첫 화면을 이끈다.

Audience/job: 탐조 입문자가 "이번 계절 한국에 어떤 철새가 있고 어디로 가면 보나"를 알아내고, 그 새가 어디서 와서 어디로 가는지 체감한다.
Proof/content: species.ts, tracks.ts(재구성 예시), stories.ts, hotspots.ts, media.json(사진 저작자), calls.json(울음소리 저작자·라이선스).
Constraints: 재구성 데이터 표시 유지, eBird S&T 미리보기(StNotice) 경로 유지, 민감종 위치 보호, 색 외 두 번째 단서(번호·이름), 전부 키보드 조작.
User asks (2026-11-24): 지금 디자인이 싫다(흔한 대시보드, 패널이 지구를 가림, 밋밋하고 정적, 정보 구조 헷갈림). 3D(Three.js 지구 + 3D로 나는 새)와 소리(합성 환경음 + 실제 울음소리).

## Direction contract

THESIS: 서해 갯벌의 물때표가 1년의 시간축이 된다. 철새는 밀물처럼 들어오고 썰물처럼 빠지며, 3D 지구는 썰물 뒤 젖은 갯벌처럼 은회색으로 빛난다. 거부하는 기본값: 지도 + 왼쪽 반투명 사이드바 + 아래 슬라이더 대시보드.

OWN-WORLD: 갯벌 진흙 #3b3833 바탕과 시트, 은회 갯벌 #8c8a82, 조개껍질 흰색 #e9e6df 글자, 물빛 청록 #2f6f73 바다와 물때 곡선의 물, 칠면초 붉은색 #a8322d는 '오늘'과 주 행동에만. 물때표 격자 문법: 각진 행을 진흙빛으로 번갈아 칠하고, 열을 맞춘 표 숫자, 종 번호, 들물·참·날물을 그린 SVG 기호를 쓴다. 글꼴은 굵은 고딕 하나(Gothic A1). 명조 제목, 가는 괘선 목록, 둥근 카드·타일, 유리와 블러는 쓰지 않는다. (2026-11-24 사용자 요청 "에디토리얼 느낌 없애줘"를 반영해 고쳐 씀)

STORY: 방문자는 젖은 갯벌빛 지구 위로 새가 호를 그리며 나는 것을 보고, 물때 곡선을 재생하거나 끌어 계절을 흘려 보낸다. 해가 계절 따라 기울고, 바람·파도·날갯짓 소리가 난다. 종을 열어 실제 울음소리를 듣고, '지금 한국' 표에서 이번 주 갈 탐조지를 고른다.

FIRST VIEWPORT: 지구가 화면 가운데 왼쪽에 높이 약 80%로 떠 있고 동아시아를 향한다. 쉴 때 경로는 옅고 서해 위에는 이름표를 두지 않는다. (2026-11-24 사용자 승인으로 수정: "서해 갯벌이 반짝인다"는 약속은 첫 화면이 아니라 한반도 확대 화면에서 지킨다.) 왼쪽 위에 큰 날짜 숫자, 절기, 지금 한국에 머무는 종 수. 아래 전체 폭에 높이 약 120px인 물때 곡선(1년 동안 한국 체류 종 수), 왼쪽 끝 재생, 오늘 커서는 칠면초색. 오른쪽에 폭 380px 물때표 시트, 탭 [지금 한국 | 이야기 | 모든 종], 기본은 지금 한국. 오른쪽 위 소리 켜기. 주 행동: 재생 버튼과 지금 한국 표의 탐조지 행.

FORM: 서해 물때표. 내 grounded 목록 1위(IMPECCABLE'S PICK, 사용자가 선택). seed:b027beb5b20a01ee

FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance

Signature interaction: 물때 곡선을 끌면 해의 기울기, 새의 위치와 날갯짓, 환경음이 함께 움직인다.
Motion grammar: 조수처럼 느린 ease-out. 화면 전환은 카메라 비행 하나로 하고, 요소마다 등장 효과를 넣지 않는다.

Unresolved: 서비스 이름(임시), xeno-canto 대신 Commons 녹음을 쓰는 데 따른 종별 공백.
