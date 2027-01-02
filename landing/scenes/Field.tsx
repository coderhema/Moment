import { useEffect, useRef } from "react";
import { ASSETS, PICTURES } from "../content";
import { createFlower } from "../gl/flower";
import { pointer, useDraw } from "../lib/frame";
import { damp, lerp, seg, smooth } from "../lib/math";

/* Three wide pictures pass sideways, then the camera flies through the loose ones and lands on the last panel. */
const FLIGHT = 3.2; // screens of scroll
const REST = 0.7;
const FAR = 4.2;

type Loose = { img: string; alt: string; at: number; x: number; y: number; w: number; wide?: number; shape: number };
// `at`: when the camera is one step in front of it. x, y: where it then sits, from the centre, in screens. w: width in screens.
const LOOSE: Loose[] = [
  { img: "xray", alt: "X-ray of an anemone", at: 0.04, x: 0.3, y: -0.18, w: 0.2, wide: 0.4, shape: 0.75 },
  { img: "chair", alt: "An armchair covered in lilac hydrangeas", at: 0.15, x: 0.02, y: 0.24, w: 0.32, wide: 0.66, shape: 1.5 },
  { img: "beetle", alt: "A jewel beetle on a pink petal", at: 0.25, x: 0.02, y: -0.34, w: 0.2, wide: 0.42, shape: 1 },
  { img: "rain", alt: "A man in a green raincoat in the rain", at: 0.36, x: 0.3, y: 0.08, w: 0.25, wide: 0.4, shape: 0.75 },
  { img: "cobalt", alt: "A woman in profile against cobalt blue", at: 0.46, x: -0.3, y: -0.24, w: 0.21, wide: 0.44, shape: 0.75 },
  { img: "boat", alt: "A rowing boat on a lake of scarlet petals", at: 0.57, x: -0.22, y: 0.3, w: 0.24, wide: 0.5, shape: 0.75 },
  { img: "hand", alt: "A hand holding a glowing seed", at: 0.67, x: 0.2, y: -0.4, w: 0.18, wide: 0.36, shape: 1 },
  { img: "bloom", alt: "A silk flower lit from inside", at: 0.78, x: -0.42, y: 0.04, w: 0.18, wide: 0.38, shape: 0.75 },
];
const camera = (f: number) => {
  const e = f < 0 ? f * 0.6 : lerp(f * 0.6, 1, smooth(f)) * (0.35 + 0.65 * f) + (1 - f) * f * 0.6;
  return { x: 2.35 * e, y: 0.95 * smooth(Math.max(0, f)), z: 5.2 * Math.max(-0.2, f) };
};

