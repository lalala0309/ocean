import {
    AlertCircle,
    CheckCircle2,
    ChevronRight,
    CreditCard,
    FileText,
    MessageSquare,
    RefreshCw,
    Search,
    Star,
    Trash2,
    X,
} from "lucide-react";
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
    cancelBooking,
    confirmCompletion,
    getCustomerBookings,
} from "../../api/BookingApi";

import {
    createBookingStaffCustomerRoom,
    createStoreCustomerRoom,
} from "../../api/ChatApi";

import { repayPayment } from "../../api/PaymentApi";

import { useAuth } from "../../context/AuthContext";

import ComplaintDetailModal from "../../components/complaint/ComplaintDetailModal";
import ComplaintModal from "../../components/complaint/ComplaintModal";
import PaymentQrModal from "../../components/payment/PaymentQrModal";

const IMAGE_BASE_URL = "http://localhost:8080";

const resolveImageUrl = (path) => {
    if (!path) return null;
    if (path.startsWith("http://") || path.startsWith("https://")) return path;
    return `${IMAGE_BASE_URL}${path.startsWith("/") ? "" : "/"}${path}`;
};

const normalizeStatus = (rawStatus = "") => {
    switch (rawStatus?.toUpperCase()) {
        case "PENDING":
            return "pending";

        case "CONFIRMED":
        case "ASSIGNED":
        case "ON_THE_WAY":
        case "ARRIVAL_CONFIRMING":
        case "ARRIVED":
            return "arriving";

        case "START_WORK_CONFIRMING":
        case "IN_PROGRESS":
            return "inprogress";

        case "COMPLETION_CONFIRMING":
            return "waiting_confirmation";

        case "COMPLETED":
            return "completed";

        case "REJECTED":
        case "CANCELLED":
            return "cancelled";

        case "BOOM":
            return "boom";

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
                dotBg: "bg-amber-500",
            };

        case "arriving":
            return {
                label: "Đang đến",
                bg: "bg-sky-50 text-sky-700 border-sky-200",
                dotBg: "bg-sky-500",
            };

        case "inprogress":
            return {
                label: "Đang thực hiện",
                bg: "bg-indigo-50 text-indigo-600 border-indigo-200",
                dotBg: "bg-indigo-500",
            };

        case "waiting_confirmation":
            return {
                label: "Đang thực hiện",
                bg: "bg-indigo-50 text-indigo-600 border-indigo-200",
                dotBg: "bg-indigo-500",
            };

        case "completed":
            return {
                label: "Đã hoàn thành",
                bg: "bg-emerald-50 text-emerald-600 border-emerald-200",
                dotBg: "bg-emerald-500",
            };

        case "cancelled":
            return {
                label: "Đã hủy",
                bg: "bg-rose-50 text-rose-600 border-rose-200",
                dotBg: "bg-rose-500",
            };

        case "boom":
            return {
                label: "Khách không tiếp nhận",
                bg: "bg-rose-50 text-rose-700 border-rose-200",
                dotBg: "bg-rose-600",
            };

        default:
            return {
                label: "Không xác định",
                bg: "bg-gray-50 text-gray-600 border-gray-200",
                dotBg: "bg-gray-500",
            };
    }
};

const getPaymentStatusConfig = (rawPaymentStatus = "") => {
    switch (rawPaymentStatus?.toUpperCase()) {
        case "UNPAID":
            return {
                label: "Chưa thanh toán",
                bg: "bg-rose-50 text-rose-600 border-rose-200",
                dotBg: "bg-rose-500",
            };

        case "PENDING":
        case "PENDING_PAYMENT":
            return {
                label: "Chờ thanh toán",
                bg: "bg-amber-50 text-amber-700 border-amber-200",
                dotBg: "bg-amber-500",
            };

        case "PAID":
            return {
                label: "Đã thanh toán",
                bg: "bg-emerald-50 text-emerald-700 border-emerald-200",
                dotBg: "bg-emerald-500",
            };

        case "FAILED":
            return {
                label: "Thanh toán thất bại",
                bg: "bg-rose-50 text-rose-700 border-rose-200",
                dotBg: "bg-rose-600",
            };

        case "EXPIRED":
            return {
                label: "Thanh toán đã hết hạn",
                bg: "bg-slate-100 text-slate-600 border-slate-300",
                dotBg: "bg-slate-500",
            };

        case "REFUNDED":
            return {
                label: "Đã hoàn tiền",
                bg: "bg-indigo-50 text-indigo-700 border-indigo-200",
                dotBg: "bg-indigo-500",
            };

        default:
            return null;
    }
};

