import { useEffect, useState } from 'react';
import { Banner } from '@astryxdesign/core/Banner';
import { Button } from '@astryxdesign/core/Button';
import { Card } from '@astryxdesign/core/Card';
import { EmptyState } from '@astryxdesign/core/EmptyState';
import { Heading } from '@astryxdesign/core/Heading';
import { Spinner } from '@astryxdesign/core/Spinner';
import { Text } from '@astryxdesign/core/Text';
import { HStack } from '@astryxdesign/core/HStack';
import { VStack } from '@astryxdesign/core/VStack';
import { Eye } from 'lucide-react';
import { api, fullUrl, type PublicArchive } from '../api';
import { formatDate, plural, Screen } from '../ui';
import { useData } from '../useData';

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
  return (
    <Screen
      title="2026, one moment at a time"
      subtitle="A year of photographs, and the little stories behind them"
      guest
      action={<Button label="Make your own Moment" href="/studio" />}
    >
      {data.moments.length ? <Story archive={data} /> : (
        <EmptyState
          title="The 2026 story is being written"
          description="No moments have been published yet. Check back soon."
          actions={<Button label="Create your own archive" onClick={() => location.assign('/studio')} />}
        />
      )}
    </Screen>
  );
}

function Story({ archive }: { archive: PublicArchive }) {
  const [index, setIndex] = useState(0);
  const moments = archive.moments;
  const current = moments[index];
  const [views, setViews] = useState(current?.views ?? 0);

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

  const done = index >= moments.length;
  if (done) {
    return (
      <Card>
        <VStack gap={4} padding={3}>
          <Text color="secondary">The end · {plural(archive.summary.moments, 'moment')}</Text>
          <Heading level={2}>That was my 2026.</Heading>
          <Text color="secondary">
            {plural(archive.summary.events, 'event')} and {plural(archive.summary.months.length, 'month')} of memories,
            kept in one place.
          </Text>
          <HStack gap={2} wrap="wrap">
            <Button label="Read it again" variant="primary" onClick={() => setIndex(0)} />
            <Button label="Start your own" onClick={() => location.assign('/studio')} />
          </HStack>
        </VStack>
      </Card>
    );
  }

  const moment = moments[index]!;
  return (
    <VStack gap={4}>
      <HStack hAlign="center" vAlign="center" wrap="wrap">
        <Text color="secondary">{moment.eventName} · {formatDate(moment.date)}</Text>
        <HStack gap={2} vAlign="center">
          <HStack gap={1} vAlign="center">
            <Eye size={16} aria-hidden="true" />
            <Text type="supporting" color="secondary">{views}</Text>
          </HStack>
          <Text type="supporting" color="secondary">{index + 1} of {moments.length}</Text>
        </HStack>
      </HStack>
      <img
        className="story-photo"
        src={fullUrl(moment.id)}
        width={moment.width}
        height={moment.height}
        alt={moment.story || `Moment ${index + 1} from ${moment.eventName}`}
      />
      <Card>
        <VStack gap={2} padding={2}>
          <Text type="supporting" color="secondary">What happened</Text>
          <p className="story-copy">{moment.story || 'A moment worth keeping from 2026.'}</p>
        </VStack>
      </Card>
      <HStack gap={2} hAlign="center" wrap="wrap">
        <Button label="Previous" isDisabled={index === 0} onClick={() => setIndex(i => Math.max(0, i - 1))} />
        <Button
          label={index === moments.length - 1 ? 'Finish the year' : 'Next moment'}
          variant="primary"
          onClick={() => setIndex(i => i + 1)}
        />
      </HStack>
      <Text type="supporting" color="secondary">
        {plural(archive.summary.moments, 'moment')} · {plural(archive.summary.events, 'event')} ·{' '}
        {archive.source === 'snowflake' ? 'published with Snowflake' : 'published from this Moment'}
      </Text>
    </VStack>
  );
}