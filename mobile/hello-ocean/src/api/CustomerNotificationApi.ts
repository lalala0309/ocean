import {
    parseApiTimestamp,
} from "../utils/dateTime";

import apiClient, {
    authHeaders,
    requireAuthToken,
} from "./apiClient";

export type NotificationId = number | string;

export type CustomerNotification = {
    notificationId: NotificationId;
    category?: string;
    type?: string;
    title?: string;
    content?: string;
    body?: string;
    message?: string;
    isRead?: boolean;
    readAt?: string;
    createdAt?: string;
    eventOccurredAt?: string;
    referenceType?: string;
    referenceId?: NotificationId;
    bookingId?: NotificationId;
    complaintId?: NotificationId;
    metadata?: unknown;
    data?: unknown;
    serviceName?: string;
    packageName?: string;
    serviceImage?: string;
    serviceImageUrl?: string;
    bookingCode?: string;
    actionRequired?: boolean;
    actionStatus?: string;
    [key: string]: unknown;
};

export type NotificationPage = {
    content: CustomerNotification[];
    hasNext?: boolean;
    last?: boolean;
    number?: number;
    totalPages?: number;
};

export type NotificationQuery = {
    page?: number;
    size?: number;
    category?: string | null;
    isRead?: boolean | null;
    signal?: AbortSignal;
};

export const NOTIFICATION_CATEGORY = {
    BOOKING: "BOOKING",
    PAYMENT_REFUND: "PAYMENT_REFUND",
    WALLET: "WALLET",
    COMPLAINT: "COMPLAINT",
    CHAT: "CHAT",
    REVIEW: "REVIEW",
    SYSTEM: "SYSTEM",
} as const;

export const PAYMENT_NOTIFICATION_TYPES = {
    PAYMENT_PENDING: 'PAYMENT_PENDING',
    PAYMENT_SUCCESS: 'PAYMENT_SUCCESS',
    PAYMENT_EXPIRED: 'PAYMENT_EXPIRED',
    REFUND_PENDING: 'REFUND_PENDING',
    REFUND_COMPLETED: 'REFUND_COMPLETED',
    REFUND_FAILED: 'REFUND_FAILED',
    REFUND_REVIEW_REQUIRED: 'REFUND_REVIEW_REQUIRED'
} as const;

export function notificationError(error: unknown): string {
    const e = error as {
        response?: {
            data?: {
                message?: string;
                detail?: string;
                error?: string;
            };
        };
        message?: string;
    };
    return e?.response?.data?.message || e?.response?.data?.detail || e?.response?.data?.error || e?.message || 'Không thể kết nối Notification Service.';
}

function headers(token: string) {
    const clean = String(token || '').trim().replace(/^Bearer\s+/i, '');
    if (!clean)
        throw new Error('Bạn cần đăng nhập để xem thông báo.');
    return authHeaders(clean);
}

async function request<T>(fn: () => Promise<{
    data: T;
}>): Promise<T> {
    try {
        return (await fn()).data;
    }
    catch (error) {
        throw new Error(notificationError(error));
    }
}

export const getNotificationMetadata = (n: CustomerNotification): Record<string, any> => {
    let value = n?.metadata ?? n?.data;
    if (typeof value === 'string') {
        try {
            value = JSON.parse(value);
        }
        catch {
            return {};
        }
    }
    return value && typeof value === 'object' && !Array.isArray(value)
        ? value as Record<string, any>
        : {};
};

export function validNotificationId(value: unknown): number | null {
    const id = Number(value);
    return Number.isSafeInteger(id) && id > 0 ? id : null;
}

export function getNotificationBookingId(n: CustomerNotification): number | null {
    const m = getNotificationMetadata(n);
    return validNotificationId(String(n.referenceType).toUpperCase() === 'BOOKING'
        ? n.referenceId ?? m.bookingId ?? n.bookingId
        : m.bookingId ?? n.bookingId);
}

export function getNotificationCategory(
    n: CustomerNotification
): string {
    const category = String(n.category || "")
        .trim()
        .toUpperCase();

    const type = String(n.type || "")
        .trim()
        .toUpperCase();

    if (
        category === "PAYMENT_REFUND" ||
        /^(PAYMENT|REFUND)_/.test(type)
    ) {
        return "PAYMENT_REFUND";
    }

    if (
        category === "COMPLAINT" ||
        type.startsWith("COMPLAINT_")
    ) {
        return "COMPLAINT";
    }

    // Thông báo phản hồi đánh giá.
    if (
        category === "REVIEW" ||
        type.startsWith("REVIEW_")
    ) {
        return "REVIEW";
    }

    return category || (
        /^(BOOKING|WALLET|CHAT)_/.test(type)
            ? type.split("_")[0]
            : "SYSTEM"
    );
}

