#!/usr/bin/env bash
# Sube las claves del backend al proyecto bcnmap-api de Vercel (entorno production).
# Lee las claves de backend/.env y no las muestra en pantalla.
# Uso, desde la raíz del repo:  bash deploy/vercel-env.sh
set -euo pipefail

cd "$(dirname "$0")/../backend"

if [ ! -d .vercel ]; then
  echo "Falta enlazar el proyecto: ejecuta 'vercel link --project bcnmap-api' en backend/"
  exit 1
fi

get() {
  grep -E "^$1=" .env 2>/dev/null | head -1 | cut -d= -f2- | sed -e 's/^"//' -e 's/"$//'
}

add() {
  local name=$1 value=$2
  if [ -z "$value" ]; then
    echo "· $name: vacío en backend/.env, lo salto"
    return
  fi
  vercel env rm "$name" production --yes >/dev/null 2>&1 || true
  printf '%s' "$value" | vercel env add "$name" production >/dev/null
  echo "✓ $name"
}

read -rsp "Pega tu API key de Stadia Maps (no se verá): " STADIA_KEY
echo

add APP_KEY "$(php artisan key:generate --show)"
for name in GROQ_API_KEY OPENWEATHER_API_KEY AQICN_API_KEY TMB_APP_ID TMB_APP_KEY FOURSQUARE_API_KEY OPENTRIPMAP_API_KEY; do
  add "$name" "$(get "$name")"
done
add VALHALLA_ROUTE_URL "https://api.stadiamaps.com/route/v1?api_key=${STADIA_KEY}"
add CORS_ALLOWED_ORIGINS "https://bcnmap.vercel.app"

echo
echo "Listo. Avisa a Claude para desplegar."
