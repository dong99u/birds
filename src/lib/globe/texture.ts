import { TIDE } from "./palette";

type Ring = [number, number][];
type Polygon = Ring[];

export interface Box {
  west: number;
  east: number;
  south: number;
  north: number;
}

export interface LandData {
  world: Polygon[];
  inset: { box: Box; polygons: Polygon[] };
}

let landPromise: Promise<LandData> | null = null;

/** Natural Earth 해안선 (scripts/build-land.mjs가 만든다) */
export function loadLand(): Promise<LandData> {
  landPromise ??= Promise.all([
    fetch("/geo/land-50m.json").then((r) => r.json() as Promise<Polygon[]>),
    fetch("/geo/land-inset-10m.json").then((r) => r.json() as Promise<LandData["inset"]>),
  ]).then(([world, inset]) => ({ world, inset }));
  return landPromise;
}

export interface Frame extends Box {
  width: number;
  height: number;
}

/**
 * 갯벌이 넓게 발달한 서해 해안 (대략적 범위). 이 안의 해안선에만 갯벌 띠를 그린다.
 * 한국 서해안, 압록강 하구·랴오닝, 발해만 서안, 장쑤성 해안.
 */
const TIDAL_FLATS: Polygon[] = [
  [[[124.9, 37.95], [127.0, 37.95], [127.0, 34.3], [124.9, 34.3]]],
  [[[127.0, 35.0], [127.9, 35.0], [127.9, 34.55], [127.0, 34.55]]],
  [[[121.4, 40.2], [124.9, 40.2], [124.9, 38.7], [121.4, 38.7]]],
  [[[117.4, 39.4], [119.4, 39.4], [119.4, 37.2], [117.4, 37.2]]],
  [[[119.4, 34.7], [121.8, 34.7], [121.8, 31.9], [119.4, 31.9]]],
];

