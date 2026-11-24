import * as THREE from "three";

/**
 * 젖은 갯벌처럼 빛나는 지구 재질.
 * 계절에 따라 기우는 햇빛, 밤 쪽의 어두운 진흙빛, 바다와 갯벌에만 맺히는 햇빛 반짝임을 그린다.
 */
export function earthMaterial(
  map: THREE.Texture,
  spec: THREE.Texture,
  sunDir: THREE.Vector3,
  season: { value: number },
  time: { value: number },
  edgeFade = 0,
) {
  return new THREE.ShaderMaterial({
    uniforms: {
      map: { value: map },
      specMap: { value: spec },
      sunDir: { value: sunDir },
      edgeFade: { value: edgeFade },
      glasswort: season,
      time,
    },
    transparent: edgeFade > 0,
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      varying vec3 vNormal;
      varying vec3 vWorld;
      void main() {
        vUv = uv;
        vNormal = normalize(mat3(modelMatrix) * normal);
        vec4 world = modelMatrix * vec4(position, 1.0);
        vWorld = world.xyz;
        gl_Position = projectionMatrix * viewMatrix * world;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform sampler2D map;
      uniform sampler2D specMap;
      uniform vec3 sunDir;
      uniform float edgeFade;
      uniform float glasswort;
      uniform float time;
      varying vec2 vUv;
      varying vec3 vNormal;
      varying vec3 vWorld;
      void main() {
        vec3 base = texture2D(map, vUv).rgb;
        float wet = texture2D(specMap, vUv).r;
        vec3 n = normalize(vNormal);
        vec3 v = normalize(cameraPosition - vWorld);
        float ndl = dot(n, sunDir);
        float day = smoothstep(-0.38, 0.32, ndl);
        // 밤 쪽은 푸른 진흙빛으로 가라앉되 해안선은 읽힌다
        vec3 night = base * vec3(0.40, 0.43, 0.46);
        vec3 lit = base * (0.62 + 0.55 * max(ndl, 0.0));
        vec3 color = mix(night, lit, day);
        // 물에는 좁은 햇빛, 갯벌에는 젖은 진흙의 넓은 은빛
        vec3 r = reflect(-sunDir, n);
        // 갯벌 폭이 곳마다 다르도록 경위도에 고정된 얼룩으로 띠를 군데군데 끊는다
        vec3 p = normalize(vWorld) * 180.0;
        float n1 = sin(p.x * 0.5 + sin(p.y * 1.1)) * sin(p.z * 0.6 + sin(p.x * 0.8));
        float n2 = sin(p.x * 2.7 - p.z * 1.9) * sin(p.y * 2.3 + p.x * 0.6);
        float patchy = smoothstep(0.25, 0.65, 0.5 + 0.45 * n1 + 0.15 * n2);
        float flatRaw = smoothstep(0.45, 0.9, wet);
        color = mix(color, color * 0.6, flatRaw * (1.0 - patchy) * 0.75);
        float flatMask = flatRaw * mix(0.2, 1.0, patchy);
        float glint = pow(max(dot(r, v), 0.0), 220.0) * (1.0 - flatMask) * wet * day;
        float facing = max(dot(n, v), 0.0);
        // 얇게 남은 물막이 천천히 일렁이며 빛을 받는다
        float ripple = 0.5 + 0.5 * sin(p.x * 1.3 + time * 0.7) * sin(p.z * 1.1 - time * 0.5 + p.y * 0.7);
        float sheen = flatMask * day * (0.18 + 0.45 * pow(1.0 - facing, 2.0) + 0.7 * pow(max(dot(r, v), 0.0), 5.0)) * (0.55 + 0.6 * ripple) * (0.4 + 0.6 * wet);
        // 가을에는 칠면초가 갯벌 가장자리를 붉게 물들인다
        vec3 flatTone = mix(vec3(0.86, 0.85, 0.80), vec3(0.72, 0.30, 0.26), glasswort * 0.55);
        color += flatTone * sheen * 0.5 + vec3(0.93, 0.90, 0.82) * glint * 0.18;
        // 가장자리 대기
        float rim = pow(1.0 - max(dot(n, v), 0.0), 3.0);
        color += vec3(0.55, 0.66, 0.64) * rim * (0.10 + 0.30 * day);
        float alpha = 1.0;
        if (edgeFade > 0.0) {
          vec2 e = min(vUv, 1.0 - vUv);
          alpha = smoothstep(0.0, edgeFade, min(e.x, e.y));
        }
        gl_FragColor = vec4(color, alpha);
        #include <colorspace_fragment>
      }
    `,
  });
}

/** 지구 뒤로 번지는 은청록 대기 */
export function atmosphereMaterial(sunDir: THREE.Vector3) {
  return new THREE.ShaderMaterial({
    uniforms: { sunDir: { value: sunDir } },
    side: THREE.BackSide,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    vertexShader: /* glsl */ `
      varying vec3 vNormal;
      varying vec3 vWorld;
      void main() {
        vNormal = normalize(mat3(modelMatrix) * normal);
        vec4 world = modelMatrix * vec4(position, 1.0);
        vWorld = world.xyz;
        gl_Position = projectionMatrix * viewMatrix * world;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 sunDir;
      varying vec3 vNormal;
      varying vec3 vWorld;
      void main() {
        vec3 v = normalize(cameraPosition - vWorld);
        float facing = dot(normalize(vNormal), v);
        float glow = pow(clamp(facing + 0.42, 0.0, 1.0), 4.0);
        float lit = 0.35 + 0.65 * smoothstep(-0.4, 0.5, dot(normalize(vWorld), sunDir));
        gl_FragColor = vec4(vec3(0.62, 0.74, 0.71) * glow * lit * 0.9, glow * lit);
      }
    `,
  });
}
