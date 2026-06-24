import {
    AlertCircle,
    CheckCircle2,
    ChevronRight,
    FileText,
    MessageSquare,
    RefreshCw,
    Search,
    Star,
    Trash2,
    X
} from "lucide-react";

import { useEffect, useState } from "react";

import {
    getCustomerBookings,
    confirmCompletion,
    cancelBooking
} from "../../api/BookingApi";

import { useAuth } from "../../context/AuthContext";

// --- Constants ---
const IMAGE_BASE_URL = "http://localhost:8080";

// --- Helpers ---
const resolveImageUrl = (path) => {
    if (!path) return null;
    if (path.startsWith("http://") || path.startsWith("https://")) return path;
    return `${IMAGE_BASE_URL}${path.startsWith("/") ? "" : "/"}${path}`;
};

/**
 * Map status string từ backend (PENDING, CONFIRMED, ASSIGNED, ARRIVING, IN_PROGRESS, COMPLETED, CANCELLED)
 * về các giá trị hiển thị giao diện
 */
const normalizeStatus = (rawStatus = "") => {
    switch (rawStatus.toUpperCase()) {
        case "PENDING":
            return "pending";
        case "CONFIRMED":
            return "confirmed";
        case "REJECTED":
            return "rejected";
        case "ASSIGNED":
            return "assigned";
        case "ARRIVING":
            return "arriving";
        case "ARRIVED":
            return "arrived";
        case "IN_PROGRESS":
            return "inprogress";
        case "WAITING_CUSTOMER_CONFIRMATION":
            return "waiting_confirmation";
        case "COMPLETED":
            return "completed";
        case "CANCELLED":
            return "cancelled";
        default:
            return "unknown";
    }
};

const getStatusConfig = (status) => {
    switch (status) {
        case "pending":
            return {
                label: "Chờ xác nhận",
                bg: "bg-amber-50 text-amber-600 border-amber-200",
                dotBg: "bg-amber-500"
            };

        case "confirmed":
            return {
                label: "Đã xác nhận",
                bg: "bg-emerald-50 text-emerald-600 border-emerald-200",
                dotBg: "bg-emerald-500"
            };

        case "rejected":
            return {
                label: "Đã từ chối",
                bg: "bg-rose-50 text-rose-600 border-rose-200",
                dotBg: "bg-rose-500"
            };

        case "assigned":
            return {
                label: "Đã phân công",
                bg: "bg-blue-50 text-blue-600 border-blue-200",
                dotBg: "bg-blue-500"
            };

        case "arriving":
            return {
                label: "Đang đến",
                bg: "bg-sky-50 text-sky-700 border-sky-200",
                dotBg: "bg-sky-500"
            };

        case "arrived":
            return {
                label: "Đã đến nơi",
                bg: "bg-blue-50 text-blue-600 border-blue-200",
                dotBg: "bg-blue-500"
            };

        case "inprogress":
            return {
                label: "Đang thực hiện",
                bg: "bg-indigo-50 text-indigo-600 border-indigo-200",
                dotBg: "bg-indigo-500"
            };

        case "waiting_confirmation":
            return {
                label: "Chờ xác nhận hoàn thành",
                bg: "bg-yellow-50 text-yellow-600 border-yellow-200",
                dotBg: "bg-yellow-500"
            };

        case "completed":
            return {
                label: "Đã hoàn thành",
                bg: "bg-emerald-50 text-emerald-600 border-emerald-200",
                dotBg: "bg-emerald-500"
            };

        case "cancelled":
            return {
                label: "Đã hủy",
                bg: "bg-rose-50 text-rose-600 border-rose-200",
                dotBg: "bg-rose-500"
            };

        default:
            return {
                label: "Không xác định",
                bg: "bg-gray-50 text-gray-600 border-gray-200",
                dotBg: "bg-gray-500"
            };
    }
};

/**
 * Map PaymentStatus enum từ backend về label + style tiếng Việt
 */
