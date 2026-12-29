#!/usr/bin/env bash
# Compila acá y levanta el sitio en la Pi. Correr desde Git Bash:
#   PI_HOST=usuario@ip-de-la-pi ./deploy/pi.sh
set -euo pipefail

: "${PI_HOST:?Falta PI_HOST, por ejemplo usuario@192.168.1.10}"
PI_DIR="${PI_DIR:-corne-web}" # relativo al home de la Pi

cd "$(dirname "$0")/.."
npm ci
# Astro no arranca con un Node más viejo que este; npx evita tocar el instalado.
astro() { npx --yes --package node@22.23.4 -- node node_modules/astro/bin/astro.mjs "$@"; }
astro check
astro build

tar -cf - -C deploy Dockerfile nginx.conf docker-compose.yml -C .. dist |
  ssh "$PI_HOST" "set -e; mkdir -p '$PI_DIR'; cd '$PI_DIR'; rm -rf dist; tar -xf -; docker compose up -d --build"
