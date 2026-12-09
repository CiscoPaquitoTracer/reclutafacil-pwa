#!/bin/sh
# Mantiene el dominio de DuckDNS apuntando a la IP pública del EC2
# (la IP cambia si la instancia se detiene). Programarlo con cron:
#   */5 * * * * /home/ubuntu/reclutafacil/infra/duckdns.sh >/dev/null 2>&1
cd "$(dirname "$0")"
. ./.env
: "${DUCKDNS_SUBDOMAIN:?Falta DUCKDNS_SUBDOMAIN}" "${DUCKDNS_TOKEN:?Falta DUCKDNS_TOKEN}"
# ip vacía: DuckDNS toma la IP desde donde llega la petición
curl -fsS "https://www.duckdns.org/update?domains=${DUCKDNS_SUBDOMAIN}&token=${DUCKDNS_TOKEN}&ip=" && echo
