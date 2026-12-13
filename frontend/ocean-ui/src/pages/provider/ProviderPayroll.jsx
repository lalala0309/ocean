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
    Eye,
    Loader2,
    ReceiptText,
    RefreshCw,
    Users,
    X,
} from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";

import {
    getProviderPayroll,
    getProviderPayrollEmployeeDetail,
    getProviderProfile,
    payProviderEmployeeCommission,
} from "../../api/ProviderApi";
import { API_BASE_URL } from "../../api/apiClient";
import { useAuth } from "../../context/AuthContext";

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

const getInitials = (name) =>
    (name || "?")
        .trim()
        .split(/\s+/)
        .slice(-2)
        .map((part) => part[0])
        .join("")
        .toUpperCase();

const getAvatarUrl = (avatarUrl) => {
    if (!avatarUrl) return "";

    if (
        avatarUrl.startsWith("blob:") ||
        avatarUrl.startsWith("http://") ||
        avatarUrl.startsWith("https://")
    ) {
        return avatarUrl;
    }

    if (avatarUrl.startsWith("/uploads")) {
        return `${API_BASE_URL}${avatarUrl}`;
    }

    return avatarUrl;
};

function Avatar({ name, avatarUrl, size = "h-9 w-9 text-[11px]" }) {
    const [imageError, setImageError] = useState(false);
    const src = getAvatarUrl(avatarUrl);

    useEffect(() => {
        setImageError(false);
    }, [src]);

    return (
        <span
            className={`flex shrink-0 items-center justify-center overflow-hidden rounded-full bg-[#DDE5EC] font-bold text-[#2F416D] ${size}`}
        >
            {src && !imageError ? (
                <img
                    src={src}
                    alt={name || "Ảnh nhân viên"}
                    className="h-full w-full object-cover"
                    onError={() => setImageError(true)}
                />
            ) : (
                getInitials(name)
            )}
        </span>
    );
}

// =====================================================
// MAIN PAGE
// =====================================================