export const isPaymentRefundNotification = (n: CustomerNotification) => getNotificationCategory(n) === 'PAYMENT_REFUND';

export const getNotificationTimestamp = (n: CustomerNotification) => parseApiTimestamp(n.eventOccurredAt || n.createdAt || '') || 0;

export function sortCustomerNotificationsNewestFirst<T extends CustomerNotification>(items: T[] = []): T[] {
    return [...items].sort((a, b) => getNotificationTimestamp(b) - getNotificationTimestamp(a) || Number(b.notificationId) - Number(a.notificationId));
}

export function notificationPageHasMore(p: NotificationPage): boolean {
    return typeof p.hasNext === 'boolean'
        ? p.hasNext
        : typeof p.last === 'boolean'
            ? !p.last
            : typeof p.number === 'number' && typeof p.totalPages === 'number' && p.number + 1 < p.totalPages;
}

export async function getCustomerNotifications(token: string, { page = 0, size = 30, category = null, isRead = null, signal }: NotificationQuery = {}) {
    const params: Record<string, unknown> = {
        page,
        size
    };
    if (category?.trim())
        params.category = category.trim().toUpperCase();
    if (typeof isRead === 'boolean')
        params.isRead = isRead;
    const result = await request<NotificationPage>(() => apiClient.get('/api/notifications', {
        params,
        headers: headers(token),
        signal,
    }));
    if (!Array.isArray(result?.content)) {
        throw new Error('Dữ liệu danh sách thông báo không hợp lệ.');
    }
    return result;
}

export function getCustomerPaymentRefundNotifications(token: string, query: NotificationQuery = {}) {
    return getCustomerNotifications(token, {
        ...query,
        category: 'PAYMENT_REFUND'
    });
}

export async function getAllCustomerPaymentRefundNotifications(token: string) {
    const all: CustomerNotification[] = [];
    const seen = new Set<string>();
    let page = 0;
    do {
        const result = await getCustomerPaymentRefundNotifications(token, {
            page,
            size: 100
        });
        const fresh = result.content.filter(n => n.notificationId != null && !seen.has(String(n.notificationId)));
        fresh.forEach(n => seen.add(String(n.notificationId)));
        all.push(...fresh);
        if (notificationPageHasMore(result) && !fresh.length) {
            throw new Error("Phân trang thông báo không hợp lệ.");
        }
        if (!notificationPageHasMore(result))
            break;
        page++;
    } while (true);
    return sortCustomerNotificationsNewestFirst(all);
}

export async function getCustomerBookingPaymentNotifications(token: string, bookingId: NotificationId) {
    const id = validNotificationId(bookingId);
    if (!id)
        throw new Error('Booking ID không hợp lệ.');
    return (await getAllCustomerPaymentRefundNotifications(token)).filter(n => getNotificationBookingId(n) === id).reverse();
}

export type NotificationGroup = CustomerNotification & {
    groupCount?: number;
    groupNotificationIds?: NotificationId[];
    groupUnreadNotificationIds?: NotificationId[];
    paymentEvents?: CustomerNotification[];
};

export function groupPaymentRefundNotificationsByBooking(items: CustomerNotification[] = []): NotificationGroup[] {
    const groups = new Map<number, CustomerNotification[]>();
    const output: NotificationGroup[] = [];
    for (const n of items.filter(isPaymentRefundNotification)) {
        const id = getNotificationBookingId(n);
        if (!id) {
            output.push(n);
            continue;
        }
        groups.set(id, [...(groups.get(id) || []), n]);
    }
    for (const [id, values] of groups) {
        const sorted = sortCustomerNotificationsNewestFirst(values);
        const latest = sorted[0];
        const detail = sorted.find(n => {
            const m = getNotificationMetadata(n);
            return m.serviceName || m.packageName || m.serviceImage;
        }) || latest;
        const unread = sorted.filter(n => n.isRead === false);
        output.push({
            ...latest,
            bookingId: id,
            referenceType: 'BOOKING',
            referenceId: id,
            category: 'PAYMENT_REFUND',
            metadata: {
                ...getNotificationMetadata(detail),
                ...getNotificationMetadata(latest),
                bookingId: id
            },
            groupCount: sorted.length,
            groupNotificationIds: sorted.map(n => n.notificationId),
            groupUnreadNotificationIds: unread.map(n => n.notificationId),
            isRead: !unread.length,
            paymentEvents: [...sorted].reverse()
        });
    }
    return sortCustomerNotificationsNewestFirst(output);
}

