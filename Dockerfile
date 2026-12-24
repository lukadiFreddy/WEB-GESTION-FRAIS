# Site en ligne : on construit Angular, puis Caddy sert les fichiers et transmet /api à Laravel
FROM node:24-alpine AS site
WORKDIR /site
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
RUN npx ng build

FROM caddy:2-alpine
COPY Caddyfile /etc/caddy/Caddyfile
COPY --from=site /site/dist/WEB-GESTION-FRAIS/browser /srv
