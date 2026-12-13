// Tiện ích giá giảm (cách tính giống backend)
//   PERCENT: tiền giảm = giá gốc * % / 100
//   FIXED  : tiền giảm = số tiền nhập
//   tiền giảm không vượt quá giá gốc

function pad(value) {
    return String(value).padStart(2, "0");
}

/** 150000 -> "150.000 ₫" */
export function formatVnd(value) {
    return `${Math.round(Number(value || 0)).toLocaleString("vi-VN")} ₫`;
}

/** Tính giá sau giảm để XEM TRƯỚC trong form (backend vẫn là nơi tính thật) */
export function calcDiscountedPrice(basePrice, discountType, value) {
    const base = Number(basePrice || 0);
    const discountValue = Number(value || 0);

    if (base <= 0 || discountValue <= 0) {
        return base;
    }

    let amount =
        discountType === "PERCENT"
            ? (base * discountValue) / 100
            : discountValue;

    if (amount > base) {
        amount = base;
    }

    return Math.round((base - amount) * 100) / 100;
}

/** ("PERCENT", 20) -> "-20%" ; ("FIXED", 50000) -> "-50.000đ" */
export function formatDiscountBadge(discountType, value) {
    if (value === null || value === undefined) {
        return "";
    }

    return discountType === "PERCENT"
        ? `-${Number(value)}%`
        : `-${Number(value).toLocaleString("vi-VN")}đ`;
}

/**
 * LocalDateTime của backend -> "08:30 19/12/2026".
 * Nhận cả chuỗi "2026-12-19T08:30:00" lẫn mảng [2026,12,19,8,30].
 */
export function formatLocalDateTime(value) {
    if (!value) {
        return "---";
    }

    let parts = value;

    if (!Array.isArray(value)) {
        const match =
            /^(\d{4})-(\d{2})-(\d{2})(?:[T ](\d{2}):(\d{2}))?/.exec(
                String(value)
            );

        if (!match) {
            return "---";
        }

        parts = [
            Number(match[1]),
            Number(match[2]),
            Number(match[3]),
            Number(match[4] ?? 0),
            Number(match[5] ?? 0),
        ];
    }

    const [year, month, day, hour = 0, minute = 0] = parts;

    return `${pad(hour)}:${pad(minute)} ${pad(day)}/${pad(month)}/${year}`;
}
