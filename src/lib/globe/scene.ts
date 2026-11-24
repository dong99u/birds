import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { CSS2DObject, CSS2DRenderer } from "three/examples/jsm/renderers/CSS2DRenderer.js";
import { Line2 } from "three/examples/jsm/lines/Line2.js";
import { LineGeometry } from "three/examples/jsm/lines/LineGeometry.js";
import { LineMaterial } from "three/examples/jsm/lines/LineMaterial.js";
import type { LngLat, Track } from "@/data/types";
import { angularDistance, interpolateGreatCircle } from "@/lib/geo";
import { segmentAt, segmentsOf, type Segment } from "@/lib/tracks";
import { toLngLat, toVec3, zoomToDistance, solarDeclination } from "./coords";
import { atmosphereMaterial, earthMaterial } from "./earthMaterial";
import { animateBird, createBird, type BirdModel } from "./bird";
import { loadLand, paintEarth, worldFrame, type Frame, type LandData } from "./texture";

const RAD = Math.PI / 180;
const SURFACE = 1.0015;
/** 해가 떠 있는 경도. 동아시아-대양주 이동경로가 낮 쪽에 오도록 고정한다 */
const SUN_LNG = 150;
/** 서해 갯벌 한가운데 */
const WEST_SEA: LngLat = [125.6, 36.2];

export interface SceneSpecies {
  id: string;
  nameKo: string;
  color: string;
  lengthCm: string;
  number: string;
}

export interface DistPoint {
  at: LngLat;
  species: string;
  w: number;
}

export interface HotspotPin {
  id: string;
  name: string;
  at: LngLat;
  active: number;
}

export interface RegionTag {
  name: string;
  at: LngLat;
  presence: number;
}

export interface ViewInfo {
  /** 지구 중심에서 카메라까지 거리 (지구 반지름 = 1) */
  distance: number;
  center: LngLat;
}

export interface HeadState {
  trackId: string;
  speciesId: string;
  moving: boolean;
  place: string;
}

interface Callbacks {
  onSelectSpecies: (id: string) => void;
  onSelectHotspot: (id: string) => void;
  onView: (info: ViewInfo) => void;
  onContextLost: () => void;
}

interface TrackView {
  track: Track;
  species: SceneSpecies;
  segments: Segment[];
  full: Line2;
  done: Line2;
  bird: BirdModel;
  tag: CSS2DObject;
  tagEl: HTMLElement;
  tagText: HTMLSpanElement;
  moving: boolean;
  place: string;
  position: THREE.Vector3;
  altitude: number;
}

/** 이동 구간의 최고 고도. 먼 비행일수록 높은 호를 그린다 */
function arcHeight(seg: Segment): number {
  return Math.min(0.065, angularDistance(seg.from, seg.to) * 0.045) + 0.003;
}

function arcPoint(seg: Segment, t: number, out = new THREE.Vector3()) {
  if (!seg.moving) return toVec3(seg.from, SURFACE, out);
  const ll = interpolateGreatCircle(seg.from, seg.to, t);
  return toVec3(ll, SURFACE + arcHeight(seg) * Math.sin(Math.PI * t), out);
}

function segmentPoints(seg: Segment, from = 0, to = 1): number[] {
  if (!seg.moving) {
    const p = toVec3(seg.from, SURFACE);
    return [p.x, p.y, p.z];
  }
  const n = Math.max(6, Math.ceil(angularDistance(seg.from, seg.to) / 0.015));
  const out: number[] = [];
  const steps = Math.max(1, Math.ceil(n * (to - from)));
  const v = new THREE.Vector3();
  for (let i = 0; i <= steps; i++) {
    arcPoint(seg, from + ((to - from) * i) / steps, v);
    out.push(v.x, v.y, v.z);
  }
  return out;
}

