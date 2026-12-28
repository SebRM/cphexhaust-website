# Copenhagen Exhaust Trail Website

This is the repo for the website for Copenhagen Exhaust Trail.

The website is made as a personal project to practice programming and web developing skills. Over the years it has become very polished and feature filled - some would say overkill.

## Project Structure

The website is made using Node.js (server), Typescript, SCSS (styles), Svelte (UI Library), SvelteKit (full stack web framework) and Docker (containerization for deployment).

The website includes a custom Content Management System made with SvelteKit. Content is stored in Firestore as documents and edited through the /admin interface. Pages consist of an ordered list of content blocks, each with its own editor and public renderer.

The project is configured to be deployed to Google Cloud Platform (gcp):

- Google Cloud Run is what hosts the website. It is a "serverless" runtime for Docker Containers.

- Google Firestore is the website database, a fast and flexible document database.

- Google Cloud Storage is used for file storage.

- Google Artifact Registry is used to upload and store container images, which are then used by Cloud Run.

The project follows the structure mandated by SvelteKit:

- `/static`: Static files, like icons and logos, that are built into the project

- `/src`: Project source code

  - `/src/routes`: Routes (the pages of the website)

    - `/src/routes/(public)`: Logic for the publicly accessible pages. Routes are resolved dynamically from page documents stored in Firestore rather than being hard-coded in SvelteKit.

    - `/src/routes/admin/`: Admin pages and API.

      - `/src/routes/admin/(admin-pages)`: The admin UI, where web pages and settings are edited.

      - `/src/routes/admin/api`: The admin api to communicate with the database from the admin frontend.

  - `/src/lib`: Reusable logic

    - `/src/lib/components`: Svelte components (typically reusable) for the entire website.

      - `/src/lib/components/admin`: Components used exclusively on admin pages, including input fields and content block editors.

      - `/src/lib/components/public`: Components used exclusively on the public website.

    - `/src/lib/functions`: Reusable functions and code, which does not have security requirements and can be used both in the browser and on the server.

    - `/src/lib/server`: Reusable functions and code, which, for security reasons, must only run on the server (protected by SvelteKit).

    - `/src/lib/types`: Typescript type definitions used during development exist.

    - `/src/lib/vendor`: Modified copies of code made by others, with their own licenses.

To develop a new content block `MyContent` for the website, the following must be made:

- `/src/lib/types/blocks.d.ts`: Should be modified to include `MyContentBlock` type for the data used by the block

- `/src/lib/components/public/blocks/MyContent.svelte`: The svelte component which displays the content block.

- `/src/lib/components/admin/block-editors/MyContentEditor.svelte`: The svelte component where admin users can define content for the block.

- `/src/lib/objects/availableContentBlocks.ts`: Add a new entry `myContent` to `availableContentBlocks`.

## Prerequisites

The website is developed and tested for Ubuntu Linux version 26.04 through the Windows Subsystem for Linux (WSL). It should also work on other distributions and operating systems.

Make sure you are running node.js v26.15.1 and npm 11.21.3.

If you just cloned the repo, start by running `npm install`.

You must define environment variables in `.env`. Copy `.env.example` to `.env` and fill out the required values.

You must be configured and authenticated with google cloud.

