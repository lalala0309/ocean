import {
    getBusinessToday,
} from "../../utils/dateTime";
import { formatPaymentDateTime } from "../../utils/paymentTime";

import {
    AlertCircle,
    Banknote,
    CalendarDays,
    ChevronLeft,
    ChevronRight,
    Loader2,
    Percent,
    ReceiptText,
    RefreshCw,
    Wallet,
} from "lucide-react";

import { useCallback, useEffect, useMemo, useState } from "react";

import { getMyOceanWallet } from "../../api/OceanPayApi";
import {
    getMyProviderPayoutSummary,
    getMyProviderPayouts,
} from "../../api/ProviderPayoutApi";
import { useAuth } from "../../context/AuthContext";

// =====================================================
// FORMAT
// =====================================================

const currencyFormatter = new Intl.NumberFormat("vi-VN", {
    style: "currency",
    currency: "VND",
    maximumFractionDigits: 0,
});

function formatMoney(value) {
    return currencyFormatter.format(Number(value || 0));
}

// Hiển thị timestamp hệ thống theo giờ Việt Nam.
function formatDateTime(value) {
    return formatPaymentDateTime(value);
}

function formatDay(value) {
    const [year, month, day] = value.split("-");

    return `${day}/${month}/${year}`;
}

const STATUS_LABELS = {
    COMPLETED: {
        text: "Đã nhận",
        className: "bg-emerald-50 text-emerald-700",
    },
    PENDING: {
        text: "Đang xử lý",
        className: "bg-amber-50 text-amber-700",
    },
    WAITING_BANK_INFO: {
        text: "Chờ thông tin nhận tiền",
        className: "bg-amber-50 text-amber-700",
    },
    FAILED: {
        text: "Thất bại",
        className: "bg-rose-50 text-rose-700",
    },
    REVIEW_REQUIRED: {
        text: "Cần kiểm tra",
        className: "bg-rose-50 text-rose-700",
    },
    CANCELLED: {
        text: "Đã hủy",
        className: "bg-slate-100 text-slate-600",
    },
};

const PAGE_SIZE = 10;

const FILTERS = [
    ["ALL", "Tất cả"],
    ["WEEK", "Tuần"],
    ["MONTH", "Tháng"],
    ["YEAR", "Năm"],
    ["CUSTOM", "Tùy chỉnh"],
];

// Các kiểu lọc có thể lùi/tiến theo kỳ.
const NAVIGABLE_FILTERS = ["WEEK", "MONTH", "YEAR"];

// =====================================================
// DATE RANGE
// =====================================================

// Date dùng để tính lịch nghiệp vụ bằng các hàm UTC, không phải timestamp lưu trữ.
function pad(value) {
    return String(value).padStart(2, "0");
}

// Ngày lịch nghiệp vụ, dùng UTC làm hệ tọa độ tính lịch.
function dateInputValue(date) {
    return `${date.getUTCFullYear()}-${pad(date.getUTCMonth() + 1)}-${pad(
        date.getUTCDate()
    )}`;
}

// Gửi mốc đầu ngày nghiệp vụ, không đính kèm offset UTC.
function toApiDateTime(date) {
    return `${dateInputValue(date)}T00:00:00`;
}

function parseDateInput(value) {
    const [year, month, day] = value.split("-").map(Number);

    return new Date(Date.UTC(year, month - 1, day));
}

function addDays(date, days) {
    const result = new Date(date);

    result.setUTCDate(result.getUTCDate() + days);

    return result;
}

// Tuần bắt đầu từ thứ Hai.
function startOfWeek(date) {
    const result = new Date(Date.UTC(
        date.getUTCFullYear(),
        date.getUTCMonth(),
        date.getUTCDate()
    ));

    const day = result.getUTCDay(); // 0 = Chủ nhật

    result.setUTCDate(result.getUTCDate() + (day === 0 ? -6 : 1 - day));

    return result;
}

