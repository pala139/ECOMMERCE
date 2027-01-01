#!/bin/sh
set -eu

# Local Compose keeps its existing API proxy. On Render, use a separate
# template and start Nginx directly, rather than a shell-based Docker command.
if [ "${RENDER:-}" = "true" ]; then
    : "${BACKEND_HOST:?Set BACKEND_HOST to the existing API hostname}"
    case "$BACKEND_HOST" in
        *[!a-zA-Z0-9.-]*|.*|*.) echo "Invalid BACKEND_HOST" >&2; exit 1 ;;
    esac
    export PORT="${PORT:-10000}"
    export BACKEND_HOST
    export NGINX_ENVSUBST_FILTER='^(PORT|BACKEND_HOST)$'
    mkdir -p /etc/nginx/templates
    cp /etc/nginx/render.conf.template /etc/nginx/templates/default.conf.template
    exec /docker-entrypoint.sh nginx -g 'daemon off;'
fi
exec /docker-entrypoint.sh "$@"
