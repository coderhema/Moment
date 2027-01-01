/* The warm light behind the first and last panels: slow vermilion and marigold over maroon black. */
export const LIGHT = /* glsl */ `
float spill(vec2 p, vec2 c, vec2 r) { vec2 q = (p - c) / r; return exp(-dot(q, q) * 1.5); }
vec3 light(vec2 p, float t, vec2 ptr) {
  vec2 w = p + 0.05 * vec2(sin(p.y * 4.0 + t * 0.35), cos(p.x * 3.4 - t * 0.28));
  vec3 c = vec3(0.050, 0.006, 0.013);
  c = mix(c, vec3(0.300, 0.012, 0.060), spill(w, vec2(0.02, 0.62), vec2(0.62, 0.80)));
  c = mix(c, vec3(0.800, 0.055, 0.040), spill(w, vec2(1.02 + 0.03 * sin(t * 0.21), 0.42), vec2(0.52, 0.66)) * 0.94);
  c = mix(c, vec3(1.000, 0.210, 0.045), spill(w, vec2(0.58 + 0.08 * sin(t * 0.17), -0.06), vec2(0.70, 0.60)));
  c = mix(c, vec3(1.000, 0.640, 0.160), spill(w, vec2(0.56 + 0.12 * sin(t * 0.23), -0.10), vec2(0.50, 0.42)));
  c += vec3(0.300, 0.070, 0.020) * spill(p, ptr, vec2(0.26, 0.34)) * 0.55;
  c *= mix(0.42, 1.0, smoothstep(1.12, 0.45, p.y));
  float n = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233)) + t) * 43758.5453);
  return c + (n - 0.5) * 0.028;
}`;

const VERT = `attribute vec2 a; void main() { gl_Position = vec4(a, 0.0, 1.0); }`;
const FRAG = `precision highp float; uniform vec2 size; uniform float time; uniform vec2 ptr; ${LIGHT}
void main() { gl_FragColor = vec4(light(gl_FragCoord.xy / size, time, ptr), 1.0); }`;

export function createLight(host: HTMLElement) {
  const canvas = document.createElement("canvas");
  canvas.className = "absolute inset-0 size-full";
  host.append(canvas);
  const gl = canvas.getContext("webgl", { antialias: false, alpha: false });
  if (!gl) return { draw() {}, dispose: () => canvas.remove() };
  const program = gl.createProgram()!;
  for (const [type, source] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, FRAG]] as const) {
    const shader = gl.createShader(type)!;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
  }
  gl.bindAttribLocation(program, 0, "a");
  gl.linkProgram(program);
  gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  const at = (name: string) => gl.getUniformLocation(program, name);
  const [uSize, uTime, uPtr] = [at("size"), at("time"), at("ptr")];
  return {
    draw(time: number, px: number, py: number) {
      // Soft light needs no more than half resolution.
      const w = Math.max(2, Math.round(host.clientWidth / 2));
      const h = Math.max(2, Math.round(host.clientHeight / 2));
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
        gl.viewport(0, 0, w, h);
      }
      gl.uniform2f(uSize, w, h);
      gl.uniform1f(uTime, time);
      gl.uniform2f(uPtr, px, py);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
    dispose() {
      gl.getExtension("WEBGL_lose_context")?.loseContext();
      canvas.remove();
    },
  };
}
