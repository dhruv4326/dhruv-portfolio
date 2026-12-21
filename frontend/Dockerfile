# Builds the site and serves dist/ with Caddy on Railway's PORT.
FROM node:22-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
# "true" switches the voice assistant section on. It also needs the backend reachable at /api (not set up here).
ARG VITE_ENABLE_ASSISTANT=false
ENV VITE_ENABLE_ASSISTANT=$VITE_ENABLE_ASSISTANT
RUN npm run build

FROM caddy:2-alpine
COPY Caddyfile /etc/caddy/Caddyfile
COPY --from=build /app/dist /srv
# Railway sets PORT. 8080 is the fallback for running the image locally.
ENV PORT=8080
EXPOSE 8080
