"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { Field, FieldLabel } from "@/components/lime/ui/field";
import { Input } from "@/components/lime/ui/input";
import { Button } from "@/components/lime/ui/button";
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/lime/ui/dialog";
import { Icon, Add, ArrowRight, Subtract } from "@/components/lime/icon";
import { photos, type Photo } from "@/lib/data";
import { downloadFile } from "@/lib/download";

type Mode = "globe" | "bubbles" | "drift";
type Point = { x: number; y: number; z: number };

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));
const escapeValue = (value: string) => CSS.escape(value);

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
    const stage = stageRef.current;
    if (!stage) return;
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const tick = (time: number) => {
      const elapsed = Math.min((time - lastFrame.current) / 1000, 0.05);
      lastFrame.current = time;
      const width = stage.clientWidth;
      const height = stage.clientHeight;
      const radius = Math.min(width * 0.42, height * 0.6);
      const activeMotion = motionRef.current && !reducedMotion.matches;
      if (activeMotion && !dragging.current) {
        rotation.current.y += elapsed * (modeRef.current === "globe" ? 0.055 : 0.009);
      }
      photos.forEach((photo, index) => {
        const element = stage.querySelector<HTMLElement>(`[data-photo-id="${escapeValue(photo.id)}"]`);
        if (!element) return;
        const hidden = !`${photo.title} ${photo.location} ${photo.alt}`.toLowerCase().includes(queryRef.current.toLowerCase());
        element.hidden = hidden;
        if (hidden) return;
        const phase = (index / photos.length) * Math.PI * 2;
        let x = 0;
        let y = 0;
        let z = 1;
        let scale = 1;
        if (modeRef.current === "globe") {
          const latitude = Math.asin(-1 + (2 * index + 1) / photos.length);
          const longitude = Math.sqrt(photos.length * Math.PI) * latitude + rotation.current.y;
          const tilt = rotation.current.x;
          const px = radius * Math.cos(latitude) * Math.cos(longitude);
          const py = radius * Math.sin(latitude);
          const pz = radius * Math.cos(latitude) * Math.sin(longitude);
          y = py * Math.cos(tilt) - pz * Math.sin(tilt);
          z = py * Math.sin(tilt) + pz * Math.cos(tilt);
          x = px;
          scale = 0.72 + ((z + radius) / (radius * 2)) * 0.4;
        } else if (modeRef.current === "bubbles") {
          const orbit = radius * (index % 2 === 0 ? 0.85 : 0.53);
          const speed = activeMotion ? time * 0.000055 * (index % 3 === 0 ? -1 : 1) : 0;
          const offset = bubbleOffsets.current[photo.id] ?? { x: 0, y: 0, z: 0 };
          x = Math.cos(phase + speed) * orbit + offset.x;
          y = Math.sin(phase + speed) * orbit * 0.68 + offset.y;
          z = Math.sin(phase + speed) * radius;
          scale = 0.88 + Math.sin(phase + speed) * 0.18;
        } else {
          if (!drift.current[photo.id]) {
            drift.current[photo.id] = {
              x: ((index * 137) % Math.max(width - 150, 160)) - width / 2 + 50,
              y: ((index * 89) % Math.max(height - 140, 120)) - height / 2 + 40,
              z: index,
            };
          }
          const point = drift.current[photo.id];
          if (activeMotion && dragging.current?.id !== photo.id) {
            point.x += Math.sin(time * 0.0003 + index) * elapsed * 7;
            point.y += Math.cos(time * 0.00024 + index) * elapsed * 5;
          }
          x = point.x;
          y = point.y;
          z = point.z;
          scale = 0.92;
        }
        positions.current[photo.id] = { x, y, z };
        element.style.transform = `translate3d(${x * zoomRef.current}px, ${y * zoomRef.current}px, 0) scale(${scale})`;
        element.style.zIndex = String(Math.round(z + radius + 20));
        element.style.opacity = modeRef.current === "globe" ? String(0.45 + ((z + radius) / (radius * 2)) * 0.55) : "1";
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
      <section className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between" aria-labelledby="gallery-title">
        <div className="flex max-w-xl flex-col gap-2">
          <h1 id="gallery-title" className="text-2xl leading-tight font-semibold tracking-tight sm:text-3xl">Mara & Jon</h1>
          <p className="text-base text-fg-2">The whole day, in one place. Save the photographs that feel like you.</p>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-sm text-fg-2">{visiblePhotos.length} photographs</span>
          <Button variant="outline" size="sm" onClick={() => setNotice("This preview includes a selection of 16 local photos.")}>About this preview</Button>
        </div>
      </section>

      <section className="overflow-hidden rounded-panel border border-line bg-surface" aria-label="Interactive photo gallery">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line bg-page p-3">
          <div className="flex rounded-control bg-surface-2 p-1" role="group" aria-label="Gallery layout">
            {(["globe", "bubbles", "drift"] as Mode[]).map((item) => (
              <Button key={item} size="sm" variant={mode === item ? "secondary" : "ghost"} aria-pressed={mode === item} onClick={() => { setMode(item); fit(); }} className={`capitalize ${mode === item ? "bg-raised font-medium shadow-card" : "text-fg-2 hover:bg-surface-3"}`}>{item}</Button>
            ))}
          </div>
          <div className="flex flex-wrap items-center gap-1">
            <Button size="sm" variant="ghost" onClick={() => setMotion(!motion)} aria-pressed={!motion}>{motion ? "Pause motion" : "Resume motion"}</Button>
            <Button size="icon-sm" variant="ghost" aria-label="Zoom out" disabled={zoom <= 0.7} onClick={() => setZoom((value) => clamp(value - 0.15, 0.7, 1.75))}><Icon icon={Subtract} /></Button>
            <output className="w-12 text-center text-sm" aria-live="polite">{Math.round(zoom * 100)}%</output>
            <Button size="icon-sm" variant="ghost" aria-label="Zoom in" disabled={zoom >= 1.75} onClick={() => setZoom((value) => clamp(value + 0.15, 0.7, 1.75))}><Icon icon={Add} /></Button>
            <Button size="sm" variant="ghost" onClick={fit}>Fit view</Button>
            <Button size="sm" variant="outline" onClick={fullscreen}>Fullscreen</Button>
          </div>
        </div>
        <div ref={stageRef} className="relative h-[65dvh] min-h-96 overflow-hidden bg-surface" onWheel={(event) => { if (event.ctrlKey) { event.preventDefault(); setZoom((value) => clamp(value - event.deltaY * 0.002, 0.7, 1.75)); } }}>
          <div className="absolute inset-0 flex items-center justify-center">
            <div className="relative size-0">
              {photos.map((photo) => (
                <Button key={photo.id} data-photo-id={photo.id} variant="ghost" aria-label={`Open ${photo.title}`} aria-keyshortcuts="ArrowLeft ArrowRight ArrowUp ArrowDown Enter" onPointerDown={(event) => onPointerDown(event, photo)} onPointerMove={onPointerMove} onPointerUp={(event) => onPointerUp(event, photo)} onClick={(event) => { if (event.detail === 0) setSelected(photo); else if (skipClick.current) { event.preventDefault(); skipClick.current = false; } }} onPointerCancel={() => { dragging.current = null; }} onKeyDown={(event) => handleKeys(event, photo)} className="group absolute -top-16 -left-20 aspect-5/4 w-40 cursor-grab touch-none overflow-hidden text-start select-none active:cursor-grabbing sm:-top-20 sm:-left-24 sm:w-48">
                  <span className="relative block h-full w-full overflow-hidden rounded-sm bg-surface-2">
                    <Image src={photo.src} alt="" fill sizes="(max-width: 640px) 160px, 192px" className="object-cover transition-transform duration-(--dur-fast) group-hover:scale-105" draggable={false} />
                  </span>
                </Button>
              ))}
            </div>
          </div>
          <p className="pointer-events-none absolute inset-x-4 bottom-4 text-center text-sm text-fg-2">Drag to explore · Select a photo to open it · Arrow keys move focused photos</p>
        </div>
        <div className="flex flex-col gap-3 border-t border-line bg-page p-3 sm:flex-row sm:items-center">
          <Field className="flex-1"><FieldLabel className="sr-only" htmlFor="photo-search">Search photographs</FieldLabel>
          <Input id="photo-search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Try garden, evening or friends" /></Field>
          <span className="text-sm text-fg-2">Ctrl + scroll to zoom</span>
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
