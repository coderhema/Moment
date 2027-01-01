"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { Badge } from "@/components/lime/ui/badge";
import { Button } from "@/components/lime/ui/button";
import { Icon, ArrowLeft, ArrowRight, Upload } from "@/components/lime/icon";
import { events, photos, type MomentEvent, type SectionId } from "@/lib/data";
import { AlbumSearch } from "@/components/moment/album-search";
import { DeliverySchedule } from "@/components/moment/delivery-schedule";
import { GalleryQr } from "@/components/moment/gallery-qr";
import { PersonAvatar } from "@/components/moment/person-avatar";
import { attendees } from "@/lib/data";

const chapters = [
  { title: "The ceremony", query: "garden", count: "3 photographs", place: "Walled garden" },
  { title: "The people", query: "courtyard", count: "4 photographs", place: "The courtyard" },
  { title: "The evening", query: "lawn", count: "3 photographs", place: "Main lawn" },
  { title: "The little things", query: "orchard", count: "2 photographs", place: "Orchard path" },
];

function Photo({ index, sizes, className = "aspect-3/2" }: { index: number; sizes: string; className?: string }) {
  const photo = photos[index];
  return <div className={`relative overflow-hidden rounded-field bg-surface-2 ${className}`}><Image src={photo.src} alt={photo.alt} fill sizes={sizes} className="object-cover" /></div>;
}

function Cover({ event, open }: { event: MomentEvent; open: () => void }) {
  return <div className="moment-book-page grid md:grid-cols-2">
    <div className="moment-book-panel moment-book-panel-secondary flex flex-col justify-between gap-3 p-5"><Photo index={0} sizes="38vw" className="min-h-72 flex-1" /><p className="text-sm text-fg-2">{photos[0].title} · {photos[0].location}</p></div>
    <div className="moment-book-panel flex flex-col justify-center gap-6 p-6 md:p-10">
      <Photo index={0} sizes="90vw" className="max-h-56 md:hidden" />
      <Badge className="w-fit" variant={event.status === "Collecting" ? "accent" : "success"}>{event.status}</Badge>
      <div className="flex flex-col gap-4"><h1 className="text-3xl leading-tight font-semibold tracking-tight text-balance">A day worth keeping.</h1><p className="text-xl text-accent-line">{event.title}</p><p className="text-base text-fg-2">{event.date}<br />{event.venue}</p></div>
      <p className="max-w-md text-sm text-fg-2">A private collection of the people, places and little moments that made the day yours.</p>
      <div className="flex flex-wrap gap-2"><Button variant="outline" onClick={open}>Open the album<Icon icon={ArrowRight} size={16} /></Button><Button variant="ghost" nativeButton={false} render={<Link href={`/gallery?event=${event.id}`} />}>Attendee view</Button></div>
    </div>
  </div>;
}

function Chapters({ search }: { search: (query: string) => void }) {
  return <div className="moment-book-page moment-book-page-chapters grid md:grid-cols-2">
    <div className="moment-book-panel moment-book-panel-secondary grid grid-cols-2 gap-3 p-5 md:p-8">
      <Button variant="ghost" className="moment-book-photo group relative col-span-2 aspect-3/2 w-full overflow-hidden" aria-label="Explore the people" onClick={() => search("courtyard")}><Image src={photos[1].src} alt={photos[1].alt} fill sizes="(max-width: 767px) 80vw, 32vw" className="object-cover transition-transform duration-(--dur-fast) group-hover:scale-105" /></Button>
            {[{ photo: photos[2], chapter: chapters[2] }, { photo: photos[6], chapter: chapters[3] }].map((item) => <Button key={item.photo.id} variant="ghost" className="moment-book-photo group relative aspect-square w-full overflow-hidden" aria-label={`Explore ${item.chapter.title.toLowerCase()}`} onClick={() => search(item.chapter.query)}><Image src={item.photo.src} alt={item.photo.alt} fill sizes="(max-width: 767px) 40vw, 16vw" className="object-cover transition-transform duration-(--dur-fast) group-hover:scale-105" /></Button>)}
      <p className="col-span-2 text-sm text-fg-2">Choose a photograph to explore its chapter.</p>
    </div>
    <div className="moment-book-panel flex flex-col justify-center gap-6 p-6 md:p-10">
      <div className="flex flex-col gap-3"><h1 className="text-3xl font-semibold tracking-tight">The day, in chapters.</h1><p className="text-sm text-fg-2">Start with a place, a feeling, or the people you came to see.</p></div>
      <div className="flex flex-col" role="group" aria-label="Explore photographic chapters">{chapters.map((chapter) => <Button key={chapter.title} variant="ghost" className="moment-book-chapter w-full justify-between text-start" onClick={() => search(chapter.query)}><span><span className="block font-medium">{chapter.title}</span><span className="mt-1 block text-sm font-normal text-fg-2">{chapter.count} · {chapter.place}</span></span><Icon icon={ArrowRight} size={20} /></Button>)}</div>
    </div>
  </div>;
}