const formatScheduledTime = (isoString) => {
    if (!isoString) return { date: "—", time: "—" };

    const d = new Date(isoString);

    return {
        date: d.toLocaleDateString("vi-VN", {
            day: "2-digit",
            month: "2-digit",
            year: "numeric",
        }),
        time: d.toLocaleTimeString("vi-VN", {
            hour: "2-digit",
            minute: "2-digit",
            hour12: false,
        }),
    };
};

const formatVND = (amount) =>
    amount != null ? Number(amount).toLocaleString("vi-VN") + "đ" : "—";

const getBookingPriceInfo = (booking) => {
    const originalPrice = Number(
        booking?.basePrice ?? 0
    );

    const extraFee = Number(
        booking?.extraFee ?? 0
    );

    const discountAmount = Number(
        booking?.discountAmount ?? 0
    );

    const finalPrice = Number(
        booking?.finalPrice
        ?? Math.max(
            0,
            originalPrice - discountAmount
        )
    );

    const totalPrice = Number(
        booking?.totalPrice
        ?? finalPrice + extraFee
    );

    const hasDiscount =
        Boolean(booking?.hasDiscount)
        && discountAmount > 0
        && originalPrice > finalPrice;

    return {
        originalPrice,
        discountAmount,
        finalPrice,
        extraFee,
        totalPrice,
        hasDiscount,
    };
}

const canOpenPaymentQr = (booking) => {
    const paymentMethod =
        booking.paymentMethod?.toUpperCase();

    const paymentStatus =
        booking.paymentStatus?.toUpperCase();

    const bookingStatus =
        booking.status?.toUpperCase();

    const payablePaymentStatuses = [
        "UNPAID",
        "PENDING",
        "PENDING_PAYMENT",
    ];

    const closedBookingStatuses = [
        "CANCELLED",
        "REJECTED",
        "COMPLETED",
    ];

    return (
        paymentMethod === "SEPAY" &&
        payablePaymentStatuses.includes(paymentStatus) &&
        !closedBookingStatuses.includes(bookingStatus)
    );
};

const canComplain = (booking) => {
    if (booking.status?.toUpperCase() !== "COMPLETED") {
        return false;
    }

    if (!booking.completedAt) {
        return false;
    }

    const completedTime = new Date(booking.completedAt).getTime();
    const deadline = completedTime + 48 * 60 * 60 * 1000;

    return Date.now() <= deadline;
};

const TABS = [
    { id: "all", label: "Tất cả" },
    { id: "pending", label: "Chờ xác nhận" },
    { id: "arriving", label: "Đang đến" },
    { id: "inprogress", label: "Đang thực hiện" },
    { id: "completed", label: "Đã hoàn thành" },
    { id: "cancelled", label: "Đã hủy" },
    { id: "boom", label: "Khách không tiếp nhận" },
];

function BookingCardSkeleton() {
    return (
        <div className="bg-white border border-sky rounded-xl p-3 lg:p-2.5 shadow-sm animate-pulse">
            <div className="flex items-center justify-between gap-2 pb-2 border-b border-slate-100">
                <div className="h-4 w-20 bg-slate-200 rounded" />
                <div className="h-4 w-24 bg-slate-200 rounded-full" />
            </div>

            <div className="flex gap-3 lg:gap-2 py-2.5 lg:py-2">
                <div className="w-12 h-12 lg:w-11 lg:h-11 rounded-full bg-slate-200 shrink-0" />

                <div className="min-w-0 flex-1 space-y-2">
                    <div className="h-4 w-32 bg-slate-200 rounded" />
                    <div className="h-4 w-48 bg-slate-200 rounded" />
                    <div className="h-4 w-24 bg-slate-200 rounded-full" />
                </div>
            </div>

            <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-100">
                <div className="h-4 w-24 bg-slate-200 rounded" />

                <div className="flex items-center gap-1.5">
                    <div className="h-6 w-16 bg-slate-200 rounded" />
                    <div className="h-6 w-16 bg-slate-200 rounded" />
                    <div className="h-6 w-14 bg-slate-200 rounded" />
                </div>
            </div>
        </div>
    );
}

