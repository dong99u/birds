# eBird Status & Trends 주간 상대 개체량(27 km)을 앱이 읽는 종별 JSON으로 바꾼다.
# 직접 실행하지 말고 scripts/ebirdst/run.sh로 실행한다. 키와 저장 위치를 환경 변수로 넘겨 준다.
#
# 결과: public/data/st/{speciesId}.json, public/data/st/index.json
# 원본: $EBIRDST_DATA_DIR (기본 data/ebirdst/). 이미 받은 파일은 다시 받지 않는다.
# 두 경로 모두 .gitignore 대상이다. 허가 전에는 커밋하지 않는다.

suppressPackageStartupMessages({
  library(ebirdst)
  library(terra)
  library(jsonlite)
})

args <- commandArgs(trailingOnly = TRUE)
root <- if (length(args) >= 1) args[[1]] else getwd()
out_dir <- file.path(root, "public", "data", "st")
dir.create(out_dir, recursive = TRUE, showWarnings = FALSE)

if (!nzchar(Sys.getenv("EBIRDST_KEY"))) stop("EBIRDST_KEY 환경 변수가 없다. run.sh로 실행한다.")

# EAAF를 덮는 범위. 날짜변경선 동쪽(알래스카)은 따로 붙인다
LON_RANGES <- list(c(20, 180), c(-180, -140))
LAT_RANGE <- c(-50, 80)
QUANTILE <- 0.99
MAX_BYTES <- 2 * 1024^2
MAX_FACTOR <- 8

# 앱의 종 목록(src/data/species.ts)에서 id와 학명을 읽는다. scripts/fetch-media.mjs와 같은 방식이다
species_src <- paste(readLines(file.path(root, "src", "data", "species.ts"), warn = FALSE), collapse = "\n")
m <- regmatches(
  species_src,
  gregexpr('id: "([^"]+)",\\s*\\n\\s*nameKo[\\s\\S]*?nameEn: "([^"]+)"[\\s\\S]*?scientific: "([^"]+)"', species_src, perl = TRUE)
)[[1]]
app_species <- do.call(rbind, lapply(m, function(s) {
  g <- regmatches(s, regexec('id: "([^"]+)"[\\s\\S]*?nameEn: "([^"]+)"[\\s\\S]*?scientific: "([^"]+)"', s, perl = TRUE))[[1]]
  data.frame(id = g[2], common = g[3], scientific = g[4])
}))

runs <- ebirdst_runs
version <- ebirdst_version()[["status_version_year"]]
message(sprintf("ebirdst %s, Status 데이터 %s판, 종 %d개", packageVersion("ebirdst"), version, nrow(app_species)))

find_code <- function(scientific, common) {
  hit <- runs$species_code[tolower(runs$scientific_name) == tolower(scientific)]
  if (length(hit) == 0) hit <- runs$species_code[tolower(runs$common_name) == tolower(common)]
  if (length(hit) == 0) NA_character_ else hit[[1]]
}

in_bounds <- function(lon, lat) {
  keep <- lat >= LAT_RANGE[1] & lat <= LAT_RANGE[2]
  lon_ok <- Reduce(`|`, lapply(LON_RANGES, function(r) lon >= r[1] & lon <= r[2]))
  keep & lon_ok
}

# 래스터 하나를 칸 좌표와 주차별 0~255 값으로 바꾼다
to_cells <- function(r) {
  v <- values(r, mat = TRUE)
  v[is.na(v)] <- 0
  nz <- which(rowSums(v > 0) > 0)
  xy <- xyFromCell(r, nz)
  ll <- project(xy, from = crs(r), to = "EPSG:4326")
  keep <- in_bounds(ll[, 1], ll[, 2])
  v <- v[nz[keep], , drop = FALSE]
  ll <- ll[keep, , drop = FALSE]

  positive <- v[v > 0]
  scale <- if (length(positive) > 0) as.numeric(quantile(positive, QUANTILE, names = FALSE)) else 1
  q <- round(pmin(v / scale, 1) * 255)
  storage.mode(q) <- "integer"

  alive <- apply(q, 1, max) > 0
  list(lonlat = round(ll[alive, , drop = FALSE], 2), q = q[alive, , drop = FALSE], scale = scale)
}

encode <- function(species_id, code, week_days, cells, resolution) {
  payload <- list(
    speciesId = species_id,
    ebirdCode = code,
    version = version,
    resolution = resolution,
    weekDays = week_days,
    cells = unname(lapply(seq_len(nrow(cells$lonlat)), function(i) cells$lonlat[i, ])),
    # 행 = 주차, 열 = 칸
    abundance = unname(lapply(seq_len(ncol(cells$q)), function(w) cells$q[, w]))
  )
  toJSON(payload, auto_unbox = TRUE, digits = NA)
}

index <- list()
summary <- data.frame()

for (i in seq_len(nrow(app_species))) {
  sp <- app_species[i, ]
  code <- find_code(sp$scientific, sp$common)
  if (is.na(code)) {
    message(sprintf("- %s (%s): Status & Trends 모델 없음, 근사 데이터를 유지한다", sp$id, sp$scientific))
    summary <- rbind(summary, data.frame(id = sp$id, code = NA, cells = NA, factor = NA, bytes = NA))
    next
  }

  # 27 km 주간 중앙값만 받는다. 이미 받은 파일은 건너뛴다(force = FALSE)
  ebirdst_download_status(code, pattern = "abundance_median_27km", show_progress = FALSE)
  r <- load_raster(code, product = "abundance", period = "weekly", resolution = "27km")
  week_days <- as.integer(format(as.Date(names(r)), "%j")) - 1L

  factor <- 1
  repeat {
    rr <- if (factor == 1) r else aggregate(r, fact = factor, fun = "mean", na.rm = TRUE)
    cells <- to_cells(rr)
    json <- encode(sp$id, code, week_days, cells, if (factor == 1) "27km" else sprintf("%dkm", 27 * factor))
    bytes <- nchar(json, type = "bytes")
    if (bytes <= MAX_BYTES || factor >= MAX_FACTOR) break
    factor <- factor * 2
  }

  path <- file.path(out_dir, paste0(sp$id, ".json"))
  writeLines(json, path, useBytes = TRUE)
  index[[sp$id]] <- code
  summary <- rbind(summary, data.frame(id = sp$id, code = code, cells = nrow(cells$lonlat), factor = factor, bytes = bytes))
  message(sprintf("- %s (%s): 칸 %d개, %dx%d 묶음, %.0f KB", sp$id, code, nrow(cells$lonlat), factor, factor, bytes / 1024))
}

# 빈 목록도 JSON 객체({})로 쓴다
if (length(index) == 0) index <- setNames(list(), character(0))
writeLines(toJSON(list(version = version, species = index), auto_unbox = TRUE), file.path(out_dir, "index.json"))
print(summary, row.names = FALSE)
