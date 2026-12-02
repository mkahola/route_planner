import { t, activeLanguage } from './i18n.js';
import { createMap } from './map.js';
import { checkBackend, geocodeAddress, routeBetween } from './api.js';
import { parseGpx, makeGpx } from './gpx.js';
import { geometryLength, uid } from './utils.js';

const $ = id => document.getElementById(id);
const state = { routes: [], readOnly: false, map: null, activeRouteId: null, searchTimer: null, searchController: null };
function translateDOM() {
  document.documentElement.lang = activeLanguage; document.title = t('appTitle');
  $('app-title').textContent = t('appTitle'); $('sidebar-title').textContent = t('sidebarTitle');
  $('address-label').textContent = t('addressLabel'); $('address-input').placeholder = t('addressPlaceholder'); $('search-address').setAttribute('aria-label', t('searchAria')); $('menu-toggle').setAttribute('aria-label', t('menuAria')); $('map').setAttribute('aria-label', t('mapLabel'));
  $('import-gpx').textContent = t('importGpx'); $('merge-routes').textContent = t('mergeRoutes'); $('download-gpx').textContent = t('downloadGpx'); $('clear-all').textContent = t('clearAll'); $('distance-label').textContent = t('distance'); $('contact-title').textContent = t('contactTitle', 'Contact'); $('widget-title').textContent = t('widgetTitle'); $('widget-help').textContent = t('widgetHelp');
  $('confirm-title').textContent = t('confirmTitle'); $('confirm-message').textContent = t('confirmDelete'); $('confirm-cancel').textContent = t('cancel'); $('confirm-accept').textContent = t('delete'); $('save-title').textContent = t('saveTitle'); $('route-name-label').textContent = t('routeName'); $('save-cancel').textContent = t('cancel'); $('save-confirm').textContent = t('save');
}
const mapView = createMap(addWaypoint, requestDeletePoint); state.map = mapView;
function recalcUI() {
  const list = $('route-list'); list.replaceChildren(); const widgetDetails = $('widget-route-details'); widgetDetails.replaceChildren(); let total = 0;
  for (const route of state.routes) {
    const distance = route.distance ?? geometryLength(route.geometry || route.points); total += distance;
    const li = document.createElement('li'); li.className = 'route-item'; const label = document.createElement('span'); label.textContent = route.name || t('unnamed');
    const remove = document.createElement('button'); remove.type = 'button'; remove.textContent = '×'; remove.setAttribute('aria-label', t('deleteRoute')); remove.addEventListener('click', () => { state.routes = state.routes.filter(item => item.id !== route.id); render(); }); li.append(label, remove); list.appendChild(li);
    const detail = document.createElement('li'); detail.className = 'widget-route-detail';
    const detailName = document.createElement('strong'); detailName.textContent = route.name || t('unnamed');
    const detailStats = document.createElement('span'); const pointCount = route.imported ? (route.geometry?.length || route.points.length) : route.points.length;
    detailStats.textContent = t('detailPoints', { count: pointCount }) + ' · ' + t('detailDistance', { distance: (distance / 1000).toFixed(1) });
    detail.append(detailName, detailStats); widgetDetails.appendChild(detail);
  }
  if (!state.routes.length) { const empty = document.createElement('li'); empty.className = 'widget-route-empty'; empty.textContent = t('noRoutes'); widgetDetails.appendChild(empty); }
  if (!state.routes.length) { const li = document.createElement('li'); li.className = 'route-item'; li.textContent = t('noRoutes'); list.appendChild(li); }
  $('total-distance').textContent = (total / 1000).toFixed(1) + ' km'; $('merge-routes').hidden = state.routes.length < 2; $('download-gpx').hidden = !state.routes.length;
  mapView.refresh(state.routes, updateRoute);
}
function render() { recalcUI(); }
function addWaypoint(point) {
  if (state.readOnly) return;
  // Continue the active editable route; imported and merged tracks deliberately end the active chain.
  const active = state.routes.find(route => route.id === state.activeRouteId);
  if (active) { addPointToRoute(active, point); return; }
  const route = { id: uid(), name: t('route') + ' ' + (state.routes.length + 1), points: [point], geometry: [point], distance: 0, color: ['#1479e8', '#e57745', '#28a37a', '#8e63c7'][state.routes.length % 4] };
  state.routes.push(route); state.activeRouteId = route.id; render();
}
async function updateRoute(route) {
  // Imported tracks already contain the road/path geometry. Keep it intact when
  // their sparse edit handles move or are removed; routing only the handles
  // would replace the detailed GPX line with straight segments.
  if (state.readOnly || route.imported) { route.distance = geometryLength(route.geometry); render(); return; }
  if (route.points.length < 2) { route.geometry = route.points.slice(); route.distance = 0; render(); return; }
  const controller = new AbortController(); route.controller?.abort(); route.controller = controller;
  try { const result = await routeBetween(route.points, controller.signal); if (route.controller !== controller) return; route.geometry = result.coordinates.map(([lng, lat]) => [lat, lng]); route.distance = result.distance || geometryLength(route.geometry); }
  catch (error) {
    if (error.name === 'AbortError' || route.controller !== controller) return;
    // Keep the last valid route geometry instead of disguising an API failure
    // as a straight line between the edit handles.
    notify(t('routeError') + ' ' + error.message);
  }
  render();
}
function addPointToRoute(route, point) { route.points.push(point); render(); updateRoute(route); }
function requestDeletePoint(routeId, index) {
  const route = state.routes.find(item => item.id === routeId); if (!route || state.readOnly) return;
  $('confirm-dialog').showModal(); $('confirm-dialog').dataset.action = 'point'; $('confirm-dialog').dataset.routeId = routeId; $('confirm-dialog').dataset.index = String(index);
}
function deletePoint(routeId, index) {
  const route = state.routes.find(item => item.id === routeId); if (!route) return;
  if (route.imported) {
    const previous = route.points[index - 1]; const next = route.points[index + 1];
    const nearestGeometryIndex = target => {
      let nearest = 0; let best = Infinity;
      for (let i = 0; i < route.geometry.length; i++) {
        const distance = geometryLength([route.geometry[i], target]);
        if (distance < best) { best = distance; nearest = i; }
      }
      return nearest;
    };
    // Clip only the deleted endpoint section. Interior handle removal changes
    // editability, not the imported track geometry between its neighbors.
    if (index === 0 && next && route.geometry.length) route.geometry = route.geometry.slice(nearestGeometryIndex(next));
    else if (index === route.points.length - 1 && previous && route.geometry.length) route.geometry = route.geometry.slice(0, nearestGeometryIndex(previous) + 1);
    route.points.splice(index, 1);
    route.distance = geometryLength(route.geometry);
  } else route.points.splice(index, 1);
  if (!route.points.length && state.activeRouteId === routeId) state.activeRouteId = null;
  if (!route.points.length) state.routes = state.routes.filter(item => item.id !== routeId); else updateRoute(route);
  render();
}
async function searchAddress() {
  const query = $('address-input').value.trim(); if (!query) return;
  state.searchController?.abort(); const controller = new AbortController(); state.searchController = controller;
  try { const results = await geocodeAddress(query, controller.signal); const suggestions = $('suggestions'); suggestions.replaceChildren();
    if (!results.length) { notify(t('noAddress')); return; }
    results.forEach(result => { const button = document.createElement('button'); button.type = 'button'; button.role = 'option'; button.textContent = result.display_name; button.addEventListener('click', () => { const point = [Number(result.lat), Number(result.lon)]; addWaypoint(point); const zoom = mapView.map.getZoom(); mapView.map.setView(point, zoom); suggestions.replaceChildren(); $('address-input').value = result.display_name; }); suggestions.appendChild(button); });
  } catch (error) { if (error.name !== 'AbortError') notify(t('addressError')); }
}
function notify(message) { $('widget-help').textContent = message; setTimeout(() => { $('widget-help').textContent = t('widgetHelp'); }, 3500); }
async function importFiles(files) { if (state.readOnly) return; state.activeRouteId = null; for (const file of files) { try { const routes = parseGpx(await file.text(), file.name.replace(/\.gpx$/i, '')); state.routes.push(...routes); } catch { notify(t('importError')); } } render(); if (state.routes.length) { const all = state.routes.flatMap(route => route.points); if (all.length) mapView.map.fitBounds(L.latLngBounds(all), { padding: [40, 40] }); } }
async function mergeRoutes() {
  if (state.readOnly || state.routes.length < 2) return;
  const remaining = state.routes.map(route => ({ route, path: (route.geometry?.length ? route.geometry : route.points).slice(), handles: route.points.slice() })).filter(item => item.path.length);
  const merged = { id: uid(), name: t('route') + ' ' + (remaining.length + 1), points: [], geometry: [], color: '#1479e8', imported: true };
  const endpoint = (item, end) => item.handles[end === 'start' ? 0 : item.handles.length - 1] || item.path[end === 'start' ? 0 : item.path.length - 1];
  async function appendItem(item, reverse) {
    const handles = reverse ? item.handles.slice().reverse() : item.handles.slice();
    const path = reverse ? item.path.slice().reverse() : item.path.slice();
    if (handles.length && path.length) {
      // Anchor source geometry to the endpoint waypoints used by the connector.
      path[0] = handles[0];
      path[path.length - 1] = handles[handles.length - 1];
    }
    if (merged.geometry.length) {
      const from = merged.points[merged.points.length - 1] || merged.geometry[merged.geometry.length - 1];
      merged.geometry[merged.geometry.length - 1] = from;
      const connector = await routeBetween([from, path[0]]);
      merged.geometry.push(...connector.coordinates.map(([lng, lat]) => [lat, lng]).slice(1));
      // The connector ends at path[0]; append the rest of this source track once.
      merged.geometry.push(...path.slice(1));
    } else {
      // Seed geometry is added once; never append its reverse end-to-start.
      merged.geometry.push(...path);
    }
    merged.points.push(...handles);
  }
  try {
    if (remaining.length >= 2) {
      // Find the closest of all four endpoint pairings before choosing a direction
      // for either track. This allows the imported trail's start to win over its end.
      let best = { distance: Infinity, firstIndex: 0, secondIndex: 1, firstEnd: 'start', secondEnd: 'start' };
      for (let i = 0; i < remaining.length; i++) {
        for (let j = i + 1; j < remaining.length; j++) {
          for (const firstEnd of ['start', 'end']) {
            for (const secondEnd of ['start', 'end']) {
              const distance = geometryLength([endpoint(remaining[i], firstEnd), endpoint(remaining[j], secondEnd)]);
              if (distance < best.distance) best = { distance, firstIndex: i, secondIndex: j, firstEnd, secondEnd };
            }
          }
        }
      }
      const firstItem = remaining[best.firstIndex];
      const secondItem = remaining[best.secondIndex];
      const higherIndex = Math.max(best.firstIndex, best.secondIndex);
      const lowerIndex = Math.min(best.firstIndex, best.secondIndex);
      remaining.splice(higherIndex, 1); remaining.splice(lowerIndex, 1);
      await appendItem(firstItem, best.firstEnd === 'start');
      await appendItem(secondItem, best.secondEnd === 'end');
    }

    while (remaining.length) {
      const from = merged.points[merged.points.length - 1] || merged.geometry[merged.geometry.length - 1];
      let selectedIndex = 0; let reverse = false; let closestDistance = Infinity;
      remaining.forEach((item, index) => {
        const firstDistance = geometryLength([from, endpoint(item, 'start')]);
        const lastDistance = geometryLength([from, endpoint(item, 'end')]);
        if (firstDistance < closestDistance) { closestDistance = firstDistance; selectedIndex = index; reverse = false; }
        if (lastDistance < closestDistance) { closestDistance = lastDistance; selectedIndex = index; reverse = true; }
      });
      const [item] = remaining.splice(selectedIndex, 1);
      await appendItem(item, reverse);
    }
    merged.distance = geometryLength(merged.geometry);
    state.routes = [merged]; state.activeRouteId = null; render();
  } catch (error) { notify(t('mergeError') + ' ' + error.message); }
}
function downloadRoutes(name) { if (!state.routes.length) return; const blob = new Blob([makeGpx(state.routes, name)], { type: 'application/gpx+xml;charset=utf-8' }); const url = URL.createObjectURL(blob); const anchor = document.createElement('a'); anchor.href = url; anchor.download = name.trim().replace(/[^\p{L}\p{N}_ -]/gu, '').replace(/\s+/g, '-') + '.gpx'; anchor.click(); setTimeout(() => URL.revokeObjectURL(url), 1000); }
function openSaveDialog() { if (!state.routes.some(route => route.geometry?.length || route.points.length)) return notify(t('saveError')); $('route-name').value = ''; $('save-dialog').showModal(); $('route-name').focus(); }
function bindEvents() {
  $('menu-toggle').addEventListener('click', () => { const open = $('sidebar').classList.toggle('open'); $('sidebar').setAttribute('aria-hidden', String(!open)); $('menu-toggle').setAttribute('aria-expanded', String(open)); $('menu-toggle').setAttribute('aria-label', open ? t('closeMenu') : t('menuAria')); });
  $('search-address').addEventListener('click', searchAddress); $('address-input').addEventListener('keydown', event => { if (event.key === 'Enter') searchAddress(); }); $('address-input').addEventListener('input', () => { clearTimeout(state.searchTimer); if ($('address-input').value.trim().length > 2) state.searchTimer = setTimeout(searchAddress, 450); });
  $('import-gpx').addEventListener('click', () => $('gpx-files').click()); $('gpx-files').addEventListener('change', event => importFiles(event.target.files));
  $('merge-routes').addEventListener('click', mergeRoutes); $('download-gpx').addEventListener('click', openSaveDialog);
  $('clear-all').addEventListener('click', () => { if (!state.routes.length) return; $('confirm-dialog').dataset.action = 'clear'; $('confirm-message').textContent = t('clearConfirm'); $('confirm-dialog').showModal(); });
  $('confirm-dialog').addEventListener('close', () => { if ($('confirm-dialog').returnValue !== 'confirm') return; const dialog = $('confirm-dialog'); if (dialog.dataset.action === 'point') deletePoint(dialog.dataset.routeId, Number(dialog.dataset.index)); else { state.routes = []; state.activeRouteId = null; render(); } });
  $('save-cancel').addEventListener('click', () => $('save-dialog').close()); $('save-form').addEventListener('submit', event => { event.preventDefault(); const name = $('route-name').value.trim(); if (name) { downloadRoutes(name); $('save-dialog').close(); } });
  const widget = $('info-widget'); const toggle = () => { if (matchMedia('(max-width: 768px)').matches) widget.classList.toggle('expanded'); }; $('widget-title').addEventListener('click', toggle); $('widget-title').addEventListener('keydown', event => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); toggle(); } });
  document.addEventListener('keydown', event => { if (event.key === 'Escape') $('suggestions').replaceChildren(); });
}
async function initialize() {
  translateDOM(); bindEvents(); render();
  state.readOnly = !(await checkBackend()); $('readonly-banner').hidden = !state.readOnly; $('readonly-banner').textContent = t('readonly');
  if (state.readOnly) { $('merge-routes').disabled = true; $('import-gpx').disabled = true; $('clear-all').disabled = true; }
  if ('geolocation' in navigator) navigator.geolocation.getCurrentPosition(position => mapView.setLocation([position.coords.latitude, position.coords.longitude]), () => {}, { enableHighAccuracy: false, timeout: 5000, maximumAge: 300000 });
}
initialize();
