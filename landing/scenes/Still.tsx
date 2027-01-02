import { useEffect, useRef, useState } from "react";
import { ASSETS, LINES, PICTURES, openStudio } from "../content";
import { createFlower } from "../gl/flower";
import { createPollen } from "../gl/pollen";
import { ChangeCard, HouseCard, SeedCard } from "./Faces";
import { Footer } from "./Footer";
import { PickedLine, PickedPicture } from "./Picker";

/** The same page laid out flat, for people who ask for less motion: nothing is pinned, turned or flown. */
export function Still() {
  const [pick, setPick] = useState(0);
  const pollen = useRef<HTMLDivElement>(null);
  const flower = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const a = createPollen(pollen.current!);
    const b = createFlower(flower.current!);
    const draw = () => {
      a.draw(4, { burst: 1, bloom: 1, drift: 0, px: 9, py: 9 });
      b.draw(2, 0, 0, 0);
    };
    draw();
    window.addEventListener("resize", draw);
    return () => {
      window.removeEventListener("resize", draw);
      a.dispose();
      b.dispose();
    };
  }, []);
  return (
    <main className="overflow-x-clip">
      <section className="p-2.5 md:p-4">
        <div className="relative grid items-center gap-8 overflow-hidden rounded-[28px] bg-[radial-gradient(circle_at_60%_120%,#ffb52e_0%,#ff4a1c_26%,#7c0c1a_58%,#14040a_88%)] p-5 text-white md:min-h-[calc(100svh-2rem)] md:grid-cols-2 md:p-10">
          <div>
            <h1 className="type-display text-[15vw] md:text-[8.4vw]">Take a picture, hand it over.</h1>
            <div className="mt-8">
              <PickedLine pick={pick} ready onNext={() => setPick((n) => (n + 1) % LINES.length)} />
            </div>
            <button type="button" onClick={openStudio} className="mt-5 h-14 rounded-2xl bg-white px-6 text-lg font-semibold text-ink hover:bg-pollen">
              Start your first event
            </button>
            <button type="button" onClick={() => location.assign("/2026")} className="mt-3 h-14 rounded-2xl border border-white/40 px-6 text-lg font-semibold text-white hover:bg-white/10">
              Read my 2026 story
            </button>
            <p className="mt-4 max-w-md text-sm leading-relaxed text-white/75">
              Guest? Open the QR code or link from your photographer. No app or account needed.
            </p>
          </div>
          <div className="relative mx-auto aspect-3/4 w-full max-w-112 overflow-hidden rounded-3xl">
            <PickedPicture pick={pick} />
          </div>
        </div>
      </section>
      <section aria-label="How it works" className="grid gap-5 px-5 py-20 text-[17px] md:grid-cols-3 md:px-10 md:text-[1.35vw]">
        {[ChangeCard, HouseCard, SeedCard].map((Face, i) => (
          <div key={i} className="aspect-[0.74] overflow-hidden rounded-3xl">
            <Face />
          </div>
        ))}
      </section>
      <section className="relative min-h-svh overflow-hidden bg-night p-5 text-white md:p-10">
        <div ref={pollen} className="absolute inset-0" />
        <h2 className="type-display relative text-[19vw] md:text-[13.5vw]">One scan is enough</h2>
        <p className="relative mt-[36vh] max-w-88 text-lg leading-snug">Every guest gets a private code. Point a phone camera at it and their pictures open in the browser.</p>
      </section>
      <section id="pictures" aria-label="Pictures" className="grid gap-12 bg-night px-5 py-20 text-white md:grid-cols-3 md:px-10">
        {PICTURES.map((picture) => (
          <figure key={picture.img}>
            <img src={`${ASSETS}/${picture.img}.webp`} alt={picture.line} className="aspect-3/2 w-full rounded-3xl object-cover" />
            <figcaption className="pt-4">
              <span className="type-display block text-5xl">{picture.name}</span>
              <span className="mt-3 block max-w-80 text-white/75">{picture.line}</span>
            </figcaption>
          </figure>
        ))}
      </section>
      <section className="p-2.5 md:p-4">
        <div className="relative h-[calc(100svh-2rem)] overflow-hidden rounded-[28px] text-white">
          <div ref={flower} className="absolute inset-0" />
          <div className="absolute top-10 left-5 md:top-auto md:bottom-7 md:left-7">
            <h2 className="type-display text-[17.4vw] md:text-[9.6vw]">
              Your moment
              <br />
              goes here
            </h2>
            <button type="button" onClick={openStudio} className="mt-7 h-14 rounded-2xl bg-white px-6 text-lg font-semibold text-ink hover:bg-pollen">
              Start your first event
            </button>
          </div>
        </div>
      </section>
      <Footer still />
    </main>
  );
}
