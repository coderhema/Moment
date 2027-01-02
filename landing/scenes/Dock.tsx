import { useRef } from "react";
import { PetalsAvatar } from "@winkfold/avatars/petals";
import { goTo, useDraw } from "../lib/frame";
import { BEAT } from "./Opening";

export function toBeat(beat: number) {
  goTo(beat * window.innerHeight);
}
export function toPictures() {
  const el = document.getElementById("pictures");
  if (el) goTo(el.getBoundingClientRect().top + window.scrollY);
}

export function Dock({ onStart }: { onStart: () => void }) {
  const nav = useRef<HTMLElement>(null);
  useDraw(() => {
    const foot = document.getElementById("foot");
    nav.current!.classList.toggle("is-away", !!foot && foot.getBoundingClientRect().top < window.innerHeight * 0.75);
  });
  const link = "dock-link h-11 rounded-xl px-3 transition-colors hover:bg-white/15 md:px-4";
  return (
    <nav ref={nav} aria-label="Main" className="dock fixed bottom-7 left-1/2 z-40 flex items-center rounded-2xl bg-ink p-1 text-[15px] font-medium text-white ring-1 ring-white/20 max-md:bottom-5">
      <button type="button" onClick={() => goTo(0)} aria-label="Moment, back to the start" className="grid size-11 place-items-center rounded-xl">
        <PetalsAvatar name="Moment" size={32} interactive />
      </button>
      <button type="button" onClick={() => toBeat(BEAT.ring)} className={link}>How</button>
      <button type="button" onClick={() => toBeat(BEAT.burst + 0.8)} className={`${link} max-md:hidden`}>Scan</button>
      <button type="button" onClick={toPictures} className={link}>Pictures</button>
      <button type="button" onClick={() => location.assign("/2026")} className={link}>2026</button>
      <button type="button" onClick={onStart} className="ml-1 h-11 rounded-xl bg-ember px-4 font-semibold text-ink transition-colors hover:bg-pollen">
        Create event
      </button>
    </nav>
  );
}
