import { useEffect, useRef, type ReactNode } from 'react';
import { createLight } from '../landing/gl/light';
import { VStack } from '@astryxdesign/core/VStack';
import { Center } from '@astryxdesign/core/Center';
import { PetalsAvatar } from '@winkfold/avatars/petals';

/** The warm light from the landing page's first panel, drawn by the same shader. */
function Light() {
  const host = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const light = createLight(host.current!);
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    let frame = 0;
    const draw = (now: number) => {
      light.draw(now / 1000, 0.5, 0.2);
      if (!still) frame = requestAnimationFrame(draw);
    };
    frame = requestAnimationFrame(draw);
    return () => {
      cancelAnimationFrame(frame);
      light.dispose();
    };
  }, []);
  return <div ref={host} className="light" aria-hidden="true" />;
}

const TABS = [
  { href: '/studio', label: 'Events' },
  { href: '/archive', label: 'Archive' },
  { href: '/', label: 'Website' },
];

/** A lit panel with a large title, one centred column, and the dock for photographers. */
export function Screen({ title, subtitle, back, avatar = 'Moment', action, guest, children }: {
  title: string; subtitle?: string; back?: { href: string; label: string };
  avatar?: string; action?: ReactNode; guest?: boolean; children: ReactNode;
}) {
  return (
    <Center axis="horizontal">
      <VStack as="main" gap={5} padding={3} width="100%" maxWidth={640} className={guest ? '' : 'with-dock'}>
        <header className="hero">
          <Light />
          {back && <a className="back" href={back.href}>‹ {back.label}</a>}
          <PetalsAvatar name={avatar} size={56} interactive />
          <h1>{title}</h1>
          {subtitle && <p>{subtitle}</p>}
        </header>
        {action}
        {children}
      </VStack>
      {!guest && (
        <nav className="dock" aria-label="Main">
          {TABS.map(t => {
            const active = location.pathname === t.href || (t.href === '/studio' && location.pathname.startsWith('/events/'));
            return <a key={t.href} href={t.href} aria-current={active ? 'page' : undefined}>{t.label}</a>;
          })}
        </nav>
      )}
    </Center>
  );
}

export const formatDate = (date: string) =>
  new Date(`${date}T12:00:00`).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' });

export const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`;
