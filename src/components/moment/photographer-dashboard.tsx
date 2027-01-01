"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { Badge } from "@/components/lime/ui/badge";
import { Checkbox } from "@/components/lime/ui/checkbox";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
} from "@/components/lime/ui/select";
import { Button } from "@/components/lime/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/lime/ui/dialog";
import {
  Field,
  FieldDescription,
  FieldLabel,
} from "@/components/lime/ui/field";
import { Input } from "@/components/lime/ui/input";
import { List, ListItem } from "@/components/lime/ui/list";
import { Switch } from "@/components/lime/ui/switch";
import { Icon, Close, Home, Image as ImageIcon, UserMultiple, QrCode, Box, Settings } from "@/components/lime/icon";
import { ThemeToggle } from "@/components/moment/theme-toggle";
import {
  events,
  attendees,
  photos,
  photographer,
  type MomentEvent,
} from "@/lib/data";
import { PersonAvatar } from "@/components/moment/person-avatar";
import { EventAlbum } from "@/components/moment/event-album";
import { GalleryQr } from "@/components/moment/gallery-qr";
import { PhotoUpload } from "@/components/moment/photo-upload";

const mobileLabels: Record<Section, string> = {
  overview: "Home", galleries: "Galleries", attendees: "Attendees", qr: "QR codes", storage: "Box", settings: "Settings",
};
const navigation = [
  { id: "overview", label: "Event overview", icon: Home },
  { id: "galleries", label: "Galleries", icon: ImageIcon },
  { id: "attendees", label: "Attendees", icon: UserMultiple },
  { id: "qr", label: "QR codes", icon: QrCode },
  { id: "storage", label: "Box storage", icon: Box },
] as const;
const primaryMobileNavigation = navigation.filter((item) => item.id !== "storage" && item.id !== "settings");
type Section = (typeof navigation)[number]["id"];

