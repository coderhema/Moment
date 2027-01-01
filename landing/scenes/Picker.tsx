import { useEffect, useRef, useState } from "react";
import { ASSETS, LINES } from "../content";
import { markPath } from "../lib/mark";
import { reduced } from "../lib/frame";

/** Pictures stacked in the window: a new one opens through the mark, over the last. */
export function PickedPicture({ pick }: { pick: number }) {
  const [stack, setStack] = useState([pick]);
  const top = useRef<HTMLImageElement>(null);
  if (stack[stack.length - 1] !== pick) setStack([...stack.slice(-1), pick]);

  useEffect(() => {
    const el = top.current;
    if (!el || stack.length < 2 || reduced()) return;
    const w = el.clientWidth;
    const h = el.clientHeight;
    const full = Math.hypot(w, h) * 1.35;
    const frames = Array.from({ length: 16 }, (_, i) => {
      const t = i / 15;
      return { clipPath: `path("${markPath(w / 2, h / 2, 6 + full * t * t, t * 1.4, 360)}")` };
    });
    const run = el.animate(frames, { duration: 950, easing: "cubic-bezier(0.3, 0, 0.3, 1)" });
    return () => run.cancel();
  }, [stack]);

  return stack.map((n, i) => (
    <img
      key={n}
      ref={i === stack.length - 1 ? top : undefined}
      src={`${ASSETS}/${LINES[n].img}.webp`}
      alt={i === stack.length - 1 ? LINES[n].text : ""}
      className="absolute inset-0 size-full object-cover"
    />
  ));
}

/** The sentence behind the picture, typed out. */
export function PickedLine({ pick, onNext, ready }: { pick: number; onNext: () => void; ready: boolean }) {
  const text = LINES[pick].text;
  const [typed, setTyped] = useState({ pick, n: 0 });
  const n = typed.pick === pick ? typed.n : 0;
  useEffect(() => {
    if (!ready) return;
    const still = reduced();
    let count = still ? text.length : 0;
    const id = setInterval(() => {
      count = Math.min(text.length, count + 1);
      setTyped({ pick, n: count });
      if (count === text.length) clearInterval(id);
    }, 26);
    return () => clearInterval(id);
  }, [pick, ready, text]);

  return (
    <div className="flex items-end gap-4 rounded-2xl bg-night/55 p-2 pl-4 text-white backdrop-blur-md md:w-88">
      <p className="relative min-h-[2.7em] flex-1 self-center text-[15px] leading-[1.35]" aria-live="polite">
        <span className="sr-only">{text}</span>
        <span aria-hidden="true">
          {text.slice(0, n)}
          <span className="ml-0.5 inline-block h-[1em] w-0.5 translate-y-[0.15em] bg-pollen" />
        </span>
      </p>
      <button type="button" onClick={onNext} className="h-11 shrink-0 rounded-xl bg-white px-4 text-[15px] font-semibold text-ink transition-colors hover:bg-pollen">
        Next line
      </button>
    </div>
  );
}
