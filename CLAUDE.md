# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

Website and custom CMS for Copenhagen Exhaust Trail: SvelteKit 3, Svelte 5 (runes), TypeScript, SCSS, Firestore and Google Cloud Storage, deployed as a Docker container on Cloud Run.

## Production data warning

There is no separate development environment. `npm run dev`, `npm run preview` and local Docker runs all use the **production** Firestore database and storage bucket. Saving, deleting, reordering or uploading in a local `/admin` changes the live site.

### Testing against production

To test changes in the real app, Claude may create temporary pages, courses and maps in production, and upload files for them. The site has little traffic, so it's fine if a visitor happens to see one.

- Give test pages a slug starting with `/testing-`, keep `nav` off, and put `TEST` in the names of test courses and maps.
- Never change or delete existing documents or files, and never save `general`: its footer and sponsors appear on every public page. Test those without saving, or with the request blocked.
- Delete all test documents **and their files** afterwards. Deleting a document also deletes the files it references, but not files uploaded without being saved to it.
- Use port 5173 or 4173. The bucket's CORS rules reject other local ports, which breaks "Beregn" and file downloads.

## Commands

- `npm run dev`: dev server with hot reloading
- `npm run check`: type and Svelte checks
- `npm run format`: runs Prettier with `--write` on the whole repo. To format only what you changed, use `npx prettier --write <files>`.
- `npm run build`, then `npm run preview`: production build, served locally
- `npm run deploy`: tests, builds and deploys the committed code to the live site (`scripts/deploy.ts`). Only run it when the user explicitly asks for a deployment.

- `npm test`: runs all unit tests once. Use `npx vitest run fileUpload` for a single file, add `-t "part of test name"` for a single test, or use `npm run test:watch` to rerun on changes.

Run both `npm test` and `npm run check` after changing code. There is no linter.

Requires Node 26.15.1 and npm 11.21.3 (`engine-strict` is on), a `.env` based on `.env.example`, and Google Application Default Credentials (`gcloud auth application-default login`). See README.md for deployment and rollback.

## Tests

Unit tests use Vitest, run in Node and are placed next to the code they test (`fileUpload.ts` → `fileUpload.test.ts`). There are no component tests yet.

Tests never reach production: `src/tests/setup.ts` replaces Firestore and storage with in-memory versions (`fakeFirestore.ts`, `fakeStorage.ts`) and makes every `fetch` fail unless the test stubs it. The fakes only support what the current tests need, so extend them when necessary. Never bypass them.

- Test behaviour that matters to users or data, not implementation details. Don't add tests only to increase coverage.
- When fixing a bug, first write a test that fails because of it, then fix it.
- Never weaken, skip or delete a failing test to make it pass. If the intended behaviour has changed, say so and explain which test changes.
- Mocks can't reveal problems with real services, such as CORS or API changes. Verify those as described in "Testing against production".

## Architecture

### Routing and content

Public pages are not files. `src/routes/(public)/[...slug]` looks up a document in the Firestore `pages` collection by `slug` (stored with a leading `/`) and renders its `content`, an ordered array of blocks discriminated by `type`. The public layout loads the site-wide `general/latest` document (event date, footer, sponsors, integrations) and the navigation pages.

`src/lib/objects/availableContentBlocks.ts` maps each block `type` to its label, icon, admin editor and public renderer. Both `BlockEditor.svelte` (admin) and `Content.svelte` (public) dispatch through it. To add a block:

1. Add its type to the `ContentBlock` union in `src/lib/types/blocks.d.ts`
2. Create the renderer in `src/lib/components/public/blocks/`
3. Create the editor in `src/lib/components/admin/block-editors/`
4. Register it in `availableContentBlocks.ts`

The page editor creates new blocks as just `{ type }`, so editors and renderers must handle every other field being undefined.

The page's `title` and `description` are used for search engines and link previews (`<svelte:head>` in `[...slug]/+page.svelte`), always with the official address from `getPageUrl.ts`. `/sitemap.xml` is generated on request from the pages in the navigation.

### Ordered collections

`pages`, `courses`, `maps` and `points` share generic CRUD code in `src/lib/server/orderedCollection.ts`. `src/lib/objects/orderedCollections.ts` is both the allowlist of collections and the source of the empty document used on creation. Documents are sorted by a numeric `order` field: new ones are spaced 100 apart, and duplicates are placed midway between neighbours.

