import {
    CalendarDays,
    Check,
    Clock,
    ImageOff,
    MapPin,
    MessageSquare,
    Package,
    Phone,
    RefreshCcw,
    Search,
    Tag,
    Timer,
    UserCheck,
    UserRound,
    X,
    XCircle,
    ZoomIn
} from "lucide-react";

import { useEffect, useState } from "react";

import { useNavigate } from "react-router-dom";

import {
    assignStaffToBooking,
    checkEmployeeScheduleConflict,
    confirmBooking,
    getProviderBookings,
    providerCancelBooking,
    rejectBooking,
} from "../../api/BookingApi";
import { API_BASE_URL } from "../../api/apiClient";
import {
    getProviderEmployees,
    getProviderProfile,
    getEmployeeScheduledAvailability,
} from "../../api/ProviderApi";
import { useAuth } from "../../context/AuthContext";

const PROCESSING_STATUSES = [
    "CONFIRMED",
    "ON_THE_WAY",
    "ARRIVAL_CONFIRMING",
    "ARRIVED",
    "IN_PROGRESS",
    "COMPLETION_CONFIRMING",
];
const REJECTED_STATUSES = ["REJECTED", "CANCELLED",];

const STATUS_MAP = {
    PENDING: {
        label: "Chờ xác nhận",
        style: "bg-orange-50 text-orange-500 border border-orange-100"
    },
    CONFIRMED: {
        label: "Đã xác nhận",
        style: "bg-blue-50 text-blue-600 border border-blue-100"
    },
    ON_THE_WAY: {
        label: "Nhân viên đang đến",
        style: "bg-blue-50 text-blue-600 border border-blue-100"
    },
    ARRIVAL_CONFIRMING: {
        label: "Chờ xác nhận đến nơi",
        style: "bg-blue-50 text-blue-600 border border-blue-100"
    },
    ARRIVED: {
        label: "Đã tới nơi",
        style: "bg-blue-50 text-blue-600 border border-blue-100"
    },
    IN_PROGRESS: {
        label: "Đang thực hiện",
        style: "bg-indigo-50 text-indigo-600 border border-indigo-100"
    },
    COMPLETION_CONFIRMING: {
        label: "Chờ khách xác nhận",
        style: "bg-yellow-50 text-yellow-600 border border-yellow-100"
    },
    COMPLETED: {
        label: "Hoàn thành",
        style: "bg-green-50 text-green-600 border border-green-100"
    },
    REJECTED: {
        label: "Đã từ chối",
        style: "bg-red-50 text-red-500 border border-red-100"
    },
    CANCELLED: {
        label: "Đã huỷ",
        style: "bg-red-50 text-red-500 border border-red-100"
    },
    BOOM: {
        label: "Khách không tiếp nhận",
        style:
            "bg-rose-50 text-rose-600 border border-rose-200",
    },
};

const TAB_LABELS = [
    { key: "ALL", label: "Tất cả" },
    { key: "PENDING", label: "Chờ xác nhận" },
    { key: "PROCESSING", label: "Đang thực hiện" },
    { key: "COMPLETED", label: "Hoàn thành" },
    { key: "REJECTED_GROUP", label: "Từ chối / Huỷ" },
    { key: "BOOM", label: "Khách không tiếp nhận" },
];

const resolveImageUrl = (path) => {
    if (!path) return "";
    if (path.startsWith("http://") || path.startsWith("https://")) return path;
    return `${API_BASE_URL}${path.startsWith("/") ? "" : "/"}${path}`;
};

const formatMoney = (value) => {
    if (value === null || value === undefined) return "0đ";
    return Number(value).toLocaleString("vi-VN") + "đ";
};

const formatDateTime = (value) => {
    if (!value) return "Chưa có lịch";
    return new Date(value).toLocaleString("vi-VN", {
        hour: "2-digit",
        minute: "2-digit",
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
    });
};
const getPaymentMethodLabel = (
    paymentMethod
) => {
    const normalized =
        String(
            paymentMethod || ""
        )
            .trim()
            .toUpperCase();

    switch (normalized) {
        case "CASH":
            return "Thanh toán khi hoàn thành";

        case "SEPAY":
            return "Chuyển khoản ngân hàng qua SePay";

        default:
            return "Chưa xác định";
    }
};

const toSafeNumber = (value) => {
    const number = Number(value);

    return Number.isFinite(number)
        ? number
        : 0;
};

const getBookingPriceInfo = (booking) => {
    const originalPrice =
        toSafeNumber(
            booking?.basePrice
        );

    const discountAmount =
        toSafeNumber(
            booking?.discountAmount
        );

    const finalPrice =
        toSafeNumber(
            booking?.finalPrice
        );

    const extraFee =
        toSafeNumber(
            booking?.extraFee
        );

    /*
     * totalPrice là tổng tiền snapshot
     * do Booking Service trả về.
     *
     * Frontend chỉ hiển thị,
     * không tự cộng lại để tránh sai dữ liệu.
     */
    const totalPrice =
        toSafeNumber(
            booking?.totalPrice
        );

    const hasDiscount =
        booking?.hasDiscount === true
        && discountAmount > 0;

    return {
        originalPrice,
        discountAmount,
        finalPrice,
        extraFee,
        totalPrice,
        hasDiscount,
    };
};

