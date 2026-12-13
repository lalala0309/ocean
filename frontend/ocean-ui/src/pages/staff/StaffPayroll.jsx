import {
    DISPLAY_TIME_ZONE,
    getBusinessToday,
    parseApiDateTime,
} from "../../utils/dateTime";

import {
    AlertCircle,
    Banknote,
    CheckCircle2,
    ChevronLeft,
    ChevronRight,
    Clock3,
    Loader2,
    ReceiptText,
    RefreshCw,
} from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";

import { getMyPayroll } from "../../api/ProviderApi";

// =====================================================
// HELPERS
// =====================================================

const formatMoney = (value) =>
    `${Number(value || 0).toLocaleString("vi-VN")}đ`;

// Hiển thị timestamp hệ thống theo giờ Việt Nam, giữ cả giây.
const formatDateTime = (value) => {
    const date = parseApiDateTime(value);
    return date
        ? date.toLocaleString("vi-VN", { timeZone: DISPLAY_TIME_ZONE })
        : "—";
};

const pad = (n) => String(n).padStart(2, "0");

// Xác định tháng hiện tại theo lịch nghiệp vụ.
const currentMonth = () => getBusinessToday().slice(0, 7);

const shiftMonth = (month, delta) => {
    const [year, mon] = month.split("-").map(Number);
    const date = new Date(Date.UTC(year, mon - 1 + delta, 1));
    return `${date.getUTCFullYear()}-${pad(date.getUTCMonth() + 1)}`;
};

const monthLabel = (month) => {
    const [year, mon] = month.split("-");
    return `Tháng ${Number(mon)}/${year}`;
};

// "2026-11" -> { from: "2026-11-01T00:00:00", to: "2026-12-01T00:00:00" }
const monthToRange = (month) => {
    const [year, mon] = month.split("-").map(Number);

    const nextYear = mon === 12 ? year + 1 : year;
    const nextMonth = mon === 12 ? 1 : mon + 1;

    return {
        from: `${year}-${pad(mon)}-01T00:00:00`,
        to: `${nextYear}-${pad(nextMonth)}-01T00:00:00`,
    };
};

// =====================================================
// MAIN PAGE
// =====================================================

