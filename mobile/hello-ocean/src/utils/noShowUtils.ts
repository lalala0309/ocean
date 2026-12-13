import {
    apiDate,
    businessCalendarDate,
} from "./dateTime";

// TIỆN ÍCH "KHÁCH VẮNG MẶT" (NO-SHOW / BOOM)
// Dùng chung cho màn chi tiết đơn của provider và staff.

/** Số cuộc gọi hợp lệ backend yêu cầu trước khi cho kết thúc đơn */
export const REQUIRED_VALID_CALLS = 3;

/** "2026-12-12T21:40:00" -> mili giây, lỗi thì NaN */
export function getDeadlineTime(
    deadline?: string | number[] | null,
): number {
    const date =
        apiDate(deadline);

    return date
        ? date.getTime()
        : NaN;
}

/** Số mili giây còn lại tới hạn chờ (không âm). Không có hạn thì NaN */
export function getRemainingMs(
    deadline: string | number[] | null | undefined,
    now: number,
): number {
    const deadlineTime =
        getDeadlineTime(deadline);

    if (!Number.isFinite(deadlineTime)) {
        return NaN;
    }

    return Math.max(
        0,
        deadlineTime - now,
    );
}

/** 754000 -> "12:34" */
export function formatCountdown(
    ms: number,
): string {
    if (!Number.isFinite(ms)) {
        return "--:--";
    }

    const totalSeconds =
        Math.ceil(ms / 1000);

    const minutes =
        Math.floor(totalSeconds / 60);

    const seconds =
        totalSeconds % 60;

    return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
}

/** "2026-12-12T21:40:00" -> "21:40 12/12/2026" */
export function formatNoShowTime(
    value?: string | number[] | null,
): string {
    const date =
        businessCalendarDate(apiDate(value));

    if (!Number.isFinite(date.getTime())) {
        return "";
    }

    const pad = (n: number) =>
        String(n).padStart(2, "0");

    return `${pad(date.getHours())}:${pad(date.getMinutes())} ${pad(date.getDate())}/${pad(date.getMonth() + 1)}/${date.getFullYear()}`;
}

/** Lấy câu báo lỗi backend */
export function getNoShowErrorMessage(
    error: any,
): string {
    const data =
        error?.response?.data;

    if (typeof data === "string" && data.trim()) {
        return data;
    }

    return (
        data?.message ??
        data?.error ??
        error?.message ??
        "Không thể kết thúc đơn."
    );
}

/** Backend từ chối vì chưa đủ 3 cuộc gọi hợp lệ */
export function isInsufficientEvidence(
    error: any,
): boolean {
    const message =
        getNoShowErrorMessage(error)
            .toLowerCase();

    return (
        message.includes("chưa đủ bằng chứng") ||
        message.includes("không đủ bằng chứng") ||
        message.includes("cuộc gọi hợp lệ")
    );
}

/** "... ghi nhận 1/3 cuộc gọi hợp lệ ..." -> 1. Không thấy thì null */
export function getValidCallCount(
    error: any,
): number | null {
    const match =
        /(\d+)\s*\/\s*3/.exec(
            getNoShowErrorMessage(error),
        );

    return match
        ? Number(match[1])
        : null;
}

/** Diễn giải kết quả noShowResult của đơn BOOM */
export function getNoShowResultText(
    result?: string | null,
): string {
    if (result === "CUSTOMER_UNREACHABLE") {
        return "Không liên hệ được khách. Hệ thống đã xác minh đủ các cuộc gọi nhỡ.";
    }

    if (result === "CUSTOMER_CONTACTED_BUT_NOT_PRESENT") {
        return "Khách đã nghe máy nhưng không xuất hiện tại điểm hẹn.";
    }

    return "Khách không tiếp nhận dịch vụ.";
}