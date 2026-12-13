import { formatApiDateTime, parseApiTimestamp } from "../../utils/dateTime";
import { formatPaymentDateTime, parsePaymentTimestamp } from "../../utils/paymentTime";


import {
    AlertCircle,
    Check,
    ChevronDown,
    ChevronRight,
    ClipboardList,
    Search,
    SlidersHorizontal,
    Store,
    Wallet,
    X
} from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useNavigate } from "react-router-dom";
import apiClient, { authHeaders } from "../../api/apiClient";
import { getMyComplaints } from "../../api/ComplaintApi";
import { resolveApiUrl } from "../../utils/apiUrl";
import ComplaintDetailModal from "../complaint/ComplaintDetailModal";

const inputClass =
    "w-full rounded-lg border border-[#CBD9E6] bg-white " +
    "px-3 py-2 text-[12px] leading-5 text-[#2F416D] outline-none " +
    "focus:border-[#587C8D] focus:ring-2 focus:ring-[#587C8D]/15";

const REFUND_PAGE_SIZE = 4;
const REFUND_CACHE = new Map();

const getToken = () => localStorage.getItem("token");

function unwrap(value) {
    return value?.data ?? value;
}

function extractList(value) {
    const data = unwrap(value);

    if (Array.isArray(data)) return data;
    if (Array.isArray(data?.content)) return data.content;
    if (Array.isArray(data?.data)) return data.data;
    if (Array.isArray(data?.data?.content)) return data.data.content;

    return null;
}

function money(value) {
    if (value == null || value === "") return "—";

    const number = Number(value);

    return Number.isFinite(number)
        ? `${number.toLocaleString("vi-VN")} đ`
        : "—";
}

// Hiển thị thời gian theo nguồn dữ liệu và múi giờ Việt Nam.
function dateTime(value, type = "refund") {
    if (!value) return "—";

    const formatted = type === "refund"
        ? formatPaymentDateTime(value)
        : formatApiDateTime(value);

    return formatted === "—" ? String(value) : formatted;
}

function statusInfo(status, type) {
    const key = String(status || "").toUpperCase();

    const refund = {
        WAITING_BANK_INFO: ["Chờ thông tin nhận tiền", "amber"],
        PENDING: ["Chờ hoàn tiền", "amber"],
        PROCESSING: ["Đang hoàn tiền", "blue"],
        COMPLETED: ["Hoàn tiền thành công", "green"],
        REVIEW_REQUIRED: ["Cần kiểm tra", "amber"],
        FAILED: ["Hoàn tiền thất bại", "red"],
        CANCELLED: ["Đã hủy", "gray"],
    };

    const complaint = {
        PENDING: ["Chờ xử lý", "amber"],
        OPEN: ["Chờ xử lý", "amber"],
        IN_PROGRESS: ["Đang xử lý", "blue"],
        PROCESSING: ["Đang xử lý", "blue"],
        RESOLVED: ["Đã giải quyết", "green"],
        COMPLETED: ["Đã hoàn tất", "green"],
        CLOSED: ["Đã đóng", "gray"],
        REJECTED: ["Đã từ chối", "red"],
        CANCELLED: ["Đã hủy", "gray"],
    };

    const [label, tone] =
        (type === "refund" ? refund : complaint)[key] ||
        [key || "Chưa xác định", "gray"];

    const colors = {
        amber: "bg-amber-50 text-amber-700 border-amber-200",
        blue: "bg-blue-50 text-blue-700 border-blue-200",
        green: "bg-emerald-50 text-emerald-700 border-emerald-200",
        red: "bg-red-50 text-red-700 border-red-200",
        gray: "bg-slate-50 text-slate-600 border-slate-200",
    };

    return {
        label,
        className: colors[tone],
    };
}

function statusGroup(status) {
    const value = String(status || "").toUpperCase();

    if (["PENDING", "OPEN", "WAITING_BANK_INFO"].includes(value))
        return "pending";

    if (
        ["PROCESSING", "IN_PROGRESS", "REVIEW_REQUIRED"].includes(value)
    )
        return "processing";

    if (
        ["COMPLETED", "RESOLVED", "CLOSED"].includes(value)
    )
        return "completed";

    if (["REJECTED", "FAILED", "CANCELLED"].includes(value))
        return "rejected";

    return "other";
}

function StatusBadge({ status, type }) {
    const info = statusInfo(status, type);

    return (
        <span
            className={`inline-flex shrink-0 items-center rounded-full border px-2.5 py-1 text-[11px] font-semibold ${info.className}`}
        >
            {info.label}
        </span>
    );
}

function InfoRow({ label, value }) {
    if (value == null || value === "") return null;

    return (
        <div className="flex flex-wrap items-start justify-between gap-2 border-b border-[#CBD9E6]/50 py-2.5 last:border-0">
            <span className="text-[12px] text-[#587C8D]">
                {label}
            </span>

            <span className="max-w-[65%] break-words text-right text-[12px] font-semibold text-[#2F416D]">
                {value}
            </span>
        </div>
    );
}

/* =========================================
   SKELETON LOADING
========================================= */

function SkeletonLine({ className = "" }) {
    return (
        <div
            className={`animate-pulse rounded-md bg-[#CBD9E6]/60 ${className}`}
        />
    );
}

function RecordCardSkeleton() {
    return (
        <div
            aria-hidden="true"
            className="overflow-hidden rounded-2xl border border-[#CBD9E6]/70 bg-white"
        >
            <div className="flex items-center justify-between gap-3 border-b border-[#CBD9E6]/50 px-4 py-3">
                <div className="flex items-center gap-2">
                    <SkeletonLine className="h-8 w-8 rounded-full" />
                    <SkeletonLine className="h-3 w-28" />
                </div>

                <SkeletonLine className="h-6 w-32 rounded-full" />
            </div>

            <div className="flex gap-3 px-4 py-3.5">
                <SkeletonLine className="h-[92px] w-[92px] shrink-0 rounded-xl sm:h-[108px] sm:w-[108px]" />

                <div className="min-w-0 flex-1 space-y-3">
                    <SkeletonLine className="h-4 w-2/3" />
                    <SkeletonLine className="h-3 w-1/2" />
                    <SkeletonLine className="h-3 w-24" />
                    <SkeletonLine className="h-3 w-36" />
                    <SkeletonLine className="h-4 w-40" />
                </div>
            </div>

            <div className="flex items-center justify-between gap-3 border-t border-[#CBD9E6]/50 bg-[#F5EFEB]/25 px-4 py-3">
                <SkeletonLine className="h-3 w-28" />

                <div className="flex gap-3">
                    <SkeletonLine className="h-3 w-16" />
                    <SkeletonLine className="h-3 w-20" />
                </div>
            </div>
        </div>
    );
}