/** 이름표. 바깥 칸은 크기가 0인 기준점이라 안쪽 이름표가 점 오른쪽(또는 아래)에 붙는다 */
function makeTag(className: string, html: string, onClick?: () => void) {
  const anchor = document.createElement("div");
  anchor.className = "globe-anchor";
  const el = document.createElement(onClick ? "button" : "div");
  el.className = className;
  el.innerHTML = html;
  if (onClick) {
    (el as HTMLButtonElement).type = "button";
    el.addEventListener("click", (e) => {
      e.stopPropagation();
      onClick();
    });
    el.addEventListener("pointerdown", (e) => e.stopPropagation());
  }
  anchor.appendChild(el);
  return { obj: new CSS2DObject(anchor), el };
}

const SILT = new THREE.Color("#8c8a82");

/** 초점 종만 제 색을 쓰고, 쉴 때는 은회색 쪽으로 눌러 지구가 물때표 색에 머물게 한다 */
function tone(color: string, state: "focus" | "rest" | "other"): THREE.Color {
  const c = new THREE.Color(color);
  if (state === "focus") return c;
  return c.lerp(SILT, state === "rest" ? 0.45 : 0.7);
}

const escapeHtml = (s: string) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);

export class GlobeScene {
  private renderer: THREE.WebGLRenderer;
  private labels: CSS2DRenderer;
  private scene = new THREE.Scene();
  private camera: THREE.PerspectiveCamera;
  private controls: OrbitControls;
  private sunDir = new THREE.Vector3(1, 0, 0);
  /** 칠면초가 붉어지는 정도 0~1 (가을) */
  private season = { value: 0 };
  private time = { value: 0 };
  private sun = new THREE.DirectionalLight("#fff6e8", 2.2);
  private earth: THREE.Mesh;
  private detail: THREE.Mesh | null = null;
  private detailFrame: Frame | null = null;
  private land: LandData | null = null;
  private points: THREE.Points;
  private trackViews = new Map<string, TrackView>();
  private hotspotGroup = new THREE.Group();
  private hotspotTags: CSS2DObject[] = [];
  private regionTags: CSS2DObject[] = [];
  private flight: { from: THREE.Vector3; to: THREE.Vector3; d0: number; d1: number; start: number; duration: number } | null =
    null;
  private frame = 0;
  private lastViewEmit = 0;
  private settleTimer = 0;
  private resizeObserver: ResizeObserver;
  private disposed = false;
  private pointerDown: { x: number; y: number } | null = null;
  private raycaster = new THREE.Raycaster();
  private focusId: string | null = null;
  private lineMaterials: LineMaterial[] = [];

