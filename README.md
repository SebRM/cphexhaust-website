# Copenhagen Exhaust Trail Website

The website consists of a frontend made with SvelteKit and a backend made with Strapi

## Developing locally

To run the app locally, enter `npm run dev` at both `.` and `./strapi`.

Make sure the client has `PUBLIC_BACKEND=http://localhost:1337` in the .env.

Please note that this will still use the same database and file storage as in production.

## Running docker containers locally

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

## Deploying docker containers to Google Cloud Run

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
