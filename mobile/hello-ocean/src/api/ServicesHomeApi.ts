import apiClient, { authHeaders } from "./apiClient";

export type HomeGroup = "discovery" | "promotions" | "popular";
export type HomePage = { content: any[]; hasNext: boolean; nextCursor: string | null };

function config(token: string, signal?: AbortSignal) {
    return { headers: authHeaders(token), signal, timeout: 15000 };
}
export function toHomeArray(value: any): any[] {
    if (Array.isArray(value)) return value;
    if (value && typeof value === "object") {
        for (const key of ["content", "data", "items", "services", "results"]) {
            if (value[key] == null) continue;
            try { return toHomeArray(value[key]); } catch { /* try next envelope */ }
        }
    }
    throw new Error("Dữ liệu danh sách không hợp lệ.");
}
export async function getHomeCategories(token: string, signal?: AbortSignal) {
    const { data } = await apiClient.get("/api/service-categories/home", config(token, signal));
    return toHomeArray(data);
}
async function getHomeCards(path: string, token: string, signal?: AbortSignal) {
    const { data } = await apiClient.get(path, config(token, signal));
    if (!Array.isArray(data?.services) || !Array.isArray(data?.providers)) {
        throw new Error("Dữ liệu Home không hợp lệ.");
    }
    return { services: data.services, providers: data.providers };
}
export const getHomeDiscovery = (token: string, signal?: AbortSignal) =>
    getHomeCards("/api/search/home/discovery", token, signal);
export const getHomePromotions = (token: string, signal?: AbortSignal) =>
    getHomeCards("/api/search/home/promotions", token, signal);
export async function getHomeServicePage(token: string, group: HomeGroup, cursor: string | null, signal?: AbortSignal): Promise<HomePage> {
    const { data } = await apiClient.get("/api/search/home/services", {
        ...config(token, signal), params: { group, cursor, size: 20 },
    });
    if (!Array.isArray(data?.content)) throw new Error("Dữ liệu phân trang không hợp lệ.");
    const nextCursor = data.nextCursor == null ? null : String(data.nextCursor);
    if (data.hasNext && (!nextCursor || nextCursor === cursor)) throw new Error("Cursor phân trang không hợp lệ.");
    return { content: data.content, hasNext: Boolean(data.hasNext && nextCursor), nextCursor };
}
export async function getHomeRecommendations(token: string, userId: number, page: number, signal?: AbortSignal) {
    if (!Number.isSafeInteger(userId) || userId <= 0) throw new Error("Mã khách hàng không hợp lệ.");
    const { data } = await apiClient.get(`/api/recommendations/users/${userId}`, {
        ...config(token, signal), params: { page, size: 8 },
    });
    const content = toHomeArray(data);
    return { content, hasNext: typeof data?.hasNext === "boolean" ? data.hasNext : content.length === 8 };
}
export async function getHomeFavorites(token: string, signal?: AbortSignal) {
    const { data } = await apiClient.get("/api/favorites/services", config(token, signal));
    return toHomeArray(data);
}
export async function setHomeFavorite(token: string, serviceId: number, liked: boolean) {
    const path = `/api/favorites/services/${serviceId}`;
    if (liked) await apiClient.post(path, null, config(token));
    else await apiClient.delete(path, config(token));
}
