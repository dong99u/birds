// 지구본 텍스처용 해안선 데이터를 만든다.
// 전 세계는 Natural Earth 1:50m, 한반도·서해 확대용은 1:10m을 경계 상자로 잘라 쓴다.
// 출처: Natural Earth (public domain), world-atlas 패키지(ISC). 실행: node scripts/build-land.mjs
import { readFileSync, writeFileSync } from "node:fs";
import { feature } from "topojson-client";

const INSET = { west: 116, east: 132, south: 30, north: 42 };

function load(name) {
  const topo = JSON.parse(readFileSync(new URL(`../node_modules/world-atlas/${name}`, import.meta.url)));
  const geo = feature(topo, topo.objects.land);
  const polys = [];
  for (const f of geo.features ?? [geo]) {
    const g = f.geometry;
    if (g.type === "Polygon") polys.push(g.coordinates);
    else if (g.type === "MultiPolygon") polys.push(...g.coordinates);
  }
  return polys;
}

/** 경계 상자 한 변으로 고리를 자른다 (Sutherland–Hodgman) */
function clipEdge(ring, inside, cut) {
  const out = [];
  for (let i = 0; i < ring.length; i++) {
    const a = ring[i];
    const b = ring[(i + 1) % ring.length];
    const ia = inside(a);
    const ib = inside(b);
    if (ia) out.push(a);
    if (ia !== ib) out.push(cut(a, b));
  }
  return out;
}

function clipRing(ring, box) {
  const lerp = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
  let r = ring.slice(0, -1);
  r = clipEdge(r, (p) => p[0] >= box.west, (a, b) => lerp(a, b, (box.west - a[0]) / (b[0] - a[0])));
  r = clipEdge(r, (p) => p[0] <= box.east, (a, b) => lerp(a, b, (box.east - a[0]) / (b[0] - a[0])));
  r = clipEdge(r, (p) => p[1] >= box.south, (a, b) => lerp(a, b, (box.south - a[1]) / (b[1] - a[1])));
  r = clipEdge(r, (p) => p[1] <= box.north, (a, b) => lerp(a, b, (box.north - a[1]) / (b[1] - a[1])));
  return r;
}

/** 좌표를 반올림하고 반올림 뒤 겹치는 점을 뺀다 */
function round(ring, digits) {
  const out = [];
  for (const [x, y] of ring) {
    const p = [+x.toFixed(digits), +y.toFixed(digits)];
    const last = out[out.length - 1];
    if (!last || last[0] !== p[0] || last[1] !== p[1]) out.push(p);
  }
  return out;
}

/**
 * 날짜변경선을 넘는 고리의 경도를 이어 붙인다. 극을 한 바퀴 도는 고리(남극 대륙)는 극까지 닫는다.
 * 그리는 쪽은 ±360° 복제를 함께 그려 끊김을 메운다.
 */
function unwrap(ring) {
  const out = [ring[0].slice()];
  for (let i = 1; i < ring.length; i++) {
    const prev = out[i - 1][0];
    let lng = ring[i][0];
    while (lng - prev > 180) lng -= 360;
    while (lng - prev < -180) lng += 360;
    out.push([lng, ring[i][1]]);
  }
  const turn = out[out.length - 1][0] - out[0][0];
  if (Math.abs(turn) > 180) {
    const lastLng = out[out.length - 1][0];
    const pole = out.reduce((s, p) => s + p[1], 0) < 0 ? -90 : 90;
    out.push([lastLng, pole], [out[0][0], pole]);
  }
  return out;
}

const world = load("land-50m.json")
  .map((poly) => poly.map((ring) => round(unwrap(ring.slice(0, -1)), 1)).filter((ring) => ring.length >= 3))
  .filter((poly) => poly.length > 0);
const inset = load("land-10m.json")
  .map((poly) => poly.map((ring) => clipRing(ring, INSET)).filter((ring) => ring.length >= 3))
  .filter((poly) => poly.length > 0)
  .map((poly) => poly.map((ring) => round(ring, 3)));

writeFileSync(new URL("../public/geo/land-50m.json", import.meta.url), JSON.stringify(world));
writeFileSync(new URL("../public/geo/land-inset-10m.json", import.meta.url), JSON.stringify({ box: INSET, polygons: inset }));
console.log(`world polygons ${world.length}, inset polygons ${inset.length}`);
