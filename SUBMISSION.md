---
title: Moment — My 2026 Photo Archive
published: false
tags: devchallenge, newyearchallenge
---

*This is a submission for the [DEV New Year Challenge: Build Your 2026 Archive](https://dev.to/challenges/new-year-2026-12-30).*

## What I Built

Moment turns event photos and the stories behind them into a personal 2026 archive. A photographer
creates an event, adds guests, uploads photos, writes per-photo stories, and shares a QR code. Each
photographer works in a private per-browser workspace, while guests open only their own gallery plus the
event's shared Everyone album. The year's published moments become a sequential, read-only story at
`/2026`.

**Personal narrative:** [Add 2–3 sentences about the moments you chose, why they mattered to your 2026,
and what you wanted to preserve.]

## Demo

- Deployed app: https://urmoment-app.vercel.app
- Public 2026 story: https://urmoment-app.vercel.app/2026
- Optional demo video or screenshots: [YOUR_DEMO_URL_OR_SCREENSHOTS]

## Code

Frontend repository: https://github.com/coderhema/Moment

Backend repository: https://github.com/coderhema/Moment-backend

## How I Built It

The frontend is React, TypeScript, and Vite on Vercel. A Hono API runs on Render, with SQLite and uploaded
images stored on a persistent disk. The browser reads GPS metadata before resizing and re-encoding photos,
so images render without EXIF while the moment keeps a readable location label. Random per-browser studio
keys scope private workspaces, and unguessable guest codes power the QR galleries.

When Snowflake is configured, publishing writes a timestamped archive snapshot and `/2026` reads the
latest snapshot. A local SQLite snapshot provides a fallback when Snowflake is unavailable. Snowflake
stores archive metadata and stories, not image bytes.

**Personal build note:** [Add an interesting technical decision, challenge, or lesson from your build.]

Full attribution is in the README, including the
[C++ 3D Styles](https://github.com/petergpt/cpp-3d-styles) globe adaptation and the Anther landing-page
adaptation.

## Prize Categories

- **Best Use of Snowflake:** Moment uses Snowflake to persist and serve timestamped snapshots of the
  public 2026 story, including event metadata, photo ordering, dimensions, and per-photo stories, with a
  local fallback for resilient publishing.
- **Best Use of Google AI:** Gemini can draft a short story from each photo and its event context. The
  owner reviews, edits, and explicitly saves the draft; nothing is published automatically.

#newyearchallenge