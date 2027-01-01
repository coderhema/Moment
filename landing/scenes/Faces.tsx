import { ASSETS } from "../content";
import { Mark } from "./Mark";

/* The four cards that ride behind the first panel once it has become a card. */
const chip = "inline-block rounded-[0.35em] px-[0.28em] pb-[0.06em]";

export function ChangeCard() {
  return (
    <div className="flex size-full flex-col justify-between bg-petal p-[7%] text-ink">
      <p className="type-display text-[2.05em] leading-[1.12]">
        Every <span className={`${chip} bg-ink text-petal`}>guest</span> gets their own <span className={`${chip} bg-ember text-ink`}>code</span>
      </p>
      <div className="overflow-hidden rounded-[1em]">
        <img src={`${ASSETS}/beetle.webp`} alt="A jewel beetle dusted in yellow pollen on a pink petal" className="aspect-[1.12] w-full object-cover" />
      </div>
      <p className="text-[0.98em] leading-snug">Type a name, add their photos. Their gallery is ready.</p>
    </div>
  );
}

export function HouseCard() {
  return (
    <div className="relative size-full bg-night text-white">
      <img src={`${ASSETS}/glasshouse.webp`} alt="A glasshouse full of orange flowers in the snow at night" className="absolute inset-0 size-full object-cover" />
      <div className="absolute inset-x-0 bottom-0 h-1/2 bg-linear-to-t from-night to-transparent" />
      <p className="type-display absolute inset-x-[7%] bottom-[6%] text-[2.3em] leading-[0.98]">Upload once, hand it over</p>
    </div>
  );
}

export function SeedCard() {
  return (
    <div className="relative size-full bg-night text-white">
      <img src={`${ASSETS}/hand.webp`} alt="An open hand holding a glowing seed" className="absolute inset-0 size-full object-cover" />
      <div className="absolute inset-x-0 bottom-0 h-1/2 bg-linear-to-t from-night to-transparent" />
      <p className="type-display absolute inset-x-[7%] top-[6%] text-[2.3em] leading-[0.98]">Your night, in your hand</p>
      <p className="absolute inset-x-[7%] bottom-[6%] text-[0.98em] leading-snug">Guests spin through their pictures, save them or share them straight from the phone.</p>
    </div>
  );
}

export function MarkCard() {
  return (
    <div className="relative size-full bg-ember text-ink">
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_42%,#ffb52e_0%,#ff6a1f_42%,#e02a12_100%)]" />
      <p className="type-display absolute inset-x-[7%] top-[6%] text-[2.3em] leading-[0.98]">Now let them scan</p>
      <Mark className="absolute top-1/2 left-1/2 w-[34%] -translate-1/2 text-white" />
    </div>
  );
}
