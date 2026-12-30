import { t } from './i18n.js';
import { simplifyDouglasPeucker, geometryLength } from './utils.js';
import { WORKER_URL, highlightedRoads } from './api.js';

export function createMap(onMapClick, onDeletePoint) {
  const map = L.map('map', { zoomControl: false, preferCanvas: true }).setView([60.1699, 24.9384], 12);
  const osmLayer = L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>' }).addTo(map);
  const maastokarttaLayer = L.tileLayer(`${WORKER_URL}tiles/{z}/{x}/{y}.png`, { maxZoom: 16, crossOrigin: true, attribution: 'Kartat &copy; <a href="https://www.maanmittauslaitos.fi/">Maanmittauslaitos</a>' });
  L.control.layers({ 'OpenStreetMap': osmLayer, 'Maastokartta': maastokarttaLayer }, {}, { collapsed: true }).addTo(map);
  L.control.zoom({ position: 'topright' }).addTo(map);
  const attribution = L.control.attribution({ prefix: false }).addTo(map);
  attribution.addAttribution('<a class="instagram-link" href="https://www.instagram.com/kaffe_racer/" target="_blank" rel="noopener noreferrer"><svg aria-hidden="true" viewBox="0 0 24 24"><defs><linearGradient id="ig-gradient" x1="0" y1="1" x2="1" y2="0"><stop offset="0%" stop-color="#feda75"/><stop offset="35%" stop-color="#fa7e1e"/><stop offset="65%" stop-color="#d62976"/><stop offset="100%" stop-color="#4f5bd5"/></linearGradient></defs><rect x="3" y="3" width="18" height="18" rx="5" fill="none" stroke="url(#ig-gradient)" stroke-width="2"/><circle cx="12" cy="12" r="4" fill="none" stroke="url(#ig-gradient)" stroke-width="2"/><circle cx="18" cy="6.5" r="1.2" fill="url(#ig-gradient)"/></svg>@kaffe_racer</a>');
  map.createPane('roadHighlightPane'); map.getPane('roadHighlightPane').style.zIndex = '350';
  const roadLayer = L.geoJSON(null, { pane: 'roadHighlightPane', interactive: false, style: { color: '#ccff00', opacity: 0.5, weight: 4, lineCap: 'round', lineJoin: 'round' } });
  let roadController = null; let roadRefreshTimer = null;
  async function refreshHighlightedRoads() {
    if (!map.hasLayer(maastokarttaLayer) || map.getZoom() < 11) { roadLayer.clearLayers(); return; }
    roadController?.abort(); roadController = new AbortController(); const controller = roadController;
    try {
      const data = await highlightedRoads(map.getBounds(), controller.signal);
      if (roadController === controller && map.hasLayer(maastokarttaLayer)) { roadLayer.clearLayers(); roadLayer.addData(data); }
    } catch (error) {
      if (error.name !== 'AbortError') roadLayer.clearLayers();
    }
  }
  function queueHighlightedRoadRefresh() { clearTimeout(roadRefreshTimer); roadRefreshTimer = setTimeout(refreshHighlightedRoads, 300); }
  map.on('baselayerchange', event => {
    if (event.layer === maastokarttaLayer) { roadLayer.addTo(map); queueHighlightedRoadRefresh(); }
    else { roadController?.abort(); map.removeLayer(roadLayer); }
  });
  map.on('moveend zoomend', queueHighlightedRoadRefresh);
  const routeLayer = L.layerGroup().addTo(map); const markerLayer = L.layerGroup().addTo(map); let markerRecords = [];
  const visibleLimit = zoom => zoom >= 17 ? 60 : zoom >= 16 ? 40 : zoom >= 14 ? 24 : zoom >= 12 ? 14 : 8;
  function updateMarkerPopupContent(marker, route, index) {
    const point = marker.getLatLng(); const coords = point.lat + ',' + point.lng;
    const url = 'https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=' + encodeURIComponent(coords);
    const content = document.createElement('div'); content.className = 'route-popup';
    const title = document.createElement('strong'); title.textContent = t('popupWaypoint', 'Waypoint'); content.appendChild(title);
    const street = document.createElement('a'); street.className = 'popup-street-view'; street.href = url; street.target = '_blank'; street.rel = 'noopener noreferrer'; street.textContent = t('popupStreetView', 'Street View'); content.appendChild(street);
    const remove = document.createElement('button'); remove.type = 'button'; remove.className = 'popup-delete-btn'; remove.textContent = t('popupDeletePoint', 'Delete point'); remove.addEventListener('click', event => { L.DomEvent.stop(event); onDeletePoint(route.id, index); }); content.appendChild(remove);
    // Bind the popup before opening it; setPopupContent alone is a no-op until one is bound.
    marker.bindPopup(content, { closeButton: true, autoPan: true, maxWidth: 240 });
  }
  function bindDynamicMarkerEvents(marker, record) {
    marker.on('click', () => { updateMarkerPopupContent(marker, record.route, record.index); marker.openPopup(); });
    marker.on('dragend', event => { const p = event.target.getLatLng(); record.route.points[record.index] = [p.lat, p.lng]; updateMarkerPopupContent(marker, record.route, record.index); record.onChange(record.route); });
  }
  function refresh(routes, onChange) {
    routeLayer.clearLayers(); markerLayer.clearLayers(); markerRecords = [];
    for (const route of routes) {
      const coordinates = route.geometry?.length ? route.geometry : route.points;
      if (coordinates.length) L.polyline(simplifyDouglasPeucker(coordinates, map.getZoom() < 12 ? 24 : 5), { color: route.color || '#1479e8', weight: 5, opacity: .84, lineCap: 'round', lineJoin: 'round' }).addTo(routeLayer);
      route.points.forEach((point, index) => markerRecords.push({ route, index, point, onChange }));
    }
    renderMarkers();
  }
  function renderMarkers() {
    markerLayer.clearLayers();
    const bounds = map.getBounds().pad(.15); const candidates = markerRecords.filter(record => bounds.contains(record.point)); const max = visibleLimit(map.getZoom());
    const stride = Math.max(1, Math.ceil(candidates.length / max)); const chosen = candidates.filter((_, i) => i % stride === 0);
    // Endpoints are always visible, even outside the viewport or between
    // sampled markers. Use route/index identity so a one-point route is added once.
    const chosenKeys = new Set(chosen.map(record => record.route.id + ':' + record.index));
    for (const record of markerRecords) {
      const isEndpoint = record.index === 0 || record.index === record.route.points.length - 1;
      const key = record.route.id + ':' + record.index;
      if (isEndpoint && !chosenKeys.has(key)) { chosen.push(record); chosenKeys.add(key); }
    }
    for (const record of chosen) {
      const marker = L.marker(record.point, { draggable: true, icon: L.divIcon({ className: 'waypoint-marker-wrap', html: '<div class="waypoint-marker' + (record.route.imported ? ' gpx-marker' : '') + '"></div>', iconSize: [18, 18], iconAnchor: [9, 9] }) }).addTo(markerLayer);
      bindDynamicMarkerEvents(marker, record);
    }
  }
  map.on('click', event => onMapClick([event.latlng.lat, event.latlng.lng])); map.on('moveend zoomend', renderMarkers);
  L.DomEvent.disableClickPropagation(document.getElementById('info-widget')); L.DomEvent.disableScrollPropagation(document.getElementById('info-widget'));
  return { map, refresh, setLocation(coords) { const icon = L.divIcon({ className: '', html: '<div class="location-pulse"></div>', iconSize: [18, 18], iconAnchor: [9, 9] }); L.marker(coords, { icon, interactive: false }).addTo(map); map.setView(coords, Math.max(map.getZoom(), 14)); }, getCenter() { return map.getCenter(); } };
}
export { geometryLength };
