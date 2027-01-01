# Moment

Event photos, handed over with a QR code. A photographer creates an event, adds guests, uploads each guest's
pictures and shows them their code. The guest scans it and gets a private gallery on a spinning globe.

## Run it

Node 22.13 or newer.

    npm install
    npm run build
    npm start          # http://localhost:3000

For development, run `npm run server` and `npm run dev` in two terminals.

A phone cannot scan a `localhost` link. Deploy it, or open the app on your computer through its network
address (for example http://192.168.x.x:3000) so the QR codes carry that address.

## Deploy on Railway

1. Push to GitHub and create a Railway service from the repo (build `npm run build`, start `npm start`).
2. Attach a volume at `/data` and set `DATA_DIR=/data`, or photos are lost on every deploy.
3. Set `STUDIO_PASSCODE` so strangers cannot create events on your server.

## Good to know

- There are no accounts. Your events belong to a key stored in your browser; clearing site data loses access.
- Anyone who has a guest's link or QR code can see that guest's pictures.
- Uploads are resized to 3200px and stripped of EXIF data, including location.
- The landing page pictures load from `res.cloudinary.com/dzermguc`. Replace them in `landing/content.ts`
  with pictures you have the right to use before you ship.

## Built with

Astryx, PetalsAvatar from @winkfold/avatars, React, Hono, SQLite, three.js, Lenis.

Credits:
- Globe tile placement adapted from [C++ 3D Styles](https://github.com/petergpt/cpp-3d-styles), MIT,
  (c) 2026 petergpt and contributors.
- Landing page adapted from the "Anther" image studio build prompt, including its code and pictures.
