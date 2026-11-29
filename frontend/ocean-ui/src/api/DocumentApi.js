import { API_BASE_URL } from "./apiClient";

// =====================================================
// API CONFIGURATION
// =====================================================

const baseUrl = String(API_BASE_URL || "")
    .trim()
    .replace(/\/+$/, "");

const DOCUMENT_API_URL = baseUrl.endsWith("/api")
    ? `${baseUrl}/documents`
    : `${baseUrl}/api/documents`;

// =====================================================
// PUBLIC GET REQUEST
// =====================================================

async function getPublicData(url, signal) {
    const response = await fetch(url, {
        method: "GET",
        headers: {
            Accept: "application/json",
        },
        signal,
    });

    if (!response.ok) {
        const error = new Error(
            response.status === 404
                ? "Không tìm thấy tài liệu."
                : "Không thể tải tài liệu. Vui lòng thử lại."
        );

        error.status = response.status;

        throw error;
    }

    return response.json();
}

// =====================================================
// GET DOCUMENT LIST
// =====================================================

export function getHelpDocuments(signal) {
    return getPublicData(
        DOCUMENT_API_URL,
        signal
    );
}

// =====================================================
// GET DOCUMENT DETAIL
// =====================================================

export function getHelpDocument(slug, signal) {
    return getPublicData(
        `${DOCUMENT_API_URL}/${encodeURIComponent(slug)}`,
        signal
    );
}