export default function BookingHistory() {
    const navigate = useNavigate();
    const { user, token } = useAuth();

    const [activeTab, setActiveTab] = useState("all");
    const [searchQuery, setSearchQuery] = useState("");
    const [selectedBooking, setSelectedBooking] = useState(null);
    const [bookings, setBookings] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [showComplaintModal, setShowComplaintModal] = useState(false);
    const [paymentModalOpen, setPaymentModalOpen] = useState(false);
    const [paymentBookingId, setPaymentBookingId] = useState(null);
    const [showComplaintDetailModal, setShowComplaintDetailModal] = useState(false);
    const [selectedComplaintId, setSelectedComplaintId] = useState(null);
    const [selectedComplaintBooking, setSelectedComplaintBooking] = useState(null);

    useEffect(() => {
        if (!user?.authId) {
            setLoading(false);
            return;
        }

        loadBookings();
    }, [user?.authId]);

    const loadBookings = async () => {
        if (!user?.authId) {
            setLoading(false);
            return;
        }

        setLoading(true);
        setError("");

        try {
            const data = await getCustomerBookings(user.authId);
            setBookings(data || []);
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

            setSelectedBooking((prev) =>
                prev && prev.bookingId === bookingId
                    ? {
                        ...prev,
                        status: "COMPLETED",
                    }
                    : prev
            );

            alert("Xác nhận hoàn thành thành công");
        } catch (error) {
            console.error(error);
            alert(error.response?.data?.message || "Xác nhận hoàn thành thất bại");
        }
    };

    const handleOpenStoreChat = async (booking) => {
        try {
            const res = await createStoreCustomerRoom(token, {
                providerId: booking.providerId,
                customerId: user.authId,
            });

            navigate("/user/chat", {
                state: {
                    openedRoomId: res.data.roomId,
                },
            });
        } catch (error) {
            console.error("OPEN STORE CHAT ERROR:", error);
            alert("Không thể mở cuộc trò chuyện với cửa hàng.");
        }
    };

    const handleOpenStaffChat = async (booking) => {
        try {
            const res = await createBookingStaffCustomerRoom(token, {
                bookingId: booking.bookingId,
            });

            navigate("/user/chat", {
                state: {
                    openedRoomId: res.data.roomId,
                },
            });
        } catch (error) {
            console.error("OPEN STAFF CHAT ERROR:", error);
            alert(
                error.response?.data?.message ||
                "Không thể mở cuộc trò chuyện với nhân viên."
            );
        }
    };

    const handleOpenBookingChat = async (booking) => {
        try {
            if (!booking?.bookingId) return;

            const res = await createBookingStaffCustomerRoom(token, {
                bookingId: booking.bookingId,
            });

            const room = res.data;

            navigate("/user/chat", {
                state: {
                    openedRoomId: room.roomId,
                },
            });
        } catch (error) {
            console.error("OPEN BOOKING CHAT ERROR:", error);
            alert(
                error.response?.data?.message ||
                "Không thể mở cuộc trò chuyện với nhân viên."
            );
        }
    };

    const handleCancelBooking = async (bookingId) => {
        const confirmed = window.confirm("Bạn có chắc muốn hủy đơn này không?");
        if (!confirmed) return;

        try {
            await cancelBooking(bookingId);
            await loadBookings();

            if (selectedBooking?.bookingId === bookingId) {
                setSelectedBooking(null);
            }

            alert("Hủy đơn thành công");
        } catch (error) {
            console.error(error);
            alert(error.response?.data?.message || "Hủy đơn thất bại");
        }
    };

    const openPaymentModal = (bookingId) => {
        setPaymentBookingId(bookingId);
        setPaymentModalOpen(true);
    };

    const handleRepay = async (bookingId) => {
        try {
            await repayPayment(bookingId, token);

            setPaymentBookingId(bookingId);
            setPaymentModalOpen(true);

            await loadBookings();
        } catch (error) {
            console.error(error);

            alert(
                error.response?.data?.message ||
                "Không thể tạo lại yêu cầu thanh toán."
            );
        }
    };

    const getCount = (tabId) => {
        if (tabId === "all") return bookings.length;

        return bookings.filter(
            (booking) => normalizeStatus(booking.status) === tabId
        ).length;
    };

    const filteredBookings = bookings.filter((booking) => {
        const normalizedStatus = normalizeStatus(booking.status);
        const matchTab =
            activeTab === "all" || normalizedStatus === activeTab;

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

                        <div className="relative w-full sm:w-80 lg:w-100">
                            <input
                                type="text"
                                placeholder="Tìm tên dịch vụ, nhà cung cấp, mã đơn..."
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                className="w-full bg-beige/50 border border-sky rounded-lg py-2 lg:py-1 pl-9 pr-3 text-[12px] lg:text-[11px] font-semibold text-navy outline-none focus:border-navy transition-colors"
                            />
                            <Search
                                size={14}
                                className="absolute left-3 top-2.5 lg:top-2 text-teal"
                            />
                        </div>
                    </div>

                    <div className="flex items-center gap-1.5 overflow-x-auto pb-2 lg:pb-1 scrollbar-none border-t border-slate-100 pt-2 -mx-4 px-4 lg:mx-0 lg:px-0">
                        {TABS.map((tab) => (
                            <button
                                key={tab.id}
                                onClick={() => {
                                    setActiveTab(tab.id);
                                    setSelectedBooking(null);
                                }}
                                className={`px-3 py-1.5 rounded-md text-[11px] font-bold transition-all shrink-0 border ${activeTab === tab.id
                                    ? "bg-navy text-white border-navy"
                                    : "bg-white text-teal border-sky hover:bg-beige"
                                    }`}
                            >
                                {tab.label}
                                <span className="ml-1 opacity-70">({getCount(tab.id)})</span>
                            </button>
                        ))}
                    </div>
                </div>
            </div>

            <main className="flex-1 max-w-7xl w-full mx-auto p-3 lg:py-3 flex flex-col lg:flex-row gap-3 overflow-hidden">
                <div className="flex-1 overflow-y-auto pr-0 lg:pr-1 space-y-2.5 h-full pb-24 lg:pb-4 scrollbar-thin">
                    {loading ? (
                        <>
                            {Array.from({ length: 5 }).map((_, index) => (
                                <BookingCardSkeleton key={index} />
                            ))}
                        </>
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
                            <h3 className="font-extrabold text-xs text-navy mb-0.5">
                                Không tìm thấy lịch sử đặt
                            </h3>
                            <p className="text-[10px]">Không có đơn dịch vụ nào phù hợp</p>
                        </div>
                    ) : (
                        filteredBookings.map((booking) => {
                            const status = normalizeStatus(booking.status);
                            const statusCfg = getStatusConfig(status);
                            const { date } = formatScheduledTime(booking.scheduledTime);
                            const priceInfo =
                                getBookingPriceInfo(booking);
                            return (
                                <div
                                    key={booking.bookingId}
                                    onClick={() => setSelectedBooking(booking)}
                                    className={`bg-white border rounded-xl p-3 lg:p-2.5 cursor-pointer transition-all duration-300 relative group flex flex-col justify-between active:scale-[0.99] lg:active:scale-100 ${selectedBooking?.bookingId === booking.bookingId
                                        ? "border-navy ring-2 ring-navy/10 shadow-sm"
                                        : "border-sky shadow-sm hover:border-teal"
                                        }`}
                                >
                                    <div className="flex items-center justify-between gap-2 pb-2 border-b border-slate-100">
                                        <div className="flex items-center gap-1.5">
                                            <span className="text-[10px] lg:text-[9px] font-bold text-navy bg-sky/35 px-1.5 py-0.5 rounded uppercase">
                                                Mã: #SO{booking.bookingId}
                                            </span>
                                            <span className="text-[10px] lg:text-[9px] text-gray-400 font-bold">
                                                {date}
                                            </span>
                                        </div>

                                        <span
                                            className={`text-[10px] lg:text-[9px] font-bold px-2 py-0.5 lg:px-1.5 rounded-full border flex items-center gap-1 ${statusCfg.bg}`}
                                        >
                                            <span className={`w-1 h-1 rounded-full ${statusCfg.dotBg}`} />
                                            {statusCfg.label}
                                        </span>
                                    </div>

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
                                                <CheckCircle2
                                                    size={10}
                                                    className="text-emerald-500 fill-emerald-50 shrink-0"
                                                />
                                            </div>

                                            <h4 className="font-bold text-[12px] lg:text-[11px] text-slate-700 mt-0.5 line-clamp-1 group-hover:text-teal transition-colors">
                                                {booking.serviceName ?? "—"}
                                            </h4>

                                            <div className="mt-1 flex flex-wrap items-center gap-1">
                                                {booking.packageName && (
                                                    <span className="inline-block rounded-full border border-indigo-100 bg-indigo-50 px-1.5 py-0.5 text-[9px] font-semibold text-indigo-600">
                                                        {booking.packageName}
                                                    </span>
                                                )}

                                                {priceInfo.hasDiscount && (
                                                    <span className="inline-block rounded-full border border-rose-200 bg-rose-50 px-1.5 py-0.5 text-[9px] font-bold text-rose-600">
                                                        Đã giảm{" "}
                                                        {formatVND(
                                                            priceInfo.discountAmount
                                                        )}
                                                    </span>
                                                )}
                                            </div>
                                        </div>

                                        <div className="flex lg:hidden items-center text-slate-300">
                                            <ChevronRight size={16} />
                                        </div>
                                    </div>

                                    <div
                                        className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100"
                                        onClick={(e) => e.stopPropagation()}
                                    >
                                        <div className="flex items-end gap-2">
                                            <span className="text-[11px] font-bold text-gray-400 lg:text-[10px]">
                                                Tổng:
                                            </span>

                                            <div className="flex items-baseline gap-1.5">
                                                {priceInfo.hasDiscount && (
                                                    <span className="text-[9px] font-semibold text-gray-400 line-through">
                                                        {formatVND(
                                                            priceInfo.originalPrice
                                                        )}
                                                    </span>
                                                )}

                                                <span className="text-[12px] font-black text-red-500 lg:text-[10px]">
                                                    {formatVND(
                                                        priceInfo.totalPrice
                                                    )}
                                                </span>
                                            </div>
                                        </div>

                                        <div className="flex items-center gap-1.5 lg:gap-1">
                                            <button
                                                onClick={() => handleOpenStoreChat(booking)}
                                                className="flex items-center justify-center gap-1 px-2 py-1 lg:px-1.5 lg:py-0.5 border border-sky hover:bg-beige text-navy text-[10px] lg:text-[9px] font-bold rounded transition-colors"
                                            >
                                                <MessageSquare size={11} />
                                                Liên hệ
                                            </button>

                                            {booking.staffUserId !== null && booking.staffUserId !== undefined && (
                                                <button
                                                    onClick={() => handleOpenStaffChat(booking)}
                                                    className="flex items-center justify-center gap-1 px-2 py-1 lg:px-1.5 lg:py-0.5 border border-indigo-200 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 text-[10px] lg:text-[9px] font-bold rounded transition-colors"
                                                >
                                                    <MessageSquare size={11} />
                                                    Nhắn nhân viên
                                                </button>
                                            )}

                                            <button
                                                onClick={() =>
                                                    navigate(`/user/booking-detail/${booking.bookingId}`)
                                                }
                                                className="flex items-center justify-center gap-1 px-2 py-1 lg:px-1.5 lg:py-0.5 bg-navy hover:bg-teal text-white text-[10px] lg:text-[9px] font-bold rounded transition-colors shadow-sm"
                                            >
                                                <FileText size={11} />
                                                Xem đơn
                                            </button>

                                            {booking.paymentStatus?.toUpperCase() === "EXPIRED" ? (
                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        handleRepay(booking.bookingId)
                                                    }
                                                    className="flex items-center justify-center gap-1 px-2 py-1 lg:px-1.5 lg:py-0.5 border border-amber-200 bg-amber-50 hover:bg-amber-100 text-amber-700 text-[10px] lg:text-[9px] font-bold rounded transition-colors"
                                                >
                                                    <RefreshCw size={11} />
                                                    Thanh toán lại
                                                </button>
                                            ) : (
                                                canOpenPaymentQr(booking) && (
                                                    <button
                                                        type="button"
                                                        onClick={() =>
                                                            openPaymentModal(booking.bookingId)
                                                        }
                                                        className="flex items-center justify-center gap-1 px-2 py-1 lg:px-1.5 lg:py-0.5 border border-green-200 bg-green-50 hover:bg-green-100 text-green-700 text-[10px] lg:text-[9px] font-bold rounded transition-colors"
                                                    >
                                                        <CreditCard size={11} />
                                                        Thanh toán ngay
                                                    </button>
                                                )
                                            )}

                                            {status === "pending" && (
                                                <button
                                                    onClick={() => handleCancelBooking(booking.bookingId)}
                                                    className="flex items-center justify-center gap-1 px-2 py-1 lg:px-1.5 lg:py-0.5 border border-rose-200 hover:bg-rose-50 text-rose-600 text-[10px] lg:text-[9px] font-bold rounded transition-colors"
                                                >
                                                    <Trash2 size={11} />
                                                    Hủy
                                                </button>
                                            )}

                                            {status === "waiting_confirmation" && (
                                                <button
                                                    onClick={() =>
                                                        handleConfirmCompletion(booking.bookingId)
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

                                            {canComplain(booking) && (
                                                <button
                                                    onClick={() => {
                                                        if (booking.hasComplaint === true) {
                                                            console.log("BOOKING COMPLAINT:", booking);
                                                            setSelectedComplaintId(booking.complaintId);
                                                            setShowComplaintDetailModal(true);
                                                        } else {
                                                            setSelectedComplaintBooking(booking);
                                                            setShowComplaintModal(true);
                                                        }
                                                    }}
                                                    className={`flex items-center justify-center gap-1 px-2 py-1 lg:px-1.5 lg:py-0.5 text-[10px] lg:text-[9px] font-bold rounded transition-colors ${booking.hasComplaint === true
                                                        ? "border border-sky-200 bg-sky-50 hover:bg-sky-100 text-sky-700"
                                                        : "border border-red-200 bg-red-50 hover:bg-red-100 text-red-600"
                                                        }`}
                                                >
                                                    <AlertCircle size={11} />
                                                    {booking.hasComplaint === true ? "Xem khiếu nại" : "Khiếu nại"}
                                                </button>
                                            )}

                                            {(
                                                status === "completed"
                                                || status === "cancelled"
                                                || status === "boom"
                                            ) && (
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

                <div
                    className={`
            fixed inset-0 z-50 bg-black/40 backdrop-blur-xs transition-opacity duration-300
            lg:relative lg:inset-auto lg:z-0 lg:bg-transparent lg:backdrop-blur-none
            ${selectedBooking
                            ? "opacity-100 pointer-events-auto"
                            : "opacity-0 pointer-events-none lg:opacity-100 lg:pointer-events-auto"
                        }
            w-full lg:w-[380px] h-full lg:h-[88%] shrink-0 flex flex-col justify-end lg:justify-start
          `}
                >
                    <div
                        className="absolute inset-0 lg:hidden"
                        onClick={() => setSelectedBooking(null)}
                    />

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
                            <h4 className="font-bold text-[12px] text-navy mb-0.5">
                                Xem chi tiết đơn
                            </h4>
                            <p className="text-[10px] leading-relaxed max-w-[200px]">
                                Nhấp vào một đơn đặt lịch từ danh sách bên trái để kiểm tra hóa
                                đơn và chi tiết đầy đủ
                            </p>
                        </div>
                    )}
                </div>
            </main>

            {showComplaintModal && (
                <ComplaintModal
                    booking={selectedComplaintBooking}
                    onSuccess={loadBookings}
                    onClose={() => {
                        setShowComplaintModal(false);
                        setSelectedComplaintBooking(null);
                    }}
                />
            )}

            {showComplaintDetailModal && (
                <ComplaintDetailModal
                    complaintId={selectedComplaintId}
                    onClose={() => {
                        setShowComplaintDetailModal(false);
                        setSelectedComplaintId(null);
                    }}
                />
            )}

            <PaymentQrModal
                open={paymentModalOpen}
                bookingId={paymentBookingId}
                onPaid={async () => {
                    await loadBookings();
                }}
                onClose={() => {
                    setPaymentModalOpen(false);
                    setPaymentBookingId(null);
                }}
            />

        </div>
    );
}

function BookingDetail({ booking, onClose }) {
    const { date, time } = formatScheduledTime(booking.scheduledTime);
    const status = normalizeStatus(booking.status);
    const paymentCfg = getPaymentStatusConfig(booking.paymentStatus);
    const hasTravelFee =
        booking.travelFee != null && Number(booking.travelFee) > 0;
    const priceInfo =
        getBookingPriceInfo(booking);

    const proofImages = booking.proofImageUrls?.length
        ? booking.proofImageUrls
        : booking.completionImageUrl
            ? [booking.completionImageUrl]
            : [];

    return (
        <div
            className={`
        bg-white rounded-t-2xl lg:rounded-xl border border-sky shadow-xl lg:shadow-sm
        flex flex-col max-h-[85vh] lg:h-full w-full overflow-hidden z-10
      `}
        >
            <div className="flex justify-between items-center p-3.5 lg:p-2.5 border-b border-slate-100 shrink-0 bg-slate-50/40">
                <div className="w-8 h-1 bg-slate-300 rounded-full absolute top-1.5 left-1/2 -translate-x-1/2 lg:hidden" />

                <h3 className="font-bold text-[11px] lg:text-[10px] text-slate-700 uppercase tracking-wider">
                    Chi tiết đơn dịch vụ
                </h3>

                <div className="flex items-center gap-2">
                    <span className="text-[10px] lg:text-[9px] font-mono font-medium text-slate-400">
                        #SO{booking.bookingId}
                    </span>
                    <button
                        onClick={onClose}
                        className="p-1 text-slate-400 hover:text-slate-600 lg:hidden"
                    >
                        <X size={16} />
                    </button>
                </div>
            </div>

            <div className="flex-1 overflow-y-auto p-4 lg:p-2.5 space-y-3.5 lg:space-y-3 scrollbar-thin">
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

                <div className="bg-slate-50/70 border border-slate-100 rounded-md p-3 lg:p-2 space-y-2.5 lg:space-y-2 text-[11px] lg:text-[10px] text-slate-600">
                    <div className="text-slate-800 font-bold pb-2 lg:pb-1.5 border-b border-slate-200/60 text-[12px] lg:text-[10px]">
                        {booking.serviceName ?? "—"}
                    </div>

                    {booking.packageName && (
                        <div className="flex justify-between items-center">
                            <span className="text-slate-400 font-normal">Gói dịch vụ:</span>
                            <span className="font-semibold text-indigo-600">
                                {booking.packageName}
                            </span>
                        </div>
                    )}

                    {priceInfo.hasDiscount && (
                        <div className="flex items-center justify-between">
                            <span className="font-normal text-slate-400">
                                Ưu đãi:
                            </span>

                            <span className="rounded-full border border-rose-200 bg-rose-50 px-2 py-0.5 text-[9px] font-bold text-rose-600">
                                Đã giảm{" "}
                                {formatVND(
                                    priceInfo.discountAmount
                                )}
                            </span>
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
                        <span
                            className={`text-[10px] font-bold px-2 py-0.5 rounded-full border flex items-center gap-1 ${getStatusConfig(status).bg}`}
                        >
                            <span
                                className={`w-1 h-1 rounded-full ${getStatusConfig(status).dotBg}`}
                            />
                            {getStatusConfig(status).label}
                        </span>
                    </div>
                    {status === "boom" && (
                        <div className="
                            rounded-md
                            border border-rose-200
                            bg-rose-50
                            p-3
                            text-[10px]
                            text-rose-700
                        ">
                            <p className="font-bold">
                                Đơn đã kết thúc do khách không tiếp nhận dịch vụ
                            </p>

                            <p className="mt-1 leading-relaxed">
                                {booking.noShowResult ===
                                    "CUSTOMER_UNREACHABLE"
                                    ? "Người thực hiện không liên hệ được với khách sau các lần gọi hợp lệ."
                                    : booking.noShowResult ===
                                        "CUSTOMER_CONTACTED_BUT_NOT_PRESENT"
                                        ? "Khách đã nghe máy nhưng không xuất hiện tại địa điểm hẹn."
                                        : "Hệ thống đã xác minh khách không tiếp nhận dịch vụ."}
                            </p>

                            {booking.noShowProcessedAt && (
                                <p className="mt-1 text-[9px] text-rose-500">
                                    Xử lý lúc:{" "}
                                    {new Date(
                                        booking.noShowProcessedAt
                                    ).toLocaleString("vi-VN")}
                                </p>
                            )}
                        </div>
                    )}

                    {paymentCfg && (
                        <div className="flex justify-between items-center">
                            <span className="text-slate-400 font-normal">Thanh toán:</span>
                            <span
                                className={`text-[10px] font-bold px-2 py-0.5 rounded-full border flex items-center gap-1 ${paymentCfg.bg}`}
                            >
                                <span className={`w-1 h-1 rounded-full ${paymentCfg.dotBg}`} />
                                {paymentCfg.label}
                            </span>
                        </div>
                    )}
                </div>

                {booking.note && status !== "cancelled" && (
                    <div className="text-[11px] lg:text-[10px] bg-amber-50/50 border border-amber-100 rounded-md p-3 lg:p-2 text-amber-900">
                        <strong className="block mb-0.5 font-bold text-amber-800">
                            Ghi chú của bạn:
                        </strong>
                        <p className="font-medium leading-relaxed text-amber-700">
                            {booking.note}
                        </p>
                    </div>
                )}

                <div className="space-y-2 border-t border-slate-100 pt-3 text-[11px] text-slate-600 lg:space-y-1.5 lg:pt-2 lg:text-[10px]">
                    <div className="flex items-center justify-between">
                        <span className="font-normal text-slate-400">
                            Giá gốc dịch vụ:
                        </span>

                        <span
                            className={
                                priceInfo.hasDiscount
                                    ? "font-semibold text-slate-400 line-through"
                                    : "font-semibold text-slate-700"
                            }
                        >
                            {formatVND(
                                priceInfo.originalPrice
                            )}
                        </span>
                    </div>

                    {priceInfo.hasDiscount && (
                        <>
                            <div className="flex items-center justify-between">
                                <span className="font-normal text-slate-400">
                                    Loại ưu đãi:
                                </span>

                                <span className="font-semibold text-slate-700">
                                    {booking.discountType ===
                                        "PERCENT"
                                        ? `Giảm ${Number(
                                            booking.discountValue
                                            ?? 0
                                        ).toLocaleString(
                                            "vi-VN"
                                        )}%`
                                        : booking.discountType ===
                                            "FIXED_AMOUNT"
                                            ? "Giảm theo số tiền"
                                            : "Ưu đãi từ nhà cung cấp"}
                                </span>
                            </div>

                            <div className="flex items-center justify-between">
                                <span className="font-normal text-slate-400">
                                    Số tiền giảm:
                                </span>

                                <span className="font-bold text-rose-600">
                                    -{formatVND(
                                        priceInfo.discountAmount
                                    )}
                                </span>
                            </div>

                            <div className="flex items-center justify-between">
                                <span className="font-normal text-slate-400">
                                    Giá sau ưu đãi:
                                </span>

                                <span className="font-bold text-slate-700">
                                    {formatVND(
                                        priceInfo.finalPrice
                                    )}
                                </span>
                            </div>
                        </>
                    )}

                    <div className="flex items-center justify-between">
                        <span className="font-normal text-slate-400">
                            Chi phí di chuyển:
                        </span>

                        {hasTravelFee ? (
                            <span className="font-semibold text-orange-600">
                                {formatVND(
                                    booking.travelFee
                                )}
                            </span>
                        ) : (
                            <span className="rounded bg-emerald-50 px-1 py-0.5 text-[10px] font-semibold text-emerald-600 lg:text-[9px]">
                                Miễn phí
                            </span>
                        )}
                    </div>

                    <div className="flex items-center justify-between">
                        <span className="font-normal text-slate-400">
                            Phí phát sinh:
                        </span>

                        {priceInfo.extraFee > 0 ? (
                            <span className="font-semibold text-orange-600">
                                {formatVND(
                                    priceInfo.extraFee
                                )}
                            </span>
                        ) : (
                            <span className="rounded bg-emerald-50 px-1 py-0.5 text-[10px] font-semibold text-emerald-600 lg:text-[9px]">
                                Miễn phí
                            </span>
                        )}
                    </div>

                    <div className="mt-0.5 flex items-center justify-between border-t border-slate-100 pt-3 lg:pt-2">
                        <span className="text-[11px] font-bold text-slate-700 lg:text-[10px]">
                            Tổng thanh toán:
                        </span>

                        <span className="text-[14px] font-black text-rose-600 lg:text-[12px]">
                            {formatVND(
                                priceInfo.totalPrice
                            )}
                        </span>
                    </div>
                </div>

                {proofImages.length > 0 && (
                    <div>
                        <strong className="block mb-1.5 text-[11px] font-bold text-slate-700">
                            Ảnh nghiệm thu
                        </strong>

                        <div className="grid grid-cols-2 gap-2">
                            {proofImages.map((img, index) => (
                                <img
                                    key={index}
                                    src={resolveImageUrl(img)}
                                    alt={`Ảnh nghiệm thu ${index + 1}`}
                                    className="w-full rounded-lg border border-slate-200 object-cover"
                                />
                            ))}
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}
