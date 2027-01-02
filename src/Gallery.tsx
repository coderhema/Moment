import { useCallback, useState } from 'react';
import { VStack } from '@astryxdesign/core/VStack';
import { HStack } from '@astryxdesign/core/HStack';
import { SegmentedControl, SegmentedControlItem } from '@astryxdesign/core/SegmentedControl';
import { Dialog, DialogHeader } from '@astryxdesign/core/Dialog';
import { Button } from '@astryxdesign/core/Button';
import { Banner } from '@astryxdesign/core/Banner';
import { Text } from '@astryxdesign/core/Text';
import { Eye, MapPin } from 'lucide-react';
import { fullUrl, thumbUrl, type Photo } from './api';
import { Globe } from './Globe';

export function Gallery({ photos, onDelete, onStorySave, onDraftStory }: {
  photos: Photo[]; onDelete?: (photo: Photo) => void;
  onStorySave?: (photo: Photo, story: string, date: string) => Promise<void>;
  onDraftStory?: (photo: Photo, currentStory: string) => Promise<string>;
}) {
  const [layout, setLayout] = useState('grid');
  const [openIndex, setOpen] = useState<number | null>(null);
  const [draft, setDraft] = useState<{ id: string; text: string }>();
  const [dateDraft, setDateDraft] = useState<{ id: string; date: string }>();
  const [saving, setSaving] = useState(false);
  const [drafting, setDrafting] = useState(false);
  const [drafted, setDrafted] = useState(false);
  const [draftError, setDraftError] = useState('');
  const open = useCallback((i: number) => setOpen(i), []);
  const photo = openIndex === null ? undefined : photos[openIndex];
  const story = photo ? (draft?.id === photo.id ? draft.text : photo.story ?? '') : '';
  const date = photo ? (dateDraft?.id === photo.id ? dateDraft.date : photo.date ?? '') : '';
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
              <span className="grid-views"><Eye size={13} aria-hidden="true" />{p.views ?? 0}</span>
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
            <HStack gap={2} vAlign="center" wrap="wrap">
              <HStack gap={1} vAlign="center">
                <Eye size={16} aria-hidden="true" />
                <Text type="supporting" color="secondary">{photo.views ?? 0} views</Text>
              </HStack>
              <HStack gap={1} vAlign="center">
                <MapPin size={16} aria-hidden="true" />
                <Text type="supporting" color="secondary">{photo.location?.trim() || 'Nigeria'}</Text>
              </HStack>
            </HStack>
            {photo.story && !onStorySave && <p className="story">{photo.story}</p>}
            {onStorySave && (
              <VStack gap={2}>
                <HStack gap={2} vAlign="center" wrap="wrap">
                  <Text type="label">The story behind this photo</Text>
                  {onDraftStory && (
                    <Button label={drafting ? 'Drafting…' : 'Draft with Google AI'} size="sm" variant="ghost"
                      isDisabled={drafting} onClick={async () => {
                        setDrafting(true);
                        setDraftError('');
                        try {
                          const text = await onDraftStory(photo, story);
                          setDraft({ id: photo.id, text });
                          setDrafted(true);
                        } catch (error) {
                          setDraftError((error as Error).message);
                        } finally {
                          setDrafting(false);
                        }
                      }} />
                  )}
                </HStack>
                {draftError && <Banner status="error" title={draftError} />}
                {drafted && <Text type="supporting" color="secondary">Review and edit the Google AI draft before saving.</Text>}
                <textarea
                  className="story-editor"
                  aria-label="Photo story"
                  maxLength={500}
                  rows={4}
                  value={story}
                  placeholder="What happened in this moment?"
                  onChange={e => setDraft({ id: photo.id, text: e.target.value })}
                />
                <label className="date">
                  <Text type="label">Moment date</Text>
                  <input type="date" value={date} onChange={e => setDateDraft({ id: photo.id, date: e.target.value })} />
                </label>
                <Text type="supporting" color="secondary">
                  Leave the date blank to use the event date. Changing it moves the moment in your archive.
                </Text>
                <HStack gap={2} vAlign="center">
                  <Button label={saving ? 'Saving…' : 'Save moment'} isDisabled={saving} onClick={async () => {
                    if (date !== (photo.date ?? '') && !confirm(`Change the date of this moment to ${date || 'the event date'}?`)) return;
                    setSaving(true);
                    try {
                      await onStorySave(photo, story, date);
                      setDraft(undefined);
                      setDateDraft(undefined);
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