  constructor(
    private container: HTMLElement,
    private callbacks: Callbacks,
  ) {
    const { clientWidth: w, clientHeight: h } = container;
    this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.setSize(w, h);
    this.renderer.domElement.className = "globe-canvas";
    container.appendChild(this.renderer.domElement);

    this.labels = new CSS2DRenderer();
    this.labels.setSize(w, h);
    this.labels.domElement.className = "globe-labels";
    container.appendChild(this.labels.domElement);

    this.camera = new THREE.PerspectiveCamera(30, w / h, 0.01, 50);
    toVec3([138, 24], w / h < 1.2 ? 5.6 : 4.6, this.camera.position);
    this.camera.lookAt(0, 0, 0);

    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.08;
    this.controls.enablePan = false;
    this.controls.minDistance = 1.12;
    this.controls.maxDistance = 6;
    this.controls.zoomSpeed = 0.6;
    this.controls.addEventListener("start", () => {
      this.flight = null;
    });

    const placeholder = new THREE.MeshBasicMaterial({ color: "#1b3c3e" });
    this.earth = new THREE.Mesh(new THREE.SphereGeometry(1, 160, 120), placeholder);
    this.scene.add(this.earth);

    const atmosphere = new THREE.Mesh(new THREE.SphereGeometry(1.07, 96, 72), atmosphereMaterial(this.sunDir));
    this.scene.add(atmosphere);

    this.scene.add(new THREE.HemisphereLight("#d9e4e1", "#26241f", 1.1));
    this.scene.add(this.sun);

    this.points = new THREE.Points(
      new THREE.BufferGeometry(),
      new THREE.ShaderMaterial({
        uniforms: {
          scale: { value: (h * this.renderer.getPixelRatio()) / (2 * Math.tan(15 * RAD)) },
          maxSize: { value: 14 * this.renderer.getPixelRatio() },
        },
        transparent: true,
        depthWrite: false,
        vertexShader: /* glsl */ `
          attribute float size;
          attribute vec3 color;
          attribute float alpha;
          uniform float scale;
          uniform float maxSize;
          varying vec3 vColor;
          varying float vAlpha;
          void main() {
            vec4 mv = modelViewMatrix * vec4(position, 1.0);
            gl_PointSize = clamp(size * scale / -mv.z, 1.5, maxSize);
            vec3 n = normalize(position);
            vec3 toCam = normalize(cameraPosition - position);
            vAlpha = alpha * smoothstep(0.0, 0.3, dot(n, toCam));
            vColor = color;
            gl_Position = projectionMatrix * mv;
          }
        `,
        fragmentShader: /* glsl */ `
          varying vec3 vColor;
          varying float vAlpha;
          void main() {
            float d = length(gl_PointCoord - 0.5);
            float a = smoothstep(0.5, 0.05, d);
            gl_FragColor = vec4(vColor, a * vAlpha);
            #include <colorspace_fragment>
          }
        `,
      }),
    );
    this.points.renderOrder = 2;
    this.scene.add(this.points);
    this.scene.add(this.hotspotGroup);

    this.setDay(0);

    const canvas = this.renderer.domElement;
    canvas.addEventListener("webglcontextlost", (e) => {
      e.preventDefault();
      this.callbacks.onContextLost();
    });
    canvas.addEventListener("pointerdown", this.onPointerDown);
    canvas.addEventListener("pointerup", this.onPointerUp);
    this.resizeObserver = new ResizeObserver(() => this.resize());
    this.resizeObserver.observe(container);
    this.controls.addEventListener("end", () => this.scheduleDetail());
    canvas.addEventListener("wheel", () => this.scheduleDetail(), { passive: true });

    loadLand().then((land) => {
      if (this.disposed) return;
      this.land = land;
      const { color, spec } = paintEarth(land, worldFrame(4096));
      this.earth.material = earthMaterial(this.texture(color), this.texture(spec, false), this.sunDir, this.season, this.time);
      placeholder.dispose();
      this.updateDetail();
    });

    this.loop();
  }

  private texture(canvas: HTMLCanvasElement, srgb = true) {
    const t = new THREE.CanvasTexture(canvas);
    if (srgb) t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = this.renderer.capabilities.getMaxAnisotropy();
    return t;
  }

