"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { Field, FieldLabel } from "@/components/lime/ui/field";
import { Input } from "@/components/lime/ui/input";
import { Button } from "@/components/lime/ui/button";
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/lime/ui/dialog";
import { Icon, ArrowRight, Play, Pause, Maximize, ZoomIn, ZoomOut, Grid, Catalog, ChartBubble } from "@/components/lime/icon";
import { ThemeToggle } from "@/components/moment/theme-toggle";
import { AlbumSearch } from "@/components/moment/album-search";
import { photos, type Photo } from "@/lib/data";
import { downloadFile } from "@/lib/download";

type Mode = "globe" | "bubbles" | "drift";
type Point = { x: number; y: number; z: number };

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));
const escapeValue = (value: string) => CSS.escape(value);
const modes: { id: Mode; label: string; description: string; icon: typeof Grid }[] = [
  { id: "globe", label: "Globe", description: "Turn a sphere of photographs", icon: Grid },
  { id: "bubbles", label: "Bubbles", description: "Float through a layered collection", icon: ChartBubble },
  { id: "drift", label: "Drift", description: "Arrange your own contact sheet", icon: Catalog },
];

function bubblePosition(index: number, columns: number, count: number) {
  const rows = Math.ceil(count / columns);
  const lastRowCount = count - (rows - 1) * columns;
  const row = Math.floor(index / columns);
  const inLastRow = row === rows - 1;
  const column = index % columns;
  return { x: column - (inLastRow ? lastRowCount - 1 : columns - 1) / 2, y: row - (rows - 1) / 2 };
}

const heroPhotoClasses = ["moment-hero-photo moment-hero-photo-1", "moment-hero-photo moment-hero-photo-2", "moment-hero-photo moment-hero-photo-3"];

