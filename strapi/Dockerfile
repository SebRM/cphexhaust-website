# Use the official Node.js image as a parent image
FROM node:18.16.0-alpine

# Set the working directory in the container
WORKDIR /usr/src/app

# Copy the package.json and package-lock.json
COPY package*.json ./

# Install Strapi dependencies
RUN npm install

# Copy the rest of the application code into the container
COPY . .

# Set NODE_ENV to production
ENV NODE_ENV=production

# Run the Strapi build command
RUN npm run build

# Patch admin bundle to replace hardcoded localhost with relative paths (bug in strapi)
RUN find . -name "*.js" -type f ! -path "*/node_modules/*" -exec sed -i 's|http://localhost:1337|""|g; s|'"'"'http://localhost:1337'"'"'|""|g' {} + 2>/dev/null || true

# Open port 1337
EXPOSE 1337

# Run Strapi
CMD ["npm", "start"]