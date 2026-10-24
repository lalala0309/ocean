
import {
    useCallback,
    useEffect,
    useMemo,
    useRef,
    useState,
} from "react";

import apiClient, {
    authHeaders,
} from "../api/apiClient";

import {
    getCustomerNotifications,
    getCustomerUnreadCount,
    markCustomerNotificationRead,
    markAllCustomerNotificationsRead,
} from "../api/CustomerNotificationApi";

import {
    connectCustomerNotificationSocket,
} from "../websocket/CustomerNotificationSocket";

const PAGE_SIZE = 30;

// =========================================================
// NORMALIZE DATA
// =========================================================

function getMetadata(notification) {
    const raw =
        notification?.metadata ??
        notification?.data ??
        {};

    if (
        raw &&
        typeof raw === "object" &&
        !Array.isArray(raw)
    ) {
        return raw;
    }

    if (typeof raw === "string") {
        try {
            const parsed = JSON.parse(raw);

            if (
                parsed &&
                typeof parsed === "object" &&
                !Array.isArray(parsed)
            ) {
                return parsed;
            }
        } catch {
            return {};
        }
    }

    return {};
}

function getBookingId(notification) {
    if (!notification) return null;

    const metadata = getMetadata(notification);

    if (
        String(notification.referenceType).toUpperCase() ===
        "BOOKING"
    ) {
        return (
            notification.referenceId ??
            metadata.bookingId ??
            null
        );
    }

    return metadata.bookingId ?? null;
}

function getNotificationPageHasMore(page) {
    if (typeof page?.hasNext === "boolean") {
        return page.hasNext;
    }

    if (typeof page?.last === "boolean") {
        return !page.last;
    }

    if (
        Number.isInteger(page?.number) &&
        Number.isInteger(page?.totalPages)
    ) {
        return page.number + 1 < page.totalPages;
    }

    return false;
}

function upsertNotifications(oldItems, incomingItems) {
    const map = new Map();

    oldItems.forEach((item) => {
        if (item?.notificationId != null) {
            map.set(String(item.notificationId), item);
        }
    });

    incomingItems.forEach((item) => {
        if (item?.notificationId == null) return;

        const id = String(item.notificationId);

        map.set(id, {
            ...map.get(id),
            ...item,
        });
    });

    return [...map.values()].sort(
        (a, b) =>
            Number(b.notificationId) -
            Number(a.notificationId)
    );
}

// =========================================================
// GET BOOKING DETAIL THROUGH AXIOS
// =========================================================

async function getBookingDetail(bookingId) {
    const token = localStorage.getItem("token");

    if (!token) {
        throw new Error("Customer chưa đăng nhập.");
    }

    const response = await apiClient.get(
        `/api/bookings/${encodeURIComponent(bookingId)}`,
        {
            headers: authHeaders(token),
        }
    );

    return response.data;
}

// =========================================================
// HOOK
// =========================================================

