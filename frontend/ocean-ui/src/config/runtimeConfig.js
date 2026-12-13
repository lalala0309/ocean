// ============================================================
// OCEAN RUNTIME CONFIGURATION
//
// LOCAL DEVELOPMENT:
// - Chạy npm run dev.
// - Đọc cấu hình từ file .env thông qua Vite.
//
// DOCKER / KUBERNETES:
// - Đọc cấu hình từ window.__OCEAN_CONFIG__.
// - Runtime Config được tạo khi container khởi động.
// - Nhận biến môi trường từ ConfigMap.
// - Không fallback về cấu hình Local.
// ============================================================


// ============================================================
// ENVIRONMENT
// ============================================================

const isDevelopment = import.meta.env.DEV;


// ============================================================
// RUNTIME CONFIGURATION
// ============================================================

const runtimeConfig =
    typeof window !== "undefined"
        ? window.__OCEAN_CONFIG__ ?? {}
        : {};


// ============================================================
// GET CONFIG VALUE
//
// Sử dụng toán tử ?? để giữ nguyên chuỗi rỗng.
//
// Local:
//   Chỉ đọc cấu hình Vite.
//
// Kubernetes:
//   Chỉ đọc Runtime Configuration.
// ============================================================

export function getConfig(key, fallback = "") {

    if (isDevelopment) {
        return import.meta.env[key] ?? fallback;
    }

    return runtimeConfig[key] ?? fallback;
}


// ============================================================
// API GATEWAY
//
// Local:
//   http://localhost:8080
//
// Kubernetes:
//   API_BASE_URL = ""
//
// Browser gọi cùng origin với Frontend.
// Nginx proxy request đến API Gateway trong Kubernetes.
// ============================================================

export const API_BASE_URL = String(
    getConfig(
        "VITE_API_BASE_URL",
        isDevelopment
            ? "http://localhost:8080"
            : ""
    )
)
    .trim()
    .replace(/\/+$/, "");


// ============================================================
// CALL WEBSOCKET
//
// Để trống nếu muốn tự động xác định từ API Gateway
// hoặc origin hiện tại của trình duyệt.
// ============================================================

export const CALL_WS_URL = String(
    getConfig("VITE_CALL_WS_URL", "")
).trim();


// ============================================================
// LEGACY OCEANPAY CONFIGURATION
// Giữ tương thích với các component hiện tại.
// ============================================================

export const OCEANPAY_RECEIVER_BANK = getConfig(
    "VITE_OCEANPAY_RECEIVER_BANK"
);

export const OCEANPAY_RECEIVER_ACCOUNT = getConfig(
    "VITE_OCEANPAY_RECEIVER_ACCOUNT"
);

export const OCEANPAY_RECEIVER_NAME = getConfig(
    "VITE_OCEANPAY_RECEIVER_NAME"
);


// ============================================================
// OCEAN BANNER CONFIGURATION
// ============================================================

export const OCEAN_BANNER_FILE = getConfig(
    "VITE_OCEAN_BANNER_FILE",
    "ocean-service-banner.png"
);

export const OCEAN_MAP_BANNER_FILE = getConfig(
    "VITE_OCEAN_MAP_BANNER_FILE",
    "ocean-map-banner.png"
);
