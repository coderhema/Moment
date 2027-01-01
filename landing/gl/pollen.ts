import * as THREE from "three";
import { petal } from "../lib/mark";

/*
  One set of points with three shapes: a spiked pollen grain, loose dust, and a five-petal bloom.
  `burst` breaks the grain, `bloom` gathers the dust into the flower, `drift` blows it away.
*/
const VERT = /* glsl */ `
attribute vec3 aSeed; attribute float aSpike; attribute vec4 aBloom;
uniform float uTime, uBurst, uBloom, uDrift, uPx, uScale; uniform vec2 uPtr; uniform mat3 uTurn;
varying vec3 vColor; varying float vAlpha;
void main() {
  vec3 dir = position;
  float wave = sin(dir.x * 4.0 + uTime * 0.9) * sin(dir.y * 3.6 - uTime * 0.7) * sin(dir.z * 4.2 + uTime * 0.5);
  float r = 0.86 + aSpike * 0.30 + wave * 0.07;
  vec3 grain = uTurn * (dir * r);
  vec3 n = uTurn * dir;

  float b = uBurst;
  vec3 dust = grain * (1.0 + b * (0.22 + aSeed.x * aSeed.x * 1.5));
  dust += b * 0.26 * vec3(sin(aSeed.y * 40.0 + uTime * 0.6 + dir.y * 5.0), cos(aSeed.z * 40.0 + uTime * 0.5 + dir.x * 5.0), sin(aSeed.x * 40.0 + uTime * 0.4));

  // Petals open from the heart outwards.
  float open = smoothstep(aBloom.w * 0.55, aBloom.w * 0.55 + 0.45, uBloom);
  float turn = uTime * 0.09 + (1.0 - open) * 1.6;
  vec3 f = aBloom.xyz;
  f.z += 0.05 * sin(uTime * 0.8 + aBloom.w * 5.0);
  f.xy = mat2(cos(turn), -sin(turn), sin(turn), cos(turn)) * f.xy;
  float ct = 0.86, st = 0.51;
  f = vec3(f.x, f.y * ct - f.z * st, f.y * st + f.z * ct);
  vec3 p = mix(dust, f * 1.16, open);

  float away = smoothstep(aSeed.x * 0.6, aSeed.x * 0.6 + 0.4, uDrift);
  p += away * vec3(0.5 + aSeed.y * 1.4, 0.7 + aSeed.z * 1.6, aSeed.x * 1.2);

  vec4 mv = modelViewMatrix * vec4(p * uScale, 1.0);
  vec4 clip = projectionMatrix * mv;
  // The pointer parts the pollen.
  vec2 d = clip.xy / clip.w - uPtr;
  d.x *= projectionMatrix[1][1] / projectionMatrix[0][0];
  float push = exp(-dot(d, d) * 42.0) * 0.09;
  clip.xy += normalize(d + 1e-4) * push * clip.w;
  gl_Position = clip;

  float rim = pow(1.0 - abs(n.z), 1.5);
  vec3 ember = vec3(1.0, 0.24, 0.05), gold = vec3(1.0, 0.70, 0.20), pale = vec3(1.0, 0.95, 0.86);
  vec3 grainColor = mix(ember, gold, smoothstep(0.1, 0.65, rim + aSpike * 0.5));
  grainColor = mix(grainColor, pale, smoothstep(0.55, 1.0, rim) * smoothstep(-0.5, 0.9, n.y));
  vec3 bloomColor = mix(vec3(1.0, 0.80, 0.30), ember, smoothstep(0.10, 0.62, aBloom.w));
  bloomColor = mix(bloomColor, vec3(1.0, 0.42, 0.52), smoothstep(0.68, 1.0, aBloom.w));
  vColor = mix(grainColor, bloomColor, open);
  float grainAlpha = mix(0.08 + rim * 1.15 + aSpike * 0.34, 0.30 + 0.5 * aSeed.y, b);
  vAlpha = mix(grainAlpha, 0.50 + 0.45 * aSeed.z, open) * (1.0 - away);
  gl_PointSize = uPx * (1.0 + aSeed.y * 0.9 + b * (1.0 - open) * aSeed.z * 2.2) * (4.4 / -mv.z);
}`;
const FRAG = /* glsl */ `
varying vec3 vColor; varying float vAlpha;
void main() {
  float d = length(gl_PointCoord - 0.5);
  float a = smoothstep(0.5, 0.18, d) * vAlpha;
  if (a < 0.01) discard;
  gl_FragColor = vec4(vColor * a, a);
}`;

const GOLDEN = Math.PI * (3 - Math.sqrt(5));
const fib = (i: number, n: number, out: THREE.Vector3) => {
  const y = 1 - ((i + 0.5) / n) * 2;
  const r = Math.sqrt(1 - y * y);
  return out.set(Math.cos(i * GOLDEN) * r, y, Math.sin(i * GOLDEN) * r);
};

