import {
    API_BASE_URL,
} from "../constants/env";

import type {
    PackageDiscount,
} from "../api/ServiceApi";

// =====================================================
// LINK ẢNH: ghép đường dẫn tương đối với API_BASE_URL
// (lấy từ EXPO_PUBLIC_API_URL, không gõ cứng IP)
// =====================================================

export function getServiceImageUrl(
    path?: string | null,
): string | null {
    const value =
        path?.trim();

    if (!value) {
        return null;
    }

    if (
        /^(https?:\/\/|file:|content:|data:)/i.test(
            value,
        )
    ) {
        return value;
    }

    return `${API_BASE_URL}/${value.replace(/^\/+/, "")}`;
}

// =====================================================
// TIỀN
// =====================================================

export function formatCurrency(
    value?: number | null,
) {
    return (
        new Intl.NumberFormat(
            "vi-VN",
        ).format(
            Number(value ?? 0),
        ) + "đ"
    );
}

// =====================================================
// NGÀY GIỜ "KHÔNG MÚI GIỜ" CỦA BACKEND (LocalDateTime)
// =====================================================

function pad(
    value: number,
) {
    return String(value).padStart(
        2,
        "0",
    );
}

/**
 * "2026-12-12T08:30:00" hoặc "2026-12-12T08:30"
 * hoặc [2026,12,12,8,30] -> Date theo giờ máy.
 */
export function parseLocalDateTime(
    value?: string | number[] | null,
): Date | null {
    if (!value) {
        return null;
    }

    if (Array.isArray(value)) {
        const [
            y,
            m,
            d,
            h = 0,
            min = 0,
            s = 0,
        ] = value;

        return new Date(
            y,
            m - 1,
            d,
            h,
            min,
            s,
        );
    }

    const match =
        /^(\d{4})-(\d{2})-(\d{2})(?:[T ](\d{2}):(\d{2})(?::(\d{2}))?)?/.exec(
            value,
        );

    if (!match) {
        return null;
    }

    return new Date(
        Number(match[1]),
        Number(match[2]) - 1,
        Number(match[3]),
        Number(match[4] ?? 0),
        Number(match[5] ?? 0),
        Number(match[6] ?? 0),
    );
}

/**
 * Date -> "yyyy-MM-ddTHH:mm:ss" để gửi backend.
 * endOfDay = true thì lấy 23:59:00 của ngày đó,
 * ngược lại lấy 00:00:00.
 */
export function toLocalDateTimeString(
    date: Date,
    endOfDay: boolean,
) {
    const day =
        `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;

    return `${day}T${endOfDay ? "23:59:00" : "00:00:00"}`;
}

/** Date hoặc chuỗi backend -> "12/12/2026" */
export function formatDateVN(
    value?: Date | string | null,
) {
    const date =
        value instanceof Date
            ? value
            : parseLocalDateTime(
                value,
            );

    if (!date) {
        return "--";
    }

    return `${pad(date.getDate())}/${pad(date.getMonth() + 1)}/${date.getFullYear()}`;
}

/**
 * Date -> "yyyy-MM-ddTHH:mm:00" để gửi backend,
 * GIỮ NGUYÊN giờ phút người dùng đã chọn
 * (giống ô datetime-local bên web).
 */
export function toLocalDateTimeWithTime(
    date: Date,
) {
    const day =
        `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;

    return `${day}T${pad(date.getHours())}:${pad(date.getMinutes())}:00`;
}

/** Date hoặc chuỗi backend -> "08:30" */
export function formatTimeVN(
    value?: Date | string | null,
) {
    const date =
        value instanceof Date
            ? value
            : parseLocalDateTime(
                value,
            );

    if (!date) {
        return "--:--";
    }

    return `${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

/** Date hoặc chuỗi backend -> "08:30 12/12/2026" */
export function formatDateTimeVN(
    value?: Date | string | null,
) {
    return `${formatTimeVN(value)} ${formatDateVN(value)}`;
}

// =====================================================
// TRẠNG THÁI GIẢM GIÁ
// =====================================================

export type DiscountStatus = {
    label: string;
    className: string;
    textClassName: string;
};

export function getDiscountStatus(
    discount: PackageDiscount,
): DiscountStatus {
    if (!discount.isActive) {
        return {
            label: "Đã tắt",
            className: "bg-slate-100",
            textClassName: "text-slate-500",
        };
    }

    const now =
        Date.now();

    const start =
        parseLocalDateTime(
            discount.startAt,
        )?.getTime() ?? 0;

    const end =
        parseLocalDateTime(
            discount.endAt,
        )?.getTime() ?? 0;

    if (now < start) {
        return {
            label: "Sắp diễn ra",
            className: "bg-sky-50",
            textClassName: "text-sky-600",
        };
    }

    if (now > end) {
        return {
            label: "Hết hạn",
            className: "bg-red-50",
            textClassName: "text-red-500",
        };
    }

    return {
        label: "Đang áp dụng",
        className: "bg-emerald-50",
        textClassName: "text-emerald-600",
    };
}

export function formatDiscountValue(
    discount: Pick<
        PackageDiscount,
        "discountType" | "value"
    >,
) {
    return discount.discountType ===
        "PERCENT"
        ? `${Number(discount.value)}%`
        : formatCurrency(
            discount.value,
        );
}