function RecordListSkeleton() {
    return (
        <div
            role="status"
            aria-label="Đang tải danh sách"
            className="space-y-3"
        >
            <SkeletonLine className="h-3 w-32" />

            <div className="max-h-[620px] space-y-3 overflow-hidden">
                {Array.from({ length: 3 }, (_, index) => (
                    <RecordCardSkeleton key={index} />
                ))}
            </div>

            <span className="sr-only">
                Đang tải dữ liệu, vui lòng chờ...
            </span>
        </div>
    );
}

/* =========================================
   EMPTY STATE
========================================= */

function EmptyState({ type, filtered }) {
    const Icon = type === "refund" ? Wallet : ClipboardList;

    return (
        <div className="flex flex-col items-center rounded-2xl border border-[#CBD9E6]/60 bg-[#F5EFEB]/40 px-4 py-12 text-center">
            <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-[#CBD9E6]/60">
                <Icon size={23} className="text-[#587C8D]" />
            </div>

            <h3 className="text-[13px] font-semibold text-[#2F416D]">
                {filtered
                    ? "Không tìm thấy kết quả phù hợp"
                    : type === "refund"
                        ? "Bạn chưa có yêu cầu hoàn tiền"
                        : "Bạn chưa gửi khiếu nại nào"}
            </h3>

            <p className="mt-1 max-w-sm text-[12px] leading-5 text-[#587C8D]">
                {filtered
                    ? "Thử thay đổi từ khóa hoặc bộ lọc trạng thái."
                    : "Các thông tin phát sinh từ đơn đặt dịch vụ sẽ xuất hiện tại đây."}
            </p>
        </div>
    );
}

/* =========================================
   SERVICE IMAGE
========================================= */

function ServiceThumbnail({ booking }) {
    const url =
        booking?.serviceImageUrl ||
        booking?.serviceImage ||
        booking?.imageUrl ||
        booking?.packageImageUrl;

    return (
        <div className="flex h-[76px] w-[76px] shrink-0 items-center justify-center overflow-hidden rounded-lg bg-[#CBD9E6]/35">
            {url ? (
                <img
                    src={resolveApiUrl(url)}
                    alt="Hình ảnh dịch vụ"
                    loading="lazy"
                    className="h-full w-full object-cover"
                />
            ) : (
                <Store size={28} className="text-[#587C8D]" />
            )}
        </div>
    );
}

/* =========================================
   REFUND / COMPLAINT CARD
========================================= */

function RecordCard({
    type,
    record,
    booking,
    onDetail,
    onProvider,
}) {
    const isRefund = type === "refund";

    const bookingId = record.bookingId ?? booking?.bookingId;
    const providerId = booking?.providerId ?? record?.providerId ?? null;

    const providerName =
        booking?.providerName ||
        booking?.shopName ||
        record.providerName ||
        "Nhà cung cấp";

    const providerAvatar =
        booking?.providerAvatarUrl ||
        booking?.providerAvatar ||
        booking?.shopAvatarUrl ||
        booking?.shopAvatar ||
        record.providerAvatarUrl ||
        record.providerAvatar ||
        null;

    const serviceName =
        booking?.serviceName ||
        record.serviceName ||
        "Dịch vụ đã đặt";

    const packageName =
        booking?.packageName ||
        booking?.servicePackageName ||
        record.packageName;

    const createdAt =
        record.createdAt ||
        record.requestedAt ||
        record.submittedAt;

    const refundAmount =
        record.amount ??
        record.refundAmount ??
        record.totalRefundAmount;


    // Thông tin thanh toán thực tế từ Payment API
    const payment = record.paymentDetail;

    const paymentAmountRaw = payment?.amount;

    const paymentAmount =
        paymentAmountRaw != null &&
            paymentAmountRaw !== "" &&
            Number.isFinite(Number(paymentAmountRaw))
            ? Number(paymentAmountRaw)
            : null;

    // Trạng thái thanh toán phải được xác nhận.
    const paymentStatus = String(
        payment?.status || ""
    ).toUpperCase();

    const isPaid = [
        "PAID",
        "SUCCESS",
        "SUCCEEDED",
        "COMPLETED",
        "REFUNDED",
        "PARTIALLY_REFUNDED",
    ].includes(paymentStatus);

    // Giá được lưu tại thời điểm đặt dịch vụ
    const basePriceRaw = booking?.basePrice;
    const finalPriceRaw = booking?.finalPrice;
    const totalPriceRaw = booking?.totalPrice;
    const discountRaw = booking?.discountAmount;

    const toAmount = (value) =>
        value != null &&
            value !== "" &&
            Number.isFinite(Number(value))
            ? Number(value)
            : null;

    const basePrice = toAmount(basePriceRaw);
    const finalPrice = toAmount(finalPriceRaw);
    const totalPrice = toAmount(totalPriceRaw);
    const discountAmount = toAmount(discountRaw);

    // Ưu tiên số tiền giao dịch được Payment API xác nhận.
    const paid = isPaid ? paymentAmount : null;

    // Chỉ xác định giảm giá khi dữ liệu booking xác nhận.
    const hasDiscount =
        booking?.hasDiscount === true &&
        discountAmount !== null &&
        discountAmount > 0 &&
        basePrice !== null &&
        finalPrice !== null &&
        basePrice > finalPrice;

    // Giá gốc toàn đơn = tổng tiền sau giảm + khoản giảm.
    // Không cộng lại phí một cách tùy tiện.
    const originalTotal =
        hasDiscount && totalPrice !== null
            ? totalPrice + discountAmount
            : null;

    // Chỉ gạch giá khi đã xác nhận cả hai số tiền
    // và giá gốc thực sự cao hơn tiền thanh toán.
    const showOriginalPrice =
        paid !== null &&
        originalTotal !== null &&
        originalTotal > paid;


    return (
        <article className="overflow-hidden rounded-xl border border-[#CBD9E6]/80 bg-white transition-colors hover:border-[#587C8D]/50">
            {/* NHÀ CUNG CẤP */}
            <div className="flex items-center justify-between gap-2 border-b border-[#CBD9E6]/50 px-3 py-1.5">
                <button
                    type="button"
                    disabled={providerId == null}
                    onClick={() => onProvider?.(providerId)}
                    className="group flex min-w-0 items-center gap-2 rounded-lg px-1 py-0.5 transition-colors hover:bg-[#F5EFEB] disabled:cursor-default disabled:hover:bg-transparent"
                    title={providerId != null ? `Xem cửa hàng ${providerName}` : undefined}
                >
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center overflow-hidden rounded-full bg-[#CBD9E6]/50 transition-all group-enabled:group-hover:ring-2 group-enabled:group-hover:ring-[#587C8D]/40">
                        {providerAvatar ? (
                            <img src={resolveApiUrl(providerAvatar)} alt={providerName} loading="lazy" className="h-full w-full object-cover transition-transform group-enabled:group-hover:scale-105" />
                        ) : <Store size={14} className="text-[#587C8D]" />}
                    </span>
                    <span
                        className={`truncate text-[12px] font-semibold text-[#2F416D] transition-colors duration-200 ${providerId != null
                            ? "group-hover:text-[#587C8D]"
                            : ""
                            }`}
                    >
                        {providerName}
                    </span>
                </button>

                <StatusBadge status={record.status} type={type} />
            </div>

            {/* NỘI DUNG */}
            <div className="flex gap-2.5 px-3 py-1.5">
                <ServiceThumbnail booking={booking} />

                <div className="flex min-w-0 flex-1 flex-col justify-between gap-1">
                    <div>
                        <h3 className="line-clamp-1 text-[13px] font-semibold text-[#2F416D]">
                            {serviceName}
                        </h3>

                        {packageName && (
                            <p className="mt-0.5 line-clamp-1 text-[11px] text-[#587C8D]">
                                {packageName}
                            </p>
                        )}

                        <p className="mt-0.5 text-[11px] text-[#587C8D]">
                            Mã đơn: {bookingId ?? "—"}
                            <span className="mx-1.5">·</span>
                            {dateTime(createdAt, type)}
                        </p>

                        {!isRefund && (
                            <p className="mt-1 line-clamp-2 text-[11px] text-[#587C8D]">
                                {record.reason ||
                                    record.description ||
                                    record.content ||
                                    "Xem chi tiết khiếu nại"}
                            </p>
                        )}
                    </div>

                    {isRefund && (
                        <div className="mt-auto flex flex-col items-end gap-0.5 text-right">
                            {/* Số tiền đã thanh toán */}
                            {paid !== null ? (
                                <div className="flex flex-wrap items-center justify-end gap-1.5">
                                    {showOriginalPrice && (
                                        <span className="text-[11px] text-gray-400 line-through">
                                            {money(originalTotal)}
                                        </span>
                                    )}

                                    <span className="text-[12px] font-semibold text-[#2F416D]">
                                        {money(paid)}
                                    </span>
                                </div>
                            ) : (
                                <span className="text-[11px] text-[#587C8D]">
                                    Chưa xác minh được số tiền đã thanh toán
                                </span>
                            )}

                            {/* Số tiền hoàn */}
                            <p className="text-[12px] font-semibold text-red-600">
                                Số tiền hoàn: {money(refundAmount)}
                            </p>
                        </div>
                    )}


                </div>
            </div>

            {/* THAO TÁC */}
            <div className="flex items-center justify-end border-t border-[#CBD9E6]/50 px-3 py-1.5">
                <button
                    type="button"
                    onClick={() => onDetail(record)}
                    className="
                inline-flex items-center justify-center gap-1.5
                rounded-lg bg-[#2F416D]
                px-3 py-1.5
                text-[11px] font-semibold text-white
                shadow-sm
                transition-all duration-200
                hover:bg-[#1E2D50]
                hover:shadow-md
                active:scale-[0.98]
            "
                >
                    Xem chi tiết
                    <ChevronRight size={14} strokeWidth={2} />
                </button>
            </div>
        </article>
    );
}

/* =========================================
   REFUND DETAIL MODAL
========================================= */

function formatRefundReason(record, booking) {
    const raw =
        record?.refundReason ??
        record?.reason ??
        record?.cancellationReason ??
        booking?.cancellationReason ??
        null;

    if (raw != null && String(raw).trim() !== "") {
        const text = String(raw).trim();

        const reasonLabels = {
            CUSTOMER_CANCELLED: "Khách hàng hủy đơn",
            CUSTOMER_CANCELED: "Khách hàng hủy đơn",
            PROVIDER_CANCELLED: "Nhà cung cấp hủy đơn",
            PROVIDER_CANCELED: "Nhà cung cấp hủy đơn",
            SYSTEM_CANCELLED: "Hệ thống hủy đơn",
            SYSTEM_CANCELED: "Hệ thống hủy đơn",
            COMPLAINT_RESOLVED:
                "Hoàn tiền theo kết quả giải quyết khiếu nại",
        };

        return reasonLabels[text.toUpperCase()] ?? text;
    }

    const bookingStatus = String(booking?.status ?? "").toUpperCase();

    if (bookingStatus === "REJECTED") {
        return "Nhà cung cấp từ chối yêu cầu đặt dịch vụ";
    }

    return "Chưa có thông tin lý do hoàn tiền.";
}

function RefundDetailModal({ record, booking, onClose, onProvider, onService, }) {
    useEffect(() => {
        if (!record) return undefined;
        const onKeyDown = (event) => {
            if (event.key === "Escape") onClose();
        };
        window.addEventListener("keydown", onKeyDown);
        return () => window.removeEventListener("keydown", onKeyDown);
    }, [record, onClose]);

    if (!record) return null;

    const status = String(record.status || "").toUpperCase();
    const info = statusInfo(status, "refund");
    const completed = status === "COMPLETED";
    const failed = ["FAILED", "CANCELLED"].includes(status);
    const amount = record.amount ?? record.refundAmount ?? record.totalRefundAmount;
    const refundCode = record.refundCode ?? record.refundId ?? record.id;
    const bookingId = record.bookingId ?? booking?.bookingId;
    const serviceId = booking?.serviceId ?? record?.serviceId ?? null;
    const providerId = booking?.providerId ?? record.providerId;
    const providerName = booking?.providerName || booking?.shopName || record.providerName || "Nhà cung cấp";
    const providerAvatar = booking?.providerAvatarUrl || booking?.providerAvatar ||
        booking?.shopAvatarUrl || booking?.shopAvatar || record.providerAvatarUrl || record.providerAvatar;
    const serviceImage = booking?.serviceImageUrl || booking?.serviceImage ||
        booking?.imageUrl || booking?.packageImageUrl;
    const serviceName = booking?.serviceName || record.serviceName || "Dịch vụ đã đặt";
    const packageName = booking?.packageName || booking?.servicePackageName || record.packageName;
    const refundMethod = record.refundMethod || record.paymentMethod || null;
    const requestedAt = record.createdAt || record.requestedAt || record.submittedAt;
    const finishedAt = record.completedAt || record.refundedAt || null;
    // Giá lịch sử của giao dịch: không lấy giá dịch vụ hiện tại.
    const payment = record.paymentDetail;
    const paymentStatus = String(payment?.status || "").toUpperCase();
    const isPaid = [
        "PAID", "SUCCESS", "SUCCEEDED", "COMPLETED", "REFUNDED", "PARTIALLY_REFUNDED",
    ].includes(paymentStatus);
    const toAmount = (value) =>
        value != null && value !== "" && Number.isFinite(Number(value))
            ? Number(value)
            : null;
    const paidAmount = isPaid ? toAmount(payment?.amount) : null;
    const basePrice = toAmount(booking?.basePrice);
    const finalPrice = toAmount(booking?.finalPrice);
    const totalPrice = toAmount(booking?.totalPrice);
    const discountAmount = toAmount(booking?.discountAmount);
    const hasDiscount =
        booking?.hasDiscount === true &&
        discountAmount !== null && discountAmount > 0 &&
        basePrice !== null && finalPrice !== null && basePrice > finalPrice;
    const originalTotal =
        hasDiscount && totalPrice !== null ? totalPrice + discountAmount : null;
    const showOriginalPrice =
        paidAmount !== null && originalTotal !== null && originalTotal > paidAmount;
    const refundReason = formatRefundReason(record, booking);

    const details = [
        { label: "Mã hoàn tiền", value: refundCode },
        { label: "Thời gian yêu cầu", value: dateTime(requestedAt) },
        ...(finishedAt ? [{ label: "Thời gian hoàn tiền", value: dateTime(finishedAt) }] : []),
        ...(refundMethod ? [{ label: "Phương thức nhận", value: refundMethod }] : []),
        { label: "Lý do hoàn tiền", value: refundReason },
        { label: "Tổng tiền hoàn", value: money(amount) },
    ];

    return createPortal(
        <div
            className="fixed inset-0 z-[9999] flex items-center justify-center bg-[#2F416D]/55 p-3 backdrop-blur-[2px]"
            onMouseDown={(event) => {
                if (event.target === event.currentTarget) onClose();
            }}
        >
            <div
                role="dialog"
                aria-modal="true"
                aria-labelledby="refund-detail-title"
                className="flex max-h-[calc(100dvh-24px)] w-full max-w-[500px] flex-col overflow-hidden rounded-2xl bg-white shadow-2xl"
            >
                {/* HEADER */}
                <div className="flex shrink-0 items-center justify-between border-b border-[#CBD9E6]/60 px-4 py-2.5 sm:px-5">
                    <h3 id="refund-detail-title" className="text-[16px] font-bold text-[#2F416D]">
                        Chi tiết hoàn tiền
                    </h3>
                    <button type="button" onClick={onClose} aria-label="Đóng"
                        className="rounded-lg p-1.5 text-[#587C8D] transition-colors hover:bg-[#F5EFEB]">
                        <X size={19} />
                    </button>
                </div>


                <div className="min-h-0 flex-1 space-y-3 overflow-y-auto overscroll-contain px-4 pt-3 pb-6 sm:px-5">

                    {/* TRẠNG THÁI VÀ SỐ TIỀN: CĂN GIỮA, GỌN */}
                    <div className="flex flex-col items-center rounded-xl border border-[#CBD9E6]/70 bg-[#F5EFEB]/20 px-3 py-3 text-center">

                        <div
                            className={`flex h-[72px] w-[72px] items-center justify-center rounded-full ${completed
                                ? "bg-emerald-50"
                                : failed
                                    ? "bg-red-50"
                                    : "bg-[#CBD9E6]/40"
                                }`}
                        >
                            {completed ? (
                                <Wallet
                                    size={36}
                                    strokeWidth={1.7}
                                    className="text-emerald-600"
                                />
                            ) : failed ? (
                                <AlertCircle
                                    size={36}
                                    strokeWidth={1.7}
                                    className="text-red-600"
                                />
                            ) : (
                                <Wallet
                                    size={36}
                                    strokeWidth={1.7}
                                    className="text-[#587C8D]"
                                />
                            )}
                        </div>

                        <p className={`mt-2 text-[12px] font-semibold ${completed ? "text-emerald-700" : failed ? "text-red-700" : "text-[#2F416D]"
                            }`}>
                            {completed ? "Đã hoàn tiền" : info.label}
                        </p>
                        <p className="mt-1 text-[15px] font-bold leading-6 text-[#2F416D]">
                            {money(amount)}
                        </p>
                    </div>

                    {/* CARD DỊCH VỤ: NHÀ CUNG CẤP Ở HÀNG TRÊN */}
                    <section>
                        <h4 className="mb-1.5 text-[13px] font-bold text-[#2F416D]">Thông tin dịch vụ</h4>
                        <div className="overflow-hidden rounded-xl border border-[#CBD9E6]/70 bg-white">
                            <button
                                type="button"
                                disabled={providerId == null}
                                onClick={() => {
                                    if (providerId != null) {
                                        onProvider?.(providerId);
                                    }
                                }}
                                title={
                                    providerId != null
                                        ? `Xem cửa hàng ${providerName}`
                                        : "Không có thông tin nhà cung cấp"
                                }
                                className="group flex w-full cursor-pointer items-center gap-2 border-b border-[#CBD9E6]/60 px-3 py-1.5 text-left transition-colors enabled:hover:bg-[#F5EFEB]/60 disabled:cursor-default"
                            >
                                <span className="flex h-7 w-7 shrink-0 items-center justify-center overflow-hidden rounded-full bg-[#CBD9E6]/50">
                                    {providerAvatar ? (
                                        <img src={resolveApiUrl(providerAvatar)} alt={providerName}
                                            className="h-full w-full object-cover" />
                                    ) : <Store size={16} className="text-[#587C8D]" />}
                                </span>
                                <span className="min-w-0 flex-1 truncate text-[12px] font-semibold text-[#2F416D] group-enabled:group-hover:text-[#587C8D]">
                                    {providerName}
                                </span>
                                {providerId != null && <ChevronRight size={15} className="shrink-0 text-[#587C8D]" />}
                            </button>

                            <button
                                type="button"
                                disabled={serviceId == null}
                                onClick={() => {
                                    if (serviceId != null) {
                                        onService?.(serviceId);
                                    }
                                }}
                                title={
                                    serviceId != null
                                        ? `Xem dịch vụ ${serviceName}`
                                        : "Không có thông tin dịch vụ"
                                }
                                className="group flex w-full items-center gap-2.5 px-3 py-2 text-left transition-colors enabled:cursor-pointer enabled:hover:bg-[#F5EFEB]/60 disabled:cursor-default"
                            >
                                <div className="flex h-[68px] w-[68px] shrink-0 items-center justify-center overflow-hidden rounded-lg bg-[#CBD9E6]/40">
                                    {serviceImage ? (
                                        <img src={resolveApiUrl(serviceImage)} alt={serviceName}
                                            className="h-full w-full object-cover" />
                                    ) : <Store size={26} className="text-[#587C8D]" />}
                                </div>
                                <div className="min-w-0 flex-1">
                                    <h5 className="line-clamp-1 text-[13px] font-semibold text-[#2F416D]">{serviceName}</h5>
                                    {packageName && <p className="mt-0.5 line-clamp-1 text-[11px] text-[#587C8D]">{packageName}</p>}
                                    <p className="mt-0.5 text-[11px] text-[#587C8D]">Mã đơn: {bookingId ?? "—"}</p>
                                </div>
                                <div className="flex shrink-0 flex-col items-end gap-0.5 text-right">
                                    {showOriginalPrice && (
                                        <span className="text-[10px] text-gray-400 line-through">
                                            {money(originalTotal)}
                                        </span>
                                    )}
                                    {paidAmount !== null ? (
                                        <span className="text-[12px] font-semibold text-[#2F416D]">
                                            {money(paidAmount)}
                                        </span>
                                    ) : (
                                        <span className="max-w-[100px] text-[10px] leading-4 text-[#587C8D]">
                                            Chưa xác minh giá thanh toán
                                        </span>
                                    )}
                                </div>
                            </button>
                        </div>
                    </section>

                    {/* THÔNG TIN HOÀN TIỀN */}
                    <section>
                        <h4 className="mb-1.5 text-[13px] font-bold text-[#2F416D]">Thông tin hoàn tiền</h4>
                        <div className="overflow-hidden rounded-xl border border-[#CBD9E6]/70 bg-white">
                            <div className="divide-y divide-[#CBD9E6]/50 px-3.5">
                                {details.map(({ label, value }) => (
                                    <div key={label} className="flex items-start justify-between gap-3 py-2">
                                        <span className="shrink-0 text-[11px] text-[#587C8D]">{label}</span>
                                        <span className="min-w-0 break-words text-right text-[11px] font-semibold text-[#2F416D]">
                                            {value ?? "—"}
                                        </span>
                                    </div>
                                ))}
                            </div>
                        </div>
                        {record.failureReason && (
                            <div className="mt-3 flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-[12px] leading-5 text-red-700">
                                <AlertCircle size={16} className="mt-0.5 shrink-0" />
                                <span>{record.failureReason}</span>
                            </div>
                        )}
                    </section>
                </div>
            </div>
        </div>,
        document.body
    );
}

/* =========================================
   PAGINATED REFUND API + IN-MEMORY CACHE
========================================= */
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function requestWithRetry(task) {
    try {
        return await task();
    } catch (error) {
        const status = error?.response?.status;
        if (status && status !== 408 && status !== 429 && status < 500) throw error;
        await wait(350);
        return task();
    }
}

async function fetchMyRefundPage(page, token) {
    const response = await requestWithRetry(() => apiClient.get(
        "/api/payment-refunds/my-refunds",
        {
            params: { page, size: REFUND_PAGE_SIZE },
            headers: authHeaders(token),
            timeout: 12000,
        }
    ));
    const payload = unwrap(response.data);
    if (!payload || !Array.isArray(payload.content) ||
        !Number.isFinite(Number(payload.totalElements))) {
        throw new Error("Invalid paginated refund response");
    }
    return payload;
}

async function fetchBookingInfo(bookingId, token) {
    if (bookingId == null) return null;
    try {
        const response = await apiClient.get(
            `/api/bookings/${encodeURIComponent(bookingId)}`,
            { headers: authHeaders(token), timeout: 8000 }
        );
        return unwrap(response.data);
    } catch (error) {
        console.warn("Không tải được chi tiết booking", bookingId, error);
        return null;
    }
}

async function fetchBookingPayment(bookingId, token) {
    if (bookingId == null) return null;
    try {
        const response = await apiClient.get(
            `/api/bookings/${encodeURIComponent(bookingId)}/payment`,
            { headers: authHeaders(token), timeout: 8000 }
        );
        return unwrap(response.data);
    } catch (error) {
        console.warn("Không tải được thanh toán booking", bookingId, error);
        return null;
    }
}

function mergeUnique(previous, incoming) {
    const map = new Map();
    for (const record of [...previous, ...incoming]) {
        const id = record.refundId ?? record.id ?? record.bookingId;
        if (id != null) map.set(String(id), record);
    }
    return [...map.values()];
}

function normalizeSearch(value) {
    return String(value ?? "")
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .replace(/đ/g, "d")
        .replace(/Đ/g, "D")
        .toLowerCase()
        .trim()
        .replace(/\s+/g, " ");
}

export default function RefundComplaintSection({ customerId }) {
    const navigate = useNavigate();
    const [tab, setTab] = useState("refund");
    const [filter, setFilter] = useState("all");
    const [search, setSearch] = useState("");
    const [filterOpen, setFilterOpen] = useState(false);
    const filterRef = useRef(null);
    const token = getToken();
    // Token chỉ được giữ làm khóa cache trong bộ nhớ, không ghi ra storage.
    const cacheKey = customerId != null && token ? `${customerId}:${token}` : null;
    const cached = cacheKey ? REFUND_CACHE.get(cacheKey) : null;

    const [refunds, setRefunds] = useState(() => cached?.refunds ?? []);
    const [bookings, setBookings] = useState(() => cached?.bookings ?? []);
    const [complaints, setComplaints] = useState(() => cached?.complaints ?? []);
    const [totalRefundCount, setTotalRefundCount] = useState(() => cached?.total ?? null);
    const [nextPage, setNextPage] = useState(() => cached?.nextPage ?? 0);
    const [hasMoreRefunds, setHasMoreRefunds] = useState(() => cached?.hasMore ?? true);
    const [loadingRefund, setLoadingRefund] = useState(() => !cached?.refundLoaded);
    const [loadingComplaint, setLoadingComplaint] = useState(() => !cached?.complaintLoaded);
    const [loadingMore, setLoadingMore] = useState(false);
    const [errors, setErrors] = useState({ refund: "", complaint: "" });
    const [selectedRefund, setSelectedRefund] = useState(null);
    const [selectedComplaintId, setSelectedComplaintId] = useState(null);
    const listScrollRef = useRef(null);
    const inFlightRef = useRef(false);
    const generationRef = useRef(0);
    const dataRef = useRef(null);
    const cacheKeyRef = useRef(cacheKey);

    // Giữ snapshot đồng bộ để chuyển mục không mất các trang đã tải.
    dataRef.current = {
        refunds, bookings, complaints, total: totalRefundCount,
        nextPage, hasMore: hasMoreRefunds,
        refundLoaded: !loadingRefund, complaintLoaded: !loadingComplaint,
    };
    cacheKeyRef.current = cacheKey;

    const loadRefundPage = useCallback(async (page, generation, replace = false) => {
        if (inFlightRef.current || !cacheKey || !token) return;
        inFlightRef.current = true;
        if (page === 0 && replace) setLoadingRefund(true);
        else setLoadingMore(true);
        try {
            const payload = await fetchMyRefundPage(page, token);
            if (generationRef.current !== generation) return;
            const content = payload.content;
            setRefunds((old) => replace ? content : mergeUnique(old, content));
            setTotalRefundCount(Number(payload.totalElements));
            setNextPage(page + 1);
            setHasMoreRefunds(payload.last === true
                ? false
                : (page + 1) * REFUND_PAGE_SIZE < Number(payload.totalElements));
            setErrors((old) => ({ ...old, refund: "" }));
            setLoadingRefund(false);

            // Thông tin hiển thị phụ tải sau, không chặn việc hiện refund và tổng số.
            void Promise.all(content.map(async (refund) => {
                const bookingId = refund.bookingId;
                if (bookingId == null) return;
                const [booking, payment] = await Promise.all([
                    fetchBookingInfo(bookingId, token),
                    fetchBookingPayment(bookingId, token),
                ]);
                if (generationRef.current !== generation) return;
                if (booking) setBookings((old) => {
                    const map = new Map(old.map((item) => [String(item.bookingId), item]));
                    map.set(String(bookingId), booking);
                    return [...map.values()];
                });
                if (payment) setRefunds((old) => old.map((item) =>
                    String(item.refundId ?? item.id) === String(refund.refundId ?? refund.id)
                        ? { ...item, paymentDetail: payment }
                        : item
                ));
            }));
        } catch (error) {
            if (generationRef.current !== generation) return;
            console.error("LOAD REFUND PAGE ERROR", error);
            const status = error?.response?.status;
            setErrors((old) => ({
                ...old, refund:
                    status === 404
                        ? "API /my-refunds chưa khả dụng. Hãy kiểm tra Payment-Service và Gateway."
                        : "Không thể tải danh sách hoàn tiền. Nhấn Thử lại để tiếp tục."
            }));
            setLoadingRefund(false);
        } finally {
            if (generationRef.current === generation) {
                inFlightRef.current = false;
                setLoadingMore(false);
            }
        }
    }, [cacheKey, token]);

    useEffect(() => {
        const generation = ++generationRef.current;
        inFlightRef.current = false;
        const snapshot = cacheKey ? REFUND_CACHE.get(cacheKey) : null;
        setRefunds(snapshot?.refunds ?? []);
        setBookings(snapshot?.bookings ?? []);
        setComplaints(snapshot?.complaints ?? []);
        setTotalRefundCount(snapshot?.total ?? null);
        setNextPage(snapshot?.nextPage ?? 0);
        setHasMoreRefunds(snapshot?.hasMore ?? true);
        setLoadingRefund(!snapshot?.refundLoaded);
        setLoadingComplaint(!snapshot?.complaintLoaded);
        setErrors({ refund: "", complaint: "" });
        if (!token) {
            navigate("/login");
            return () => { generationRef.current += 1; };
        }
        if (!cacheKey) {
            setLoadingRefund(false);
            setLoadingComplaint(false);
            return () => { generationRef.current += 1; };
        }
        if (!snapshot?.refundLoaded) void loadRefundPage(0, generation, true);
        if (!snapshot?.complaintLoaded) {
            void (async () => {
                try {
                    const response = await getMyComplaints(token);
                    const list = extractList(response);
                    if (!list) throw new Error("Invalid complaint response");
                    if (generationRef.current === generation) setComplaints(list);
                } catch (error) {
                    if (generationRef.current === generation) {
                        console.error("LOAD COMPLAINT ERROR", error);
                        setErrors((old) => ({ ...old, complaint: "Không thể tải danh sách khiếu nại." }));
                    }
                } finally {
                    if (generationRef.current === generation) setLoadingComplaint(false);
                }
            })();
        }
        return () => {
            if (cacheKeyRef.current === cacheKey && dataRef.current) {
                REFUND_CACHE.set(cacheKey, dataRef.current);
            }
            generationRef.current += 1;
        };
    }, [cacheKey, token, navigate, loadRefundPage]);

    useEffect(() => {
        if (cacheKey && dataRef.current && !loadingRefund && !loadingMore) {
            REFUND_CACHE.set(cacheKey, dataRef.current);
        }
    }, [cacheKey, refunds, bookings, complaints, totalRefundCount,
        nextPage, hasMoreRefunds, loadingRefund, loadingComplaint, loadingMore]);

    const loadMore = useCallback(() => {
        if (tab !== "refund" || loadingRefund || loadingMore || !hasMoreRefunds ||
            inFlightRef.current || errors.refund) return;
        void loadRefundPage(nextPage, generationRef.current);
    }, [tab, loadingRefund, loadingMore, hasMoreRefunds, errors.refund, nextPage, loadRefundPage]);


    const handleListScroll = useCallback((event) => {
        if (
            tab !== "refund" ||
            search.trim() !== "" ||
            filter !== "all" ||
            loadingRefund ||
            loadingMore ||
            !hasMoreRefunds ||
            errors.refund
        ) {
            return;
        }

        const element = event.currentTarget;

        const distanceToBottom =
            element.scrollHeight -
            element.scrollTop -
            element.clientHeight;

        if (distanceToBottom <= 120) {
            loadMore();
        }
    }, [
        tab,
        search,
        filter,
        loadingRefund,
        loadingMore,
        hasMoreRefunds,
        errors.refund,
        loadMore,
    ]);
    const bookingMap = useMemo(() => new Map(
        bookings.filter((booking) => booking?.bookingId != null)
            .map((booking) => [String(booking.bookingId), booking])
    ), [bookings]);

    const records = tab === "refund" ? refunds : complaints;
    const activeLoading = tab === "refund" ? loadingRefund : loadingComplaint;
    const activeError = errors[tab];

    const visibleRecords = useMemo(() => {
        const keyword = normalizeSearch(search);

        return records
            .filter((record) => {
                // Lọc theo trạng thái
                if (
                    filter !== "all" &&
                    statusGroup(record.status) !== filter
                ) {
                    return false;
                }

                if (!keyword) return true;

                const booking = bookingMap.get(
                    String(record.bookingId)
                );

                // Các thông tin được phép tìm kiếm

                const bookingId = String(
                    booking?.bookingId ?? record.bookingId ?? ""
                ).trim();

                const serviceName = normalizeSearch(
                    booking?.serviceName || record.serviceName
                );

                const providerName = normalizeSearch(
                    booking?.providerName ||
                    booking?.shopName ||
                    record.providerName
                );

                // Nếu nhập toàn số: ưu tiên tìm chính xác mã đơn
                if (/^\d+$/.test(keyword)) {
                    return bookingId === keyword;
                }

                // Nếu nhập chữ: tìm theo tên dịch vụ hoặc nhà cung cấp
                return (
                    serviceName.includes(keyword) ||
                    providerName.includes(keyword)
                );


                return searchableFields.some((value) =>
                    normalizeSearch(value).includes(keyword)
                );
            })
            .sort((a, b) => {
                const getTime = (item) =>
                    (tab === "refund" ? parsePaymentTimestamp : parseApiTimestamp)(
                        item.requestedAt || item.createdAt || item.submittedAt
                    ) || 0;

                return getTime(b) - getTime(a);
            });
    }, [records, filter, search, bookingMap, tab]);


    const changeTab = (nextTab) => {
        setTab(nextTab);
        setFilter("all");
        setSearch("");
    };

    const retry = () => {
        if (tab === "refund") {
            setErrors((old) => ({ ...old, refund: "" }));
            void loadRefundPage(nextPage === 0 ? 0 : nextPage, generationRef.current, nextPage === 0);
        } else {
            if (!token) return;
            setLoadingComplaint(true);
            setErrors((old) => ({ ...old, complaint: "" }));
            const generation = generationRef.current;
            void getMyComplaints(token).then((response) => {
                const list = extractList(response);
                if (!list) throw new Error("Invalid complaint response");
                if (generationRef.current === generation) setComplaints(list);
            }).catch((error) => {
                console.error("RETRY COMPLAINT ERROR", error);
                if (generationRef.current === generation) setErrors((old) => ({
                    ...old, complaint: "Không thể tải danh sách khiếu nại."
                }));
            }).finally(() => {
                if (generationRef.current === generation) setLoadingComplaint(false);
            });
        }
    };

    useEffect(() => {
        if (!filterOpen) return;

        const handleOutsideClick = (event) => {
            if (
                filterRef.current &&
                !filterRef.current.contains(event.target)
            ) {
                setFilterOpen(false);
            }
        };

        const handleEscape = (event) => {
            if (event.key === "Escape") {
                setFilterOpen(false);
            }
        };

        document.addEventListener("mousedown", handleOutsideClick);
        document.addEventListener("keydown", handleEscape);

        return () => {
            document.removeEventListener("mousedown", handleOutsideClick);
            document.removeEventListener("keydown", handleEscape);
        };
    }, [filterOpen]);


    return (
        <div className="space-y-2.5">
            <div className="grid grid-cols-2 gap-1 rounded-lg bg-[#F5EFEB] p-0.5">
                {[["refund", "Hoàn tiền", Wallet], ["complaint", "Khiếu nại", ClipboardList]].map(([key, label, Icon]) => (
                    <button key={key} type="button" onClick={() => changeTab(key)}
                        className={`flex items-center justify-center gap-2 rounded-md px-3 py-1.5 text-[12px] font-semibold transition-all ${tab === key ? "bg-[#587C8D] text-white shadow-sm" : "text-[#2F416D] hover:bg-[#CBD9E6]/50"
                            }`}>
                        <Icon size={16} />{label}
                        {(key === "refund" ? totalRefundCount !== null : !loadingComplaint) && (
                            <span className={`rounded-full px-1.5 py-0.5 text-[10px] ${tab === key ? "bg-white/20" : "bg-[#CBD9E6]/60"
                                }`}>{key === "refund" ? totalRefundCount : complaints.length}</span>
                        )}
                    </button>
                ))}
            </div>


            {/* THANH TÌM KIẾM VÀ BỘ LỌC */}
            <div className="relative z-20 flex flex-col gap-2.5 sm:flex-row sm:items-center">

                {/* TÌM KIẾM */}
                <div className="group relative min-w-0 flex-1">
                    <Search
                        size={16}
                        strokeWidth={1.8}
                        className="
        pointer-events-none absolute left-3.5 top-1/2
        -translate-y-1/2 text-[#587C8D]
        transition-colors
        group-focus-within:text-[#2F416D]
      "
                    />

                    <input
                        type="search"
                        value={search}
                        onChange={(event) => setSearch(event.target.value)}
                        placeholder={
                            tab === "refund"
                                ? "Tìm mã hoàn tiền, mã đơn, dịch vụ, nhà cung cấp..."
                                : "Tìm mã khiếu nại, mã đơn, dịch vụ, nhà cung cấp..."
                        }
                        aria-label="Tìm kiếm"
                        className="
        h-[38px] w-full rounded-xl
        border border-[#CBD9E6]
        bg-white pl-10 pr-10
        text-[12px] font-medium text-[#2F416D]
        outline-none transition-all duration-200
        placeholder:font-normal
        placeholder:text-[#587C8D]/70
        hover:border-[#587C8D]/60
        focus:border-[#587C8D]
        focus:ring-[3px] focus:ring-[#CBD9E6]/45
        [&::-webkit-search-cancel-button]:hidden
      "
                    />

                    {search && (
                        <button
                            type="button"
                            onClick={() => setSearch("")}
                            aria-label="Xóa từ khóa tìm kiếm"
                            title="Xóa tìm kiếm"
                            className="
          absolute right-2.5 top-1/2
          flex h-7 w-7 -translate-y-1/2
          items-center justify-center rounded-lg
          text-[#587C8D]
          transition-colors
          hover:bg-[#F5EFEB]
          hover:text-[#2F416D]
        "
                        >
                            <X size={16} />
                        </button>
                    )}
                </div>

                {/* BỘ LỌC TRẠNG THÁI */}
                <div
                    ref={filterRef}
                    className="relative w-full shrink-0 sm:w-[210px]"
                >
                    <button
                        type="button"
                        onClick={() => setFilterOpen((prev) => !prev)}
                        aria-haspopup="listbox"
                        aria-expanded={filterOpen}
                        className={`
        flex h-[38px] w-full items-center gap-2
        rounded-xl border bg-white px-3
        text-left text-[12px] font-medium
        text-[#2F416D]
        outline-none transition-all duration-200
        ${filterOpen
                                ? "border-[#587C8D] ring-[3px] ring-[#CBD9E6]/45"
                                : "border-[#CBD9E6] hover:border-[#587C8D]/60"
                            }
      `}
                    >
                        <SlidersHorizontal
                            size={16}
                            strokeWidth={1.8}
                            className="shrink-0 text-[#587C8D]"
                        />

                        <span className="min-w-0 flex-1 truncate">
                            {({
                                all: "Tất cả trạng thái",
                                pending: "Chờ xử lý",
                                processing: "Đang xử lý",
                                completed: "Hoàn tất",
                                rejected: "Không thành công",
                                other: "Trạng thái khác",
                            })[filter]}
                        </span>

                        <ChevronDown
                            size={16}
                            className={`
          shrink-0 text-[#587C8D]
          transition-transform duration-200
          ${filterOpen ? "rotate-180" : ""}
        `}
                        />
                    </button>

                    {filterOpen && (
                        <div
                            role="listbox"
                            aria-label="Lọc theo trạng thái"
                            className="
          absolute right-0 top-[calc(100%+6px)]
          z-50 w-full min-w-[210px]
          overflow-hidden rounded-xl
          border border-[#CBD9E6]
          bg-white p-1.5
          shadow-[0_10px_30px_rgba(47,65,109,0.13)]
        "
                        >
                            {[
                                { value: "all", label: "Tất cả trạng thái" },
                                { value: "pending", label: "Chờ xử lý" },
                                { value: "processing", label: "Đang xử lý" },
                                { value: "completed", label: "Hoàn tất" },
                                { value: "rejected", label: "Không thành công" },
                                { value: "other", label: "Trạng thái khác" },
                            ].map((option) => {
                                const selected = filter === option.value;

                                return (
                                    <button
                                        key={option.value}
                                        type="button"
                                        role="option"
                                        aria-selected={selected}
                                        onClick={() => {
                                            setFilter(option.value);
                                            setFilterOpen(false);
                                        }}
                                        className={`
                flex w-full items-center justify-between
                gap-2 rounded-lg px-3 py-2.5
                text-left text-[12px]
                transition-colors duration-150
                ${selected
                                                ? "bg-[#CBD9E6]/45 font-semibold text-[#2F416D]"
                                                : "font-medium text-[#587C8D] hover:bg-[#F5EFEB] hover:text-[#2F416D]"
                                            }
              `}
                                    >
                                        <span>{option.label}</span>

                                        {selected && (
                                            <Check
                                                size={15}
                                                strokeWidth={2.2}
                                                className="shrink-0 text-[#587C8D]"
                                            />
                                        )}
                                    </button>
                                );
                            })}
                        </div>
                    )}
                </div>
            </div>


            {activeError && (
                <div className="flex items-center justify-between gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-[12px] text-amber-800">
                    <span className="flex items-center gap-2"><AlertCircle size={16} />{activeError}</span>
                    <button type="button" onClick={retry} className="shrink-0 font-semibold underline">Thử lại</button>
                </div>
            )}

            {tab === "refund" && hasMoreRefunds && (filter !== "all" || search.trim()) && (
                <p className="text-[11px] text-[#587C8D]">
                    Bộ lọc hiện áp dụng trên các yêu cầu đã tải; cuộn tiếp để xem thêm kết quả.
                </p>
            )}

            {activeLoading && visibleRecords.length === 0 ? (
                <RecordListSkeleton />
            ) : visibleRecords.length === 0 && !(tab === "refund" && hasMoreRefunds && !activeError) ? (
                activeError ? null : <EmptyState type={tab} filtered={Boolean(search.trim()) || filter !== "all"} />
            ) : (

                <div
                    ref={listScrollRef}
                    onScroll={handleListScroll}
                    className={`
                space-y-3
                overscroll-contain
                ${visibleRecords.length >= 3
                            ? "max-h-[600px] overflow-y-auto pr-2"
                            : "h-auto overflow-visible"
                        }
            `}
                    style={{
                        scrollbarWidth: "thin",
                        scrollbarColor: "#CBD9E6 transparent",
                    }}
                >

                    {visibleRecords.map((record, index) => {
                        const id = record.refundId ?? record.complaintId ?? record.id ?? index;
                        return (
                            <RecordCard key={`${tab}-${id}`} type={tab} record={record}
                                booking={bookingMap.get(String(record.bookingId))}
                                onDetail={(item) => {
                                    if (tab === "refund") setSelectedRefund(item);
                                    else setSelectedComplaintId(item.complaintId ?? item.id);
                                }}
                                onProvider={(providerId) => {
                                    if (providerId == null) return;

                                    navigate(`/user/provider-store/${providerId}`);
                                }}
                            />
                        );
                    })}
                    {tab === "refund" && loadingMore && <RecordCardSkeleton />}
                </div>
            )}

            {selectedRefund && (
                <RefundDetailModal
                    record={selectedRefund}
                    booking={bookingMap.get(String(selectedRefund.bookingId))}
                    onClose={() => setSelectedRefund(null)}

                    onProvider={(providerId) => {
                        if (providerId == null) return;

                        setSelectedRefund(null);
                        navigate(`/user/provider-store/${providerId}`);
                    }}

                    onService={(serviceId) => {
                        if (serviceId == null) return;

                        setSelectedRefund(null);
                        navigate(`/user/service/${serviceId}`);
                    }}

                />
            )}

            {selectedComplaintId != null && (
                <ComplaintDetailModal complaintId={selectedComplaintId}
                    onClose={() => setSelectedComplaintId(null)} />
            )}
        </div>
    );
}
