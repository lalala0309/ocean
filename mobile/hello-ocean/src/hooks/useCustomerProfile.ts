import { useEffect, useRef, useState } from "react";
import { Alert } from "react-native";
import * as ImagePicker from "expo-image-picker";

import { API_BASE_URL } from "../api/apiClient";
import {
    getProfile,
    updateProfile,
    uploadAvatar,
    uploadCover,
} from "../api/UserApi";
import { getCustomerActivityStatistics } from "../api/BookingApi";
import { getMyReviewCount } from "../api/ReviewApi";
import { getFavoriteServices } from "../api/FavoriteApi";
import { useAuth } from "./useAuth";

// =====================================================
// TYPES AND DISPLAY HELPERS
// =====================================================

export type Profile = {
    fullName: string;
    email: string;
    phone: string;
    gender: string;
    dateOfBirth: string;
    createdAt: string;
    avatarUrl: string;
    coverUrl: string;
    reputationScore: number | null;
    status: string | null;
};

export type ActivityStats = {
    completedBookings: number | null;
    totalSpending: number | null;
    totalReviews: number | null;
    totalFavorites: number | null;
};

export const emptyProfile: Profile = {
    fullName: "",
    email: "",
    phone: "",
    gender: "",
    dateOfBirth: "",
    createdAt: "",
    avatarUrl: "",
    coverUrl: "",
    reputationScore: null,
    status: null,
};

const emptyStats: ActivityStats = {
    completedBookings: null,
    totalSpending: null,
    totalReviews: null,
    totalFavorites: null,
};

const stringValue = (value: unknown): string =>
    typeof value === "string" ? value : "";

export function normalizeNumber(value: unknown): number | null {
    if (
        (typeof value !== "number" && typeof value !== "string") ||
        (typeof value === "string" && !value.trim())
    ) {
        return null;
    }
    const n = Number(value);
    return Number.isFinite(n) && n >= 0 ? n : null;
}

function unwrap(value: any) {
    return value?.data ?? value;
}

export function normalizeProfile(value: any): Profile {
    const data = unwrap(value);
    if (!data || typeof data !== "object" || Array.isArray(data)) {
        throw new Error("Dữ liệu hồ sơ không hợp lệ.");
    }
    const genders: Record<string, string> = {
        MALE: "Nam",
        FEMALE: "Nữ",
        OTHER: "Khác",
        Nam: "Nam",
        "Nữ": "Nữ",
        "Khác": "Khác",
    };
    const score = normalizeNumber(data.reputationScore);
    return {
        fullName: stringValue(data.fullName),
        email: stringValue(data.email),
        phone: stringValue(data.phone),
        gender: genders[data.gender] ?? "",
        dateOfBirth: stringValue(data.dateOfBirth),
        createdAt: stringValue(data.createdAt),
        avatarUrl: stringValue(data.avatarUrl),
        coverUrl: stringValue(data.coverUrl),
        reputationScore: score !== null && score <= 100 ? score : null,
        status: stringValue(data.status) || null,
    };
}

export function resolveProfileImageUrl(value?: string | null): string | undefined {
    const path = value?.trim();
    if (!path) return undefined;
    const base = API_BASE_URL.replace(/\/+$/, "");

    // Only rewrite loopback URLs for existing uploaded files.
    const loopback = path.match(/^https?:\/\/(?:localhost|127\.0\.0\.1|0\.0\.0\.0|\[::1\])(?::\d+)?(\/uploads\/[^\s]*)$/i);
    if (loopback) return base + loopback[1];
    if (/^(https?:\/\/|file:|content:)/i.test(path)) return path;
    if (/^[a-z][a-z\d+.-]*:/i.test(path) || path.startsWith("//")) return undefined;
    return `${base}/${path.replace(/^\/+/, "")}`;
}

export function normalizeStats(booking: any, review: any, favorite: any): ActivityStats {
    const b = unwrap(booking);
    const r = unwrap(review);
    const list = [favorite, favorite?.content, favorite?.data, favorite?.data?.content].find(Array.isArray);
    return {
        completedBookings: normalizeNumber(b?.completedBookings),
        totalSpending: normalizeNumber(b?.totalSpending),
        totalReviews: normalizeNumber(r?.totalReviews),
        totalFavorites: list ? list.length : null,
    };
}

export function validBirthDate(value: string): boolean {
    if (!value) return true;
    if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
    const time = Date.parse(value);
    if (!Number.isFinite(time) || new Date(time).toISOString().slice(0, 10) !== value) return false;
    const now = new Date();
    const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
    return value <= today;
}

export function buildProfilePayload(form: Profile, original: Profile) {
    const payload: Record<string, string> = {};
    const genders: Record<string, string> = { Nam: "MALE", "Nữ": "FEMALE", "Khác": "OTHER", "": "" };
    if (form.fullName.trim() !== original.fullName) payload.fullName = form.fullName.trim();
    if (form.phone.trim() !== original.phone) payload.phone = form.phone.trim();
    if (form.gender !== original.gender) payload.gender = genders[form.gender] ?? form.gender;
    if (form.dateOfBirth !== original.dateOfBirth) payload.dateOfBirth = form.dateOfBirth;
    return payload;
}

