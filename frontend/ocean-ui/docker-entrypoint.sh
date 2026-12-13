#!/bin/sh

set -eu

# ============================================================
# KIEM TRA CAU HINH API GATEWAY
# ============================================================

: "${API_GATEWAY_URL:?API_GATEWAY_URL is required}"


# ============================================================
# ESCAPE JAVASCRIPT STRING
# ============================================================

escape_js() {
    printf '%s' "$1" | sed 's/\\/\\\\/g; s/"/\\"/g'
}


# ============================================================
# RUNTIME CONFIGURATION
#
# Doc cau hinh tu bien moi truong Kubernetes.
# Khong su dung file .env cua Local.
# ============================================================

cat > /usr/share/nginx/html/runtime-config.js <<EOF
window.__OCEAN_CONFIG__ = {
    VITE_API_BASE_URL: "$(escape_js "${VITE_API_BASE_URL:-}")",
    VITE_CALL_WS_URL: "$(escape_js "${VITE_CALL_WS_URL:-}")",

    VITE_OCEANPAY_RECEIVER_BANK: "$(escape_js "${VITE_OCEANPAY_RECEIVER_BANK:-}")",
    VITE_OCEANPAY_RECEIVER_ACCOUNT: "$(escape_js "${VITE_OCEANPAY_RECEIVER_ACCOUNT:-}")",
    VITE_OCEANPAY_RECEIVER_NAME: "$(escape_js "${VITE_OCEANPAY_RECEIVER_NAME:-}")",

    VITE_OCEAN_BANNER_FILE: "$(escape_js "${VITE_OCEAN_BANNER_FILE:-ocean-service-banner.png}")",
    VITE_OCEAN_MAP_BANNER_FILE: "$(escape_js "${VITE_OCEAN_MAP_BANNER_FILE:-ocean-map-banner.png}")"
};
EOF

echo "[Ocean] Runtime configuration generated successfully."


# ============================================================
# KIEM TRA CAU HINH NGINX
# ============================================================

nginx -t