  /** 카메라가 가까이 머물면 보이는 범위만 더 촘촘하게 다시 그려 겹친다 */
  private updateDetail() {
    if (!this.land) return;
    const d = this.camera.position.length();
    if (d > 2.7) {
      if (this.detail) this.detail.visible = false;
      return;
    }
    const [lng, lat] = toLngLat(this.camera.position);
    const halfLat = THREE.MathUtils.clamp(36 * (d - 1), 3.5, 32);
    const halfLng = Math.min(halfLat * 1.7 / Math.max(Math.cos(lat * RAD), 0.3), 100);
    const prev = this.detailFrame;
    if (
      prev &&
      this.detail?.visible &&
      Math.abs((prev.north - prev.south) / 2 - halfLat) / halfLat < 0.2 &&
      lat > prev.south + halfLat * 0.6 &&
      lat < prev.north - halfLat * 0.6 &&
      lng > prev.west + halfLng * 0.6 &&
      lng < prev.east - halfLng * 0.6
    )
      return;
    const south = Math.max(-89, lat - halfLat);
    const north = Math.min(89, lat + halfLat);
    const west = lng - halfLng;
    const east = lng + halfLng;
    const width = d < 1.7 ? 3072 : 2048;
    const height = Math.min(2048, Math.round((width * (north - south)) / (east - west)));
    const frame: Frame = { west, east, south, north, width, height };
    const { color, spec } = paintEarth(this.land, frame);
    const geometry = new THREE.SphereGeometry(
      1.0004,
      96,
      64,
      (west + 180) * RAD,
      (east - west) * RAD,
      (90 - north) * RAD,
      (north - south) * RAD,
    );
    const material = earthMaterial(this.texture(color), this.texture(spec, false), this.sunDir, this.season, this.time, 0.08);
    material.depthWrite = false;
    if (this.detail) {
      this.detail.geometry.dispose();
      const old = this.detail.material as THREE.ShaderMaterial;
      (old.uniforms.map.value as THREE.Texture).dispose();
      (old.uniforms.specMap.value as THREE.Texture).dispose();
      old.dispose();
      this.detail.geometry = geometry;
      this.detail.material = material;
      this.detail.visible = true;
    } else {
      this.detail = new THREE.Mesh(geometry, material);
      this.detail.renderOrder = 1;
      this.scene.add(this.detail);
    }
    this.detailFrame = frame;
  }

  setDay(day: number) {
    toVec3([SUN_LNG, solarDeclination(day)], 1, this.sunDir).normalize();
    this.sun.position.copy(this.sunDir).multiplyScalar(5);
    // 9월 초부터 붉어지기 시작해 10월 중순~11월 중순에 가장 붉고 12월에 사그라든다
    const d = ((day % 365) + 365) % 365;
    this.season.value = d < 243 || d > 350 ? 0 : d < 288 ? (d - 243) / 45 : d < 318 ? 1 : 1 - (d - 318) / 32;
    this.updateTracks(day);
  }

  setDistribution(points: DistPoint[], colorOf: (id: string) => string) {
    const n = points.length;
    const pos = new Float32Array(n * 3);
    const col = new Float32Array(n * 3);
    const size = new Float32Array(n);
    const alpha = new Float32Array(n);
    const v = new THREE.Vector3();
    points.forEach((p, i) => {
      toVec3(p.at, 1.003, v).toArray(pos, i * 3);
      const state = !this.focusId ? "rest" : this.focusId === p.species ? "focus" : "other";
      tone(colorOf(p.species), state).toArray(col, i * 3);
      size[i] = 0.012 + p.w * 0.016;
      const dim = this.focusId && this.focusId !== p.species ? 0.22 : 1;
      alpha[i] = (0.28 + p.w * 0.5) * dim;
    });
    const g = this.points.geometry;
    g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    g.setAttribute("color", new THREE.BufferAttribute(col, 3));
    g.setAttribute("size", new THREE.BufferAttribute(size, 1));
    g.setAttribute("alpha", new THREE.BufferAttribute(alpha, 1));
    g.computeBoundingSphere();
  }

  setFocus(id: string | null) {
    this.focusId = id;
    for (const view of this.trackViews.values()) {
      const dim = id && view.species.id !== id;
      const state = !id ? "rest" : dim ? "other" : "focus";
      (view.full.material as LineMaterial).color.copy(tone(view.species.color, state));
      (view.done.material as LineMaterial).color.copy(tone(view.species.color, state));
      // 쉴 때는 경로를 옅게 두어 그 아래 서해 갯벌이 보이게 한다
      (view.full.material as LineMaterial).opacity = dim ? 0.12 : id ? 0.4 : 0.22;
      (view.done.material as LineMaterial).opacity = dim ? 0.25 : id ? 0.95 : 0.55;
      view.tag.element.classList.toggle("is-dim", Boolean(dim));
    }
  }

