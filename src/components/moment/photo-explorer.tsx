"use client";
import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Button } from "@astryxdesign/core/Button";
import { Icon } from "@astryxdesign/core/Icon";
import { Heading } from "@astryxdesign/core/Heading";
import { Text } from "@astryxdesign/core/Text";
import { Card } from "@astryxdesign/core/Card";
import { VStack } from "@astryxdesign/core/Stack";
import { SegmentedControl, SegmentedControlItem } from "@astryxdesign/core/SegmentedControl";
import { TextInput } from "@astryxdesign/core/TextInput";
import { Dialog } from "@astryxdesign/core/Dialog";
import { DialogHeader } from "@astryxdesign/core/Dialog";
import { Layout, LayoutContent, LayoutFooter } from "@astryxdesign/core/Layout";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import { useToast } from "@astryxdesign/core/Toast";
import { PauseIcon, PlayIcon, MagnifyingGlassPlusIcon, MagnifyingGlassMinusIcon, ArrowsPointingOutIcon, GlobeAltIcon, Squares2X2Icon, SparklesIcon, ArrowDownTrayIcon } from "@heroicons/react/24/outline";
import { photos, type Photo } from "@/lib/data";
import { downloadFile } from "@/lib/download";
type Mode = "globe" | "bubbles" | "drift";
type Point = { x: number; y: number };
const modes = [
  { id: "globe" as const, label: "Globe", icon: GlobeAltIcon, description: "A shared world of moments. Drag to turn the globe." },
  { id: "bubbles" as const, label: "Bubbles", icon: Squares2X2Icon, description: "The whole story, floating together. Drag a photograph to rearrange it." },
  { id: "drift" as const, label: "Drift", icon: SparklesIcon, description: "Let the day unfold. Drag any photograph to move it." },
];
const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));
export function PhotoExplorer() {
  const router = useRouter();
  const search = useSearchParams();
  const toast = useToast();
  const initialMode = search.get("layout");
  const [mode, setMode] = useState<Mode>(initialMode === "globe" || initialMode === "bubbles" || initialMode === "drift" ? initialMode : "globe");
  const [query, setQuery] = useState("");
  const [motion, setMotion] = useState(true);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [zoom, setZoom] = useState(1);
  const [time, setTime] = useState(0);
  const [viewport, setViewport] = useState({ width: 1000, height: 600 });
  const stage = useRef<HTMLDivElement>(null);
  const rotation = useRef<Point>({ x: -0.12, y: 0 });
  const [positions, setPositions] = useState<Record<"bubbles" | "drift", Record<string, Point>>>({ bubbles: {}, drift: {} });
  const drag = useRef<{ id: string; x: number; y: number; lastX: number; lastY: number; moved: boolean } | null>(null);
  const skip = useRef(false);
  const selected = photos.find((photo) => photo.id === search.get("photo")) ?? null;
  useEffect(() => { const media = window.matchMedia("(prefers-reduced-motion: reduce)"); const update = () => { setReducedMotion(media.matches); if (media.matches) setMotion(false); }; update(); media.addEventListener("change", update); return () => media.removeEventListener("change", update); }, []);
  useEffect(() => {
    const element = stage.current;
    if (!element) return;
    const observer = new ResizeObserver(([entry]) => setViewport({ width: entry.contentRect.width, height: entry.contentRect.height }));
    observer.observe(element);
    return () => observer.disconnect();
  }, []);
  useEffect(() => {
    if (!motion || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let frame = 0;
    let previous = 0;
    function tick(now: number) {
      if (now - previous >= 32) {
        previous = now;
        if (mode === "globe" && !drag.current) rotation.current.y += 0.0016;
        setTime(now / 1000);
      }
      frame = requestAnimationFrame(tick);
    }
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [mode, motion]);
  function open(photo: Photo) {
    const params = new URLSearchParams(search.toString());
    params.set("photo", photo.id);
    params.set("layout", mode);
    router.replace(`/gallery?${params}`, { scroll: false });
  }
  function close() {
    const params = new URLSearchParams(search.toString());
    params.delete("photo");
    router.replace(`/gallery${params.size ? `?${params}` : ""}`, { scroll: false });
  }
  function chooseMode(value: string) {
    const next = value as Mode;
    setMode(next);
    fit();
    const params = new URLSearchParams(search.toString());
    params.set("layout", next);
    router.replace(`/gallery?${params}`, { scroll: false });
  }
  function fit() {
    setZoom(1);
    rotation.current = { x: -0.12, y: 0 };
    setPositions({ bubbles: {}, drift: {} });
    setTime((value) => value + 0.001);
  }
  function position(photo: Photo, index: number, point?: Point) {
    const mobile = viewport.width < 600;
    const radius = Math.min(viewport.width, viewport.height) * (mobile ? 0.65 : 0.5);
    const golden = index * 2.399963229728653;
    if (mode === "globe") {
      const theta = golden + rotation.current.y;
      const phi = Math.acos(1 - 2 * (index + 0.5) / photos.length) + rotation.current.x;
      const depth = Math.cos(phi) * Math.sin(theta);
      return { x: radius * Math.sin(phi) * Math.cos(theta), y: radius * Math.cos(phi), scale: 0.66 + (depth + 1) * 0.3, opacity: 0.35 + (depth + 1) * 0.325, z: Math.round(100 + depth * 90) };
    }
    if (mode === "bubbles") {
      const column = index % (mobile ? 3 : 5);
      const row = Math.floor(index / (mobile ? 3 : 5));
      const base = point ?? { x: (column - (mobile ? 1 : 2)) * (mobile ? 92 : 215) + Math.sin(index * 3) * 12, y: (row - 1) * (mobile ? 90 : 170) + Math.cos(index * 2) * 15 };
      return { ...base, scale: 1, opacity: 1, z: 1 };
    }
    const base = point ?? { x: Math.sin(index * 2.7) * radius, y: Math.cos(index * 1.7) * radius * 0.65 };
    return { x: base.x + Math.sin(time * 0.32 + index) * (mobile ? 10 : 35), y: base.y + Math.cos(time * 0.28 + index) * (mobile ? 9 : 24), scale: 1, opacity: 1, z: 1 };
  }
  function down(event: React.PointerEvent<HTMLButtonElement>, photo: Photo) {
    if (event.button !== 0) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    drag.current = { id: photo.id, x: event.clientX, y: event.clientY, lastX: event.clientX, lastY: event.clientY, moved: false };
  }
  function move(event: React.PointerEvent<HTMLButtonElement>) {
    const current = drag.current;
    if (!current) return;
    const dx = event.clientX - current.lastX;
    const dy = event.clientY - current.lastY;
    current.lastX = event.clientX;
    current.lastY = event.clientY;
    if (Math.hypot(event.clientX - current.x, event.clientY - current.y) > 7) current.moved = true;
    if (!current.moved) return;
    if (mode === "globe") { rotation.current.y += dx * 0.006; rotation.current.x = clamp(rotation.current.x + dy * 0.005, -1.1, 1.1); }
    else { const target = mode === "bubbles" ? "bubbles" : "drift"; const currentPosition = position(photos.find((photo) => photo.id === current.id)!, photos.findIndex((photo) => photo.id === current.id), positions[target][current.id]); setPositions((previous) => ({ ...previous, [target]: { ...previous[target], [current.id]: { x: currentPosition.x + dx / zoom, y: currentPosition.y + dy / zoom } } })); }
    setTime((value) => value + 0.001);
  }
  function up() {
    if (drag.current?.moved) skip.current = true;
    drag.current = null;
  }
  function keyboard(event: React.KeyboardEvent<HTMLButtonElement>, photo: Photo, index: number) {
    if (event.key === "Enter" || event.key === " ") { event.preventDefault(); open(photo); return; }
    if (["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"].includes(event.key)) {
      event.preventDefault();
      const point = event.key === "ArrowLeft" ? [-12, 0] : event.key === "ArrowRight" ? [12, 0] : event.key === "ArrowUp" ? [0, -12] : [0, 12];
      if (mode === "globe") { rotation.current.y += point[0] * 0.008; rotation.current.x = clamp(rotation.current.x + point[1] * 0.008, -1.1, 1.1); }
      else { const target = mode === "bubbles" ? "bubbles" : "drift"; const base = position(photo, index, positions[target][photo.id]); setPositions((previous) => ({ ...previous, [target]: { ...previous[target], [photo.id]: { x: base.x + point[0], y: base.y + point[1] } } })); }
      setTime((value) => value + 0.001);
    }
  }
  function tilePosition(photo: Photo, index: number) {
    const point = position(photo, index, mode === "globe" ? undefined : positions[mode][photo.id]);
    return { x: Number(point.x.toFixed(3)), y: Number(point.y.toFixed(3)), scale: Number(point.scale.toFixed(6)), opacity: Number(point.opacity.toFixed(6)), z: point.z };
  }
  const filtered = photos.filter((photo) => `${photo.title} ${photo.location} ${photo.alt}`.toLowerCase().includes(query.trim().toLowerCase()));
  async function download() {
    if (!selected) return;
    try { await downloadFile(selected.src, `${selected.id}-${selected.title.toLowerCase().replaceAll(" ", "-")}.jpg`); toast({ body: "Photograph download started." }); }
    catch { toast({ body: "The photograph could not be downloaded. Try again.", type: "error" }); }
  }
  async function fullscreen() {
    try { if (document.fullscreenElement) await document.exitFullscreen(); else await stage.current?.requestFullscreen(); }
    catch { toast({ body: "Fullscreen is unavailable. Fit view remains available.", type: "error" }); }
  }
  return <VStack gap={5} className="moment-page">
    <section className="moment-hero"><div className="moment-hero-content"><VStack gap={3}><Heading level={1}>Mara & Jon</Heading><Text size="lg">The whole day, in one place. Find the photographs that feel like you.</Text></VStack><div className="moment-event-meta"><Text color="secondary">{filtered.length} photographs</Text><Text color="secondary">No account needed</Text></div></div><div className="moment-hero-image"><Image src={photos[0].src} alt="Friends celebrating together" fill sizes="(max-width: 767px) 100vw, 40vw" /></div></section>
    <Card><VStack gap={4}><div className="moment-gallery-header"><SegmentedControl value={mode} onChange={chooseMode} label="Gallery layout">{modes.map((item) => <SegmentedControlItem key={item.id} value={item.id} label={item.label} icon={<Icon icon={item.icon} size="sm" />} />)}</SegmentedControl><div className="moment-toolbar"><Button variant="secondary" icon={<Icon icon={motion ? PauseIcon : PlayIcon} />} label={motion ? "Pause" : "Play"} aria-label={motion ? "Pause motion" : "Play motion"} onClick={() => setMotion(!motion)} /><Button variant="secondary" label="Zoom out" isIconOnly icon={<Icon icon={MagnifyingGlassMinusIcon} />} aria-label="Zoom out" onClick={() => setZoom(clamp(zoom - 0.15, 0.7, 1.75))} isDisabled={zoom <= 0.7} /><Button variant="secondary" label={`${Math.round(zoom * 100)}%`} aria-label="Fit gallery to screen" onClick={fit} /><Button variant="secondary" label="Zoom in" isIconOnly icon={<Icon icon={MagnifyingGlassPlusIcon} />} aria-label="Zoom in" onClick={() => setZoom(clamp(zoom + 0.15, 0.7, 1.75))} isDisabled={zoom >= 1.75} /><Button variant="secondary" label="Enter fullscreen" isIconOnly icon={<Icon icon={ArrowsPointingOutIcon} />} aria-label="Enter fullscreen" onClick={fullscreen} /></div></div>
      <div ref={stage} data-layout={mode} className="moment-stage" aria-label={`${mode} photo layout`} onWheel={(event) => { if (event.ctrlKey) { event.preventDefault(); setZoom(clamp(zoom - event.deltaY * 0.002, 0.7, 1.75)); } }}><div className="moment-stage-center"><div className="moment-stage-scale" style={{ transform: `scale(${zoom})` }}>{filtered.length ? filtered.map((photo) => { const index = photos.indexOf(photo); const p = tilePosition(photo, index); return <button type="button" key={photo.id} data-photo-id={photo.id} data-layout={mode} aria-label={`Open ${photo.title}`} className="moment-stage-tile" style={{ transform: `translate(${p.x}px, ${p.y}px) scale(${p.scale})`, opacity: p.opacity, zIndex: p.z }} onPointerDown={(event) => down(event, photo)} onPointerMove={move} onPointerUp={up} onPointerCancel={up} onClick={(event) => { if (skip.current) { event.preventDefault(); skip.current = false; } else open(photo); }} onKeyDown={(event) => keyboard(event, photo, index)}><Image src={photo.src} alt="" fill sizes="(max-width: 767px) 88px, 192px" draggable={false} /></button>; }) : <div className="moment-stage-empty"><EmptyState title="No photographs match" description="Try garden, evening, friends or dancing." headingLevel={2} /></div>}</div></div><div className="moment-stage-hint"><Text size="sm">{modes.find((item) => item.id === mode)?.description}</Text><Text type="supporting" color="secondary">Drag to explore · Tap to open · Arrow keys to move</Text></div></div>
      <TextInput label="Search photographs" isLabelHidden placeholder="Try garden, evening or friends" value={query} onChange={setQuery} /><Text size="sm" color="secondary">Use Ctrl + scroll to zoom. {reducedMotion ? "Motion follows your reduced-motion preference." : "Pause motion any time."}</Text>
    </VStack></Card>
    <Card><VStack gap={3}><Heading level={2}>Your gallery, your choice</Heading><Text color="secondary">These are sample photographs saved with the prototype. Downloads fetch one photograph at a time. Face search is not available; no photographs are analyzed or matched to people.</Text><Link href="/">Photographer workspace →</Link></VStack></Card>
    <Dialog isOpen={selected !== null} onOpenChange={(open) => { if (!open) close(); }} width={720}><Layout header={<DialogHeader title={selected?.title ?? "Photograph"} onOpenChange={(open) => { if (!open) close(); }} />} content={<LayoutContent>{selected && <VStack gap={4}><Image src={selected.src} alt={selected.alt} width={900} height={600} style={{ width: "100%", height: "auto", borderRadius: "var(--radius-md)" }} /><Text color="secondary">{selected.location} · {selected.time} · {selected.camera}</Text></VStack>}</LayoutContent>} footer={<LayoutFooter hasDivider><Button label="Back to gallery" variant="secondary" onClick={close} /><Button label="Download photograph" icon={<Icon icon={ArrowDownTrayIcon} />} onClick={download} /></LayoutFooter>} /></Dialog>
  </VStack>;
}


