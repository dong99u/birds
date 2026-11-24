#!/usr/bin/env bash
# eBird Status & Trends 주간 상대 개체량을 내려받아 public/data/st/{speciesId}.json으로 변환한다.
# 실행: scripts/ebirdst/run.sh
#
# 이용약관상 Cornell Lab의 서면 허가 전에는 이 데이터를 웹사이트에 쓸 수 없다.
# 원본(data/ebirdst/)과 결과물(public/data/st/)은 .gitignore에 들어 있고, 로컬 미리보기에만 쓴다.
# 키는 .env.local의 EBIRDST_KEY에서 읽어 환경 변수로만 R에 넘긴다. 화면에 출력하지 않는다.
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/../.." && pwd)"

if [[ -z "${EBIRDST_KEY:-}" ]]; then
  if [[ ! -f "$ROOT/.env.local" ]]; then
    echo "EBIRDST_KEY가 없다. .env.local에 EBIRDST_KEY=... 를 넣는다." >&2
    exit 1
  fi
  EBIRDST_KEY="$(sed -n 's/^EBIRDST_KEY=//p' "$ROOT/.env.local" | tail -n 1 | tr -d '"'"'"' \r')"
fi
if [[ -z "$EBIRDST_KEY" ]]; then
  echo "EBIRDST_KEY가 비어 있다." >&2
  exit 1
fi
export EBIRDST_KEY
export EBIRDST_DATA_DIR="${EBIRDST_DATA_DIR:-$ROOT/data/ebirdst}"
mkdir -p "$EBIRDST_DATA_DIR" "$ROOT/public/data/st"

exec Rscript "$ROOT/scripts/ebirdst/build.R" "$ROOT"