export function PhotographerDashboard() {
  const [section, setSection] = useState<Section>("overview");
  const [eventId, setEventId] = useState(events[0].id);
  const [eventDialog, setEventDialog] = useState(false);
  const [uploadDialog, setUploadDialog] = useState(false);
  const [mobileNav, setMobileNav] = useState(false);
  const [newEvent, setNewEvent] = useState("");
  const [createdEvents, setCreatedEvents] = useState<MomentEvent[]>([]);
  const [uploadCount, setUploadCount] = useState(0);
  const [uploadReset, setUploadReset] = useState(0);
  const [faceSearch, setFaceSearch] = useState(false);
  const [consent, setConsent] = useState(false);
  const [notice, setNotice] = useState("");
  const sidebarRef = useRef<HTMLElement>(null);
  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const mainRef = useRef<HTMLElement>(null);
  const allEvents = [...events, ...createdEvents];
  const event = allEvents.find((item) => item.id === eventId) ?? events[0];

  useEffect(() => {
    if (!mobileNav || !window.matchMedia("(max-width: 767px)").matches) return;
    const firstLink = sidebarRef.current?.querySelector<HTMLElement>("a");
    firstLink?.focus();
    function handleKeys(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setMobileNav(false);
        menuButtonRef.current?.focus();
        return;
      }
      if (event.key !== "Tab") return;
      const focusable = sidebarRef.current?.querySelectorAll<HTMLElement>(
        "a[href], button:not([disabled]), [role='combobox']",
      );
      if (!focusable?.length) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    }
    document.addEventListener("keydown", handleKeys);
    return () => document.removeEventListener("keydown", handleKeys);
  }, [mobileNav]);

  function navigate(next: Section) {
    setSection(next);
    setMobileNav(false);
    setNotice("");
    window.requestAnimationFrame(() => mainRef.current?.focus());
  }

  function addUploads(count: number) {
    setUploadCount((value) => value + count);
    setUploadDialog(false);
    setNotice(
      `${count} photo${count === 1 ? "" : "s"} added to this local preview. No files were uploaded.`,
    );
  }

  return (
    <div className="min-h-dvh bg-page text-fg md:flex">
      <aside
        ref={sidebarRef}
        className={`${mobileNav ? "flex" : "hidden"} fixed inset-y-0 left-0 z-30 w-72 flex-col gap-5 overflow-y-auto border-r border-line bg-surface p-4 md:static md:flex md:w-60`}
        aria-label="Photographer navigation"
      >
        <Link
          href="/"
          className="flex items-center gap-2 px-2 text-xl font-semibold tracking-tight"
          aria-label="Moment home"
        >
          <span
            className="size-3 rounded-full bg-accent-wash"
            aria-hidden="true"
          />
          Moment
        </Link>
        <div className="flex flex-col gap-2">
          <span className="px-2 text-xs text-fg-3">Your event</span>
          <Select
            items={Object.fromEntries(
              allEvents.map((item) => [item.id, item.title]),
            )}
            value={eventId}
            onValueChange={(value) => {
              if (value) setEventId(value);
            }}
          >
            <SelectTrigger aria-label="Your event" className="w-full" />
            <SelectContent>
              {allEvents.map((item) => (
                <SelectItem key={item.id} value={item.id}>
                  {item.title}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <nav aria-label="Event workspace">
          <ul className="flex flex-col gap-1">
            {navigation.map((item) => (
              <li key={item.id}>
                <Button
                  variant="ghost"
                  size="lg"
                  aria-current={section === item.id ? "page" : undefined}
                  onClick={() => navigate(item.id)}
                  className={`w-full justify-start ${section === item.id ? "bg-accent-wash font-semibold text-accent-line" : "text-fg-2"}`}
                >
                  <Icon icon={item.icon} size={16} />
                  {item.label}
                </Button>
              </li>
            ))}
          </ul>
        </nav>
        <Button variant="ghost" aria-label="Close navigation" className="absolute top-3 right-3 md:hidden" onClick={() => { setMobileNav(false); menuButtonRef.current?.focus(); }}><Icon icon={Close} size={20} /></Button>
        <div className="lg:hidden">
          <ThemeToggle />
        </div>
        <div className="mt-auto flex items-center gap-3 border-t border-line pt-4">
          <PersonAvatar id={photographer.id} size={40} />
          <div className="min-w-0">
            <p className="truncate text-sm font-medium">{photographer.name}</p>
            <p className="truncate text-xs text-fg-3">Photographer preview</p>
          </div>
        </div>
      </aside>

      <div className="min-w-0 flex-1">
        <header className="flex min-h-18 items-center justify-between gap-3 border-b border-line bg-page px-4 py-3 sm:px-8">
          <div className="flex min-w-0 flex-1 items-center gap-3">
            <span className="shrink-0 text-sm font-medium text-fg md:hidden">{mobileLabels[section]}</span>
            <Button
              ref={menuButtonRef}
              variant="outline"
              size="sm"
              className="md:hidden"
              aria-label="Open navigation"
              onClick={() => setMobileNav(true)}
              aria-expanded={mobileNav}
            >
              Menu
            </Button>
            <div className="hidden min-w-0 sm:block">
              <p className="truncate text-sm font-medium sm:text-base">
                {event.title}
              </p>
              <p className="hidden text-xs text-fg-3 sm:block">
                Private event workspace
              </p>
            </div>
          </div>
          <div className="flex shrink-0 items-center gap-3">
            <span className="hidden sm:inline"><ThemeToggle compact /></span>
            <Dialog
            open={uploadDialog}
            onOpenChange={(open) => {
              setUploadDialog(open);
              if (!open) setUploadReset((value) => value + 1);
            }}
          >
            <DialogTrigger render={<Button size="sm" />}>
              Add photos
            </DialogTrigger>
            <DialogContent className="max-h-[90dvh] overflow-y-auto">
              <DialogHeader>
                <DialogTitle>Add to {event.title}</DialogTitle>
                <DialogDescription>
                  Choose the photos you want to include in this event&apos;s
                  local handoff preview.
                </DialogDescription>
              </DialogHeader>
              <PhotoUpload
                key={uploadReset}
                eventName={event.title}
                onAdd={addUploads}
              />
            </DialogContent>
          </Dialog>
          </div>
        </header>
        <main ref={mainRef} tabIndex={-1} aria-label={`${event.title} workspace`} className="mx-auto flex w-full max-w-6xl flex-col gap-8 p-4 pb-28 focus-visible:rounded-panel sm:p-8 md:pb-28">
          <div aria-live="polite" className="text-sm text-success-text">
            {notice}
          </div>
          {section === "overview" && (
            <EventAlbum
              event={event}
              uploadCount={uploadCount}
              onAddPhotos={() => setUploadDialog(true)}
              onNavigate={setSection}
            />
          )}
          {section === "galleries" && (
            <section className="flex flex-col gap-6">
              <div className="flex flex-wrap items-end justify-between gap-4">
                <div>
                  <h1 className="text-2xl font-semibold">Galleries</h1>
                  <p className="mt-1 text-fg-2">
                    One considered collection for every part of the day.
                  </p>
                </div>
                <Button variant="outline" render={<Link href="/gallery" />}>
                  Open attendee view
                </Button>
              </div>
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {photos.slice(0, 6).map((photo, index) => (
                  <Link
                    href="/gallery"
                    key={photo.id}
                    className="group overflow-hidden rounded-panel border border-line bg-surface"
                  >
                    <div className="relative aspect-4/3 bg-surface-2">
                      <Image
                        src={photo.src}
                        alt={photo.alt}
                        fill
                        sizes="(max-width: 640px) 100vw, 33vw"
                        className="object-cover"
                      />
                    </div>
                    <div className="flex items-center justify-between gap-2 p-4">
                      <div>
                        <p className="font-medium">{photo.title}</p>
                        <p className="text-sm text-fg-2">{photo.location}</p>
                      </div>
                      <Badge>{index * 8 + 24}</Badge>
                    </div>
                  </Link>
                ))}
              </div>
            </section>
          )}
          {section === "attendees" && (
            <section className="flex flex-col gap-6">
              <div>
                <h1 className="text-2xl font-semibold">Attendees</h1>
                <p className="mt-1 text-fg-2">
                  A sample view of who is enjoying the gallery.
                </p>
              </div>
              <List variant="grouped">
                {attendees.map((person) => (
                  <ListItem
                    key={person.id}
                    title={person.name}
                    description={person.relation}
                    leading={<PersonAvatar id={person.id} size={40} />}
                    trailing={
                      <span className="text-sm text-fg-2">
                        {person.activity}
                      </span>
                    }
                  />
                ))}
              </List>
              <p className="text-sm text-fg-3">
                Names and download activity are fictional sample data. There is
                no attendee tracking backend.
              </p>
            </section>
          )}
          {section === "qr" && (
            <section className="flex max-w-2xl flex-col gap-6">
              <div>
                <h1 className="text-2xl font-semibold">
                  A way in, without a password
                </h1>
                <p className="mt-1 text-fg-2">
                  Print the QR code for place cards, welcome signs or the bar.
                </p>
              </div>
              <GalleryQr eventId={event.id} />
              <div className="border-t border-line pt-5">
                <h2 className="font-medium">Share carefully</h2>
                <p className="mt-1 text-sm text-fg-2">
                  Anyone with this link can open the prototype gallery. A
                  production release needs authenticated private sharing, expiry
                  and revocation.
                </p>
              </div>
            </section>
          )}
          {section === "storage" && (
            <section className="flex max-w-2xl flex-col gap-6">
              <div>
                <h1 className="text-2xl font-semibold">Box storage</h1>
                <p className="mt-1 text-fg-2">
                  See how your source photographs and guest gallery fit
                  together.
                </p>
              </div>
              <div className="rounded-panel border border-line bg-surface p-5">
                <div className="flex items-center justify-between gap-4">
                  <h2 className="font-medium">Maya Okafor Studio / Events</h2>
                  <Badge>Sample state</Badge>
                </div>
                <p className="mt-2 text-sm text-fg-2">
                  {event.storage} represented for this event · Prototype data
                  only
                </p>
                <div
                  className="mt-5 h-2 rounded-full bg-surface-3"
                  role="meter"
                  aria-label="Sample Box storage used"
                  aria-valuenow={64}
                  aria-valuemin={0}
                  aria-valuemax={100}
                >
                  <div className="h-full w-16 rounded-full bg-accent-wash" />
                </div>
                <p className="mt-2 text-sm text-fg-2">
                  64% sample storage used
                </p>
              </div>
              <p className="text-sm text-fg-2">
                Box is not connected. Do not enter Box credentials. The next
                implementation step is a server-side OAuth flow with encrypted
                tokens and explicit folder selection.
              </p>
              <Button
                variant="outline"
                className="w-fit"
                onClick={() =>
                  setNotice(
                    "Box connection requires a server-side integration and is intentionally unavailable in this prototype.",
                  )
                }
              >
                About Box connection
              </Button>
            </section>
          )}
          {section === "settings" && (
            <section className="flex max-w-2xl flex-col gap-6">
              <div>
                <h1 className="text-2xl font-semibold">Settings</h1>
                <p className="mt-1 text-fg-2">
                  Shape how guests receive their photographs.
                </p>
              </div>
              <div className="flex justify-center md:hidden">
                <ThemeToggle />
              </div>
              <List variant="grouped">
                <ListItem
                  title="Guest downloads"
                  description="Allow attendees to save original photographs"
                  trailing={
                    <Switch aria-label="Guest downloads" defaultChecked />
                  }
                />
                <ListItem
                  title="Face search"
                  description={
                    faceSearch
                      ? "Preference only; recognition is not implemented"
                      : "Off by default. No photos are analyzed."
                  }
                  trailing={
                    <Switch
                      aria-label="Face search preference"
                      checked={faceSearch}
                      onCheckedChange={(checked) => {
                        setFaceSearch(checked);
                        if (!checked) setConsent(false);
                      }}
                    />
                  }
                />
              </List>
              {faceSearch && (
                <div className="rounded-panel border border-line bg-surface p-5">
                  <h2 className="font-medium">Consent comes first</h2>
                  <p className="mt-2 text-sm text-fg-2">
                    Before enabling face search in a real product, attendees
                    must give explicit, informed consent to biometric
                    processing. They must be able to decline and still use the
                    full gallery. This prototype performs no face detection or
                    recognition.
                  </p>
                  <label className="mt-4 flex items-start gap-3 text-sm">
                    <Checkbox
                      aria-label="I understand the consent requirement"
                      checked={consent}
                      onCheckedChange={(checked) => setConsent(checked)}
                    />
                    I understand that production face search requires a
                    documented consent and deletion workflow.
                  </label>
                  <Button
                    className="mt-4"
                    variant="outline"
                    disabled={!consent}
                    onClick={() =>
                      setNotice(
                        "Preference acknowledged. Face recognition remains unavailable in this prototype.",
                      )
                    }
                  >
                    Acknowledge requirement
                  </Button>
                </div>
              )}
              <Dialog open={eventDialog} onOpenChange={setEventDialog}>
                <DialogTrigger
                  render={<Button variant="outline" className="w-fit" />}
                >
                  Create another event
                </DialogTrigger>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>A new moment</DialogTitle>
                    <DialogDescription>
                      Create a local sample event. No account or backend record
                      is created.
                    </DialogDescription>
                  </DialogHeader>
                  <Field>
                    <FieldLabel htmlFor="event-name">Event name</FieldLabel>
                    <Input
                      id="event-name"
                      value={newEvent}
                      onChange={(e) => setNewEvent(e.target.value)}
                      placeholder="Sunday in the garden"
                    />
                  </Field>
                  <DialogFooter>
                    <Button
                      variant="ghost"
                      onClick={() => setEventDialog(false)}
                    >
                      Cancel
                    </Button>
                    <Button
                      variant="solid"
                      disabled={!newEvent.trim()}
                      onClick={() => {
                        const title = newEvent.trim();
                        const id = `evt_local_${createdEvents.length + 1}`;
                        setCreatedEvents((items) => [
                          ...items,
                          {
                            id,
                            title,
                            date: "Date to be confirmed",
                            venue: "Venue to be confirmed",
                            photos: 0,
                            downloads: 0,
                            guests: 0,
                            status: "Collecting",
                            storage: "0 GB",
                          },
                        ]);
                        setEventId(id);
                        setNewEvent("");
                        setEventDialog(false);
                        setNotice(
                          "Sample event added to the event switcher. It is not saved after refresh.",
                        );
                      }}
                    >
                      Create sample event
                    </Button>
                  </DialogFooter>
                </DialogContent>
              </Dialog>
            </section>
          )}
        </main>
      </div>
      <nav aria-label="Mobile workspace" className="moment-mobile-tabs fixed inset-x-0 bottom-0 z-40 border-t border-line bg-page px-3 pt-4 pb-[max(var(--space-2),env(safe-area-inset-bottom))] md:hidden">
        <div className="moment-mobile-arc grid grid-cols-5">
          {primaryMobileNavigation.map((item) => {
            const IconComponent = item.icon;
            return <Button key={item.id} type="button" variant="ghost" aria-current={section === item.id ? "page" : undefined} onClick={() => navigate(item.id)} className={`min-w-0 flex-col gap-1 ${section === item.id ? "bg-accent-wash text-fg" : "text-fg-2 hover:bg-surface"}`}>
              <Icon icon={IconComponent} size={20} />
              <span className="w-full truncate">{mobileLabels[item.id]}</span>
            </Button>;
          })}
          <Button type="button" variant="ghost" aria-current={mobileNav || section === "storage" || section === "settings" ? "page" : undefined} aria-label="More navigation" aria-expanded={mobileNav} onClick={() => { setMobileNav(true); }} className={`min-w-0 flex-col gap-1 ${mobileNav || section === "storage" || section === "settings" ? "bg-accent-wash text-fg" : "text-fg-2 hover:bg-surface"}`}>
            <Icon icon={Settings} size={20} />
            <span className="w-full truncate">More</span>
          </Button>
        </div>
      </nav>
    </div>
  );
}
