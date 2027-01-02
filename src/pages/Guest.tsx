import { Banner } from '@astryxdesign/core/Banner';
import { Spinner } from '@astryxdesign/core/Spinner';
import { Button } from '@astryxdesign/core/Button';
import { EmptyState } from '@astryxdesign/core/EmptyState';
import { VStack } from '@astryxdesign/core/VStack';
import { apiUrl, type GuestGallery } from '../api';
import { Gallery } from '../Gallery';
import { formatDate, Screen } from '../ui';
import { useData } from '../useData';

export function GuestPage({ code }: { code: string }) {
  const { data, error, reload } = useData<GuestGallery>(`/g/${encodeURIComponent(code)}`);
  if (!data) {
    return (
      <Screen title="Moment" guest>
        {error ? (
          <VStack gap={3}>
            <Banner status="error" title={error} />
            <Button label="Try again" onClick={() => void reload()} />
            <Button label="I’m a photographer" variant="ghost" href="/studio" />
          </VStack>
        ) : <Spinner />}
      </Screen>
    );
  }
  return (
    <Screen
      title={data.isEveryone ? data.eventName : `Hi ${data.name}`}
      subtitle={data.isEveryone ? formatDate(data.date) : `${data.eventName} · ${formatDate(data.date)}`}
      guest
      avatar={data.isEveryone ? 'Moment' : data.name}
      action={data.photos.length ? <Button label="Download all" variant="primary" size="lg" href={apiUrl(`/g/${code}/zip`)} /> : undefined}>
      {data.photos.length ? (
        <Gallery photos={data.photos} />
      ) : (
        <EmptyState title="Your photos are on the way" description="Check back after your photographer uploads them."
          actions={<Button label="Refresh" onClick={() => void reload()} />} />
      )}
    </Screen>
  );
}
