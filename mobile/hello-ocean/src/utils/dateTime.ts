// Timestamp backend và thời gian nghiệp vụ sử dụng hai offset riêng.
export const DISPLAY_TIME_ZONE = 'Asia/Ho_Chi_Minh';
export const API_TIMESTAMP_OFFSET = process.env.EXPO_PUBLIC_API_TIMESTAMP_OFFSET || 'Z';
export const PAYMENT_TIMESTAMP_OFFSET = process.env.EXPO_PUBLIC_PAYMENT_TIMESTAMP_OFFSET || 'Z';
export const BUSINESS_TIMESTAMP_OFFSET = process.env.EXPO_PUBLIC_BOOKING_SCHEDULE_OFFSET || '+07:00';

// Giữ offset có sẵn; chỉ bổ sung offset cho LocalDateTime.
export function parseApiTimestamp(value: unknown, offset = API_TIMESTAMP_OFFSET): number {
    if (value instanceof Date) return value.getTime();
    if (typeof value === 'number') return Number.isFinite(value) ? value : NaN;
    if (Array.isArray(value)) {
        const [y, m, d, h = 0, min = 0, s = 0, nano = 0] = value;
        const pad = (n: number) => String(n).padStart(2, '0');
        value = `${y}-${pad(m)}-${pad(d)}T${pad(h)}:${pad(min)}:${pad(s)}.${String(Math.floor(nano / 1000000)).padStart(3, '0')}`;
    }
    if (typeof value !== 'string' || !value.trim()) return NaN;
    let text = value.trim().replace(' ', 'T').replace(/(\.\d{3})\d+/, '$1');
    if (/^\d{4}-\d{2}-\d{2}$/.test(text)) {
        text += 'T00:00:00';
        offset = BUSINESS_TIMESTAMP_OFFSET;
    }
    if (!/(?:Z|[+-]\d{2}:?\d{2})$/i.test(text) && offset !== 'LOCAL') text += offset;
    return Date.parse(text);
}
export const apiDate = (value: unknown, offset = API_TIMESTAMP_OFFSET) => new Date(parseApiTimestamp(value, offset));
export const paymentDate = (value: unknown) => apiDate(value, PAYMENT_TIMESTAMP_OFFSET);
export const paymentTimestamp = (value: unknown) => parseApiTimestamp(value, PAYMENT_TIMESTAMP_OFFSET);
export const businessTimestamp = (value: unknown) => parseApiTimestamp(value, BUSINESS_TIMESTAMP_OFFSET);
export const bookingTimestamp = (value: unknown, type?: string | null) => parseApiTimestamp(value, type === 'SCHEDULED' ? BUSINESS_TIMESTAMP_OFFSET : API_TIMESTAMP_OFFSET);
export const bookingDate = (value: unknown, type?: string | null) => new Date(bookingTimestamp(value, type));

// Định dạng giờ Việt Nam, giữ các tùy chọn hiển thị của từng màn hình.
export function vnFormat(date: Date, kind: 'date' | 'time' | 'datetime' = 'datetime', locale: string = 'vi-VN', options?: Intl.DateTimeFormatOptions): string {
    if (!Number.isFinite(date.getTime())) return '—';
    const opts = { ...options, timeZone: DISPLAY_TIME_ZONE };
    if (kind === 'date') return date.toLocaleDateString(locale, opts);
    if (kind === 'time') return date.toLocaleTimeString(locale, opts);
    return date.toLocaleString(locale, opts);
}
export const formatApiDateTime = (value: unknown) => vnFormat(apiDate(value));
export const formatBookingDateTime = (value: unknown, type?: string | null) => vnFormat(bookingDate(value, type), "datetime", "vi-VN", { day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" });
export function businessDayKey(value: unknown = Date.now()): string {
    const time = parseApiTimestamp(value);
    const date = new Date(time + 7 * 3600000);
    return Number.isFinite(date.getTime()) ? date.toISOString().slice(0, 10) : '';
}
// Date giả lập lịch địa phương để giữ tương thích DateTimePicker và phép tính lịch.
// Không dùng giá trị epoch của Date này cho deadline hoặc gửi timestamp hệ thống.
export function businessCalendarDate(value: unknown = Date.now()): Date {
    const d = new Date(parseApiTimestamp(value) + 7 * 3600000);
    return new Date(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate(), d.getUTCHours(), d.getUTCMinutes(), d.getUTCSeconds(), d.getUTCMilliseconds());
}