function hex(c: string): [number, number, number] {
  const n = parseInt(c.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

/** 적도에서 극으로 갈수록 바다색이 어두워진다 */
function seaAt(lat: number): string {
  const a = hex(TIDE.sea);
  const b = hex("#132729");
  const t = Math.min(1, (Math.abs(lat) / 80) ** 1.4);
  const c = a.map((v, i) => Math.round(v + (b[i] - v) * t));
  return `rgb(${c[0]},${c[1]},${c[2]})`;
}

function ringInFrame(ring: Ring, off: number, f: Frame) {
  let w = Infinity;
  let e = -Infinity;
  for (const [lng] of ring) {
    if (lng < w) w = lng;
    if (lng > e) e = lng;
  }
  return w + off < f.east && e + off > f.west;
}

/** 경도 ±360 복제까지 그려서 날짜변경선을 걸친 틀에서도 끊기지 않게 한다 */
function tracePath(ctx: CanvasRenderingContext2D, polygons: Polygon[], f: Frame) {
  const sx = f.width / (f.east - f.west);
  const sy = f.height / (f.north - f.south);
  // 해안선 고리는 날짜변경선에서 경도를 이어 붙여 두었으므로 ±360° 복제를 함께 그린다
  const offsets = [-360, 0, 360];
  ctx.beginPath();
  for (const off of offsets) {
    for (const poly of polygons) {
      for (const ring of poly) {
        if (!ringInFrame(ring, off, f)) continue;
        for (let i = 0; i < ring.length; i++) {
          const x = (ring[i][0] + off - f.west) * sx;
          const y = (f.north - ring[i][1]) * sy;
          if (i === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.closePath();
      }
    }
  }
}

let grainCanvas: HTMLCanvasElement | null = null;

/** 고운 진흙 결 */
function grain(): HTMLCanvasElement {
  if (grainCanvas) return grainCanvas;
  const size = 256;
  const c = document.createElement("canvas");
  c.width = c.height = size;
  const ctx = c.getContext("2d")!;
  const img = ctx.createImageData(size, size);
  for (let i = 0; i < img.data.length; i += 4) {
    const v = Math.random() * 255;
    img.data[i] = img.data[i + 1] = img.data[i + 2] = v;
    img.data[i + 3] = 46;
  }
  ctx.putImageData(img, 0, 0);
  grainCanvas = c;
  return c;
}

function paintLayer(ctx: CanvasRenderingContext2D, sctx: CanvasRenderingContext2D, polygons: Polygon[], f: Frame) {
  const deg = f.width / (f.east - f.west);

  // 바다: 위도로 색을 정해 확대 조각과 이음매가 맞는다
  const sea = ctx.createLinearGradient(0, 0, 0, f.height);
  for (let i = 0; i <= 12; i++) sea.addColorStop(i / 12, seaAt(f.north - (i / 12) * (f.north - f.south)));
  ctx.fillStyle = sea;
  ctx.fillRect(0, 0, f.width, f.height);
  sctx.fillStyle = "rgb(70,70,70)";
  sctx.fillRect(0, 0, f.width, f.height);

  // 서해 갯벌: 해안선을 굵게 칠한 뒤 육지로 덮으면 바다 쪽 절반만 젖은 진흙 띠로 남는다.
  // 갯벌 범위 밖으로는 부드럽게 사라지도록 흐린 사각형으로 가린다
  const band = document.createElement("canvas");
  band.width = f.width;
  band.height = f.height;
  const bctx = band.getContext("2d")!;
  // 작은 섬에는 갯벌 띠를 두르지 않는다 (둥근 후광처럼 보인다)
  tracePath(bctx, polygons.filter(bigEnough), f);
  bctx.lineJoin = "round";
  // 전 세계 텍스처에서도 띠가 읽히도록 최소 굵기를 둔다 (대략적 범위로 표시)
  // 바깥(바다 쪽)은 옅고 해안 가까이는 진하게: 물이 빠진 정도에 따라 젖은 빛이 달라진다
  bctx.lineWidth = Math.max(6, deg * 0.2);
  bctx.strokeStyle = "rgba(255,255,255,0.5)";
  bctx.stroke();
  bctx.lineWidth = Math.max(3, deg * 0.1);
  bctx.strokeStyle = "#fff";
  bctx.stroke();
  bctx.globalCompositeOperation = "destination-in";
  bctx.filter = `blur(${Math.max(2, deg * 0.35)}px)`;
  tracePath(bctx, TIDAL_FLATS, f);
  bctx.fillStyle = "#fff";
  bctx.fill();
  bctx.filter = "none";
  sctx.drawImage(band, 0, 0);
  bctx.globalCompositeOperation = "source-in";
  bctx.fillStyle = TIDE.silt;
  bctx.fillRect(0, 0, f.width, f.height);
  ctx.globalAlpha = 0.9;
  ctx.drawImage(band, 0, 0);
  ctx.globalAlpha = 1;
  // 다 쓴 캔버스는 바로 비워 메모리를 돌려준다
  band.width = band.height = 0;

  // 육지
  tracePath(ctx, polygons, f);
  ctx.fillStyle = TIDE.land;
  ctx.fill("evenodd");
  ctx.save();
  ctx.clip("evenodd");
  const land = ctx.createLinearGradient(0, 0, 0, f.height);
  for (let i = 0; i <= 12; i++) {
    const lat = f.north - (i / 12) * (f.north - f.south);
    const frost = Math.max(0, (Math.abs(lat) - 40) / 50);
    land.addColorStop(i / 12, frost > 0 ? `rgba(233,230,223,${0.2 * frost})` : `rgba(38,36,31,${0.16 * (1 - Math.abs(lat) / 40)})`);
  }
  ctx.fillStyle = land;
  ctx.fillRect(0, 0, f.width, f.height);
  ctx.globalCompositeOperation = "overlay";
  ctx.fillStyle = ctx.createPattern(grain(), "repeat")!;
  ctx.fillRect(0, 0, f.width, f.height);
  ctx.restore();

  tracePath(sctx, polygons, f);
  sctx.fillStyle = "rgb(8,8,8)";
  sctx.fill("evenodd");

  // 인쇄된 해안선
  tracePath(ctx, polygons, f);
  ctx.lineWidth = Math.max(0.8, Math.min(2.2, deg * 0.03));
  ctx.strokeStyle = "rgba(233,230,223,0.34)";
  ctx.stroke();
}

/** 외곽 고리의 경위도 폭이 0.4°를 넘는 땅만 */
function bigEnough(poly: Polygon) {
  let w = Infinity;
  let e = -Infinity;
  let s = Infinity;
  let n = -Infinity;
  for (const [x, y] of poly[0]) {
    w = Math.min(w, x);
    e = Math.max(e, x);
    s = Math.min(s, y);
    n = Math.max(n, y);
  }
  return Math.max(e - w, n - s) > 0.4;
}

function intersects(a: Box, b: Box) {
  return a.west < b.east && a.east > b.west && a.south < b.north && a.north > b.south;
}

/**
 * 색 텍스처와 반사 마스크(R: 바다 0.5, 갯벌 1, 육지 0)를 함께 그린다.
 * 틀이 한반도·서해 확대 범위와 겹치면 그 안은 1:10m 해안선으로 다시 그린다.
 */
export function paintEarth(land: LandData, f: Frame) {
  const color = document.createElement("canvas");
  color.width = f.width;
  color.height = f.height;
  const ctx = color.getContext("2d")!;
  const spec = document.createElement("canvas");
  spec.width = f.width;
  spec.height = f.height;
  const sctx = spec.getContext("2d")!;
  const deg = f.width / (f.east - f.west);

  paintLayer(ctx, sctx, land.world, f);

  const box = land.inset.box;
  if (deg > 30 && intersects(f, box)) {
    const x0 = (box.west - f.west) * deg;
    const y0 = (f.north - box.north) * (f.height / (f.north - f.south));
    const w = (box.east - box.west) * deg;
    const h = (box.north - box.south) * (f.height / (f.north - f.south));
    for (const c of [ctx, sctx]) {
      c.save();
      c.beginPath();
      c.rect(x0, y0, w, h);
      c.clip();
    }
    paintLayer(ctx, sctx, land.inset.polygons, f);
    ctx.restore();
    sctx.restore();
  }

  // 물때표 괘선: 10° 경위선
  ctx.lineWidth = Math.max(0.6, Math.min(1.5, deg * 0.02));
  for (let lng = Math.ceil(f.west / 10) * 10; lng <= f.east; lng += 10) {
    const x = (lng - f.west) * deg;
    ctx.strokeStyle = "rgba(233,230,223,0.05)";
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, f.height);
    ctx.stroke();
  }
  for (let lat = Math.ceil(f.south / 10) * 10; lat <= f.north; lat += 10) {
    const y = (f.north - lat) * (f.height / (f.north - f.south));
    ctx.strokeStyle = lat === 0 ? "rgba(233,230,223,0.1)" : "rgba(233,230,223,0.05)";
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(f.width, y);
    ctx.stroke();
  }

  return { color, spec };
}

export function worldFrame(width: number): Frame {
  return { west: -180, east: 180, south: -90, north: 90, width, height: width / 2 };
}
