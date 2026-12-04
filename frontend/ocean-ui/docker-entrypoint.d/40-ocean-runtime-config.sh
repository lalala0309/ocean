#!/bin/sh

set -eu

# ============================================================
# KIỂM TRA API GATEWAY URL
# Không khởi động Nginx với cấu hình Gateway bị thiếu.
# ============================================================

: "${API_GATEWAY_URL:?API_GATEWAY_URL is required}"


# ============================================================
# ESCAPE JAVASCRIPT STRING
# Xử lý dấu ngoặc kép và dấu backslash.
# Các biến cấu hình phải là chuỗi một dòng.
# ============================================================

escape_js() {
    printf '%s' "$1" | sed 's/\\/\\\\/g; s/"/\\"/g'
}


# ============================================================
# RUNTIME CONFIGURATION
#
# VITE_API_BASE_URL="" nghĩa là browser gọi cùng origin.
# Nginx chịu trách nhiệm proxy đến API Gateway.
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

# Kiểm tra cấu hình trước khi Nginx khởi động.
nginx -t
