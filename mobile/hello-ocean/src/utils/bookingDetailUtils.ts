import type { BookingDetail } from '../api/BookingApi';
export const STATUS: Record<string, string> = { PENDING_PAYMENT: 'Chờ thanh toán', PENDING: 'Chờ nhà cung cấp xác nhận', CONFIRMED: 'Đã xác nhận', ASSIGNED: 'Đã phân công', ON_THE_WAY: 'Người thực hiện đang đến', ARRIVAL_CONFIRMING: 'Chờ xác nhận đã gặp', ARRIVED: 'Đã đến nơi', START_WORK_CONFIRMING: 'Chờ bắt đầu', IN_PROGRESS: 'Đang thực hiện', COMPLETION_CONFIRMING: 'Chờ nghiệm thu', COMPLETED: 'Đã hoàn thành', CANCELLED: 'Đã hủy', REJECTED: 'Đã từ chối', BOOM: 'Không tiếp nhận dịch vụ' };
export const PAYMENT: Record<string, string> = { PENDING: 'Chờ thanh toán', PENDING_PAYMENT: 'Chờ thanh toán', UNPAID: 'Chưa thanh toán', PAID: 'Đã thanh toán', SUCCESS: 'Đã thanh toán', FAILED: 'Thanh toán thất bại', EXPIRED: 'Hết hạn thanh toán', REFUNDED: 'Đã hoàn tiền', REFUND_PENDING: 'Đang hoàn tiền', CANCELLED: 'Đã hủy' };
export const upper = (s: unknown) => String(s ?? '').trim().toUpperCase();
export const stamp = (s: unknown) => s instanceof Date ? s.getTime() : typeof s === 'number' ? s : s ? new Date(String(s).replace(' ', 'T')).getTime() : NaN;
export const date = (s: unknown) => Number.isFinite(stamp(s)) ? new Date(stamp(s)).toLocaleString('vi-VN') : '—';
export const money = (n: unknown) => n != null && Number.isFinite(Number(n)) ? Number(n).toLocaleString('vi-VN') + 'đ' : '—';
export const message = (e: any) => String(e?.response?.data?.message ?? e?.message ?? 'Không thể tải dữ liệu.');
export const closed = (s: string) => ['COMPLETED', 'CANCELLED', 'REJECTED', 'BOOM'].includes(s);
export const tracking = (s: string) => ['ON_THE_WAY', 'ARRIVAL_CONFIRMING'].includes(s);
export const ordinaryCancel = (s: string) => ['PENDING', 'CONFIRMED', 'ON_THE_WAY'].includes(s);
export function point(lat: unknown, lng: unknown) { if (lat == null || lng == null || lat === '' || lng === '')
    return null; const latitude = Number(lat), longitude = Number(lng); return Number.isFinite(latitude) && Number.isFinite(longitude) && Math.abs(latitude) <= 90 && Math.abs(longitude) <= 180 && (latitude !== 0 || longitude !== 0) ? { latitude, longitude } : null; }