const getPaymentStatusConfig = (rawPaymentStatus = "") => {
    switch (rawPaymentStatus?.toUpperCase()) {
        case "UNPAID":
            return {
                label: "Chưa thanh toán",
                bg: "bg-rose-50 text-rose-600 border-rose-200",
                dotBg: "bg-rose-500"
            };
        case "PENDING_PAYMENT":
            return {
                label: "Đang xử lý",
                bg: "bg-amber-50 text-amber-600 border-amber-200",
                dotBg: "bg-amber-400"
            };
        case "PAID":
            return {
                label: "Đã thanh toán",
                bg: "bg-emerald-50 text-emerald-600 border-emerald-200",
                dotBg: "bg-emerald-500"
            };
        case "FAILED":
            return {
                label: "Thanh toán thất bại",
                bg: "bg-rose-50 text-rose-700 border-rose-200",
                dotBg: "bg-rose-600"
            };
        case "REFUNDED":
            return {
                label: "Đã hoàn tiền",
                bg: "bg-indigo-50 text-indigo-600 border-indigo-200",
                dotBg: "bg-indigo-500"
            };
        default:
            return null;
    }
};

/**
 * Format LocalDateTime từ backend: "2026-05-26T08:30:00" → "26/05/2026" & "08:30"
 */
const formatScheduledTime = (isoString) => {
    if (!isoString) return { date: "—", time: "—" };
    const d = new Date(isoString);
    const date = d.toLocaleDateString("vi-VN", {
        day: "2-digit",
        month: "2-digit",
        year: "numeric"
    });
    const time = d.toLocaleTimeString("vi-VN", {
        hour: "2-digit",
        minute: "2-digit",
        hour12: false
    });
    return { date, time };
};

const formatVND = (amount) =>
    amount != null ? Number(amount).toLocaleString("vi-VN") + "đ" : "—";

// --- Tab config ---
const TABS = [
    { id: "all", label: "Tất cả" },
    { id: "pending", label: "Chờ xác nhận" },
    { id: "confirmed", label: "Đã xác nhận" },
    { id: "inprogress", label: "Đang thực hiện" },
    { id: "completed", label: "Đã hoàn thành" },
    { id: "cancelled", label: "Đã hủy" }
];