function Delivery({ event, uploadCount, add, navigate }: { event: MomentEvent; uploadCount: number; add: () => void; navigate: (section: SectionId) => void }) {
  return <div className="moment-book-page grid md:grid-cols-2">
    <div className="moment-book-panel flex flex-col justify-center gap-6 p-6 md:p-10">
      <div className="flex flex-col gap-3"><h1 className="text-3xl font-semibold tracking-tight">From your camera to their hands.</h1><p className="text-base text-fg-2">One collection, two sample delivery moments. Choose what is ready before guests see it.</p></div>
      <DeliverySchedule deliveries={[{ id: "d1", name: "Evening photographs", due: new Date("2027-06-15T12:00:00Z"), photos: 248, automatic: true }, { id: "d2", name: "Complete gallery", due: new Date("2027-06-17T12:00:00Z"), photos: 436, automatic: false }]} />
      <p className="text-sm text-fg-2">Sample delivery plan. No scheduled uploads are running.</p>
    </div>
    <div className="moment-book-panel flex flex-col justify-between gap-6 p-6 md:p-10"><Photo index={9} sizes="(max-width: 767px) 90vw, 38vw" /><div className="flex flex-col gap-4"><p className="text-xl font-medium">{event.photos + uploadCount} photographs, gathered for {event.guests} guests.</p><p className="text-sm text-fg-2">{event.downloads} sample guest downloads. Box is not connected and no files leave this device.</p><div className="flex flex-wrap gap-2"><Button variant="outline" onClick={add}><Icon icon={Upload} size={16} />Choose photographs</Button><Button variant="ghost" onClick={() => navigate("storage")}>Check Box storage</Button></div></div></div>
  </div>;
}

function Sharing({ event, navigate }: { event: MomentEvent; navigate: (section: SectionId) => void }) {
  return <div className="moment-book-page grid md:grid-cols-2">
    <div className="moment-book-panel flex flex-col justify-center gap-6 p-6 md:p-10"><div className="flex flex-col gap-4"><h1 className="text-3xl font-semibold tracking-tight">Pass the album around.</h1><p className="text-base text-fg-2">One QR code brings guests into the collection. No account is needed in this local preview.</p></div><GalleryQr eventId={event.id} /><p className="text-sm text-fg-2">The local QR link is for this prototype, not production access control.</p><Button variant="ghost" className="w-fit md:hidden" onClick={() => navigate("attendees")}>View sample guests<Icon icon={ArrowRight} size={16} /></Button></div>
    <div className="moment-book-panel flex flex-col justify-between gap-6 p-6 md:p-10"><Photo index={4} sizes="(max-width: 767px) 90vw, 38vw" /><div className="flex flex-col gap-5"><h2 className="text-lg font-semibold">The people in the story</h2><div className="flex items-center gap-3"><div className="flex -space-x-2">{attendees.slice(0, 4).map((person) => <span key={person.id} className="rounded-full border-2 border-raised bg-raised"><PersonAvatar id={person.id} size={40} /></span>)}</div><p className="text-sm text-fg-2">{event.guests} invited guests</p></div><p className="text-sm text-fg-2">Names and guest activity are fictional sample data. There is no attendee tracking backend.</p><Button variant="ghost" className="w-fit" onClick={() => navigate("attendees")}>View sample guests<Icon icon={ArrowRight} size={16} /></Button></div></div>
  </div>;
}

