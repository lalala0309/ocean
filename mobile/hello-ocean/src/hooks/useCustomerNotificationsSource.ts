import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AppState } from "react-native";
import { useAuth } from "./useAuth";
import { loadBookingDetail } from "../api/BookingApi";
import { connectCustomerNotificationSocket } from "../websocket/CustomerNotificationSocket";
import {
    getCustomerNotifications,
    getCustomerUnreadCount,
    markAllCustomerNotificationsRead,
    markPaymentNotificationGroupRead,
    getNotificationBookingId,
    getNotificationMetadata,
    notificationPageHasMore,
    notificationError,
    sortCustomerNotificationsNewestFirst,
    type CustomerNotification,
    type NotificationId,
} from "../api/CustomerNotificationApi";

const PAGE_SIZE = 30;

type BookingInfo = {
    serviceName?: string;
    packageName?: string;
    serviceImage?: string;
    serviceImageUrl?: string;
};

function merge(old: CustomerNotification[], incoming: CustomerNotification[]) {
    const map = new Map(old.map(n => [String(n.notificationId), n]));
    for (const n of incoming) {
        if (n?.notificationId == null) continue;
        const key = String(n.notificationId);
        const before = map.get(key);
        map.set(key, {
            ...before,
            ...n,
            isRead: before?.isRead === true ? true : n.isRead,
        });
    }
    return sortCustomerNotificationsNewestFirst([...map.values()]);
}