export default function ProviderPayroll() {
    const { user } = useAuth();

    const [providerId, setProviderId] = useState(null);
    const [month, setMonth] = useState(currentMonth());

    const [overview, setOverview] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    const [detailEmployee, setDetailEmployee] = useState(null);

    const range = useMemo(() => monthToRange(month), [month]);
    const isCurrentMonth = month === currentMonth();

    useEffect(() => {
        if (!user?.authId) return;

        let cancelled = false;

        const loadProfile = async () => {
            try {
                const profile = await getProviderProfile(user.authId);

                if (!cancelled) {
                    if (profile?.profileId) {
                        setProviderId(profile.profileId);
                    } else {
                        setError("Không tìm thấy hồ sơ nhà cung cấp.");
                        setLoading(false);
                    }
                }
            } catch (err) {
                if (!cancelled) {
                    setError(
                        err.response?.data?.message ||
                        err.message ||
                        "Không thể tải hồ sơ nhà cung cấp."
                    );
                    setLoading(false);
                }
            }
        };

        loadProfile();

        return () => {
            cancelled = true;
        };
    }, [user?.authId]);

    const loadOverview = useCallback(async () => {
        if (!providerId) return;

        try {
            setLoading(true);
            setError("");

            const data = await getProviderPayroll(
                providerId,
                range.from,
                range.to
            );

            setOverview(data);
        } catch (err) {
            setError(
                err.response?.data?.message ||
                err.message ||
                "Không thể tải bảng lương."
            );
        } finally {
            setLoading(false);
        }
    }, [providerId, range]);

    useEffect(() => {
        loadOverview();
    }, [loadOverview]);

    const rows = overview?.rows || [];

    return (
        <div className="mx-auto w-full max-w-[1440px] space-y-3.5 px-4 pb-5 pt-3 xl:px-5">
            {/* HEADER */}

            <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                    <h1 className="text-[18px] font-bold text-[#2F416D]">
                        Bảng lương
                    </h1>

                    <p className="mt-0.5 text-[10px] text-[#6A8492]">
                        Hoa hồng nhân viên từ các đơn đã hoàn thành, tính theo tháng hoàn thành đơn.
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
                        onClick={loadOverview}
                        disabled={loading || !providerId}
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
                    label="Đơn có hoa hồng"
                    value={overview ? overview.totalOrders : "—"}
                    tone="blue"
                />

                <SummaryCard
                    icon={Banknote}
                    label="Tổng hoa hồng"
                    value={overview ? formatMoney(overview.totalCommission) : "—"}
                    tone="navy"
                />

                <SummaryCard
                    icon={Clock3}
                    label="Chưa trả"
                    value={overview ? formatMoney(overview.totalUnpaid) : "—"}
                    tone="amber"
                />

                <SummaryCard
                    icon={CheckCircle2}
                    label="Đã trả"
                    value={overview ? formatMoney(overview.totalPaid) : "—"}
                    tone="green"
                />
            </section>

            {/* TABLE */}

            <section className="overflow-hidden rounded-[14px] border border-[#D9E6F2] bg-white shadow-sm">
                <div className="flex items-center justify-between border-b border-[#E7EEF3] bg-[#FAFCFD] px-4 py-3">
                    <h2 className="text-[13px] font-bold text-[#2F416D]">
                        Hoa hồng theo nhân viên ({rows.length})
                    </h2>

                    <p className="hidden text-[10px] text-[#6A8492] sm:block">
                        Bấm vào biểu tượng con mắt để xem từng đơn và ghi nhận đã trả
                    </p>
                </div>

                {loading && !overview ? (
                    <div className="flex items-center justify-center gap-2 p-8 text-[11px] text-[#587C8D]">
                        <Loader2 size={14} className="animate-spin" />
                        Đang tải...
                    </div>
                ) : rows.length === 0 ? (
                    <div className="flex flex-col items-center gap-2 p-10 text-center">
                        <span className="flex h-11 w-11 items-center justify-center rounded-full bg-[#EEF4F8] text-[#587C8D]">
                            <Users size={20} />
                        </span>

                        <p className="text-[12px] font-semibold text-[#2F416D]">
                            Chưa có hoa hồng trong {monthLabel(month).toLowerCase()}
                        </p>

                        <p className="text-[10px] text-[#6A8492]">
                            Hoa hồng được ghi khi đơn có nhân viên phụ trách được hoàn thành.
                        </p>
                    </div>
                ) : (
                    <div className="overflow-x-auto">
                        <table className="w-full min-w-[860px] text-left text-[11px]">
                            <thead className="bg-[#F5F9FC] text-[10px] uppercase text-[#6A8492]">
                                <tr>
                                    <th className="px-4 py-2.5 font-semibold">Nhân viên</th>
                                    <th className="px-4 py-2.5 text-center font-semibold">Tỷ lệ</th>
                                    <th className="px-4 py-2.5 text-center font-semibold">Số đơn</th>
                                    <th className="px-4 py-2.5 text-right font-semibold">Doanh thu đơn</th>
                                    <th className="px-4 py-2.5 text-right font-semibold">Hoa hồng</th>
                                    <th className="px-4 py-2.5 text-right font-semibold">Chưa trả</th>
                                    <th className="px-4 py-2.5 text-right font-semibold">Đã trả</th>
                                    <th className="px-4 py-2.5 text-right font-semibold">Thao tác</th>
                                </tr>
                            </thead>

                            <tbody className="divide-y divide-[#EDF2F5]">
                                {rows.map((row) => (
                                    <PayrollRow
                                        key={row.employeeId}
                                        row={row}
                                        onView={() => setDetailEmployee(row)}
                                    />
                                ))}
                            </tbody>

                            <tfoot className="border-t border-[#E7EEF3] bg-[#FAFCFD] text-[#2F416D]">
                                <tr className="font-bold">
                                    <td className="px-4 py-3" colSpan={2}>
                                        Tổng cộng
                                    </td>
                                    <td className="px-4 py-3 text-center">
                                        {overview?.totalOrders ?? 0}
                                    </td>
                                    <td className="px-4 py-3 text-right text-[#587C8D]">
                                        {formatMoney(
                                            rows.reduce(
                                                (sum, r) => sum + Number(r.totalBase || 0),
                                                0
                                            )
                                        )}
                                    </td>
                                    <td className="px-4 py-3 text-right">
                                        {formatMoney(overview?.totalCommission)}
                                    </td>
                                    <td className="px-4 py-3 text-right text-amber-700">
                                        {formatMoney(overview?.totalUnpaid)}
                                    </td>
                                    <td className="px-4 py-3 text-right text-emerald-700">
                                        {formatMoney(overview?.totalPaid)}
                                    </td>
                                    <td />
                                </tr>
                            </tfoot>
                        </table>
                    </div>
                )}
            </section>

            {detailEmployee && (
                <PayrollDetailModal
                    providerId={providerId}
                    employee={detailEmployee}
                    month={month}
                    range={range}
                    onClose={() => setDetailEmployee(null)}
                    onChanged={loadOverview}
                />
            )}
        </div>
    );
}

