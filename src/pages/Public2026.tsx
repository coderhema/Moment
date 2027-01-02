import { useEffect, useState } from 'react';
import { Banner } from '@astryxdesign/core/Banner';
import { Button } from '@astryxdesign/core/Button';
import { EmptyState } from '@astryxdesign/core/EmptyState';
import { Spinner } from '@astryxdesign/core/Spinner';
import { VStack } from '@astryxdesign/core/VStack';
import { Eye, MapPin, X } from 'lucide-react';
import { api, fullUrl, type PublicArchive, type PublicMoment } from '../api';
import { formatDate, plural, Screen } from '../ui';
import { useData } from '../useData';
import { Mark } from '../../landing/scenes/Mark';
import { MomentGlobe } from '../MomentGlobe';

export function Public2026() {
  const { data, error, reload } = useData<PublicArchive>('/public/2026');
  if (!data) {
    return (
      <Screen title="My 2026" guest>
        {error ? (
          <VStack gap={3}>
            <Banner status="error" title={error} />
            <Button label="Try again" onClick={() => void reload()} />
          </VStack>
        ) : <Spinner />}
      </Screen>
    );
  }
  if (!data.moments.length) {
    return (
      <Screen
        title="2026, one moment at a time"
        subtitle="A year of photographs, and the little stories behind them"
        guest
        action={<Button label="Make your own Moment" href="/studio" />}
      >
        <EmptyState
          title="The 2026 story is being written"
          description="No moments have been published yet. Check back soon."
          actions={<Button label="Create your own archive" onClick={() => location.assign('/studio')} />}
        />
      </Screen>
    );
  }
  return <MomentStory archive={data} />;
}

function MomentStory({ archive }: { archive: PublicArchive }) {
  const moments = archive.moments;
  const [index, setIndex] = useState(0);
  const [zoomed, setZoomed] = useState(false);
  const current = moments[index] as PublicMoment | undefined;
  const [views, setViews] = useState(current?.views ?? 0);
  const done = index >= moments.length;
  const globeIndex = Math.min(index, moments.length - 1);

  useEffect(() => {
    if (!current) return;
    setViews(current.views ?? 0);
    const key = `moment.viewed.${current.id}`;
    let live = true;
    try {
      if (localStorage.getItem(key)) return;
    } catch {}
    void api<{ views: number }>(`/public/photos/${current.id}/view`, { method: 'POST' })
      .then(result => {
        if (!live) return;
        setViews(result.views);
        try { localStorage.setItem(key, '1'); } catch {}
      })
      .catch(() => {});
    return () => { live = false; };
  }, [current?.id]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setZoomed(false);
      if (event.key === 'ArrowRight') setIndex(i => Math.min(i + 1, moments.length));
      if (event.key === 'ArrowLeft') setIndex(i => Math.max(i - 1, 0));
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [moments.length]);

  const progress = done ? 100 : ((index + 1) / moments.length) * 100;

  return (
    <main className="moment-story">
      <div className="moment-progress"><span style={{ width: `${progress}%` }} /></div>
      <header className="moment-topbar">
        <a className="moment-brand" href="/" aria-label="Moment home">
          <Mark />
          <span>Moment · 2026</span>
        </a>
        <span className="moment-count">{done ? 'The end' : `${index + 1} / ${moments.length}`}</span>
        <a className="moment-exit" href="/studio">Make your own</a>
      </header>

      <MomentGlobe moments={moments} index={globeIndex} onIndex={setIndex} onOpen={() => setZoomed(true)} />

      {done ? (
        <section className="moment-caption moment-end" aria-live="polite">
          <p className="moment-kicker">The end · {plural(archive.summary.moments, 'moment')}</p>
          <h2>That was my 2026.</h2>
          <p>
            {plural(archive.summary.events, 'event')} and {plural(archive.summary.months.length, 'month')} of memories,
            kept in one place.
          </p>
          <div className="moment-controls">
            <button type="button" className="moment-button secondary" onClick={() => setIndex(0)}>Read it again</button>
            <a className="moment-button primary" href="/studio">Start your own</a>
          </div>
        </section>
      ) : current && (
        <section key={current.id} className="moment-caption" aria-live="polite">
          <div className="moment-meta">
            <span>{current.eventName} · {formatDate(current.date)}</span>
            <span className="moment-location"><MapPin size={14} aria-hidden="true" />{current.location?.trim() || 'Nigeria'}</span>
            <span className="moment-views"><Eye size={15} aria-hidden="true" />{views}</span>
          </div>
          <p className="moment-story-copy">{current.story || 'A moment worth keeping from 2026.'}</p>
          <div className="moment-controls">
            <button type="button" className="moment-button secondary" onClick={() => setIndex(i => Math.max(0, i - 1))} disabled={index === 0}>
              Previous
            </button>
            <button type="button" className="moment-button primary" onClick={() => setIndex(i => Math.min(i + 1, moments.length))}>
              {index === moments.length - 1 ? 'Finish the year' : 'Next moment'} <span aria-hidden="true">→</span>
            </button>
          </div>
        </section>
      )}

      {zoomed && current && (
        <div className="moment-lightbox" role="dialog" aria-modal="true" aria-label="Moment photo" onClick={() => setZoomed(false)}>
          <button type="button" className="moment-lightbox-close" aria-label="Close photo" onClick={() => setZoomed(false)}>
            <X size={22} />
          </button>
          <figure onClick={event => event.stopPropagation()}>
            <img src={fullUrl(current.id)} alt={current.story || `Moment from ${current.eventName}`} />
            <figcaption>
              <span className="moment-location"><MapPin size={15} aria-hidden="true" />{current.location?.trim() || 'Nigeria'}</span>
              <span>{current.eventName} · {formatDate(current.date)}</span>
            </figcaption>
          </figure>
        </div>
      )}
    </main>
  );
}