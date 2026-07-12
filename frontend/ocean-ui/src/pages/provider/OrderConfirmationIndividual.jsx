import {
    CalendarDays,
    Check,
    Clock,
    Map,
    MapPin,
    MessageSquare,
    Package,
    Phone,
    RefreshCcw,
    Tag,
    Timer,
    User,
    UserRound,
    X,
    XCircle
} from "lucide-react";

import { useEffect, useState } from "react";
import {
    confirmBooking,
    getProviderBookings,
    markArrived,
    markArriving,
    rejectBooking,
    requestCompleteBooking,
    startBooking,
} from "../../api/BookingApi";
import { getProviderProfile } from "../../api/ProviderApi";
import LiveTrackingMap from "../../components/map/LiveTrackingMap";
import { useAuth } from "../../context/AuthContext";

const STATUS_MAP = {
    PENDING: {
        label: "Chờ xác nhận",
        style: "bg-orange-50 text-orange-500 border border-orange-100",
    },
    CONFIRMED: {
        label: "Đã xác nhận",
        style: "bg-green-50 text-green-600 border border-green-100",
    },
    ON_THE_WAY: {
        label: "Đang đến",
        style: "bg-blue-50 text-blue-600 border border-blue-100",
    },
    ARRIVAL_CONFIRMING: {
        label: "Đang xác nhận đến nơi",
        style: "bg-blue-50 text-blue-600 border border-blue-100",
    },
    ARRIVED: {
        label: "Đã tới nơi",
        style: "bg-blue-50 text-blue-600 border border-blue-100",
    },
    IN_PROGRESS: {
        label: "Đang thực hiện",
        style: "bg-indigo-50 text-indigo-600 border border-indigo-100",
    },
    COMPLETION_CONFIRMING: {
        label: "Chờ khách xác nhận",
        style: "bg-yellow-50 text-yellow-600 border border-yellow-100",
    },
    COMPLETED: {
        label: "Đã hoàn thành",
        style: "bg-green-50 text-green-600 border border-green-100",
    },
    REJECTED: {
        label: "Đã hủy",
        style: "bg-gray-50 text-gray-500 border border-gray-100",
    },
    CANCELLED: {
        label: "Đã hủy",
        style: "bg-gray-50 text-gray-500 border border-gray-100",
    },
};

const PROCESSING_STATUSES = [
    "CONFIRMED",
    "ON_THE_WAY",
    "ARRIVAL_CONFIRMING",
    "ARRIVED",
    "IN_PROGRESS",
    "COMPLETION_CONFIRMING",
];

const TAB_LABELS = [
    { key: "ALL", label: "Tất cả" },
    { key: "PENDING", label: "Chờ xác nhận" },
    { key: "PROCESSING", label: "Đang thực hiện" },
    { key: "COMPLETED", label: "Hoàn thành" },
    { key: "CANCELLED", label: "Đã hủy" },
];

const IMAGE_BASE_URL = "http://localhost:8080";

