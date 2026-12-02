import { thinPoints, uid } from './utils.js';
export function parseGpx(text, name = '') {
  const xml = new DOMParser().parseFromString(text, 'application/xml');
  if (xml.querySelector('parsererror')) throw new Error('gpx');
  const routes = [];
  for (const track of xml.querySelectorAll('trk')) {
    const points = [...track.querySelectorAll('trkpt')].map(point => [Number(point.getAttribute('lat')), Number(point.getAttribute('lon'))]).filter(p => Number.isFinite(p[0]) && Number.isFinite(p[1]));
    if (points.length) routes.push({ id: uid(), name: track.querySelector('name')?.textContent?.trim() || name, points: thinPoints(points), geometry: points, imported: true });
  }
  for (const route of xml.querySelectorAll('rte')) {
    const points = [...route.querySelectorAll('rtept')].map(point => [Number(point.getAttribute('lat')), Number(point.getAttribute('lon'))]).filter(p => Number.isFinite(p[0]) && Number.isFinite(p[1]));
    if (points.length) routes.push({ id: uid(), name: route.querySelector('name')?.textContent?.trim() || name, points: thinPoints(points), geometry: points, imported: true });
  }
  if (!routes.length) { const points = [...xml.querySelectorAll('wpt')].map(p => [Number(p.getAttribute('lat')), Number(p.getAttribute('lon'))]); if (points.length) routes.push({ id: uid(), name, points, geometry: points, imported: true }); }
  return routes;
}
export function makeGpx(routes, name) {
  const esc = value => String(value).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;' })[c]);
  const tracks = routes.map((route, index) => {
    const points = route.geometry?.length ? route.geometry : route.points;
    return '<trk><name>' + esc(routes.length > 1 ? route.name || name + ' ' + (index + 1) : name) + '</name><trkseg>' + points.map(p => '<trkpt lat="' + p[0] + '" lon="' + p[1] + '"></trkpt>').join('') + '</trkseg></trk>';
  }).join('');
  return '<?xml version="1.0" encoding="UTF-8"?><gpx version="1.1" creator="Route planner" xmlns="http://www.topografix.com/GPX/1/1"><metadata><name>' + esc(name) + '</name></metadata>' + tracks + '</gpx>';
}
