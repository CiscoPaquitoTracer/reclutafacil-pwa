#!/bin/sh
# Primera emisión del certificado SSL (solo se corre una vez en el EC2).
# nginx necesita un certificado para arrancar en 443, así que:
#   1) se crea uno temporal autofirmado, 2) se levanta nginx,
#   3) certbot obtiene el real por el reto HTTP y 4) nginx se recarga.
# Después, el contenedor certbot lo renueva solo.
set -e
cd "$(dirname "$0")"
[ -f .env ] || { echo "Falta infra/.env (copia .env.example)"; exit 1; }
. ./.env
: "${DOMAIN:?Falta DOMAIN}" "${EMAIL:?Falta EMAIL}"

LIVE="certbot/conf/live/$DOMAIN"
mkdir -p "$LIVE" certbot/www

echo "→ Certificado temporal para $DOMAIN"
docker run --rm -v "$PWD/certbot/conf:/etc/letsencrypt" --entrypoint openssl certbot/certbot \
  req -x509 -nodes -newkey rsa:2048 -days 1 \
  -keyout "/etc/letsencrypt/live/$DOMAIN/privkey.pem" \
  -out "/etc/letsencrypt/live/$DOMAIN/fullchain.pem" -subj "/CN=localhost"

echo "→ Levantando nginx"
docker network inspect proxy-net >/dev/null 2>&1 || docker network create proxy-net
docker compose up -d nginx

echo "→ Quitando el temporal y pidiendo el certificado real a Let's Encrypt"
rm -rf "certbot/conf/live/$DOMAIN" "certbot/conf/archive/$DOMAIN" "certbot/conf/renewal/$DOMAIN.conf"
docker compose run --rm --entrypoint certbot certbot certonly --webroot -w /var/www/certbot \
  -d "$DOMAIN" --email "$EMAIL" --agree-tos --no-eff-email --non-interactive

echo "→ Recargando nginx"
docker compose exec nginx nginx -s reload
docker compose up -d
echo "Listo: https://$DOMAIN"
