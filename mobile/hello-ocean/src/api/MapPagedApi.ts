import apiClient, { getAuthHeaders } from "./apiClient";

export type MapResultType = "providers" | "services";
export type MapPageState = { page: number; hasNext: boolean };
export type MapPageInfo = Record<MapResultType, MapPageState> & {
    searchId: string;
    totalProviders: number;
    totalServices: number;
};
export type MapResultPage = MapPageState & { content: any[] };
export type MapSearchResult = Omit<MapPageInfo, MapResultType> & {
    providers: MapResultPage;
    services: MapResultPage;
    markers: any[];
};
export type PagedMapSearchPayload = {
    latitude: number;
    longitude: number;
    serviceCategoryId?: number | null;
    keyword?: string | null;
    radiusKm: number;
    minPrice?: number | null;
    maxPrice?: number | null;
    sort?: string;
};
const BASE = "/api/search/map-providers/paged";
const headersFor = async (token?: string | null) => token
    ? { Authorization: `Bearer ${token}` }
    : await getAuthHeaders();

function validatePage(value: any): MapResultPage {
    if (!Array.isArray(value?.content) || !Number.isInteger(value.page) ||
        value.page < 0 || typeof value.hasNext !== "boolean") {
        throw new Error("Dữ liệu phân trang bản đồ không hợp lệ.");
    }
    return value;
}

export async function startPagedMapSearch(
    payload: PagedMapSearchPayload, token?: string | null, signal?: AbortSignal,
): Promise<MapSearchResult> {
    const { data } = await apiClient.post<MapSearchResult>(BASE, payload, {
        headers: await headersFor(token), signal,
    });
    if (typeof data?.searchId !== "string" || !data.searchId.trim() ||
        !Array.isArray(data.markers) || !Number.isSafeInteger(data.totalProviders) ||
        data.totalProviders < 0 || !Number.isSafeInteger(data.totalServices) || data.totalServices < 0) {
        throw new Error("Dữ liệu phiên tìm kiếm bản đồ không hợp lệ.");
    }
    return { ...data, providers: validatePage(data.providers), services: validatePage(data.services) };
}

export async function getPagedMapResults(
    searchId: string, type: MapResultType, page: number, token?: string | null, signal?: AbortSignal,
): Promise<MapResultPage> {
    const { data } = await apiClient.get(`${BASE}/${encodeURIComponent(searchId)}`, {
        params: { type, page }, headers: await headersFor(token), signal,
    });
    const result = validatePage(data);
    if (result.page !== page) throw new Error("Trang kết quả không khớp yêu cầu.");
    return result;
}

export async function getPagedMapProvider(
    searchId: string, providerId: number | string, token?: string | null, signal?: AbortSignal,
): Promise<any> {
    const { data } = await apiClient.get(
        `${BASE}/${encodeURIComponent(searchId)}/provider/${encodeURIComponent(String(providerId))}`,
        { headers: await headersFor(token), signal },
    );
    if (!data || String(data.providerId) !== String(providerId)) {
        throw new Error("Dữ liệu nhà cung cấp không hợp lệ.");
    }
    return data;
}