// Trả về khoảng [from, to) để gọi API.
// offset: 0 = kỳ hiện tại, -1 = kỳ trước, -2 = hai kỳ trước...
function resolveRange(filter, customFrom, customTo, offset) {
    const now = new Date(`${getBusinessToday()}T00:00:00Z`);

    if (filter === "WEEK") {
        const start = addDays(startOfWeek(now), offset * 7);

        return {
            from: toApiDateTime(start),
            to: toApiDateTime(addDays(start, 7)),
            error: "",
        };
    }

    if (filter === "MONTH") {
        const start = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + offset, 1));
        const end = new Date(Date.UTC(
            now.getUTCFullYear(),
            now.getUTCMonth() + offset + 1,
            1
        ));

        return {
            from: toApiDateTime(start),
            to: toApiDateTime(end),
            error: "",
        };
    }

    if (filter === "YEAR") {
        const start = new Date(Date.UTC(now.getUTCFullYear() + offset, 0, 1));
        const end = new Date(Date.UTC(now.getUTCFullYear() + offset + 1, 0, 1));

        return {
            from: toApiDateTime(start),
            to: toApiDateTime(end),
            error: "",
        };
    }

    if (filter === "CUSTOM") {
        const start = customFrom ? parseDateInput(customFrom) : null;

        // Ngày kết thúc được tính trọn ngày nên cộng thêm 1 ngày.
        const end = customTo ? addDays(parseDateInput(customTo), 1) : null;

        if (start && end && start >= end) {
            return {
                from: null,
                to: null,
                error: "Ngày bắt đầu phải trước hoặc bằng ngày kết thúc.",
            };
        }

        return {
            from: start ? toApiDateTime(start) : null,
            to: end ? toApiDateTime(end) : null,
            error: "",
        };
    }

    return { from: null, to: null, error: "" };
}

// Nhãn mô tả kỳ đang xem.
function describeRange(filter, customFrom, customTo, offset) {
    const now = new Date(`${getBusinessToday()}T00:00:00Z`);

    if (filter === "WEEK") {
        const start = addDays(startOfWeek(now), offset * 7);
        const end = addDays(start, 6);

        return `${start.toLocaleDateString("vi-VN", { timeZone: "UTC" })} - ${end.toLocaleDateString("vi-VN", { timeZone: "UTC" })}`;
    }

    if (filter === "MONTH") {
        const date = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + offset, 1));

        return `Tháng ${date.getUTCMonth() + 1} năm ${date.getUTCFullYear()}`;
    }

    if (filter === "YEAR") {
        return `Năm ${now.getUTCFullYear() + offset}`;
    }

    if (filter === "CUSTOM") {
        if (customFrom && customTo) {
            return `${formatDay(customFrom)} - ${formatDay(customTo)}`;
        }

        if (customFrom) return `Từ ${formatDay(customFrom)}`;
        if (customTo) return `Đến ${formatDay(customTo)}`;

        return "Tùy chỉnh";
    }

    return "Tất cả thời gian";
}

// =====================================================
// PAGE
// =====================================================

