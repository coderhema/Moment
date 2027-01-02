import { useEffect, useState } from 'react';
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
  const [warning, setWarning] = useState('');
  const [failed, setFailed] = useState('');
  const [publishingEnabled, setPublishingEnabled] = useState(true);
  const { data, error, reload } = useData<Photo[]>(`/archive/${year}`);
  const { data: config } = useData<{ ai: boolean }>('/config');
  const events = new Set(data?.map(p => p.eventName)).size;

  useEffect(() => {
    void api<{ publishing: boolean }>('/config')
      .then(config => setPublishingEnabled(config.publishing))
      .catch(() => setPublishingEnabled(true));
  }, []);

  async function publish() {
    if (!data?.length) return;
    if (!confirm(`Replace the public /2026 story with ${plural(data.length, 'moment')} from this browser?`)) return;
    setPublishing(true);
    setFailed('');
    setWarning('');
    setPublished('');
    try {
      const result = await api<{ count: number; snowflake: boolean; warning?: string }>('/public-archive/2026/publish', {
        method: 'POST', json: { passcode },
      });
      setPublished(`${plural(result.count, 'moment')} published ${result.snowflake ? 'to Snowflake' : 'locally'}.`);
      setWarning(result.warning ?? '');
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
              Replace the public story with this browser’s 2026 moments. Republish after adding photos or editing stories.
            </Text>
            {!publishingEnabled && <Banner status="info" title="Publishing is not enabled on this deployment." />}
            <TextInput label="Publishing passcode" type="password" value={passcode}
              onChange={setPasscode} onEnter={() => void publish()} isDisabled={!publishingEnabled} />
            <Text type="supporting" color="secondary">
              This owner passcode is separate from the optional studio passcode used to create events.
            </Text>
            {failed && <Banner status="error" title={failed} />}
            {warning && <Banner status="warning" title={warning} />}
            {published && <Banner status="success" title={published} />}
            <Button label={publishing ? 'Publishing…' : 'Publish my 2026 story'}
              variant="primary" size="lg" width="100%"
              isDisabled={publishing || !passcode || !data?.length || !publishingEnabled}
              clickAction={() => void publish()} />
            <Button label="Open public story" href="/2026" />
          </VStack>
        </Card>
      )}

      {error && (
        <VStack gap={2}>
          <Banner status="error" title={error} />
          <Button label="Try again" onClick={() => void reload()} />
        </VStack>
      )}
      {!data && !error && <Spinner />}
      {data?.length === 0 && <EmptyState title={`Nothing from ${year} yet`} description={`Create an event dated ${year} and add photos.`} />}
      {!!data?.length && (
        <Gallery
          photos={data}
          onStorySave={async (photo, story, date) => {
            await api(`/photos/${photo.id}`, { method: 'PATCH', json: { story, date } });
            await reload();
          }}
          onDraftStory={config?.ai ? async (photo, currentStory) => {
            const result = await api<{ story: string }>(`/photos/${photo.id}/story-draft`, {
              method: 'POST', json: { currentStory },
            });
            return result.story;
          } : undefined}
        />
      )}
    </Screen>
  );
}