function errorMessage(error: any, fallback: string): string {
    return stringValue(error?.response?.data?.message) || stringValue(error?.response?.data?.error) || fallback;
}

// =====================================================
// SHARED PROFILE LOGIC
// Each mounted screen owns its view state; both use the same API rules.
// =====================================================

export function useCustomerProfile(enabled: boolean, withStats: boolean) {
    const { user, accessToken, updateUser, logout } = useAuth();
    const authId = user?.authId ?? user?.id;
    const sessionKey = accessToken ? `${authId ?? ""}:${accessToken}` : "";
    const sessionRef = useRef(sessionKey);
    sessionRef.current = sessionKey;
    const enabledRef = useRef(enabled);
    enabledRef.current = enabled;
    const mounted = useRef(false);
    const version = useRef(0);
    const activeRequest = useRef<AbortController | null>(null);
    const mutation = useRef<object | null>(null);
    const loadedSession = useRef<string | null>(null);
    const [profile, setProfile] = useState<Profile>(emptyProfile);
    const [stats, setStats] = useState<ActivityStats>(emptyStats);
    const [stateKey, setStateKey] = useState(sessionKey);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [statsLoading, setStatsLoading] = useState(false);
    const [statsError, setStatsError] = useState("");
    const [error, setError] = useState("");
    const [busy, setBusy] = useState(false);
    const [uploadingAvatar, setUploadingAvatar] = useState(false);
    const [uploadingCover, setUploadingCover] = useState(false);
    const updateUserRef = useRef(updateUser);
    updateUserRef.current = updateUser;

    const belongs = (key: string) => mounted.current && sessionRef.current === key;

    function invalidateLoad() {
        version.current++;
        activeRequest.current?.abort();
        activeRequest.current = null;
        setLoading(false);
        setRefreshing(false);
        setStatsLoading(false);
    }

    async function load(silent = false) {
        if (!accessToken || !enabledRef.current || mutation.current || activeRequest.current) return;
        const token = accessToken;
        const key = sessionKey;
        const revision = ++version.current;
        const controller = new AbortController();
        activeRequest.current = controller;
        const current = () => belongs(key) && enabledRef.current && revision === version.current && !controller.signal.aborted;
        setLoading(!silent);
        setRefreshing(silent);
        setStatsLoading(withStats);
        setError("");
        setStatsError("");

        const profileTask = (async () => {
            try {
                const data = await getProfile(token, { signal: controller.signal });
                if (current()) {
                    setProfile(normalizeProfile(data));
                    loadedSession.current = key;
                }
            } catch (e: any) {
                if (current()) setError(errorMessage(e, "Không thể tải hồ sơ cá nhân."));
            } finally {
                if (current()) setLoading(false);
            }
        })();

        const statsTask = (async () => {
            if (!withStats) return;
            try {
                const result = await Promise.allSettled([
                    getCustomerActivityStatistics(),
                    getMyReviewCount(),
                    getFavoriteServices(),
                ]);
                if (!current()) return;
                const values = result.map(item => item.status === "fulfilled" ? item.value : null);
                const next = normalizeStats(values[0], values[1], values[2]);
                setStats(next);
                setStatsError(Object.values(next).some(value => value === null) ? "Một số thống kê chưa tải được." : "");
            } catch {
                if (current()) setStatsError("Không thể tải thống kê.");
            } finally {
                if (current()) setStatsLoading(false);
            }
        })();

        await Promise.allSettled([profileTask, statsTask]);
        if (current()) setRefreshing(false);
        if (activeRequest.current === controller) activeRequest.current = null;
    }

    useEffect(() => {
        mounted.current = true;
        return () => {
            mounted.current = false;
            version.current++;
            activeRequest.current?.abort();
            activeRequest.current = null;
        };
    }, []);

    useEffect(() => {
        invalidateLoad();
        mutation.current = null;
        loadedSession.current = null;
        setStateKey(sessionKey);
        setProfile(emptyProfile);
        setStats(emptyStats);
        setError("");
        setStatsError("");
        setBusy(false);
        setUploadingAvatar(false);
        setUploadingCover(false);
    }, [sessionKey]);

    useEffect(() => {
        if (enabled && accessToken) void load();
        return () => {
            version.current++;
            activeRequest.current?.abort();
            activeRequest.current = null;
        };
    }, [enabled, sessionKey, withStats]);

    function beginMutation() {
        if (!accessToken || !enabledRef.current || mutation.current || stateKey !== sessionKey || loadedSession.current !== sessionKey || loading) return null;
        const operation = {};
        mutation.current = operation;
        invalidateLoad();
        setBusy(true);
        return operation;
    }

    function endMutation(operation: object, key: string) {
        if (!belongs(key) || mutation.current !== operation) return;
        mutation.current = null;
        setBusy(false);
        setUploadingAvatar(false);
        setUploadingCover(false);
    }

    async function apply(next: Profile, key: string) {
        if (!belongs(key)) return;
        setProfile(next);
        try {
            await updateUserRef.current({
                fullName: next.fullName,
                email: next.email,
                phone: next.phone,
                avatarUrl: next.avatarUrl,
            });
        } catch {
            if (belongs(key)) setError("Hồ sơ đã cập nhật nhưng chưa đồng bộ được phiên đăng nhập. Vui lòng tải lại.");
        }
    }

    async function pick(type: "avatar" | "cover") {
        if (!accessToken || error) return;
        const token = accessToken;
        const key = sessionKey;
        const operation = beginMutation();
        if (!operation) return;
        const current = () => belongs(key) && mutation.current === operation;
        const field = type === "avatar" ? "avatarUrl" : "coverUrl";
        if (type === "avatar") setUploadingAvatar(true);
        else setUploadingCover(true);
        try {
            const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
            if (!current()) return;
            if (!permission.granted) {
                Alert.alert("Thông báo", "Vui lòng cấp quyền truy cập ảnh.");
                return;
            }
            const result = await ImagePicker.launchImageLibraryAsync({
                mediaTypes: ["images"],
                allowsEditing: true,
                aspect: type === "avatar" ? [1, 1] : [16, 9],
                quality: 0.85,
            });
            if (!current() || result.canceled) return;
            const asset = result.assets?.[0];
            if (!asset?.uri) throw new Error("Không có ảnh được chọn.");
            const mimeType = asset.mimeType || "image/jpeg";
            if (!mimeType.startsWith("image/")) throw new Error("Vui lòng chọn tệp hình ảnh hợp lệ.");
            const file = { uri: asset.uri, name: asset.fileName || `${type}-${Date.now()}.jpg`, type: mimeType };
            const response = type === "avatar" ? await uploadAvatar(token, file) : await uploadCover(token, file);
            if (!current()) return;
            const returned = stringValue(unwrap(response)?.[field]);
            let next = profile;
            try {
                next = normalizeProfile(await getProfile(token));
            } catch {
                if (!current()) return;
                if (!returned) {
                    setError("Ảnh đã được tải lên nhưng chưa tải lại được hồ sơ. Vui lòng làm mới.");
                    return;
                }
            }
            if (!current()) return;
            if (returned) next = { ...next, [field]: returned };
            if (!next[field]) {
                setError("Chưa nhận được đường dẫn ảnh. Vui lòng làm mới hồ sơ.");
                return;
            }
            await apply(next, key);
            if (current()) Alert.alert("Thông báo", type === "avatar" ? "Đã cập nhật ảnh đại diện." : "Đã cập nhật ảnh bìa.");
        } catch (e: any) {
            if (current()) Alert.alert("Thông báo", errorMessage(e, e?.message || "Không thể cập nhật hình ảnh."));
        } finally {
            endMutation(operation, key);
        }
    }

    async function save(form: Profile): Promise<boolean> {
        if (!accessToken || error) return false;
        if (!form.fullName.trim()) {
            Alert.alert("Thông báo", "Vui lòng nhập họ và tên.");
            return false;
        }
        if (!validBirthDate(form.dateOfBirth)) {
            Alert.alert("Thông báo", "Ngày sinh không hợp lệ. Vui lòng nhập YYYY-MM-DD.");
            return false;
        }
        const key = sessionKey;
        const token = accessToken;
        const operation = beginMutation();
        if (!operation) return false;
        const current = () => belongs(key) && mutation.current === operation;
        try {
            const payload = buildProfilePayload(form, profile);
            if (Object.keys(payload).length) await updateProfile(token, payload);
            if (!current()) return false;
            let fresh: Profile;
            try {
                fresh = normalizeProfile(await getProfile(token));
            } catch {
                if (current()) {
                    setError("Chưa tải lại được hồ sơ sau khi lưu. Vui lòng làm mới trước khi chỉnh sửa tiếp.");
                    Alert.alert("Thông báo", "Chưa xác minh được hồ sơ mới. Vui lòng tải lại.");
                }
                return current();
            }
            if (!current()) return false;
            await apply(fresh, key);
            if (current()) Alert.alert("Thông báo", "Đã cập nhật hồ sơ thành công.");
            return current();
        } catch (e: any) {
            if (current()) Alert.alert("Lỗi", errorMessage(e, "Không thể cập nhật hồ sơ."));
            return false;
        } finally {
            endMutation(operation, key);
        }
    }

    const sameSession = stateKey === sessionKey;
    return {
        profile: sameSession ? profile : emptyProfile,
        stats: sameSession ? stats : emptyStats,
        loading: !sameSession || loading,
        refreshing: sameSession && refreshing,
        statsLoading: sameSession && statsLoading,
        statsError: sameSession ? statsError : "",
        error: sameSession ? error : "",
        busy: !sameSession || busy,
        uploadingAvatar: sameSession && uploadingAvatar,
        uploadingCover: sameSession && uploadingCover,
        // The token is used internally for request guards, not rendered or logged.
        sessionKey,
        accessToken,
        user,
        load,
        pick,
        save,
        logout,
    };
}
