const dictionaries = {
  fi: {
    appTitle: 'Reittisuunnittelu', sidebarTitle: 'Reitin suunnittelu', addressLabel: 'Etsi osoite tai paikka', addressPlaceholder: 'Kirjoita osoite…', search: 'Hae', importGpx: 'Tuo GPX-tiedostoja', mergeRoutes: 'Yhdistä urat', downloadGpx: 'Lataa GPX', clearAll: 'Tyhjennä kaikki', distance: 'Kokonaispituus', contactTitle: 'Ota yhteyttä', popupWaypoint: 'Reittipiste', popupDeletePoint: 'Poista piste', popupStreetView: 'Street View', readonly: 'Vain katselutila käytössä', widgetTitle: 'Reitin tiedot', widgetHelp: 'Lisää reittipisteitä karttaa napauttamalla. Vedä pistettä muokataksesi reittiä.', detailPoints: '{count} reittipistettä', detailDistance: '{distance} km', confirmTitle: 'Vahvista poisto', confirmDelete: 'Poistetaanko piste?', cancel: 'Peruuta', delete: 'Poista', saveTitle: 'Tallenna reitti', routeName: 'Reitin nimi', save: 'Tallenna GPX', unnamed: 'Nimetön reitti', route: 'Reitti', noRoutes: 'Ei reittejä vielä', mergeNeedTwo: 'Yhdistämiseen tarvitaan vähintään kaksi uraa.', clearConfirm: 'Tyhjennetäänkö kaikki reitit?', routeDeleted: 'Reitti poistettu', networkError: 'Verkkoyhteyttä ei saatu.', noAddress: 'Osoitetta ei löytynyt.', addressError: 'Osoitehakua ei voitu tehdä.', routeError: 'Reitityspyyntö epäonnistui.', importError: 'GPX-tiedostoa ei voitu lukea.', mergeError: 'Urien yhdistäminen epäonnistui.', saveError: 'Reitillä ei ole tallennettavaa geometriaa.', useMap: 'Käytä sijaintia', deleteRoute: 'Poista reitti', nameRequired: 'Anna reitille nimi', start: 'Alku', end: 'Loppu', mapLabel: 'Kartta', searchAria: 'Hae osoitetta', menuAria: 'Avaa valikko', closeMenu: 'Sulje valikko'
  },
  en: {
    appTitle: 'Route planner', sidebarTitle: 'Plan a route', addressLabel: 'Find an address or place', addressPlaceholder: 'Enter an address…', search: 'Search', importGpx: 'Import GPX files', mergeRoutes: 'Merge routes', downloadGpx: 'Download GPX', clearAll: 'Clear all', distance: 'Total distance', contactTitle: 'Contact', popupWaypoint: 'Waypoint', popupDeletePoint: 'Delete point', popupStreetView: 'Street View', readonly: 'View-only mode is active', widgetTitle: 'Route details', widgetHelp: 'Click the map to add route points. Drag a point to edit the route.', detailPoints: '{count} route points', detailDistance: '{distance} km', confirmTitle: 'Confirm deletion', confirmDelete: 'Delete this point?', cancel: 'Cancel', delete: 'Delete', saveTitle: 'Save route', routeName: 'Route name', save: 'Save GPX', unnamed: 'Unnamed route', route: 'Route', noRoutes: 'No routes yet', mergeNeedTwo: 'Add at least two routes to merge them.', clearConfirm: 'Clear all routes?', routeDeleted: 'Route deleted', networkError: 'Could not reach the service.', noAddress: 'No address found.', addressError: 'Address search failed.', routeError: 'Route request failed.', importError: 'Could not read the GPX file.', mergeError: 'Could not merge routes.', saveError: 'There is no route geometry to save.', useMap: 'Use location', deleteRoute: 'Delete route', nameRequired: 'Enter a route name', start: 'Start', end: 'End', mapLabel: 'Map', searchAria: 'Search address', menuAria: 'Open menu', closeMenu: 'Close menu'
  }
};
export const activeLanguage = (navigator.language || 'en').toLowerCase().split('-')[0] === 'fi' ? 'fi' : 'en';
export const language = activeLanguage;
export function t(key, variables = {}) {
  const fallback = typeof variables === 'string' ? variables : key;
  const values = dictionaries[activeLanguage];
  let result = values[key] ?? dictionaries.en[key] ?? fallback;
  if (variables && typeof variables === 'object') {
    for (const [name, value] of Object.entries(variables)) result = result.replaceAll('{' + name + '}', String(value));
  }
  return result;
}