export function PhotoExplorer() {
  const [mode, setMode] = useState<Mode>("globe");
  const [query, setQuery] = useState("");
  const [zoom, setZoom] = useState(1);
  const [motion, setMotion] = useState(true);
  const [selected, setSelected] = useState<Photo | null>(null);
  const [downloadError, setDownloadError] = useState("");
  const [notice, setNotice] = useState("");
  const stageRef = useRef<HTMLDivElement>(null);
  const rotation = useRef({ x: -0.08, y: 0 });
  const drift = useRef<Record<string, Point>>({});
  const frame = useRef<number>(0);
  const lastFrame = useRef(0);
  const packedPhotos = useRef<Photo[]>([]);
  const lastMode = useRef(mode);
  const lastCompact = useRef<boolean | null>(null);
  const modeRef = useRef(mode);
  const motionRef = useRef(motion);
  const zoomRef = useRef(zoom);
  const queryRef = useRef(query);
  const dragging = useRef<{ id: string; pointerId: number; startX: number; startY: number; moved: boolean } | null>(null);
  const positions = useRef<Record<string, Point>>({});
  const bubbleOffsets = useRef<Record<string, Point>>({});
  const skipClick = useRef(false);

  const visiblePhotos = photos.filter((photo) => `${photo.title} ${photo.location} ${photo.alt}`.toLowerCase().includes(query.toLowerCase()));

  useEffect(() => { modeRef.current = mode; }, [mode]);
  useEffect(() => { motionRef.current = motion; }, [motion]);
  useEffect(() => { zoomRef.current = zoom; }, [zoom]);
  useEffect(() => { queryRef.current = query; }, [query]);
  useEffect(() => {
    const initialPhoto = new URLSearchParams(window.location.search).get("photo");
    if (initialPhoto) setSelected(photos.find((photo) => photo.id === initialPhoto) ?? null);
    function openPhoto(event: Event) {
      const id = (event as CustomEvent<string>).detail;
      const photo = photos.find((item) => item.id === id);
      if (!photo) return;
      setSelected(photo);
      const params = new URLSearchParams(window.location.search);
      params.set("photo", id);
      window.history.replaceState(null, "", `/gallery?${params.toString()}`);
    }
    window.addEventListener("moment:open-photo", openPhoto);
    return () => window.removeEventListener("moment:open-photo", openPhoto);
  }, []);

  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const tick = (time: number) => {
      const elapsed = Math.min((time - lastFrame.current) / 1000, 0.05);
      lastFrame.current = time;
      const width = stage.clientWidth;
      const height = stage.clientHeight;
      const compact = width < 640;
      const radius = Math.min(width * (compact ? 0.43 : 0.39), height * (compact ? 0.4 : 0.43));
      const activeMotion = motionRef.current && !reducedMotion.matches;
      const currentPhotos = photos.filter((photo) => `${photo.title} ${photo.location} ${photo.alt}`.toLowerCase().includes(queryRef.current.toLowerCase()));
      const photoSetChanged = packedPhotos.current.length !== currentPhotos.length || packedPhotos.current.some((photo, index) => photo.id !== currentPhotos[index]?.id);
      if (photoSetChanged || lastMode.current !== modeRef.current || lastCompact.current !== compact) {
        packedPhotos.current = [...currentPhotos].sort((a, b) => photos.indexOf(a) - photos.indexOf(b));
        bubbleOffsets.current = {};
        drift.current = {};
        lastMode.current = modeRef.current;
        lastCompact.current = compact;
      }
      if (activeMotion && !dragging.current) {
        rotation.current.y += elapsed * (modeRef.current === "globe" ? 0.04 : 0.009);
      }
      photos.forEach((photo) => {
        const element = stage.querySelector<HTMLElement>(`[data-photo-id="${escapeValue(photo.id)}"]`);
        if (!element) return;
        const index = currentPhotos.findIndex((item) => item.id === photo.id);
        const hidden = index === -1;
        element.hidden = hidden;
        if (hidden) return;
        const phase = (index / Math.max(currentPhotos.length, 1)) * Math.PI * 2;
        const columns = compact ? 3 : 4;
        const rows = Math.max(1, Math.ceil(currentPhotos.length / columns));
        const tileWidth = compact ? 80 : 192;
        const tileHeight = tileWidth * 0.8;
        let x = 0;
        let y = 0;
        let z = 1;
        let scale = 1;
        if (modeRef.current === "globe") {
          const globeRows = Math.min(4, Math.max(1, Math.ceil(Math.sqrt(currentPhotos.length * Math.PI * 0.446))));
          const perRow = Math.ceil(currentPhotos.length / globeRows);
          const row = Math.floor(index / perRow);
          const latitudeSpacing = Math.min(Math.PI / Math.max(globeRows, 1), compact ? 0.56 : 0.68);
          const latitude = (row - (globeRows - 1) / 2) * latitudeSpacing;
          const longitude = (index % perRow) * (Math.PI * 2 / perRow) + rotation.current.y + (row % 2) * 0.42;
          const tilt = rotation.current.x;
          const px = radius * Math.cos(latitude) * Math.sin(longitude);
          const py = radius * Math.sin(latitude);
          const pz = radius * Math.cos(latitude) * Math.cos(longitude);
          y = py * Math.cos(tilt) - pz * Math.sin(tilt) * 0.32;
          z = py * Math.sin(tilt) + pz * Math.cos(tilt);
          x = px;
          const depth = clamp(z / radius, -1, 1);
          scale = (compact ? 0.95 : 0.96) + depth * (compact ? 0.16 : 0.23);
        } else if (modeRef.current === "bubbles") {
          const row = Math.floor(index / columns);
          const position = bubblePosition(index, columns, currentPhotos.length);
          const speed = activeMotion ? Math.sin(time * 0.00045 + index) * (compact ? 3 : 7) : 0;
          const offset = bubbleOffsets.current[photo.id] ?? { x: 0, y: 0, z: 0 };
          const columnGap = Math.min(compact ? 96 : 220, (width - tileWidth) / Math.max(columns - 1, 1));
          const rowGap = Math.min(compact ? 90 : 178, (height - tileHeight - 48) / Math.max(rows - 1, 1));
          x = position.x * columnGap + offset.x;
          y = position.y * rowGap + speed + offset.y;
          z = index + Math.sin(phase) * 4;
        } else {
          if (!drift.current[photo.id]) {
            const columnGap = Math.min(compact ? 98 : 220, (width - tileWidth) / Math.max(columns - 1, 1));
            const rowGap = Math.min(compact ? 76 : 160, (height - tileHeight - 48) / Math.max(rows - 1, 1));
            drift.current[photo.id] = {
              x: ((index % columns) - (columns - 1) / 2) * columnGap + (Math.floor(index / columns) % 2 ? (compact ? 5 : 12) : 0),
              y: (Math.floor(index / columns) - (rows - 1) / 2) * rowGap + (index % 2 ? (compact ? 3 : 8) : 0),
              z: index,
            };
          }
          const point = drift.current[photo.id];
          if (activeMotion && dragging.current?.id !== photo.id) {
            point.x += Math.sin(time * 0.0003 + index) * elapsed * 4;
            point.y += Math.cos(time * 0.00024 + index) * elapsed * 3;
          }
          x = point.x;
          y = point.y;
          z = point.z;
          scale = 0.94;
        }
        if (!compact || modeRef.current === "globe") {
          const visibleHalfWidth = tileWidth * scale / 2;
          const visibleHalfHeight = tileHeight * scale / 2;
          x = clamp(x, visibleHalfWidth - width / 2, width / 2 - visibleHalfWidth);
          y = clamp(y, visibleHalfHeight - height / 2 + 12, height / 2 - visibleHalfHeight - 32);
        }
        positions.current[photo.id] = { x, y, z };
        element.style.transform = `translate3d(${x * zoomRef.current}px, ${y * zoomRef.current}px, 0) scale(${scale})`;
        element.style.zIndex = String(Math.round(z + radius + 20));
        element.style.opacity = modeRef.current === "globe" ? String(0.32 + ((z + radius) / (radius * 2)) * 0.68) : "1";
      });
      frame.current = requestAnimationFrame(tick);
    };
    frame.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame.current);
  }, []);

  function onPointerDown(event: React.PointerEvent<HTMLButtonElement>, photo: Photo) {
    if (event.button !== 0) return;
    event.currentTarget.focus();
    event.currentTarget.setPointerCapture(event.pointerId);
    dragging.current = { id: photo.id, pointerId: event.pointerId, startX: event.clientX, startY: event.clientY, moved: false };
  }

  function onPointerMove(event: React.PointerEvent<HTMLButtonElement>) {
    const active = dragging.current;
    if (!active) return;
    const dx = (event.clientX - active.startX) / zoomRef.current;
    const dy = (event.clientY - active.startY) / zoomRef.current;
    if (Math.abs(dx) + Math.abs(dy) > 5) active.moved = true;
    if (modeRef.current === "globe") {
      rotation.current.y += dx * 0.004;
      rotation.current.x = clamp(rotation.current.x + dy * 0.003, -1.1, 1.1);
    } else if (modeRef.current === "bubbles") {
      const offset = bubbleOffsets.current[active.id] ?? { x: 0, y: 0, z: 0 };
      bubbleOffsets.current[active.id] = { ...offset, x: offset.x + dx, y: offset.y + dy };
    } else {
      const point = drift.current[active.id];
      if (point) { point.x += dx; point.y += dy; }
    }
    if (active.moved) dragging.current = { ...active, startX: event.clientX, startY: event.clientY };
  }

  function onPointerUp(event: React.PointerEvent<HTMLButtonElement>, photo: Photo) {
    const active = dragging.current;
    dragging.current = null;
    if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId);
    if (active?.moved) {
      skipClick.current = true;
      setNotice(modeRef.current === "globe" ? "Globe rotated" : "Photo moved");
    }
  }

  function handleKeys(event: React.KeyboardEvent<HTMLButtonElement>, photo: Photo) {
    if (!["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"].includes(event.key)) return;
    event.preventDefault();
    const step = event.shiftKey ? 48 : 16;
    if (mode === "globe") {
      if (event.key === "ArrowLeft") rotation.current.y -= 0.12;
      if (event.key === "ArrowRight") rotation.current.y += 0.12;
      if (event.key === "ArrowUp") rotation.current.x -= 0.12;
      if (event.key === "ArrowDown") rotation.current.x += 0.12;
    } else {
      const point = modeRef.current === "bubbles" ? bubbleOffsets.current[photo.id] ?? { x: 0, y: 0, z: 0 } : drift.current[photo.id];
      if (!point) return;
      if (event.key === "ArrowLeft") point.x -= step;
      if (event.key === "ArrowRight") point.x += step;
      if (event.key === "ArrowUp") point.y -= step;
      if (event.key === "ArrowDown") point.y += step;
      if (modeRef.current === "bubbles") bubbleOffsets.current[photo.id] = point;
    }
  }

  function fit() { setZoom(1); rotation.current = { x: -0.08, y: 0 }; drift.current = {}; bubbleOffsets.current = {}; setNotice("Gallery fitted to the screen"); }

  async function fullscreen() {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await stageRef.current?.requestFullscreen();
    } catch { setNotice("Fullscreen is unavailable in this browser. Fit view is still available."); }
  }

  async function downloadPhoto() {
    if (!selected) return;
    setDownloadError("");
    try { await downloadFile(selected.src, `${selected.id}-${selected.title.toLowerCase().replaceAll(" ", "-")}.jpg`); }
    catch { setDownloadError("The photo could not be downloaded. Try again."); }
  }

  return (
    <div className="flex flex-col gap-4">
      <section className="moment-hero relative isolate overflow-hidden rounded-panel border border-line bg-accent-wash sm:flex sm:min-h-72 sm:items-center" aria-labelledby="gallery-title">
        <div className="relative z-10 flex w-full flex-col gap-5 p-6 sm:p-8">
          <div className="max-w-md">
            <h1 id="gallery-title" className="text-3xl font-semibold tracking-tight text-balance sm:text-3xl">Mara & Jon</h1>
            <p className="mt-3 text-base text-fg-2 sm:text-lg">The whole day, in one place. Save the photographs that feel like you.</p>
          </div>
          <div className="flex flex-wrap items-center gap-3 text-sm text-fg-2">
            <span className="rounded-full bg-page px-3 py-1">{visiblePhotos.length} photographs</span>
            <Button variant="outline" size="sm" onClick={() => setNotice("This preview includes a selection of 16 local photos.")}>About this preview</Button>
          </div>
        </div>
        <div className="moment-hero-photos relative h-44 overflow-hidden sm:absolute sm:inset-y-0 sm:right-0 sm:h-auto sm:w-1/2" aria-hidden="true">
          {photos.slice(0, 3).map((photo, index) => <img key={photo.id} src={photo.src} alt="" className={heroPhotoClasses[index]} />)}
        </div>
      </section>
      <section className="flex flex-col overflow-hidden rounded-panel border border-line bg-surface" aria-label="Interactive photo gallery">
        <div className="order-2 flex flex-col gap-3 border-t border-line bg-page p-3 sm:order-1 sm:border-t-0 sm:border-b lg:flex-row lg:items-center lg:justify-between">
          <div className="moment-layout-control grid grid-cols-3 gap-1 rounded-control bg-surface-2 p-1" role="group" aria-label="Gallery layout">
            {modes.map((item) => (
              <Button key={item.id} variant={mode === item.id ? "secondary" : "ghost"} aria-pressed={mode === item.id} onClick={() => { setMode(item.id); fit(); }} className={`justify-center gap-2 sm:min-w-28 ${mode === item.id ? "bg-raised font-medium shadow-card" : "text-fg-2 hover:bg-surface-3"}`}><Icon icon={item.icon} size={16} /><span className="truncate">{item.label}</span></Button>
            ))}
          </div>
          <div className="grid grid-cols-5 gap-2 lg:w-auto" aria-label="Gallery view controls">
            <Button className="min-w-0" variant={motion ? "secondary" : "outline"} onClick={() => setMotion(!motion)} aria-pressed={motion} aria-label={motion ? "Pause motion" : "Play motion"}><Icon icon={motion ? Pause : Play} size={16} /></Button>
            <Button className="min-w-0" variant="outline" aria-label="Zoom out" disabled={zoom <= 0.7} onClick={() => setZoom((value) => clamp(value - 0.15, 0.7, 1.75))}><Icon icon={ZoomOut} size={16} /></Button>
            <Button className="min-w-0" variant="outline" onClick={fit} aria-label={`Fit gallery to screen, currently ${Math.round(zoom * 100)} percent`}><span className="text-xs">{Math.round(zoom * 100)}%</span></Button>
            <Button className="min-w-0" variant="outline" aria-label="Zoom in" disabled={zoom >= 1.75} onClick={() => setZoom((value) => clamp(value + 0.15, 0.7, 1.75))}><Icon icon={ZoomIn} size={16} /></Button>
            <Button className="min-w-0" variant="outline" aria-label="Enter fullscreen" onClick={fullscreen}><Icon icon={Maximize} size={16} /></Button>
          </div>
        </div>
        <div ref={stageRef} className="relative order-1 h-[58dvh] min-h-80 overflow-hidden bg-surface sm:order-2 sm:h-[65dvh] sm:min-h-96" onWheel={(event) => { if (event.ctrlKey) { event.preventDefault(); setZoom((value) => clamp(value - event.deltaY * 0.002, 0.7, 1.75)); } }}>
          <div className="absolute inset-0 flex items-center justify-center">
            <div className="relative size-0">
              {photos.map((photo) => (
                <Button key={photo.id} data-photo-id={photo.id} data-layout={mode} variant="ghost" aria-label={`Open ${photo.title}`} aria-keyshortcuts="ArrowLeft ArrowRight ArrowUp ArrowDown Enter" onPointerDown={(event) => onPointerDown(event, photo)} onPointerMove={onPointerMove} onPointerUp={(event) => onPointerUp(event, photo)} onClick={(event) => { if (skipClick.current) { event.preventDefault(); skipClick.current = false; } else setSelected(photo); }} onPointerCancel={() => { dragging.current = null; }} onKeyDown={(event) => handleKeys(event, photo)} className="moment-photo-tile group absolute -top-15 -left-10 aspect-5/4 w-20 max-w-none cursor-grab touch-none overflow-hidden text-start select-none active:cursor-grabbing sm:-top-20 sm:-left-24 sm:w-48">
                  <span className="relative block h-full w-full overflow-hidden rounded-sm bg-surface-2">
                    <Image src={photo.src} alt="" fill sizes="(max-width: 639px) 88px, 192px" className="object-cover transition-transform duration-(--dur-fast) group-hover:scale-105" draggable={false} />
                  </span>
                </Button>
              ))}
            </div>
          </div>
          <p className="pointer-events-none absolute inset-x-4 bottom-3 text-center text-xs text-fg-2 sm:text-sm">{modes.find((item) => item.id === mode)?.description}<br /><span className="text-fg-3">Drag to explore · Tap to open · Arrow keys to move</span></p>
        </div>
        <div className="order-3 flex flex-col gap-3 border-t border-line bg-page p-3 sm:flex-row sm:items-center">
          <Field className="flex-1"><FieldLabel className="sr-only" htmlFor="photo-search">Search photographs</FieldLabel>
          <Input id="photo-search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Try garden, evening or friends" /></Field>
          <span className="hidden text-sm text-fg-2 sm:block">Ctrl + scroll to zoom</span>
          <div className="flex shrink-0 flex-wrap justify-center gap-2"><AlbumSearch compact /><ThemeToggle compact /></div>
        </div>
      </section>
      <div aria-live="polite" className="min-h-6 text-sm text-fg-2">{notice}</div>
      <section className="flex flex-col gap-3 border-t border-line pt-5" aria-labelledby="private-gallery">
        <h2 id="private-gallery" className="text-lg font-semibold">Your gallery, your choice</h2>
        <p className="max-w-2xl text-sm text-fg-2">This prototype uses sample photographs saved with the app. Download one photograph at a time. Face search is not available; no photographs are analyzed or matched to people.</p>
        <Link href="/" className="flex w-fit items-center gap-2 text-sm font-medium underline underline-offset-4">Photographer dashboard <Icon icon={ArrowRight} /></Link>
      </section>

      <Dialog open={selected !== null} onOpenChange={(open) => { if (!open) { setSelected(null); setDownloadError(""); } }}>
        <DialogContent size="lg">
          {selected && <>
            <DialogHeader>
              <DialogTitle>{selected.title}</DialogTitle>
              <DialogDescription>{selected.location} · {selected.time} · {selected.camera}</DialogDescription>
            </DialogHeader>
            <div className="relative aspect-3/2 w-full overflow-hidden rounded-field bg-surface">
              <Image src={selected.src} alt={selected.alt} fill sizes="(max-width: 640px) 90vw, 600px" className="object-cover" />
            </div>
            {downloadError && <p role="alert" className="text-sm text-danger-text">{downloadError}</p>}
            <DialogFooter>
              <DialogClose render={<Button variant="ghost" />}>Back to gallery</DialogClose>
              <Button onClick={downloadPhoto}>Download photograph</Button>
            </DialogFooter>
          </>}
        </DialogContent>
      </Dialog>
    </div>
  );
}
