import { useRef } from "react";
import { goTo, reduced, useDraw } from "../lib/frame";
import { seg } from "../lib/math";
import { toBeat, toPictures } from "./Dock";
import { Mark } from "./Mark";
import { BEAT } from "./Opening";

export function Footer({ still = false }: { still?: boolean }) {
  const foot = useRef<HTMLElement>(null);
  const word = useRef<HTMLParagraphElement>(null);
  useDraw((time) => {
    if (still || reduced()) return;
    const box = foot.current!.getBoundingClientRect();
    if (box.top > window.innerHeight) return;
    const t = seg(window.innerHeight - box.top, 0, box.height) * 1.25;
    word.current!.querySelectorAll<HTMLElement>("[data-rise]").forEach((el, i) => {
      const v = seg(t, 0.12 + i * 0.09, 0.62 + i * 0.09);
      el.style.transform = `translateY(${Math.pow(1 - v, 3) * 105}%)${el.dataset.rise === "mark" ? ` rotate(${time * 0.3}rad)` : ""}`;
    });
  });
  const link = "w-fit underline-offset-4 hover:underline";
  return (
    <footer ref={foot} id="foot" className="overflow-hidden bg-paper px-5 pt-16 text-ink md:px-10 md:pt-24">
      <div className="flex flex-col justify-between gap-10 text-lg md:flex-row">
        <p className="max-w-96 leading-snug">Moment hands event photos to the people in them, with one QR code each.</p>
        {!still && (
          <div className="grid grid-cols-2 gap-x-16 gap-y-2 font-medium">
            <button type="button" className={link} onClick={() => goTo(0)}>Back to top</button>
            <button type="button" className={link} onClick={() => toBeat(BEAT.ring)}>How</button>
            <button type="button" className={link} onClick={() => toBeat(BEAT.burst + 0.8)}>Scan</button>
            <button type="button" className={link} onClick={toPictures}>Pictures</button>
          </div>
        )}
      </div>
      <p ref={word} aria-label="Moment" className="type-display mt-14 flex items-end overflow-hidden pb-[0.05em] text-[20vw] leading-[0.95] md:mt-20">
        {[..."Moment"].map((letter, i) => (
          <span key={i} aria-hidden="true" data-rise="" className="inline-block">{letter}</span>
        ))}
        <span data-rise="mark" className="mb-[0.13em] ml-auto inline-block">
          <Mark className="size-[0.62em] text-ember" />
        </span>
      </p>
    </footer>
  );
}
