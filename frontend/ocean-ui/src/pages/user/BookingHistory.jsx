import {
    AlertCircle,
    ArrowLeft,
    CalendarDays,
    Clock3,
    Layers3,
    MapPin,
    Zap,
    WalletCards,
    CheckCircle2,
    ChevronDown,
    ChevronRight,
    CreditCard,
    FileText,
    MessageSquare,
    RefreshCw,
    Search,
    SlidersHorizontal,
    Star,
    Trash2,
    X,
    Check ,
} from "lucide-react";
import { useEffect, useMemo, useState, useRef} from "react";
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
import { resolveApiUrl } from "../../utils/apiUrl";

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
                bg: "bg-slate-100 text-slate-700 border-slate-200",
                dotBg: "bg-amber-500",
            };

        case "arriving":
            return {
                label: "Đang đến",
                bg: "bg-slate-100 text-slate-700 border-slate-200",
                dotBg: "bg-sky-500",
            };

        case "inprogress":
            return {
                label: "Đang thực hiện",
                bg: "bg-slate-100 text-slate-700 border-slate-200",
                dotBg: "bg-indigo-500",
            };

        case "waiting_confirmation":
            return {
                label: "Đang thực hiện",
                bg: "bg-slate-100 text-slate-700 border-slate-200",
                dotBg: "bg-indigo-500",
            };

        case "completed":
            return {
                label: "Đã hoàn thành",
                bg: "bg-slate-100 text-slate-700 border-slate-200",
                dotBg: "bg-emerald-500",
            };

        case "cancelled":
            return {
                label: "Đã hủy",
                bg: "bg-slate-100 text-slate-700 border-slate-200",
                dotBg: "bg-rose-500",
            };

        case "boom":
            return {
                label: "Khách không tiếp nhận",
                bg: "bg-slate-100 text-slate-700 border-slate-200",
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

// =========================================================
// SKELETON LOADING - SHIMMER
// Giữ tỷ lệ của card thật để tránh giật bố cục khi tải xong.
// =========================================================

function SkeletonLine({ className = "" }) {
    return (
        <div
            aria-hidden="true"
            className={`booking-history-shimmer rounded-md bg-[#E9EEF5] ${className}`}
        />
    );
}

function BookingCardSkeleton() {
    return (
        <div
            aria-hidden="true"
            className="min-w-0 overflow-hidden rounded-[17px] border border-[#DCE5F1] bg-white shadow-[0_4px_18px_rgba(47,65,109,0.045)]"
        >
            <div className="flex min-w-0 flex-col gap-3 p-3.5 sm:flex-row sm:items-center">
                <div className="flex min-w-0 flex-[1.12] items-center gap-2.5">
                    <SkeletonLine className="h-[64px] w-[64px] shrink-0 rounded-xl" />
                    <div className="min-w-0 flex-1 space-y-2">
                        <SkeletonLine className="h-3 w-28 max-w-full" />
                        <SkeletonLine className="h-2.5 w-24 max-w-full" />
                        <SkeletonLine className="h-3.5 w-40 max-w-full" />
                        <SkeletonLine className="h-2.5 w-32 max-w-full" />
                    </div>
                </div>
                <div className="flex min-w-0 flex-1 items-center justify-between gap-3 border-t border-[#EEF1F4] pt-2 sm:border-l sm:border-t-0 sm:py-1 sm:pl-3">
                    <div className="min-w-0 flex-1 space-y-2">
                        <SkeletonLine className="h-6 w-28 max-w-full rounded-full" />
                        <SkeletonLine className="h-2.5 w-36 max-w-full" />
                    </div>
                    <div className="shrink-0 space-y-2">
                        <SkeletonLine className="ml-auto h-3.5 w-24" />
                        <SkeletonLine className="ml-auto h-5 w-20 rounded-full" />
                    </div>
                </div>
            </div>
        </div>
    );
}

function BookingDetailSkeleton() {
    return (
        <div
            aria-hidden="true"
            className="hidden h-full min-h-[320px] flex-col overflow-hidden rounded-[17px] border border-[#DCE5F1] bg-white shadow-[0_4px_18px_rgba(47,65,109,0.045)] lg:flex"
        >
            <div className="flex items-center justify-between gap-3 border-b border-[#EDF0F4] px-3.5 py-3.5">
                <div className="space-y-2">
                    <SkeletonLine className="h-4 w-36" />
                    <SkeletonLine className="h-2.5 w-44" />
                </div>
                <SkeletonLine className="h-6 w-24 rounded-full" />
            </div>
            <div className="flex-1 space-y-3 px-3.5 py-3">
                <div className="flex justify-between gap-3">
                    <SkeletonLine className="h-3 w-28" />
                    <SkeletonLine className="h-6 w-24 rounded-full" />
                </div>
                <div className="flex items-center gap-2.5 rounded-xl bg-[#F7F9FC] p-2.5">
                    <SkeletonLine className="h-14 w-14 shrink-0 rounded-xl" />
                    <div className="flex-1 space-y-2">
                        <SkeletonLine className="h-3.5 w-36 max-w-full" />
                        <SkeletonLine className="h-3 w-24 max-w-full" />
                        <SkeletonLine className="h-3 w-40 max-w-full" />
                    </div>
                </div>
                {[0, 1, 2, 3].map((item) => (
                    <div key={item} className="flex justify-between gap-4 border-b border-[#EDF0F4] py-2.5">
                        <SkeletonLine className="h-3 w-24" />
                        <SkeletonLine className="h-3 w-32 max-w-[55%]" />
                    </div>
                ))}
            </div>
            <div className="border-t border-[#EDF0F4] p-3.5">
                <SkeletonLine className="h-10 w-full rounded-xl" />
            </div>
        </div>
    );
}

export default function BookingHistory() {
    const navigate = useNavigate();
    const { user, token } = useAuth();

    const [activeTab, setActiveTab] = useState("all");
    const [activeType, setActiveType] = useState("ALL");
    const [typeMenuOpen, setTypeMenuOpen] = useState(false);
    const typeMenuRef = useRef(null);

    useEffect(() => {
        const handleClickOutside = (event) => {
            if (
                typeMenuRef.current &&
                !typeMenuRef.current.contains(event.target)
            ) {
                setTypeMenuOpen(false);
            }
        };

        const handleEscape = (event) => {
            if (event.key === "Escape") {
                setTypeMenuOpen(false);
            }
        };

        document.addEventListener("pointerdown", handleClickOutside);
        document.addEventListener("keydown", handleEscape);

        return () => {
            document.removeEventListener("pointerdown", handleClickOutside);
            document.removeEventListener("keydown", handleEscape);
        };
    }, []);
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

    const handleOpenProvider = (booking) => {
        const profileId = booking?.providerId;

        if (profileId == null) return;

        navigate(`/user/provider-store/${profileId}`);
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

    const getCount = (tabId) => bookings.filter((booking) =>
        (activeType === "ALL" || String(booking.bookingType || "INSTANT").toUpperCase() === activeType) &&
        (tabId === "all" || normalizeStatus(booking.status) === tabId)
    ).length;

    const filteredBookings = useMemo(() => {
        const q = searchQuery.trim().toLowerCase();
        return bookings.filter((booking) => {
            const type = String(booking.bookingType || "INSTANT").toUpperCase();
            const matchesType = activeType === "ALL" || type === activeType;
            const matchesStatus = activeTab === "all" || normalizeStatus(booking.status) === activeTab;
            const matchesSearch = !q || [booking.serviceName, booking.packageName, booking.providerName, booking.bookingId]
                .some((value) => String(value ?? "").toLowerCase().includes(q));
            return matchesType && matchesStatus && matchesSearch;
        }).sort((a, b) => {
            const ta = new Date(a.createdAt || a.scheduledTime || 0).getTime();
            const tb = new Date(b.createdAt || b.scheduledTime || 0).getTime();
            return tb - ta || Number(b.bookingId) - Number(a.bookingId);
        });
    }, [bookings, activeType, activeTab, searchQuery]);

    // Giữ thông tin đơn đang chọn luôn mới sau khi tải lại dữ liệu.
    const activeBooking = filteredBookings.find((item) =>
        item.bookingId === selectedBooking?.bookingId
    ) || null;

    return (
        <div className="flex h-[calc(100dvh-112px)] min-h-[560px] flex-col overflow-hidden bg-[#F5EFEB] font-sans text-[#2F416D]">
            <div className="shrink-0 border-b border-[#DCE5F1] bg-white px-3 py-3 sm:px-4">
                <div className="mx-auto w-full max-w-[1300px]">
                    <div className="flex flex-col justify-between gap-3 md:flex-row md:items-center">
                        <div className="flex items-center gap-3">
                            <button
                                type="button"
                                onClick={() => navigate(-1)}
                                title="Quay lại"
                                aria-label="Quay lại trang trước"
                                className="
                                    flex h-9 w-9 shrink-0
                                    items-center justify-center
                                    rounded-xl
                                    border border-[#E0E8F3]
                                    bg-[#EDF3FB]
                                    text-[#2F416D]
                                    transition-all duration-200
                                    hover:border-[#C7D5EA]
                                    hover:bg-[#E3EBF7]
                                    active:scale-95
                                "
                            >
                                <ArrowLeft size={19} strokeWidth={1.8} />
                            </button>

                            <h1 className="text-[18px] font-bold tracking-tight">
                                Lịch sử đặt dịch vụ
                            </h1>
                        </div>
                        <div className="relative w-full md:w-[340px]">
                            <Search size={17} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#6E8097]" />
                            <input value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)}
                                placeholder="Tìm theo mã đơn, dịch vụ, nhà cung cấp..."
                                className="h-10 w-full rounded-xl border border-[#D5DFEA] bg-white pl-10 pr-4 text-[12px] outline-none transition focus:border-[#2F416D]" />
                        </div>
                    </div>
                    {/* TRẠNG THÁI ĐƠN + LỌC LOẠI ĐẶT */}
                    <div className="mt-3 flex min-w-0 items-center justify-between gap-3 border-b border-[#DDE5EC]">

                        {/* DANH SÁCH TRẠNG THÁI */}
                        <div className="flex min-w-0 flex-1 items-center gap-4 overflow-x-auto scrollbar-thin">

                            {[
                                { id: "all", label: "Tất cả" },
                                { id: "pending", label: "Chờ xác nhận" },
                                { id: "arriving", label: "Đang đến" },
                                { id: "inprogress", label: "Đang thực hiện" },
                                { id: "completed", label: "Đã hoàn thành" },
                                { id: "cancelled", label: "Đã hủy" },
                                { id: "boom", label: "Khách không tiếp nhận" },
                            ].map((tab) => (
                                <button
                                    type="button"
                                    key={tab.id}
                                    onClick={() => {
                                        setActiveTab(tab.id);
                                        setSelectedBooking(null);
                                    }}
                                    className={`
                                        shrink-0 whitespace-nowrap
                                        border-b-2 px-1 pb-3 pt-2
                                        text-[12px] font-bold
                                        transition-all duration-200
                                        sm:text-[13px]
                                        ${
                                            activeTab === tab.id
                                                ? "border-[#2F416D] font-bold text-[#2F416D]"
                                                : "border-transparent text-[#657895] hover:text-[#2F416D]"
                                        }
                                    `}

                                >
                                    {tab.label}

                                    <span className="font-normal">
                                        {" "}({getCount(tab.id)})
                                    </span>
                                </button>
                            ))}

                        </div>
                        {/* DROPDOWN LOẠI ĐẶT - GÓC PHẢI */}
                        <div
                            ref={typeMenuRef}
                            className="relative z-50 w-[185px] shrink-0 pb-1"
                        >
                            {/* NÚT CHÍNH */}
                            <button
                                type="button"
                                onClick={() => setTypeMenuOpen((prev) => !prev)}
                                aria-expanded={typeMenuOpen}
                                aria-label="Lọc theo loại đặt dịch vụ"
                                className="
                                    flex h-[44px] w-full items-center
                                    gap-2.5 rounded-[14px]
                                    bg-[#2F416D] px-3.5
                                    text-white
                                    shadow-[0_3px_8px_rgba(47,65,109,0.12)]
                                    transition-colors duration-200
                                    hover:bg-[#3C5182]
                                "
                            >
                                <SlidersHorizontal size={17} strokeWidth={1.9} />

                                <span className="flex-1 text-left text-[13px] font-semibold">
                                    {activeType === "ALL"
                                        ? "Tất cả"
                                        : activeType === "INSTANT"
                                        ? "Đặt ngay"
                                        : "Đặt lịch hẹn"}
                                </span>

                                <ChevronDown
                                    size={16}
                                    strokeWidth={2}
                                    className={`transition-transform duration-200 ${
                                        typeMenuOpen ? "rotate-180" : ""
                                    }`}
                                />
                            </button>

                            {/* MENU XỔ XUỐNG */}
                            {typeMenuOpen && (
                                <div
                                    className="
                                        absolute right-0 top-full z-50 mt-1.5
                                        w-full rounded-[15px]
                                        border border-[#D9DADD]
                                        bg-[#F5F5F5]
                                        p-[5px]
                                        shadow-[0_5px_16px_rgba(0,0,0,0.04)]
                                    "
                                >
                                    {[
                                        {
                                            value: "ALL",
                                            label: "Tất cả",
                                            Icon: Layers3,
                                        },
                                        {
                                            value: "INSTANT",
                                            label: "Đặt ngay",
                                            Icon: Zap,
                                        },
                                        {
                                            value: "SCHEDULED",
                                            label: "Đặt lịch hẹn",
                                            Icon: CalendarDays,
                                        },
                                    ].map(({ value, label, Icon }) => {
                                        const isActive = activeType === value;

                                        return (
                                            <button
                                                key={value}
                                                type="button"
                                                onClick={() => {
                                                    setActiveType(value);
                                                    setSelectedBooking(null);
                                                    setTypeMenuOpen(false);
                                                }}
                                                className={`
                                                    flex h-[45px] w-full
                                                    items-center gap-3
                                                    rounded-[11px] px-3
                                                    text-left transition-colors
                                                    duration-150
                                                    ${
                                                        isActive
                                                            ? "bg-[#E0E2E7] text-[#252525]"
                                                            : "text-[#666666] hover:bg-[#E9EAED]"
                                                    }
                                                `}
                                            >
                                                <Icon
                                                    size={17}
                                                    strokeWidth={1.9}
                                                    className="shrink-0"
                                                />

                                                <span
                                                    className={`flex-1 text-[13px] ${
                                                        isActive
                                                            ? "font-semibold"
                                                            : "font-normal"
                                                    }`}
                                                >
                                                    {label}
                                                </span>

                                                {isActive && (
                                                    <Check
                                                        size={16}
                                                        strokeWidth={1.9}
                                                        className="shrink-0 text-[#2F416D]"
                                                    />
                                                )}
                                            </button>
                                        );
                                    })}
                                </div>
                            )}
                        </div>

                    </div>
                </div>
            </div>

            <main className="mx-auto grid min-h-0 w-full max-w-[1300px] flex-1 grid-cols-1 items-stretch gap-2 px-3 py-3 sm:px-4 lg:grid-cols-[minmax(0,1.65fr)_minmax(0,1fr)]">
                <div className="min-h-0 min-w-0 space-y-2 overflow-y-auto pb-4 pr-1 scrollbar-thin">
                    {loading ? (
                        <div role="status" aria-label="Đang tải danh sách đơn dịch vụ" className="space-y-2">
                            {[0, 1, 2, 3].map((item) => (
                                <BookingCardSkeleton key={item} />
                            ))}
                            <span className="sr-only">Đang tải danh sách đơn dịch vụ...</span>
                        </div>
                    ) : error ? (
                        <div className="rounded-xl bg-white p-6 text-center text-[12px]">
                            <AlertCircle size={22} className="mx-auto mb-2" />{error}
                            <button type="button" onClick={loadBookings} className="mx-auto mt-3 block rounded-lg bg-[#2F416D] px-4 py-2 text-white">Thử lại</button>
                        </div>
                    ) : filteredBookings.length === 0 ? (
                        <div className="rounded-2xl border border-[#DCE4EC] bg-white px-4 py-14 text-center text-[12px] text-[#76879B]">Không có đơn dịch vụ phù hợp.</div>
                    ) : filteredBookings.map((booking) => {
                        const status = normalizeStatus(booking.status);
                        const cfg = getStatusConfig(status);
                        const isScheduled = String(booking.bookingType || "INSTANT").toUpperCase() === "SCHEDULED";
                        const {date,time} = formatScheduledTime(booking.scheduledTime);
                        const priceInfo = getBookingPriceInfo(booking);
                        const selected = activeBooking?.bookingId === booking.bookingId;
                        return (
                            <div key={booking.bookingId} className={`min-w-0 overflow-hidden rounded-[17px] border bg-white transition ${selected ? "border-[#2F416D] shadow-[0_0_0_1px_#2F416D]" : "border-[#DCE5F1] shadow-[0_4px_18px_rgba(47,65,109,0.045)] hover:border-[#A8B9D1]"}`}>
                            
                                <div className="w-full min-w-0 px-3.5 pb-3.5 pt-2.5">

                                    {/* HÀNG F1: NHÀ CUNG CẤP + TRẠNG THÁI */}
                                    <div className="mb-1.5 flex items-center justify-between gap-3">

                                        {/* NHẤN ĐỂ MỞ TRANG NHÀ CUNG CẤP */}
                                        <button
                                            type="button"
                                            onClick={(e) => {
                                                e.stopPropagation();
                                                handleOpenProvider(booking);
                                            }}
                                            className="
                                                group flex min-w-0 items-center gap-2
                                                rounded-full py-1 pr-3 pl-1
                                                text-left
                                                transition-all duration-200 ease-out
                                                hover:bg-[#EDF3FB]
                                                active:scale-[0.98]
                                            "
                                            title={`Xem cửa hàng ${booking.providerName || "Nhà cung cấp"}`}
                                        >
                                            {/* AVATAR NHÀ CUNG CẤP */}
                                            <div
                                                className="
                                                    flex h-8 w-8 shrink-0 items-center justify-center
                                                    overflow-hidden rounded-full
                                                    border border-[#DCE5F1]
                                                    bg-[#EAF0F9]
                                                    text-[11px] font-bold text-[#2F416D]
                                                    transition-all duration-200 ease-out
                                                    group-hover:scale-105
                                                    group-hover:border-[#8CA7D0]
                                                    group-hover:shadow-[0_0_0_3px_rgba(47,65,109,0.09)]
                                                "
                                            >
                                                {booking.providerAvatar || booking.providerAvatarUrl ? (
                                                    <img
                                                        src={resolveApiUrl(
                                                            booking.providerAvatar ||
                                                            booking.providerAvatarUrl
                                                        )}
                                                        alt={booking.providerName || "Nhà cung cấp"}
                                                        className="h-full w-full object-cover"
                                                    />
                                                ) : (
                                                    booking.providerName?.charAt(0)?.toUpperCase() || "N"
                                                )}
                                            </div>

                                            {/* TÊN CỬA HÀNG */}
                                            <span
                                                className="
                                                    truncate text-[11px] font-extrabold
                                                    text-[#2F416D]
                                                    transition-colors duration-200
                                                    group-hover:text-[#2563A6]
                                                "
                                            >
                                                {booking.providerName || "Nhà cung cấp"}
                                            </span>

                                            <ChevronRight
                                                size={13}
                                                className="
                                                    -ml-1 shrink-0
                                                    text-[#8AA1BC] opacity-0
                                                    transition-all duration-200
                                                    group-hover:translate-x-0.5
                                                    group-hover:opacity-100
                                                "
                                            />
                                        </button>


                                        {/* TRẠNG THÁI: CHỈ HIỂN THỊ CHỮ */}
                                        <span
                                            className={`shrink-0 text-[11px] font-bold ${
                                                ["cancelled", "boom"].includes(status)
                                                    ? "text-[#DC2626]"
                                                    : status === "completed"
                                                        ? "text-[#059669]"
                                                        : status === "pending"
                                                            ? "text-[#D97706]"
                                                            : "text-[#2563EB]"
                                            }`}
                                        >
                                            {cfg.label}
                                        </span>
                                    </div>

                                    {/* NỘI DUNG ĐƠN - BẤM ĐỂ CHỌN */}
                                    <button
                                        type="button"
                                        onClick={() => setSelectedBooking(booking)}
                                        className="flex w-full min-w-0 items-center gap-3 rounded-lg text-left transition hover:bg-[#FAFCFF]"
                                    >
                                        {/* ẢNH DỊCH VỤ LỚN HƠN */}
                                        <div className="h-[82px] w-[82px] shrink-0 overflow-hidden rounded-xl border border-[#E4EAF2] bg-[#F1F5F9]">
                                            {booking.serviceImage ? (
                                                <img
                                                    src={resolveApiUrl(booking.serviceImage)}
                                                    alt={booking.serviceName || "Dịch vụ"}
                                                    className="h-full w-full object-cover"
                                                />
                                            ) : (
                                                <div className="flex h-full w-full items-center justify-center text-[10px] text-[#94A3B8]">
                                                    Dịch vụ
                                                </div>
                                            )}
                                        </div>

                                        <div className="min-w-0 flex-1 space-y-1.5">

                                            {/* MÃ ĐƠN + NGÀY TẠO */}
                                            <div className="flex items-center gap-1.5">
                                                <span className="text-[11px] font-bold text-[#2F416D]">
                                                    #{booking.bookingId}
                                                </span>

                                                <span className="truncate text-[10px] text-[#8A98AC]">
                                                    · {new Date(
                                                        booking.createdAt || booking.scheduledTime
                                                    ).toLocaleDateString("vi-VN")}
                                                </span>
                                            </div>

                                            {/* TÊN DỊCH VỤ + GÓI */}
                                            <p className="truncate text-[12px] font-bold leading-5 text-[#0F766E]">
                                                {booking.serviceName || "Dịch vụ"}

                                                {booking.packageName && (
                                                    <>
                                                        <span className="mx-1.5 text-[#91A4B1]">·</span>
                                                        {booking.packageName}
                                                    </>
                                                )}
                                            </p>

                                            {/* LOẠI ĐƠN + THỜI GIAN + GIÁ */}
                                            <div className="flex min-w-0 items-center justify-between gap-2">
                                                <div className="flex min-w-0 items-center gap-1.5">
                                                    <span
                                                        className={`inline-flex shrink-0 items-center gap-1 text-[10px] font-bold ${
                                                            isScheduled
                                                                ? "text-[#0F766E]"
                                                                : "text-[#2563EB]"
                                                        }`}
                                                    >
                                                        {isScheduled ? (
                                                            <CalendarDays size={13} />
                                                        ) : (
                                                            <Zap size={13} />
                                                        )}

                                                        {isScheduled ? "Đặt lịch hẹn" : "Đặt ngay"}
                                                    </span>

                                                    {isScheduled && (
                                                        <span className="min-w-0 truncate text-[10px] text-[#71829E]">
                                                            · {time}, {date}
                                                        </span>
                                                    )}
                                                </div>

                                                <span className="shrink-0 whitespace-nowrap text-[12px] font-extrabold tabular-nums text-[#2F416D]">
                                                    {formatVND(priceInfo.totalPrice)}
                                                </span>
                                            </div>
                                        </div>
                                    </button>
                                </div>

                                {selected && (
                                    <div className="border-t border-[#EDF0F4] px-3 py-2" onClick={(e) => e.stopPropagation()}>
                                        <div className="flex flex-wrap justify-end gap-1.5">
                                            <button type="button" onClick={() => handleOpenStoreChat(booking)} className="rounded-lg border border-[#DDE5ED] px-2.5 py-1.5 text-[10px] font-semibold hover:bg-[#F5F7FA]">Liên hệ</button>
                                            {booking.staffUserId != null && <button type="button" onClick={() => handleOpenStaffChat(booking)} className="rounded-lg border border-[#DDE5ED] px-2.5 py-1.5 text-[10px] font-semibold hover:bg-[#F5F7FA]">Nhắn nhân viên</button>}
                                            {booking.paymentStatus?.toUpperCase() === "EXPIRED" ? (
                                                <button type="button" onClick={() => handleRepay(booking.bookingId)} className="rounded-lg border border-[#DDE5ED] px-2.5 py-1.5 text-[10px] font-semibold">Thanh toán lại</button>
                                            ) : canOpenPaymentQr(booking) && (
                                                <button type="button" onClick={() => openPaymentModal(booking.bookingId)} className="rounded-lg border border-[#DDE5ED] px-2.5 py-1.5 text-[10px] font-semibold">Thanh toán ngay</button>
                                            )}
                                            {status === "pending" && <button type="button" onClick={() => handleCancelBooking(booking.bookingId)} className="rounded-lg border border-[#DDE5ED] px-2.5 py-1.5 text-[10px] font-semibold">Hủy đơn</button>}
                                            {status === "waiting_confirmation" && <button type="button" onClick={() => handleConfirmCompletion(booking.bookingId)} className="rounded-lg border border-[#DDE5ED] px-2.5 py-1.5 text-[10px] font-semibold">Xác nhận hoàn thành</button>}
                                            {status === "completed" && !booking.isRated && <button type="button" className="rounded-lg border border-[#DDE5ED] px-2.5 py-1.5 text-[10px] font-semibold">Đánh giá</button>}
                                            {canComplain(booking) && <button type="button" onClick={() => {if (booking.hasComplaint === true) {setSelectedComplaintId(booking.complaintId);setShowComplaintDetailModal(true);} else {setSelectedComplaintBooking(booking);setShowComplaintModal(true);}}} className="rounded-lg border border-[#DDE5ED] px-2.5 py-1.5 text-[10px] font-semibold">{booking.hasComplaint ? "Xem khiếu nại" : "Khiếu nại"}</button>}
                                            {(["completed", "cancelled", "boom"].includes(status)) && <button type="button" className="rounded-lg border border-[#DDE5ED] px-2.5 py-1.5 text-[10px] font-semibold">Đặt lại</button>}
                                            <button type="button" onClick={() => navigate(`/user/booking-detail/${booking.bookingId}`)} className="rounded-lg bg-[#2F416D] px-3 py-1.5 text-[10px] font-semibold text-white">Xem đơn</button>
                                        </div>
                                    </div>
                                )}
                            </div>
                        );
                    })}
                </div>
                <div className={`fixed inset-0 z-[70] flex items-end bg-black/35 lg:static lg:z-auto lg:block lg:min-h-0 lg:min-w-0 lg:bg-transparent ${activeBooking ? "" : "pointer-events-none opacity-0 lg:pointer-events-auto lg:opacity-100"}`}>
                    <div className="absolute inset-0 lg:hidden" onClick={() => setSelectedBooking(null)} />
                    {loading ? (
                        <BookingDetailSkeleton />
                    ) : activeBooking ? (
                        <BookingDetail booking={activeBooking} onClose={() => setSelectedBooking(null)} onViewDetail={() => navigate(`/user/booking-detail/${activeBooking.bookingId}`)} />
                    ) : (
                        <div className="hidden h-full min-h-[320px] items-center justify-center rounded-[17px] border border-[#DCE5F1] bg-white text-center shadow-[0_4px_18px_rgba(47,65,109,0.045)] lg:flex">
                            <div><FileText size={26} className="mx-auto mb-3 text-[#94A2B2]" /><h3 className="text-[13px] font-semibold">Xem chi tiết đơn</h3><p className="mt-1 text-[11px] text-[#8693A5]">Chọn một đơn ở danh sách bên trái</p></div>
                        </div>
                    )}
                </div>
            </main>
            <style>{`
                @keyframes booking-history-shimmer {
                    0% { background-position: 200% 0; }
                    100% { background-position: -200% 0; }
                }
                .booking-history-shimmer {
                    background-image: linear-gradient(
                        100deg,
                        #E9EEF5 20%,
                        #F8FAFD 45%,
                        #E9EEF5 70%
                    );
                    background-size: 200% 100%;
                    animation: booking-history-shimmer 1.6s linear infinite;
                }
                @media (prefers-reduced-motion: reduce) {
                    .booking-history-shimmer { animation: none; }
                }
            `}</style>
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

function BookingDetail({ booking, onClose, onViewDetail }) {
    const {date,time} = formatScheduledTime(booking.scheduledTime);
    const status = normalizeStatus(booking.status);
    const statusCfg = getStatusConfig(status);
    const paymentCfg = getPaymentStatusConfig(booking.paymentStatus);
    const priceInfo = getBookingPriceInfo(booking);
    const isScheduled = String(booking.bookingType || "INSTANT").toUpperCase() === "SCHEDULED";
    const proofImages = booking.proofImageUrls?.length
        ? booking.proofImageUrls
        : booking.completionImageUrl ? [booking.completionImageUrl] : [];
    return (
        <div className="relative z-10 flex max-h-[90dvh] w-full flex-col overflow-hidden rounded-t-2xl border border-[#DCE5F1] bg-white shadow-xl lg:h-full lg:max-h-none lg:rounded-[17px] lg:shadow-[0_4px_18px_rgba(47,65,109,0.045)]">
            <div className="flex shrink-0 items-center justify-between gap-2 border-b border-[#EDF0F4] px-3.5 py-3.5">
                <div><h2 className="text-[15px] font-bold">Chi tiết đơn #{booking.bookingId}</h2></div>
                <div className="flex items-center gap-2">
                    <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-[#DDE5EC] bg-[#F3F5F8] px-2 py-1 text-[9px] font-semibold">
                        {isScheduled ? <CalendarDays size={12}/> : <Zap size={12}/>}{isScheduled ? "Đặt lịch hẹn" : "Đặt ngay"}
                    </span>
                    <button type="button" onClick={onClose} className="rounded-lg p-1 text-[#8392A4] lg:hidden"><X size={18}/></button>
                </div>
            </div>
            <div className="min-h-0 flex-1 overflow-y-auto px-3.5 py-3 scrollbar-thin">
                {/* Trạng thái chỉ dùng một tag, không dùng timeline. */}
                <div className="mb-3 flex items-center justify-between gap-2">
                    <span className="text-[12px] text-[#728197]">Trạng thái đơn</span>
                    <span className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[11px] font-semibold ${statusCfg.bg}`}>
                        <span className={`h-1.5 w-1.5 rounded-full ${statusCfg.dotBg}`} />{statusCfg.label}
                    </span>
                </div>
                <div className="flex min-w-0 items-center gap-2.5 rounded-xl bg-[#F4F6F9] p-2.5">
                    {booking.providerAvatar ? (
                        <img src={resolveApiUrl(booking.providerAvatar)} alt={booking.providerName || "Nhà cung cấp"} className="h-14 w-14 shrink-0 rounded-xl object-cover" />
                    ) : <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl bg-[#E5E9EF] text-lg font-semibold">{booking.providerName?.charAt(0) || "?"}</div>}
                    <div className="min-w-0"><h3 className="truncate text-[12px] font-bold">{booking.serviceName || "Dịch vụ"}</h3><p className="truncate text-[12px] text-[#687A90]">{booking.providerName || "Nhà cung cấp"}</p>{booking.packageName && <p className="mt-1 truncate text-[11px] text-[#687A90]">{booking.packageName}</p>}</div>
                </div>
                <div className="mt-3 divide-y divide-[#E8EDF2] text-[11px]">
                    <div className="flex items-start justify-between gap-3 py-2.5"><span className="flex shrink-0 items-center gap-2 text-[#718198]"><CalendarDays size={15}/>Thời gian</span><span className="text-right font-semibold">{isScheduled ? `${time} · ${date}` : "Đặt ngay"}</span></div>
                    {booking.serviceAddress && <div className="flex items-start justify-between gap-3 py-2.5"><span className="flex shrink-0 items-center gap-2 text-[#718198]"><MapPin size={15}/>Địa điểm</span><span className="max-w-[65%] text-right font-medium">{booking.serviceAddress}</span></div>}
                    <div className="flex items-start justify-between gap-3 py-2.5"><span className="flex shrink-0 items-center gap-2 text-[#718198]"><CreditCard size={15}/>Thanh toán</span><span className="text-right font-semibold">{paymentCfg?.label || booking.paymentStatus || "Chưa cập nhật"} {booking.paymentMethod ? `· ${booking.paymentMethod}` : ""}</span></div>
                    {priceInfo.hasDiscount && <div className="flex items-center justify-between gap-3 py-2.5"><span className="text-[#718198]">Ưu đãi</span><span className="font-semibold">-{formatVND(priceInfo.discountAmount)}</span></div>}
                    <div className="flex items-center justify-between gap-3 py-2.5"><span className="font-medium text-[#718198]">Tổng tiền</span><span className="text-[15px] font-bold">{formatVND(priceInfo.totalPrice)}</span></div>
                </div>
                {booking.note && <div className="mt-3 rounded-xl border border-[#E6EAF0] bg-[#F8F9FB] p-3 text-[11px]"><b>Ghi chú:</b> {booking.note}</div>}
                {status === "boom" && <div className="mt-3 rounded-xl border border-[#E6EAF0] bg-[#F8F9FB] p-3 text-[11px]">Đơn đã kết thúc vì khách không tiếp nhận dịch vụ.{booking.noShowResult ? ` Kết quả: ${booking.noShowResult}.` : ""}</div>}
                {proofImages.length > 0 && <div className="mt-4"><h4 className="mb-2 text-[12px] font-semibold">Ảnh nghiệm thu</h4><div className="grid grid-cols-2 gap-2">{proofImages.map((img,index) => <img key={index} src={resolveApiUrl(img)} alt={`Ảnh nghiệm thu ${index+1}`} className="max-h-36 w-full rounded-lg border border-[#E6EAF0] object-cover"/>)}</div></div>}
            </div>
            <div className="shrink-0 border-t border-[#EDF0F4] bg-white p-3.5"><button type="button" onClick={onViewDetail} className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#2F416D] py-3 text-[12px] font-semibold text-white hover:bg-[#25365C]"><FileText size={16}/>Xem chi tiết đơn<ChevronRight size={16}/></button></div>
        </div>
    );
}
