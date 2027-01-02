import { useEffect, useMemo, useRef, useState } from 'react';
import { thumbUrl, type PublicMoment } from './api';
import { globeSeats } from './globe-layout';

const TAU = Math.PI * 2;

export function MomentGlobe({ moments, index, onIndex, onOpen }: {
  moments: PublicMoment[]; index: number; onIndex: (index: number) => void; onOpen?: () => void;
}) {
  const stage = useRef<HTMLDivElement>(null);
  const world = useRef<HTMLDivElement>(null);
  const seats = useMemo(() => globeSeats(moments.length), [moments.length]);
  const [size, setSize] = useState({ w: 1200, h: 800 });
  const current = useRef({ orbit: 0, elev: 0, zoom: 0.75 });
  const target = useRef({ orbit: 0, elev: 0, zoom: 1.4 });
  const radius = Math.min(size.w * 0.48, size.h * 0.42);

  useEffect(() => {
    const el = stage.current!;
    const observer = new ResizeObserver(([entry]) => {
      setSize({ w: entry.contentRect.width, h: entry.contentRect.height });
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const seat = seats[index];
    if (!seat) return;
    const desiredOrbit = -seat.lon;
    const base = target.current.orbit;
    const delta = ((desiredOrbit - base + Math.PI) % TAU + TAU) % TAU - Math.PI;
    target.current.orbit = base + delta;
    target.current.elev = -seat.lat;
    target.current.zoom = moments.length < 8 ? 1.3 : moments.length < 25 ? 1.5 : 1.75;
  }, [index, seats, moments.length]);

  useEffect(() => {
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    let frame = 0;
    const tick = () => {
      const now = current.current;
      const next = target.current;
      const ease = reduce ? 1 : 0.075;
      now.orbit += (next.orbit - now.orbit) * ease;
      now.elev += (next.elev - now.elev) * ease;
      now.zoom += (next.zoom - now.zoom) * ease;
      if (world.current) {
        world.current.style.transform =
          `scale(${now.zoom}) translateZ(${-radius}px) rotateX(${now.elev}rad) rotateY(${now.orbit}rad)`;
      }
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [radius]);

  return (
    <div ref={stage} className="moment-globe" style={{ perspective: radius * 3.6 }} aria-label="Moments globe">
      <div ref={world} className="moment-globe-world">
        {moments.map((moment, i) => {
          const seat = seats[i];
          if (!seat) return null;
          const active = i === index;
          return (
            <button
              key={moment.id}
              type="button"
              className={`moment-photo${active ? ' is-active' : ''}`}
              aria-label={`Show moment ${i + 1} of ${moments.length}`}
              aria-current={active ? 'true' : undefined}
              tabIndex={active ? 0 : -1}
              onClick={() => { if (active && onOpen) onOpen(); else onIndex(i); }}
              style={{
                width: seat.w * radius,
                height: seat.h * radius,
                opacity: active ? 1 : 0.34,
                transform: `translate(-50%, -50%) rotateY(${seat.lon}rad) rotateX(${seat.lat}rad) translateZ(${radius}px)`,
              }}
            >
              <img src={thumbUrl(moment.id)} alt="" draggable={false} decoding="async" />
            </button>
          );
        })}
      </div>
    </div>
  );
}