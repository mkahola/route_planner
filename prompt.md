# Generointiprompti: Reittisuunnittelu-SPA

Toimi senior-tason full stack- ja verkkokehittäjänä. Toteuta tuotantokäyttöön sopiva, responsiivinen yhden sivun reittisuunnittelusovellus HTML5:llä, CSS3:lla ja Vanilla JavaScriptillä. Käytä Leaflet-karttakirjastoa ja OpenRouteServiceä (ORS) taustalla olevan Cloudflare Worker -välityspalvelun kautta. Julkaise staattinen käyttöliittymä GitHub Pagesissa mukautetulla verkkotunnuksella `route.planroute.fi`. Älä käytä sovelluskehyksiä tai CSS-kehyksiä.

## Toimitus ja projektirakenne

Luo kaikki seuraavat tiedostot kokonaisina ja keskenään toimivina:

- `index.html` – kielivapaa HTML-runko sekä Leafletin ja ES-moduulin linkitykset.
- `css/style.css` – kaikki tyylit, CSS-muuttujat ja responsiiviset säännöt.
- `js/app.js` – sovelluksen alustaminen, keskitetty tila, käyttöliittymän käännökset ja tapahtumakäsittelijät.
- `js/api.js` – Worker-, ORS- ja Nominatim-pyynnöt.
- `js/map.js` – Leaflet-kartan, reittiviivojen, markerien ja popupien hallinta.
- `js/utils.js` – etäisyyslaskenta, Douglas–Peucker-yksinkertaistus ja muut apufunktiot.
- `js/gpx.js` – useiden GPX-tiedostojen lukeminen ja GPX-viennin muodostaminen.
- `js/i18n.js` – suomi- ja englanti-sanakirjat sekä käännösfunktio.
- `setup.sh` – Linux-käyttöjärjestelmässä sovelluksen paikallisesti käynnistävä skripti.
- `.github/workflows/pages.yml` – GitHub Actions -julkaisu Pagesiin `main`-haaran muutoksista.
- `CNAME` – mukautettu verkkotunnus `route.planroute.fi`.
- `README.md` – GitHub Pagesin, DNS:n, Worker-yhteyden ja paikallisen käynnistyksen ohjeet.
- `.gitignore` – paikallisten väliaikaistiedostojen poissulku.

Jos työskentelet olemassa olevassa koodikannassa, tarkista ensin sen rakenne ja säilytä käyttäjän muutokset. Älä luo päällekkäisiä funktioita tai tapahtumakuuntelijoita. Tulosta vastauksessa kaikkien luotujen tai muutettujen tiedostojen koko sisältö omissa koodilohkoissaan ja merkitse jokaisen lohkon yläpuolelle tiedostopolku. Älä käytä paikkamerkkejä tai jätä toteutusta kesken.

## Tekninen rakenne ja turvallinen toiminta

- Käytä natiiveja ES-moduuleja (`import`/`export`). Lataa sovellus täsmälleen muodossa `<script type="module" src="js/app.js"></script>`.
- Pidä sovellustila moduulin sisällä. Älä lisää muuttujia `window`-olioon. Välitä tila ja kartta funktioille argumentteina.
- Käsittele verkkovirheet, tyhjät vastaukset, virheelliset GPX-tiedostot ja peruutetut pyynnöt niin, ettei niistä synny käsittelemättömiä poikkeuksia tai konsolivirheitä.
- Käytä DOM-tekstiin `textContent`-ominaisuutta. Rakenna dynaamiset popupit DOM-elementeillä; älä lisää käyttäjän tai GPX:n sisältöä HTML-merkkijonoina.
- Peruuta vanhentuvat osoite- ja reitityspyynnöt `AbortController`-oliolla. Estä vanhan vastauksen ylikirjoitus uusimman muokkauksen jälkeen.
- Käytä `setup.sh`-tiedostossa projektin omaa hakemistoa työhakemistona ja tarjoa ES-moduuleille sopiva paikallinen HTTP-palvelin.
- Älä lisää ORS-avainta sovelluksen lähdekoodiin, GitHub Actions -rakennuksessa julkaistaviin tiedostoihin tai `VITE_`/muihin selainpuolen muuttujiin. Avain kuuluu vain Workerin salaisuuksiin.

## GitHub Pages -julkaisu ja välimuisti