const mapBookingToOrder = (booking) => {
    const priceInfo =
        getBookingPriceInfo(booking);

    return {
        booking_id: booking.bookingId,
        booking_type: booking.bookingType || "INSTANT",
        scheduled_time: booking.scheduledTime,

        customer_name:
            booking.customerName
            || "Chưa có tên khách",

        customer_phone:
            booking.customerPhone
            || "Chưa có SĐT",

        scheduled_at:
            formatDateTime(
                booking.scheduledTime
            ),

        booked_at:
            formatDateTime(
                booking.createdAt
            ),

        status: booking.status,

        proofImages:
            booking.proofImageUrls?.length
                ? booking.proofImageUrls.map(
                    resolveImageUrl
                )
                : booking.completionImageUrl
                    ? [
                        resolveImageUrl(
                            booking.completionImageUrl
                        ),
                    ]
                    : [],

        assigned_staff:
            booking.staffName
                ? {
                    employeeId:
                        booking.employeeId,

                    staffUserId:
                        booking.staffUserId,

                    name:
                        booking.staffName,

                    phone:
                        booking.staffPhone
                        || "Chưa có SĐT",
                }
                : null,

        customer_note:
            booking.note || "",

        original_price:
            priceInfo.originalPrice,

        has_discount:
            priceInfo.hasDiscount,

        discount_scope:
            booking.discountScope,

        discount_type:
            booking.discountType,

        discount_value:
            booking.discountValue,

        discount_amount:
            priceInfo.discountAmount,

        final_price:
            priceInfo.finalPrice,

        extra_fee:
            priceInfo.extraFee,

        total_price:
            priceInfo.totalPrice,

        paymentMethod:
            booking.paymentMethod,

        customer_reputation_score:
            booking.customerReputationScore
            ?? null,

        customer_cod_allowed:
            booking.customerCodAllowed
            ?? null,

        customer_booking_blocked:
            booking.customerBookingBlocked
            === true,

        service: {
            name:
                booking.serviceName
                || "Dịch vụ",

            category:
                booking.serviceCategoryName
                || "Dịch vụ",

            image_url:
                resolveImageUrl(
                    booking.serviceImage
                ),
        },

        package: {
            name:
                booking.packageName
                || "Gói dịch vụ",

            duration_minutes:
                booking.durationMinutes
                || "--",

            unit: "lần",
        },
    };
};
export default function OrderConfirmation() {
    const navigate = useNavigate();
    const { user } = useAuth();
    const [orders, setOrders] = useState([]);
    const [selectedOrder, setSelectedOrder] = useState(null);
    
    const [providerId, setProviderId] = useState(null);
    const [assigningOrder, setAssigningOrder] = useState(null);
    const [employees, setEmployees] = useState([]);
    const [loadingEmployees, setLoadingEmployees] = useState(false);
    const [scheduledAvailability, setScheduledAvailability] = useState({});
    const [loadingScheduledAvailability, setLoadingScheduledAvailability] = useState(false);
    const [activeTab, setActiveTab] = useState("ALL");

    useEffect(() => {
        if (
            user?.authId
            || localStorage.getItem("authId")
        ) {
            loadBookings();
        }
    }, [user?.authId]);

    const loadBookings = async () => {
        try {
            const authId =
                user?.authId
                || localStorage.getItem("authId");

            if (!authId) return;

            const profile =
                await getProviderProfile(authId);

            setProviderId(profile.profileId);

            const data =
                await getProviderBookings(
                    profile.profileId
                );

            console.table(
                data.map((booking) => ({
                    bookingId:
                        booking.bookingId,

                    basePrice:
                        booking.basePrice,

                    hasDiscount:
                        booking.hasDiscount,

                    discountAmount:
                        booking.discountAmount,

                    finalPrice:
                        booking.finalPrice,

                    extraFee:
                        booking.extraFee,

                    totalPrice:
                        booking.totalPrice,
                }))
            );

            const mappedOrders =
                data.map(mapBookingToOrder);

            setOrders(mappedOrders);

            setSelectedOrder((previous) => {
                if (!previous) {
                    return mappedOrders[0] || null;
                }

                return mappedOrders.find(
                    (order) =>
                        Number(order.booking_id)
                        === Number(previous.booking_id)
                ) || mappedOrders[0] || null;
            });

        } catch (error) {
            console.error(
                "LOAD BOOKING ERROR",
                error
            );
        }
    };

    const loadEmployees = async () => {
        try {
            setLoadingEmployees(true);

            const authId =
                user?.authId
                || localStorage.getItem("authId");

            if (!authId) return;

            const data =
                await getProviderEmployees(authId);

            setEmployees(data || []);

        } catch (error) {
            console.error(
                "LOAD EMPLOYEES ERROR",
                error
            );

            setEmployees([]);

        } finally {
            setLoadingEmployees(false);
        }
    };

    const filteredOrders = orders.filter((order) => {
        if (activeTab === "ALL") {
            return true;
        }

        if (activeTab === "PROCESSING") {
            return PROCESSING_STATUSES.includes(
                order.status
            );
        }

        if (activeTab === "REJECTED_GROUP") {
            return REJECTED_STATUSES.includes(
                order.status
            );
        }

        return order.status === activeTab;
    });

    const getCount = (key) => {
        if (key === "ALL") {
            return orders.length;
        }

        if (key === "PROCESSING") {
            return orders.filter(
                (order) =>
                    PROCESSING_STATUSES.includes(
                        order.status
                    )
            ).length;
        }

        if (key === "REJECTED_GROUP") {
            return orders.filter(
                (order) =>
                    REJECTED_STATUSES.includes(
                        order.status
                    )
            ).length;
        }

        return orders.filter(
            (order) => order.status === key
        ).length;
    };

    useEffect(() => {
        if (!selectedOrder) return;

        const stillExists =
            filteredOrders.find(
                (order) =>
                    Number(order.booking_id)
                    === Number(
                        selectedOrder.booking_id
                    )
            );

        setSelectedOrder(
            stillExists || null
        );
    }, [activeTab, orders]);

    
    const handleOpenAssign = async () => {
        if (!selectedOrder?.booking_id) return;

        setScheduledAvailability({});
        setAssigningOrder(selectedOrder);

        await loadEmployees();
    };

    
    useEffect(() => {
        if (!assigningOrder || assigningOrder.booking_type !== "SCHEDULED") {
            setLoadingScheduledAvailability(false);
            return;
        }

        if (loadingEmployees || !providerId) return;

        if (!assigningOrder.scheduled_time || employees.length === 0) {
            setScheduledAvailability({});
            setLoadingScheduledAvailability(false);
            return;
        }

        let cancelled = false;

        const checkAvailability = async () => {
            setLoadingScheduledAvailability(true);

            const results = await Promise.all(
                employees.map(async (staff) => {
                    try {
                        const [availabilityResult, hasConflict] = await Promise.all([
                            getEmployeeScheduledAvailability(
                                providerId,
                                staff.employeeId,
                                assigningOrder.scheduled_time,
                                Number(assigningOrder.package.duration_minutes)
                            ),
                            checkEmployeeScheduleConflict(
                                staff.employeeId,
                                assigningOrder.scheduled_time,
                                Number(assigningOrder.package.duration_minutes)
                            ),
                        ]);

                        return [
                            staff.employeeId,
                            {
                                ...availabilityResult,
                                hasConflict: hasConflict === true,
                                assignable:
                                    availabilityResult.assignable === true &&
                                    hasConflict === false,
                            },
                        ];
                    } catch (error) {
                        console.error("CHECK SCHEDULED AVAILABILITY ERROR", error);
                        return [
                            staff.employeeId,
                            {
                                assignable: false,
                                hasConflict: false,
                                checkFailed: true,
                                workStatus: "UNKNOWN",
                            },
                        ];
                    }
                })
            );

            if (!cancelled) {
                setScheduledAvailability(Object.fromEntries(results));
                setLoadingScheduledAvailability(false);
            }
        };

        checkAvailability();

        return () => {
            cancelled = true;
        };
    }, [assigningOrder, employees, loadingEmployees, providerId]);



    const handleAssignStaff = async (bookingId, staff) => {
        try {
            // Lấy trạng thái đơn hiện tại
            const currentOrder = orders.find(
                (order) =>
                    Number(order.booking_id) === Number(bookingId)
            );

            if (!currentOrder) {
                alert("Không tìm thấy thông tin đơn hàng.");
                return;
            }

            // Đơn mới cần được xác nhận trước khi phân công
            if (currentOrder.status === "PENDING") {
                await confirmBooking(bookingId);
            } else if (currentOrder.status !== "CONFIRMED") {
                alert("Đơn hàng không ở trạng thái có thể phân công.");
                return;
            }

            // Sau khi xác nhận, tiến hành phân công nhân viên
            await assignStaffToBooking(bookingId, {
                employeeId: staff.employeeId,
                staffUserId: staff.userId,
                staffName: staff.name,
                staffPhone: staff.phone,
            });

            setAssigningOrder(null);
            setActiveTab("PROCESSING");

            await loadBookings();

            alert("Nhận và phân công nhân viên thành công");

        } catch (error) {
            console.error("CONFIRM / ASSIGN STAFF ERROR", error);

            // Cập nhật trạng thái để tránh giao diện hiển thị dữ liệu cũ
            await loadBookings();

            alert(
                error.response?.data?.message ||
                "Không thể nhận hoặc phân công nhân viên."
            );
        }
    };

    const handleReject = async () => {
        if (!selectedOrder?.booking_id) {
            return;
        }

        try {
            await rejectBooking(
                selectedOrder.booking_id
            );

            setActiveTab("REJECTED_GROUP");

            await loadBookings();

            alert("Đã từ chối đơn thành công");

        } catch (error) {
            console.error(
                "REJECT BOOKING ERROR",
                error
            );

            alert(
                error.response?.data?.message
                || "Không thể từ chối đơn"
            );
        }
    };

    const handleProviderCancel = async () => {
        if (!selectedOrder?.booking_id) {
            return;
        }

        const reason = window.prompt(
            "Nhập lý do hủy lịch hẹn (khách sẽ nhận được thông báo):"
        );

        if (reason === null) {
            return;
        }

        if (!reason.trim()) {
            alert("Vui lòng nhập lý do hủy.");
            return;
        }

        try {
            await providerCancelBooking(
                selectedOrder.booking_id,
                reason.trim()
            );

            setActiveTab("REJECTED_GROUP");

            await loadBookings();

            alert("Đã hủy lịch hẹn");

        } catch (error) {
            console.error(
                "PROVIDER CANCEL ERROR",
                error
            );

            alert(
                error.response?.data?.message
                || "Không thể hủy lịch hẹn"
            );
        }
    };

    const getInitials = (name) =>
        name
            ? name
                .split(" ")
                .pop()
                .charAt(0)
                .toUpperCase()
            : "?";

    return (
        <div className="mx-auto w-full max-w-[1440px] px-4 pb-5 pt-3 xl:px-5 bg-slate-50 h-[640px] flex flex-col overflow-hidden border border-sky/40 shadow-sm relative rounded-[14px]">
            <div className="flex items-center justify-between gap-3 pb-3 shrink-0">
                <div>
                    <h1 className="text-[18px] font-bold text-navy">
                        Quản lý đơn tập thể
                    </h1>

                    <p className="text-[11px] text-teal">
                        Nhận đơn, phân công nhân viên và theo dõi tiến độ thực hiện.
                    </p>
                </div>

                <button
                    onClick={loadBookings}
                    className="flex h-8 items-center gap-1.5 px-3 rounded-lg border border-sky bg-white text-navy text-[10px] font-semibold hover:bg-beige transition shadow-sm"
                >
                    <RefreshCcw size={14} />
                    Làm mới
                </button>
            </div>

            <section className="bg-white border border-sky rounded-[14px] flex shadow-sm overflow-hidden shrink-0 mb-3.5">
                {TAB_LABELS.map(({ key, label }) => (
                    <button
                        key={key}
                        onClick={() => setActiveTab(key)}
                        className={`flex-1 text-center py-2.5 text-[10px] font-semibold transition-all border-b-2 ${activeTab === key
                            ? "text-navy border-navy bg-slate-50/50"
                            : "text-teal border-transparent bg-white hover:text-navy"
                            }`}
                    >
                        {label}{" "}
                        <span className="text-[10px] opacity-60">
                            ({getCount(key)})
                        </span>
                    </button>
                ))}
            </section>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-3.5 flex-1 min-h-0 overflow-hidden">
                <section className="lg:col-span-5 space-y-2.5 overflow-y-auto h-full pr-1 scrollbar-thin">
                    {filteredOrders.length === 0 ? (
                        <div className="bg-white border border-sky rounded-xl p-8 text-center text-teal text-xs">
                            Không tìm thấy đơn hàng nào.
                        </div>
                    ) : (
                        filteredOrders.map((order) => {
                            const isSelected =
                                selectedOrder?.booking_id
                                === order.booking_id;

                            return (
                                <div
                                    key={order.booking_id}
                                    onClick={() =>
                                        setSelectedOrder(order)
                                    }
                                    className={`border rounded-[14px] shadow-xs overflow-hidden flex flex-col cursor-pointer transition-all duration-150 ${isSelected
                                        ? "bg-sky/20 border-sky/30 translate-x-0.5"
                                        : "bg-white border-sky/70 hover:border-teal/50"
                                        }`}
                                >
                                    <div className="px-3 py-1.5 border-b flex items-center justify-between gap-2 text-[10px] bg-slate-50/80 border-sky/40">
                                        <div className="flex items-center gap-2 min-w-0">
                                            <span className="font-bold text-navy whitespace-nowrap">
                                                #SO{order.booking_id}
                                            </span>

                                            <span
                                                className={`rounded-md border px-1.5 py-0.5 text-[9px] font-semibold whitespace-nowrap ${
                                                    order.booking_type === "SCHEDULED"
                                                        ? "border-violet-200 bg-violet-50 text-violet-600"
                                                        : "border-sky-200 bg-sky-50 text-sky-700"
                                                }`}
                                            >
                                                {order.booking_type === "SCHEDULED"
                                                    ? "Đặt lịch trước"
                                                    : "Đặt ngay"}
                                            </span>
                                        </div>

                                        <StatusBadge status={order.status} />
                                    </div>

                                    <div className="p-2.5 flex gap-2.5 items-center">
                                        <img
                                            src={order.service.image_url}
                                            alt={order.service.name}
                                            className="w-11 h-11 rounded object-cover border border-sky/40 bg-slate-100 shrink-0"
                                        />

                                        <div className="flex-1 min-w-0 space-y-0.5">
                                            <h4 className="font-bold text-navy text-xs truncate leading-tight">
                                                {order.service.name}
                                            </h4>

                                            <p className="text-[10px] text-teal/80 truncate flex items-center gap-1">
                                                <Package size={10} />
                                                {order.package.name}
                                            </p>

                                            <p className="text-[10px] text-teal/60 truncate flex items-center gap-1">
                                                <Clock size={10} />
                                                {order.scheduled_at}
                                            </p>

                                            {order.assigned_staff && (
                                                <p className="text-[10px] text-blue-600 truncate font-semibold">
                                                    NV:{" "}
                                                    {order.assigned_staff.name}
                                                </p>
                                            )}
                                        </div>
                                    </div>

                                    <div className="px-3 py-1.5 border-t flex items-center justify-between gap-3 text-[11px] bg-slate-50/10 border-sky/20">
                                        <span className="text-teal/70 text-[12px]">
                                            Tổng thu:
                                        </span>

                                        <div className="flex items-baseline gap-1.5">
                                            {order.has_discount && (
                                                <span className="text-[10px] font-semibold text-slate-400 line-through">
                                                    {formatMoney(
                                                        order.original_price
                                                    )}
                                                </span>
                                            )}

                                            <span className="font-bold text-base text-red-500">
                                                {formatMoney(
                                                    order.total_price
                                                )}
                                            </span>
                                        </div>
                                    </div>
                                </div>
                            );
                        })
                    )}
                </section>

                <section className="lg:col-span-7 bg-white border border-sky rounded-[14px] shadow-sm h-full overflow-hidden flex flex-col">
                    {selectedOrder ? (
                        <OrderDetailPane
                            order={selectedOrder}
                            onConfirmClick={handleOpenAssign}
                            onReject={handleReject}
                            onProviderCancel={handleProviderCancel}
                            getInitials={getInitials}
                            onTrackLocation={() =>
                                navigate(
                                    `/provider/live-map/${selectedOrder.booking_id}`,
                                    {
                                        state: {
                                            staffName:
                                                selectedOrder.assigned_staff?.name ||
                                                "Nhân viên",
                                        },
                                    }
                                )
                            }
                        />
                    ) : (
                        <div className="m-auto flex flex-col items-center justify-center text-center p-8 max-w-sm">
                            <div className="w-14 h-14 rounded-full bg-slate-50 border border-sky/60 flex items-center justify-center text-teal shadow-xs mb-3">
                                <UserRound
                                    size={24}
                                    className="opacity-60 text-navy"
                                />
                            </div>

                            <h3 className="text-xs font-bold text-navy mb-1">
                                Chưa chọn đơn hàng
                            </h3>

                            <p className="text-[11px] text-teal/70 leading-normal">
                                Nhấp chọn một đơn hàng bên trái để xem chi tiết.
                            </p>
                        </div>
                    )}
                </section>
            </div>

            {assigningOrder && (
                <AssignStaffModal
                    order={assigningOrder}
                    employees={employees}
                    loadingEmployees={loadingEmployees}
                    scheduledAvailability={scheduledAvailability}
                    loadingScheduledAvailability={loadingScheduledAvailability}
                    onClose={() =>
                        setAssigningOrder(null)
                    }
                    onSelectStaff={(staff) =>
                        handleAssignStaff(
                            assigningOrder.booking_id,
                            staff
                        )
                    }
                />
            )}
        </div>
    );
}
function OrderDetailPane({ order, onConfirmClick, onReject, onProviderCancel, getInitials, onTrackLocation }) {
    const [previewImage, setPreviewImage] = useState(null);
    const isRejected = REJECTED_STATUSES.includes(order.status);

    const getProgressText = (status) => {
        switch (status) {
            case "ON_THE_WAY":
                return "Nhân viên đang di chuyển đến khách hàng.";

            case "ARRIVAL_CONFIRMING":
                return "Nhân viên đã đến nơi, đang chờ khách xác nhận.";

            case "ARRIVED":
                return "Nhân viên đã đến và sẵn sàng thực hiện dịch vụ.";

            case "IN_PROGRESS":
                return "Nhân viên đang thực hiện dịch vụ.";

            case "COMPLETION_CONFIRMING":
                return "Đang chờ khách hàng xác nhận hoàn thành.";

            case "COMPLETED":
                return "Dịch vụ đã hoàn thành.";

            default:
                return null;
        }
    };

    return (
        <>
            <div className="flex flex-col h-full text-xs overflow-hidden">
                <div className="px-4 py-3 border-b border-sky bg-[#EEF5FB] shrink-0 flex justify-between items-center">
                    <div>
                        <h2 className="text-[13px] font-bold text-navy">Chi tiết đơn #SO{order.booking_id}</h2>
                        <p className="text-[10px] text-teal">Đặt lúc: {order.booked_at}</p>
                    </div>
                    <StatusBadge status={order.status} />
                </div>

                <div className="p-3 flex-1 flex flex-col gap-2.5 overflow-y-auto">
                    <div className="relative h-16 w-full rounded-lg overflow-hidden border border-sky/50 shadow-xs shrink-0">
                        <img src={order.service.image_url} alt={order.service.name} className="w-full h-full object-cover" />
                        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/40 to-transparent flex items-center p-2.5">
                            <div>
                                <p className="text-white/80 text-[9px] mb-0.5">{order.service.category}</p>
                                <h3 className="text-white font-bold text-xs truncate drop-shadow-xs">{order.service.name}</h3>
                            </div>
                        </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 shrink-0">
                        <InfoCard title="Khách hàng">
                            <div className="flex items-center gap-2 mb-1">
                                <div className="w-5 h-5 rounded-full bg-navy text-white font-bold flex items-center justify-center text-[9px] shrink-0">
                                    {getInitials(order.customer_name)}
                                </div>
                                <p className="font-bold text-navy text-[11px] truncate">{order.customer_name}</p>
                            </div>
                            <InfoLine icon={Phone} label="SĐT" value={order.customer_phone} />
                            <div className="mt-1.5 flex items-center justify-between rounded border border-sky/40 bg-slate-50 px-2 py-1">
                                <span className="text-[10px] text-teal">
                                    Điểm uy tín
                                </span>

                                <span
                                    className={`text-[11px] font-bold ${order.customer_reputation_score >= 70
                                        ? "text-emerald-600"
                                        : order.customer_reputation_score >= 50
                                            ? "text-amber-600"
                                            : "text-red-600"
                                        }`}
                                >
                                    {order.customer_reputation_score ?? "--"}/100
                                </span>
                            </div>
                        </InfoCard >

                        <InfoCard title={order.assigned_staff ? "Nhân viên phụ trách" : "Lịch thực hiện"}>
                            {order.assigned_staff ? (
                                <div className="space-y-1">
                                    <p className="font-bold text-teal text-[11px] truncate">
                                        {order.assigned_staff.name}
                                    </p>
                                    <InfoLine icon={Phone} label="SĐT NV" value={order.assigned_staff.phone} />
                                </div>
                            ) : (
                                <div className="space-y-1">
                                    <InfoLine icon={CalendarDays} label="Hẹn lúc" value={order.scheduled_at} />
                                    <InfoLine icon={Timer} label="Thời lượng" value={`${order.package.duration_minutes} phút`} />
                                </div>
                            )}
                        </InfoCard>
                    </div >

                    <InfoCard title="Thông tin gói dịch vụ">
                        <div className="grid grid-cols-2 gap-x-3 gap-y-0.5">
                            <InfoLine
                                icon={Package}
                                label="Tên gói"
                                value={order.package.name}
                            />

                            <InfoLine
                                icon={Tag}
                                label="Danh mục"
                                value={order.service.category}
                            />

                            <InfoLine
                                icon={Timer}
                                label="Thời lượng"
                                value={
                                    `${order.package.duration_minutes}m / `
                                    + order.package.unit
                                }
                            />

                            <InfoLine
                                icon={Tag}
                                label="Giá gốc"
                                value={formatMoney(
                                    order.original_price
                                )}
                            />
                        </div>

                        {order.has_discount && (
                            <div className="mt-2 rounded border border-rose-200 bg-rose-50 px-2 py-1.5 text-[10px]">
                                <div className="flex items-center justify-between gap-3">
                                    <span className="text-rose-600">
                                        Loại ưu đãi
                                    </span>

                                    <span className="font-bold text-rose-700">
                                        {order.discount_type ===
                                            "PERCENT"
                                            ? `Giảm ${Number(
                                                order.discount_value
                                                ?? 0
                                            ).toLocaleString(
                                                "vi-VN"
                                            )}%`
                                            : order.discount_type ===
                                                "FIXED_AMOUNT"
                                                ? "Giảm theo số tiền"
                                                : "Ưu đãi từ nhà cung cấp"}
                                    </span>
                                </div>

                                <div className="mt-1 flex items-center justify-between gap-3">
                                    <span className="text-rose-600">
                                        Số tiền giảm
                                    </span>

                                    <span className="font-bold text-rose-700">
                                        -{formatMoney(
                                            order.discount_amount
                                        )}
                                    </span>
                                </div>

                                <div className="mt-1 flex items-center justify-between gap-3 border-t border-rose-200 pt-1">
                                    <span className="text-rose-600">
                                        Giá sau ưu đãi
                                    </span>

                                    <span className="font-black text-rose-700">
                                        {formatMoney(
                                            order.final_price
                                        )}
                                    </span>
                                </div>
                            </div>
                        )}
                    </InfoCard>

                    <InfoCard title="Ghi chú của khách">
                        <div className="flex items-center gap-1.5">
                            <MessageSquare size={11} className="text-teal shrink-0" />
                            <p className="text-[11px] text-navy truncate flex-1">
                                {order.customer_note?.trim()
                                    ? order.customer_note
                                    : <span className="text-teal/40 italic">Không có ghi chú.</span>}
                            </p>
                        </div>
                    </InfoCard>

                    <InfoCard title="Ảnh nghiệm thu">
                        {order.proofImages?.length > 0 ? (
                            <div className="flex flex-wrap gap-1.5">
                                {order.proofImages.map((src, index) => (
                                    <button
                                        key={index}
                                        type="button"
                                        onClick={() => setPreviewImage(src)}
                                        className="relative w-14 h-14 rounded overflow-hidden border border-sky bg-slate-50 group"
                                    >
                                        <img src={src} alt={`Ảnh nghiệm thu ${index + 1}`} className="w-full h-full object-cover" />
                                        <div className="absolute inset-0 bg-black/30 opacity-0 group-hover:opacity-100 transition flex items-center justify-center">
                                            <ZoomIn size={13} className="text-white" />
                                        </div>
                                    </button>
                                ))}
                            </div>
                        ) : (
                            <div className="flex items-center gap-1.5 text-[10px] text-teal/70">
                                <ImageOff size={12} />
                                Chưa có ảnh nghiệm thu.
                            </div>
                        )}
                    </InfoCard>

                    <div className="shrink-0 rounded-lg border border-sky bg-slate-50 p-2">
                        <div className="flex items-center justify-between gap-3 border-b border-sky/40 pb-1.5">
                            <span className="text-teal">
                                Thanh toán:{" "}
                                <b className="text-navy">
                                    {getPaymentMethodLabel(
                                        order.paymentMethod
                                    )}
                                </b>
                            </span>

                            {order.has_discount && (
                                <span className="rounded border border-rose-200 bg-rose-50 px-1.5 py-0.5 text-[9px] font-bold text-rose-600">
                                    Đã giảm{" "}
                                    {formatMoney(
                                        order.discount_amount
                                    )}
                                </span>
                            )}
                        </div>

                        <div className="mt-1.5 space-y-1 text-[10px]">
                            <div className="flex items-center justify-between gap-3">
                                <span className="text-teal/70">
                                    Giá gốc dịch vụ
                                </span>

                                <span className="font-semibold text-navy">
                                    {formatMoney(
                                        order.original_price
                                    )}
                                </span>
                            </div>

                            {order.has_discount && (
                                <div className="flex items-center justify-between gap-3">
                                    <span className="text-teal/70">
                                        Giảm giá
                                    </span>

                                    <span className="font-bold text-rose-600">
                                        -{formatMoney(
                                            order.discount_amount
                                        )}
                                    </span>
                                </div>
                            )}

                            <div className="flex items-center justify-between gap-3">
                                <span className="text-teal/70">
                                    Giá sau ưu đãi
                                </span>

                                <span className="font-bold text-navy">
                                    {formatMoney(
                                        order.final_price
                                    )}
                                </span>
                            </div>

                            <div className="flex items-center justify-between gap-3">
                                <span className="text-teal/70">
                                    Phí phát sinh
                                </span>

                                <span
                                    className={
                                        order.extra_fee > 0
                                            ? "font-semibold text-orange-600"
                                            : "font-semibold text-emerald-600"
                                    }
                                >
                                    {order.extra_fee > 0
                                        ? `+${formatMoney(
                                            order.extra_fee
                                        )}`
                                        : "0đ"}
                                </span>
                            </div>

                            <div className="flex items-center justify-between gap-3 border-t border-sky/40 pt-1.5">
                                <span className="font-bold text-navy">
                                    Tổng thanh toán
                                </span>

                                <span className="text-sm font-black text-red-500">
                                    {formatMoney(
                                        order.total_price
                                    )}
                                </span>
                            </div>
                        </div>
                    </div>
                </div >

                <div className="p-2 border-t border-sky bg-slate-50/50 shrink-0">
                    {order.status === "PENDING" && (
                        <div className="grid grid-cols-2 gap-2">
                            <button onClick={onReject} className="h-8 rounded-lg border border-red-200 text-red-500 font-semibold hover:bg-red-50 transition flex items-center justify-center gap-1 text-[10px] bg-white">
                                <X size={12} /> Từ chối
                            </button>
                            <button onClick={onConfirmClick} className="h-8 rounded-lg bg-navy text-white font-semibold hover:bg-teal transition flex items-center justify-center gap-1 text-[10px]">
                                <Check size={12} /> Nhận & Phân công
                            </button>
                        </div>
                    )}

                    {order.status === "CONFIRMED" && !order.assigned_staff && (
                        <button
                            onClick={onConfirmClick}
                            className="h-8 w-full rounded-lg bg-navy text-white font-semibold hover:bg-teal transition flex items-center justify-center gap-1 text-[10px]"
                        >
                            <UserCheck size={12} />
                            Phân công nhân viên
                        </button>
                    )}

                    {order.status === "CONFIRMED" && order.booking_type === "SCHEDULED" && (
                        <button
                            onClick={onProviderCancel}
                            className="h-8 w-full mt-2 rounded-lg border border-red-200 text-red-500 font-semibold hover:bg-red-50 transition flex items-center justify-center gap-1 text-[10px] bg-white"
                        >
                            <X size={12} /> Hủy lịch hẹn
                        </button>
                    )}

                    {order.status === "ON_THE_WAY" && (
                        <div className="flex items-center gap-2">
                            <div className="h-8 flex-1 rounded-lg bg-blue-50 text-blue-600 font-semibold flex items-center justify-center text-[10px] border border-blue-100">
                                Nhân viên đang di chuyển đến khách hàng.
                            </div>

                            <button
                                type="button"
                                onClick={onTrackLocation}
                                className="h-8 px-3 rounded-lg bg-navy text-white font-semibold hover:bg-teal transition flex items-center justify-center gap-1.5 text-[10px]"
                            >
                                <MapPin size={12} />
                                Theo dõi vị trí
                            </button>
                        </div>
                    )}

                    {["ARRIVAL_CONFIRMING", "ARRIVED", "IN_PROGRESS", "COMPLETION_CONFIRMING"].includes(order.status) && (
                        <div className="h-7 rounded-lg bg-blue-50 text-blue-600 font-semibold flex items-center justify-center text-[10px] border border-blue-100">
                            {getProgressText(order.status)}
                        </div>
                    )}

                    {order.status === "COMPLETED" && (
                        <div className="h-7 rounded-lg bg-green-50 text-green-600 font-semibold flex items-center justify-center text-[10px] border border-green-100">
                            Đơn đã hoàn thành thành công.
                        </div>
                    )}


                    {isRejected && (
                        <div className="h-8 rounded-lg bg-yellow-100 border border-yellow-300 text-yellow-800 font-semibold flex items-center justify-center text-xs">
                            {order.status === "CANCELLED"
                                ? "Đơn này đã bị huỷ."
                                : "Đơn này đã bị từ chối."}
                        </div>
                    )}

                    {order.status === "BOOM" && (
                        <div className="h-8 rounded-lg border border-rose-200 bg-rose-50 text-rose-700 font-semibold flex items-center justify-center text-[10px]">
                            Đơn kết thúc vì khách không tiếp nhận dịch vụ.
                        </div>
                    )}
                </div>
            </div>

            {previewImage && (
                <div
                    className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4"
                    onClick={() =>
                        setPreviewImage(null)
                    }
                >
                    <div
                        className="relative max-w-3xl w-full"
                        onClick={(event) =>
                            event.stopPropagation()
                        }
                    >
                        <button
                            type="button"
                            onClick={() =>
                                setPreviewImage(null)
                            }
                            className="absolute -top-3 -right-3 bg-white rounded-full p-1.5 shadow-lg text-navy"
                        >
                            <X size={16} />
                        </button>

                        <img
                            src={previewImage}
                            alt="Ảnh nghiệm thu"
                            className="max-h-[85vh] w-auto max-w-full rounded-xl object-contain shadow-2xl mx-auto"
                        />
                    </div>
                </div>
            )}
        </>
    );
}