export default function StaffPayroll() {
    const [month, setMonth] = useState(currentMonth());
    const [data, setData] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    const range = useMemo(() => monthToRange(month), [month]);
    const isCurrentMonth = month === currentMonth();

    const loadData = useCallback(async () => {
        try {
            setLoading(true);
            setError("");

            const result = await getMyPayroll(range.from, range.to);

            setData(result);
        } catch (err) {
            setData(null);
            setError(
                err.response?.data?.message ||
                err.response?.data?.error ||
                err.message ||
                "Không thể tải dữ liệu lương."
            );
        } finally {
            setLoading(false);
        }
    }, [range]);

    useEffect(() => {
        loadData();
    }, [loadData]);

    const items = data?.items || [];

    return (
        <div className="mx-auto min-h-screen max-w-7xl space-y-3.5 rounded-xl bg-[#F5EFEB] px-2 pb-4 pt-0 text-[#2F416D]">
            {/* HEADER */}

            <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                    <h1 className="text-[18px] font-bold text-[#2F416D]">
                        Lương của tôi
                    </h1>

                    <p className="mt-0.5 text-[10px] text-[#6A8492]">
                        Hoa hồng từ các đơn bạn phụ trách và đã hoàn thành, tính theo tháng.
                    </p>
                </div>

                <div className="flex items-center gap-2">
                    <div className="flex h-8 items-center rounded-lg border border-[#D9E6F2] bg-white">
                        <button
                            type="button"
                            onClick={() => setMonth(shiftMonth(month, -1))}
                            className="flex h-8 w-8 items-center justify-center rounded-l-lg text-[#587C8D] transition hover:bg-[#F4F8FB]"
                            aria-label="Tháng trước"
                        >
                            <ChevronLeft size={14} />
                        </button>

                        <span className="min-w-[104px] px-2 text-center text-[11px] font-semibold text-[#2F416D]">
                            {monthLabel(month)}
                        </span>

                        <button
                            type="button"
                            onClick={() => setMonth(shiftMonth(month, 1))}
                            disabled={isCurrentMonth}
                            className="flex h-8 w-8 items-center justify-center rounded-r-lg text-[#587C8D] transition hover:bg-[#F4F8FB] disabled:opacity-40 disabled:hover:bg-transparent"
                            aria-label="Tháng sau"
                        >
                            <ChevronRight size={14} />
                        </button>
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
            </div>

            {error && (
                <div
                    role="alert"
                    className="flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-[11px] text-rose-700"
                >
                    <AlertCircle size={14} />
                    {error}
                </div>
            )}

            {/* SUMMARY */}

            <section className="grid grid-cols-2 gap-2.5 xl:grid-cols-4">
                <SummaryCard
                    icon={ReceiptText}
                    label="Số đơn hoàn thành"
                    value={data ? data.orderCount : "—"}
                />

                <SummaryCard
                    icon={Banknote}
                    label="Tổng hoa hồng"
                    value={data ? formatMoney(data.totalCommission) : "—"}
                />

                <SummaryCard
                    icon={Clock3}
                    label="Chờ nhận"
                    value={data ? formatMoney(data.unpaidAmount) : "—"}
                    tone="amber"
                />

                <SummaryCard
                    icon={CheckCircle2}
                    label="Đã nhận"
                    value={data ? formatMoney(data.paidAmount) : "—"}
                    tone="green"
                />
            </section>

            {data && (
                <p className="text-[10px] text-[#6A8492]">
                    Tỷ lệ hoa hồng hiện tại của bạn: <b className="text-[#2F416D]">{Number(data.commissionRate)}%</b>. Mỗi đơn dùng tỷ lệ tại thời điểm đơn hoàn thành.
                </p>
            )}

            {/* TABLE */}

            <section className="overflow-hidden rounded-[14px] border border-[#D9E6F2] bg-white shadow-sm">
                <div className="border-b border-[#E7EEF3] bg-[#FAFCFD] px-4 py-3">
                    <h2 className="text-[13px] font-bold text-[#2F416D]">
                        Chi tiết hoa hồng ({items.length} đơn)
                    </h2>
                </div>

                {loading && !data ? (
                    <div className="flex items-center justify-center gap-2 p-8 text-[11px] text-[#587C8D]">
                        <Loader2 size={14} className="animate-spin" />
                        Đang tải...
                    </div>
                ) : items.length === 0 ? (
                    <div className="flex flex-col items-center gap-2 p-10 text-center">
                        <span className="flex h-11 w-11 items-center justify-center rounded-full bg-[#EEF4F8] text-[#587C8D]">
                            <Banknote size={20} />
                        </span>

                        <p className="text-[12px] font-semibold text-[#2F416D]">
                            Chưa có hoa hồng trong {monthLabel(month).toLowerCase()}
                        </p>

                        <p className="text-[10px] text-[#6A8492]">
                            Hoa hồng được ghi khi đơn bạn phụ trách được hoàn thành.
                        </p>
                    </div>
                ) : (
                    <div className="overflow-x-auto">
                        <table className="w-full min-w-[640px] text-left text-[11px]">
                            <thead className="bg-[#F5F9FC] text-[10px] uppercase text-[#6A8492]">
                                <tr>
                                    <th className="px-4 py-2.5 font-semibold">Mã đơn</th>
                                    <th className="px-4 py-2.5 font-semibold">Hoàn thành</th>
                                    <th className="px-4 py-2.5 text-right font-semibold">Tiền đơn</th>
                                    <th className="px-4 py-2.5 text-center font-semibold">Tỷ lệ</th>
                                    <th className="px-4 py-2.5 text-right font-semibold">Hoa hồng</th>
                                    <th className="px-4 py-2.5 text-center font-semibold">Trạng thái</th>
                                </tr>
                            </thead>

                            <tbody className="divide-y divide-[#EDF2F5]">
                                {items.map((item) => (
                                    <tr
                                        key={item.commissionId}
                                        className="text-[#2F416D] hover:bg-[#FAFCFD]"
                                    >
                                        <td className="px-4 py-2.5 font-semibold">
                                            #{item.bookingId}
                                        </td>

                                        <td className="px-4 py-2.5 text-[10.5px] text-[#587C8D]">
                                            {formatDateTime(item.completedAt)}
                                        </td>

                                        <td className="px-4 py-2.5 text-right text-[#587C8D]">
                                            {formatMoney(item.baseAmount)}
                                        </td>

                                        <td className="px-4 py-2.5 text-center">
                                            <span className="inline-block rounded-full border border-[#D9E6F2] bg-[#F5F9FC] px-2 py-0.5 text-[10px] font-semibold">
                                                {Number(item.commissionRate)}%
                                            </span>
                                        </td>

                                        <td className="px-4 py-2.5 text-right font-bold">
                                            {formatMoney(item.commissionAmount)}
                                        </td>

                                        <td className="px-4 py-2.5 text-center">
                                            <span
                                                className={`inline-block rounded-full px-2 py-0.5 text-[10px] font-semibold ${item.payStatus === "PAID"
                                                    ? "bg-emerald-50 text-emerald-700"
                                                    : "bg-amber-50 text-amber-700"
                                                    }`}
                                            >
                                                {item.payStatus === "PAID"
                                                    ? "Đã nhận"
                                                    : "Chờ nhận"}
                                            </span>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>

                            <tfoot className="border-t border-[#E7EEF3] bg-[#FAFCFD] text-[#2F416D]">
                                <tr className="font-bold">
                                    <td className="px-4 py-3" colSpan={2}>
                                        Tổng cộng
                                    </td>
                                    <td className="px-4 py-3 text-right text-[#587C8D]">
                                        {formatMoney(data.totalBase)}
                                    </td>
                                    <td />
                                    <td className="px-4 py-3 text-right">
                                        {formatMoney(data.totalCommission)}
                                    </td>
                                    <td />
                                </tr>
                            </tfoot>
                        </table>
                    </div>
                )}
            </section>
        </div>
    );
}

// =====================================================
// SUMMARY CARD
// =====================================================

function SummaryCard({ icon: Icon, label, value, tone }) {
    const tones = {
        amber: { icon: "bg-amber-50 text-amber-600", value: "text-amber-700" },
        green: { icon: "bg-emerald-50 text-emerald-600", value: "text-emerald-700" },
    };

    const t = tones[tone] || {
        icon: "bg-[#EEF4F8] text-[#587C8D]",
        value: "text-[#2F416D]",
    };

    return (
        <div className="flex items-center gap-3 rounded-[14px] border border-[#D9E6F2] bg-white px-3.5 py-2.5 shadow-sm">
            <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${t.icon}`}>
                <Icon size={15} />
            </span>

            <div className="min-w-0">
                <p className="text-[10px] font-semibold text-[#587C8D]">{label}</p>
                <p className={`truncate text-[16px] font-bold leading-tight ${t.value}`}>{value}</p>
            </div>
        </div>
    );
}
