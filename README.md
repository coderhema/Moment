# Moment

Event photos, handed over with a QR code — and a year worth revisiting.

Moment is an open, multi-user event photo-sharing app built for the
[DEV New Year Challenge: Build Your 2026 Archive](https://dev.to/challenges/new-year-2026-12-30).
Photographers create events, add guests, upload photos, write a short story for each photo, and share
QR codes. Guests need no app or account. Each photographer gets a private, per-browser workspace, and
the year's moments can be published as a sequential public story at `/2026`.

## Live

- App: https://urmoment-app.vercel.app
- Public 2026 story: https://urmoment-app.vercel.app/2026
- API: https://moment-api-myai.onrender.com
- Backend code: https://github.com/coderhema/Moment-backend

## How it works

1. Open `/studio`, create an event, and add guests. Unless `STUDIO_PASSCODE` is configured, anyone using
   the deployment can create events.
2. Upload JPEG, PNG, or WebP images to a guest or to the event's **Everyone** album. The browser creates
   a display image (longest edge capped at 3200px) and a 640px thumbnail.
3. Show a guest their QR code or copy their `/g/:code` link. The code opens that guest's gallery plus
   the Everyone album; guests can download individual photos or a ZIP.
4. Add or edit per-photo stories from the event page or `/archive`. Stories are limited to 500 characters.
5. Open `/archive`, choose 2026, and publish with the archive passcode. The public `/2026` page presents
   the published moments one at a time, in event-date/photo-date order, with Previous/Next controls.

A workspace belongs to the random studio key stored in that browser, not to an account. A different
browser or device has a different workspace.

## Docker

The frontend has a multi-stage Node/Nginx Dockerfile:

```sh
docker build -t moment-frontend .
docker run --rm -p 8080:80 moment-frontend
```

The backend has its own Dockerfile in https://github.com/coderhema/Moment-backend.

## Local setup

Requires Node 22.13 or newer (the Render blueprint uses Node 22.23.3).

```sh
npm install
```

For development, run these in two terminals:

```sh
npm run server   # Hono API on http://localhost:3000
npm run dev      # Vite app on http://localhost:5173
```

Open `http://localhost:5173/studio`. Vite proxies `/api` and `/media` to the local API, so
`VITE_API_URL` should be empty for fully local development. With no extra configuration, the API stores
SQLite data in `./data` and allows the two local origins.

For a production-style local run:

```sh
npm run build
npm start        # serves the built app and API on http://localhost:3000
```

Environment variables are read from the process environment; `.env.example` is a configuration
checklist, not a file the npm scripts automatically load. Export values in the shell that starts the
server, or configure them in your hosting provider. Never commit credentials or passcodes.

A phone cannot use a `localhost` QR link. For local phone testing, open the app through your computer's
LAN address (for example `http://192.168.x.x:5173`) so the generated QR codes use that reachable address,
or deploy it first.

## Environment variables

### Application

| Variable | Where | Purpose |
| --- | --- | --- |
| `VITE_API_URL` | Vercel build / frontend | Origin of the Render API, for example `https://moment-api.onrender.com`. Leave empty for the local Vite proxy or a same-origin deployment. This is embedded at build time; rebuild after changing it. |
| `APP_ORIGINS` | Render / API | Comma-separated exact browser origins allowed by CORS, for example `https://moment.vercel.app`. Defaults to `http://localhost:5173,http://localhost:3000`. |
| `DATA_DIR` | Render / API | Directory for `moment.db` and uploaded image files. Defaults to `./data`; set to `/data` on Render. |
| `STUDIO_PASSCODE` | Render / API | Optional passcode required to create events. It does not replace the per-browser workspace key. |
| `ARCHIVE_PUBLISH_PASSCODE` | Render / API | Enables and protects 2026 archive publishing. Publishing returns an error when this is not configured. |
| `GEMINI_API_KEY` | Render / API | Enables Google AI story drafts. Owners review and edit the draft before saving. |
| `GEMINI_MODEL` | Render / API | Optional Gemini model; defaults to `gemini-2.5-flash`. |
| `PORT` | Render / API | API port; defaults to `3000`. Render supplies this automatically. |

### Snowflake

Snowflake is optional. A local SQLite snapshot is always written when publishing; configure all required
Snowflake values to also publish and read snapshots from Snowflake.

| Variable | Required | Purpose |
| --- | --- | --- |
| `SNOWFLAKE_ACCOUNT` | Yes | Snowflake account identifier. |
| `SNOWFLAKE_USERNAME` | Yes | Snowflake user. |
| `SNOWFLAKE_PASSWORD` | One auth method | Password authentication; omit when using a private key. |
| `SNOWFLAKE_PRIVATE_KEY` | One auth method | Key-pair authentication using `SNOWFLAKE_JWT`. Literal `\n` sequences are converted to newlines. Takes precedence over the password. |
| `SNOWFLAKE_WAREHOUSE` | Yes | Warehouse used for snapshot reads and writes. |
| `SNOWFLAKE_DATABASE` | Yes | Database containing the archive table. |
| `SNOWFLAKE_SCHEMA` | No | Schema for the archive table; defaults to `PUBLIC`. |
| `SNOWFLAKE_ROLE` | No | Optional role to assume. |

The server creates `MOMENT_PUBLISHED_ARCHIVE` if needed. Snapshots contain archive metadata and stories,
not image bytes.

## Publishing and fallback

Publishing snapshots only the current browser workspace's photos whose event date is in 2026. It is not a
live mirror: edit stories or delete photos, then publish again to update the public story. A publish
replaces the previous snapshot. Because `/2026` is one public destination, a later publish from any
workspace on the deployment can replace what visitors see.

- With Snowflake configured, the server writes a timestamped snapshot and `/2026` reads the latest one.
- If Snowflake is not configured, cannot be read, or has no snapshot, `/2026` falls back to the latest
  local SQLite snapshot.
- If a Snowflake publish fails, the local snapshot is still saved and the publishing response includes a
  warning. A previously readable Snowflake snapshot may continue to be served until a publish succeeds.
  The public page labels whether it is showing Snowflake or local data.

## Deployment

### Render: API and persistent storage

`render.yaml` defines a Node web service named `moment-api` with:

- build command `npm ci --include=dev` and start command `npm start`;
- health check at `/api/config`;
- a 10 GB persistent disk mounted at `/data`, with `DATA_DIR=/data`.

Create the service from the Render Blueprint or apply the same settings manually. Set `APP_ORIGINS` to
the deployed Vercel origin and configure `STUDIO_PASSCODE`, `ARCHIVE_PUBLISH_PASSCODE`, and the optional
Snowflake variables. Keep the disk attached: without it, SQLite data and uploaded photos are lost when
the service is replaced or redeployed.

### Vercel: frontend

Import the same repository into Vercel. `vercel.json` sets the build command to `npm run build`, publishes
`dist`, and rewrites `/studio`, `/events/*`, `/archive`, `/g/*`, and `/2026` to the app entry point. Set
`VITE_API_URL` to the Render service origin (without an `/api` suffix), then deploy. Finally, make sure
Render's `APP_ORIGINS` contains the exact Vercel origin and redeploy the API if needed.

## Privacy and data notes

- There are no accounts or end-to-end encryption. The browser generates a random studio key and sends it
  as `X-Studio-Key`; the server stores only its SHA-256 hash. Event and archive API queries are scoped to
  that key. Clearing site data, losing the browser profile, or using another browser loses access to the
  workspace.
- A guest QR code or link is a bearer credential: anyone who has it can view that guest's gallery and the
  Everyone album. Photo media URLs use unguessable IDs but are not authenticated, so do not treat a media
  URL as a private access-control boundary.
- The browser reads GPS metadata before re-encoding uploads to JPEG. It stores a place name for the
  moment (or the coordinates if reverse geocoding fails); images without GPS metadata fall back to
  Nigeria. Reverse geocoding uses BigDataCloud, so GPS coordinates are shared with that service. The
  re-encoded image bytes contain no EXIF metadata, and original files are not uploaded by the app.
- Uploaded images and SQLite data live under `DATA_DIR`. Snowflake receives only the published snapshot's
  metadata (photo/event IDs, names, dates, stories, location labels, dimensions, extension, and
  timestamps); images are still served by the Moment backend.
- `/2026` is intentionally public. Publishing copies the selected workspace's 2026 metadata into the
  public snapshot, and the latest publish replaces the previous one. Deleting a source photo removes its
  stored image, but already-published metadata remains in the snapshot until you publish again; publish
  again after changes or deletions to refresh or clear the story.

## Built with

Astryx, PetalsAvatar from `@winkfold/avatars`, React, Hono, SQLite, three.js, Lenis, and Snowflake.

Credits:
- Globe tile placement adapted from [C++ 3D Styles](https://github.com/petergpt/cpp-3d-styles), MIT,
  (c) 2026 petergpt and contributors.
- Landing page adapted from the "Anther" image studio build prompt, including its code and pictures.

The landing page loads pictures from `res.cloudinary.com/dzermguc`. Those images are third-party assets,
and their inclusion here does not grant reuse rights. Replace `ASSETS` and the image references in
`landing/content.ts` with pictures you own or have permission to use before shipping a public deployment.