// =====================================================
// ROW
// =====================================================

function PayrollRow({ row, onView }) {
    return (
        <tr className="text-[#2F416D] transition-colors hover:bg-[#FAFCFD]">
            <td className="px-4 py-2.5">
                <div className="flex items-center gap-2.5">
                    <Avatar
                        name={row.employeeName}
                        avatarUrl={row.avatarUrl}
                    />

                    <div className="min-w-0">
                        <p className="truncate font-bold">{row.employeeName}</p>
                        <p className="text-[9.5px] text-[#8196A0]">
                            NV{String(row.employeeId).padStart(3, "0")}
                        </p>
                    </div>
                </div>
            </td>

            <td className="px-4 py-2.5 text-center">
                <span className="inline-block rounded-full border border-[#D9E6F2] bg-[#F5F9FC] px-2.5 py-0.5 text-[10.5px] font-semibold text-[#2F416D]">
                    {Number(row.commissionRate)}%
                </span>
            </td>

            <td className="px-4 py-2.5 text-center font-bold">
                {row.orderCount}
            </td>

            <td className="px-4 py-2.5 text-right text-[#587C8D]">
                {formatMoney(row.totalBase)}
            </td>

            <td className="px-4 py-2.5 text-right font-bold">
                {formatMoney(row.totalCommission)}
            </td>

            <td className="px-4 py-2.5 text-right font-semibold text-amber-700">
                {formatMoney(row.unpaidAmount)}
            </td>

            <td className="px-4 py-2.5 text-right font-semibold text-emerald-700">
                {formatMoney(row.paidAmount)}
            </td>

            <td className="px-4 py-2.5">
                <div className="flex items-center justify-end">
                    <button
                        type="button"
                        onClick={onView}
                        title="Xem chi tiết"
                        className="flex h-7 w-7 items-center justify-center rounded-lg border border-[#D9E6F2] bg-white text-[#587C8D] transition hover:bg-[#F4F8FB]"
                    >
                        <Eye size={12} />
                    </button>
                </div>
            </td>
        </tr>
    );
}

// =====================================================
// SUMMARY CARD
// =====================================================