function build(count: number) {
  const spikes = Array.from({ length: 74 }, (_, i) => fib(i, 74, new THREE.Vector3()));
  const dir = new Float32Array(count * 3);
  const seed = new Float32Array(count * 3);
  const spike = new Float32Array(count);
  const bloom = new Float32Array(count * 4);
  const v = new THREE.Vector3();
  for (let i = 0; i < count; i++) {
    fib(i, count, v);
    v.toArray(dir, i * 3);
    let near = -1;
    for (const s of spikes) near = Math.max(near, s.dot(v));
    spike[i] = Math.pow(Math.max(0, (near - 0.962) / 0.038), 1.7);
    for (let k = 0; k < 3; k++) seed[i * 3 + k] = Math.random();
    // A seventh of the points are the stamens, the rest are petals.
    if (i % 7 === 0) {
      const stem = (i / 7) % 13;
      const a = (stem / 13) * Math.PI * 2;
      const h = Math.random();
      const tip = h > 0.82;
      const puff = tip ? 0.045 : 0.006;
      const reach = 0.05 + (tip ? 0.92 : h) * 0.24;
      bloom.set([Math.cos(a) * reach + (Math.random() - 0.5) * puff, Math.sin(a) * reach + (Math.random() - 0.5) * puff, 0.08 + (tip ? 0.92 : h) * 0.46 + (Math.random() - 0.5) * puff, h * 0.2], i * 4);
    } else {
      const t = Math.random() * Math.PI * 2;
      const r = Math.pow(Math.random(), 0.46);
      const [x, y] = petal(t);
      const size = Math.hypot(x, y);
      const curl = 0.42 * Math.pow(r * size, 2) - 0.34 * Math.pow(r * size, 5) + 0.05 * Math.cos(t * 40);
      bloom.set([x * r, y * r, curl, r * size], i * 4);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.BufferAttribute(dir, 3));
  g.setAttribute("aSeed", new THREE.BufferAttribute(seed, 3));
  g.setAttribute("aSpike", new THREE.BufferAttribute(spike, 1));
  g.setAttribute("aBloom", new THREE.BufferAttribute(bloom, 4));
  return g;
}

export type PollenState = { burst: number; bloom: number; drift: number; px: number; py: number };

export function createPollen(host: HTMLElement) {
  const small = window.innerWidth < 768;
  const renderer = new THREE.WebGLRenderer({ antialias: false, alpha: true, powerPreference: "high-performance" });
  const dpr = Math.min(window.devicePixelRatio, small ? 2 : 1.75);
  renderer.setPixelRatio(dpr);
  renderer.domElement.className = "absolute inset-0 size-full";
  host.append(renderer.domElement);
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(35, 1, 0.1, 30);
  camera.position.z = 4.4;
  const geometry = build(small ? 22000 : 52000);
  const uniforms = {
    uTime: { value: 0 },
    uBurst: { value: 0 },
    uBloom: { value: 0 },
    uDrift: { value: 0 },
    uPx: { value: dpr * 1.5 },
    uScale: { value: 1 },
    uPtr: { value: new THREE.Vector2(9, 9) },
    uTurn: { value: new THREE.Matrix3() },
  };
  const material = new THREE.ShaderMaterial({
    vertexShader: VERT,
    fragmentShader: FRAG,
    uniforms,
    transparent: true,
    depthTest: false,
    depthWrite: false,
    blending: THREE.CustomBlending,
    blendSrc: THREE.OneFactor,
    blendDst: THREE.OneFactor,
  });
  const points = new THREE.Points(geometry, material);
  points.frustumCulled = false;
  scene.add(points);
  const turn = new THREE.Matrix4();
  const euler = new THREE.Euler();
  let w = 0;
  let h = 0;
  return {
    draw(time: number, s: PollenState) {
      if (host.clientWidth !== w || host.clientHeight !== h) {
        w = host.clientWidth;
        h = host.clientHeight;
        renderer.setSize(w, h, false);
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        uniforms.uScale.value = Math.min(1.06, (w / h) * 1.12);
      }
      uniforms.uTime.value = time;
      uniforms.uBurst.value = s.burst;
      uniforms.uBloom.value = s.bloom;
      uniforms.uDrift.value = s.drift;
      uniforms.uPtr.value.set(s.px, s.py);
      euler.set(0.35 + Math.sin(time * 0.2) * 0.12, time * 0.22, 0.2);
      uniforms.uTurn.value.setFromMatrix4(turn.makeRotationFromEuler(euler));
      renderer.render(scene, camera);
    },
    dispose() {
      geometry.dispose();
      material.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
      renderer.domElement.remove();
    },
  };
}
