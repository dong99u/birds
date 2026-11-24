import * as THREE from "three";
import type { LngLat } from "@/data/types";

const RAD = Math.PI / 180;

/**
 * 경위도를 반지름 r 구 위의 점으로 바꾼다.
 * THREE.SphereGeometry의 UV와 같은 기준이라(u=0이 경도 -180°) 등장방형 텍스처가 그대로 맞는다.
 */
export function toVec3([lng, lat]: LngLat, r = 1, out = new THREE.Vector3()): THREE.Vector3 {
  const phi = (lng + 180) * RAD;
  const theta = (90 - lat) * RAD;
  return out.set(-r * Math.cos(phi) * Math.sin(theta), r * Math.cos(theta), r * Math.sin(phi) * Math.sin(theta));
}

export function toLngLat(v: THREE.Vector3): LngLat {
  const n = v.clone().normalize();
  const lat = 90 - Math.acos(THREE.MathUtils.clamp(n.y, -1, 1)) / RAD;
  let lng = Math.atan2(n.z, -n.x) / RAD - 180;
  if (lng < -180) lng += 360;
  return [lng, lat];
}

/** 맵 줌 단계(스토리 데이터가 쓰는 값)를 카메라와 지구 중심 사이 거리로 바꾼다 */
export function zoomToDistance(zoom: number): number {
  return THREE.MathUtils.clamp(1 + 20.6 / 2 ** zoom, 1.12, 4.6);
}

/** 지구 자전축 기울기에 따른 태양 적위. 하지에 +23.4°, 동지에 -23.4° */
export function solarDeclination(day: number): number {
  return 23.44 * Math.sin((2 * Math.PI * (day - 80)) / 365);
}