// --- Component ---
export default function BookingHistory() {
    const { user } = useAuth();
    const [activeTab, setActiveTab] = useState("all");
    const [searchQuery, setSearchQuery] = useState("");
    const [selectedBooking, setSelectedBooking] = useState(null);
    const [bookings, setBookings] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    useEffect(() => {
        loadBookings();
    }, []);

    const loadBookings = async () => {
        if (!user?.authId) return;

        setLoading(true);
        setError(null);

        try {
            const data = await getCustomerBookings(user.authId);
            setBookings(data);
        } catch (err) {
            console.error("Load bookings error:", err);
            setError("Không thể tải dữ liệu. Vui lòng thử lại.");
        } finally {
            setLoading(false);
        }
    };

    const handleConfirmCompletion = async (bookingId) => {
        try {
            await confirmCompletion(bookingId);

            await loadBookings();

            if (
                selectedBooking &&
                selectedBooking.bookingId === bookingId
            ) {
                setSelectedBooking((prev) => ({
                    ...prev,
                    status: "COMPLETED"
                }));
            }

        } catch (error) {
            console.error(error);
            alert("Xác nhận hoàn thành thất bại");
        }
    };

    const handleCancelBooking = async (bookingId) => {
        const confirmed = window.confirm(
            "Bạn có chắc muốn hủy đơn này không?"
        );

        if (!confirmed) return;
        try {
            await cancelBooking(bookingId);
            await loadBookings();
            if (
                selectedBooking &&
                selectedBooking.bookingId === bookingId
            ) {
                setSelectedBooking(null);
            }
            alert("Hủy đơn thành công");
        } catch (error) {
            console.error(error);
            alert(
                error.response?.data?.message ||
                "Hủy đơn thất bại"
            );
        }
    };

    // Lọc theo tab & search
    const filteredBookings = bookings.filter((booking) => {
        const normalizedStatus = normalizeStatus(booking.status);

        let matchTab = false;

        if (activeTab === "all") {
            matchTab = true;
        }
        else if (activeTab === "confirmed") {
            matchTab = [
                "confirmed",
                "arriving",
                "arrived"
            ].includes(normalizedStatus);
        }
        else if (activeTab === "inprogress") {
            matchTab = [
                "inprogress",
                "waiting_confirmation"
            ].includes(normalizedStatus);
        }
        else if (activeTab === "cancelled") {
            matchTab = [
                "cancelled",
                "rejected"
            ].includes(normalizedStatus);
        }
        else {
            matchTab = normalizedStatus === activeTab;
        }

        const q = searchQuery.toLowerCase();
        const matchSearch =
            booking.serviceName?.toLowerCase().includes(q) ||
            booking.packageName?.toLowerCase().includes(q) ||
            booking.providerName?.toLowerCase().includes(q) ||
            String(booking.bookingId).includes(q);

        return matchTab && matchSearch;
    });

    return (
        <div className="h-screen lg:h-[calc(100vh-112px)] bg-beige font-sans flex flex-col overflow-hidden select-none">

            {/* HEADER */}
            <div className="w-full bg-white border-b border-sky shrink-0 shadow-sm z-30 px-4 lg:px-0">
                <div className="max-w-7xl mx-auto py-3 lg:py-2">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-2 mb-2">

                        <div className="flex items-center gap-2">
                            <div className="p-1.5 bg-navy/10 text-navy rounded-lg">
                                <FileText size={16} className="stroke-[2.5]" />
                            </div>
                            <h1 className="text-sm font-extrabold text-navy uppercase tracking-tight">
                                Lịch sử đặt dịch vụ
                            </h1>
                        </div>

                        {/* Tìm kiếm */}
                        <div className="relative w-full sm:w-80 lg:w-100">
                            <input
                                type="text"
                                placeholder="Tìm tên dịch vụ, nhà cung cấp, mã đơn..."
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                className="w-full bg-beige/50 border border-sky rounded-lg py-2 lg:py-1 pl-9 pr-3 text-[12px] lg:text-[11px] font-semibold text-navy outline-none focus:border-navy transition-colors"
                            />
                            <Search size={14} className="absolute left-3 top-2.5 lg:top-2 text-teal" />
                        </div>
                    </div>

                    {/* TABS */}
                    <div className="flex items-center gap-1.5 overflow-x-auto pb-2 lg:pb-1 scrollbar-none border-t border-slate-100 pt-2 -mx-4 px-4 lg:mx-0 lg:px-0">
                        {TABS.map((tab) => {
                            const count =
                                tab.id === "all"
                                    ? bookings.length
                                    : tab.id === "confirmed"
                                        ? bookings.filter((booking) =>
                                            [
                                                "confirmed",
                                                "arriving",
                                                "arrived"
                                            ].includes(
                                                normalizeStatus(
                                                    booking.status
                                                )
                                            )
                                        ).length
                                        : tab.id === "inprogress"
                                            ? bookings.filter((booking) =>
                                                [
                                                    "inprogress",
                                                    "waiting_confirmation"
                                                ].includes(
                                                    normalizeStatus(
                                                        booking.status
                                                    )
                                                )
                                            ).length
                                            : tab.id === "cancelled"
                                                ? bookings.filter((booking) =>
                                                    [
                                                        "cancelled",
                                                        "rejected"
                                                    ].includes(
                                                        normalizeStatus(
                                                            booking.status
                                                        )
                                                    )
                                                ).length
                                                : bookings.filter(
                                                    (booking) =>
                                                        normalizeStatus(
                                                            booking.status
                                                        ) === tab.id
                                                ).length;

                            return (
                                <button
                                    key={tab.id}
                                    onClick={() => {
                                        setActiveTab(tab.id);
                                        setSelectedBooking(null);
                                    }}
                                    className={`px-3 py-1.5 rounded-md text-[11px] font-bold transition-all ${
                                        activeTab === tab.id
                                            ? "bg-navy text-white"
                                            : "bg-white text-teal border border-sky hover:bg-beige"
                                    }`}
                                >
                                    {tab.label}
                                    <span className="ml-1 opacity-70">
                                        ({count})
                                    </span>
                                </button>
                            );
                        })}
                    </div>
                </div>
            </div>

            {/* BODY */}
            <main className="flex-1 max-w-7xl w-full mx-auto p-3 lg:py-3 flex flex-col lg:flex-row gap-3 overflow-hidden">

                {/* DANH SÁCH ĐƠN */}
                <div className="flex-1 overflow-y-auto pr-0 lg:pr-1 space-y-2.5 h-full pb-24 lg:pb-4 scrollbar-thin">

                    {loading ? (
                        <div className="bg-white rounded-xl border border-sky p-8 text-center text-teal shadow-sm">
                            <RefreshCw size={20} className="animate-spin mx-auto mb-2 text-navy" />
                            <p className="text-[11px] font-semibold text-navy">Đang tải dữ liệu...</p>
                        </div>
                    ) : error ? (
                        <div className="bg-white rounded-xl border border-rose-200 p-8 text-center shadow-sm">
                            <AlertCircle size={20} className="mx-auto mb-2 text-rose-500" />
                            <p className="text-[11px] font-bold text-rose-600">{error}</p>
                            <button
                                onClick={loadBookings}
                                className="mt-3 px-3 py-1.5 bg-navy text-white text-[11px] font-bold rounded-lg hover:bg-teal transition-colors"
                            >
                                Thử lại
                            </button>
                        </div>
                    ) : filteredBookings.length === 0 ? (
                        <div className="bg-white rounded-xl border border-sky p-8 text-center text-teal shadow-sm">
                            <div className="p-2.5 bg-beige rounded-full w-10 h-10 flex items-center justify-center mx-auto mb-2">
                                <FileText size={20} className="text-navy" />
                            </div>
                            <h3 className="font-extrabold text-xs text-navy mb-0.5">Không tìm thấy lịch sử đặt</h3>
                            <p className="text-[10px]">Không có đơn dịch vụ nào phù hợp</p>
                        </div>
                    ) : (
                        filteredBookings.map((booking) => {
                            const status = normalizeStatus(booking.status);
                            const statusCfg = getStatusConfig(status);
                            const { date } = formatScheduledTime(booking.scheduledTime);

                            return (
                                <div
                                    key={booking.bookingId}
                                    onClick={() => setSelectedBooking(booking)}
                                    className={`bg-white border rounded-xl p-3 lg:p-2.5 cursor-pointer transition-all duration-300 relative group flex flex-col justify-between active:scale-[0.99] lg:active:scale-100 ${selectedBooking?.bookingId === booking.bookingId
                                        ? "border-navy ring-2 ring-navy/10 shadow-sm"
                                        : "border-sky shadow-sm hover:border-teal"
                                        }`}
                                >
                                    {/* Header: Mã đơn & Trạng thái */}
                                    <div className="flex items-center justify-between gap-2 pb-2 border-b border-slate-100">
                                        <div className="flex items-center gap-1.5">
                                            <span className="text-[10px] lg:text-[9px] font-bold text-navy bg-sky/35 px-1.5 py-0.5 rounded uppercase">
                                                Mã: #{booking.bookingId}
                                            </span>
                                            <span className="text-[10px] lg:text-[9px] text-gray-400 font-bold">{date}</span>
                                        </div>
                                        <span className={`text-[10px] lg:text-[9px] font-bold px-2 py-0.5 lg:px-1.5 rounded-full border flex items-center gap-1 ${statusCfg.bg}`}>
                                            <span className={`w-1 h-1 rounded-full ${statusCfg.dotBg}`} />
                                            {statusCfg.label}
                                        </span>
                                    </div>

                                    {/* Nhà cung cấp & Dịch vụ */}
                                    <div className="flex gap-3 lg:gap-2 py-2.5 lg:py-2">
                                        {booking.providerAvatar ? (
                                            <img
                                                src={resolveImageUrl(booking.providerAvatar)}
                                                alt={booking.providerName}
                                                className="w-12 h-12 lg:w-11 lg:h-11 rounded-full object-cover border border-sky shrink-0"
                                            />
                                        ) : (
                                            <div className="w-12 h-12 lg:w-11 lg:h-11 rounded-full bg-beige border border-sky shrink-0 flex items-center justify-center text-navy font-bold text-sm">
                                                {booking.providerName?.charAt(0) ?? "?"}
                                            </div>
                                        )}

                                        <div className="min-w-0 flex-1">
                                            <div className="flex items-center gap-1">
                                                <h3 className="font-extrabold text-[12px] lg:text-[11px] text-navy truncate">
                                                    {booking.providerName ?? "—"}
                                                </h3>
                                                <CheckCircle2 size={10} className="text-emerald-500 fill-emerald-50 shrink-0" />
                                            </div>
                                            <h4 className="font-bold text-[12px] lg:text-[11px] text-slate-700 mt-0.5 line-clamp-1 group-hover:text-teal transition-colors">
                                                {booking.serviceName ?? "—"}
                                            </h4>
                                            {booking.packageName && (
                                                <span className="inline-block mt-0.5 text-[9px] font-semibold text-indigo-600 bg-indigo-50 px-1.5 py-0.5 rounded-full border border-indigo-100">
                                                    {booking.packageName}
                                                </span>
                                            )}
                                        </div>

                                        <div className="flex lg:hidden items-center text-slate-300">
                                            <ChevronRight size={16} />
                                        </div>
                                    </div>

                                    {/* Footer: Giá & Nút tác vụ */}
                                    <div
                                        className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100"
                                        onClick={(e) => e.stopPropagation()}
                                    >
                                        <div className="flex items-baseline gap-0.5">
                                            <span className="text-[11px] lg:text-[10px] text-gray-400 font-bold">Tổng: </span>
                                            <span className="text-[12px] lg:text-[10px] font-black text-red-500">
                                                {formatVND(booking.totalPrice)}
                                            </span>
                                        </div>

                                        <div className="flex items-center gap-1.5 lg:gap-1">
                                            <button className="flex items-center justify-center gap-1 px-2 py-1 lg:px-1.5 lg:py-0.5 border border-sky hover:bg-beige text-navy text-[10px] lg:text-[9px] font-bold rounded transition-colors">
                                                <MessageSquare size={11} />
                                                Liên hệ
                                            </button>

                                            {status === "pending" && (
                                                <button
                                                    onClick={() =>
                                                        handleCancelBooking(
                                                            booking.bookingId
                                                        )
                                                    }
                                                    className="flex items-center justify-center gap-1 px-2 py-1 lg:px-1.5 lg:py-0.5 border border-rose-200 hover:bg-rose-50 text-rose-600 text-[10px] lg:text-[9px] font-bold rounded transition-colors"
                                                >
                                                    <Trash2 size={11} />
                                                    Hủy
                                                </button>
                                            )}

                                            {status === "waiting_confirmation" && (
                                                <button
                                                    onClick={() =>
                                                        handleConfirmCompletion(
                                                            booking.bookingId
                                                        )
                                                    }
                                                    className="flex items-center justify-center gap-1 px-2 py-1 bg-green-600 hover:bg-green-700 text-white text-[10px] font-bold rounded transition-colors shadow-sm"
                                                >
                                                    <CheckCircle2 size={11} />
                                                    Xác nhận hoàn thành
                                                </button>
                                            )}

                                            {status === "completed" && !booking.isRated && (
                                                <button className="flex items-center justify-center gap-1 px-2 py-1 lg:px-1.5 lg:py-0.5 bg-amber-500 hover:bg-amber-600 text-white text-[10px] lg:text-[9px] font-bold rounded transition-colors shadow-sm">
                                                    <Star size={11} className="fill-current" />
                                                    Đánh giá
                                                </button>
                                            )}

                                            {(status === "completed" || status === "cancelled") && (
                                                <button className="flex items-center justify-center gap-1 px-2 py-1 lg:px-1.5 lg:py-0.5 bg-navy hover:bg-teal text-white text-[10px] lg:text-[9px] font-bold rounded transition-colors shadow-sm">
                                                    <RefreshCw size={11} />
                                                    Đặt lại
                                                </button>
                                            )}
                                        </div>
                                    </div>
                                </div>
                            );
                        })
                    )}
                </div>

                {/* PANEL CHI TIẾT */}
                <div className={`
                    fixed inset-0 z-50 bg-black/40 backdrop-blur-xs transition-opacity duration-300
                    lg:relative lg:inset-auto lg:z-0 lg:bg-transparent lg:backdrop-blur-none
                    ${selectedBooking ? "opacity-100 pointer-events-auto" : "opacity-0 pointer-events-none lg:opacity-100 lg:pointer-events-auto"}
                    w-full lg:w-[380px] h-full lg:h-[88%] shrink-0 flex flex-col justify-end lg:justify-start
                `}>

                    {/* Overlay mobile */}
                    <div className="absolute inset-0 lg:hidden" onClick={() => setSelectedBooking(null)} />

                    {selectedBooking ? (
                        <BookingDetail
                            booking={selectedBooking}
                            onClose={() => setSelectedBooking(null)}
                        />
                    ) : (
                        <div className="hidden lg:flex h-full flex-col items-center justify-center text-center p-4 text-teal">
                            <div className="p-2 bg-beige rounded-full w-8 h-8 flex items-center justify-center mx-auto mb-1.5">
                                <AlertCircle size={14} className="text-navy" />
                            </div>
                            <h4 className="font-bold text-[12px] text-navy mb-0.5">Xem chi tiết đơn</h4>
                            <p className="text-[10px] leading-relaxed max-w-[200px]">
                                Nhấp vào một đơn đặt lịch từ danh sách bên trái để kiểm tra hóa đơn và chi tiết đầy đủ
                            </p>
                        </div>
                    )}
                </div>
            </main>
        </div>
    );
}

