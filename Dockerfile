# Use the official alpine linux node image for the latest LTS version.
FROM node:26.15.1-alpine

# Create and change to the app directory.
WORKDIR /usr/src/app

# Set port and host to serve the app.
ENV PORT=8080
ENV HOST=0.0.0.0

# Allow uploads through the admin panel up to 20 MB. The default is only 512 KB.
# Must be larger than MAX_FILE_SIZE in src/lib/functions/validateFile.ts. Cloud Run itself allows at most 32 MB.
ENV BODY_SIZE_LIMIT=20M

# Copy application dependency manifests to the container image.
# A wildcard is used to ensure both package.json AND package-lock.json are copied.
# Copying this separately prevents re-running npm install on every code change.
COPY package*.json ./

# Install the exact dependency versions from package-lock.json.
RUN npm ci

# Copy local code to the container image.
COPY . .

# Build the application
RUN npm run build

# Open up the port
EXPOSE 8080

# Run the web service on container startup with the variables from .env. Variables set in Cloud Run take precedence.
CMD [ "node", "--env-file=.env", "build" ]