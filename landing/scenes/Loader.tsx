import { useEffect, useRef, useState } from "react";
import { ASSETS } from "../content";
import { Mark } from "./Mark";

const FIRST = ["bloom", "cobalt", "beetle", "glasshouse", "hand"];

/** Five first pictures, five petals: each one that arrives lights a petal. */
export function Loader({ onOpen }: { onOpen: () => void }) {
  const [petals, setPetals] = useState(0);
  const [open, setOpen] = useState(false);
  const done = useRef(onOpen);

  useEffect(() => {
    let live = true;
    let shown = 0;
    let arrived = 0;
    for (const name of FIRST) {
      const image = new Image();
      image.onload = image.onerror = () => void arrived++;
      image.src = `${ASSETS}/${name}.webp`;
    }
    const start = performance.now();
    const beat = setInterval(() => {
      const late = performance.now() - start > 7000;
      if (!live) return;
      if (shown < FIRST.length) {
        if (late) shown = FIRST.length;
        else if (shown < arrived) shown++;
        setPetals(shown);
      } else {
        clearInterval(beat);
        setOpen(true);
        done.current();
      }
    }, 260);
    return () => {
      live = false;
      clearInterval(beat);
    };
  }, []);

  return (
    <div className={`loader fixed inset-0 z-50 grid place-items-center overflow-hidden bg-night ${open ? "is-open" : ""}`} role="status" aria-label="Loading">
      <div className="loader-orb absolute size-[78vmin] rounded-full bg-[radial-gradient(circle_at_50%_38%,#ffb52e_0%,#ff4a1c_34%,#7c0c1a_62%,transparent_72%)] blur-[5vmin]" />
      <div className="loader-mark relative size-20 text-night md:size-24">
        <Mark className="absolute inset-0 opacity-20" />
        <div className="absolute inset-0" style={{ mask: `conic-gradient(from 18deg, #000 ${petals * 72}deg, transparent 0)` }}>
          <Mark className="size-full" />
        </div>
      </div>
    </div>
  );
}
