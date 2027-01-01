import { useEffect, useRef, useState } from 'react';
import QRCode from 'qrcode';
import { VStack } from '@astryxdesign/core/VStack';
import { HStack } from '@astryxdesign/core/HStack';
import { Card } from '@astryxdesign/core/Card';
import { TextInput } from '@astryxdesign/core/TextInput';
import { Button } from '@astryxdesign/core/Button';
import { Banner } from '@astryxdesign/core/Banner';
import { Spinner } from '@astryxdesign/core/Spinner';
import { Text } from '@astryxdesign/core/Text';
import { BottomSheet } from '@astryxdesign/core/BottomSheet';
import { Heading } from '@astryxdesign/core/Heading';
import { PetalsAvatar } from '@winkfold/avatars/petals';
import { api, uploadPhoto, type EventDetail, type Guest } from '../api';
import { Gallery } from '../Gallery';
import { formatDate, plural, Screen } from '../ui';
import { useData } from '../useData';

const back = { href: '/studio', label: 'Events' };

export function EventPage({ id }: { id: string }) {
  const { data: event, error, reload } = useData<EventDetail>(`/events/${id}`);
  const [name, setName] = useState('');
  const [selected, setSelected] = useState('');
  const [qr, setQr] = useState<Guest>();
  const [status, setStatus] = useState('');
  const [failed, setFailed] = useState('');

  if (!event) return <Screen title="Event" back={back}>{error ? <Banner status="error" title={error} /> : <Spinner />}</Screen>;
  const guest = event.guests.find(g => g.id === selected);

  async function attempt(work: () => Promise<unknown>) {
    setFailed('');
    try { await work(); } catch (e) { setFailed((e as Error).message); }
    setStatus('');
    await reload();
  }

  const addGuest = () => attempt(async () => {
    if (!name.trim()) return;
    const made = await api<{ id: string }>(`/events/${id}/guests`, { method: 'POST', json: { name } });
    setName('');
    setSelected(made.id);
  });

  const upload = (guestId: string, files: File[]) => attempt(async () => {
    for (const [i, file] of files.entries()) {
      setStatus(`Uploading ${i + 1} of ${files.length}`);
      await uploadPhoto(guestId, file);
    }
  });

  return (
    <Screen title={event.name} subtitle={formatDate(event.date)} back={back}>
      <Card>
        <VStack gap={3}>
          <TextInput label="Add a guest" value={name} onChange={setName} onEnter={addGuest} placeholder="Guest's name" />
          <Button label="Add guest" variant="primary" size="lg" width="100%" clickAction={addGuest} />
        </VStack>
      </Card>

      {failed && <Banner status="error" title={failed} />}
      {status && <Banner status="info" title={status} />}

      {event.guests.map(g => (
        <Card key={g.id}>
          <VStack gap={3}>
            <HStack gap={3} vAlign="center">
              <PetalsAvatar name={g.name} size={56} interactive />
              <VStack>
                <Text weight="semibold" size="lg">{g.name}</Text>
                <Text color="secondary">
                  {plural(g.photos.length, 'photo')}{g.isEveryone ? ' shared with all guests' : ''}
                </Text>
              </VStack>
            </HStack>
            <HStack gap={2} wrap="wrap">
              <FilePick label="Add photos" onPick={files => upload(g.id, files)} isDisabled={!!status} />
              <Button label="Show QR" variant="primary" onClick={() => setQr(g)} />
              <Button label={selected === g.id ? 'Hide' : 'View'} onClick={() => setSelected(selected === g.id ? '' : g.id)} />
              {!g.isEveryone && (
                <Button label="Remove" variant="ghost" onClick={() => {
                  if (confirm(`Remove ${g.name} and their photos?`)) void attempt(() => api(`/guests/${g.id}`, { method: 'DELETE' }));
                }} />
              )}
            </HStack>
            {guest?.id === g.id && (g.photos.length ? (
              <Gallery
                photos={g.photos}
                onDelete={p => attempt(() => api(`/photos/${p.id}`, { method: 'DELETE' }))}
                onStorySave={async (photo, story) => {
                  await api(`/photos/${photo.id}`, { method: 'PATCH', json: { story } });
                  await reload();
                }}
              />
            ) : <Text color="secondary">No photos yet.</Text>)}
          </VStack>
        </Card>
      ))}

      <Button label="Delete event" variant="destructive" onClick={() => {
        if (confirm('Delete this event and every photo in it?'))
          void api(`/events/${id}`, { method: 'DELETE' }).then(() => location.assign('/studio'), e => setFailed(e.message));
      }} />

      <BottomSheet isOpen={!!qr} onOpenChange={o => { if (!o) setQr(undefined); }} label="Guest QR code" height="hug">
        {qr && <QrCard guest={qr} />}
      </BottomSheet>
    </Screen>
  );
}

function FilePick({ label, onPick, isDisabled }: { label: string; onPick: (files: File[]) => void; isDisabled: boolean }) {
  const input = useRef<HTMLInputElement>(null);
  return (
    <>
      <Button label={label} isDisabled={isDisabled} onClick={() => input.current?.click()} />
      <input ref={input} type="file" accept="image/jpeg,image/png,image/webp" multiple hidden
        onChange={e => {
          const files = [...(e.target.files ?? [])];
          e.target.value = '';
          if (files.length) onPick(files);
        }} />
    </>
  );
}

function QrCard({ guest }: { guest: Guest }) {
  const url = `${location.origin}/g/${guest.code}`;
  const [image, setImage] = useState('');
  useEffect(() => { void QRCode.toDataURL(url, { width: 640, margin: 2 }).then(setImage); }, [url]);
  return (
    <VStack gap={3} hAlign="center" padding={4}>
      <PetalsAvatar name={guest.name} size={56} interactive />
      <Heading level={2}>{guest.isEveryone ? 'Event photos' : guest.name}</Heading>
      <Text color="secondary">Scan to get your photos</Text>
      {image && <img className="qr" src={image} alt={`QR code for ${guest.name}`} />}
      <Button label="Copy link" onClick={() => void navigator.clipboard?.writeText(url)} />
      <Button label="Open gallery" variant="ghost" href={url} />
    </VStack>
  );
}