export function EventAlbum({ event, uploadCount, onAddPhotos, onNavigate }: { event: MomentEvent; uploadCount: number; onAddPhotos: () => void; onNavigate: (section: SectionId) => void }) {
  const [page, setPage] = useState(0);
  const [turning, setTurning] = useState<"forward" | "back" | null>(null);
  const [previousPage, setPreviousPage] = useState(0);
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const leafRef = useRef<HTMLDivElement>(null);
  const bookRef = useRef<HTMLDivElement>(null);
  const lastTurning = useRef<"forward" | "back" | null>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const reducedMotion = useRef(false);
  const touchStart = useRef<{ x: number; y: number } | null>(null);
  const isFirstEvent = event.id === events[0].id;
  const search = (query: string) => window.dispatchEvent(new CustomEvent("moment:album-query", { detail: query }));

  useEffect(() => {
    if (!turning && lastTurning.current && bookRef.current) {
      const offset = bookRef.current.offsetHeight;
      const wrapper = bookRef.current.querySelector<HTMLElement>('[role="tabpanel"]');
      if (wrapper && wrapper.offsetHeight > offset) wrapper.style.height = `${offset}px`;
    }
    lastTurning.current = turning;
  }, [turning]);

  useEffect(() => {
    const query = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => { reducedMotion.current = query.matches; };
    update();
    query.addEventListener("change", update);
    return () => {
      query.removeEventListener("change", update);
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  function renderPage(index: number) {
    if (index === 0) return <Cover event={event} open={() => goTo(1)} />;
    if (index === 1) return <Chapters search={search} />;
    if (index === 2) return <Delivery event={event} uploadCount={uploadCount} add={onAddPhotos} navigate={onNavigate} />;
    return <Sharing event={event} navigate={onNavigate} />;
  }

  function goTo(next: number, focus = false) {
    const index = Math.min(3, Math.max(0, next));
    if (index === page || turning) return;
    const direction = index > page ? "forward" : "back";
    setPreviousPage(page);
    setPage(index);
    if (reducedMotion.current) {
      setTurning(null);
      if (leafRef.current) leafRef.current.style.transform = "none";
    } else {
      setTurning(direction);
      requestAnimationFrame(() => requestAnimationFrame(() => leafRef.current?.style.setProperty("transform", `rotateY(${direction === "forward" ? "-180" : "180"}deg)`)));
      timerRef.current = setTimeout(() => setTurning(null), 450);
    }
    if (focus) tabRefs.current[index]?.focus();
  }

  function onKeyDown(event: React.KeyboardEvent<HTMLElement>) {
    const tabs = event.currentTarget.getAttribute("role") === "tablist";
    if (event.key === "ArrowRight") { event.preventDefault(); goTo(page + 1, tabs); }
    if (event.key === "ArrowLeft") { event.preventDefault(); goTo(page - 1, tabs); }
    if (event.key === "Home") { event.preventDefault(); goTo(0, tabs); }
    if (event.key === "End") { event.preventDefault(); goTo(3, tabs); }
  }

  return <section aria-label="Bound event photo book" className="flex flex-col gap-5">
    <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex min-w-0 gap-1 overflow-x-auto rounded-control bg-surface-2 p-1" role="tablist" aria-label="Book chapters" onKeyDown={onKeyDown}>{["Cover", "Chapters", "Delivery", "Share"].map((label, index) => <Button key={label} ref={(node) => { tabRefs.current[index] = node; }} id={`book-tab-${index}`} role="tab" size="sm" variant={page === index ? "secondary" : "ghost"} aria-selected={page === index} aria-controls="book-current-page" tabIndex={page === index ? 0 : -1} onClick={() => goTo(index)} className={`shrink-0 ${page === index ? "bg-raised shadow-card" : "text-fg-2"}`}><span aria-hidden="true" className="text-xs text-fg-2">0{index + 1}</span>{label}</Button>)}</div>
      <AlbumSearch />
    </div>
    <div ref={bookRef} className="moment-bound-book" tabIndex={0} aria-roledescription="interactive photo book" aria-describedby="book-gesture-help" onKeyDown={onKeyDown} onTouchStart={(event) => { touchStart.current = { x: event.touches[0].clientX, y: event.touches[0].clientY }; }} onTouchEnd={(event) => { const start = touchStart.current; touchStart.current = null; if (!start) return; const touch = event.changedTouches[0]; if (Math.abs(touch.clientX - start.x) >= 48 && Math.abs(touch.clientY - start.y) < 48) goTo(page + (touch.clientX < start.x ? 1 : -1)); }}>
      <div className="moment-book-binding" aria-hidden="true" />
      <div ref={leafRef} data-turning={turning ? "true" : "false"} data-direction={turning ?? "none"} className="moment-book-leaf" onTransitionEnd={(event) => { if (event.target === event.currentTarget && event.propertyName === "transform") { if (timerRef.current) clearTimeout(timerRef.current); setTurning(null); } }}>
        <div className="moment-book-leaf-front" inert={turning === "back" || undefined} aria-hidden={turning === "back"}>
          <div id={turning !== "back" ? "book-current-page" : undefined} role={turning !== "back" ? "tabpanel" : undefined} aria-labelledby={turning !== "back" ? `book-tab-${page}` : undefined}>{renderPage(page)}</div>
        </div>
        <div className="moment-book-leaf-back" inert={turning === "back" || undefined} aria-hidden={turning === "back"}>
          {turning === "forward" && <div id="book-current-page" role="tabpanel" aria-labelledby={`book-tab-${page}`}>{renderPage(page)}</div>}
        </div>
      </div>
      <div className="moment-book-underleaf" aria-hidden={turning ? true : undefined} inert={turning ? true : undefined}>
        <div role={turning ? undefined : "tabpanel"} aria-labelledby={turning ? undefined : `book-tab-${page}`}>{renderPage(turning === "forward" ? previousPage : page)}</div>
      </div>
    </div>
    <div className="flex flex-wrap items-center justify-between gap-3"><Button variant="ghost" disabled={page === 0 || turning !== null} onClick={() => goTo(page - 1)}><Icon icon={ArrowLeft} size={16} />Previous page</Button><p id="book-gesture-help" className="order-first w-full text-center text-sm text-fg-2 sm:order-none sm:w-auto">Page {["Cover", "Chapters", "Delivery", "Share"][page]} · {page + 1} of 4 · Swipe or use arrow keys</p><Button variant="outline" disabled={page === 3 || turning !== null} onClick={() => goTo(page + 1)}>Next page<Icon icon={ArrowRight} size={16} /></Button></div>
    {!isFirstEvent && <p className="text-sm text-fg-2">The chapter photographs are shared sample imagery; this local event has no source photos of its own.</p>}
  </section>;
}