  setTracks(tracks: Track[], speciesOf: (id: string) => SceneSpecies, day: number) {
    const keep = new Set(tracks.map((t) => t.id));
    for (const [id, view] of this.trackViews) {
      if (keep.has(id)) continue;
      this.removeTrack(view);
      this.trackViews.delete(id);
    }
    const res = new THREE.Vector2(this.container.clientWidth, this.container.clientHeight);
    for (const track of tracks) {
      if (this.trackViews.has(track.id)) continue;
      const species = speciesOf(track.speciesId);
      const segments = segmentsOf(track);
      const fullGeo = new LineGeometry();
      fullGeo.setPositions(segments.flatMap((s) => segmentPoints(s)));
      const fullMat = new LineMaterial({
        color: species.color,
        linewidth: 1.4,
        transparent: true,
        opacity: 0.4,
        dashed: true,
        dashSize: 0.012,
        gapSize: 0.012,
        depthWrite: false,
      });
      fullMat.resolution.copy(res);
      const full = new Line2(fullGeo, fullMat);
      full.computeLineDistances();
      const doneMat = new LineMaterial({ color: species.color, linewidth: 2.6, transparent: true, opacity: 0.95, depthWrite: false });
      doneMat.resolution.copy(res);
      const done = new Line2(new LineGeometry(), doneMat);
      this.lineMaterials.push(fullMat, doneMat);
      const bird = createBird(species.color, species.lengthCm);
      const { obj: tag, el: tagEl } = makeTag(
        "globe-tag",
        `<span class="globe-tag__no">${species.number}</span><span class="globe-tag__body"><span class="globe-tag__name">${escapeHtml(
          species.nameKo,
        )}</span><span class="globe-tag__place"></span></span>`,
        () => this.callbacks.onSelectSpecies(species.id),
      );
      tagEl.setAttribute("aria-label", `${species.nameKo} 정보 열기`);
      const tagText = tagEl.querySelector(".globe-tag__place") as HTMLSpanElement;
      this.scene.add(full, done, bird.group, bird.shadow, tag);
      this.trackViews.set(track.id, {
        track,
        species,
        segments,
        full,
        done,
        bird,
        tag,
        tagEl,
        tagText,
        moving: false,
        place: "",
        position: new THREE.Vector3(),
        altitude: 0,
      });
    }
    this.setFocus(this.focusId);
    this.updateTracks(day);
  }

  private removeTrack(view: TrackView) {
    this.scene.remove(view.full, view.done, view.bird.group, view.bird.shadow, view.tag);
    view.tag.element.remove();
    view.full.geometry.dispose();
    view.done.geometry.dispose();
    for (const m of [view.full.material, view.done.material] as LineMaterial[]) {
      m.dispose();
      this.lineMaterials = this.lineMaterials.filter((x) => x !== m);
    }
    view.bird.group.traverse((o) => {
      if (o instanceof THREE.Mesh) o.geometry.dispose();
    });
  }

  private updateTracks(day: number) {
    const ahead = new THREE.Vector3();
    for (const view of this.trackViews.values()) {
      const { segments } = view;
      const index = segmentAt(segments, day);
      const seg = segments[index];
      const t = THREE.MathUtils.clamp((day - seg.fromDay) / Math.max(1, seg.toDay - seg.fromDay), 0, 1);
      const pts: number[] = [];
      for (let i = 0; i < index; i++) pts.push(...segmentPoints(segments[i]));
      pts.push(...segmentPoints(seg, 0, seg.moving ? t : 1));
      if (pts.length < 6) pts.push(...pts.slice(0, 3));
      view.done.geometry.dispose();
      const geo = new LineGeometry();
      geo.setPositions(pts);
      view.done.geometry = geo;

      arcPoint(seg, t, view.position);
      view.moving = seg.moving && t > 0 && t < 1;
      view.place = seg.place;
      view.altitude = view.position.length() - SURFACE;
      // 진행 방향: 이동 중이면 호의 접선, 머무는 중이면 다음 목적지 쪽
      if (seg.moving) arcPoint(seg, Math.min(1, t + 0.004), ahead);
      else {
        const next = segments.slice(index + 1).find((s) => s.moving);
        ahead.copy(toVec3(next ? next.to : seg.from, SURFACE));
      }
      const up = view.position.clone().normalize();
      const fwd = ahead.sub(view.position);
      fwd.sub(up.clone().multiplyScalar(fwd.dot(up)));
      if (fwd.lengthSq() < 1e-12) fwd.set(0, 1, 0).sub(up.clone().multiplyScalar(up.y));
      view.bird.group.position.copy(view.position);
      view.bird.group.up.copy(up);
      view.bird.group.lookAt(view.position.clone().add(fwd.normalize()));
      const ground = view.position.clone().setLength(1.0012);
      view.bird.shadow.position.copy(ground);
      view.bird.shadow.lookAt(0, 0, 0);
      view.tag.position.copy(view.position);
      view.tagText.textContent = seg.place;
    }
  }

