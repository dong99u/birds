# 데이터 출처

철새의 길이 쓰거나 쓸 예정인 데이터의 출처, 접근 방법, 이용 조건이다. 이용 조건은 2026년 11월 작성 시점에 알려진 내용이다. 공개 배포 전에 각 사이트의 약관을 다시 확인한다.

## 지금 쓰는 데이터

| 데이터 | 위치 | 출처 | 비고 |
| --- | --- | --- | --- |
| 종 분포 | `src/data/species.ts` | 도감과 공개 문헌을 참고해 손으로 만든 근사값 | 실제 관측값이 아니다 |
| 개체 궤적 | `src/data/tracks.ts` | 위성추적 연구 사례의 경로와 시기를 참고해 재구성 | 실제 개체 기록이 아니다 |
| 탐조지 | `src/data/hotspots.ts` | 국내 주요 탐조지 | 좌표는 대략적인 중심점이다 |
| 종 사진 | `src/data/media.json` | Wikimedia Commons | 사진마다 저작자와 라이선스를 저장하고 화면에 표시한다 |
| 울음소리 | `src/data/calls.json`, `public/audio/calls/` | Wikimedia Commons | CC0, CC BY, CC BY-SA 녹음만 쓴다. 녹음자, 라이선스, 원본 링크, 자른 구간을 저장하고 종 카드에 표시한다 |
| 해안선 | `public/geo/` | Natural Earth 1:50m(전 세계), 1:10m(한반도·서해), world-atlas 패키지 | 퍼블릭 도메인. `node scripts/build-land.mjs`로 다시 만든다 |
| 서해 갯벌 띠 | `src/lib/globe/texture.ts` | 서해(황해) 해안선을 따라 그린 대략적 범위 | 실제 갯벌 경계 자료가 아니다. 범례에 "대략적 범위"로 표시한다 |

### 사진 갱신

`src/data/species.ts`의 `wikiTitle`(영문 Wikipedia 문서 제목)로 대표 사진을 찾는다. 다음 명령은 사진 URL, 원본 페이지, 저작자, 라이선스를 `src/data/media.json`에 다시 쓴다.

```sh
node scripts/fetch-media.mjs
```

Wikipedia API는 요청이 몰리면 HTTP 429를 돌려준다. 스크립트는 요청마다 1.5초를 쉬고, 429를 받으면 다시 시도한다.

## 2단계에서 쓸 데이터

### eBird Status & Trends

- 내용은 종별 주간 상대 개체량 래스터다. 연 1회 갱신된다.
- 내려받을 때는 R 패키지 `ebirdst`를 쓴다.
- 접근 키는 2026년 11월 24일에 받았고 2027년 5월 22일에 만료된다. 키는 저장소에 넣지 않고 로컬 `.env.local`의 `EBIRDST_KEY`에 둔다. `.env*`는 `.gitignore`에 들어 있다.
- 신청 내용은 다음과 같다. 비상업, 개인 프로젝트, 용도는 웹사이트와 교육, 종 수는 11~25종이다. 웹 사용에 대한 서면 허가 연락을 요청했다.

#### 웹사이트 사용에는 서면 허가가 필요하다

이용약관(2023년 10월 30일 판) 3절은 용도별 허용 범위를 정한다. 여러 용도에 해당하면 가장 엄격한 용도의 조건을 따른다. 이 서비스에 해당하는 두 용도는 다음과 같다.

| 용도 | Data Products 사용 |
| --- | --- |
| 교육 자료, 비영리 소프트웨어 포함 | 100종까지 인용 표기와 함께 쓸 수 있다 |
| 웹사이트, 웹 플랫폼, 모바일 앱 | Cornell Lab의 사전 서면 동의 없이는 쓸 수 없다 |

웹사이트 조건이 더 엄격하므로, 키가 있어도 Cornell Lab의 서면 허가를 받기 전에는 이 데이터로 만든 분포를 공개 사이트에 올리지 않는다. 로컬에서 파이프라인을 만들고 시험하는 일은 허가를 기다리는 동안 진행한다. 허가 문의는 `ebird@cornell.edu`로 한다.

#### 허가를 받으면 화면에 넣어야 하는 것

