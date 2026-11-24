import * as THREE from "three";

/** 몸길이(cm)로 날갯짓 빠르기를 정한다. 작은 새일수록 빠르다 (화면에서 보이도록 실제보다 느리게) */
export function flapRate(lengthCm: string): number {
  const cm = parseFloat(lengthCm);
  return THREE.MathUtils.clamp(9 - cm / 20, 1.6, 8);
}

export interface BirdModel {
  group: THREE.Group;
  /** 위치·방향과 별개로 날갯짓만 맡는 노드 */
  body: THREE.Group;
  left: THREE.Object3D;
  right: THREE.Object3D;
  shadow: THREE.Mesh;
  rate: number;
  phase: number;
  /** 길쭉한 몸과 긴 날개(두루미·고니)인지 */
  long: boolean;
}

function wingGeometry(span: number, chord: number): THREE.BufferGeometry {
  // 뿌리에서 끝으로 갈수록 뒤로 젖혀진 날개. +X가 날개 끝, +Z가 앞
  const v = new Float32Array([
    0, 0, chord * 0.55,
    0, 0, -chord * 0.45,
    span * 0.55, 0.02, chord * 0.25,
    span * 0.55, 0.02, -chord * 0.55,
    span, 0.04, -chord * 0.35,
  ]);
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.BufferAttribute(v, 3));
  g.setIndex([0, 1, 2, 1, 3, 2, 2, 3, 4]);
  g.computeVertexNormals();
  return g;
}

/**
 * 낮은 다각형 새. 앞은 +Z, 위는 +Y.
 * 색은 종 색, 배는 조개껍질 흰색이라 밤 쪽에서도 실루엣이 읽힌다.
 */
export function createBird(color: string, lengthCm: string): BirdModel {
  const cm = parseFloat(lengthCm);
  const long = cm >= 80;
  const group = new THREE.Group();
  const body = new THREE.Group();
  group.add(body);

  const wingMat = new THREE.MeshStandardMaterial({
    color,
    emissive: color,
    emissiveIntensity: 0.28,
    roughness: 0.65,
    flatShading: true,
    side: THREE.DoubleSide,
  });
  const bellyMat = new THREE.MeshStandardMaterial({
    color: "#e9e6df",
    emissive: "#e9e6df",
    emissiveIntensity: 0.15,
    roughness: 0.8,
    flatShading: true,
  });

  const torso = new THREE.Mesh(new THREE.OctahedronGeometry(0.5, 0), bellyMat);
  torso.scale.set(0.34, 0.3, long ? 1.25 : 1.0);
  body.add(torso);
  const back = new THREE.Mesh(new THREE.OctahedronGeometry(0.5, 0), wingMat);
  back.scale.set(0.3, 0.2, long ? 1.15 : 0.92);
  back.position.y = 0.06;
  body.add(back);
  // 목과 부리: 두루미·고니는 길게 뺀다
  const neck = new THREE.Mesh(new THREE.ConeGeometry(0.07, long ? 0.75 : 0.32, 4), bellyMat);
  neck.rotation.x = Math.PI / 2;
  neck.position.z = long ? 0.85 : 0.55;
  body.add(neck);
  const tail = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.36, 3), wingMat);
  tail.rotation.x = -Math.PI / 2;
  tail.position.z = long ? -0.78 : -0.6;
  body.add(tail);
  if (long) {
    // 뒤로 뻗은 다리
    const legs = new THREE.Mesh(new THREE.ConeGeometry(0.03, 0.6, 3), bellyMat);
    legs.rotation.x = -Math.PI / 2;
    legs.position.set(0, -0.05, -1.05);
    body.add(legs);
  }

  const span = long ? 1.55 : 1.2;
  const chord = long ? 0.6 : 0.5;
  const geo = wingGeometry(span, chord);
  const right = new THREE.Object3D();
  right.add(new THREE.Mesh(geo, wingMat));
  right.position.set(0.12, 0.08, 0.05);
  const left = new THREE.Object3D();
  const leftMesh = new THREE.Mesh(geo, wingMat);
  leftMesh.scale.x = -1;
  left.add(leftMesh);
  left.position.set(-0.12, 0.08, 0.05);
  body.add(left, right);

  const shadow = new THREE.Mesh(
    new THREE.CircleGeometry(0.5, 20),
    new THREE.MeshBasicMaterial({ color: "#0b0a08", transparent: true, opacity: 0.35, depthWrite: false, side: THREE.DoubleSide }),
  );

  return { group, body, left, right, shadow, rate: flapRate(lengthCm), phase: Math.random() * Math.PI * 2, long };
}

/** 날갯짓. 머무는 중이면 날개를 몸 뒤로 접고 살짝 몸을 흔든다 */
export function animateBird(b: BirdModel, time: number, moving: boolean) {
  if (moving) {
    const a = Math.sin(time * b.rate * Math.PI + b.phase);
    const amp = b.long ? 0.55 : 0.75;
    b.right.rotation.set(0, 0, a * amp + 0.1);
    b.left.rotation.set(0, 0, -a * amp - 0.1);
    b.body.position.y = -a * 0.06;
    b.body.rotation.z = 0;
  } else {
    b.right.rotation.set(0, 1.35, -0.12);
    b.left.rotation.set(0, -1.35, 0.12);
    b.body.position.y = 0;
    b.body.rotation.z = Math.sin(time * 1.3 + b.phase) * 0.06;
  }
}
