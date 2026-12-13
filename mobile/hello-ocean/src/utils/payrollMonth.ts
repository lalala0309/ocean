import {
    businessCalendarDate,
    apiDate,
} from "./dateTime";

// =====================================================
// HÀM DÙNG CHUNG CHO MÀN LƯƠNG (nhân viên + chủ tổ chức)
// Giống các hàm ở đầu StaffPayroll.jsx / ProviderPayroll.jsx trên web.
// =====================================================

const pad = (n: number) => String(n).padStart(2, "0");

/** 150000 -> "150.000đ" */
export const formatMoney = (value?: number | string | null) =>
    `${Number(value || 0).toLocaleString("vi-VN")}đ`;

/** "2026-11-05T09:30:00" -> "09:30 05/11/2026" */
export const formatDateTime = (value?: string | null) => {
    if (!value) return "—";

    const date = businessCalendarDate(apiDate(value));

    if (Number.isNaN(date.getTime())) return "—";

    return (
        `${pad(date.getHours())}:${pad(date.getMinutes())} ` +
        `${pad(date.getDate())}/${pad(date.getMonth() + 1)}/${date.getFullYear()}`
    );
};

/** Tháng hiện tại dạng "2026-12" */
export const currentMonth = () => {
    const now = businessCalendarDate();
    return `${now.getFullYear()}-${pad(now.getMonth() + 1)}`;
};

/** Lùi / tiến tháng: shiftMonth("2026-12", -1) -> "2026-11" */
export const shiftMonth = (month: string, delta: number) => {
    const [year, mon] = month.split("-").map(Number);
    const date = new Date(year, mon - 1 + delta, 1);
    return `${date.getFullYear()}-${pad(date.getMonth() + 1)}`;
};

/** "2026-11" -> "Tháng 11/2026" */
export const monthLabel = (month: string) => {
    const [year, mon] = month.split("-");
    return `Tháng ${Number(mon)}/${year}`;
};

/** "2026-11" -> { from: "2026-11-01T00:00:00", to: "2026-12-01T00:00:00" } */
export const monthToRange = (month: string) => {
    const [year, mon] = month.split("-").map(Number);

    const nextYear = mon === 12 ? year + 1 : year;
    const nextMonth = mon === 12 ? 1 : mon + 1;

    return {
        from: `${year}-${pad(mon)}-01T00:00:00`,
        to: `${nextYear}-${pad(nextMonth)}-01T00:00:00`,
    };
};

/** Lấy câu báo lỗi từ backend (message hoặc error). */
export const getPayrollError = (caught: any, fallback: string) =>
    caught?.response?.data?.message ||
    caught?.response?.data?.error ||
    caught?.message ||
    fallback;

