import { useEffect, useState } from "react";

import { ChevronRight, Search } from "lucide-react";

import { getAdminBookings } from "../../../../api/admin/AdminBookingApi";
import BookingDetailDrawer from "../../../../components/admin/business/bookings/BookingDetailDrawer";

const PAGE_SIZE = 10;

const PERIODS = [
    { value: "ALL", label: "Tất cả" },
    { value: "WEEK", label: "Tuần này" },
    { value: "MONTH", label: "Tháng này" },
    { value: "YEAR", label: "Năm nay" },
];

const BOOKING_STATUS = {
    PENDING: { label: "Chờ xác nhận", tone: "amber" },
    CONFIRMED: { label: "Đã xác nhận", tone: "sky" },
    ON_THE_WAY: { label: "Đang di chuyển", tone: "sky" },
    ARRIVAL_CONFIRMING: { label: "Chờ xác nhận đến nơi", tone: "sky" },
    ARRIVED: { label: "Đã đến nơi", tone: "sky" },
    IN_PROGRESS: { label: "Đang thực hiện", tone: "sky" },
    COMPLETION_CONFIRMING: { label: "Chờ xác nhận hoàn thành", tone: "sky" },
    COMPLETED: { label: "Hoàn thành", tone: "emerald" },
    REJECTED: { label: "Bị từ chối", tone: "rose" },
    CANCELLED: { label: "Đã hủy", tone: "rose" },
    BOOM: { label: "Khách không tiếp nhận", tone: "rose" },
};

const TONES = {
    amber: "border-amber-200 bg-amber-50 text-amber-700",
    sky: "border-sky-200 bg-sky-50 text-sky-700",
    emerald: "border-emerald-200 bg-emerald-50 text-emerald-700",
    rose: "border-rose-200 bg-rose-50 text-rose-700",
    slate: "border-slate-200 bg-slate-50 text-slate-600",
};

const formatMoney = (value) =>
    `${Number(value || 0).toLocaleString("vi-VN")}đ`;

const formatDateTime = (value) => {
    if (!value) return "—";
    return new Date(value).toLocaleString("vi-VN", {
        hour: "2-digit",
        minute: "2-digit",
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
    });
};

const StatusBadge = ({ status }) => {
    const config = BOOKING_STATUS[status] || {
        label: status || "—",
        tone: "slate",
    };

    return (
        <span
            className={`inline-flex whitespace-nowrap rounded-md border px-2 py-1 text-xs font-medium ${TONES[config.tone]}`}
        >
            {config.label}
        </span>
    );
};