function pathId(id: NotificationId) {
    if (id == null || String(id).trim() === '')
        throw new Error('Thiếu ID thông báo.');
    return encodeURIComponent(String(id));
}

export const getCustomerNotificationDetail = (token: string, id: NotificationId) => request<CustomerNotification>(() => apiClient.get(`/api/notifications/${pathId(id)}`, {
    headers: headers(token)
}));

export const getCustomerUnreadCount = (token: string) => request<{
    unreadCount: number;
}>(() => apiClient.get('/api/notifications/unread-count', {
    headers: headers(token)
}));

export const markCustomerNotificationRead = (token: string, id: NotificationId) => request<Partial<CustomerNotification>>(() => apiClient.patch(`/api/notifications/${pathId(id)}/read`, null, {
    headers: headers(token)
}));

export const markAllCustomerNotificationsRead = (token: string) => request<unknown>(() => apiClient.patch('/api/notifications/read-all', null, {
    headers: headers(token)
}));

export async function markPaymentNotificationGroupRead(token: string, ids: NotificationId[] = []) {
    const unique = [...new Map(ids.filter(id => id != null).map(id => [String(id), id])).values()];
    const successfulIds: NotificationId[] = [];
    const failedIds: NotificationId[] = [];
    for (let offset = 0; offset < unique.length; offset += 4) {
        const batch = unique.slice(offset, offset + 4);
        const results = await Promise.allSettled(
            batch.map(id => markCustomerNotificationRead(token, id)),
        );
        results.forEach((result, index) => {
            (result.status === "fulfilled" ? successfulIds : failedIds)
                .push(batch[index]);
        });
    }
    return { successfulIds, failedIds };
}
// =========================================================
// BOOKING PAYMENT EVENTS
// =========================================================
/**
 * Lấy lịch sử thông báo thanh toán và hoàn tiền
 * của một đơn đặt dịch vụ.
 *
 * Sử dụng cho:
 * - BookingDetailScreen
 * - BookingTrackingScreen
 * - useBookingDetail
 *
 * Token lấy từ phiên đăng nhập Mobile.
 * Không thay đổi các API thông báo hiện tại.
 */

export async function getBookingPaymentEvents(bookingId: number, signal?: AbortSignal): Promise<CustomerNotification[]> {
    const id = validNotificationId(bookingId);
    if (id === null) {
        throw new Error("Booking ID không hợp lệ.");
    }
    const token = await requireAuthToken();
    const allNotifications: CustomerNotification[] = [];
    const seen = new Set<string>();
    let page = 0;
    const size = 100;
    while (true) {
        const response = await apiClient.get<NotificationPage>("/api/notifications", {
            headers: authHeaders(token),
            params: {
                page,
                size,
                category: NOTIFICATION_CATEGORY.PAYMENT_REFUND,
            },
            signal,
        });
        const result = response.data;
        if (!Array.isArray(result?.content)) {
            throw new Error("Dữ liệu lịch sử thanh toán không hợp lệ.");
        }
        const fresh = result.content.filter(n => n.notificationId != null && !seen.has(String(n.notificationId)));
        fresh.forEach(n => seen.add(String(n.notificationId)));
        if (notificationPageHasMore(result) && !fresh.length) {
            throw new Error("Phân trang lịch sử thanh toán không hợp lệ.");
        }
        const items = fresh.filter(notification => isPaymentRefundNotification(notification) &&
            getNotificationBookingId(notification) === id);
        allNotifications.push(...items);
        if (!notificationPageHasMore(result)) {
            break;
        }
        page += 1;
    }
    const uniqueNotifications = [
        ...new Map(allNotifications.map(notification => [
            String(notification.notificationId),
            notification,
        ])).values(),
    ];
    return sortCustomerNotificationsNewestFirst(uniqueNotifications);
}
