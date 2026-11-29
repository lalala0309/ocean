export interface DocumentSummary {
    slug: string;
    title: string;
    description: string;
    version: string;
    order: number;
}

export interface DocumentDetail extends DocumentSummary {
    content: string;
}

const CACHE_TTL = 5 * 60 * 1000;
const cache = new Map<string, { data: unknown; expiresAt: number }>();

function getBaseUrl(): string {
    const base = (process.env.EXPO_PUBLIC_API_URL ?? "")
        .trim()
        .replace(/\/+$/, "");

    if (!base) {
        throw new Error("Chưa cấu hình EXPO_PUBLIC_API_URL.");
    }

    return base.endsWith("/api")
        ? `${base}/documents`
        : `${base}/api/documents`;
}

async function read<T>(path: string, signal?: AbortSignal, refresh = false): Promise<T> {
    const url = `${getBaseUrl()}${path}`;
    const cached = cache.get(url);

    if (!refresh && cached && cached.expiresAt > Date.now()) {
        return cached.data as T;
    }

    const response = await fetch(url, {
        headers: { Accept: "application/json" },
        signal,
    });

    if (!response.ok) {
        throw new Error(response.status === 404
            ? "Không tìm thấy tài liệu."
            : `Không thể tải tài liệu (${response.status}).`);
    }

    const data = await response.json() as T;
    cache.set(url, { data, expiresAt: Date.now() + CACHE_TTL });
    return data;
}

export async function getHelpDocuments(signal?: AbortSignal, refresh = false) {
    const data = await read<DocumentSummary[]>("", signal, refresh);
    if (!Array.isArray(data)) {
        throw new Error("Danh mục tài liệu không hợp lệ.");
    }
    return [...data].sort((a, b) => a.order - b.order);
}

export async function getHelpDocument(slug: string, signal?: AbortSignal, refresh = false) {
    const data = await read<DocumentDetail>(`/${encodeURIComponent(slug)}`, signal, refresh);
    if (data?.slug !== slug || typeof data.content !== "string") {
        throw new Error("Nội dung tài liệu không hợp lệ.");
    }
    return data;
}
