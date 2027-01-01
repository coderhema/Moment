import { useEffect, useRef } from "react";
import { ASSETS } from "../content";
import { createLight } from "../gl/light";
import { createPollen } from "../gl/pollen";
import { pointer, useDraw } from "../lib/frame";
import { markPath, VALLEY } from "../lib/mark";
import { clamp, damp, inOut, lerp, out, seg, smooth } from "../lib/math";
import { ChangeCard, HouseCard, MarkCard, SeedCard } from "./Faces";
import { Letters } from "./Letters";
import { Mark } from "./Mark";
import { PickedLine, PickedPicture } from "./Picker";

/* Beats of the pinned scene, in screens of scroll. */
export const BEAT = { turned: 1.4, ring: 1.55, step: 0.72, portal: 4.6, dark: 5.6, burst: 6.1, bloom: 7.5, end: 8.6 };
const FACES = [ChangeCard, HouseCard, SeedCard, MarkCard];
const ANGLE = 360 / (FACES.length + 1);
const WORDS = ["Add a guest", "Drop in photos", "Show the code", "They scan it"];

type Size = { w: number; h: number; gap: number; cardW: number; cardH: number; picW: number; picH: number; picY: number; wide: boolean };
function measure(box: HTMLElement): Size {
  const w = box.clientWidth;
  const h = box.clientHeight;
  const wide = w > h;
  const gap = w < 768 ? 10 : 16;
  const cardH = Math.min(h * 0.68, wide ? 760 : (w * 0.7) / 0.74);
  const picH = wide ? h * 0.62 : Math.min(h * 0.46, (w * 0.74) / 0.75);
  return { w, h, gap, cardH, cardW: cardH * 0.74, picH, picW: picH * 0.75, picY: wide ? -h * 0.035 : -h * 0.055, wide };
}

