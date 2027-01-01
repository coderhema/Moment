import { useCallback, useState } from 'react';
import { VStack } from '@astryxdesign/core/VStack';
import { HStack } from '@astryxdesign/core/HStack';
import { SegmentedControl, SegmentedControlItem } from '@astryxdesign/core/SegmentedControl';
import { Dialog, DialogHeader } from '@astryxdesign/core/Dialog';
import { Button } from '@astryxdesign/core/Button';
import { Text } from '@astryxdesign/core/Text';
import { fullUrl, thumbUrl, type Photo } from './api';
import { Globe } from './Globe';

export function Gallery({ photos, onDelete, onStorySave }: {
  photos: Photo[]; onDelete?: (photo: Photo) => void;
  onStorySave?: (photo: Photo, story: string) => Promise<void>;
}) {
  const [layout, setLayout] = useState('globe');
  const [openIndex, setOpen] = useState<number | null>(null);
  const [draft, setDraft] = useState<{ id: string; text: string }>();
  const [saving, setSaving] = useState(false);
  const open = useCallback((i: number) => setOpen(i), []);
  const photo = openIndex === null ? undefined : photos[openIndex];
  const story = photo ? (draft?.id === photo.id ? draft.text : photo.story ?? '') : '';
  const step = (d: number) => setOpen(i => (i === null ? i : (i + d + photos.length) % photos.length));
  const canShare = typeof navigator.canShare === 'function';

  async function share(p: Photo) {
    const blob = await (await fetch(fullUrl(p.id))).blob();
    const files = [new File([blob], 'moment.jpg', { type: blob.type })];
    if (navigator.canShare({ files })) await navigator.share({ files }).catch(() => {});
  }

  return (
    <VStack gap={3}>
      <HStack hAlign="center">
        <SegmentedControl label="Layout" value={layout} onChange={setLayout}>
          <SegmentedControlItem value="globe" label="Globe" />
          <SegmentedControlItem value="grid" label="Grid" />
        </SegmentedControl>
      </HStack>
      {layout === 'globe' ? (
        <Globe photos={photos} onOpen={open} />
      ) : (
        <div className="grid">
          {photos.map((p, i) => (
            <button key={p.id} type="button" aria-label={`Open photo ${i + 1}`} onClick={() => open(i)}>
              <img src={thumbUrl(p.id)} alt="" loading="lazy" />
            </button>
          ))}
        </div>
      )}
      <Dialog isOpen={!!photo} onOpenChange={o => { if (!o) setOpen(null); }} width={720} maxHeight="92dvh">
        {photo && (
          <VStack gap={3}>
            <DialogHeader
              title={photo.eventName ?? `Photo ${openIndex! + 1} of ${photos.length}`}
              onOpenChange={() => setOpen(null)}
            />
            <img className="viewer" src={fullUrl(photo.id)} width={photo.width} height={photo.height} alt={`Photo ${openIndex! + 1}`} />
            {photo.story && !onStorySave && <p className="story">{photo.story}</p>}
            {onStorySave && (
              <VStack gap={2}>
                <Text type="label">The story behind this photo</Text>
                <textarea
                  className="story-editor"
                  aria-label="Photo story"
                  maxLength={500}
                  rows={4}
                  value={story}
                  placeholder="What happened in this moment?"
                  onChange={e => setDraft({ id: photo.id, text: e.target.value })}
                />
                <HStack gap={2} vAlign="center">
                  <Button label={saving ? 'Saving…' : 'Save story'} isDisabled={saving} onClick={async () => {
                    setSaving(true);
                    try {
                      await onStorySave(photo, story);
                      setDraft(undefined);
                    } finally {
                      setSaving(false);
                    }
                  }} />
                  <Text type="supporting" color="secondary">{story.length}/500</Text>
                </HStack>
              </VStack>
            )}
            <HStack gap={2} hAlign="center" wrap="wrap">
              <Button label="Previous" onClick={() => step(-1)} />
              <Button label="Next" onClick={() => step(1)} />
              {canShare && <Button label="Share" onClick={() => share(photo)} />}
              <Button label="Download" variant="primary" href={`${fullUrl(photo.id)}?download=1`} />
              {onDelete && (
                <Button label="Delete" variant="destructive" onClick={() => {
                  if (confirm('Delete this photo?')) { setOpen(null); onDelete(photo); }
                }} />
              )}
            </HStack>
          </VStack>
        )}
      </Dialog>
    </VStack>
  );
}
