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
docker build -t cet-website:x.x .
```

where `x.x` is the current app version. Then run the container:

```(bash)
docker run \
  -p 8080:8080 \
  -e GOOGLE_CLOUD_PROJECT=inner-melody-412909 \
  -e ORIGIN=http://localhost:8080 \
  -v ~/.config/gcloud:/root/.config/gcloud:ro \
  cet-website:x.x
```

This mounts your Google Cloud Application Default Credentials into the container and sets the project, so it can access Firestore and Cloud Storage. `ORIGIN` is needed to log in to the admin panel over http. None of this is necessary when the container runs on Cloud Run, where credentials and project are provided automatically and https is used.

The website is now available in production configuration at `localhost:8080`

## Deploying to Google Cloud Run

This is done manually. Follow the steps below.

As in the previous step, start by building the docker images.

Then tag the images with the remote image name/tag and push the image to the remote destination:

```(bash)
docker tag cet-website:x.x europe-west1-docker.pkg.dev/inner-melody-412909/cet-website/cet-website:x.x
docker push europe-west1-docker.pkg.dev/inner-melody-412909/cet-website/cet-website:x.x
```

Remember that Docker must be authenticated for Google Cloud. See [Prerequisites](#prerequisites).

Now the updated container image should be available in Google Container Registry.

Now navigate to Cloud Run in the GCP console and deploy a new revision with the updated image.