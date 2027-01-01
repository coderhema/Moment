import Lenis from "lenis";
import { useEffect, useRef } from "react";

/* One loop for the whole page: Lenis moves the scroll first, then every scene draws from it. */
type Draw = (time: number, dt: number) => void;
const draws = new Set<Draw>();
export const pointer = { x: 0, y: 0, live: false }; // -1 to 1, y points down
let lenis: Lenis | null = null;

export const reduced = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

export function startPage(smoothScroll: boolean) {
  if (smoothScroll) lenis = new Lenis({ lerp: 0.1, wheelMultiplier: 0.9 });
  let id = 0;
  let last = performance.now();
  const tick = (now: number) => {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    lenis?.raf(now);
    for (const draw of draws) draw(now / 1000, dt);
    id = requestAnimationFrame(tick);
  };
  id = requestAnimationFrame(tick);
  const move = (e: PointerEvent) => {
    if (e.pointerType !== "mouse") return;
    pointer.live = true;
    pointer.x = (e.clientX / window.innerWidth) * 2 - 1;
    pointer.y = (e.clientY / window.innerHeight) * 2 - 1;
  };
  window.addEventListener("pointermove", move, { passive: true });
  return () => {
    cancelAnimationFrame(id);
    window.removeEventListener("pointermove", move);
    lenis?.destroy();
    lenis = null;
  };
}

export function holdScroll(hold: boolean) {
  if (hold) lenis?.stop();
  else lenis?.start();
}

export function goTo(y: number) {
  if (lenis) lenis.scrollTo(y, { duration: 1.8, force: true });
  else window.scrollTo(0, y);
}

export function useDraw(draw: Draw) {
  const latest = useRef(draw);
  useEffect(() => {
    latest.current = draw;
  });
  useEffect(() => {
    const run: Draw = (t, dt) => latest.current(t, dt);
    draws.add(run);
    return () => void draws.delete(run);
  }, []);
}
