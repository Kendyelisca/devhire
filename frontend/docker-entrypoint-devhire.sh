#!/bin/sh
set -eu

DEVHIRE_REAL_IP_TRUST=""
DEVHIRE_TUNNEL_TRUST_ENTRY=""

case "${DEVHIRE_CLOUDFLARE_TUNNEL:-false}" in
    true)
        gateway="$(ip -4 route show default | awk '$1 == "default" && $2 == "via" { print $3; exit }')"

        case "$gateway" in
            ''|*[!0-9.]*)
                echo "ERROR: Invalid Docker gateway" >&2
                exit 1
                ;;
        esac

        DEVHIRE_REAL_IP_TRUST="set_real_ip_from $gateway/32;"
        DEVHIRE_TUNNEL_TRUST_ENTRY="$gateway 1;"

        echo "DevHire trusted proxy: $gateway"
        ;;
    false)
        echo "DevHire Cloudflare proxy trust disabled"
        ;;
    *)
        echo "ERROR: Invalid Cloudflare tunnel setting" >&2
        exit 1
        ;;
esac

export DEVHIRE_REAL_IP_TRUST DEVHIRE_TUNNEL_TRUST_ENTRY

envsubst '$DEVHIRE_REAL_IP_TRUST $DEVHIRE_TUNNEL_TRUST_ENTRY' \
    < /etc/nginx/devhire.conf.template \
    > /etc/nginx/conf.d/devhire.conf.tmp

mv /etc/nginx/conf.d/devhire.conf.tmp \
   /etc/nginx/conf.d/default.conf

nginx -t
