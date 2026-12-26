# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

Website and custom CMS for Copenhagen Exhaust Trail: SvelteKit 3, Svelte 5 (runes), TypeScript, SCSS, Firestore and Google Cloud Storage, deployed as a Docker container on Cloud Run.

## Production data warning

There is no separate development environment. `npm run dev`, `npm run preview` and local Docker runs all use the **production** Firestore database and storage bucket. Saving, deleting, reordering or uploading in a local `/admin` changes the live site.

## Commands

- `npm run dev`: dev server with hot reloading
- `npm run check`: type and Svelte checks
- `npm run format`: runs Prettier with `--write` on the whole repo. To format only what you changed, use `npx prettier --write <files>`.
- `npm run build`, then `npm run preview`: production build, served locally

There is no test suite or linter; `npm run check` is the only automated check.

Requires Node 26.5.0 and npm 11.17.0 (`engine-strict` is on), a `.env` based on `.env.example`, and Google Application Default Credentials (`gcloud auth application-default login`). Deployment is manual; see README.md.

## Architecture

### Routing and content

Public pages are not files. `src/routes/(public)/[...slug]` looks up a document in the Firestore `pages` collection by `slug` (stored with a leading `/`) and renders its `content`, an ordered array of blocks discriminated by `type`. The public layout loads the site-wide `general/latest` document (event date, footer, sponsors, integrations) and the navigation pages.

`src/lib/objects/availableContentBlocks.ts` maps each block `type` to its label, icon, admin editor and public renderer. Both `BlockEditor.svelte` (admin) and `Content.svelte` (public) dispatch through it. To add a block:

1. Add its type to the `ContentBlock` union in `src/lib/types/blocks.d.ts`
2. Create the renderer in `src/lib/components/public/blocks/`
3. Create the editor in `src/lib/components/admin/block-editors/`
4. Register it in `availableContentBlocks.ts`

The page editor creates new blocks as just `{ type }`, so editors and renderers must handle every other field being undefined.

### Ordered collections

`pages`, `courses`, `maps` and `points` share generic CRUD code in `src/lib/server/orderedCollection.ts`. `src/lib/objects/orderedCollections.ts` is both the allowlist of collections and the source of the empty document used on creation. Documents are sorted by a numeric `order` field: new ones are spaced 100 apart, and duplicates are placed midway between neighbours.

- `GET /api/[collection]` is **public and unauthenticated**, and returns any field of any collection in `orderedCollections`. Don't register a collection containing private data without adding filtering there.
- `/admin/api/[collection]/[id]`: `PUT` updates data, `PATCH` sets `order`, `DELETE` deletes, and `POST` duplicates (or creates, when the id is `new`).
- `getDocuments` accepts at most 30 ids (Firestore `in` limit). An empty id list means no filter, so it returns **all** documents.
- `PUT` uses Firestore `update()`, so top-level fields missing from the payload are kept, not removed.

### Admin editing flow

Edit pages load a document in `+page.server.ts` and wrap it in `createEditSession` (`src/lib/functions/createEditSession.svelte.ts`), which tracks unsaved changes, warns before navigation and provides `save`. `ruter/kort/[id]/+page.svelte` is a compact example of the pattern.

File changes are deferred. `FileField` registers uploads and deletions in a module-level registry (`fileUpload.ts`), and `save` runs them all before writing the document. Documents store only `FileMetadata`; URLs are built from it with `getFileLink`.

`saveData` only alerts on network failures. It does not check the response status, so a 4xx/5xx response still appears as a successful save.

### Authentication

There is a single shared admin password (bcrypt hash in `ADMIN_PASSWORD_HASH`). Sessions are documents in `admin_sessions`, referenced by the `admin_session` cookie. Two separate guards exist:

- `src/hooks.server.ts` protects `/admin/api/*`
- `src/routes/admin/(admin-pages)/+layout.server.ts` protects the admin UI

New admin endpoints must therefore go under `/admin/api/`, and new admin pages under `(admin-pages)`.

### Courses and the route viewer

Uploaded KML/GPX files are processed **in the browser** when an admin clicks "Beregn" (`src/lib/functions/courses/`). The file is converted to GeoJSON, any missing KML/GPX counterpart is generated and uploaded, and elevations are fetched from Datafordeler. The file must contain exactly one LineString feature.

The resulting `displayTrack` (map) and `dataTrack` (elevation chart) are stored on the course as JSON **strings**. `dataTrack` coordinates are `[lng, lat, elevation, cumulative distance in metres]`. The `Ruteviser` block fetches its courses, map layers and points client-side through the public API.

## Conventions

- User-facing text and admin route names are in Danish (`sider` = pages, `ruter` = courses, `kort` = maps, `punkter` = points, `generelt` = general). Code and comments are in English.
- Import from `src/lib` with the `#lib/` alias (package.json `imports`), not `$lib`, and include the file extension: `#lib/functions/saveData.ts`. Type-only `.d.ts` modules are imported as `.js`: `#lib/types/pages.js`.
- Environment variables must be declared in `src/env.ts`, and are imported from `$app/env/public` or `$app/env/private`. `PUBLIC_GCS_BUCKET_URL` is inlined at build time.
- SvelteKit is configured in `vite.config.ts`; there is no `svelte.config.js`.
