export const WORKER_URL = 'https://ors-proxy.mika-kahola.workers.dev/';
const DIRECTIONS_URL = new URL('/v2/directions/driving-car/geojson', WORKER_URL);
const HIGHLIGHT_ROADS_URL = new URL('/highlight-roads', WORKER_URL);

export async function checkBackend() {
  try {
    // The proxy answers OPTIONS with 204 for allowed origins. GET / is not a
    // health endpoint and correctly returns 404 from the current Worker.
    const response = await fetch(WORKER_URL, {
      method: 'OPTIONS',
      signal: AbortSignal.timeout(7000)
    });
    return response.ok;
  } catch {
    return false;
  }
}
export async function geocodeAddress(query, signal) {
  const url = 'https://nominatim.openstreetmap.org/search?format=jsonv2&limit=5&q=' + encodeURIComponent(query);
  const response = await fetch(url, { signal, headers: { Accept: 'application/json' } });
  if (!response.ok) throw new Error('geocode'); return response.json();
}
export async function highlightedRoads(bounds, signal) {
  const bbox = [bounds.getSouth(), bounds.getWest(), bounds.getNorth(), bounds.getEast()]
    .map(value => value.toFixed(5))
    .join(',');
  const url = new URL(HIGHLIGHT_ROADS_URL);
  url.searchParams.set('bbox', bbox);
  const response = await fetch(url, { signal, headers: { Accept: 'application/geo+json, application/json' } });
  if (!response.ok) throw new Error('roads');
  return response.json();
}
export async function routeBetween(points, signal) {
  if (points.length < 2) return { coordinates: points.map(p => [p[1], p[0]]), distance: 0 };
  // The ors-proxy Worker accepts this Directions v2 payload at
  // /v2/directions/driving-car/geojson. ORS expects [longitude, latitude].
  const body = { coordinates: points.map(point => [point[1], point[0]]) };
  const response = await fetch(DIRECTIONS_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      Accept: 'application/json, application/geo+json, application/gpx+xml, img/png; charset=utf-8'
    },
    body: JSON.stringify(body),
    signal
  });
  const responseText = await response.text();
  let data;
  try { data = JSON.parse(responseText); }
  catch { throw new Error('HTTP ' + response.status + ': ' + (responseText || response.statusText || 'Invalid JSON response')); }
  if (!response.ok) {
    const detail = data.error?.message || data.error || data.detail || data.message || response.statusText;
    throw new Error('HTTP ' + response.status + ': ' + (typeof detail === 'string' ? detail : JSON.stringify(detail)));
  }
  if (data.error) {
    const detail = data.error.message || data.error;
    throw new Error(typeof detail === 'string' ? detail : JSON.stringify(detail));
  }
  const feature = data.features?.[0] || data;
  const coordinates = feature.geometry?.coordinates || feature.coordinates;
  if (!Array.isArray(coordinates) || coordinates.length < 2) throw new Error('Worker returned no route geometry.');
  return { coordinates, distance: feature.properties?.summary?.distance ?? data.routes?.[0]?.summary?.distance ?? 0 };
}