  heads(): HeadState[] {
    return [...this.trackViews.values()].map((v) => ({
      trackId: v.track.id,
      speciesId: v.species.id,
      moving: v.moving,
      place: v.place,
    }));
  }

  setHotspots(pins: HotspotPin[]) {
    for (const tag of this.hotspotTags) {
      this.scene.remove(tag);
      tag.element.remove();
    }
    this.hotspotTags = [];
    this.hotspotGroup.traverse((o) => {
      if (o instanceof THREE.Mesh) {
        o.geometry.dispose();
        (o.material as THREE.Material).dispose();
      }
    });
    this.hotspotGroup.clear();
    for (const pin of pins) {
      const base = toVec3(pin.at, 1);
      const up = base.clone().normalize();
      const active = pin.active > 0;
      // 탐조지 표시. 크기는 카메라 높이에 맞춰 매 프레임 조절한다
      const head = new THREE.Mesh(
        new THREE.SphereGeometry(active ? 0.0032 : 0.0022, 12, 8),
        new THREE.MeshBasicMaterial({ color: active ? "#c8463d" : "#8c8a82" }),
      );
      head.position.copy(up.clone().multiplyScalar(1.004));
      this.hotspotGroup.add(head);
      const { obj: tag, el: pinEl } = makeTag(
        `globe-pin${active ? " is-active" : ""}`,
        `<span>${escapeHtml(pin.name)}</span>${active ? `<span class="globe-pin__count">${pin.active}종</span>` : ""}`,
        () => this.callbacks.onSelectHotspot(pin.id),
      );
      pinEl.setAttribute("aria-label", `${pin.name}${active ? `, 지금 ${pin.active}종` : ""} 탐조지로 이동`);
      tag.position.copy(up.clone().multiplyScalar(1.004));
      this.hotspotTags.push(tag);
      this.scene.add(tag);
    }
  }

  setRegionTags(tags: RegionTag[]) {
    for (const tag of this.regionTags) {
      this.scene.remove(tag);
      tag.element.remove();
    }
    this.regionTags = tags.map((r) => {
      const { obj } = makeTag("globe-region", escapeHtml(r.name));
      obj.element.style.setProperty("--presence", String(0.35 + r.presence * 0.65));
      obj.position.copy(toVec3(r.at, 1.004));
      this.scene.add(obj);
      return obj;
    });
  }

