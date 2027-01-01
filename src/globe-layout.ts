/*
 * Globe tile placement adapted from `globeLayout()` in C++ 3D Styles
 * (https://github.com/petergpt/cpp-3d-styles), MIT License, (c) 2026 petergpt and contributors.
 */
export type Seat = { lat: number; lon: number; w: number; h: number };

/** Seats on a unit sphere, in radians. Rows follow latitude; each row gets tiles in proportion to its circumference. */
export function globeSeats(n: number): Seat[] {
  if (n === 0) return [];
  // Few photos: keep them in a band round the equator so none are squashed at the poles.
  const span = n < 40 ? Math.PI * 0.6 : Math.PI;
  const rings = n <= 6 ? 1 : Math.max(2, Math.round(Math.sqrt(n * span * 0.446)));
  const weights = Array.from({ length: rings }, (_, i) => Math.cos(span * ((i + 0.5) / rings - 0.5)));
  const total = weights.reduce((a, b) => a + b, 0);
  const seats: Seat[] = [];
  let acc = 0;
  for (let j = 0; j < rings; j++) {
    acc += weights[j];
    const cols = Math.round((n * acc) / total) - seats.length;
    const lat = span * ((j + 0.5) / rings - 0.5);
    for (let i = 0; i < cols; i++) {
      const lon = ((i + (j % 2) * 0.46 + 0.23 * Math.sin(j * 2.1)) * Math.PI * 2) / cols;
      const h = Math.min(0.85, (span / rings) * 0.91);
      const w = Math.min(h * 1.5, ((Math.cos(lat) * Math.PI * 2) / cols) * 0.945);
      seats.push({ lat, lon: rings === 1 ? (i * Math.PI * 2) / Math.max(cols, 5) : lon, w, h });
    }
  }
  // Newest photos go to the front.
  return seats.sort((a, b) => Math.cos(b.lon) * Math.cos(b.lat) - Math.cos(a.lon) * Math.cos(a.lat));
}