const AdminBookingsPage = () => {
    const [bookings, setBookings] = useState([]);
    const [totalElements, setTotalElements] = useState(0);
    const [totalPages, setTotalPages] = useState(0);
    const [page, setPage] = useState(0);

    const [period, setPeriod] = useState("ALL");
    const [status, setStatus] = useState("");
    const [keywordInput, setKeywordInput] = useState("");
    const [keyword, setKeyword] = useState("");

    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [selectedId, setSelectedId] = useState(null);

    // Chờ người dùng gõ xong 0,4 giây mới tìm.
    useEffect(() => {
        const timer = setTimeout(() => {
            setKeyword(keywordInput.trim());
            setPage(0);
        }, 400);

        return () => clearTimeout(timer);
    }, [keywordInput]);

    useEffect(() => {
        let cancelled = false;

        const load = async () => {
            try {
                setLoading(true);
                setError("");

                const data = await getAdminBookings({
                    status,
                    period,
                    keyword,
                    page,
                    size: PAGE_SIZE,
                });

                if (cancelled) return;

                setBookings(data.content || []);
                setTotalElements(data.totalElements || 0);
                setTotalPages(data.totalPages || 0);
            } catch (err) {
                if (cancelled) return;

                setError(
                    err.response?.data?.message ||
                        "Không tải được danh sách booking.",
                );
            } finally {
                if (!cancelled) setLoading(false);
            }
        };

        load();

        return () => {
            cancelled = true;
        };
    }, [period, status, keyword, page]);

    const changePeriod = (value) => {
        setPeriod(value);
        setPage(0);
    };

    const changeStatus = (value) => {
        setStatus(value);
        setPage(0);
    };

    return (
        <div className="min-h-full w-full px-3 text-slate-900 md:px-4 xl:px-5">
            <div className="mx-auto max-w-[1600px] space-y-3">
                {/* HEADER */}
                <div>
                    <h1 className="text-lg font-semibold text-slate-900">
                        Danh sách booking
                    </h1>
                    <p className="mt-0.5 text-xs text-slate-400">
                        Xem toàn bộ booking trên hệ thống
                    </p>
                </div>

                {/* BỘ LỌC */}
                <section className="rounded-lg border border-slate-200 bg-white p-3">
                    <div className="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
                        <div className="relative w-full xl:max-w-[400px]">
                            <Search
                                size={16}
                                strokeWidth={1.8}
                                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                            />

                            <input
                                type="text"
                                value={keywordInput}
                                onChange={(e) =>
                                    setKeywordInput(e.target.value)
                                }
                                placeholder="Tìm mã, tên hoặc số điện thoại khách..."
                                className="h-10 w-full rounded-md border border-slate-200 bg-white pl-9 pr-3 text-sm text-slate-700 outline-none placeholder:text-slate-400 focus:border-[#587C8D]"
                            />
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                            {PERIODS.map((item) => (
                                <button
                                    key={item.value}
                                    type="button"
                                    onClick={() => changePeriod(item.value)}
                                    className={`h-9 rounded-md border px-3 text-xs font-medium transition-colors ${
                                        period === item.value
                                            ? "border-[#587C8D] bg-[#587C8D] text-white"
                                            : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                                    }`}
                                >
                                    {item.label}
                                </button>
                            ))}

                            <select
                                value={status}
                                onChange={(e) =>
                                    changeStatus(e.target.value)
                                }
                                className="h-9 rounded-md border border-slate-200 bg-white px-2 text-xs text-slate-600 outline-none focus:border-[#587C8D]"
                            >
                                <option value="">Tất cả trạng thái</option>
                                {Object.entries(BOOKING_STATUS).map(
                                    ([value, config]) => (
                                        <option key={value} value={value}>
                                            {config.label}
                                        </option>
                                    ),
                                )}
                            </select>
                        </div>
                    </div>
                </section>

                {/* BẢNG */}
                <section className="overflow-hidden rounded-lg border border-slate-200 bg-white">
                    <div className="overflow-x-auto">
                        <table className="w-full min-w-[820px] border-collapse text-left">
                            <thead className="bg-slate-50">
                                <tr className="border-b border-slate-200">
                                    <th className="w-[90px] px-4 py-3 text-xs font-semibold text-[#587C8D]">
                                        Mã
                                    </th>
                                    <th className="px-4 py-3 text-xs font-semibold text-[#587C8D]">
                                        Khách hàng
                                    </th>
                                    <th className="px-4 py-3 text-xs font-semibold text-[#587C8D]">
                                        Dịch vụ
                                    </th>
                                    <th className="w-[170px] px-4 py-3 text-xs font-semibold text-[#587C8D]">
                                        Giờ hẹn
                                    </th>
                                    <th className="w-[190px] px-4 py-3 text-xs font-semibold text-[#587C8D]">
                                        Trạng thái
                                    </th>
                                    <th className="w-[130px] px-4 py-3 text-right text-xs font-semibold text-[#587C8D]">
                                        Tổng tiền
                                    </th>
                                    <th className="w-[40px] px-3 py-3" />
                                </tr>
                            </thead>

                            <tbody>
                                {loading &&
                                    Array.from({ length: 6 }).map((_, index) => (
                                        <tr
                                            key={index}
                                            className="border-b border-slate-100"
                                        >
                                            <td colSpan={7} className="px-4 py-3">
                                                <div className="h-10 animate-pulse rounded-md bg-slate-100" />
                                            </td>
                                        </tr>
                                    ))}

                                {!loading && error && (
                                    <tr>
                                        <td
                                            colSpan={7}
                                            className="px-4 py-14 text-center"
                                        >
                                            <p className="text-sm font-medium text-slate-700">
                                                Không tải được dữ liệu
                                            </p>
                                            <p className="mt-1 text-xs text-slate-400">
                                                {error}
                                            </p>
                                        </td>
                                    </tr>
                                )}

                                {!loading && !error && bookings.length === 0 && (
                                    <tr>
                                        <td
                                            colSpan={7}
                                            className="px-4 py-14 text-center"
                                        >
                                            <p className="text-sm font-medium text-slate-600">
                                                Không có booking nào
                                            </p>
                                            <p className="mt-1 text-xs text-slate-400">
                                                Thử đổi khoảng thời gian hoặc bộ lọc.
                                            </p>
                                        </td>
                                    </tr>
                                )}

                                {!loading &&
                                    !error &&
                                    bookings.map((b) => (
                                        <tr
                                            key={b.bookingId}
                                            onClick={() => setSelectedId(b.bookingId)}
                                            className="group cursor-pointer border-b border-slate-100 transition-colors hover:bg-slate-50"
                                        >
                                            <td className="px-4 py-3.5 text-sm font-semibold text-slate-500">
                                                #{b.bookingId}
                                            </td>

                                            <td className="px-4 py-3.5 text-sm font-medium text-slate-800">
                                                {b.customerName || "—"}
                                            </td>

                                            <td className="px-4 py-3.5 text-sm text-slate-600">
                                                {b.serviceName}
                                            </td>

                                            <td className="whitespace-nowrap px-4 py-3.5 text-sm text-slate-600">
                                                {formatDateTime(b.scheduledTime)}
                                            </td>

                                            <td className="px-4 py-3.5">
                                                <StatusBadge status={b.status} />
                                            </td>

                                            <td className="whitespace-nowrap px-4 py-3.5 text-right text-sm font-semibold text-slate-800">
                                                {formatMoney(b.totalPrice)}
                                            </td>

                                            <td className="px-3 py-3.5">
                                                <ChevronRight
                                                    size={16}
                                                    strokeWidth={1.8}
                                                    className="text-slate-300 transition-colors group-hover:text-[#587C8D]"
                                                />
                                            </td>
                                        </tr>
                                    ))}
                            </tbody>
                        </table>
                    </div>

                    {/* PHÂN TRANG */}
                    <div className="flex items-center justify-between border-t border-slate-200 px-4 py-3 text-xs text-slate-500">
                        <span>{totalElements} booking</span>

                        <div className="flex items-center gap-2">
                            <button
                                type="button"
                                disabled={page <= 0 || loading}
                                onClick={() => setPage((p) => p - 1)}
                                className="h-8 rounded-md border border-slate-200 px-3 hover:bg-slate-50 disabled:opacity-40"
                            >
                                Trước
                            </button>

                            <span>
                                Trang {totalPages === 0 ? 0 : page + 1} / {totalPages}
                            </span>

                            <button
                                type="button"
                                disabled={page + 1 >= totalPages || loading}
                                onClick={() => setPage((p) => p + 1)}
                                className="h-8 rounded-md border border-slate-200 px-3 hover:bg-slate-50 disabled:opacity-40"
                            >
                                Sau
                            </button>
                        </div>
                    </div>
                </section>

                {/* NGĂN CHI TIẾT */}
                <BookingDetailDrawer
                    bookingId={selectedId}
                    onClose={() => setSelectedId(null)}
                    renderStatus={(value) => <StatusBadge status={value} />}
                />
            </div>
        </div>
    );
};

export default AdminBookingsPage;