- 권장 인용문 전체와 DOI. 인용문은 `https://ebird.org/science/status-and-trends/recommended-citation`에 있다.
- `https://ebird.org/science/status-and-trends` 링크
- 다음 면책 문구 원문

> This material uses data from the eBird Status and Trends Project at the Cornell Lab of Ornithology, eBird.org. Any opinions, findings, and conclusions or recommendations expressed in this material are those of the author(s) and do not necessarily reflect the views of the Cornell Lab of Ornithology.

#### 로컬 미리보기 파이프라인

허가를 기다리는 동안 로컬에서만 실제 분포를 본다. R, `ebirdst`, `terra`가 필요하다(Homebrew: `brew install r gdal proj geos udunits`, R에서 `install.packages(c("terra", "ebirdst", "jsonlite"))`).

```sh
scripts/ebirdst/run.sh
NEXT_PUBLIC_DATA_SOURCE=ebirdst npm run dev
```

- `run.sh`는 `.env.local`의 `EBIRDST_KEY`를 환경 변수로 R에 넘긴다. 키를 출력하지 않는다.
- 원본 GeoTIFF는 `data/ebirdst/`에, 변환 결과는 `public/data/st/`에 쓴다. 둘 다 `.gitignore` 대상이다. 이미 받은 파일은 다시 받지 않는다.
- 27 km 주간 상대 개체량을 경도 20~180, -180~-140, 위도 -50~80으로 자르고, 종마다 0이 아닌 값의 99백분위로 나눠 0~255로 양자화한다. 파일이 2 MB를 넘으면 칸을 2x2씩 묶는다.
- 2023판에는 흑두루미, 재두루미, 가창오리 모델이 없다. 이 세 종은 근사 분포를 계속 쓴다.
- 플래그가 없으면 앱은 근사 분포만 쓴다. 플래그를 켜면 화면 아래에 면책 문구, Status & Trends 링크, "로컬 미리보기, 공개 허가 대기 중" 표시가 붙는다.

#### 허가를 받지 못하면

다음 대안 중에서 고른다.

- GBIF의 CC0, CC BY 관찰 기록으로 주간 분포를 직접 추정한다. 표본 편향 보정이 필요하다.
- 지금처럼 문헌 기반 근사 분포를 유지하고, 국내 구간만 국립생물자원관 센서스로 보정한다.

### eBird API 2.0

- 내용은 지역별 최근 관찰 기록이다. 한국의 지역 코드는 `KR`이다.
- 키는 `https://ebird.org/api/keygen`에서 발급한다.
- 키를 브라우저 코드에 넣지 않는다. 서버를 거쳐 호출한다.

### Movebank

- 내용은 연구 단위로 올라온 동물 위치추적 데이터다.
- 연구마다 공개 범위와 라이선스가 다르다. 일반 공개 연구도 내려받기 전에 라이선스 동의가 필요할 수 있다.
- Movebank Data Repository에 DOI와 함께 게시된 데이터셋은 라이선스가 명시되어 있어 서비스에 쓰기 쉽다. 이 데이터셋을 먼저 찾는다.

### xeno-canto

- 내용은 새 울음소리 녹음이다.
- 녹음마다 Creative Commons 라이선스가 다르다. 비상업(NC)이나 변경금지(ND) 조건이 붙은 녹음이 많다.
- 앱 안에서 재생하는 녹음은 xeno-canto가 아니라 Wikimedia Commons에서 가져온다. Commons에 올라온 xeno-canto 녹음 가운데 라이선스가 맞는 것도 여기 포함된다. 종 카드에는 "더 많은 녹음" 링크로 xeno-canto 종 페이지를 건다.
- xeno-canto API v3는 키가 필요하다. 직접 가져오려면 NC·ND 녹음을 걸러 내고 녹음별 라이선스를 저장해야 한다.

### 국내 자료

- 국립생물자원관의 겨울철 조류 동시 센서스는 국내 월동 개체 수를 해마다 집계한다. 가창오리, 흑두루미, 큰고니의 국내 분포를 보정하는 데 쓸 수 있다. 공개 형식과 이용 조건은 아직 확인하지 않았다.