- GitHub Pages on staattinen hostaus; älä yritä suorittaa sillä backend-koodia. Selaimen reitityspyynnöt kulkevat olemassa olevan Workerin kautta.
- Tee Actions-työnkulku, joka julkaisee `main`-haaran pushista ja manuaalisesta käynnistyksestä. Rakenna `dist/` kopioimalla sinne `index.html`, `css/`, `js/` ja `CNAME`, ja julkaise se virallisilla GitHub Pages -actioneilla.
- Lisää julkaisuun commit-kohtainen cache-busting-versio (`GITHUB_SHA`) CSS- ja JavaScript-URL-osoitteisiin. Lisää sama kyselyparametri jokaisen ES-moduulin sisäisiin suhteellisiin `import`-polkuihin, ei pelkästään `index.html`-tiedoston `app.js`-osoitteeseen. Näin selaimen tai CDN:n useiden tuntien välimuisti ei tarjoa vanhaa aloitusmoduulia tai sen riippuvuuksia uuden julkaisun jälkeen.
- Älä ota käyttöön Service Workeria tai pysyvää offline-välimuistia, ellei sitä erikseen tarvita ja sen päivitysstrategiaa ole toteutettu oikein.
- Dokumentoi `README.md`:ssä, että repositorion Pages-lähteeksi valitaan GitHub Actions, mukautetuksi verkkotunnukseksi asetetaan `route.planroute.fi` ja DNS:ään tarvitaan `route`-CNAME, joka osoittaa osoitteeseen `mkahola.github.io`. Muistuta, että `CNAME`-tiedoston lisäksi domain on määritettävä Pages-asetuksissa.
- Jos Android Chromessa sivu toimii incognito-tilassa mutta ei normaalissa välilehdessä, käsittele tätä merkkinä vanhasta cache/site storage -sisällöstä, älä heti ORS- tai DNS-virheenä. Anna ohje tyhjentää vain kyseisen sivuston tiedot ja varmista, että julkaisuversio vaihtuu kaikissa moduulipoluissa.

## Kartta, reititys ja taustapalvelu

- Käytä Leafletin OpenStreetMap-laattoja ja näkyviä zoomauspainikkeita.
- Worker-osoite on `https://ors-proxy.mika-kahola.workers.dev/`. Workerissä on salattu `ORS_API_KEY`; älä lisää avainta selaimeen.
- Tarkista käynnistyksessä Worker GET-pyynnöllä. Jos pyyntö epäonnistuu tai palvelu ei vastaa onnistuneesti, siirry katselutilaan, näytä lokalisoitu infopalkki ”Vain katselutila käytössä” ja estä reitin muuttaminen, tuonti, yhdistäminen ja tyhjennys. Piilota ilmoitus, kun palvelu toimii.
- Lähetä reitityspyynnöt Workerille OpenRouteServicen `driving-car`-profiililla ilman `options`-rajoituslohkoa. Määrittele ja dokumentoi `api.js`-tiedostossa Workerille lähetettävä pyyntömuoto. Muunna ORS:n GeoJSON-koordinaatit Leafletin `[lat, lng]`-muotoon.
- Laske reitin matka palvelun palauttamasta reittigeometriasta tai reitin ilmoittamasta metadatasta. Näytä kilometrit yhden desimaalin tarkkuudella.
- Karttaklikkaukset lisäävät muokkauspisteitä aktiiviseen itse piirrettyyn uraan. Pisteiden välit reititetään ORS:llä. Tuodun tai yhdistetyn GPX-uran jälkeen seuraava karttaklikkaus aloittaa uuden, itsenäisen uran.
- Osoitehakukenttä käyttää Nominatim-hakua kirjoituksen aikana (debounce ja pyyntöjen peruutus). Näytä valittavat hakutulokset. Valinta lisää osoitteen reittipisteeksi ja keskittää kartan siihen säilyttäen nykyisen zoom-tason.
- Yksinkertaista näytettävää reittiviivaa Douglas–Peucker-algoritmilla, mutta säilytä alkuperäinen geometria laskentaa, GPX-vientiä ja reitin muokkausta varten.

## GPX-tuonti, muokkaus ja yhdistäminen