- `GET /api/[collection]` is **public and unauthenticated**, and returns any field of any collection in `orderedCollections`. Don't register a collection containing private data without adding filtering there.
- `/admin/api/[collection]/[id]`: `PUT` updates data, `PATCH` sets `order`, `DELETE` deletes, and `POST` duplicates (or creates, when the id is `new`).
- `getDocuments` accepts at most 30 ids (Firestore `in` limit). An empty id list means no filter, so it returns **all** documents.
- `PUT` uses Firestore `update()`, so top-level fields missing from the payload are kept, not removed.

### Admin editing flow

Edit pages load a document in `+page.server.ts` and wrap it in `createEditSession` (`src/lib/functions/createEditSession.svelte.ts`), which tracks unsaved changes, warns before navigation and provides `save`. `ruter/kort/[id]/+page.svelte` is a compact example of the pattern.

File changes are deferred. `FileField` only changes the metadata and queues uploads (`fileUpload.ts`). `save` then uploads new files, writes the document, and finally deletes files that were in the data before but no longer are, so a saved document never points to a missing file. Replacing a file, removing it or deleting its parent, such as a sponsor, therefore needs no deletion code of its own. Every document owns its files: `duplicateDocument` copies them in storage, `deleteDocument` deletes them, and new addresses must come from `createFileAddress`. Documents store only `FileMetadata`; URLs are built from it with `getFileLink`.

`saveData` and `save` throw on failure, leaving the changes marked as unsaved. `EditPageTopBar` catches the error and alerts the user; any other caller of `save` must handle it itself.

### Authentication

There is a single shared admin password (bcrypt hash in `ADMIN_PASSWORD_HASH`). Sessions are documents in `admin_sessions`, referenced by the `admin_session` cookie. Two separate guards exist:

- `src/hooks.server.ts` protects `/admin/api/*`
- `src/routes/admin/(admin-pages)/+layout.server.ts` protects the admin UI

New admin endpoints must therefore go under `/admin/api/`, and new admin pages under `(admin-pages)`.

### Courses and the route viewer

Uploaded KML/GPX files are processed **in the browser** when an admin clicks "Beregn" (`src/lib/functions/courses/`). The file is converted to GeoJSON, any missing KML/GPX counterpart is generated and uploaded, and elevations are fetched through `/admin/api/elevations`, which reads them from Datafordeler's terrain raster (DHM WCS) and keeps `DATAFORDELER_API_KEY` on the server. The file must contain exactly one LineString feature.

The resulting `displayTrack` (map) and `dataTrack` (elevation chart) are stored on the course as JSON **strings**. `dataTrack` coordinates are `[lng, lat, elevation, cumulative distance in metres]`. The `Ruteviser` block fetches its courses, map layers and points client-side through the public API.

### Orienteering maps

On the Kort edit page (`MapFileEditor.svelte`), an admin can choose an `.omap`, `.xmap` or `.ocd` file. The **browser** draws it as tiles in web workers and packs them into one PMTiles file, which is saved as `tileFile` on the map document. The map file itself is never uploaded, because the public API would make it available to everyone. `getMapSource` chooses between `tileFile` and the tile server addresses in `source`, and MapLibre reads single tiles from the file with range requests (`pmtilesProtocol.ts`).

- The code is in `src/lib/functions/maps/`: `mapFile.ts` (main thread) → `mapWorker.ts` → `mapDrawing.ts` (map to SVG) → resvg (SVG to pixels), and finally `createPmtiles.ts`.
- The map files are read by a modified copy of panmap in `src/lib/vendor/panmap`. Its README lists the changes. It is licensed under AGPL-3.0, so the source code of the website must be available to its visitors.
- Dashed lines and symbols along lines must look like in **OCAD**, also in files from OpenOrienteering Mapper. The rules are in `dashes.ts`, and were found by measuring lines drawn by OCAD. Don't adapt them to a specific map.
- Don't use `clip-path` in the SVG. It makes resvg around 50 times slower.
- Files above `MAX_FILE_SIZE` are uploaded directly to storage through an upload session (`/admin/api/files/upload-session`), because our own server and Cloud Run limit the size of requests.

## Conventions

- User-facing text and admin route names are in Danish (`sider` = pages, `ruter` = courses, `kort` = maps, `punkter` = points, `generelt` = general). Code and comments are in English.
- Import from `src/lib` with the `#lib/` alias (package.json `imports`), not `$lib`, and include the file extension: `#lib/functions/saveData.ts`. Type-only `.d.ts` modules are imported as `.js`: `#lib/types/pages.js`.
- Environment variables must be declared in `src/env.ts`, and are imported from `$app/env/public` or `$app/env/private`. `PUBLIC_GCS_BUCKET_URL` is inlined at build time.
- SvelteKit is configured in `vite.config.ts`; there is no `svelte.config.js`.
