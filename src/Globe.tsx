import { useEffect, useMemo, useRef, useState } from 'react';
import { HStack } from '@astryxdesign/core/HStack';
import { VStack } from '@astryxdesign/core/VStack';
import { Button } from '@astryxdesign/core/Button';
import { Text } from '@astryxdesign/core/Text';
import { thumbUrl, type Photo } from './api';
import { globeSeats } from './globe-layout';

const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));

/** Photos wrapped round a sphere: drag to rotate, pinch or scroll to zoom, tap to open. */
export function Globe({ photos, onOpen }: { photos: Photo[]; onOpen: (index: number) => void }) {
  const stage = useRef<HTMLDivElement>(null);
  const world = useRef<HTMLDivElement>(null);
  const view = useRef({ orbit: 0, elev: 0, zoom: 1, vx: 0, vy: 0, touched: 0 });
  const [size, setSize] = useState({ w: 360, h: 420 });
  const seats = useMemo(() => globeSeats(photos.length), [photos.length]);
  const radius = Math.min(size.w * 0.5, size.h * 0.46);

  const zoomBy = (factor: number) => { view.current.zoom = clamp(view.current.zoom * factor, 0.7, 2.6); };
  const reset = () => Object.assign(view.current, { orbit: 0, elev: 0, zoom: 1, vx: 0, vy: 0 });

  useEffect(() => {
    const el = stage.current!;
    const observer = new ResizeObserver(([entry]) => setSize({ w: entry.contentRect.width, h: entry.contentRect.height }));
    observer.observe(el);

    const pointers = new Map<number, { x: number; y: number }>();
    let travelled = 0;
    const spread = () => {
      const [a, b] = [...pointers.values()];
      return b ? Math.hypot(a.x - b.x, a.y - b.y) : 0;
    };
    const down = (e: PointerEvent) => {
      el.setPointerCapture(e.pointerId);
      pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (pointers.size === 1) travelled = 0;
      view.current.vx = view.current.vy = 0;
    };
    const move = (e: PointerEvent) => {
      const prev = pointers.get(e.pointerId);
      if (!prev) return;
      const before = spread();
      pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      const v = view.current;
      v.touched = performance.now();
      if (pointers.size > 1) {
        travelled = 99;
        if (before) zoomBy(spread() / before);
        return;
      }
      const dx = e.clientX - prev.x, dy = e.clientY - prev.y;
      travelled += Math.abs(dx) + Math.abs(dy);
      v.vx = dx / (radius * v.zoom);
      v.vy = -dy / (radius * v.zoom);
      v.orbit += v.vx;
      v.elev = clamp(v.elev + v.vy, -1.2, 1.2);
    };
    const up = (e: PointerEvent) => {
      if (!pointers.delete(e.pointerId)) return;
      view.current.touched = performance.now();
      if (e.type === 'pointerup' && pointers.size === 0 && travelled < 8) {
        view.current.vx = view.current.vy = 0;
        // The sphere sits behind the stage's own plane, so look through every layer under the finger.
        const tile = document.elementsFromPoint(e.clientX, e.clientY)
          .find((n): n is HTMLElement => n instanceof HTMLElement && n.matches('[data-index]'));
        if (tile) onOpen(Number(tile.dataset.index));
      }
    };
    const wheel = (e: WheelEvent) => { e.preventDefault(); zoomBy(Math.exp(-e.deltaY * 0.0015)); };

    el.addEventListener('pointerdown', down);
    el.addEventListener('pointermove', move);
    el.addEventListener('pointerup', up);
    el.addEventListener('pointercancel', up);
    el.addEventListener('wheel', wheel, { passive: false });

    const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    let frame = 0;
    const tick = (time: number) => {
      const v = view.current;
      if (!pointers.size && !still) {
        v.orbit += v.vx;
        v.elev = clamp(v.elev + v.vy, -1.2, 1.2);
        v.vx *= 0.93;
        v.vy *= 0.93;
        if (time - v.touched > 2500 && !el.contains(document.activeElement)) v.orbit += 0.0015 / v.zoom;
      }
      if (world.current) {
        world.current.style.transform =
          `scale(${v.zoom}) translateZ(${-radius}px) rotateX(${v.elev}rad) rotateY(${v.orbit}rad)`;
      }
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      el.removeEventListener('pointerdown', down);
      el.removeEventListener('pointermove', move);
      el.removeEventListener('pointerup', up);
      el.removeEventListener('pointercancel', up);
      el.removeEventListener('wheel', wheel);
    };
  }, [radius, onOpen]);

  return (
    <VStack gap={3} hAlign="center">
      <div ref={stage} className="globe" style={{ perspective: radius * 3.6 }}>
        <div ref={world} className="globe-world">
          {photos.map((photo, i) => {
            const s = seats[i];
            return (
              <button
                key={photo.id}
                type="button"
                className="globe-tile"
                data-index={i}
                aria-label={`Open photo ${i + 1} of ${photos.length}`}
                onClick={e => { if (e.detail === 0) onOpen(i); }}
                onFocus={e => {
                  if (e.target.matches(':focus-visible')) Object.assign(view.current, { orbit: -s.lon, elev: -s.lat, vx: 0, vy: 0 });
                }}
                style={{
                  width: s.w * radius,
                  height: s.h * radius,
                  transform: `translate(-50%, -50%) rotateY(${s.lon}rad) rotateX(${s.lat}rad) translateZ(${radius}px)`,
                }}>
                <img src={thumbUrl(photo.id)} alt="" draggable={false} />
              </button>
            );
          })}
        </div>
      </div>
      <Text type="supporting" color="secondary">Drag to rotate. Pinch or scroll to zoom.</Text>
      <HStack gap={2}>
        <Button label="Zoom out" size="sm" onClick={() => zoomBy(1 / 1.25)}>−</Button>
        <Button label="Reset view" size="sm" onClick={reset}>Fit</Button>
        <Button label="Zoom in" size="sm" onClick={() => zoomBy(1.25)}>+</Button>
      </HStack>
    </VStack>
  );
}