- Tue usean GPX-tiedoston yhtäaikaista tuontia. Lue `<trk>`- ja `<rte>`-jäljet, nimet ja koordinaatit. Muodosta sopivasti harvennetut muokkausmarkerit, mutta säilytä tuotu täysi jälkigeometria erillään harvennetuista muokkauspisteistä.
- Tuodun GPX-jäljen geometriasta ei saa muodostua suoria pisteiden välisiä oikaisuja, kun käyttäjä poistaa tai siirtää harvennettua muokkausmarkeria. Päivitä vain tarpeellinen geometria ja säilytä muu alkuperäinen reititys.
- Kun tuodun jäljen alku- tai loppumuokkauspiste poistetaan, leikkaa vain kyseinen päätyosuus jäljen geometriasta seuraavaan tai edelliseen muokkauspisteeseen. Älä reititä jälkeä kokonaan uudelleen äläkä korvaa jäljen geometriaa harvennetuilla editointipisteillä. Sisäpisteen poisto ei saa muuttaa jälkigeometriaa.
- Reittipisteen markeria klikkaamalla avaa Leaflet-popup, jossa on käännetty otsikko, sininen Google Street View -linkki ja punainen poistopainike. Muodosta linkki muodossa `https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=` + latitude + `,` + longitude ja avaa uuteen välilehteen turvallisin `rel`-asetuksin. Päivitä popupin linkki markerin koordinaattien muuttuessa.
- Sido popup markerille `bindPopup`-kutsulla ennen `openPopup`-kutsua. Pelkkä `setPopupContent` ei riitä, jos markerille ei ole sidottu popupia. Poistopainikkeen jälkeen näytä vahvistusdialogi ”Poistetaanko piste?”. Vahvistus poistaa vain kyseisen pisteen ja päivittää jäljen oikein.
- Toteuta ”Yhdistä urat” vähintään kahdelle itsenäiselle uralle. Säilytä jokaisen uran pistejärjestys ja olemassa oleva geometria. Reititä ORS:llä vain erillisten urien välinen aukko: edellisen uran loppupisteestä seuraavan uran alkupisteeseen (tai käyttäjän valitun järjestyksen mukaisesti).
- Älä sulje uria silmukoiksi. Älä yhdistä saman tuodun jäljen loppupistettä sen omaan alkupisteeseen. Varmista, että jokainen lähdegeometria lisätään yhdistettyyn geometriaan tasan kerran; ensimmäisen uran lisäämisen jälkeen sitä ei saa liittää uudestaan. Lisää väliyhdistin vain eri urien väliin ja vältä liitospisteiden tarpeeton tuplaus.
- Yhdistämisen jälkeinen karttaklikkaus aloittaa uuden erillisen uran. GPX-viennissä säilytä reitin nimi sekä yhdistetty geometria.

## Markerit, sijainti ja kartan suorituskyky

- Tee muokkausmarkereista raahattavia. Raahauksen jälkeen päivitä kyseinen reittiosuus ja markerin popupin Street View -koordinaatit.
- Suodata markereita nykyisten karttarajojen ja zoomaustason mukaan `moveend`- ja `zoomend`-tapahtumissa. Näytä kaukana vain noin 6–10 markeria ja zoomilla 16 tai suuremmalla enintään noin 40 markeria. Säilytä vähintään lähin reitin alku- ja loppupiste näkyvissä karttanäkymän ulkopuolelta, jos ne muuten suodatettaisiin.
- Pyydä geolokaatio selaimen luvalla. Jos sijainti saadaan, keskitä kartta käyttäjään ja näytä sykkivä sininen sijaintimerkki. Hylkää käyttökelpoisesti estetty tai aikakatkaistu sijaintipyyntö.

## Käyttöliittymä ja lokalisointi

