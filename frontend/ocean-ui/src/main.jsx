import { StrictMode } from "react";
import { createRoot } from "react-dom/client";

import { QueryClientProvider } from "@tanstack/react-query";

import App from "./App.jsx";

import { AuthProvider } from "./context/AuthContext";
import { CallProvider } from "./context/CallContext";

import { queryClient } from "./config/queryClient";

import "leaflet/dist/leaflet.css";
import "./index.css";

/*
 * ============================================================
 * APPLICATION ROOT
 * ============================================================
 *
 * StrictMode:
 * Kiểm tra các vấn đề trong quá trình phát triển React.
 *
 * QueryClientProvider:
 * Cung cấp server state và API cache cho toàn bộ ứng dụng.
 *
 * AuthProvider:
 * Quản lý thông tin xác thực và phiên đăng nhập.
 *
 * CallProvider:
 * Giữ nguyên cơ chế quản lý cuộc gọi hiện tại.
 *
 * App:
 * Component gốc chứa hệ thống Router.
 */

createRoot(document.getElementById("root")).render(
    <StrictMode>
        <QueryClientProvider client={queryClient}>
            <AuthProvider>
                <CallProvider>
                    <App />
                </CallProvider>
            </AuthProvider>
        </QueryClientProvider>
    </StrictMode>
);
