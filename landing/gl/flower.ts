import * as THREE from "three";
import { petal } from "../lib/mark";
import { LIGHT } from "./light";

/* The mark blown up like a balloon and chromed, in front of the same warm light as the first panel. */
function balloon() {
  const RINGS = 72;
  const STEPS = 480;
  const pos: number[] = [];
  const index: number[] = [];
  for (const side of [1, -1]) {
    const start = pos.length / 3;
    for (let i = 0; i <= RINGS; i++) {
      // Rings crowd towards the rim, where the surface turns fastest.
      const r = Math.sin((i / RINGS) * (Math.PI / 2));
      for (let j = 0; j < STEPS; j++) {
        const [x, y] = petal((j / STEPS) * Math.PI * 2);
        const reach = Math.hypot(x, y);
        const k = THREE.MathUtils.smoothstep(r, 0, 0.8);
        const belly = THREE.MathUtils.lerp(0.62, reach, k);
        const heart = 1 - 0.42 * Math.exp(-Math.pow((r * reach) / 0.17, 2));
        pos.push(x * r, y * r, side * 0.44 * belly * Math.sqrt(Math.max(0, 1 - r * r)) * heart);
      }
    }
    for (let i = 0; i < RINGS; i++) {
      for (let j = 0; j < STEPS; j++) {
        const a = start + i * STEPS + j;
        const b = start + i * STEPS + ((j + 1) % STEPS);
        const c = a + STEPS;
        const d = b + STEPS;
        if (side > 0) index.push(a, c, b, b, c, d);
        else index.push(a, b, c, b, d, c);
      }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(index);
  g.computeVertexNormals();
  // Both halves share the rim: make their normals agree so no seam shows.
  const n = g.getAttribute("normal") as THREE.BufferAttribute;
  const half = (RINGS + 1) * STEPS;
  for (let j = 0; j < STEPS; j++) {
    const a = RINGS * STEPS + j;
    const v = new THREE.Vector3(n.getX(a) + n.getX(a + half), n.getY(a) + n.getY(a + half), 0).normalize();
    n.setXYZ(a, v.x, v.y, 0);
    n.setXYZ(a + half, v.x, v.y, 0);
  }
  return g;
}

/** What the chrome sees: a pale sky, a thin dark horizon, warm ground and a strip of cobalt. */
function studio(renderer: THREE.WebGLRenderer) {
  const room = new THREE.Scene();
  const dome = new THREE.Mesh(
    new THREE.SphereGeometry(10, 64, 48),
    new THREE.ShaderMaterial({
      side: THREE.BackSide,
      vertexShader: `varying vec3 v; void main() { v = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
      fragmentShader: `varying vec3 v;
        void main() {
          vec3 d = normalize(v);
          float y = d.y + 0.18 * d.x + 0.08 * sin(d.x * 4.0 + d.z * 3.0);
          // Sky: dark at the horizon, silver, a white band, then falling back to smoke overhead.
          vec3 c = mix(vec3(0.030, 0.006, 0.012), vec3(0.62, 0.52, 0.53), smoothstep(0.00, 0.26, y));
          c = mix(c, vec3(1.9, 1.78, 1.70), smoothstep(0.26, 0.50, y));
          c = mix(c, vec3(0.16, 0.09, 0.12), smoothstep(0.56, 0.92, y));
          // Ground: a hot line of marigold sinking into red, then maroon.
          vec3 g = mix(vec3(2.6, 1.15, 0.22), vec3(1.25, 0.12, 0.03), smoothstep(-0.14, -0.40, y));
          g = mix(g, vec3(0.10, 0.008, 0.016), smoothstep(-0.48, -0.86, y));
          c = mix(c, g, smoothstep(-0.05, -0.11, y));
          c = mix(c, vec3(0.03, 0.08, 1.9), smoothstep(0.86, 0.93, dot(d, normalize(vec3(-1.0, -0.05, 0.35)))));
          c += vec3(5.0) * smoothstep(0.955, 0.972, dot(d, normalize(vec3(0.35, 0.80, 0.85))));
          gl_FragColor = vec4(c, 1.0);
        }`,
    }),
  );
  room.add(dome);
  const pmrem = new THREE.PMREMGenerator(renderer);
  const map = pmrem.fromScene(room, 0, 0.1, 100, { size: 512 }).texture;
  pmrem.dispose();
  dome.geometry.dispose();
  dome.material.dispose();
  return map;
}

export function createFlower(host: HTMLElement) {
  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.75));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.domElement.className = "absolute inset-0 size-full";
  host.append(renderer.domElement);
  const scene = new THREE.Scene();
  scene.environment = studio(renderer);
  const camera = new THREE.PerspectiveCamera(28, 1, 0.1, 40);
  camera.position.z = 7;

  const uniforms = { size: { value: new THREE.Vector2(1, 1) }, time: { value: 0 } };
  const wall = new THREE.Mesh(
    new THREE.PlaneGeometry(2, 2),
    new THREE.ShaderMaterial({
      uniforms,
      depthTest: false,
      depthWrite: false,
      toneMapped: false,
      vertexShader: `void main() { gl_Position = vec4(position.xy, 1.0, 1.0); }`,
      fragmentShader: `uniform vec2 size; uniform float time; ${LIGHT}
        void main() { gl_FragColor = vec4(light(gl_FragCoord.xy / size, time, vec2(-9.0)), 1.0); }`,
    }),
  );
  wall.frustumCulled = false;
  wall.renderOrder = -1;
  scene.add(wall);

  const geometry = balloon();
  const material = new THREE.MeshPhysicalMaterial({ color: 0xffffff, metalness: 1, roughness: 0.03, envMapIntensity: 1.15 });
  const flower = new THREE.Mesh(geometry, material);
  scene.add(flower);
  let w = 0;
  let h = 0;
  return {
    draw(time: number, px: number, py: number, turn: number) {
      if (host.clientWidth !== w || host.clientHeight !== h) {
        w = host.clientWidth;
        h = host.clientHeight;
        renderer.setSize(w, h, false);
        renderer.getDrawingBufferSize(uniforms.size.value);
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        const half = Math.tan((14 * Math.PI) / 180) * 7;
        const wide = w >= h;
        flower.scale.setScalar(wide ? half * 0.98 : Math.min(half * 0.74, half * camera.aspect * 1.28));
        flower.position.set(wide ? half * camera.aspect * 0.47 : half * camera.aspect * 0.3, wide ? 0.02 : -half * 0.4, 0);
      }
      uniforms.time.value = time;
      flower.rotation.set(-0.32 + py * 0.16, -0.42 + px * 0.24 + Math.sin(time * 0.35) * 0.16, time * 0.16 + turn);
      renderer.render(scene, camera);
    },
    dispose() {
      geometry.dispose();
      material.dispose();
      scene.environment?.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
      renderer.domElement.remove();
    },
  };
}