export function completion(b: BookingDetail) { return Number.isFinite(stamp(b.completedAt)) ? stamp(b.completedAt) : Math.max(...(b.statusHistory ?? []).filter(e => e.eventType === 'BOOKING_COMPLETED' || e.newStatus === 'COMPLETED').map(e => stamp(e.changedAt ?? e.changed_at)).filter(Number.isFinite)); }
export function waitingCancel(b: BookingDetail, now: number) { return upper(b.status) === 'ARRIVAL_CONFIRMING' && !b.serviceStartedAt && !b.noShowProcessedAt && stamp(b.arrivalWaitingDeadline) > now; }
export function cancelWarning(b: BookingDetail, now: number): string | null { const s = upper(b.status); if (s === 'PENDING')
    return 'Hủy đơn không bị trừ điểm uy tín.'; if (s === 'ON_THE_WAY' || s === 'ARRIVAL_CONFIRMING')
    return 'Hủy đơn sẽ bị trừ 5 điểm uy tín.'; if (s === 'CONFIRMED') {
    if (b.bookingType === 'INSTANT')
        return 'Hủy đơn không bị trừ điểm uy tín.';
    if (b.bookingType === 'SCHEDULED' && Number.isFinite(stamp(b.scheduledTime)))
        return stamp(b.scheduledTime) - now <= 10800000 ? 'Hủy đơn sẽ bị trừ 5 điểm uy tín.' : 'Hủy đơn không bị trừ điểm uy tín.';
} return null; }
const EVENTS: Record<string, string> = { BOOKING_CREATED: 'Đã gửi yêu cầu đặt dịch vụ', BOOKING_CONFIRMED: 'Đơn đã được xác nhận', BOOKING_ASSIGNED: 'Đã phân công người thực hiện', BOOKING_ON_THE_WAY: 'Người thực hiện đang di chuyển', BOOKING_ARRIVAL_CONFIRMING: 'Người thực hiện đã đến nơi', CUSTOMER_MET_CONFIRMED: 'Khách hàng xác nhận đã gặp', STAFF_REPORTED_NOT_MET: 'Người thực hiện báo chưa gặp khách', BOOKING_ARRIVED: 'Đã xác nhận đến nơi', BOOKING_IN_PROGRESS: 'Đã bắt đầu thực hiện dịch vụ', BOOKING_COMPLETION_CONFIRMING: 'Đã gửi yêu cầu nghiệm thu', BOOKING_COMPLETED: 'Dịch vụ đã hoàn thành', BOOKING_CANCELLED: 'Đơn đã bị hủy', BOOKING_REJECTED: 'Nhà cung cấp đã từ chối đơn', BOOKING_BOOM: 'Khách không tiếp nhận dịch vụ', PAYMENT_PENDING: 'Chờ thanh toán', PAYMENT_SUCCESS: 'Thanh toán thành công', PAYMENT_EXPIRED: 'Hết hạn thanh toán', REFUND_PENDING: 'Đang xử lý hoàn tiền', REFUND_COMPLETED: 'Hoàn tiền thành công', REFUND_FAILED: 'Hoàn tiền không thành công', REFUND_REVIEW_REQUIRED: 'Hoàn tiền cần kiểm tra' };
export type TimelineEvent = {
    key: string;
    title: string;
    time?: string;
    description?: string;
};
export function timeline(b: BookingDetail, notifications: any[]): TimelineEvent[] { const pending = notifications.some(e => e.type === 'PAYMENT_PENDING'); const result: TimelineEvent[] = (b.statusHistory ?? []).filter(e => !(pending && e.eventType !== 'BOOKING_CREATED' && (e.newStatus === 'PENDING_PAYMENT' || e.eventType === 'PENDING_PAYMENT'))).map((e, i) => ({ key: `b-${e.id ?? e.logId ?? i}`, title: EVENTS[e.eventType ?? ''] ?? STATUS[e.newStatus ?? ''] ?? e.eventType ?? e.newStatus ?? 'Cập nhật đơn', time: e.changedAt ?? e.changed_at, description: e.newStatus === 'CANCELLED' ? cancellationLabel(b.cancellationReason) : undefined })); for (const [i, e] of notifications.entries())
    result.push({ key: `p-${e.notificationId ?? i}`, title: EVENTS[e.type] ?? e.title ?? 'Cập nhật thanh toán', time: e.eventOccurredAt ?? e.createdAt, description: e.metadata?.amount != null ? money(e.metadata.amount) : e.content }); return result.sort((a, b) => (stamp(b.time) || 0) - (stamp(a.time) || 0)); }
export function worker(b: BookingDetail, profile: any) { if (upper(b.providerType) === 'INDIVIDUAL')
    return { name: b.ownerName || b.providerOwnerName || 'Chưa có thông tin chủ nhà cung cấp', avatar: b.ownerAvatar ?? b.providerOwnerAvatar, role: 'Chủ nhà cung cấp trực tiếp thực hiện', rating: b.ownerRating, count: b.ownerReviewCount, hasPerformer: !!(b.ownerName || b.providerOwnerName), canContactStaff: !!b.staffUserId }; if (b.staffUserId && String(b.staffName || '').trim())
    return { name: b.staffName, avatar: profile?.avatarUrl ?? b.staffAvatar, role: 'Nhân viên được phân công', rating: profile?.rating ?? b.staffRating, count: profile?.reviewCount ?? b.staffReviewCount, hasPerformer: true, canContactStaff: true }; return { name: upper(b.providerType) === 'ORGANIZATION' ? 'Chưa phân công nhân viên' : 'Chưa xác định người thực hiện', avatar: null, role: upper(b.providerType) === 'ORGANIZATION' ? 'Đang chờ bố trí người thực hiện' : 'Thông tin đang được cập nhật', rating: null, count: null, hasPerformer: false, canContactStaff: false }; }
export function createdAt(b: BookingDetail) { if (Number.isFinite(stamp(b.createdAt)))
    return b.createdAt; return (b.statusHistory ?? []).filter(e => e.eventType === 'BOOKING_CREATED' || (e.newStatus === 'PENDING' && !e.oldStatus)).map(e => e.changedAt ?? e.changed_at).filter(t => Number.isFinite(stamp(t))).sort((a, b) => stamp(a) - stamp(b))[0]; }
export function cancellationLabel(reason?: string) { return ({ CUSTOMER_CANCELLED: 'Khách hàng hủy đơn', PAYMENT_TIMEOUT: 'Hết thời hạn thanh toán', PROVIDER_RESPONSE_TIMEOUT: 'Nhà cung cấp không phản hồi' } as Record<string, string>)[upper(reason)] ?? reason; }
