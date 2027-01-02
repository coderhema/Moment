import exifr from 'exifr';

export type Photo = {
  id: string; width: number; height: number; guestId?: string; eventName?: string; date?: string;
  story?: string; eventId?: string; ext?: string; createdAt?: number; momentDate?: string; views?: number;
  location?: string;
};
export type Guest = { id: string; name: string; code: string; isEveryone: number; photos: Photo[] };
export type EventSummary = { id: string; name: string; date: string; guests: number; photos: number };
export type EventDetail = { id: string; name: string; date: string; guests: Guest[] };
export type GuestGallery = { name: string; isEveryone: number; eventName: string; date: string; photos: Photo[] };
export type PublicMoment = Photo & {
  eventId: string; eventName: string; date: string; story: string;
  width: number; height: number; ext: string; createdAt: number;
};
export type PublicArchive = {
  source: 'snowflake' | 'local'; publishedAt: number; moments: PublicMoment[];
  summary: { moments: number; events: number; months: { month: string; moments: number }[] };
};

const API_ORIGIN = (import.meta.env.VITE_API_URL ?? '').replace(/\/$/, '');
const KEY = 'moment.studio';
let memoryKey = '';

function studioKey() {
  try {
    const saved = localStorage.getItem(KEY);
    if (saved) return saved;
  } catch { /* private mode */ }
  memoryKey ||= Array.from(crypto.getRandomValues(new Uint8Array(24)), b => b.toString(16).padStart(2, '0')).join('');
  try { localStorage.setItem(KEY, memoryKey); } catch { /* private mode */ }
  return memoryKey;
}

export async function api<T = void>(path: string, init: RequestInit & { json?: unknown } = {}): Promise<T> {
  const headers = new Headers(init.headers);
  headers.set('x-studio-key', studioKey());
  if (init.json !== undefined) {
    headers.set('content-type', 'application/json');
    init.body = JSON.stringify(init.json);
  }
  const res = await fetch(`${API_ORIGIN}/api${path}`, { ...init, headers });
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(body.error ?? `Request failed (${res.status})`);
  }
  return (res.status === 204 ? undefined : await res.json()) as T;
}

async function photoLocation(file: File) {
  try {
    const gps = await exifr.gps(file);
    if (!gps || !Number.isFinite(gps.latitude) || !Number.isFinite(gps.longitude)) return '';
    const response = await fetch(
      `https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${gps.latitude}&longitude=${gps.longitude}&localityLanguage=en`,
      { signal: AbortSignal.timeout(4000) },
    );
    if (response.ok) {
      const place = await response.json() as {
        city?: string; locality?: string; principalSubdivision?: string; countryName?: string;
      };
      const parts = [...new Set(
        [place.city || place.locality, place.principalSubdivision, place.countryName]
          .filter((part): part is string => !!part?.trim()),
      )];
      if (parts.length) return parts.join(', ').slice(0, 120);
    }
    return `${gps.latitude.toFixed(5)}, ${gps.longitude.toFixed(5)}`;
  } catch {
    return '';
  }
}

/** Redraw on a canvas: caps the size, applies camera rotation and drops EXIF (including GPS). */
async function resize(bitmap: ImageBitmap, max: number, quality: number) {
  const scale = Math.min(1, max / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext('2d')!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  const blob = await new Promise<Blob>((ok, fail) =>
    canvas.toBlob(b => (b ? ok(b) : fail(new Error('Could not process image'))), 'image/jpeg', quality));
  return { blob, width: canvas.width, height: canvas.height };
}

export async function uploadPhoto(guestId: string, file: File) {
  const [bitmap, location] = await Promise.all([
    createImageBitmap(file, { imageOrientation: 'from-image' }).catch(() => {
      throw new Error(`${file.name} is not a readable image`);
    }),
    photoLocation(file),
  ]);
  const full = await resize(bitmap, 3200, 0.92);
  const thumb = await resize(bitmap, 640, 0.82);
  bitmap.close();
  const form = new FormData();
  form.set('photo', full.blob, 'photo.jpg');
  form.set('thumb', thumb.blob, 'thumb.jpg');
  form.set('width', String(full.width));
  form.set('height', String(full.height));
  form.set('location', location);
  await api(`/guests/${guestId}/photos`, { method: 'POST', body: form });
}

export const apiUrl = (path: string) => `${API_ORIGIN}/api${path}`;
export const thumbUrl = (id: string) => `${API_ORIGIN}/media/${id}/thumb`;
export const fullUrl = (id: string) => `${API_ORIGIN}/media/${id}/full`;
