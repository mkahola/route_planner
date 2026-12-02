export function haversine(a, b) {
  const rad = value => value * Math.PI / 180;
  const dLat = rad(b[0] - a[0]); const dLng = rad(b[1] - a[1]);
  const v = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a[0])) * Math.cos(rad(b[0])) * Math.sin(dLng / 2) ** 2;
  return 6371008.8 * 2 * Math.atan2(Math.sqrt(v), Math.sqrt(1 - v));
}
function segmentDistance(point, start, end) {
  const x = point[1], y = point[0], x1 = start[1], y1 = start[0], x2 = end[1], y2 = end[0];
  const dx = x2 - x1, dy = y2 - y1;
  if (!dx && !dy) return haversine(point, start);
  const t = Math.max(0, Math.min(1, ((x - x1) * dx + (y - y1) * dy) / (dx * dx + dy * dy)));
  return haversine(point, [y1 + t * dy, x1 + t * dx]);
}
export function simplifyDouglasPeucker(points, tolerance = 8) {
  if (points.length <= 2) return points.slice();
  const keep = new Uint8Array(points.length); keep[0] = 1; keep[points.length - 1] = 1;
  const stack = [[0, points.length - 1]];
  while (stack.length) {
    const [first, last] = stack.pop(); let maxDistance = tolerance, index = -1;
    for (let i = first + 1; i < last; i++) { const d = segmentDistance(points[i], points[first], points[last]); if (d > maxDistance) { maxDistance = d; index = i; } }
    if (index !== -1) { keep[index] = 1; stack.push([first, index], [index, last]); }
  }
  return points.filter((_, i) => keep[i]);
}
export function geometryLength(points) { let total = 0; for (let i = 1; i < points.length; i++) total += haversine(points[i - 1], points[i]); return total; }
export function thinPoints(points, max = 24) { if (points.length <= max) return points.slice(); const result = []; for (let i = 0; i < max; i++) result.push(points[Math.round(i * (points.length - 1) / (max - 1))]); return result; }
export function uid() { return globalThis.crypto?.randomUUID?.() || 'route-' + Date.now() + '-' + Math.random().toString(36).slice(2); }