export default function ProviderEarnings() {
    const { token: contextToken } = useAuth();

    const token =
        contextToken || localStorage.getItem("token");

    const [summary, setSummary] = useState(null);
    const [payouts, setPayouts] = useState([]);
    const [wallet, setWallet] = useState(null);

    const [filter, setFilter] = useState("ALL");
    const [offset, setOffset] = useState(0);
    const [customFrom, setCustomFrom] = useState("");
    const [customTo, setCustomTo] = useState("");

    const [page, setPage] = useState(0);
    const [totalPages, setTotalPages] = useState(0);
    const [totalElements, setTotalElements] = useState(0);

    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    const range = useMemo(
        () => resolveRange(filter, customFrom, customTo, offset),
        [filter, customFrom, customTo, offset]
    );

    const rangeLabel = describeRange(
        filter,
        customFrom,
        customTo,
        offset
    );

    const canNavigate = NAVIGABLE_FILTERS.includes(filter);

    const loadData = useCallback(async () => {
        if (!token) {
            setError("Không tìm thấy phiên đăng nhập.");
            setLoading(false);
            return;
        }

        if (range.error) {
            setError(range.error);
            setLoading(false);
            return;
        }

        try {
            setLoading(true);
            setError("");

            const [summaryData, pageData] = await Promise.all([
                getMyProviderPayoutSummary(token, {
                    from: range.from,
                    to: range.to,
                }),
                getMyProviderPayouts(token, {
                    page,
                    size: PAGE_SIZE,
                    from: range.from,
                    to: range.to,
                }),
            ]);

            setSummary(summaryData);
            setPayouts(pageData.content || []);
            setTotalPages(pageData.totalPages || 0);
            setTotalElements(pageData.totalElements || 0);

            // Số dư ví OceanPay (lỗi ví không làm hỏng cả trang).
            try {
                setWallet(await getMyOceanWallet(token));
            } catch {
                setWallet(null);
            }
        } catch (err) {
            setError(
                err?.response?.data?.message ||
                err?.response?.data?.error ||
                "Không tải được dữ liệu thu nhập."
            );
        } finally {
            setLoading(false);
        }
    }, [token, page, range]);

    useEffect(() => {
        loadData();
    }, [loadData]);

    const changeFilter = (key) => {
        setFilter(key);
        setOffset(0);
        setPage(0);
    };

    // delta = -1: kỳ trước, +1: kỳ tiếp theo.
    const shiftPeriod = (delta) => {
        setOffset((current) => Math.min(0, current + delta));
        setPage(0);
    };

    return (
        <div className="mx-auto w-full max-w-[1440px] space-y-3.5 px-4 pb-5 pt-3 xl:px-5">
            {/* HEADER */}
            <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                    <h1 className="text-[18px] font-bold text-[#2F416D]">
                        Thu nhập
                    </h1>

                    <p className="mt-0.5 text-[10px] text-[#6A8492]">
                        Tiền từ các đơn đã hoàn thành. Đơn thanh toán online được cộng vào ví OceanPay sau khi trừ phí sàn.
                        Đơn tiền mặt bạn tự thu của khách, phí sàn được trừ vào ví.
                    </p>
                </div>

                <button
                    type="button"
                    onClick={loadData}
                    disabled={loading}
                    className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[#D9E6F2] bg-white px-3 text-[10px] font-semibold text-[#587C8D] transition hover:bg-[#F5F9FC] disabled:opacity-60"
                >
                    <RefreshCw
                        size={13}
                        className={loading ? "animate-spin" : ""}
                    />
                    Làm mới
                </button>
            </div>

            {/* BỘ LỌC THỜI GIAN */}
            <section className="rounded-[14px] border border-[#D9E6F2] bg-white px-3.5 py-3 shadow-sm">
                <div className="flex flex-wrap items-center gap-2">
                    <CalendarDays size={15} className="text-[#587C8D]" />

                    <span className="mr-1 text-[11px] font-semibold text-[#2F416D]">
                        Khoảng thời gian
                    </span>

                    {FILTERS.map(([key, label]) => (
                        <button
                            key={key}
                            type="button"
                            onClick={() => changeFilter(key)}
                            className={`rounded-lg px-3 py-1.5 text-[10px] font-semibold transition ${filter === key
                                ? "bg-[#2F416D] text-white"
                                : "bg-[#F2F6F8] text-[#587C8D] hover:bg-[#E6EEF4]"
                                }`}
                        >
                            {label}
                        </button>
                    ))}

                    {/* NHÃN KỲ + LÙI / TIẾN */}
                    {filter !== "ALL" && (
                        <div className="flex items-center gap-1.5 rounded-lg bg-[#F7FAFC] px-1.5 py-1 text-[10px] text-[#2F416D] sm:ml-auto">
                            {canNavigate && (
                                <button
                                    type="button"
                                    onClick={() => shiftPeriod(-1)}
                                    aria-label="Kỳ trước"
                                    className="rounded p-1 hover:bg-white"
                                >
                                    <ChevronLeft size={13} />
                                </button>
                            )}

                            <span className="whitespace-nowrap px-1 font-semibold">
                                {rangeLabel}
                            </span>

                            {canNavigate && (
                                <button
                                    type="button"
                                    disabled={offset === 0}
                                    onClick={() => shiftPeriod(1)}
                                    aria-label="Kỳ tiếp theo"
                                    className="rounded p-1 hover:bg-white disabled:opacity-30"
                                >
                                    <ChevronRight size={13} />
                                </button>
                            )}
                        </div>
                    )}
                </div>

                {filter === "CUSTOM" && (
                    <div className="mt-3 flex flex-wrap items-center gap-2 text-[10px] text-[#587C8D]">
                        <label htmlFor="earnings-date-from">Từ ngày</label>

                        <input
                            id="earnings-date-from"
                            type="date"
                            value={customFrom}
                            onChange={(event) => {
                                setCustomFrom(event.target.value);
                                setPage(0);
                            }}
                            className="rounded-lg border border-[#D9E6F2] bg-white px-2 py-1.5 text-[#2F416D]"
                        />

                        <label htmlFor="earnings-date-to">Đến ngày</label>

                        <input
                            id="earnings-date-to"
                            type="date"
                            value={customTo}
                            onChange={(event) => {
                                setCustomTo(event.target.value);
                                setPage(0);
                            }}
                            className="rounded-lg border border-[#D9E6F2] bg-white px-2 py-1.5 text-[#2F416D]"
                        />
                    </div>
                )}
            </section>

            {/* LỖI */}
            {error && (
                <div
                    role="alert"
                    className="flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-[11px] text-rose-700"
                >
                    <AlertCircle size={14} />
                    {error}
                </div>
            )}

            {/* TỔNG QUAN */}
            <section className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
                <div className="rounded-[14px] border border-[#D9E6F2] bg-white p-4 shadow-sm">
                    <div className="flex items-center gap-2 text-[11px] font-semibold text-[#587C8D]">
                        <Wallet size={14} />
                        Số dư ví OceanPay
                    </div>

                    <p
                        className={`mt-2 text-[22px] font-bold ${wallet && Number(wallet.balance) < 0
                            ? "text-rose-600"
                            : "text-[#2F416D]"
                            }`}
                    >
                        {wallet ? formatMoney(wallet.balance) : "—"}
                    </p>

                    <p className="mt-0.5 text-[10px] text-[#6A8492]">
                        {wallet && Number(wallet.balance) < 0
                            ? "Bạn đang nợ phí sàn, sẽ được bù từ các đơn online tiếp theo."
                            : wallet && !wallet.activated
                                ? "Ví chưa kích hoạt, cần kích hoạt để rút tiền."
                                : "Số dư hiện tại, không phụ thuộc bộ lọc."}
                    </p>
                </div>

                <div className="rounded-[14px] border border-[#D9E6F2] bg-white p-4 shadow-sm">
                    <div className="flex items-center gap-2 text-[11px] font-semibold text-[#587C8D]">
                        <ReceiptText size={14} />
                        Đơn online đã vào ví
                    </div>

                    <p className="mt-2 text-[22px] font-bold text-[#2F416D]">
                        {summary ? formatMoney(summary.totalReceived) : "—"}
                    </p>

                    <p className="mt-0.5 text-[10px] text-[#6A8492]">
                        Đã trừ phí sàn · {rangeLabel}
                    </p>
                </div>

                <div className="rounded-[14px] border border-[#D9E6F2] bg-white p-4 shadow-sm">
                    <div className="flex items-center gap-2 text-[11px] font-semibold text-[#587C8D]">
                        <Banknote size={14} />
                        Tiền mặt đã thu
                    </div>

                    <p className="mt-2 text-[22px] font-bold text-[#2F416D]">
                        {summary ? formatMoney(summary.cashCollected) : "—"}
                    </p>

                    <p className="mt-0.5 text-[10px] text-[#6A8492]">
                        Bạn tự giữ · {rangeLabel}
                    </p>
                </div>

                <div className="rounded-[14px] border border-[#D9E6F2] bg-white p-4 shadow-sm">
                    <div className="flex items-center gap-2 text-[11px] font-semibold text-[#587C8D]">
                        <Percent size={14} />
                        Tổng phí sàn
                    </div>

                    <p className="mt-2 text-[22px] font-bold text-[#2F416D]">
                        {summary ? formatMoney(summary.totalFee) : "—"}
                    </p>

                    <p className="mt-0.5 text-[10px] text-[#6A8492]">
                        {summary
                            ? `Trong đó ${formatMoney(summary.cashFee)} từ đơn tiền mặt (trừ vào ví)`
                            : rangeLabel}
                    </p>
                </div>
            </section>

            {/* BẢNG DANH SÁCH */}
            <section className="overflow-hidden rounded-[14px] border border-[#D9E6F2] bg-white shadow-sm">
                <div className="border-b border-[#E7EEF3] bg-[#FAFCFD] px-4 py-3">
                    <h2 className="text-[13px] font-bold text-[#2F416D]">
                        Lịch sử thu nhập ({totalElements} khoản)
                    </h2>
                </div>

                {loading && payouts.length === 0 ? (
                    <div className="flex items-center justify-center gap-2 p-8 text-[11px] text-[#587C8D]">
                        <Loader2 size={14} className="animate-spin" />
                        Đang tải...
                    </div>
                ) : payouts.length === 0 ? (
                    <div className="p-8 text-center text-[11px] text-[#587C8D]">
                        {filter === "ALL"
                            ? "Chưa có khoản thu nhập nào."
                            : "Không có khoản thu nhập nào trong khoảng thời gian này."}
                    </div>
                ) : (
                    <div className="overflow-x-auto">
                        <table className="w-full min-w-[880px] text-left text-[11px]">                            <thead className="bg-[#F5F9FC] text-[10px] uppercase text-[#6A8492]">
                            <tr>
                                <th className="px-4 py-2.5 font-semibold">Mã khoản</th>
                                <th className="px-4 py-2.5 font-semibold">Mã đơn</th>
                                <th className="px-4 py-2.5 font-semibold">Hình thức</th>
                                <th className="px-4 py-2.5 text-right font-semibold">Tiền đơn</th>
                                <th className="px-4 py-2.5 text-right font-semibold">Phí</th>
                                <th className="px-4 py-2.5 text-right font-semibold">Thực nhận</th>
                                <th className="px-4 py-2.5 font-semibold">Trạng thái</th>
                                <th className="px-4 py-2.5 font-semibold">Thời gian</th>
                            </tr>
                        </thead>

                            <tbody className="divide-y divide-[#EEF3F7]">
                                {payouts.map((item) => {
                                    const status =
                                        STATUS_LABELS[item.status] || {
                                            text: item.status,
                                            className: "bg-slate-100 text-slate-600",
                                        };

                                    return (
                                        <tr
                                            key={item.payoutId}
                                            className="text-[#2F416D] hover:bg-[#FAFCFD]"
                                        >
                                            <td className="px-4 py-2.5 font-mono text-[10px]">
                                                {item.payoutCode}
                                            </td>

                                            <td className="px-4 py-2.5">
                                                #{item.bookingId}
                                            </td>

                                            <td className="px-4 py-2.5">
                                                <span
                                                    className={`inline-block rounded-full px-2 py-0.5 text-[10px] font-semibold ${item.paymentMethod === "CASH"
                                                        ? "bg-amber-50 text-amber-700"
                                                        : "bg-sky-50 text-sky-700"
                                                        }`}
                                                >
                                                    {item.paymentMethod === "CASH"
                                                        ? "Tiền mặt"
                                                        : "Online"}
                                                </span>
                                            </td>

                                            <td className="px-4 py-2.5 text-right">
                                                {formatMoney(item.grossAmount)}
                                            </td>

                                            <td className="px-4 py-2.5 text-right">
                                                {formatMoney(item.platformFee)}
                                                {item.feeRate != null && (
                                                    <span className="block text-[9px] text-[#6A8492]">
                                                        {Number(
                                                            (Number(item.feeRate) * 100).toFixed(2)
                                                        )}
                                                        %
                                                        {item.paymentMethod === "CASH"
                                                            ? " · trừ vào ví"
                                                            : ""}
                                                    </span>
                                                )}
                                            </td>

                                            <td className="px-4 py-2.5 text-right font-bold">
                                                {formatMoney(item.netAmount)}
                                                <span className="block text-[9px] font-normal text-[#6A8492]">
                                                    {item.paymentMethod === "CASH"
                                                        ? "thu tiền mặt"
                                                        : "đã vào ví"}
                                                </span>
                                            </td>

                                            <td className="px-4 py-2.5">
                                                <span
                                                    className={`inline-block rounded-full px-2 py-0.5 text-[10px] font-semibold ${status.className}`}
                                                >
                                                    {status.text}
                                                </span>
                                            </td>

                                            <td className="px-4 py-2.5 text-[#587C8D]">
                                                {formatDateTime(
                                                    item.completedAt || item.createdAt
                                                )}
                                            </td>
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    </div>
                )}

                {/* PHÂN TRANG */}
                {totalPages > 1 && (
                    <div className="flex items-center justify-between border-t border-[#E7EEF3] px-4 py-2.5 text-[10px] text-[#587C8D]">
                        <span>
                            Trang {page + 1} / {totalPages}
                        </span>

                        <div className="flex items-center gap-1.5">
                            <button
                                type="button"
                                onClick={() =>
                                    setPage((p) => Math.max(0, p - 1))
                                }
                                disabled={page === 0 || loading}
                                className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-[#D9E6F2] bg-white transition hover:bg-[#F5F9FC] disabled:opacity-50"
                            >
                                <ChevronLeft size={14} />
                            </button>

                            <button
                                type="button"
                                onClick={() =>
                                    setPage((p) =>
                                        Math.min(totalPages - 1, p + 1)
                                    )
                                }
                                disabled={
                                    page >= totalPages - 1 || loading
                                }
                                className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-[#D9E6F2] bg-white transition hover:bg-[#F5F9FC] disabled:opacity-50"
                            >
                                <ChevronRight size={14} />
                            </button>
                        </div>
                    </div>
                )}
            </section>
        </div>
    );
}
