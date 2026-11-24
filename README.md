# 철새의 길

한국을 찾는 철새 10종의 계절 분포와 이동 경로를 3D 지구본에서 보여주는 교육용 웹 앱이다. 기획과 단계별 범위는 [PRD](docs/PRD.md)에, 데이터 출처와 이용 조건은 [데이터 출처](docs/data-sources.md)에 있다.

## 실행

```sh
npm install
npm run dev
```

`http://localhost:3000`을 연다.

## 구조

| 경로 | 내용 |
| --- | --- |
| `src/data/` | 종, 개체 궤적, 탐조지, 스토리, 사진 정보 |
| `src/lib/` | 날짜 계산, 분포 생성, 대권 경로와 날짜변경선 처리 |
| `src/components/` | 지구본, 시간 슬라이더, 패널, 종 카드 |
| `scripts/fetch-media.mjs` | Wikimedia에서 종 사진과 라이선스 정보를 가져온다 |
| `scripts/ebirdst/` | eBird Status & Trends 주간 개체량을 종별 JSON으로 바꾼다. 로컬 미리보기 전용이다([데이터 출처](docs/data-sources.md)) |

## 데이터 주의

분포와 궤적은 공개 문헌을 참고한 근사 재구성이며 실제 관측값이 아니다. 2단계에서 eBird Status & Trends와 Movebank 데이터로 교체한다.