export default function useCustomerNotifications() {
    const [rawNotifications, setRawNotifications] =
        useState([]);

    const [bookingDetails, setBookingDetails] =
        useState({});

    const [unreadCount, setUnreadCount] =
        useState(0);

    const [loading, setLoading] =
        useState(true);

    const [loadingMore, setLoadingMore] =
        useState(false);

    const [updating, setUpdating] =
        useState(false);

    const [connected, setConnected] =
        useState(false);

    const [hasMore, setHasMore] =
        useState(false);

    const [error, setError] =
        useState("");

    const pageRef = useRef(0);
    const hasMoreRef = useRef(false);
    const loadingMoreRef = useRef(false);
    const refreshCounterRef = useRef(0);
    const aliveRef = useRef(false);

    // Cache thành công theo Booking ID.
    const bookingCacheRef = useRef(new Map());

    // Cache Promise để tránh gọi trùng
    // khi nhiều Notification cùng Booking.
    const bookingPromisesRef = useRef(new Map());

    // Tránh lặp lại các Booking lỗi liên tục.
    const bookingFailuresRef = useRef(new Set());

    // =====================================================
    // FETCH BOOKING DATA ONCE PER BOOKING
    // =====================================================

    const loadBookingDetail = useCallback(
        async (bookingId) => {
            if (bookingId == null) return null;

            const key = String(bookingId);

            if (bookingCacheRef.current.has(key)) {
                return bookingCacheRef.current.get(key);
            }

            if (bookingPromisesRef.current.has(key)) {
                return bookingPromisesRef.current.get(key);
            }

            if (bookingFailuresRef.current.has(key)) {
                return null;
            }

            const promise = getBookingDetail(bookingId)
                .then((booking) => {
                    if (!aliveRef.current) {
                        return booking;
                    }

                    bookingCacheRef.current.set(key, booking);

                    setBookingDetails((previous) => ({
                        ...previous,
                        [key]: booking,
                    }));

                    return booking;
                })
                .catch((err) => {
                    if (aliveRef.current) {
                        bookingFailuresRef.current.add(key);
                    }

                    console.warn(
                        `Không lấy được Booking #${key}:`,
                        err
                    );

                    return null;
                })
                .finally(() => {
                    bookingPromisesRef.current.delete(key);
                });

            bookingPromisesRef.current.set(key, promise);

            return promise;
        },
        []
    );

    // =====================================================
    // PREFETCH ONLY UNIQUE BOOKING IDS
    // =====================================================

    const loadBookingDetailsForNotifications =
        useCallback(
            (items) => {
                if (!Array.isArray(items)) return;

                const uniqueBookingIds = [
                    ...new Set(
                        items
                            .map(getBookingId)
                            .filter((id) => id != null)
                            .map(String)
                    ),
                ];

                uniqueBookingIds.forEach((bookingId) => {
                    void loadBookingDetail(bookingId);
                });
            },
            [loadBookingDetail]
        );

    // =====================================================
    // ENRICH NOTIFICATION WITH BOOKING INFO
    // =====================================================

    const notifications = useMemo(() => {
        return rawNotifications.map((notification) => {
            const metadata = getMetadata(notification);
            const bookingId = getBookingId(notification);

            const booking =
                bookingId != null
                    ? bookingDetails[String(bookingId)]
                    : null;

            const serviceName =
                metadata.serviceName ||
                notification.serviceName ||
                booking?.serviceName ||
                null;

            const packageName =
                metadata.packageName ||
                notification.packageName ||
                booking?.packageName ||
                null;

            const serviceImage =
                metadata.serviceImageUrl ||
                metadata.serviceImage ||
                notification.serviceImageUrl ||
                notification.serviceImage ||
                booking?.serviceImageUrl ||
                booking?.serviceImage ||
                null;

            return {
                ...notification,

                metadata,

                bookingId,

                serviceName,
                packageName,

                serviceImage,
                serviceImageUrl: serviceImage,

                bookingCode:
                    metadata.bookingCode ||
                    notification.bookingCode ||
                    (
                        bookingId != null
                            ? `SO${bookingId}`
                            : null
                    ),
            };
        });
    }, [rawNotifications, bookingDetails]);

    // =====================================================
    // UNREAD COUNT
    // =====================================================

    const refreshUnreadCount = useCallback(async () => {
        const data = await getCustomerUnreadCount();

        if (aliveRef.current) {
            setUnreadCount(
                Number(data?.unreadCount || 0)
            );
        }
    }, []);

    // =====================================================
    // REFRESH FIRST PAGE
    // =====================================================

    const refresh = useCallback(async () => {
        const version = ++refreshCounterRef.current;

        try {
            if (aliveRef.current) {
                setError("");
            }

            const [list, count] = await Promise.all([
                getCustomerNotifications({
                    page: 0,
                    size: PAGE_SIZE,
                }),
                getCustomerUnreadCount(),
            ]);

            if (
                !aliveRef.current ||
                version !== refreshCounterRef.current
            ) {
                return;
            }

            const serverItems =
                Array.isArray(list?.content)
                    ? list.content
                    : [];

            setRawNotifications((oldItems) =>
                upsertNotifications(oldItems, serverItems)
            );

            setUnreadCount(
                Number(count?.unreadCount || 0)
            );

            pageRef.current = 0;

            hasMoreRef.current =
                getNotificationPageHasMore(list);

            setHasMore(hasMoreRef.current);

            loadBookingDetailsForNotifications(
                serverItems
            );
        } catch (err) {
            if (
                aliveRef.current &&
                version === refreshCounterRef.current
            ) {
                setError(
                    err?.message ||
                    "Không thể tải thông báo."
                );
            }
        } finally {
            if (
                aliveRef.current &&
                version === refreshCounterRef.current
            ) {
                setLoading(false);
            }
        }
    }, [loadBookingDetailsForNotifications]);

    // =====================================================
    // LOAD MORE NOTIFICATIONS
    // =====================================================

    const loadMore = useCallback(async () => {
        if (
            loadingMoreRef.current ||
            !hasMoreRef.current
        ) {
            return;
        }

        loadingMoreRef.current = true;

        if (aliveRef.current) {
            setLoadingMore(true);
            setError("");
        }

        try {
            const nextPage =
                pageRef.current + 1;

            const result =
                await getCustomerNotifications({
                    page: nextPage,
                    size: PAGE_SIZE,
                });

            if (!aliveRef.current) return;

            const incomingItems =
                Array.isArray(result?.content)
                    ? result.content
                    : [];

            setRawNotifications((oldItems) =>
                upsertNotifications(
                    oldItems,
                    incomingItems
                )
            );

            pageRef.current = nextPage;

            hasMoreRef.current =
                getNotificationPageHasMore(result);

            setHasMore(hasMoreRef.current);

            loadBookingDetailsForNotifications(
                incomingItems
            );
        } catch (err) {
            if (aliveRef.current) {
                setError(
                    err?.message ||
                    "Không thể tải thêm thông báo."
                );
            }
        } finally {
            loadingMoreRef.current = false;

            if (aliveRef.current) {
                setLoadingMore(false);
            }
        }
    }, [loadBookingDetailsForNotifications]);

    // =====================================================
    // MARK ONE AS READ
    // =====================================================

    const markAsRead = useCallback(
        async (notificationId) => {
            const updated =
                await markCustomerNotificationRead(
                    notificationId
                );

            if (aliveRef.current) {
                setRawNotifications((items) =>
                    items.map((item) =>
                        String(item.notificationId) ===
                        String(notificationId)
                            ? {
                                ...item,
                                ...(updated &&
                                typeof updated === "object"
                                    ? updated
                                    : {}),
                                isRead: true,
                                readAt:
                                    updated?.readAt ||
                                    item.readAt ||
                                    new Date().toISOString(),
                            }
                            : item
                    )
                );
            }

            await refreshUnreadCount();

            return updated;
        },
        [refreshUnreadCount]
    );

    // =====================================================
    // MARK ALL AS READ
    // =====================================================

    const markAllAsRead = useCallback(async () => {
        if (aliveRef.current) {
            setUpdating(true);
        }

        try {
            await markAllCustomerNotificationsRead();

            if (aliveRef.current) {
                setRawNotifications((items) =>
                    items.map((item) => ({
                        ...item,
                        isRead: true,
                        readAt:
                            item.readAt ||
                            new Date().toISOString(),
                    }))
                );
            }

            await refreshUnreadCount();
        } finally {
            if (aliveRef.current) {
                setUpdating(false);
            }
        }
    }, [refreshUnreadCount]);

    // =====================================================
    // INITIAL LOAD + REALTIME WEBSOCKET
    // =====================================================

    useEffect(() => {
        let disposed = false;

        aliveRef.current = true;

        const token =
            localStorage.getItem("token");

        if (!token) {
            setLoading(false);
            setRawNotifications([]);
            setUnreadCount(0);

            return () => {
                disposed = true;
                aliveRef.current = false;
            };
        }

        void refresh();

        let disconnect = null;

        try {
            disconnect =
                connectCustomerNotificationSocket({
                    token,

                    onConnect: () => {
                        if (disposed) return;

                        setConnected(true);

                        void refresh();
                    },

                    onNotification: (incoming) => {
                        if (
                            disposed ||
                            incoming?.notificationId == null
                        ) {
                            return;
                        }

                        setRawNotifications((oldItems) =>
                            upsertNotifications(
                                oldItems,
                                [incoming]
                            )
                        );

                        loadBookingDetailsForNotifications([
                            incoming,
                        ]);

                        void refreshUnreadCount().catch(
                            (err) => {
                                console.error(
                                    "NOTIFICATION UNREAD ERROR:",
                                    err
                                );
                            }
                        );
                    },

                    onDisconnect: () => {
                        if (!disposed) {
                            setConnected(false);
                        }
                    },

                    onReconnecting: () => {
                        if (!disposed) {
                            setConnected(false);
                        }
                    },

                    onError: (err) => {
                        if (!disposed) {
                            console.error(
                                "CUSTOMER NOTIFICATION WS:",
                                err
                            );
                        }
                    },
                });
        } catch (err) {
            if (aliveRef.current) {
                setError(
                    err?.message ||
                    "Không thể kết nối thông báo realtime."
                );
            }
        }

        return () => {
            disposed = true;
            aliveRef.current = false;

            refreshCounterRef.current += 1;

            disconnect?.();
        };
    }, [
        refresh,
        refreshUnreadCount,
        loadBookingDetailsForNotifications,
    ]);

    // =====================================================
    // PUBLIC HOOK API
    // =====================================================

    return {
        notifications,
        unreadCount,

        loading,
        loadingMore,
        updating,

        connected,
        hasMore,
        error,

        refresh,
        loadMore,

        markAsRead,
        markAllAsRead,
    };
}
