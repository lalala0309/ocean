import { API_BASE_URL } from "./apiClient";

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

// Public endpoints: do not attach authentication credentials.
const CACHE_TTL = 5 * 60 * 1000;
const CACHE_LIMIT = 50;
const cache = new Map<string, {
    data: unknown;
    expiresAt: number;
}>();

export class DocumentRequestError extends Error {
    constructor(message: string, public readonly status: number) {
        super(message);
        this.name = "DocumentRequestError";
    }
}

function getBaseUrl(): string {
    const base = String(API_BASE_URL || "")
        .trim()
        .replace(/\/+$/, "");

    if (!/^https?:\/\/[^/]+/i.test(base)) {
        throw new Error("Chưa cấu hình EXPO_PUBLIC_API_URL hợp lệ.");
    }

    return base.endsWith("/api")
        ? `${base}/documents`
        : `${base}/api/documents`;
}

function checkAbort(signal?: AbortSignal) {
    if (signal?.aborted) {
        const error = new Error("Yêu cầu đã bị hủy.");
        error.name = "AbortError";
        throw error;
    }
}

function normalizeSummary(value: unknown): DocumentSummary {
    if (!value || typeof value !== "object") {
        throw new Error("Thông tin tài liệu không hợp lệ.");
    }

    const item = value as Record<string, unknown>;
    if (
        typeof item.slug !== "string" || !item.slug.trim() ||
        typeof item.title !== "string" || !item.title.trim()
    ) {
        throw new Error("Thông tin tài liệu không hợp lệ.");
    }

    const order = typeof item.order === "number" ||
        (typeof item.order === "string" && item.order.trim())
        ? Number(item.order)
        : NaN;

    return {
        slug: item.slug,
        title: item.title,
        description: typeof item.description === "string" ? item.description : "",
        version: typeof item.version === "string" ? item.version : "",
        order: Number.isFinite(order) ? order : Number.MAX_SAFE_INTEGER,
    };
}

// Cache only validated responses; never cache errors or aborted requests.
async function read<T>(
    path: string,
    validate: (data: unknown) => T,
    signal?: AbortSignal,
    refresh = false,
): Promise<T> {
    checkAbort(signal);
    const url = `${getBaseUrl()}${path}`;
    const cached = cache.get(url);

    if (!refresh && cached && cached.expiresAt > Date.now()) {
        return cached.data as T;
    }

    const controller = new AbortController();
    const cancel = () => controller.abort();
    signal?.addEventListener("abort", cancel);
    if (signal?.aborted) cancel();

    const configured = Number(process.env.EXPO_PUBLIC_API_TIMEOUT);
    const timeoutMs = Number.isFinite(configured) && configured > 0
        ? configured
        : 60000;
    let timedOut = false;
    const timer = setTimeout(() => {
        timedOut = true;
        controller.abort();
    }, timeoutMs);

    try {
        const response = await fetch(url, {
            method: "GET",
            headers: { Accept: "application/json" },
            signal: controller.signal,
        });

        if (!response.ok) {
            throw new DocumentRequestError(
                response.status === 404
                    ? "Không tìm thấy tài liệu."
                    : "Không thể tải tài liệu. Vui lòng thử lại.",
                response.status,
            );
        }

        const data = validate(await response.json());
        checkAbort(signal);
        if (timedOut) throw new Error("Tải tài liệu quá thời gian chờ.");

        const now = Date.now();
        for (const [key, item] of cache) {
            if (item.expiresAt <= now) cache.delete(key);
        }
        cache.delete(url);
        if (cache.size >= CACHE_LIMIT) {
            const first = cache.keys().next().value;
            if (first !== undefined) cache.delete(first);
        }
        cache.set(url, { data, expiresAt: now + CACHE_TTL });
        return data;
    } catch (error) {
        checkAbort(signal);
        if (timedOut) throw new Error("Tải tài liệu quá thời gian chờ. Vui lòng thử lại.");
        throw error;
    } finally {
        clearTimeout(timer);
        signal?.removeEventListener("abort", cancel);
    }
}

export async function getHelpDocuments(
    signal?: AbortSignal,
    refresh = false,
): Promise<DocumentSummary[]> {
    const data = await read("", (raw) => {
        if (!Array.isArray(raw)) {
            throw new Error("Danh mục tài liệu không hợp lệ.");
        }
        return raw.map(normalizeSummary).sort((a, b) => a.order - b.order);
    }, signal, refresh);
    return data.map(item => ({ ...item }));
}

export async function getHelpDocument(
    slug: string,
    signal?: AbortSignal,
    refresh = false,
): Promise<DocumentDetail> {
    if (typeof slug !== "string" || !slug.trim()) {
        throw new Error("Mã tài liệu không hợp lệ.");
    }

    const data = await read(`/${encodeURIComponent(slug)}`, (raw) => {
        const summary = normalizeSummary(raw);
        const item = raw as Record<string, unknown>;
        if (summary.slug !== slug || typeof item.content !== "string") {
            throw new Error("Nội dung tài liệu không hợp lệ.");
        }
        return { ...summary, content: item.content };
    }, signal, refresh);
    return { ...data };
}
