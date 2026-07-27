# Copenhagen Exhaust Trail Website

This is the repo for the website for Copenhagen Exhaust Trail.

The website is made as a personal project to practice programming and web developing skills. Over the years it has become very polished and feature filled - some would say overkill.

## Project Structure

The website originally consisted of a frontend made with SvelteKit and a backend made with Strapi

Since july of 2026 the backend is being replaced with a new in-house solution, which simplifies the hosting and database requirements and makes it more approachable to develop more features in the future.

The website is made using Node.js (server), Typescript (scripts), SCSS (styles), Svelte (UI Library), SvelteKit (full stack web framework) and Docker (containerization for deployment).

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

- `/strapi`: The deprecated code for the old strapi backend (for now).

To develop a new content block `MyContent` for the website, the following must be made:

- `/src/lib/types/blocks.d.ts`: Should be modified to include `MyContentBlock` type for the data used by the block

- `/src/lib/components/public/blocks/MyContent.svelte`: The svelte component which displays the content block.

- `/src/lib/components/admin/block-editors/MyContentEditor.svelte`: The svelte component where admin users can define content for the block.

- `/src/lib/functions/availableContentBlocks.ts`: Add a new entry `myComponent` to `availableContentBlocks`.

## Prerequisites

The website is developed and tested for Ubuntu Linux version 26.04 through the Windows Subsystem for Linux (WSL). It should also work on other distributions and operating systems.

Make sure you are running node.js v26.5.0 and npm 11.17.0.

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

Running the app locally in dev or preview will still use the same database and file storage as in production.

---

If you are running the deprecated strapi backend, also run `npm run dev` at `./strapi`. and make sure the client has `PUBLIC_BACKEND=http://localhost:1337` in the .env.

This will still use the same database and file storage as in production.

## Running docker container locally

To test the application locally, first make the docker image:

```(bash)
docker build -t cet-website:x.x .
```

where `x.x` is the current app version. Then run the container:

```(bash)
docker run \
  -p 8080:8080 \
  -v ~/.config/gcloud:/root/.config/gcloud:ro \
  cet-website:x.x
```

This mounts your Google Cloud Application Default Credentials into the container so it can access Firestore and Cloud Storage. This is not necessary when the container runs on Cloud Run, where credentials are provided automatically.

The website is now available in production configuration at `localhost:8080`

---

The following is used if you wish to include the deprecated strapi backend:

To test it locally, make both docker images:

```(bash)
docker build -t cet-website:x.x .
docker build -t cet-strapi:x.x ./strapi
```

then get the IP address of your host machine by running `ipconfig` (windows) and finding the `IPv4 Address` for the adapter you are using (WiFi or Ethernet). You need to use this IP address to run the frontend container:

```(bash)
docker run -p 1337:1337 -d cet-strapi:x.x
docker run -p 8080:8080 -e PUBLIC_BACKEND=http://<ip>:1337 -d cet-website:x.x
```

where `<ip>` is the address you just got.

The website is now accessible at `localhost:8080` and the backend at `localhost:1337/admin`

## Deploying to Google Cloud Run

This is done manually. Follow the steps below.

As in the previous step, start by building the docker images.

Then tag the images with he remote image name/tag and push the image to the remote destination:

```(bash)
docker tag cet-website:x.x europe-west1-docker.pkg.dev/inner-melody-412909/cet-website/cet-website:x.x
docker push europe-west1-docker.pkg.dev/inner-melody-412909/cet-website/cet-website:x.x
```

Remember that Docker must be authenticated for Google Cloud. See [Prerequisites](#prerequisites).

Now the updated container image should be available in Google Container Registry.

Now navigate to Cloud Run in the GCP console and deploy a new revision with the updated image.

---

The following should only be used if you wish to include the deprecated strapi backend.

As in the previous step, start by making the docker images.

Tag the images with the remote image name and tag like

```(bash)
docker tag cet-strapi:x.x europe-west1-docker.pkg.dev/inner-melody-412909/cet-website/cet-strapi:x.x
docker tag cet-website:x.x europe-west1-docker.pkg.dev/inner-melody-412909/cet-website/cet-website:x.x
```

then push the images with

```(bash)
docker push europe-west1-docker.pkg.dev/inner-melody-412909/cet-website/cet-strapi:x.x
docker push europe-west1-docker.pkg.dev/inner-melody-412909/cet-website/cet-website:x.x
```

For the steps above to work you must be authenticated with `gcloud auth configure-docker europe-west1-docker.pkg.dev`

Now navigate to Google Cloud Run in the GCP admin console and create cloud run services with each of the two images. Make sure to set the `PUBLIC_BACKEND` environment variable to the URL of the backend from the Container settings when making the cet-website service.