export default function useCustomerNotificationsSource() {
    const { accessToken, user } = useAuth();
    const token = accessToken || "";
    const account = String(user?.authId || "");
    const [raw, setRaw] = useState<CustomerNotification[]>([]);
    const [details, setDetails] = useState<Record<string, BookingInfo>>({});
    const [pending, setPending] = useState<Record<string, boolean>>({});
    const [unreadCount, setUnreadCount] = useState(0);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [loadingMore, setLoadingMore] = useState(false);
    const [updating, setUpdating] = useState(false);
    const [connected, setConnected] = useState(false);
    const [hasMore, setHasMore] = useState(false);
    const [error, setError] = useState("");
    const session = useRef(0);
    const version = useRef(0);
    const countVersion = useRef(0);
    const page = useRef(0);
    const more = useRef(false);
    const loadingLock = useRef(false);
    const refreshLock = useRef(false);
    const updateLock = useRef(false);
    const cache = useRef(new Set<string>());
    const queue = useRef<number[]>([]);
    const workers = useRef(0);

    const drain = useCallback(function drain(generation: number) {
        while (session.current === generation && workers.current < 4 && queue.current.length) {
            const id = queue.current.shift()!;
            workers.current++;
            void loadBookingDetail(id)
                .then(b => {
                    if (session.current === generation) setDetails(old => ({ ...old, [String(id)]: b }));
                })
                .catch(() => {
                    if (session.current === generation) cache.current.delete(String(id));
                })
                .finally(() => {
                    if (session.current !== generation) return;
                    workers.current--;
                    setPending(old => ({ ...old, [String(id)]: false }));
                    drain(generation);
                });
        }
    }, []);

    const enrich = useCallback((items: CustomerNotification[], generation: number) => {
        const ids: number[] = [];
        for (const n of items) {
            const id = getNotificationBookingId(n);
            const m = getNotificationMetadata(n);
            if (!id || cache.current.has(String(id))) continue;
            if ((n.serviceName || m.serviceName) && (n.packageName || m.packageName) &&
                (n.serviceImage || n.serviceImageUrl || m.serviceImage || m.serviceImageUrl)) continue;
            cache.current.add(String(id));
            ids.push(id);
        }
        if (ids.length) {
            setPending(old => ({ ...old, ...Object.fromEntries(ids.map(id => [String(id), true])) }));
            queue.current.push(...ids);
            drain(generation);
        }
    }, [drain]);

    const refreshUnreadCount = useCallback(async () => {
        if (!token) return;
        const generation = session.current;
        const v = ++countVersion.current;
        const data = await getCustomerUnreadCount(token);
        if (session.current === generation && countVersion.current === v) {
            setUnreadCount(Math.max(0, Number(data?.unreadCount) || 0));
        }
    }, [token]);

    const refresh = useCallback(async () => {
        if (!token || refreshLock.current) return;
        const generation = session.current;
        const v = ++version.current;
        refreshLock.current = true;
        setRefreshing(true);
        setError("");
        void refreshUnreadCount().catch(() => {});
        try {
            const result = await getCustomerNotifications(token, { page: 0, size: PAGE_SIZE });
            if (session.current !== generation || version.current !== v) return;
            const items = Array.isArray(result.content) ? result.content : [];
            setRaw(old => merge(old, items));
            page.current = 0;
            more.current = notificationPageHasMore(result);
            setHasMore(more.current);
            enrich(items, generation);
        } catch (e) {
            if (session.current === generation && version.current === v) setError(notificationError(e));
        } finally {
            if (session.current === generation && version.current === v) {
                refreshLock.current = false;
                setRefreshing(false);
                setLoading(false);
            }
        }
    }, [token, refreshUnreadCount, enrich]);

    const loadMore = useCallback(async () => {
        if (!token || !more.current || loadingLock.current || refreshLock.current) return;
        const generation = session.current;
        const v = version.current;
        loadingLock.current = true;
        setLoadingMore(true);
        setError("");
        try {
            const next = page.current + 1;
            const result = await getCustomerNotifications(token, { page: next, size: PAGE_SIZE });
            if (session.current !== generation || version.current !== v) return;
            const items = Array.isArray(result.content) ? result.content : [];
            setRaw(old => merge(old, items));
            page.current = next;
            more.current = notificationPageHasMore(result);
            setHasMore(more.current);
            enrich(items, generation);
        } catch (e) {
            if (session.current === generation && version.current === v) setError(notificationError(e));
        } finally {
            if (session.current === generation) {
                loadingLock.current = false;
                setLoadingMore(false);
            }
        }
    }, [token, enrich]);

    const markGroupAsRead = useCallback(async (ids: NotificationId[]) => {
        if (!token || !ids.length) return;
        const generation = session.current;
        const result = await markPaymentNotificationGroupRead(token, ids);
        if (session.current !== generation) return;
        const successful = new Set(result.successfulIds.map(String));
        setRaw(old => old.map(n => successful.has(String(n.notificationId))
            ? { ...n, isRead: true, readAt: n.readAt || new Date().toISOString() }
            : n));
        await refreshUnreadCount().catch(() => {});
        if (result.failedIds.length) throw new Error("Một số thông báo chưa được đánh dấu đã đọc.");
    }, [token, refreshUnreadCount]);

    const markAsRead = useCallback((id: NotificationId) => markGroupAsRead([id]), [markGroupAsRead]);

    const markAllAsRead = useCallback(async () => {
        if (!token || updateLock.current) return;
        const generation = session.current;
        updateLock.current = true;
        setUpdating(true);
        try {
            await markAllCustomerNotificationsRead(token);
            if (session.current !== generation) return;
            setRaw(old => old.map(n => ({ ...n, isRead: true, readAt: n.readAt || new Date().toISOString() })));
            await refreshUnreadCount().catch(() => {});
        } finally {
            if (session.current === generation) {
                updateLock.current = false;
                setUpdating(false);
            }
        }
    }, [token, refreshUnreadCount]);

    useEffect(() => {
        const generation = ++session.current;
        version.current++;
        cache.current.clear();
        queue.current = [];
        workers.current = 0;
        page.current = 0;
        more.current = false;
        loadingLock.current = false;
        refreshLock.current = false;
        updateLock.current = false;
        setRaw([]);
        setDetails({});
        setPending({});
        setUnreadCount(0);
        setConnected(false);
        setHasMore(false);
        setLoadingMore(false);
        setRefreshing(false);
        setUpdating(false);
        setError("");
        setLoading(!!token);
        if (!token) return;
        let disconnect: (() => void) | undefined;
        let connectedOnce = false;
        void refresh();
        try {
            disconnect = connectCustomerNotificationSocket({
                token,
                onConnect: () => {
                    if (session.current !== generation) return;
                    setConnected(true);
                    if (connectedOnce) void refresh();
                    else void refreshUnreadCount().catch(() => {});
                    connectedOnce = true;
                },
                onNotification: n => {
                    if (session.current !== generation) return;
                    setRaw(old => merge(old, [n]));
                    enrich([n], generation);
                    void refreshUnreadCount().catch(() => {});
                },
                onDisconnect: () => {
                    if (session.current === generation) setConnected(false);
                },
                onError: () => {
                    if (session.current === generation) setConnected(false);
                },
            });
        } catch {
            setConnected(false);
        }
        const app = AppState.addEventListener("change", state => {
            if (state === "active" && session.current === generation) void refresh();
        });
        return () => {
            session.current++;
            disconnect?.();
            app.remove();
        };
    }, [account, token, refresh, refreshUnreadCount, enrich]);

    const notifications = useMemo(() => raw.map(n => {
        const m = getNotificationMetadata(n);
        const id = getNotificationBookingId(n);
        const b = id ? details[String(id)] : undefined;
        return {
            ...n,
            metadata: m,
            bookingId: id ?? undefined,
            serviceName: m.serviceName || n.serviceName || b?.serviceName,
            packageName: m.packageName || n.packageName || b?.packageName,
            serviceImage: m.serviceImageUrl || m.serviceImage || n.serviceImageUrl || n.serviceImage || b?.serviceImageUrl || b?.serviceImage,
            bookingCode: m.bookingCode || n.bookingCode || (id ? `SO${id}` : undefined),
            bookingPending: id ? !!pending[String(id)] : false,
        };
    }), [raw, details, pending]);

    return {
        notifications, unreadCount, loading, refreshing, loadingMore,
        updating, connected, hasMore, error, refresh, loadMore,
        markAsRead, markGroupAsRead, markAllAsRead,
    };
}
