import type { BookingDetail } from '../api/BookingApi';
import { closed, stamp, upper } from './bookingDetailUtils';

// Các trường bổ sung được sử dụng trong BookingDetailPage.jsx của Web.
// Chúng có thể không tồn tại ở một số đơn cũ.
export type DetailDisplayBooking = BookingDetail & {
    providerUserId?: number | null;
    ownerCompletedBookings?: number | null;
    ownerIdentityVerified?: boolean | null;
    staffCompletedBookings?: number | null;
    staffIdentityVerified?: boolean | null;
    staffAvatarUrl?: string | null;
};

const confirmedStatuses = [
    'CONFIRMED',
    'ASSIGNED',
    'ON_THE_WAY',
    'ARRIVAL_CONFIRMING',
    'ARRIVED',
    'START_WORK_CONFIRMING',
    'IN_PROGRESS',
    'COMPLETION_CONFIRMING',
    'COMPLETED',
    'BOOM',
];

export function getPerformerId(booking?: DetailDisplayBooking | null) {
    if (!booking) return null;

    const raw = upper(booking.providerType) === 'INDIVIDUAL'
        ? (
            confirmedStatuses.includes(upper(booking.status))
                ? booking.providerUserId
                : null
        )
        : booking.staffUserId;

    const id = Number(raw);

    return Number.isSafeInteger(id) && id > 0 ? id : null;
}

export function getDetailWorker(b: DetailDisplayBooking, profile: any) {
    const type = upper(b.providerType);
    const status = upper(b.status);
    const id = getPerformerId(b);

    // Không sử dụng hồ sơ của nhân viên thuộc một lần phân công khác.
    const p = id && Number(profile?.performerId) === id ? profile : null;

    if (type === 'INDIVIDUAL') {
        const confirmed = confirmedStatuses.includes(status);
        const hasPerformer = confirmed && Boolean(
            id || b.ownerName || b.providerOwnerName
        );

        return {
            name: hasPerformer
                ? p?.fullName || b.ownerName || b.providerOwnerName || b.providerName || 'Nhà cung cấp cá nhân'
                : 'Chưa xác nhận',
            avatar: p?.avatarUrl || p?.avatar || b.ownerAvatar || b.providerOwnerAvatar || b.providerAvatar || null,
            role: hasPerformer
                ? 'Chủ nhà cung cấp trực tiếp thực hiện'
                : 'Đang chờ nhà cung cấp xác nhận',
            rating: b.ownerRating ?? null,
            count: b.ownerReviewCount ?? null,
            completedCount: b.ownerCompletedBookings ?? null,
            identityVerified: b.ownerIdentityVerified === true,
            hasPerformer,
            canContactStaff: hasPerformer && !closed(status),
        };
    }

    // Tên có thể thiếu, nhưng mã nhân viên vẫn xác định được người thực hiện.
    // Nếu đơn đã kết thúc, giữ tên đã lưu trên đơn ngay cả khi mã bị thiếu.
    const hasPerformer = Boolean(id || (closed(status) && b.staffName));

    if (hasPerformer) {
        return {
            name: p?.fullName || b.staffName || 'Nhân viên được phân công',
            avatar: p?.avatarUrl || p?.avatar || b.staffAvatar || b.staffAvatarUrl || null,
            role: 'Nhân viên được phân công',
            rating: p?.rating ?? b.staffRating ?? null,
            count: p?.reviewCount ?? b.staffReviewCount ?? null,
            completedCount: p?.completedBookings ?? b.staffCompletedBookings ?? null,
            identityVerified: (p?.identityVerified ?? b.staffIdentityVerified) === true,
            hasPerformer: true,
            canContactStaff: Boolean(id) && !closed(status),
        };
    }

    return {
        name: type === 'ORGANIZATION' && !closed(status)
            ? 'Chưa phân công nhân viên'
            : 'Chưa có thông tin người thực hiện',
        avatar: null,
        role: closed(status)
            ? 'Thông tin chưa có trong dữ liệu đơn'
            : 'Đang chờ bố trí người thực hiện',
        rating: null,
        count: null,
        completedCount: null,
        identityVerified: false,
        hasPerformer: false,
        canContactStaff: false,
    };
}

export function reviewRemainingMs(eligibility: any, now: number): number | null {
    const deadline = stamp(eligibility?.reviewDeadline);
    const checkedAt = stamp(eligibility?.checkedAt);
    const receivedAt = eligibility?.receivedAt;

    if (
        !Number.isFinite(deadline) ||
        !Number.isFinite(checkedAt) ||
        !Number.isFinite(receivedAt)
    ) {
        return null;
    }

    return Math.max(0, deadline - checkedAt - Math.max(0, now - receivedAt));
}

export function reviewRemainingLabel(remaining: number | null) {
    if (remaining === null) return 'Chưa xác định thời hạn đánh giá';
    if (remaining <= 0) return 'Đã hết thời hạn đánh giá';

    const minutes = Math.ceil(remaining / 60000);
    const days = Math.floor(minutes / 1440);
    const hours = Math.floor((minutes % 1440) / 60);

    if (days > 0) return `Còn ${days} ngày ${hours} giờ để đánh giá`;
    if (hours > 0) return `Còn ${hours} giờ ${minutes % 60} phút để đánh giá`;

    return `Còn ${minutes} phút để đánh giá`;
}

export function paymentAvailabilityLabel(
    booking: BookingDetail,
    payment: any,
    ready: boolean,
    error: string | undefined,
    now: number,
) {
    if (upper(booking.paymentMethod) !== 'SEPAY') return '';

    const status = upper(payment?.status || booking.paymentStatus);

    if (['PAID', 'SUCCESS', 'REFUNDED', 'REFUND_PENDING'].includes(status)) return '';

    if (status === 'EXPIRED') {
        return closed(upper(booking.status))
            ? 'Đơn đã kết thúc do hết thời hạn thanh toán SePay.'
            : 'Đã hết thời hạn thanh toán SePay. Hệ thống đang cập nhật trạng thái đơn.';
    }

    if (closed(upper(booking.status))) return 'Đơn đã kết thúc, không thể thanh toán bằng QR.';
    if (status === 'FAILED') return 'Giao dịch thanh toán thất bại. Không sử dụng mã QR cũ.';
    if (error) return ''; // ErrorRow hiển thị lỗi và cho phép thử lại.
    if (!ready) return 'Đang kiểm tra thông tin giao dịch.';
    if (!payment) return 'Chưa lấy được giao dịch SePay.';
    if (!Number.isFinite(stamp(payment.expiredAt))) return 'Chưa xác định được thời hạn QR.';
    if (stamp(payment.expiredAt) <= now) return 'QR đã hết thời hạn thanh toán. Vui lòng không chuyển khoản.';
    if (upper(payment.status) !== 'PENDING' || upper(payment.paymentMethod) !== 'SEPAY') {
        return 'Giao dịch hiện không ở trạng thái có thể thanh toán.';
    }

    return '';
}

export const COMPLAINT_STATUS: Record<string, string> = {
    PENDING: 'Chờ xử lý',
    UNDER_REVIEW: 'Đang xem xét',
    RESOLVED: 'Đã giải quyết',
    REJECTED: 'Đã từ chối',
    CANCELLED: 'Đã hủy',
};
