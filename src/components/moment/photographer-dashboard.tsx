"use client";
import { useState, useSyncExternalStore } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { Button } from "@astryxdesign/core/Button";
import { Card } from "@astryxdesign/core/Card";
import { Grid } from "@astryxdesign/core/Grid";
import { Heading } from "@astryxdesign/core/Heading";
import { Text } from "@astryxdesign/core/Text";
import { VStack, HStack } from "@astryxdesign/core/Stack";
import { Badge } from "@astryxdesign/core/Badge";
import { Banner } from "@astryxdesign/core/Banner";
import { List, ListItem } from "@astryxdesign/core/List";
import { ProgressBar } from "@astryxdesign/core/ProgressBar";
import { Selector } from "@astryxdesign/core/Selector";
import { TextInput } from "@astryxdesign/core/TextInput";
import { Switch } from "@astryxdesign/core/Switch";
import { Icon } from "@astryxdesign/core/Icon";
import { useToast } from "@astryxdesign/core/Toast";
import { PhotoIcon, ArrowUpTrayIcon, QrCodeIcon, CameraIcon, CloudIcon, PlusIcon, CalendarDaysIcon, MapPinIcon } from "@heroicons/react/24/outline";
import { PetalsAvatar } from "@winkfold/avatars/petals";
import { events, photos, attendees, type MomentEvent } from "@/lib/data";
const eventStorageKey = "moment-local-events";
const emptySubscribe = () => () => {};
function subscribeToEvents(callback: () => void) {
  const update = (event: StorageEvent) => { if (event.key === eventStorageKey || event.key === "moment-current-event") callback(); };
  window.addEventListener("storage", update);
  return () => window.removeEventListener("storage", update);
}
function getLocalEvents() {
  try { const stored: unknown = JSON.parse(window.localStorage.getItem(eventStorageKey) ?? "[]"); return Array.isArray(stored) ? stored.filter(isMomentEvent).filter((event) => event.id.startsWith("local-")) : []; }
  catch { return []; }
}
function getCurrentEvent() {
  const saved = window.localStorage.getItem("moment-current-event");
  const requested = new URLSearchParams(window.location.search).get("event");
  return [...events, ...getLocalEvents()].some((event) => event.id === saved) ? saved! : [...events, ...getLocalEvents()].some((event) => event.id === requested) ? requested! : events[0].id;
}
function isMomentEvent(value: unknown): value is MomentEvent {
  return typeof value === "object" && value !== null && typeof (value as MomentEvent).id === "string" && typeof (value as MomentEvent).title === "string" && typeof (value as MomentEvent).date === "string" && typeof (value as MomentEvent).venue === "string" && typeof (value as MomentEvent).photos === "number" && typeof (value as MomentEvent).downloads === "number" && typeof (value as MomentEvent).guests === "number" && ((value as MomentEvent).status === "Collecting" || (value as MomentEvent).status === "Delivered") && typeof (value as MomentEvent).storage === "string";
}
import { PhotoUpload } from "./photo-upload";
import { GalleryQr } from "./gallery-qr";
export type WorkspaceView = "overview" | "galleries" | "attendees" | "sharing" | "storage" | "settings";
export function PhotographerDashboard({ view = "overview" }: { view?: WorkspaceView }) {
  const mounted = useSyncExternalStore(emptySubscribe, () => true, () => false);
  const localEvents = useSyncExternalStore(subscribeToEvents, getLocalEvents, () => [] as MomentEvent[]);
  const eventId = useSyncExternalStore(subscribeToEvents, getCurrentEvent, () => events[0].id);
  const workspaceEvents = [...events, ...localEvents];
  const [localCount, setLocalCount] = useState(0);
  const router = useRouter();
  const [faceConsent, setFaceConsent] = useState(false);
  const [guestDownloads, setGuestDownloads] = useState(true);
  const [email, setEmail] = useState("studio@example.test");
  const toast = useToast();
  const current = workspaceEvents.find((event) => event.id === eventId) ?? events[0];
  const titles: Record<WorkspaceView, string> = { overview: "Event overview", galleries: "Your galleries", attendees: "Attendees", sharing: "Share the moment", storage: "Box storage", settings: "Workspace settings" };
  if (!mounted) return <VStack gap={4} className="moment-page"><Heading level={1}>{titles[view]}</Heading><Text color="secondary">Opening your local workspace…</Text></VStack>;
  return <VStack gap={6} className="moment-page">
    <VStack gap={4}><HStack justify="between" align="center" wrap="wrap" gap={4}><VStack gap={2}><Heading level={1}>{titles[view]}</Heading><Text color="secondary">A private home for every photograph, from your camera to their camera roll.</Text></VStack><Button label="Add photographs" variant="primary" icon={<Icon icon={ArrowUpTrayIcon} />} href="/#upload" /></HStack><Selector label="Current event" value={eventId} onChange={(value) => { window.localStorage.setItem("moment-current-event", value); window.dispatchEvent(new StorageEvent("storage", { key: "moment-current-event", newValue: value })); router.replace(`/?event=${encodeURIComponent(value)}`); }} isLabelHidden options={workspaceEvents.map((event) => ({ value: event.id, label: `${event.title} · ${event.date}` }))} /></VStack>
    {view === "overview" && <>
      <section className="moment-hero"><div className="moment-hero-content"><HStack gap={3} wrap="wrap"><Badge label="Sample event" /><Badge label={current.status} variant="success" /></HStack><Heading level={2}>{current.title}</Heading><div className="moment-event-meta"><Text><Icon icon={CalendarDaysIcon} size="sm" /> {current.date}</Text><Text><Icon icon={MapPinIcon} size="sm" /> {current.venue}</Text></div><div className="moment-toolbar"><Button label="Open attendee gallery" href="/gallery" variant="primary" icon={<Icon icon={PhotoIcon} />} /><Button label="Share gallery" href="/sharing" variant="secondary" icon={<Icon icon={QrCodeIcon} />} /></div></div><div className="moment-hero-image"><Image src={photos[0].src} alt={photos[0].alt} fill sizes="(max-width: 767px) 100vw, 40vw" /></div></section>
      <Grid columns={{ minWidth: 200, max: 4 }} gap={4}><Card><div className="moment-metric"><Text type="supporting">Photographs</Text><Heading level={2}>{current.photos + localCount}</Heading><Text color="secondary">{localCount} added locally this session</Text></div></Card><Card><div className="moment-metric"><Text type="supporting">Sample downloads</Text><Heading level={2}>{current.downloads}</Heading><Text color="secondary">Illustrative event activity</Text></div></Card><Card><div className="moment-metric"><Text type="supporting">Invited guests</Text><Heading level={2}>{current.guests}</Heading><Text color="secondary">No live guest tracking</Text></div></Card><Card><div className="moment-metric"><Text type="supporting">Sample Box usage</Text><Heading level={2}>{current.storage}</Heading><Text color="secondary">Not connected to Box</Text></div></Card></Grid>
      <Grid columns={{ minWidth: 320, max: 2 }} gap={5}><Card><VStack gap={4}><HStack justify="between" align="center"><Heading level={3}>Recent delivery</Heading><Badge label="Local preview" /></HStack><List><ListItem label="Gallery prepared" description="684 sample photographs · Today, 9:42 am" startContent={<Icon icon={PhotoIcon} />} /><ListItem label="QR sharing ready" description="Copy or download a working gallery code" startContent={<Icon icon={QrCodeIcon} />} /><ListItem label="Box connection not configured" description="Connect a real account only when a backend is available" startContent={<Icon icon={CloudIcon} />} /></List></VStack></Card><Card><VStack gap={4}><Heading level={3}>Your next moment</Heading><Text color="secondary">Set up another event with a clear gallery name and delivery date. This creates a local sample, not a photographer account.</Text><NewEvent onCreate={(name) => { const event = { id: `local-${Date.now()}`, title: name, date: "Date to be planned", venue: "Venue to be planned", photos: 0, downloads: 0, guests: 0, status: "Collecting" as const, storage: "0 GB" }; const next = [...localEvents, event]; try { window.localStorage.setItem(eventStorageKey, JSON.stringify(next)); window.localStorage.setItem("moment-current-event", event.id); window.dispatchEvent(new StorageEvent("storage", { key: eventStorageKey, newValue: JSON.stringify(next) })); window.dispatchEvent(new StorageEvent("storage", { key: "moment-current-event", newValue: event.id })); } catch { toast({ body: `${name} could not be saved; browser storage is unavailable.` }); return; } router.replace(`/?event=${event.id}`); }} /></VStack></Card></Grid>
    </>}
    {view === "galleries" && <Grid columns={{ minWidth: 260, max: 3 }} gap={5}>{events.map((event, index) => <Card key={event.id}><div className="moment-gallery-card"><Image src={photos[index * 3].src} alt={photos[index * 3].alt} width={600} height={400} className="moment-gallery-cover" /><HStack justify="between" align="center"><Heading level={3}>{event.title}</Heading><Badge label={event.status} /></HStack><Text color="secondary">{event.photos} sample photographs · {event.date}</Text><Button label={index === 0 ? "Open gallery" : "Select event"} href={index === 0 ? "/gallery" : `/?event=${event.id}`} variant={index === 0 ? "primary" : "secondary"} /></div></Card>)}</Grid>}
    {view === "attendees" && <Card><VStack gap={4}><Banner status="info" title="Sample attendee activity" description="Names, avatars and download counts are fictional prototype data. No attendee activity is being tracked." /><List>{attendees.map((attendee) => <ListItem key={attendee.id} label={attendee.name} description={`${attendee.relation} · ${attendee.activity}`} startContent={<PetalsAvatar name={attendee.id} size={40} motion="hover" interactive />} />)}</List><Text color="secondary">A stable Petals avatar is generated from each sample attendee ID.</Text></VStack></Card>}
    {view === "sharing" && <Grid columns={{ minWidth: 300, max: 2 }} gap={5}><GalleryQr /><Card><VStack gap={4}><Heading level={2}>Private by design</Heading><Text color="secondary">The event gallery is represented with local sample photographs. Production access controls, expiring links and Box permissions need a real backend integration.</Text><List><ListItem label="No attendee account required" description="Scan, browse and download in the prototype" /><ListItem label="No face recognition" description="Photographs are never analyzed for identity" /><ListItem label="You choose the destination" description="Use NEXT_PUBLIC_MOMENT_BASE_URL when a real gallery is deployed" /></List></VStack></Card></Grid>}
    {view === "storage" && <Card><VStack gap={5}><Banner status="info" title="Box is not connected" description="This prototype does not request credentials, create folders or upload files. The storage figures below are sample data." /><HStack gap={4} align="center"><Icon icon={CloudIcon} size="lg" /><VStack gap={2}><Heading level={2}>Maya Okafor Studio</Heading><Text className="moment-storage-path">/Moment/Mara & Jon/Photographs</Text></VStack></HStack><VStack gap={2}><HStack justify="between"><Text>18.4 GB of 100 GB</Text><Text color="secondary">Sample usage</Text></HStack><ProgressBar value={18.4} label="Sample Box storage usage" /></VStack><Button label="Open upload preparation" href="/#upload" variant="secondary" /></VStack></Card>}
    {view === "settings" && <VStack gap={5}><Card><VStack gap={4}><Heading level={2}>Delivery preferences</Heading><div className="moment-settings"><VStack gap={2}><Text weight="medium">Allow guest downloads</Text><Text color="secondary">Let guests save one photograph at a time.</Text></VStack><Switch label="Allow guest downloads" value={guestDownloads} onChange={setGuestDownloads} /></div><TextInput label="Studio notification email" type="email" value={email} onChange={setEmail} description="Prototype field only; no email is sent." /><Button label="Save local preferences" onClick={() => toast({ body: "Preferences are represented locally; no account settings were changed." })} /></VStack></Card><Card><VStack gap={4}><Heading level={2}>Optional face search</Heading><Banner status="warning" title="Disabled by default" description="A production feature would require explicit guest consent and a separately implemented recognition service. This prototype never analyzes faces." /><div className="moment-settings"><Text>I understand that face search would require explicit attendee consent.</Text><Switch label="Acknowledge face-search consent requirement" value={faceConsent} onChange={setFaceConsent} /></div><Button label="Face search unavailable in prototype" isDisabled tooltip="No face recognition is implemented." /></VStack></Card></VStack>}
    {view === "overview" && <Card id="upload"><VStack gap={4}><HStack gap={3}><Icon icon={CameraIcon} size="lg" /><VStack gap={2}><Heading level={2}>Make the handoff feel effortless</Heading><Text color="secondary">Prepare the next set of photographs for {current.title}.</Text></VStack></HStack><PhotoUpload onChange={setLocalCount} /></VStack></Card>}
    <Banner status="info" title="Prototype workspace" description="All events, attendees and storage figures are sample data. Local events and file selection stay in this browser; no Box, authentication or upload service is connected." />
  </VStack>;
}
function NewEvent({ onCreate }: { onCreate: (name: string) => void }) {
  const [name, setName] = useState("");
  const [error, setError] = useState("");
  return <VStack gap={3}><TextInput label="New event name" value={name} onChange={(value) => { setName(value); setError(""); }} placeholder="e.g. Summer in the city" isRequired status={error ? { type: "error", message: error } : undefined} /><Button label="Create local event" icon={<Icon icon={PlusIcon} />} onClick={() => { if (!name.trim()) { setError("Give this event a name before continuing."); return; } onCreate(name.trim()); setName(""); }} /></VStack>;
}


