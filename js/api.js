export const WORKER_URL = 'https://ors-proxy.mika-kahola.workers.dev/';
export async function checkBackend() { try { const response = await fetch(WORKER_URL, { method: 'GET', signal: AbortSignal.timeout(7000) }); return response.ok; } catch { return false; } }
export async function geocodeAddress(query, signal) {
  const url = 'https://nominatim.openstreetmap.org/search?format=jsonv2&limit=5&q=' + encodeURIComponent(query);
  const response = await fetch(url, { signal, headers: { Accept: 'application/json' } });
  if (!response.ok) throw new Error('geocode'); return response.json();
}
export async function routeBetween(points, signal) {
  if (points.length < 2) return { coordinates: points.map(p => [p[1], p[0]]), distance: 0 };
  const response = await fetch(WORKER_URL, { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json, application/geo+json' }, body: JSON.stringify({ coordinates: points.map(p => [p[1], p[0]]) }), signal });
  if (!response.ok) throw new Error('route');
  const data = await response.json();
  const feature = data.features?.[0] || data;
  const coordinates = feature.geometry?.coordinates || feature.coordinates;
  if (!Array.isArray(coordinates)) throw new Error('route');
  return { coordinates, distance: feature.properties?.summary?.distance ?? data.routes?.[0]?.summary?.distance ?? 0 };
}
