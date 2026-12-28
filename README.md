# Route planner

Static Vanilla JavaScript and Leaflet route planner. GitHub Actions publishes the site to GitHub Pages whenever `main` is updated.

## Included

- `index.html`, `css/`, `js/` – browser application
- `CNAME` – custom domain `route.planroute.fi`
- `.github/workflows/pages.yml` – GitHub Pages deployment
- `setup.sh` – local preview server

The OpenRouteService API key is not included in this repository. The frontend calls the existing Cloudflare Worker at `https://ors-proxy.mika-kahola.workers.dev/`, which stores the key as a Worker secret.

## Publish to GitHub Pages

1. Copy the complete package into the root of the `mkahola/route_planner` repository and push it to the `main` branch.
2. In GitHub, open **Settings → Pages** and set **Build and deployment → Source** to **GitHub Actions**. The workflow deploys the static files from `main`.
3. Keep `route.planroute.fi` as the custom domain in **Settings → Pages**. The repository includes a `CNAME` file, but GitHub requires the custom domain to be configured in repository settings as well when using a custom Actions workflow.
4. In the DNS provider for `planroute.fi`, create a `CNAME` record:

   | Type | Name | Target |
   | --- | --- | --- |
   | CNAME | `route` | `mkahola.github.io` |

5. Wait for DNS to propagate. In **Settings → Pages**, enable **Enforce HTTPS** once GitHub makes it available.

The first workflow run can be started from **Actions → Deploy to GitHub Pages → Run workflow**. Subsequent pushes to `main` deploy automatically.

Each Pages deployment adds its Git commit ID to the CSS and JavaScript module URLs. This cache-busts browser-held files after an update, including nested ES-module imports.

## Local preview

Run:

```bash
./setup.sh
```

Then open `http://localhost:8080`. ES modules require HTTP; opening `index.html` directly as a `file://` URL will not work.

## Cloudflare Worker

The Worker must allow the deployed site origin in `ALLOWED_ORIGINS` and answer CORS `OPTIONS` requests. The frontend uses an `OPTIONS` request to check that the proxy accepts the origin. Its `ORS_API_KEY` must be configured as a Worker secret. The browser sends ORS Directions GeoJSON requests with `[longitude, latitude]` coordinates to `/v2/directions/driving-car/geojson`. The Worker forwards them to the `driving-car` Directions endpoint and returns the GeoJSON result. Never commit the API key to this repository.
