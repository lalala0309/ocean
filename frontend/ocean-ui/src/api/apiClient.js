import axios from "axios";

import {
    API_BASE_URL as RUNTIME_API_BASE_URL,
} from "../config/runtimeConfig";


// =====================================================
// API BASE URL
// =====================================================
//
// Giữ export này để toàn bộ code cũ vẫn dùng được:
//
// import { API_BASE_URL } from "./apiClient";
//
export const API_BASE_URL =
    RUNTIME_API_BASE_URL;


// =====================================================
// AXIOS CLIENT
// =====================================================

const apiClient = axios.create({
    baseURL:
        API_BASE_URL || undefined,
});


// =====================================================
// AUTH HEADER
// =====================================================

export const authHeaders = (token) => {

    if (!token) {
        return {};
    }

    return {
        Authorization: `Bearer ${token}`,
    };
};


// =====================================================
// RESOLVE API URL
// =====================================================

export const resolveApiUrl = (url) => {

    if (!url) {
        return "";
    }

    const value =
        String(url).trim();


    // URL tuyệt đối thì giữ nguyên
    if (
        value.startsWith("http://")
        || value.startsWith("https://")
        || value.startsWith("blob:")
        || value.startsWith("data:")
    ) {
        return value;
    }


    const path =
        value.startsWith("/")
            ? value
            : `/${value}`;


    // Kubernetes:
    //
    // API_BASE_URL=""
    //
    // => giữ relative URL:
    //
    // /api/...
    // /uploads/...
    //
    // Browser gọi cùng origin ocean-web,
    // Nginx sẽ proxy sang ocean-api-gateway.
    if (!API_BASE_URL) {
        return path;
    }


    // Local:
    //
    // API_BASE_URL=http://localhost:8080
    return `${API_BASE_URL}${path}`;
};


// =====================================================
// WEBSOCKET BASE URL
// =====================================================
//
// Local:
// http://localhost:8080
//      ↓
// ws://localhost:8080
//
// Kubernetes:
// API_BASE_URL=""
//      ↓
// window.location.origin
// http://172.20.10.6:30080
//      ↓
// ws://172.20.10.6:30080
//
const websocketHttpBase =
    API_BASE_URL
        ? API_BASE_URL
        : window.location.origin;


export const WS_BASE_URL =
    websocketHttpBase.replace(
        /^http/,
        "ws"
    );


export default apiClient;