- Tunnista kieli `navigator.language`-arvosta. Käytä suomea, kun ensisijainen kielikoodi on `fi`; muussa tapauksessa käytä englantia.
- Vie `js/i18n.js`-tiedostosta `t(key, variables)` sekä tieto aktiivisesta kielestä. `t` käsittelee sekä `{name}`-muuttujia että merkkijonofallbackia, kuten `t('key', 'Fallback')`.
- Pidä HTML:n käyttöliittymätekstit kielivapaina. Käännä JavaScriptillä kaikki otsikot, ohjeet, napit, placeholderit, saavutettavuustekstit, dialogit, virheilmoitukset, dynaamiset reittien nimet ja reittiyhteenvedot. Lisää kaikki uudet avaimet molempiin sanakirjoihin.
- Sivun otsikko on suomeksi ”Reittisuunnittelu” ja englanniksi ”Route planner”. Sivupalkin otsikko on ”Reitin suunnittelu” / ”Plan a route”.
- Tee vasempaan yläkulmaan hampurilaispainike ja tiivis sivupalkki. Sivupalkissa ovat osoitehaku, usean GPX:n tuonti, vähintään kahden uran yhteydessä näkyvä yhdistämispainike, reittien yhteydessä näkyvä GPX-latauspainike, tyhjennyspainike, kokonaismatka sekä reittiluettelo. Pidä sivupalkki korkeintaan noin puolen näytön korkuisena ja tarvittaessa vieritettävänä.
- Lisää toimintojen jälkeen Contact-yhteysosio (`.sidebar-contact-section`), jossa on käännettävä `<h4 id="contact-title">` ja linkki `@kaffe_racer` Instagramiin.
- Lisää jokaiselle jäljelle näkyvä Route details -yhteenveto, jossa ilmoitetaan jäljen nimi, reittipisteiden lukumäärä ja kokonaismatka kilometreinä. Päivitä tiedot jokaisen tuonnin, muokkauksen, poiston, reititysvastauksen, yhdistämisen ja tyhjennyksen jälkeen. Tuodulle jäljelle näytä alkuperäisen geometrian pisteiden määrä; itse piirretylle reitille näytä muokkauspisteiden määrä. Näytä mobiilissa yhteenveto bottom sheetin avatessa.
- Bottom sheetin pääkontti on `#info-widget`; siinä on klikattava `<h3>`-kahva ja CSS `::before`-vetoviiva. Työpöydällä widget on vasemmassa alakulmassa. Mobiilissa (`max-width: 768px`) käytä `position: fixed !important; left: 0; bottom: 0; right: 0; width: 100%; z-index: 9999` tai suurempaa. Supistettuna korkeus on täsmälleen 65px ja sisältö piilossa. `.expanded`-tilassa korkeus on `50vh !important` ja sisältö vieritettävä. Kahva togglaa mobiilinäkymän tilan. Estä widgetin päällä Leafletin klikkaus- ja scroll-tapahtumien leviäminen `L.DomEvent.disableClickPropagation`- ja `disableScrollPropagation`-kutsuilla.
- Lisää Leaflet-attribuutiopalkkiin `@kaffe_racer`-Instagram-linkki aidolla brändivärien SVG-gradientilla, jossa on `<linearGradient id="ig-gradient">`. Lisää attribuutio `addAttribution()`-kutsulla ja pakota `.leaflet-control-attribution { display: inline-flex !important; }`. Varmista, että linkki näkyy mobiilissa kokonaan; rajaa pitkät attribuutiotekstit ellipsillä niin, ettei Instagram-linkki leikkaannu. Vältä duplikaatti-ID:t dokumentissa.
- Tee käyttöliittymästä responsiivinen. Käytä väreihin CSS-muuttujia, selkeitä fokus-tiloja ja saavutettavia painikkeiden nimiä.

## GPX-vienti ja dialogit

- GPX-latauspainike avaa dialogin, jossa käyttäjä antaa reitin nimen. Käytä nimeä sekä ladattavan tiedoston nimessä että GPX:n `<metadata><name>`- ja kunkin jäljen `<name>`-kentissä.
- Luo lataus selaimen kautta Blob-objektilla ja latauslinkillä; selain tallentaa sen käyttäjän latauskansioon asetustensa mukaisesti. Älä väitä, että verkkosivu voi kirjoittaa suoraan laitteen Downloads-kansioon ilman selaimen käyttäjän toimia.
- Lisää erillinen vahvistusdialogi pisteen poistolle ja kaikkien reittien tyhjennykselle. Dialogeissa on lokalisoidut vahvistus- ja peruutuspainikkeet.

## Pakollinen viimeistely

- Tarkista tiedostojen väliset import/export-nimet, DOM-elementtien ID:t ja tapahtumien elinkaari. Varmista, että `bindDynamicMarkerEvents()` on määritelty vain kerran.
- Varmista erityisesti yhdistämisen geometrian muodostus: yhdistetty viiva kulkee ensimmäisen lähdejäljen läpi, sitten ORS:llä lasketun eri urien välisen yhdistimen läpi ja seuraavan lähdejäljen läpi. Yhdistetty viiva ei saa koskaan sisältää automaattista sulkevaa segmenttiä viimeisestä pisteestä ensimmäiseen.
- Tarkista, että Pages-artefaktissa HTML:n stylesheet- ja script-URL:t sekä kaikki sisäiset moduulituonnit saavat saman `GITHUB_SHA`-version. Varmista mobiilikäyttö vähintään Chromiumin mobiilinäkymässä, jos oikeaa Android-laitetta ei ole saatavilla, ja kerro testin emulointirajaus täsmällisesti.
- Älä tyydy pelkkään tiedostojen tulostamiseen, jos käytettävissä on koodikanta. Tee muutokset tiedostoihin, tarkista JavaScriptin syntaksi, Pages-artifaktin polut ja versionoidut moduulituonnit. Kerro lyhyesti tehdyt muutokset sekä tarkistukset. Älä väitä laitetestausta tehdyksi, ellei testiä ole oikealla laitteella oikeasti tehty.
