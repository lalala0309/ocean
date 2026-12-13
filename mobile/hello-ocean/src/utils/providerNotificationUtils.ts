import {
    AlertCircle,
    CalendarClock,
    CheckCircle2,
    Package,
    Star,
    Wallet,
} from "lucide-react-native";
import {
    apiDate,
    businessCalendarDate,
} from "./dateTime";

import {
    getNotificationBookingId,
    type CustomerNotification,
} from "../api/CustomerNotificationApi";

export type NotiRole = "PROVIDER" | "STAFF";
export type NotiCategory = "ORDER" | "LEAVE" | "COMPLAINT" | "REVIEW" | "PAYROLL" | "WALLET";
export type NotiTab = "ALL" | NotiCategory;
export type NotiTarget = { name: string; params?: Record<string, unknown> } | null;

export function getNotiCategory(n?: CustomerNotification | null): NotiCategory {
    const category = String(n?.category || "").toUpperCase();
    const type = String(n?.type || "").toUpperCase();
    if (category === "LEAVE" || type.includes("LEAVE")) return "LEAVE";
    if (category === "COMPLAINT" || type.includes("COMPLAINT")) return "COMPLAINT";
    if (category === "REVIEW" || type.includes("REVIEW")) return "REVIEW";
    if (category === "PAYROLL" || type.includes("PAYROLL")) return "PAYROLL";
    if (category === "WALLET" || type.includes("WALLET")) return "WALLET";
    return "ORDER";
}

export function getNotiTabs(role: NotiRole, isOrganization: boolean): { key: NotiTab; label: string }[] {
    if (role === "STAFF") {
        return [
            { key: "ALL", label: "Tất cả" },
            { key: "ORDER", label: "Đơn hàng" },
            { key: "LEAVE", label: "Nghỉ phép" },
            { key: "COMPLAINT", label: "Khiếu nại" },
            { key: "REVIEW", label: "Đánh giá" },
            { key: "PAYROLL", label: "Lương" },
        ];
    }
    const tabs: { key: NotiTab; label: string }[] = [
        { key: "ALL", label: "Tất cả" },
        { key: "ORDER", label: "Đơn hàng" },
    ];
    if (isOrganization) tabs.push({ key: "LEAVE", label: "Nghỉ phép" });
    tabs.push({ key: "COMPLAINT", label: "Khiếu nại" });
    tabs.push({ key: "WALLET", label: "Ví" });
    return tabs;
}

function positiveId(value: unknown): number | null {
    const id = Number(value);
    return Number.isSafeInteger(id) && id > 0 ? id : null;
}

export function getNotiTarget(n: CustomerNotification, role: NotiRole): NotiTarget {
    const category = getNotiCategory(n);
    const referenceType = String(n.referenceType || "").toUpperCase();
    const bookingId = getNotificationBookingId(n);
    const complaintId = referenceType === "COMPLAINT" ? positiveId(n.referenceId) : null;

    if (role === "STAFF") {
        switch (category) {
            case "LEAVE": return { name: "StaffLeaveRequests" };
            case "COMPLAINT": return { name: "StaffComplaints" };
            case "REVIEW": return { name: "StaffReviews" };
            case "PAYROLL":
            case "WALLET": return null;
            default:
                return bookingId
                    ? { name: "StaffOrderDetail", params: { bookingId } }
                    : { name: "StaffTabs", params: { screen: "StaffOrders" } };
        }
    }

    switch (category) {
        case "LEAVE": return { name: "ProviderLeaveRequests" };
        case "COMPLAINT":
            return complaintId
                ? { name: "ProviderComplaintDetail", params: { complaintId } }
                : { name: "ProviderComplaints" };
        case "WALLET": return { name: "ProviderWallet" };
        case "PAYROLL": return null;
        default:
            return bookingId
                ? { name: "ProviderOrderDetail", params: { bookingId } }
                : { name: "ProviderTabs", params: { screen: "ProviderOrders" } };
    }
}

export function getNotiVisual(type?: string) {
    const v = String(type || "").toUpperCase();
    if (v.includes("CANCELLED") || v.includes("BOOM") || v.includes("REJECTED") || v.includes("COMPLAINT"))
        return { Icon: AlertCircle, color: "#EF4444", bg: "#FEF2F2" };
    if (v.includes("COMPLETED") || v.includes("APPROVED"))
        return { Icon: CheckCircle2, color: "#059669", bg: "#ECFDF5" };
    if (v.includes("REMINDER") || v.includes("LEAVE"))
        return { Icon: CalendarClock, color: "#D97706", bg: "#FFFBEB" };
    if (v.includes("REVIEW")) return { Icon: Star, color: "#F59E0B", bg: "#FFFBEB" };
    if (v.includes("PAYROLL") || v.includes("WALLET"))
        return { Icon: Wallet, color: "#059669", bg: "#ECFDF5" };
    return { Icon: Package, color: "#4F7A8C", bg: "#E6F0F4" };
}

const pad = (n: number) => String(n).padStart(2, "0");

export function formatNotiTime(value?: string) {
    if (!value) return "";
    const d = businessCalendarDate(apiDate(value));
    if (Number.isNaN(d.getTime())) return "";
    return `${pad(d.getHours())}:${pad(d.getMinutes())} ${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()}`;
}

function formatNotiDate(value?: string) {
    if (!value) return "Thông báo khác";
    const d = businessCalendarDate(apiDate(value));
    if (Number.isNaN(d.getTime())) return "Thông báo khác";
    return `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()}`;
}

export function groupNotiByDate<T extends CustomerNotification>(items: T[]) {
    const groups = new Map<string, T[]>();
    items.forEach((item) => {
        const key = formatNotiDate(item.eventOccurredAt || item.createdAt);
        if (!groups.has(key)) groups.set(key, []);
        groups.get(key)!.push(item);
    });
    return [...groups.entries()].map(([title, data]) => ({ title, data }));
}

