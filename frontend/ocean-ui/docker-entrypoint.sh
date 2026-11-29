#!/bin/sh

set -eu

# ============================================================
# KIỂM TRA CẤU HÌNH API GATEWAY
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
# Đọc cấu hình từ biến môi trường Kubernetes.
# Không sử dụng file .env của Local.
# ============================================================

cat > /usr/share/nginx/html/runtime-config.js <<EOF
window.__OCEAN_CONFIG__ = {
    VITE_API_BASE_URL: "$(escape_js "${VITE_API_BASE_URL:-}")",
    VITE_GOOGLE_CLIENT_ID: "$(escape_js "${VITE_GOOGLE_CLIENT_ID:-}")",
    VITE_GOOGLE_REDIRECT_URI: "$(escape_js "${VITE_GOOGLE_REDIRECT_URI:-}")",
    VITE_OCEANPAY_RECEIVER_BANK: "$(escape_js "${VITE_OCEANPAY_RECEIVER_BANK:-}")",
    VITE_OCEANPAY_RECEIVER_ACCOUNT: "$(escape_js "${VITE_OCEANPAY_RECEIVER_ACCOUNT:-}")",
    VITE_OCEANPAY_RECEIVER_NAME: "$(escape_js "${VITE_OCEANPAY_RECEIVER_NAME:-}")"
};
EOF

echo "[Ocean] Runtime configuration generated successfully."

# Kiểm tra cấu hình Nginx.
nginx -t
