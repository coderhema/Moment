# Moment · Astryx rebuild

A local-first, responsive prototype for photographers preparing private event galleries and sharing them through QR codes. Built from scratch with Astryx primitives, a purple Moment theme extending Neutral, Next.js, and StyleX. The earlier Lime and interactive-book implementations are not used.

## Run

```sh
npm install
npx next dev -p 3001
```

Open http://localhost:3001. For a production check: `npm run build && npx next start -p 3001`.

The workspace contains photographer overview, local event creation, photograph staging, galleries, attendees, QR sharing, sample Box storage, and preferences. The attendee gallery supports Globe, Bubbles and Drift layouts, pointer dragging, arrow-key positioning, Enter/Space preview, search, zoom, fit, fullscreen, reduced motion, pause/resume and photograph downloads.

## Astryx

- Theme source: `src/themes/moment/momentTheme.ts`
- Generated theme CSS: `src/themes/moment/moment.css`
- Native shell: `src/components/moment/moment-shell.tsx`
- Photographer UI: `src/components/moment/photographer-dashboard.tsx`
- Gallery: `src/components/moment/photo-explorer.tsx`
- Guidance: `AGENTS.md` and `.agents/skills/astryx-design-system/SKILL.md`

Regenerate theme CSS after editing the theme:

```sh
node node_modules/@astryxdesign/cli/clients/cli/bin/astryx.mjs theme build src/themes/moment/momentTheme.ts
```

## Prototype boundaries

No real Box account, credentials, uploads, authentication, guest tracking, access control, or face recognition is implemented. Sample photographs, names, events and metrics are illustrative. Local events and theme preferences use browser storage; staged photograph object URLs last only for the current page. The QR generator encodes a real URL, not access control. By default it points to the current origin's `/gallery`; set `NEXT_PUBLIC_MOMENT_BASE_URL` to a deployed origin before generating a phone-accessible gallery code. Face-search consent UI is informational and disabled by default.

Local image assets are included in `public/photos`. Do not infer a live integration from sample labels or QR generation.

## Validation

```sh
node node_modules/eslint/bin/eslint.js src --max-warnings=0
npx tsc --noEmit --pretty false
npm run build
node node_modules/@astryxdesign/cli/clients/cli/bin/astryx.mjs doctor --built .
```

Runtime probes cover mobile and desktop overflow, all three layouts, keyboard movement, Enter preview, close focus restoration, QR PNG generation/download, local-event persistence, theme persistence and reduced motion. Evidence is under the untracked `.ui-review/` folder. Native file selection, clipboard permissions and external phone scanning are not verified by these local probes. Visual review of saved screenshots is limited where image inspection is unavailable.

## Handoff

The isolated implementation branch is `prototype/moment-astryx-rebuild`. No PR, deployment, or external backend is created by this project.
