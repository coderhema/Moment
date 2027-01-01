"use client";
import { useSyncExternalStore } from "react";
import { usePathname } from "next/navigation";
import { Theme } from "@astryxdesign/core/theme";
import { AppShell } from "@astryxdesign/core/AppShell";
import { SideNav, SideNavItem, SideNavSection, SideNavHeading } from "@astryxdesign/core/SideNav";
import { TopNav } from "@astryxdesign/core/TopNav";
import { Icon } from "@astryxdesign/core/Icon";
import { Selector } from "@astryxdesign/core/Selector";
import { momentTheme } from "@/themes/moment/momentTheme";
import { Squares2X2Icon, PhotoIcon, UserGroupIcon, QrCodeIcon, CloudIcon, Cog6ToothIcon, SunIcon, MoonIcon, PlusIcon, CameraIcon } from "@heroicons/react/24/outline";
import { PetalsAvatar } from "@winkfold/avatars/petals";
import { photographer } from "@/lib/data";
const navigation = [
  { href: "/", label: "Event overview", icon: Squares2X2Icon },
  { href: "/galleries", label: "Galleries", icon: PhotoIcon },
  { href: "/attendees", label: "Attendees", icon: UserGroupIcon },
  { href: "/sharing", label: "QR codes", icon: QrCodeIcon },
  { href: "/storage", label: "Box storage", icon: CloudIcon },
  { href: "/settings", label: "Settings", icon: Cog6ToothIcon },
];
type ThemeMode = "light" | "dark" | "system";
const emptySubscribe = () => () => {};
function subscribeToTheme(callback: () => void) {
  const update = (event: StorageEvent) => { if (event.key === "moment-theme") callback(); };
  window.addEventListener("storage", update);
  return () => window.removeEventListener("storage", update);
}
function getTheme(): ThemeMode {
  const saved = window.localStorage.getItem("moment-theme");
  return saved === "light" || saved === "dark" ? saved : "system";
}
export function MomentShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const mounted = useSyncExternalStore(emptySubscribe, () => true, () => false);
  const mode = useSyncExternalStore(subscribeToTheme, getTheme, () => "system" as ThemeMode);
  const choose = (next: string) => { if (next !== "light" && next !== "dark" && next !== "system") return; window.localStorage.setItem("moment-theme", next); window.dispatchEvent(new StorageEvent("storage", { key: "moment-theme", newValue: next })); };
  const selected = (href: string) => href === "/" ? pathname === "/" : pathname.startsWith(href);
  if (!mounted) return <Theme theme={momentTheme} mode="system"><main>{children}</main></Theme>;
  if (pathname === "/gallery") return <Theme theme={momentTheme} mode={mode}><div className="moment-gallery-theme"><ThemeChoice mode={mode} onChange={choose} /></div><main>{children}</main></Theme>;
  return <Theme theme={momentTheme} mode={mode}><AppShell
    contentPadding={6}
    sideNav={<SideNav><SideNavHeading heading="Moment" headingHref="/" icon={<Icon icon={CameraIcon} />} subheading="For the moments that matter" /><SideNavSection title="Workspace">{navigation.slice(0, 4).map((item) => <SideNavItem key={item.href} href={item.href} label={item.label} icon={<Icon icon={item.icon} />} isSelected={selected(item.href)} />)}</SideNavSection><SideNavSection title="Studio">{navigation.slice(4).map((item) => <SideNavItem key={item.href} href={item.href} label={item.label} icon={<Icon icon={item.icon} />} isSelected={selected(item.href)} />)}</SideNavSection><SideNavItem href="/#upload" label="Add photographs" icon={<Icon icon={PlusIcon} />} /></SideNav>}
    topNav={<TopNav heading="Photographer workspace" endContent={<><div className="moment-user"><PetalsAvatar name={photographer.id} size={36} motion="hover" interactive /><span>{photographer.name}<small>{photographer.studio}</small></span></div><ThemeChoice mode={mode} onChange={choose} /></>} />}
    mobileNav={{ breakpoint: "md", defaultIsMobile: true }}
  >{children}</AppShell></Theme>;
}
function ThemeChoice({ mode, onChange }: { mode: ThemeMode; onChange: (value: string) => void }) { return <div className="moment-theme-choice"><Icon icon={mode === "dark" ? MoonIcon : SunIcon} /><Selector label="Color theme" isLabelHidden value={mode} onChange={onChange} options={[{ value: "light", label: "Light" }, { value: "dark", label: "Dark" }, { value: "system", label: "System" }]} size="sm" width={140} /></div>; }