function SummaryCard({ icon: Icon, label, value, tone }) {
    const tones = {
        blue: { icon: "bg-[#EEF4F8] text-[#587C8D]", value: "text-[#2F416D]" },
        navy: { icon: "bg-[#EEF4F8] text-[#587C8D]", value: "text-[#2F416D]" },
        amber: { icon: "bg-amber-50 text-amber-600", value: "text-amber-700" },
        green: { icon: "bg-emerald-50 text-emerald-600", value: "text-emerald-700" },
    };

    const t = tones[tone] || tones.blue;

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

// =====================================================
// DETAIL MODAL (chi tiết từng đơn + nút Đã trả)
// =====================================================

function PayrollDetailModal({
    providerId,
    employee,
    month,
    range,
    onClose,
    onChanged,
}) {
    const [detail, setDetail] = useState(null);
    const [loading, setLoading] = useState(true);
    const [paying, setPaying] = useState(false);
    const [error, setError] = useState("");

    const loadDetail = useCallback(async () => {
        try {
            setLoading(true);
            setError("");

            const data = await getProviderPayrollEmployeeDetail(
                providerId,
                employee.employeeId,
                range.from,
                range.to
            );

            setDetail(data);
        } catch (err) {
            setError(
                err.response?.data?.message ||
                err.message ||
                "Không thể tải chi tiết."
            );
        } finally {
            setLoading(false);
        }
    }, [providerId, employee.employeeId, range]);

    useEffect(() => {
        loadDetail();
    }, [loadDetail]);

    const unpaid = Number(detail?.unpaidAmount || 0);

    const handlePay = async () => {
        if (unpaid <= 0) return;

        const confirmed = window.confirm(
            `Xác nhận đã trả ${formatMoney(unpaid)} hoa hồng ${monthLabel(month).toLowerCase()} cho ${employee.employeeName}?\n\nThao tác này chỉ ghi nhận "Đã trả" trên hệ thống.`
        );

        if (!confirmed) return;

        try {
            setPaying(true);

            await payProviderEmployeeCommission(
                providerId,
                employee.employeeId,
                range.from,
                range.to
            );

            await loadDetail();
            await onChanged();
        } catch (err) {
            alert(
                err.response?.data?.message ||
                err.message ||
                "Không thể ghi nhận đã trả."
            );
        } finally {
            setPaying(false);
        }
    };

    return (
        <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
            onClick={onClose}
        >
            <div
                className="flex max-h-[88vh] w-full max-w-[760px] flex-col overflow-hidden rounded-[14px] bg-white shadow-xl"
                onClick={(event) => event.stopPropagation()}
            >
                <div className="flex items-center justify-between border-b border-[#E7EEF3] bg-[#FAFCFD] px-4 py-3">
                    <div className="flex items-center gap-3">
                        <Avatar
                            name={employee.employeeName}
                            avatarUrl={employee.avatarUrl}
                            size="h-10 w-10 text-[12px]"
                        />

                        <div>
                            <h2 className="text-[13px] font-bold text-[#2F416D]">
                                {employee.employeeName}
                            </h2>

                            <p className="mt-0.5 text-[10px] text-[#6A8492]">
                                Hoa hồng {monthLabel(month).toLowerCase()} · Tỷ lệ hiện tại {Number(employee.commissionRate)}%
                            </p>
                        </div>
                    </div>

                    <button
                        type="button"
                        onClick={onClose}
                        className="flex h-7 w-7 items-center justify-center rounded-lg text-[#587C8D] hover:bg-[#E8EFF5]"
                        aria-label="Đóng"
                    >
                        <X size={16} />
                    </button>
                </div>

                {loading && !detail ? (
                    <div className="flex items-center justify-center gap-2 p-8 text-[11px] text-[#587C8D]">
                        <Loader2 size={14} className="animate-spin" />
                        Đang tải...
                    </div>
                ) : error ? (
                    <div className="p-6 text-center text-[11px] text-rose-600">
                        {error}
                    </div>
                ) : (
                    <>
                        <div className="grid grid-cols-2 gap-2.5 border-b border-[#EDF2F5] p-4 sm:grid-cols-4">
                            <MiniStat label="Số đơn" value={detail.orderCount} />
                            <MiniStat label="Tổng hoa hồng" value={formatMoney(detail.totalCommission)} />
                            <MiniStat label="Chưa trả" value={formatMoney(detail.unpaidAmount)} tone="amber" />
                            <MiniStat label="Đã trả" value={formatMoney(detail.paidAmount)} tone="green" />
                        </div>

                        <div className="min-h-0 flex-1 overflow-auto">
                            {detail.items?.length ? (
                                <table className="w-full min-w-[620px] text-left text-[11px]">
                                    <thead className="sticky top-0 bg-[#F5F9FC] text-[10px] uppercase text-[#6A8492]">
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
                                        {detail.items.map((item) => (
                                            <tr key={item.commissionId} className="text-[#2F416D] hover:bg-[#FAFCFD]">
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
                                                            ? "Đã trả"
                                                            : "Chưa trả"}
                                                    </span>
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            ) : (
                                <div className="p-8 text-center text-[11px] text-[#587C8D]">
                                    Không có đơn nào trong tháng này.
                                </div>
                            )}
                        </div>

                        <div className="flex items-center justify-between gap-3 border-t border-[#E7EEF3] bg-[#FAFCFD] px-4 py-3">
                            <p className="text-[10px] text-[#6A8492]">
                                Chỉ ghi nhận "Đã trả" trên hệ thống, không chuyển tiền thật.
                            </p>

                            <button
                                type="button"
                                onClick={handlePay}
                                disabled={paying || unpaid <= 0}
                                className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-[#2F416D] px-4 text-[11px] font-semibold text-white transition hover:bg-[#587C8D] disabled:cursor-not-allowed disabled:opacity-50"
                            >
                                {paying ? (
                                    <Loader2 size={13} className="animate-spin" />
                                ) : (
                                    <CheckCircle2 size={13} />
                                )}

                                {unpaid > 0
                                    ? `Đã trả ${formatMoney(unpaid)}`
                                    : "Đã trả hết"}
                            </button>
                        </div>
                    </>
                )}
            </div>
        </div>
    );
}

function MiniStat({ label, value, tone }) {
    const color =
        tone === "amber"
            ? "text-amber-700"
            : tone === "green"
                ? "text-emerald-700"
                : "text-[#2F416D]";

    return (
        <div>
            <p className="text-[10px] font-semibold uppercase text-[#6A8492]">{label}</p>
            <p className={`mt-1 text-[14px] font-bold ${color}`}>{value}</p>
        </div>
    );
}