- Install the Google Cloud CLI (see [the install guide](https://docs.cloud.google.com/sdk/docs/install-sdk)).

- Sign in with `gcloud auth login`. You must have access to the Copenhagen Exhaust Trail Google Account.

- Set the current Google Cloud project with `gcloud config set project inner-melody-412909`.

- Authenticate Application Default Credentials with `gcloud auth application-default login`. This allows the app to access Firestore and Cloud Storage when running locally.

- Allow Docker to upload container images to Google Artifact Registry with `gcloud auth configure-docker europe-west1-docker.pkg.dev`.

If you are using VS Code, install the following extensions:

- `Svelte for VS Code` by `Svelte` (Svelte language support)

- `Prettier - Code formatting` by `Prettier` (format on save)

## Developing locally

To run the app locally in development configuration (with hot module reloading), make sure you are at the root of the project and enter `npm run dev`.

If you wish to test the app in production mode on your local system, run `npm run build` followed by `npm run preview`.

You can check for Svelte Errors using `npm run check` and format all files using Prettier with `npm run format`.

Run the unit tests with `npm test`, or use `npm run test:watch` to rerun them as you make changes. The tests are made with Vitest and never access the database or file storage.

Running the app locally in dev or preview will still use the same database and file storage as in production.

## Running docker container locally

To test the application locally, first make the docker image:

```(bash)
docker build --label app=cet-website -t cet-website .
```

Then run the container:

```(bash)
docker run --rm \
  -p 8080:8080 \
  -e GOOGLE_CLOUD_PROJECT=inner-melody-412909 \
  -e ORIGIN=http://localhost:8080 \
  -v ~/.config/gcloud:/root/.config/gcloud:ro \
  cet-website
```

This mounts your Google Cloud Application Default Credentials into the container and sets the project, so it can access Firestore and Cloud Storage. `ORIGIN` is needed to log in to the admin panel over http. None of this is necessary when the container runs on Cloud Run, where credentials and project are provided automatically and https is used.

The website is now available in production configuration at `localhost:8080`

Building again leaves the previous image behind without a name. `npm run deploy` removes these, or you can do it yourself with `docker image prune --filter label=app=cet-website`.

## Deploying to Google Cloud Run

Commit your changes, make sure Docker is running, and enter `npm run deploy`. Docker and the Google Cloud CLI must be set up as described in [Prerequisites](#prerequisites).

The script (`/scripts/deploy.ts`) does the following, and stops if anything fails:

1. Checks that everything is committed, and runs the unit tests and type checks.

2. Builds the docker image and uploads it to Google Artifact Registry as `cet-website:latest`.

3. Creates a new Cloud Run revision which receives no visitors yet, and tests that its front page works.

4. Sends all visitors to the new revision, and removes replaced images from your computer.

Settings made in Cloud Run, such as memory and environment variables, are kept. Note that `.env` is copied into the image, so the values on your computer are deployed too.

There are no version numbers. Instead, each revision has a `commit` label with the git commit it was built from.

### Changing the admin password

Enter `npm run adminpwd` and type the new password.

The script (`/scripts/adminpwd.ts`) changes the password both on the website and in your `.env`, and logs everyone out. It takes effect right away, so you don't need to deploy. The Google Cloud CLI must be set up as described in [Prerequisites](#prerequisites).

### Going back to an earlier version

The 3 latest images are kept, so you can go back to one of the two previous deployments. Find the name of the revision, then send all visitors to it:

```(bash)
gcloud run revisions list --service cet-website --region europe-west1 --format='table(name,active,creationTimestamp,labels.commit)'
gcloud run services update-traffic cet-website --region europe-west1 --to-revisions=<revision>=100
```

The next `npm run deploy` sends visitors to the newest version again.

### Cleanup of old images

Google Artifact Registry automatically deletes all but the 3 latest images, usually within a day. The rules are in `/scripts/artifact-cleanup-policy.json`. If you change them, apply them with:

```(bash)
gcloud artifacts repositories set-cleanup-policies cet-website --location=europe-west1 --policy=scripts/artifact-cleanup-policy.json --no-dry-run
```

## License

Copyright (C) 2023-2026 Sebastian Røysland Maltby

The source code is licensed under the GNU Affero General Public License, version 3 or later (see `LICENSE`). If you run a modified version on a website, you must offer its visitors the source code of that version.

The license does not cover:

- The name, logos and graphics of Copenhagen Exhaust Trail in `/static` and `/src/lib/assets`, and the content of the website, such as texts, photos, maps and routes. All rights are reserved by their owners.

- The logos of Facebook, Instagram and Sportstiming, which belong to those companies.

- The fonts in `/src/lib/assets/fonts`, which are licensed under the SIL Open Font License (see the files next to them).

`/src/lib/vendor/panmap` is a modified copy of code by Ryan Moore, under the same license as this project. See its README.