const resolveImageUrl = (path) => {
    if (!path) return "";
    if (path.startsWith("http://") || path.startsWith("https://")) return path;
    return `${IMAGE_BASE_URL}${path.startsWith("/") ? "" : "/"}${path}`;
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

const mapBookingToOrder = (booking) => ({
    booking_id: booking.bookingId,
    customer_name: booking.customerName || "Chưa có tên khách",
    customer_phone: booking.customerPhone || "Chưa có SĐT",
    scheduled_at: formatDateTime(booking.scheduledTime),
    booked_at: formatDateTime(booking.createdAt),
    status: booking.status,
    customer_note: booking.note || "",
    total_price: formatMoney(booking.totalPrice),
    paymentMethod: booking.paymentMethod,
    completionImageUrl: booking.completionImageUrl,
    proofImageUrls: booking.proofImageUrls || [],

    service: {
        name: booking.serviceName || "Dịch vụ",
        category: booking.serviceCategoryName || "Dịch vụ",
        image_url: resolveImageUrl(booking.serviceImage),
    },

    package: {
        name: booking.packageName || "Gói dịch vụ",
        base_price: formatMoney(booking.basePrice),
        duration_minutes: booking.durationMinutes || "--",
        unit: "lần",
    },
});

export default function OrderConfirmation() {
    const { user } = useAuth();

    const [orders, setOrders] = useState([]);
    const [selectedOrder, setSelectedOrder] = useState(null);
    const [routeOrder, setRouteOrder] = useState(null);
    const [activeTab, setActiveTab] = useState("ALL");
    const [completionImages, setCompletionImages] = useState([]);
    const [previewImage, setPreviewImage] = useState(null);

    useEffect(() => {
        loadBookings();
    }, []);

    const loadBookings = async () => {
        try {
            const authId = user?.authId || localStorage.getItem("authId");
            if (!authId) return;

            const profile = await getProviderProfile(authId);
            const providerId = profile.profileId;

            const data = await getProviderBookings(providerId);
            const mappedOrders = data.map(mapBookingToOrder);

            setOrders(mappedOrders);
            setSelectedOrder(mappedOrders[0] || null);
        } catch (error) {
            console.error("LOAD BOOKING ERROR", error);
        }
    };

    const filteredOrders = orders.filter((order) => {
        if (activeTab === "ALL") return true;

        if (activeTab === "PROCESSING") {
            return PROCESSING_STATUSES.includes(order.status);
        }

        if (activeTab === "CANCELLED") {
            return ["CANCELLED", "REJECTED"].includes(order.status);
        }

        return order.status === activeTab;
    });

    useEffect(() => {
        if (!selectedOrder) return;

        const still = filteredOrders.find(
            (order) => order.booking_id === selectedOrder.booking_id
        );

        setSelectedOrder(still || null);
    }, [activeTab, orders]);

    const updateStatus = (bookingId, status) => {
        setOrders((prev) =>
            prev.map((order) =>
                order.booking_id === bookingId
                    ? {
                        ...order,
                        status,
                    }
                    : order
            )
        );

        setSelectedOrder((prev) =>
            prev && prev.booking_id === bookingId
                ? {
                    ...prev,
                    status,
                }
                : prev
        );
    };

    const handleConfirm = async (bookingId) => {
        try {
            await confirmBooking(bookingId);
            updateStatus(bookingId, "CONFIRMED");
            setActiveTab("PROCESSING");
        } catch (error) {
            console.error("CONFIRM BOOKING ERROR", error);
            alert(error.response?.data?.message || "Xác nhận đơn thất bại");
        }
    };

    const handleReject = async (bookingId) => {
        try {
            await rejectBooking(bookingId);
            updateStatus(bookingId, "REJECTED");
            setActiveTab("CANCELLED");
        } catch (error) {
            console.error("REJECT BOOKING ERROR", error);
            alert(error.response?.data?.message || "Từ chối đơn thất bại");
        }
    };

    const handleArriving = async (bookingId) => {
        try {
            await markArriving(bookingId);
            updateStatus(bookingId, "ON_THE_WAY");
        } catch (error) {
            console.error("ARRIVING BOOKING ERROR", error);
            alert(error.response?.data?.message || "Cập nhật trạng thái thất bại");
        }
    };

    const handleArrived = async (bookingId) => {
        try {
            await markArrived(bookingId);
            updateStatus(bookingId, "ARRIVED");
        } catch (error) {
            console.error("ARRIVED BOOKING ERROR", error);
            alert(error.response?.data?.message || "Cập nhật trạng thái thất bại");
        }
    };

    const handleStart = async (bookingId) => {
        try {
            await startBooking(bookingId);
            updateStatus(bookingId, "IN_PROGRESS");
        } catch (error) {
            console.error("START BOOKING ERROR", error);
            alert(error.response?.data?.message || "Cập nhật trạng thái thất bại");
        }
    };

    const handleComplete = async (bookingId) => {
        try {
            if (!completionImages.length) {
                alert("Vui lòng chọn ít nhất 1 ảnh nghiệm thu");
                return;
            }

            await requestCompleteBooking(bookingId, null, completionImages);

            updateStatus(bookingId, "COMPLETION_CONFIRMING");
            setCompletionImages([]);
            await loadBookings();
        } catch (error) {
            console.error("COMPLETE BOOKING ERROR", error);
            alert(error.response?.data?.message || "Gửi yêu cầu hoàn thành thất bại");
        }
    };

    const getInitials = (name) =>
        name ? name.split(" ").pop().charAt(0).toUpperCase() : "?";
    const getCount = (key) => {
        if (key === "ALL") return orders.length;

        if (key === "PROCESSING") {
            return orders.filter((order) =>
                PROCESSING_STATUSES.includes(order.status)
            ).length;
        }

        if (key === "CANCELLED") {
            return orders.filter((order) =>
                ["CANCELLED", "REJECTED"].includes(order.status)
            ).length;
        }

        return orders.filter((order) => order.status === key).length;
    };

    return (
        <div className="mx-auto p-5 bg-slate-50 h-[640px] flex flex-col overflow-hidden border border-sky/40 shadow-sm">
            <div className="flex items-center justify-between pb-2 shrink-0">
                <div>
                    <h1 className="text-md font-extrabold text-navy uppercase">
                        Quản lý đơn
                    </h1>
                    <p className="text-[11px] text-teal">
                        Xem và xử lý nhanh các yêu cầu dịch vụ từ khách hàng.
                    </p>
                </div>

                <button
                    onClick={loadBookings}
                    className="flex items-center gap-1.5 px-3 h-7 rounded-lg border border-sky bg-white text-navy text-[11px] font-semibold hover:bg-beige transition shadow-sm"
                >
                    <RefreshCcw size={12} /> Làm mới
                </button>
            </div>

            <section className="bg-white border border-sky rounded-lg flex shadow-sm overflow-hidden shrink-0 mb-3">
                {TAB_LABELS.map(({ key, label }) => {
                    const isActive = activeTab === key;

                    return (
                        <button
                            key={key}
                            onClick={() => setActiveTab(key)}
                            className={`flex-1 text-center py-2 text-xs font-semibold transition-all border-b-2 ${isActive
                                ? "text-navy border-navy bg-slate-50/50"
                                : "text-teal border-transparent bg-white hover:text-navy"
                                }`}
                        >
                            {label}
                            <span className="text-[10px] opacity-60">
                                {" "}
                                ({getCount(key)})
                            </span>
                        </button>
                    );
                })}
            </section>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 flex-1 min-h-0 overflow-hidden">
                <section className="lg:col-span-5 space-y-2 overflow-y-auto h-full pr-1 scrollbar-thin">
                    {filteredOrders.length === 0 ? (
                        <div className="bg-white border border-sky rounded-xl p-8 text-center text-teal text-xs">
                            Không tìm thấy đơn hàng nào.
                        </div>
                    ) : (
                        filteredOrders.map((order) => {
                            const isSelected =
                                selectedOrder?.booking_id === order.booking_id;

                            return (
                                <div
                                    key={order.booking_id}
                                    onClick={() => setSelectedOrder(order)}
                                    className={`border rounded shadow-xs overflow-hidden flex flex-col cursor-pointer transition-all duration-150 ${isSelected
                                        ? "bg-sky/20 border-sky/30 translate-x-0.5"
                                        : "bg-white border-sky/70 hover:border-teal/50"
                                        }`}
                                >
                                    <div
                                        className={`px-3 py-1.5 border-b flex items-center justify-between text-[10px] ${isSelected
                                            ? "bg-sky/10 border-sky/20"
                                            : "bg-slate-50/80 border-sky/40"
                                            }`}
                                    >
                                        <span className="font-bold text-navy">
                                            #{order.booking_id}
                                        </span>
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
                                                <Package size={10} /> {order.package.name}
                                            </p>

                                            <div className="flex items-center gap-1 text-[11px] text-teal">
                                                <div className="w-3.5 h-3.5 rounded-full bg-slate-200 text-slate-700 font-bold flex items-center justify-center text-[8px] shrink-0">
                                                    {getInitials(order.customer_name)}
                                                </div>
                                                <span className="truncate">
                                                    {order.customer_name}
                                                </span>
                                            </div>

                                            <p className="text-[10px] text-teal/60 truncate flex items-center gap-1">
                                                <Clock size={10} /> {order.scheduled_at}
                                            </p>
                                        </div>
                                    </div>

                                    <div
                                        className={`px-3 py-1.5 border-t flex items-center justify-between text-[11px] ${isSelected
                                            ? "border-sky/20"
                                            : "bg-slate-50/10 border-sky/20"
                                            }`}
                                    >
                                        <span className="text-teal/70 text-[12px]">
                                            Tổng thu:
                                        </span>
                                        <span className="font-bold text-base text-red-500">
                                            {order.total_price}
                                        </span>
                                    </div>
                                </div>
                            );
                        })
                    )}
                </section>

                <section className="lg:col-span-7 bg-white border border-sky rounded shadow-sm h-full overflow-hidden flex flex-col">
                    {selectedOrder ? (
                        <OrderDetailPane
                            order={selectedOrder}
                            onConfirm={() => handleConfirm(selectedOrder.booking_id)}
                            onReject={() => handleReject(selectedOrder.booking_id)}
                            onArriving={() => handleArriving(selectedOrder.booking_id)}
                            onArrived={() => handleArrived(selectedOrder.booking_id)}
                            onStart={() => handleStart(selectedOrder.booking_id)}
                            onComplete={() => handleComplete(selectedOrder.booking_id)}
                            onOpenRoute={async () => {
                                if (selectedOrder.status !== "ON_THE_WAY") {
                                    await handleArriving(selectedOrder.booking_id);
                                }

                                setRouteOrder({
                                    ...selectedOrder,
                                    status: "ON_THE_WAY",
                                });
                            }}
                            completionImages={completionImages}
                            setCompletionImages={setCompletionImages}
                            setPreviewImage={setPreviewImage}
                            getInitials={getInitials}
                        />
                    ) : (
                        <div className="m-auto flex flex-col items-center justify-center text-center p-8 max-w-sm">
                            <div className="w-14 h-14 rounded-full bg-slate-50 border border-sky/60 flex items-center justify-center text-teal shadow-xs mb-3">
                                <UserRound size={24} className="opacity-60 text-navy" />
                            </div>

                            <h3 className="text-xs font-bold text-navy mb-1">
                                Chưa chọn đơn hàng
                            </h3>

                            <p className="text-[11px] text-teal/70 leading-normal">
                                Nhấp chọn một đơn hàng bên trái để xem chi tiết thông tin đặt
                                lịch và dịch vụ.
                            </p>
                        </div>
                    )}
                </section>
            </div>

            {routeOrder && (
                <RouteModal
                    order={routeOrder}
                    onClose={() => setRouteOrder(null)}
                    onArrived={async () => {
                        await handleArrived(routeOrder.booking_id);
                        setRouteOrder(null);
                    }}
                />
            )}

            {previewImage && (
                <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4">
                    <div className="bg-white rounded-xl overflow-hidden max-w-3xl w-full relative">
                        <button
                            onClick={() => setPreviewImage(null)}
                            className="absolute top-3 right-3 z-10 bg-white rounded-full p-1"
                        >
                            <XCircle size={20} />
                        </button>

                        <img
                            src={previewImage}
                            alt="Ảnh nghiệm thu"
                            className="w-full max-h-[80vh] object-contain"
                        />
                    </div>
                </div>
            )}
        </div>
    );
}

function OrderDetailPane({
    order,
    onConfirm,
    onReject,
    onArrived,
    onStart,
    onComplete,
    onOpenRoute,
    completionImages,
    setCompletionImages,
    setPreviewImage,
    getInitials,
}) {
    const proofImages =
        order.proofImageUrls?.length > 0
            ? order.proofImageUrls
            : order.completionImageUrl
                ? [order.completionImageUrl]
                : [];

    return (
        <div className="flex flex-col h-full text-xs">
            <div className="px-4 py-2 border-b border-sky bg-[#EEF5FB] shrink-0 flex justify-between items-center">
                <div>
                    <h2 className="text-xs font-bold text-navy">
                        Chi tiết đơn #{order.booking_id}
                    </h2>
                    <p className="text-[10px] text-teal">
                        Đặt lúc: {order.booked_at}
                    </p>
                </div>

                <StatusBadge status={order.status} />
            </div>

            <div className="p-3 flex-1 flex flex-col gap-2 overflow-y-auto">
                <div className="relative h-20 w-full rounded-lg overflow-hidden border border-sky/50 shadow-xs shrink-0">
                    <img
                        src={order.service.image_url}
                        alt={order.service.name}
                        className="w-full h-full object-cover"
                    />

                    <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/40 to-transparent flex items-center p-2.5">
                        <div>
                            <p className="text-white/80 text-[9px] mb-0.5">
                                {order.service.category}
                            </p>
                            <h3 className="text-white font-bold text-xs truncate drop-shadow-xs">
                                {order.service.name}
                            </h3>
                        </div>
                    </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 shrink-0">
                    <InfoCard title="Khách hàng">
                        <div className="flex items-center gap-2 mb-1.5">
                            <div className="w-5 h-5 rounded-full bg-navy text-white font-bold flex items-center justify-center text-[9px] shrink-0">
                                {getInitials(order.customer_name)}
                            </div>
                            <p className="font-bold text-navy text-[11px] truncate">
                                {order.customer_name}
                            </p>
                        </div>

                        <InfoLine icon={Phone} label="SĐT" value={order.customer_phone} />
                    </InfoCard>

                    <InfoCard title="Lịch thực hiện">
                        <div className="space-y-1">
                            <InfoLine
                                icon={CalendarDays}
                                label="Hẹn lúc"
                                value={order.scheduled_at}
                            />
                            <InfoLine
                                icon={Timer}
                                label="Thời lượng"
                                value={`${order.package.duration_minutes} phút`}
                            />
                        </div>
                    </InfoCard>
                </div>

                <InfoCard title="Thông tin gói dịch vụ">
                    <div className="grid grid-cols-2 gap-x-3 gap-y-1">
                        <InfoLine icon={Package} label="Tên gói" value={order.package.name} />
                        <InfoLine icon={Tag} label="Danh mục" value={order.service.category} />
                        <InfoLine
                            icon={Timer}
                            label="Thời lượng"
                            value={`${order.package.duration_minutes}m / ${order.package.unit}`}
                        />
                        <InfoLine icon={Tag} label="Giá gói" value={order.package.base_price} />
                    </div>
                </InfoCard>

                <InfoCard title="Ghi chú của khách">
                    <div className="flex items-center gap-1.5">
                        <MessageSquare size={11} className="text-teal shrink-0" />
                        <p className="text-[11px] text-navy truncate flex-1">
                            {order.customer_note?.trim() ? (
                                order.customer_note
                            ) : (
                                <span className="text-teal/40 italic">
                                    Không có ghi chú.
                                </span>
                            )}
                        </p>
                    </div>
                </InfoCard>

                <div className="border border-sky rounded-lg p-2 bg-slate-50 flex items-center justify-between shrink-0">
                    <div className="flex flex-row gap-1 text-[11px]">
                        <span className="text-teal">Thanh toán:</span>
                        <span className="font-semibold text-navy">
                            {order.paymentMethod === "cod"
                                ? "Tiền mặt tại nhà"
                                : order.paymentMethod === "momo"
                                    ? "Ví MoMo"
                                    : order.paymentMethod === "bank"
                                        ? "Chuyển khoản ngân hàng"
                                        : "Chưa xác định"}
                        </span>
                    </div>

                    <div className="flex items-center gap-1">
                        <span className="text-[12px] text-teal">Thành tiền:</span>
                        <span className="text-base font-bold text-red-500">
                            {order.total_price}
                        </span>
                    </div>
                </div>

                {(order.status === "COMPLETION_CONFIRMING" ||
                    order.status === "COMPLETED") &&
                    proofImages.length > 0 && (
                        <InfoCard title="Ảnh nghiệm thu">
                            <div className="grid grid-cols-3 gap-2">
                                {proofImages.map((url, index) => (
                                    <button
                                        key={index}
                                        type="button"
                                        onClick={() => setPreviewImage(resolveImageUrl(url))}
                                        className="border border-sky rounded-lg overflow-hidden bg-slate-50"
                                    >
                                        <img
                                            src={resolveImageUrl(url)}
                                            alt={`Ảnh nghiệm thu ${index + 1}`}
                                            className="w-full h-20 object-cover"
                                        />
                                    </button>
                                ))}
                            </div>
                        </InfoCard>
                    )}
            </div>

            <div className="p-2 border-t border-sky bg-slate-50/50 shrink-0">
                {order.status === "PENDING" && (
                    <div className="grid grid-cols-2 gap-2">
                        <button
                            onClick={onReject}
                            className="h-7 rounded-lg border border-red-200 text-red-500 font-semibold hover:bg-red-50 transition flex items-center justify-center gap-1 text-xs bg-white"
                        >
                            <X size={12} /> Từ chối
                        </button>

                        <button
                            onClick={onConfirm}
                            className="h-7 rounded-lg bg-navy text-white font-semibold hover:bg-teal transition flex items-center justify-center gap-1 text-xs"
                        >
                            <Check size={12} /> Xác nhận
                        </button>
                    </div>
                )}

                {order.status === "CONFIRMED" && (
                    <button
                        onClick={onOpenRoute}
                        className="w-full h-7 rounded-lg bg-navy text-white font-semibold hover:bg-teal transition flex items-center justify-center gap-1 text-xs"
                    >
                        <Map size={12} /> Định vị đường đi
                    </button>
                )}

                {order.status === "ON_THE_WAY" && (
                    <div className="grid grid-cols-2 gap-2">
                        <button
                            onClick={onOpenRoute}
                            className="h-7 rounded-lg border border-sky bg-white text-navy font-semibold hover:bg-beige transition flex items-center justify-center gap-1 text-xs"
                        >
                            <Map size={12} /> Mở Map Live
                        </button>

                        <button
                            onClick={onArrived}
                            className="h-7 rounded-lg bg-blue-600 text-white font-semibold hover:bg-blue-700 transition flex items-center justify-center gap-1 text-xs"
                        >
                            <MapPin size={12} /> Đã tới nơi
                        </button>
                    </div>
                )}

                {order.status === "ARRIVED" && (
                    <button
                        onClick={onStart}
                        className="w-full h-7 rounded-lg bg-navy text-white font-semibold hover:bg-teal transition flex items-center justify-center gap-1 text-xs"
                    >
                        <Check size={12} /> Bắt đầu thực hiện
                    </button>
                )}

                {order.status === "ARRIVAL_CONFIRMING" && (
                    <button
                        onClick={onArrived}
                        className="w-full h-7 rounded-lg bg-blue-600 text-white font-semibold hover:bg-blue-700 transition flex items-center justify-center gap-1 text-xs"
                    >
                        <MapPin size={12} /> Xác nhận đã tới nơi
                    </button>
                )}

                {order.status === "IN_PROGRESS" && (
                    <div className="space-y-2">
                        <label className="w-full h-7 rounded-lg border border-sky bg-white text-navy font-semibold hover:bg-beige transition flex items-center justify-center gap-1 text-xs cursor-pointer">
                            {completionImages.length > 0
                                ? `Đã chọn ${completionImages.length} ảnh`
                                : "Chọn ảnh nghiệm thu"}

                            <input
                                type="file"
                                accept="image/*"
                                multiple
                                onChange={(e) => {
                                    const files = Array.from(e.target.files || []);
                                    setCompletionImages((prev) => [...prev, ...files]);
                                    e.target.value = "";
                                }}
                                className="hidden"
                            />
                        </label>

                        {completionImages.length > 0 && (
                            <div className="grid grid-cols-3 gap-2">
                                {completionImages.map((file, index) => (
                                    <img
                                        key={index}
                                        src={URL.createObjectURL(file)}
                                        alt={`Ảnh nghiệm thu ${index + 1}`}
                                        className="w-full h-20 object-cover rounded-lg border border-sky"
                                    />
                                ))}
                            </div>
                        )}

                        <button
                            onClick={onComplete}
                            className="w-full h-7 rounded-lg bg-navy text-white font-semibold hover:bg-teal transition flex items-center justify-center gap-1 text-xs"
                        >
                            <Check size={12} /> Gửi yêu cầu hoàn thành
                        </button>
                    </div>
                )}

                {order.status === "COMPLETION_CONFIRMING" && (
                    <div className="h-7 rounded-lg bg-yellow-50 text-yellow-600 font-semibold flex items-center justify-center text-[10px] border border-yellow-100">
                        Đang chờ khách hàng xác nhận hoàn thành
                    </div>
                )}

                {order.status === "COMPLETED" && (
                    <div className="h-7 rounded-lg bg-green-50 text-green-600 font-semibold flex items-center justify-center text-[10px] border border-green-100">
                        Đơn này đã hoàn thành.
                    </div>
                )}

                {order.status === "REJECTED" && (
                    <div className="h-7 rounded-lg bg-red-50/50 text-red-400 font-medium flex items-center justify-center text-[10px] border border-red-100">
                        Đơn này đã bị từ chối.
                    </div>
                )}

                {order.status === "CANCELLED" && (
                    <div className="h-7 rounded-lg bg-gray-50 text-gray-500 font-medium flex items-center justify-center text-[10px] border border-gray-100">
                        Đơn này đã bị hủy.
                    </div>
                )}
            </div>
        </div>
    );
}

function InfoCard({ title, children }) {
    return (
        <div className="border border-sky rounded-lg p-1.5 px-2 bg-white shadow-xs">
            <h4 className="text-[10px] font-bold text-navy mb-1 pb-0.5 border-b border-slate-100">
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
        <span
            className={`inline-flex items-center justify-center px-1.5 py-0.5 rounded-md text-[9px] font-bold whitespace-nowrap ${s.style}`}
        >
            {s.label}
        </span>
    );
}

function RouteModal({ order, onClose, onArrived }) {
    if (!order) return null;

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-3 backdrop-blur-sm animate-fade-in">
            <div className="flex h-[90vh] w-[94vw] max-w-[1200px] flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl">

                {/* Header Panel */}
                <div className="flex shrink-0 items-center justify-between bg-[#2F416D] px-5 py-3.5 text-white shadow-md">
                    <div className="flex flex-col gap-1.5">

                        {/* Tên dịch vụ + Mã đơn */}
                        <div className="flex flex-wrap items-center gap-2">
                            <h3 className="text-sm font-semibold tracking-tight text-white">
                                {order.service?.name || "Dịch vụ"}
                            </h3>

                            <span className="inline-flex items-center gap-1 rounded-md border border-white/10 bg-white/15 px-2 py-0.5 font-mono text-[10px] font-semibold text-blue-100">
                                <Tag size={10} />
                                #{order.booking_id}
                            </span>
                        </div>

                        {/* Thông tin khách hàng */}
                        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-white/80">

                            <div className="flex items-center gap-1 font-medium">
                                <User size={12} className="text-white/60" />
                                <span>{order.customer_name}</span>
                            </div>

                            <span className="hidden h-2.5 w-px bg-white/20 sm:inline" />

                            <div className="flex items-center gap-1 font-mono">
                                <Phone size={12} className="text-white/60" />
                                <span>{order.customer_phone}</span>
                            </div>

                        </div>
                    </div>

                    <button
                        onClick={onClose}
                        className="rounded-xl p-2 text-white/70 transition-all duration-200 hover:bg-white/10 hover:text-white active:scale-95"
                    >
                        <X size={18} strokeWidth={2.5} />
                    </button>
                </div>

                {/* Map Content - Vùng hiển thị bản đồ */}
                <div className="min-h-0 flex-1 overflow-hidden p-3 bg-slate-50/30">
                    <div className="h-full min-h-0 rounded-xl overflow-hidden border border-slate-200 shadow-sm bg-white">
                        <LiveTrackingMap
                            bookingId={order.booking_id}
                            role="PROVIDER"
                        />
                    </div>
                </div>
            </div>
        </div>
    );
}

function RouteInfo({ icon: Icon, label, value, color }) {
    return (
        <div className="flex items-start gap-2 text-[11px]">
            <div
                className={`w-7 h-7 rounded-lg bg-[#EEF5FB] flex items-center justify-center shrink-0 ${color}`}
            >
                <Icon size={14} />
            </div>

            <div>
                <p className="text-[10px] text-teal">{label}</p>
                <p className="font-semibold text-navy leading-tight mt-0.5">
                    {value}
                </p>
            </div>
        </div>
    );
}