  flyTo(center: LngLat, zoom: number, duration = 2600) {
    const from = this.camera.position.clone();
    const d1 = zoomToDistance(zoom);
    const to = toVec3(center, 1).normalize();
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) duration = 0;
    this.flight = { from: from.clone().normalize(), to, d0: from.length(), d1, start: performance.now(), duration };
  }

  private stepFlight(now: number) {
    const f = this.flight;
    if (!f) return;
    const raw = f.duration === 0 ? 1 : Math.min(1, (now - f.start) / f.duration);
    const e = raw < 0.5 ? 4 * raw ** 3 : 1 - (-2 * raw + 2) ** 3 / 2;
    const angle = f.from.angleTo(f.to);
    // 먼 곳으로 갈 때는 한 번 높이 올라갔다 내려온다
    const lift = Math.min(1.6, angle * 0.9) * Math.sin(Math.PI * e);
    const dir = new THREE.Vector3().copy(f.from);
    if (angle > 1e-4) {
      const q = new THREE.Quaternion().setFromUnitVectors(f.from, f.to);
      const qe = new THREE.Quaternion().slerp(q, e);
      dir.applyQuaternion(qe);
    }
    const dist = THREE.MathUtils.lerp(f.d0, f.d1, e) + lift * Math.max(0, 1 - Math.max(f.d0, f.d1) / 4);
    this.camera.position.copy(dir.multiplyScalar(dist));
    this.camera.lookAt(0, 0, 0);
    if (raw >= 1) {
      this.flight = null;
      this.scheduleDetail();
    }
  }

  private scheduleDetail() {
    window.clearTimeout(this.settleTimer);
    this.settleTimer = window.setTimeout(() => this.updateDetail(), 180);
  }

  private onPointerDown = (e: PointerEvent) => {
    this.pointerDown = { x: e.clientX, y: e.clientY };
  };

  private onPointerUp = (e: PointerEvent) => {
    const down = this.pointerDown;
    this.pointerDown = null;
    this.scheduleDetail();
    if (!down || Math.hypot(e.clientX - down.x, e.clientY - down.y) > 5) return;
    const rect = this.renderer.domElement.getBoundingClientRect();
    const ndc = new THREE.Vector2(((e.clientX - rect.left) / rect.width) * 2 - 1, -((e.clientY - rect.top) / rect.height) * 2 + 1);
    this.raycaster.setFromCamera(ndc, this.camera);
    const birds = [...this.trackViews.values()];
    const hits = this.raycaster.intersectObjects(
      birds.map((b) => b.bird.group),
      true,
    );
    if (hits.length === 0) return;
    let obj: THREE.Object3D | null = hits[0].object;
    while (obj && !birds.some((b) => b.bird.group === obj)) obj = obj.parent;
    const view = birds.find((b) => b.bird.group === obj);
    if (view) this.callbacks.onSelectSpecies(view.species.id);
  };

  /** 화면에서 겹치는 새 이름표를 아래로 비켜 놓고, 비킬 자리가 없으면 숨긴다 */
  private avoidTagCollisions() {
    const w = this.container.clientWidth;
    const h = this.container.clientHeight;
    const v = new THREE.Vector3();
    const items = [...this.trackViews.values()]
      .filter((view) => view.tag.visible)
      .map((view) => {
        v.copy(view.position).project(this.camera);
        return {
          view,
          x: ((v.x + 1) / 2) * w + 14,
          y: ((1 - v.y) / 2) * h,
          w: view.tagEl.offsetWidth,
          h: view.tagEl.offsetHeight,
          focus: view.species.id === this.focusId,
        };
      })
      .sort((a, b) => Number(b.focus) - Number(a.focus) || a.y - b.y);
    const placed: { x0: number; x1: number; y0: number; y1: number }[] = [];
    // 서해 갯벌 위에는 이름표를 두지 않는다
    const flat = toVec3(WEST_SEA, 1);
    if (flat.clone().normalize().dot(this.camera.position.clone().normalize()) > 0.3) {
      v.copy(flat).project(this.camera);
      const fx = ((v.x + 1) / 2) * w;
      const fy = ((1 - v.y) / 2) * h;
      placed.push({ x0: fx - 26, x1: fx + 26, y0: fy - 34, y1: fy + 30 });
    }
    for (const it of items) {
      let top = it.y - it.h / 2;
      let ok = false;
      for (let tries = 0; tries < 5; tries++) {
        const hit = placed.find((p) => it.x < p.x1 + 4 && it.x + it.w > p.x0 - 4 && top < p.y1 + 3 && top + it.h > p.y0 - 3);
        if (!hit) {
          ok = true;
          break;
        }
        top = hit.y1 + 3;
      }
      const dy = top - (it.y - it.h / 2);
      it.view.tagEl.style.transform = `translateY(calc(-50% + ${dy.toFixed(1)}px))`;
      it.view.tagEl.style.setProperty("--dy", `${dy.toFixed(1)}px`);
      it.view.tagEl.classList.toggle("is-shifted", dy > 0.5);
      if (!ok) {
        it.view.tag.visible = false;
        continue;
      }
      placed.push({ x0: it.x, x1: it.x + it.w, y0: top, y1: top + it.h });
    }
  }

  private resize() {
    const { clientWidth: w, clientHeight: h } = this.container;
    if (w === 0 || h === 0) return;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
    this.labels.setSize(w, h);
    (this.points.material as THREE.ShaderMaterial).uniforms.scale.value = (h * this.renderer.getPixelRatio()) / (2 * Math.tan(15 * RAD));
    for (const m of this.lineMaterials) m.resolution.set(w, h);
  }

  private loop = () => {
    if (this.disposed) return;
    this.frame = requestAnimationFrame(this.loop);
    if (document.hidden) return;
    const now = performance.now();
    const time = now / 1000;
    this.time.value = time;
    if (this.flight) this.stepFlight(now);
    else this.controls.update();

    const dist = this.camera.position.length();
    const alt = dist - 1;
    this.controls.rotateSpeed = THREE.MathUtils.clamp(alt * 0.35, 0.06, 0.6);
    const camDir = this.camera.position.clone().normalize();
    const horizon = 1 / dist;
    const birdScale = THREE.MathUtils.clamp(alt * 0.016, 0.004, 0.055);

    for (const view of this.trackViews.values()) {
      animateBird(view.bird, time, view.moving);
      view.bird.group.scale.setScalar(birdScale);
      const lift = view.altitude;
      view.bird.shadow.scale.setScalar(birdScale * Math.max(0.3, 1 - lift * 8));
      (view.bird.shadow.material as THREE.MeshBasicMaterial).opacity = 0.4 * Math.max(0.1, 1 - lift * 12);
      const facing = view.position.clone().normalize().dot(camDir);
      view.tag.visible = facing > horizon + 0.03;
    }
    this.avoidTagCollisions();
    const pinScale = THREE.MathUtils.clamp(alt / 0.5, 0.12, 1);
    for (const pin of this.hotspotGroup.children) pin.scale.setScalar(pinScale);
    const near = dist < 1.3;
    for (const tag of this.hotspotTags) tag.visible = near && tag.position.clone().normalize().dot(camDir) > horizon + 0.01;
    for (const tag of this.regionTags) tag.visible = tag.position.clone().normalize().dot(camDir) > horizon + 0.05;

    this.renderer.render(this.scene, this.camera);
    this.labels.render(this.scene, this.camera);

    if (now - this.lastViewEmit > 200) {
      this.lastViewEmit = now;
      this.callbacks.onView({ distance: dist, center: toLngLat(this.camera.position) });
    }
  };

  dispose() {
    this.disposed = true;
    cancelAnimationFrame(this.frame);
    window.clearTimeout(this.settleTimer);
    this.resizeObserver.disconnect();
    this.controls.dispose();
    for (const view of this.trackViews.values()) this.removeTrack(view);
    this.scene.traverse((o) => {
      if (o instanceof THREE.Mesh || o instanceof THREE.Points) {
        o.geometry.dispose();
        const m = o.material as THREE.Material | THREE.Material[];
        (Array.isArray(m) ? m : [m]).forEach((x) => x.dispose());
      }
    });
    this.renderer.dispose();
    this.renderer.domElement.remove();
    this.labels.domElement.remove();
  }
}