export function Field({ onStart }: { onStart: () => void }) {
  const root = useRef<HTMLElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const track = useRef<HTMLDivElement>(null);
  const cards = useRef<(HTMLImageElement | null)[]>([]);
  const loose = useRef<(HTMLImageElement | null)[]>([]);
  const day = useRef<HTMLDivElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const host = useRef<HTMLDivElement>(null);
  const words = useRef<HTMLDivElement>(null);
  const shade = useRef<HTMLDivElement>(null);
  const flower = useRef<ReturnType<typeof createFlower> | null>(null);
  const size = useRef({ w: 1, h: 1, run: 1 });
  const soft = useRef({ x: 0, y: 0 });

  useEffect(() => {
    flower.current = createFlower(host.current!);
    const fit = () => {
      const w = stage.current!.clientWidth;
      const h = stage.current!.clientHeight;
      const gap = w < 768 ? 10 : 16;
      size.current = { w, h, run: track.current!.scrollWidth - w * 0.72 };
      root.current!.style.height = `${size.current.run + (FLIGHT + REST + 1) * h}px`;
      panel.current!.style.width = `${w - gap * 2}px`;
      panel.current!.style.height = `${h - gap * 2}px`;
      LOOSE.forEach((item, i) => {
        const el = loose.current[i]!;
        const width = (w > h ? item.w : item.wide!) * w;
        el.style.width = `${width}px`;
        el.style.height = `${width / item.shape}px`;
      });
    };
    fit();
    const watch = new ResizeObserver(fit);
    watch.observe(stage.current!);
    watch.observe(track.current!);
    return () => {
      watch.disconnect();
      flower.current?.dispose();
    };
  }, []);

  useDraw((time, dt) => {
    const { w, h, run } = size.current;
    const top = root.current!.getBoundingClientRect().top;
    if (top > h * 1.05 || top < -(root.current!.offsetHeight + 20)) return;
    soft.current.x = damp(soft.current.x, pointer.x, 4, dt);
    soft.current.y = damp(soft.current.y, pointer.y, 4, dt);
    const { x: mx, y: my } = soft.current;
    const gone = -top;

    const f = (gone - run) / (FLIGHT * h);
    // The row keeps rolling out of the way while the flight begins.
    const rolled = Math.max(0, gone);
    const trackEl = track.current!;
    trackEl.style.visibility = f > 0.42 ? "hidden" : "visible";
    trackEl.style.transform = `translate3d(${-rolled}px, 0, 0)`;
    trackEl.style.opacity = `${1 - seg(f, 0.06, 0.24)}`;
    cards.current.forEach((img) => {
      if (!img) return;
      const box = img.parentElement!;
      const middle = (box.offsetLeft + (box.offsetParent as HTMLElement).offsetLeft + box.offsetWidth / 2 - rolled - w / 2) / w;
      img.style.transform = `translate3d(${middle * -9}%, 0, 0) scale(1.2)`;
    });

    const cam = camera(Math.min(1, f));
    const end = camera(1);
    const place = (el: HTMLElement, x: number, y: number, z: number, landing: boolean) => {
      const d = z - cam.z;
      const seen = d > 0.16 && d < FAR + 1.4 && f > -0.3;
      el.style.visibility = seen ? "visible" : "hidden";
      if (!seen) return;
      const scale = 1 / d;
      const px = (x - cam.x) * scale * w + mx * -16 * scale * (landing ? 1 - seg(f, 0.8, 1) : 1);
      const py = (y - cam.y) * scale * h + my * -12 * scale * (landing ? 1 - seg(f, 0.8, 1) : 1);
      el.style.transform = `translate(-50%, -50%) translate3d(${px}px, ${py}px, 0) scale(${scale})`;
      el.style.zIndex = `${Math.round(100 - d * 10)}`;
      const fog = 1 - smooth(seg(d, 1.5, FAR));
      // Far pictures are darkened, not see-through, so overlaps stay clean.
      if (landing) shade.current!.style.opacity = `${(1 - fog) * 0.8}`;
      else {
        el.style.filter = fog < 1 ? `brightness(${lerp(0.16, 1, fog)})` : "none";
        el.style.opacity = `${seg(d, 0.16, 0.22) * seg(f, -0.3, -0.1)}`;
      }
    };
    LOOSE.forEach((item, i) => {
      const c = camera(item.at);
      place(loose.current[i]!, c.x + item.x * (w > h ? 1 : 1.5), c.y + item.y, c.z + 1, false);
    });
    place(panel.current!, end.x, end.y, end.z + 1, true);
    const landed = seg(f, 0.8, 1);
    panel.current!.style.borderRadius = `${lerp(60, w < 768 ? 22 : 28, landed)}px`;
    day.current!.style.opacity = `${smooth(seg(f, 0.88, 1))}`;
    const said = seg(f, 0.9, 1.04);
    words.current!.style.opacity = `${said}`;
    words.current!.style.filter = said < 1 ? `blur(${(1 - said) * 16}px)` : "none";
    words.current!.style.transform = `translateY(${(1 - smooth(said)) * 40}px)`;
    if (f > -0.3) flower.current?.draw(time, mx, my, f * 2.2);
  });

  return (
    <section ref={root} id="pictures" aria-label="Pictures" className="relative bg-night text-white">
      <div ref={stage} className="sticky top-0 h-svh overflow-hidden">
        <div ref={track} className="absolute inset-y-0 left-0 z-95 flex items-start gap-3 pt-[4vh] pr-[8vw] pl-3 will-change-transform md:gap-5 md:pl-10">
          {PICTURES.map((picture, i) => (
            <figure
              key={picture.img}
              className={["relative flex shrink-0 flex-col", "w-[78vw]", ["md:w-[62vw]", "md:mt-[13vh] md:w-[40vw]", "md:mt-[4vh] md:w-[54vw]"][i]].join(" ")}
            >
              <div className={`relative w-full overflow-hidden rounded-3xl md:rounded-[28px] ${["h-[56vh] md:h-[min(75vh,calc(96vh-107px-4.6vw))]", "h-[62vh] md:h-[min(60vh,calc(83vh-107px-4.6vw))]", "h-[56vh] md:h-[min(70vh,calc(92vh-107px-4.6vw))]"][i]}`}>
                <img
                  ref={(el) => {
                    cards.current[i] = el;
                  }}
                  src={`${ASSETS}/${picture.img}.webp`}
                  alt={picture.line}
                  className="absolute inset-0 size-full object-cover will-change-transform"
                />
              </div>
              <figcaption className="flex flex-col gap-3 pt-4 lg:flex-row lg:items-start lg:justify-between lg:gap-8">
                <span className="type-display text-[12vw] whitespace-nowrap md:text-[4.6vw]">{picture.name}</span>
                <span className="max-w-72 text-[15px] leading-snug text-white/75 lg:pt-1">{picture.line}</span>
              </figcaption>
            </figure>
          ))}
        </div>

        <div ref={day} className="absolute inset-0 z-1 bg-paper opacity-0" />
        {LOOSE.map((item, i) => (
          <img
            key={item.img}
            ref={(el) => {
              loose.current[i] = el;
            }}
            src={`${ASSETS}/${item.img}.webp`}
            alt={item.alt}
            className="invisible absolute top-1/2 left-1/2 max-w-none rounded-2xl object-cover will-change-transform"
          />
        ))}
        <div ref={panel} className="invisible absolute top-1/2 left-1/2 overflow-hidden bg-night will-change-transform">
          <div ref={host} className="absolute inset-0" />
          <div ref={shade} className="absolute inset-0 bg-night opacity-0" />
          <div ref={words} className="absolute top-[7vh] left-5 opacity-0 md:left-7 landscape:md:top-auto landscape:md:bottom-7">
            <h2 className="type-display text-[17.4vw] landscape:md:text-[min(9.6vw,18vh)]">
              Your moment
              <br />
              goes here
            </h2>
            <button type="button" onClick={onStart} className="mt-10 h-14 rounded-2xl bg-white px-6 text-lg font-semibold text-ink transition-colors hover:bg-pollen">
              Start your first event
            </button>
            <p className="mt-4 max-w-md text-sm leading-relaxed text-white/75">
              Guest? Open the QR code or link from your photographer. No app or account needed.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
