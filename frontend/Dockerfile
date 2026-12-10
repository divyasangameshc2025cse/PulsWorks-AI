# syntax=docker/dockerfile:1

ARG NODE_VERSION=26.13.1
FROM node:${NODE_VERSION}-alpine

# Set environment to development so Vite and React dev tools work properly
ENV NODE_ENV=development

WORKDIR /usr/src/app

# Install ALL dependencies (including devDependencies like Vite and @vitejs/plugin-react)
RUN --mount=type=bind,source=package.json,target=package.json \
    --mount=type=bind,source=package-lock.json,target=package-lock.json \
    --mount=type=cache,target=/root/.npm \
    npm ci

# Ensure the 'node' user owns /usr/src/app and all copied files
COPY --chown=node:node . .
RUN chown -R node:node /usr/src/app

# Switch to the non-root user
USER node

# Expose Vite's default port (or 8080 if you configured Vite to use 8080)
EXPOSE 5173

# Run Vite with --host so it is accessible outside the container
CMD ["npm", "run", "dev", "--", "--host"]
