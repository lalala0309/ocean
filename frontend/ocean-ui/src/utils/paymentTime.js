
import {
    formatApiDate,
    formatApiDateTime,
    formatApiTime,
    formatRelativeTime,
    parseApiDateTime,
    parseApiTimestamp,
} from "./dateTime";


// ============================================================
// CẤU HÌNH MÚI GIỜ THANH TOÁN
// ============================================================

// Offset timestamp từ Payment Service, cấu hình qua môi trường Vite.
export const PAYMENT_TIMESTAMP_OFFSET =
    import.meta.env.VITE_PAYMENT_TIMESTAMP_OFFSET ||
    (import.meta.env.DEV ? "LOCAL" : "Z");


// ============================================================
// CHUYỂN ĐỔI THỜI GIAN THANH TOÁN
// ============================================================

// Chuyển thời gian thanh toán thành đối tượng Date.
export function parsePaymentDateTime(
    value,
    offset = PAYMENT_TIMESTAMP_OFFSET
) {
    return parseApiDateTime(
        value,
        offset
    );
}

// Chuyển thời gian thanh toán thành milliseconds.
export function parsePaymentTimestamp(
    value,
    offset = PAYMENT_TIMESTAMP_OFFSET
) {
    return parseApiTimestamp(
        value,
        offset
    );
}


// ============================================================
// ĐỊNH DẠNG THỜI GIAN THANH TOÁN
// ============================================================

// Định dạng đầy đủ ngày giờ thanh toán.
export function formatPaymentDateTime(
    value,
    offset = PAYMENT_TIMESTAMP_OFFSET
) {
    return formatApiDateTime(
        value,
        offset
    );
}

// Định dạng ngày thanh toán.
export function formatPaymentDate(
    value,
    offset = PAYMENT_TIMESTAMP_OFFSET
) {
    return formatApiDate(
        value,
        offset
    );
}

// Định dạng giờ thanh toán.
export function formatPaymentTime(
    value,
    offset = PAYMENT_TIMESTAMP_OFFSET
) {
    return formatApiTime(
        value,
        offset
    );
}

// Định dạng thời gian đã trôi qua từ giao dịch.
export function formatPaymentRelativeTime(
    value,
    nowMs = Date.now(),
    offset = PAYMENT_TIMESTAMP_OFFSET
) {
    return formatRelativeTime(
        value,
        nowMs,
        offset
    );
}


// ============================================================
// KIỂM TRA THỜI HẠN THANH TOÁN
// ============================================================

// Kiểm tra giao dịch đã hết thời hạn thanh toán.
export function isPaymentExpired(
    value,
    nowMs = Date.now(),
    offset = PAYMENT_TIMESTAMP_OFFSET
) {
    const timestamp = parsePaymentTimestamp(
        value,
        offset
    );

    return (
        Number.isFinite(timestamp) &&
        timestamp <= nowMs
    );
}

// Tính thời gian thanh toán còn lại theo milliseconds.
export function getPaymentRemainingMs(
    value,
    nowMs = Date.now(),
    offset = PAYMENT_TIMESTAMP_OFFSET
) {
    const timestamp = parsePaymentTimestamp(
        value,
        offset
    );

    if (!Number.isFinite(timestamp)) {
        return 0;
    }

    return Math.max(
        0,
        timestamp - nowMs
    );
}
