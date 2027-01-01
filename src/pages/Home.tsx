import { useState } from 'react';
import { VStack } from '@astryxdesign/core/VStack';
import { Card } from '@astryxdesign/core/Card';
import { TextInput } from '@astryxdesign/core/TextInput';
import { Button } from '@astryxdesign/core/Button';
import { Banner } from '@astryxdesign/core/Banner';
import { Spinner } from '@astryxdesign/core/Spinner';
import { EmptyState } from '@astryxdesign/core/EmptyState';
import { Text } from '@astryxdesign/core/Text';
import { api, type EventSummary } from '../api';
import { formatDate, plural, Screen } from '../ui';
import { useData } from '../useData';

const today = () => {
  const d = new Date();
  return new Date(d.getTime() - d.getTimezoneOffset() * 60_000).toISOString().slice(0, 10);
};

export function Home({ needsPasscode }: { needsPasscode: boolean }) {
  const { data: events, error } = useData<EventSummary[]>('/events');
  const [name, setName] = useState('');
  const [date, setDate] = useState(today);
  const [passcode, setPasscode] = useState('');
  const [failed, setFailed] = useState('');

  async function create() {
    if (!name.trim()) return setFailed('Give the event a name');
    try {
      const { id } = await api<{ id: string }>('/events', { method: 'POST', json: { name, date, passcode } });
      location.assign(`/events/${id}`);
    } catch (e) {
      setFailed((e as Error).message);
    }
  }

  return (
    <Screen title="Moment" subtitle="Event photos, handed over with a QR code">
      <Card>
        <VStack gap={3}>
          <TextInput label="Event name" value={name} onChange={setName} onEnter={create} placeholder="Ada and Tobi's wedding" />
          <label className="date">
            <Text type="label">Date</Text>
            <input type="date" value={date} onChange={e => setDate(e.target.value)} />
          </label>
          {needsPasscode && <TextInput label="Studio passcode" type="password" value={passcode} onChange={setPasscode} />}
          {failed && <Banner status="error" title={failed} />}
          <Button label="Create event" variant="primary" size="lg" width="100%" clickAction={create} />
        </VStack>
      </Card>

      <Button label="My 2026 Archive" size="lg" href="/archive" />
      <Button label="Read the public 2026 story" size="lg" href="/2026" />
      <h2 className="section-title">Your events</h2>

      {error && <Banner status="error" title={error} />}
      {!events && !error && <Spinner />}
      {events?.length === 0 && <EmptyState title="No events yet" description="Create one above, then add your guests." />}
      {events?.map(e => (
        <a key={e.id} className="row" href={`/events/${e.id}`}>
          <Card>
            <VStack>
              <Text weight="semibold" size="lg">{e.name}</Text>
              <Text color="secondary">{formatDate(e.date)} · {plural(e.guests, 'guest')} · {plural(e.photos, 'photo')}</Text>
            </VStack>
          </Card>
        </a>
      ))}
    </Screen>
  );
}