// --- Sub-component: Chi tiết đơn ---
function BookingDetail({ booking, onClose }) {
    const { date, time } = formatScheduledTime(booking.scheduledTime);
    const status = normalizeStatus(booking.status);
    const paymentCfg = getPaymentStatusConfig(booking.paymentStatus);

    const hasTravelFee = booking.travelFee != null && Number(booking.travelFee) > 0;

    return (
        <div className={`
            bg-white rounded-t-2xl lg:rounded-xl border border-sky shadow-xl lg:shadow-sm
            flex flex-col max-h-[85vh] lg:h-full w-full overflow-hidden z-10
            transform transition-transform duration-300 translate-y-0
        `}>
            {/* Header chi tiết */}
            <div className="flex justify-between items-center p-3.5 lg:p-2.5 border-b border-slate-100 shrink-0 bg-slate-50/40">
                {/* Drag handle mobile */}
                <div className="w-8 h-1 bg-slate-300 rounded-full absolute top-1.5 left-1/2 -translate-x-1/2 lg:hidden" />

                <div className="flex items-center gap-2">
                    <h3 className="font-bold text-[11px] lg:text-[10px] text-slate-700 uppercase tracking-wider">
                        Chi tiết đơn dịch vụ
                    </h3>
                </div>

                <div className="flex items-center gap-2">
                    <span className="text-[10px] lg:text-[9px] font-mono font-medium text-slate-400">
                        #{booking.bookingId}
                    </span>
                    <button
                        onClick={onClose}
                        className="p-1 text-slate-400 hover:text-slate-600 lg:hidden"
                    >
                        <X size={16} />
                    </button>
                </div>
            </div>

            {/* Nội dung cuộn */}
            <div className="flex-1 overflow-y-auto p-4 lg:p-2.5 space-y-3.5 lg:space-y-3 scrollbar-thin">

                {/* Nhà cung cấp */}
                <div className="flex items-center gap-2.5">
                    {booking.providerAvatar ? (
                        <img
                            src={resolveImageUrl(booking.providerAvatar)}
                            alt={booking.providerName}
                            className="w-12 h-12 rounded-full object-cover ring-1 ring-slate-100"
                        />
                    ) : (
                        <div className="w-12 h-12 rounded-full bg-beige ring-1 ring-slate-100 flex items-center justify-center font-bold text-navy text-sm">
                            {booking.providerName?.charAt(0) ?? "?"}
                        </div>
                    )}
                    <div className="min-w-0 flex-1">
                        <h4 className="font-bold text-[12px] lg:text-[11px] text-slate-800 truncate">
                            {booking.providerName ?? "—"}
                        </h4>
                        {booking.providerPhone && (
                            <span className="text-[10px] lg:text-[9px] text-slate-400 font-medium block mt-0.5">
                                Liên hệ: {booking.providerPhone}
                            </span>
                        )}
                    </div>
                </div>

                {/* Thông tin gói dịch vụ & lịch hẹn */}
                <div className="bg-slate-50/70 border border-slate-100 rounded-md p-3 lg:p-2 space-y-2.5 lg:space-y-2 text-[11px] lg:text-[10px] text-slate-600">
                    <div className="text-slate-800 font-bold pb-2 lg:pb-1.5 border-b border-slate-200/60 text-[12px] lg:text-[10px]">
                        {booking.serviceName ?? "—"}
                    </div>

                    {booking.packageName && (
                        <div className="flex justify-between items-center">
                            <span className="text-slate-400 font-normal">Gói dịch vụ:</span>
                            <span className="font-semibold text-indigo-600">{booking.packageName}</span>
                        </div>
                    )}

                    <div className="flex justify-between items-center">
                        <span className="text-slate-400 font-normal">Ngày thực hiện:</span>
                        <span className="font-semibold text-slate-700">{date}</span>
                    </div>

                    <div className="flex justify-between items-center">
                        <span className="text-slate-400 font-normal">Giờ bắt đầu:</span>
                        <span className="font-semibold text-slate-700">{time}</span>
                    </div>

                    <div className="flex justify-between items-center">
                        <span className="text-slate-400 font-normal">Trạng thái:</span>
                        <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border flex items-center gap-1 ${getStatusConfig(status).bg}`}>
                            <span className={`w-1 h-1 rounded-full ${getStatusConfig(status).dotBg}`} />
                            {getStatusConfig(status).label}
                        </span>
                    </div>

                    {/* Trạng thái thanh toán */}
                    {paymentCfg && (
                        <div className="flex justify-between items-center">
                            <span className="text-slate-400 font-normal">Thanh toán:</span>
                            <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border flex items-center gap-1 ${paymentCfg.bg}`}>
                                <span className={`w-1 h-1 rounded-full ${paymentCfg.dotBg}`} />
                                {paymentCfg.label}
                            </span>
                        </div>
                    )}
                </div>

                {/* Mô tả ngắn dịch vụ */}
                {booking.shortDescription && (
                    <div className="text-[11px] lg:text-[10px] bg-slate-50 border border-slate-100 rounded-md p-3 lg:p-2 text-slate-700">
                        <strong className="block mb-0.5 font-bold text-slate-800 text-[11px] lg:text-[10px]">Mô tả dịch vụ:</strong>
                        <p className="font-medium leading-relaxed">{booking.shortDescription}</p>
                    </div>
                )}

                {/* Ghi chú của khách hàng */}
                {booking.note && status !== "cancelled" && (
                    <div className="text-[11px] lg:text-[10px] bg-amber-50/50 border border-amber-100 rounded-md p-3 lg:p-2 text-amber-900">
                        <strong className="block mb-0.5 font-bold text-amber-800">Ghi chú của bạn:</strong>
                        <p className="font-medium leading-relaxed text-amber-700">{booking.note}</p>
                    </div>
                )}

                {/* Lưu ý từ nhà cung cấp */}
                {booking.notes && booking.notes !== booking.note && (
                    <div className="text-[11px] lg:text-[10px] bg-sky-50/50 border border-sky-100 rounded-md p-3 lg:p-2 text-sky-900">
                        <strong className="block mb-0.5 font-bold text-sky-800">Lưu ý dịch vụ:</strong>
                        <p className="font-medium leading-relaxed text-sky-700">{booking.notes}</p>
                    </div>
                )}

                {/* Chính sách */}
                {booking.policy && (
                    <div className="text-[11px] lg:text-[10px] bg-slate-50 border border-slate-100 rounded-md p-3 lg:p-2 text-slate-700">
                        <strong className="block mb-0.5 font-bold text-slate-800">Chính sách:</strong>
                        <p className="font-medium leading-relaxed">{booking.policy}</p>
                    </div>
                )}

                {/* Điều kiện */}
                {booking.condition && (
                    <div className="text-[11px] lg:text-[10px] bg-slate-50 border border-slate-100 rounded-md p-3 lg:p-2 text-slate-700">
                        <strong className="block mb-0.5 font-bold text-slate-800">Điều kiện:</strong>
                        <p className="font-medium leading-relaxed">{booking.condition}</p>
                    </div>
                )}

                {/* Lý do hủy */}
                {status === "cancelled" && booking.note && (
                    <div className="text-[11px] lg:text-[10px] bg-rose-50/60 border border-rose-100 rounded-md p-3 lg:p-2 text-rose-900 flex items-start gap-1.5">
                        <AlertCircle size={13} className="shrink-0 mt-0.5 text-rose-500" />
                        <div>
                            <strong className="font-bold text-rose-800">Lý do hủy đơn:</strong>
                            <p className="font-medium leading-relaxed mt-0.5 text-rose-700">{booking.note}</p>
                        </div>
                    </div>
                )}

                {/* Hóa đơn thanh toán */}
                <div className="border-t border-slate-100 pt-3 lg:pt-2 space-y-2 lg:space-y-1.5 text-[11px] lg:text-[10px] text-slate-600">

                    <div className="flex justify-between items-center">
                        <span className="text-slate-400 font-normal">Phí dịch vụ:</span>
                        <span className="font-semibold text-slate-700">{formatVND(booking.basePrice)}</span>
                    </div>

                    {/* Chi phí di chuyển */}
                    <div className="flex justify-between items-center">
                        <span className="text-slate-400 font-normal">Chi phí di chuyển:</span>
                        {hasTravelFee ? (
                            <span className="font-semibold text-orange-600">{formatVND(booking.travelFee)}</span>
                        ) : (
                            <span className="font-semibold text-emerald-600 bg-emerald-50 px-1 py-0.5 rounded text-[10px] lg:text-[9px]">
                                Miễn phí
                            </span>
                        )}
                    </div>

                    <div className="flex justify-between items-center">
                        <span className="text-slate-400 font-normal">Phí phát sinh:</span>
                        {booking.extraFee && Number(booking.extraFee) > 0 ? (
                            <span className="font-semibold text-orange-600">{formatVND(booking.extraFee)}</span>
                        ) : (
                            <span className="font-semibold text-emerald-600 bg-emerald-50 px-1 py-0.5 rounded text-[10px] lg:text-[9px]">
                                Miễn phí
                            </span>
                        )}
                    </div>

                    <div className="flex justify-between items-center border-t border-slate-100 pt-3 lg:pt-2 mt-0.5">
                        <span className="font-bold text-slate-700 text-[11px] lg:text-[10px]">Tổng thanh toán:</span>
                        <span className="text-[14px] lg:text-[12px] font-black text-rose-600">
                            {formatVND(booking.totalPrice)}
                        </span>
                    </div>
                </div>

                {/* Ảnh dịch vụ */}
                {booking.serviceImages && booking.serviceImages.length > 0 && (
                    <div>
                        <strong className="block mb-1.5 text-[11px] lg:text-[10px] font-bold text-slate-700">
                            Hình ảnh dịch vụ:
                        </strong>
                        <div className="grid grid-cols-3 gap-1.5">
                            {booking.serviceImages.slice(0, 6).map((img, idx) => (
                                <img
                                    key={img.id ?? idx}
                                    src={resolveImageUrl(img.imageUrl ?? img.url ?? img)}
                                    alt={`Ảnh dịch vụ ${idx + 1}`}
                                    className="w-full aspect-square object-cover rounded-md border border-slate-100"
                                />
                            ))}
                        </div>
                    </div>
                )}

                {booking.completionImageUrl && (
                    <div>
                        <strong className="block mb-1.5 text-[11px] font-bold text-slate-700">
                            Ảnh nghiệm thu
                        </strong>

                        <img
                            src={resolveImageUrl(
                                booking.completionImageUrl
                            )}
                            alt="Ảnh nghiệm thu"
                            className="w-full rounded-lg border border-slate-200"
                        />
                    </div>
                )}

            </div>
        </div>
    );
}
