import { useState } from 'react';
import { SegmentedControl, SegmentedControlItem } from '@astryxdesign/core/SegmentedControl';
import { Banner } from '@astryxdesign/core/Banner';
import { Spinner } from '@astryxdesign/core/Spinner';
import { EmptyState } from '@astryxdesign/core/EmptyState';
import { Button } from '@astryxdesign/core/Button';
import { Card } from '@astryxdesign/core/Card';
import { TextInput } from '@astryxdesign/core/TextInput';
import { Text } from '@astryxdesign/core/Text';
import { VStack } from '@astryxdesign/core/VStack';
import { api, type Photo } from '../api';
import { Gallery } from '../Gallery';
import { plural, Screen } from '../ui';
import { useData } from '../useData';

export function Archive() {
  const [year, setYear] = useState('2026');
  const [passcode, setPasscode] = useState('');
  const [publishing, setPublishing] = useState(false);
  const [published, setPublished] = useState('');
  const [failed, setFailed] = useState('');
  const { data, error, reload } = useData<Photo[]>(`/archive/${year}`);
  const events = new Set(data?.map(p => p.eventName)).size;

  async function publish() {
    setPublishing(true);
    setFailed('');
    try {
      const result = await api<{ count: number; snowflake: boolean }>('/public-archive/2026/publish', {
        method: 'POST', json: { passcode },
      });
      setPublished(`${plural(result.count, 'moment')} published ${result.snowflake ? 'to Snowflake' : 'locally'}.`);
      setPasscode('');
    } catch (e) {
      setFailed((e as Error).message);
    } finally {
      setPublishing(false);
    }
  }

  return (
    <Screen title={`My ${year} Archive`} back={{ href: '/studio', label: 'Events' }}
      subtitle={data?.length ? `${plural(data.length, 'photo')} from ${plural(events, 'event')}` : undefined}>
      <SegmentedControl label="Year" value={year} onChange={setYear} layout="fill">
        <SegmentedControlItem value="2026" label="2026" />
        <SegmentedControlItem value="2027" label="2027" />
      </SegmentedControl>

      {year === '2026' && (
        <Card>
          <VStack gap={3}>
            <Text weight="semibold" size="lg">Publish the public 2026 story</Text>
            <Text color="secondary">
              Turn this year’s photos and their stories into the read-only archive anyone can visit.
            </Text>
            <TextInput label="Publishing passcode" type="password" value={passcode}
              onChange={setPasscode} onEnter={() => void publish()} />
            {failed && <Banner status="error" title={failed} />}
            {published && <Banner status="success" title={published} />}
            <Button label={publishing ? 'Publishing…' : 'Publish my 2026 story'}
              variant="primary" size="lg" width="100%" isDisabled={publishing || !passcode}
              clickAction={() => void publish()} />
            <Button label="Open public story" href="/2026" />
          </VStack>
        </Card>
      )}

      {error && <Banner status="error" title={error} />}
      {!data && !error && <Spinner />}
      {data?.length === 0 && <EmptyState title={`Nothing from ${year} yet`} description={`Create an event dated ${year} and add photos.`} />}
      {!!data?.length && (
        <Gallery
          photos={data}
          onStorySave={async (photo, story) => {
            await api(`/photos/${photo.id}`, { method: 'PATCH', json: { story } });
            await reload();
          }}
        />
      )}
    </Screen>
  );
}