function InfoCard({ title, children }) {
    return (
        <div className="border border-sky rounded-lg p-2.5 bg-white shadow-xs">
            <h4 className="text-[11px] font-bold text-navy mb-1 pb-1 border-b border-slate-100">
                {title}
            </h4>
            <div className="min-w-0">{children}</div>
        </div>
    );
}

function InfoLine({ icon: Icon, label, value }) {
    return (
        <div className="flex items-center gap-1 text-[11px] min-w-0 whitespace-nowrap">
            <Icon size={11} className="text-teal shrink-0" />
            <span className="text-[10px] text-teal/70 shrink-0">{label}:</span>
            <span className="font-semibold text-navy truncate flex-1">{value}</span>
        </div>
    );
}

function StatusBadge({ status }) {
    const s = STATUS_MAP[status] || {
        label: status,
        style: "bg-slate-100 text-slate-500",
    };

    return (
        <span className={`inline-flex items-center justify-center px-1.5 py-0.5 rounded-md text-[9px] font-bold whitespace-nowrap ${s.style}`}>
            {s.label}
        </span>
    );
}

function AssignStaffModal({
    order,
    employees = [],
    loadingEmployees = false,
    scheduledAvailability = {},
    loadingScheduledAvailability = false,
    onClose,
    onSelectStaff,
}) {
    const [searchTerm, setSearchTerm] = useState("");
    const [staffFilter, setStaffFilter] = useState("ALL");
    const isScheduledOrder = order.booking_type === "SCHEDULED";

    const filteredStaff = employees.filter((staff) => {
        const name = staff.fullName || staff.displayName || staff.name || "";
        const phone = staff.phone || "";
        const matchSearch =
            name.toLowerCase().includes(searchTerm.toLowerCase()) ||
            phone.includes(searchTerm);

        const isAvailable =
            staff.isActive !== false &&
            staff.workStatus === "AVAILABLE";

        const isBusy =
            staff.isActive !== false &&
            staff.workStatus === "BUSY";

        const isOff =
            staff.isActive !== false &&
            staff.workStatus === "OFF";

        if (isScheduledOrder) {
            const result = scheduledAvailability[staff.employeeId];
            const canReceive = staff.isActive !== false &&
                staff.workStatus !== "LOCKED" &&
                result?.assignable === true;

            if (staffFilter === "AVAILABLE") {
                return matchSearch && !loadingScheduledAvailability && canReceive;
            }

            if (staffFilter === "BUSY") {
                return matchSearch && !loadingScheduledAvailability && !canReceive;
            }

            return matchSearch;
        }

        if (staffFilter === "AVAILABLE") {
            return matchSearch && isAvailable;
        }

        if (staffFilter === "BUSY") {
            return matchSearch && isBusy;
        }

        if (staffFilter === "OFF") {
            return matchSearch && isOff;
        }

        return matchSearch;
    });

    return (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center px-4 backdrop-blur-xs">
            <div className="w-full max-w-md bg-white rounded-[14px] shadow-xl border border-sky/40 overflow-hidden flex flex-col max-h-[520px]">
                <div className="px-4 py-2.5 border-b border-sky bg-[#EEF5FB] flex items-center justify-between shrink-0">
                    <div>
                        <h2 className="text-[13px] font-bold text-navy flex items-center gap-1.5">
                            <UserCheck size={14} /> Phân công đơn #SO{order.booking_id}
                        </h2>
                        <p className="text-[10px] text-teal">
                            {isScheduledOrder
                                ? `Lịch hẹn: ${order.scheduled_at} - ${order.package.duration_minutes} phút`
                                : "Chỉ chọn nhân viên đang sẵn sàng để tránh trùng lịch."}
                        </p>
                    </div>

                    <button onClick={onClose} className="text-navy opacity-60 hover:opacity-100 transition">
                        <XCircle size={15} />
                    </button>
                </div>

                <div className="p-3 bg-slate-50 border-b border-slate-100 space-y-2 shrink-0">
                    <div className="relative flex items-center">
                        <Search size={12} className="absolute left-2.5 text-teal/60" />
                        <input
                            type="text"
                            placeholder="Tìm theo tên hoặc SĐT nhân viên..."
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            className="w-full pl-8 pr-3 py-1 bg-white border border-sky/60 rounded-md text-[11px] focus:outline-hidden focus:border-navy"
                        />
                    </div>

                    <div className="flex gap-1.5 bg-slate-200/60 p-0.5 rounded-md text-[10px]">
                        {[
                            { key: "ALL", label: "Tất cả" },
                            { key: "AVAILABLE", label: isScheduledOrder ? "Có thể nhận" : "Sẵn sàng" },
                            { key: "BUSY", label: isScheduledOrder ? "Không thể nhận" : "Đang bận" },
                            ...(!isScheduledOrder ? [{ key: "OFF", label: "Đang nghỉ" }] : []),
                        ].map((tab) => (
                            <button
                                key={tab.key}
                                onClick={() => setStaffFilter(tab.key)}
                                className={`flex-1 py-1 rounded-sm font-medium transition-all ${staffFilter === tab.key
                                    ? "bg-white text-navy shadow-xs font-bold"
                                    : "text-teal hover:text-navy"
                                    }`}
                            >
                                {tab.label}
                            </button>
                        ))}
                    </div>
                </div>

                <div className="flex-1 overflow-y-auto p-3 space-y-2.5 bg-white">
                    {loadingEmployees ? (
                        <p className="text-center text-[11px] text-teal/60 py-6">
                            Đang tải danh sách nhân viên...
                        </p>
                    ) : filteredStaff.length === 0 ? (
                        <p className="text-center text-[11px] text-teal/60 py-6">
                            Không tìm thấy nhân viên phù hợp.
                        </p>
                    ) : (
                        filteredStaff.map((staff) => {
                            const staffName = staff.fullName || staff.displayName || staff.name || "Nhân viên";
                            const staffPhone = staff.phone || "Chưa có SĐT";
                            const avatarUrl = resolveImageUrl(staff.avatarUrl);
                            
                            const isScheduled = order.booking_type === "SCHEDULED";
                            const scheduleResult = scheduledAvailability[staff.employeeId];

                            const isAvailable = staff.isActive !== false && staff.workStatus === "AVAILABLE";
                            const isOff = staff.isActive !== false && staff.workStatus === "OFF";
                            const isLocked = staff.isActive === false || staff.workStatus === "LOCKED";

                            const canAssign = isScheduled
                                ? !loadingScheduledAvailability &&
                                !loadingEmployees &&
                                !isLocked &&
                                scheduleResult?.assignable === true
                                : isAvailable;


                            return (
                                <div
                                    key={staff.employeeId}
                                    onClick={() => {
                                        if (isScheduled) {
                                            if (loadingScheduledAvailability || !scheduleResult) {
                                                alert("Đang kiểm tra lịch nhân viên, vui lòng đợi.");
                                                return;
                                            }

                                            if (isLocked) {
                                                alert("Nhân viên này không còn hoạt động.");
                                                return;
                                            }

                                            if (scheduleResult.hasConflict) {
                                                return;
                                            }

                                            if (!scheduleResult.assignable) {
                                                alert("Nhân viên không thể nhận lịch hẹn này. Vui lòng chọn nhân viên khác.");
                                                return;
                                            }
                                        } else {
                                            if (isOff) {
                                                alert("Nhân viên này đang nghỉ");
                                                return;
                                            }

                                            if (isLocked) {
                                                alert("Tài khoản nhân viên đang bị khóa");
                                                return;
                                            }

                                            if (!isAvailable) {
                                                alert("Nhân viên này đang bận");
                                                return;
                                            }
                                        }

                                        onSelectStaff({
                                            employeeId: staff.employeeId,
                                            userId: staff.userId,
                                            name: staffName,
                                            phone: staffPhone,
                                        });
                                    }}
                                    className={`group flex items-center justify-between p-2.5 rounded-lg border transition-all ${canAssign
                                        ? "border-slate-200 hover:border-teal hover:bg-teal/5 cursor-pointer"
                                        : "border-red-100 bg-red-50/30 opacity-70 cursor-not-allowed"
                                    }`}
                                >
                                    <div className="flex items-center gap-2.5 min-w-0">
                                        {avatarUrl ? (
                                            <img src={avatarUrl} alt={staffName} className="w-9 h-9 rounded-full object-cover border border-sky/40 shrink-0" />
                                        ) : (
                                            <div className="w-9 h-9 rounded-full bg-navy text-white text-xs font-bold flex items-center justify-center shrink-0">
                                                {staffName.split(" ").pop()?.charAt(0)?.toUpperCase() || "?"}
                                            </div>
                                        )}

                                        <div className="min-w-0">
                                            <p className="font-bold text-navy text-xs truncate">{staffName}</p>
                                            <p className="text-[10px] text-teal/80 flex items-center gap-1 mt-0.5">
                                                <Phone size={9} /> {staffPhone}
                                            </p>
                                            <p className="text-[10px] text-slate-400 truncate">
                                                {staff.email || "Chưa có email"}
                                            </p>
                                        </div>
                                    </div>

                                    <span
                                        className={`text-[9px] px-1.5 py-0.5 border font-bold rounded-sm shrink-0 ${
                                            isScheduled
                                                ? loadingScheduledAvailability || !scheduleResult
                                                    ? "bg-slate-100 text-slate-500 border-slate-200"
                                                    : canAssign
                                                        ? "bg-green-50 text-green-600 border-green-200"
                                                        : "bg-red-50 text-red-500 border-red-200"
                                                : isAvailable
                                                    ? "bg-green-50 text-green-600 border-green-200"
                                                    : isOff
                                                        ? "bg-red-50 text-red-500 border-red-200"
                                                        : isLocked
                                                            ? "bg-slate-100 text-slate-500 border-slate-200"
                                                            : "bg-amber-50 text-amber-600 border-amber-200"
                                        }`}
                                    >
                                        
                                        {isScheduled
                                            ? loadingScheduledAvailability || !scheduleResult
                                                ? "Đang kiểm tra"
                                                : scheduleResult.checkFailed
                                                    ? "Lỗi kiểm tra"
                                                    : isLocked
                                                        ? "Đã khóa"
                                                        : scheduleResult.hasConflict
                                                            ? "Trùng lịch"
                                                            : canAssign
                                                                ? "Có thể nhận"
                                                                : "Không thể nhận"
                                            : isAvailable
                                                ? "Sẵn sàng"
                                                : isOff
                                                    ? "Đang nghỉ"
                                                    : isLocked
                                                        ? "Đã khóa"
                                                        : "Đang bận"}

                                    </span>
                                </div>
                            );
                        })
                    )}
                </div>

                <div className="px-3 py-2 bg-slate-50 border-t border-slate-100 flex justify-between items-center shrink-0">
                    <p className="text-[9px] text-teal/70 italic">
                        {isScheduledOrder
                            ? "* Khả năng nhận lịch được kiểm tra theo giờ hẹn. Hệ thống kiểm tra trùng lịch khi phân công."
                            : "* Chỉ nhân viên đang sẵn sàng mới có thể được phân công."}
                    </p>

                    <button
                        onClick={onClose}
                        className="px-3 h-8 border border-slate-200 rounded-lg text-[10px] font-semibold text-navy hover:bg-white bg-slate-100 transition"
                    >
                        Hủy bỏ
                    </button>
                </div>
            </div>
        </div>
    );
}