export function Opening({ ready, pick, onNext }: { ready: boolean; pick: number; onNext: () => void }) {
  const root = useRef<HTMLElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const shell = useRef<HTMLDivElement>(null);
  const lightHost = useRef<HTMLDivElement>(null);
  const pic = useRef<HTMLDivElement>(null);
  const next = useRef<HTMLDivElement>(null);
  const nextWords = useRef<HTMLParagraphElement>(null);
  const front = useRef<HTMLDivElement>(null);
  const ring = useRef<HTMLDivElement>(null);
  const faces = useRef<(HTMLDivElement | null)[]>([]);
  const words = useRef<HTMLDivElement>(null);
  const portal = useRef<HTMLDivElement>(null);
  const pollenHost = useRef<HTMLDivElement>(null);
  const heart = useRef<HTMLDivElement>(null);
  const line1 = useRef<HTMLParagraphElement>(null);
  const line2 = useRef<HTMLParagraphElement>(null);
  const note = useRef<HTMLParagraphElement>(null);
  const light = useRef<ReturnType<typeof createLight> | null>(null);
  const pollen = useRef<ReturnType<typeof createPollen> | null>(null);
  const size = useRef<Size | null>(null);
  const soft = useRef({ x: 0, y: 0 });

  useEffect(() => {
    light.current = createLight(lightHost.current!);
    pollen.current = createPollen(pollenHost.current!);
    const fit = () => {
      const s = (size.current = measure(stage.current!));
      stage.current!.style.setProperty("--w", `${s.w - s.gap * 2}px`);
      stage.current!.style.setProperty("--h", `${s.h - s.gap * 2}px`);
      stage.current!.style.setProperty("--card-w", `${s.cardW}px`);
      stage.current!.style.setProperty("--card-h", `${s.cardH}px`);
      stage.current!.style.setProperty("--card-em", `${s.cardW / 21}px`);
    };
    fit();
    const watch = new ResizeObserver(fit);
    watch.observe(stage.current!);
    return () => {
      watch.disconnect();
      light.current?.dispose();
      pollen.current?.dispose();
    };
  }, []);

  useDraw((time, dt) => {
    const s = size.current;
    if (!s) return;
    const top = root.current!.getBoundingClientRect().top;
    const p = -top / s.h;
    if (p > BEAT.end + 1.1) return;
    soft.current.x = damp(soft.current.x, pointer.x, 5, dt);
    soft.current.y = damp(soft.current.y, pointer.y, 5, dt);
    const { x: mx, y: my } = soft.current;

    // 1. The panel turns a quarter (a half on tall screens) while it shrinks into a card.
    const k = smooth(seg(p, 0.04, BEAT.turned));
    const quarter = s.wide ? 90 : 180;
    const endW = s.wide ? s.cardH : s.cardW;
    const endH = s.wide ? s.cardW : s.cardH;
    const W = lerp(s.w - s.gap * 2, endW, k);
    const H = lerp(s.h - s.gap * 2, endH, k);
    const shellEl = shell.current!;
    shellEl.style.width = `${W}px`;
    shellEl.style.height = `${H}px`;
    shellEl.style.transform = `translate(-50%, -50%) rotate(${quarter * k}deg)`;
    shellEl.style.borderRadius = `${lerp(28, 24, k)}px`;

    const grow = smooth(seg(k, 0.45, 1));
    const picEl = pic.current!;
    const pw = Math.min(lerp(s.picW, endW, grow), W);
    const ph = Math.min(lerp(s.picH, endH, grow), H);
    picEl.style.width = `${pw}px`;
    picEl.style.height = `${ph}px`;
    const calm = 1 - k;
    picEl.style.transform = `translate(-50%, -50%) translate(${mx * -10 * calm}px, ${lerp(s.picY, 0, smooth(k)) + my * -8 * calm}px)`;
    const slide = (1 - inOut(seg(k, 0.12, 0.86))) * 102;
    next.current!.style.transform = s.wide ? `translateX(${slide}%)` : `translateY(${-slide}%)`;
    (next.current!.firstElementChild as HTMLElement).style.transform = `translate(-50%, -50%) rotate(${-quarter}deg)`;
    const said = seg(k, 0.8, 1);
    nextWords.current!.style.opacity = `${said}`;
    nextWords.current!.style.filter = said < 1 ? `blur(${(1 - said) * 14}px)` : "none";
    const gone = seg(k, 0.05, 0.42);
    front.current!.style.opacity = `${1 - gone}`;
    front.current!.style.visibility = gone === 1 ? "hidden" : "visible";
    if (k < 1) light.current?.draw(time, mx * 0.5 + 0.5, 0.5 - my * 0.5);

    // 2. The card is the front of a ring of five; each step brings the next one round.
    const steps = FACES.length;
    let turned = 0;
    for (let i = 0; i < steps; i++) turned += inOut(seg(p, BEAT.ring + i * BEAT.step, BEAT.ring + (i + 0.86) * BEAT.step));
    const radius = (s.cardW / 2 / Math.tan(Math.PI / (steps + 1))) * 1.16;
    const show = seg(k, 0.9, 1);
    const still = 1 - seg(p, BEAT.portal - 0.35, BEAT.portal);
    ring.current!.style.transform = `rotateX(${my * -4 * show * still}deg) translateZ(${-radius}px) rotateY(${-turned * ANGLE + mx * 5 * show * still}deg)`;
    ring.current!.style.visibility = p > BEAT.dark ? "hidden" : "visible";
    faces.current.forEach((el, i) => {
      if (!el) return;
      el.style.transform = `translate(-50%, -50%) rotateY(${(i + 1) * ANGLE}deg) translateZ(${lerp(radius * 0.55, radius, out(show))}px)`;
      el.style.opacity = `${show}`;
      el.style.visibility = show > 0 ? "inherit" : "hidden";
    });
    (shellEl.parentElement as HTMLElement).style.transform = `translate(-50%, -50%) translateZ(${radius}px)`;

    const clear = smooth(seg(k, 0.4, 0.95));
    const w = words.current!;
    w.style.opacity = `${clear}`;
    w.style.filter = clear < 1 ? `blur(${(1 - clear) * 22}px)` : "none";
    w.style.visibility = clear > 0 && p < BEAT.dark ? "visible" : "hidden";
    const run = seg(p, 0.4, BEAT.dark);
    w.style.transform = `translate3d(${lerp(s.w * 0.12, s.w - w.scrollWidth, run)}px, -50%, 0)`;
    // On tall screens the words run in the clear space above the ring.
    w.style.top = `${s.wide ? s.h / 2 : (s.h - s.cardH) / 4}px`;

    // 3. The mark opens until its shallowest valley clears the corners.
    const open = seg(p, BEAT.portal, BEAT.dark);
    const from = s.cardW * 0.17;
    const cover = (Math.hypot(s.w, s.h) / 2 / VALLEY) * 1.04;
    const r = from * Math.pow(cover / from, smooth(open));
    const portalEl = portal.current!;
    portalEl.style.visibility = open > 0 ? "visible" : "hidden";
    portalEl.style.clipPath = open < 1 ? `path("${markPath(s.w / 2, s.h / 2, open > 0 ? r : 0, open * 1.5)}")` : "none";

    // 4. A grain of pollen bursts, the dust gathers into the flower, then blows off.
    const burst = smooth(seg(p, BEAT.dark - 0.05, BEAT.burst + 0.25));
    const bloom = smooth(seg(p, BEAT.burst + 0.2, BEAT.bloom));
    const drift = seg(p, BEAT.bloom + 0.35, BEAT.end + 0.6);
    if (open > 0) pollen.current?.draw(time, { burst, bloom, drift, px: pointer.live ? mx : 9, py: pointer.live ? -my : 9 });
    const heartEl = heart.current!;
    const beat = 1 - smooth(seg(p, BEAT.dark, BEAT.burst + 0.3));
    heartEl.style.visibility = open > 0 && beat > 0 ? "visible" : "hidden";
    heartEl.style.transform = `translate(-50%, -50%) rotate(${open * 1.5}rad) scale(${beat * lerp(1, 0.6, open)})`;

    const write = (el: HTMLElement, a: number, b: number) => {
      const letters = el.querySelectorAll<HTMLElement>("[data-letter]");
      const t = seg(p, a, b) * (letters.length + 5);
      letters.forEach((letter, i) => {
        const v = clamp((t - i) / 5);
        letter.style.opacity = `${v}`;
        letter.style.filter = v < 1 ? `blur(${(1 - v) * 20}px)` : "none";
        letter.style.transform = `translateY(${(1 - v) * 0.22}em)`;
      });
    };
    if (open > 0) {
      write(line1.current!, BEAT.dark - 0.15, BEAT.burst);
      write(line2.current!, BEAT.burst - 0.15, BEAT.burst + 0.5);
      note.current!.style.opacity = `${seg(p, BEAT.burst + 0.35, BEAT.burst + 0.75)}`;
    }
  });

  return (
    <section ref={root} id="top" aria-label="Moment" className="relative" style={{ height: `${(BEAT.end + 1) * 100}svh` }}>
      <div ref={stage} className="sticky top-0 h-svh overflow-hidden bg-paper">
        <div ref={words} aria-hidden="true" className="type-display invisible absolute top-1/2 left-0 flex items-center text-[24vw] whitespace-nowrap will-change-transform md:text-[11.5vw]">
          {WORDS.map((word) => (
            <span key={word} className="flex items-center pb-[0.08em]">
              {word}
              <Mark className="mx-[0.28em] mt-[0.14em] size-[0.5em] text-ember" />
            </span>
          ))}
        </div>

        <div className="absolute inset-0 perspective-[1500px]">
          <div ref={ring} className="absolute inset-0 transform-3d">
            <div className="absolute top-1/2 left-1/2 transform-3d">
              <div ref={shell} className="absolute top-1/2 left-1/2 overflow-hidden bg-night text-white">
                {/* 4px larger than the panel, so no dark line shows at its edge on fractional screens. */}
                <div ref={lightHost} className="absolute top-1/2 left-1/2 h-[calc(var(--h)+4px)] w-[calc(var(--w)+4px)] -translate-1/2" />

                <div ref={pic} className="absolute top-1/2 left-1/2 overflow-hidden rounded-3xl bg-night">
                  <PickedPicture pick={pick} />
                  <div ref={next} className="absolute inset-0 overflow-hidden bg-cobalt">
                    <div className="absolute top-1/2 left-1/2 h-(--card-h) w-(--card-w) text-(length:--card-em)">
                      <img src={`${ASSETS}/cobalt.webp`} alt="A woman in profile against cobalt blue, her face dusted in yellow pollen" className="size-full object-cover" />
                      <p ref={nextWords} className="type-display absolute top-[6%] right-[7%] text-right text-[2.3em] leading-[0.98] text-white opacity-0">
                        Smile,
                        <br />
                        then scan
                      </p>
                    </div>
                  </div>
                </div>

                <div ref={front} className="absolute top-1/2 left-1/2 h-(--h) w-(--w) -translate-1/2">
                  <h1 className="sr-only">Take a picture, hand it over.</h1>
                  <p aria-hidden="true" className="type-display absolute top-[3.4vh] left-5 text-[17.4vw] md:left-7 landscape:md:text-[min(12.1vw,21vh)]">
                    <Letters text="Take a" enter={0.25} />
                    <br />
                    <Letters text="picture," enter={0.42} />
                  </p>
                  <p aria-hidden="true" className="type-display absolute right-5 bottom-[25vh] text-right text-[17.4vw] md:right-7 landscape:md:bottom-[12.5vh] landscape:md:text-[min(12.1vw,21vh)]">
                    <Letters text="hand it" enter={0.75} />
                    <br />
                    <Letters text="over." enter={0.9} />
                  </p>
                  <div className="enter absolute right-3 bottom-21 left-3 md:right-auto md:bottom-24 md:left-7 landscape:md:bottom-7" style={{ "--wait": "1.15s" } as React.CSSProperties}>
                    <PickedLine pick={pick} ready={ready} onNext={onNext} />
                  </div>
                </div>
              </div>
            </div>
            {FACES.map((Face, i) => (
              <div
                key={i}
                ref={(el) => {
                  faces.current[i] = el;
                }}
                className="invisible absolute top-1/2 left-1/2 h-(--card-h) w-(--card-w) overflow-hidden rounded-3xl text-(length:--card-em)"
              >
                <Face />
              </div>
            ))}
          </div>
        </div>

        <div ref={portal} className="invisible absolute inset-0 bg-night text-white">
          <div ref={pollenHost} className="absolute inset-0" />
          <h2 className="sr-only">One scan is enough.</h2>
          <p ref={line1} aria-hidden="true" className="type-display absolute top-[5vh] left-5 text-[19vw] md:left-10 md:text-[13.5vw]">
            <Letters text="One scan" />
          </p>
          <p ref={line2} aria-hidden="true" className="type-display absolute right-5 bottom-[32vh] text-right text-[19vw] md:right-10 md:bottom-[11vh] md:text-[13.5vw]">
            <Letters text="is" />
            <br />
            <Letters text="enough" />
          </p>
          <p ref={note} className="absolute right-5 bottom-24 left-5 text-[17px] leading-[1.45] opacity-0 md:right-auto md:bottom-[8vh] md:left-10 md:w-80 md:text-lg">
            Every guest gets a private code. Point a phone camera at it and their pictures open in the browser, with nothing to install.
          </p>
        </div>
        <div ref={heart} className="invisible absolute top-1/2 left-1/2 w-[calc(var(--card-w)*0.34)] text-white">
          <Mark className="w-full" />
        </div>
      </div>
    </section>
  );
}
