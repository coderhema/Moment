/*
  The five-petal pinwheel mark: one closed outline. The same curve draws the loader, the carousel card,
  the opening that swallows the page, the pollen bloom and the chrome flower.
*/
export const PETALS = 5;
/** Radius of the valleys between petals (the tips reach 1). The opening uses it to know when it covers the screen. */
export const VALLEY = 0.4;
const LEAN = 0.34;

/** Point on the outline for an angle in radians. y points up. */
export function petal(t: number): [number, number] {
  const c = Math.abs(Math.cos((PETALS * t) / 2));
  const r = VALLEY + (1 - VALLEY) * Math.pow(c, 0.82);
  const a = t + LEAN * r * r + Math.PI / 2;
  return [Math.cos(a) * r, Math.sin(a) * r];
}

/** SVG path of the mark, centred on cx, cy with outer radius `size`, turned by `turn` radians. */
export function markPath(cx: number, cy: number, size: number, turn = 0, steps = 200): string {
  const cos = Math.cos(turn);
  const sin = Math.sin(turn);
  let d = "";
  for (let i = 0; i < steps; i++) {
    const [px, py] = petal((i / steps) * Math.PI * 2);
    const x = cx + (px * cos + py * sin) * size;
    const y = cy + (px * sin - py * cos) * size;
    d += `${i ? "L" : "M"}${x.toFixed(2)} ${y.toFixed(2)}`;
  }
  return `${d}Z`;
}

export const MARK = markPath(50, 50, 49, 0, 160);
