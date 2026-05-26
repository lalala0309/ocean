import { useState } from "react";
import {
    RefreshCcw,
    MapPinned,
    Check,
    X,
    Home,
    Wrench,
    Map,
    Phone,
    Clock,
    UserRound,
    Eye,
    XCircle,
    CalendarDays,
    Navigation,
    Route,
    MapPin,
    ExternalLink,
} from "lucide-react";

const initialOrders = [
    {
        id: "01",
        customer: "Nguyễn Văn A",
        phone: "0901 234 567",
        service: "Vệ sinh căn hộ cơ bản",
        type: "Chăm sóc nhà cửa",
        address: "Lê Lai, Ninh Kiều, Cần Thơ",
        time: "20/05/2025 - 14:00",
        price: "350.000đ",
        status: "Chờ xác nhận",
        icon: Home,
    },
    {
        id: "02",
        customer: "Trần Thị Bích",
        phone: "0932 345 678",
        service: "Tổng vệ sinh sau xây dựng",
        type: "Chăm sóc nhà cửa",
        address: "30 Tháng 4, Ninh Kiều, Cần Thơ",
        time: "20/05/2025 - 15:30",
        price: "850.000đ",
        status: "Chờ xác nhận",
        icon: Home,
    },
    {
        id: "03",
        customer: "Lê Minh Cường",
        phone: "0987 654 321",
        service: "Sửa điện nước tại nhà",
        type: "Sửa chữa gia đình",
        address: "Nguyễn Văn Cừ, Ninh Kiều, Cần Thơ",
        time: "20/05/2025 - 16:00",
        price: "250.000đ",
        status: "Đã xác nhận",
        icon: Wrench,
    },
];

export default function OrderConfirmation() {
    const [orders, setOrders] = useState(initialOrders);
    const [selectedOrder, setSelectedOrder] = useState(null);
    const [routeOrder, setRouteOrder] = useState(null);

    const updateStatus = (id, status) => {
        setOrders((prev) =>
            prev.map((order) =>
                order.id === id ? { ...order, status } : order
            )
        );

        setSelectedOrder((prev) =>
            prev && prev.id === id ? { ...prev, status } : prev
        );

        setRouteOrder((prev) =>
            prev && prev.id === id ? { ...prev, status } : prev
        );
    };

    const openRoute = (order) => {
        setSelectedOrder(null);
        setRouteOrder(order);
    };

    return (
        <div className="space-y-5">
            <div className="flex items-end justify-between">
                <div>
                    <h1 className="text-[26px] font-bold text-navy">
                        Xác nhận đơn
                    </h1>

                    <p className="text-[15px] text-teal mt-1">
                        Xem, xác nhận và xử lý các yêu cầu dịch vụ từ khách hàng.
                    </p>
                </div>

                <button className="flex items-center gap-2 px-4 h-10 rounded-xl border border-sky bg-white text-navy text-sm font-semibold hover:bg-beige transition">
                    <RefreshCcw size={15} />
                    Làm mới
                </button>
            </div>

            <section className="flex items-center gap-3">
                {["Tất cả", "Chờ xác nhận", "Đã xác nhận", "Đã từ chối"].map((item, index) => (
                    <button
                        key={item}
                        className={`px-4 h-10 rounded-xl border text-sm font-semibold transition ${
                            index === 0
                                ? "bg-navy border-navy text-white"
                                : "bg-white border-sky text-navy hover:bg-beige"
                        }`}
                    >
                        {item}
                    </button>
                ))}
            </section>

            <section className="bg-white border border-sky rounded-[24px] shadow-sm overflow-hidden">
                <div className="bg-[#EEF5FB] grid grid-cols-12 gap-4 px-5 py-4 text-[13px] font-bold text-[#2F4156]">
                    <div className="col-span-2">Khách hàng</div>
                    <div className="col-span-3">Dịch vụ</div>
                    <div className="col-span-3">Thông tin đặt</div>
                    <div className="col-span-1 text-center">Giá</div>
                    <div className="col-span-1 text-center">Trạng thái</div>
                    <div className="col-span-2 text-center">Thao tác</div>
                </div>

                {orders.map((order) => {
                    const Icon = order.icon;

                    return (
                        <div
                            key={order.id}
                            className="grid grid-cols-12 gap-4 items-center px-5 py-4 border-b border-sky/70 hover:bg-[#F8FBFD] transition"
                        >
                            <div className="col-span-2 flex items-center gap-3">
                                <div className="w-10 h-10 rounded-full bg-[#EEF5FB] flex items-center justify-center">
                                    <UserRound size={18} className="text-navy" />
                                </div>

                                <div>
                                    <h3 className="font-semibold text-navy text-sm">
                                        {order.customer}
                                    </h3>

                                    <p className="text-xs text-teal mt-1 flex items-center gap-1">
                                        <Phone size={12} />
                                        {order.phone}
                                    </p>
                                </div>
                            </div>

                            <div className="col-span-3">
                                <h3 className="font-semibold text-navy text-sm">
                                    {order.service}
                                </h3>

                                <div className="flex items-center gap-2 text-xs text-teal mt-2">
                                    <span className="w-7 h-7 rounded-lg bg-sky/50 flex items-center justify-center text-navy">
                                        <Icon size={15} />
                                    </span>
                                    {order.type}
                                </div>
                            </div>

                            <div className="col-span-3 space-y-2">
                                <div className="flex items-center gap-2 text-xs text-navy">
                                    <MapPinned size={14} className="text-teal" />
                                    <span className="line-clamp-1">{order.address}</span>
                                </div>

                                <div className="flex items-center gap-2 text-xs text-navy">
                                    <Clock size={14} className="text-teal" />
                                    {order.time}
                                </div>
                            </div>

                            <div className="col-span-1 text-center font-semibold text-navy text-sm">
                                {order.price}
                            </div>

                            <div className="col-span-1 text-center">
                                <StatusBadge status={order.status} />
                            </div>

                            <div className="col-span-2 flex flex-col gap-2">
                                <button
                                    onClick={() => setSelectedOrder(order)}
                                    className="h-9 rounded-xl border border-sky text-navy text-xs font-semibold flex items-center justify-center gap-2 hover:bg-[#EEF5FB] transition"
                                >
                                    <Eye size={14} />
                                    Chi tiết
                                </button>

                                {order.status === "Chờ xác nhận" && (
                                    <div className="grid grid-cols-2 gap-2">
                                        <button
                                            onClick={() => updateStatus(order.id, "Đã xác nhận")}
                                            className="h-9 rounded-xl bg-green-50 text-green-600 text-xs font-semibold border border-green-200 flex items-center justify-center gap-1 hover:bg-green-100 transition"
                                        >
                                            <Check size={14} />
                                            Xác nhận
                                        </button>

                                        <button
                                            onClick={() => updateStatus(order.id, "Đã từ chối")}
                                            className="h-9 rounded-xl bg-red-50 text-red-500 text-xs font-semibold border border-red-200 flex items-center justify-center gap-1 hover:bg-red-100 transition"
                                        >
                                            <X size={14} />
                                            Từ chối
                                        </button>
                                    </div>
                                )}

                                {order.status === "Đã xác nhận" && (
                                    <button
                                        onClick={() => openRoute(order)}
                                        className="h-9 rounded-xl bg-navy text-white text-xs font-semibold flex items-center justify-center gap-2 hover:bg-teal transition"
                                    >
                                        <Map size={14} />
                                        Chỉ đường
                                    </button>
                                )}

                                {order.status === "Đã từ chối" && (
                                    <button className="h-9 rounded-xl bg-slate-100 text-teal text-xs font-semibold cursor-not-allowed">
                                        Đã xử lý
                                    </button>
                                )}
                            </div>
                        </div>
                    );
                })}
            </section>

            {selectedOrder && (
                <OrderDetailModal
                    order={selectedOrder}
                    onClose={() => setSelectedOrder(null)}
                    onConfirm={() => updateStatus(selectedOrder.id, "Đã xác nhận")}
                    onReject={() => updateStatus(selectedOrder.id, "Đã từ chối")}
                    onOpenRoute={() => openRoute(selectedOrder)}
                />
            )}

            {routeOrder && (
                <RouteModal
                    order={routeOrder}
                    onClose={() => setRouteOrder(null)}
                    onArrived={() => {
                        updateStatus(routeOrder.id, "Đã tới nơi");
                        setRouteOrder(null);
                    }}
                />
            )}
        </div>
    );
}

function OrderDetailModal({ order, onClose, onConfirm, onReject, onOpenRoute }) {
    const Icon = order.icon;

    return (
        <div className="fixed inset-0 bg-black/30 z-50 flex items-center justify-center px-4">
            <div className="w-full max-w-[760px] bg-white rounded-[26px] shadow-xl border border-sky overflow-hidden">
                <div className="px-6 py-4 border-b border-sky bg-[#EEF5FB] flex items-center justify-between">
                    <div>
                        <h2 className="text-[20px] font-bold text-navy">
                            Chi tiết đơn #{order.id}
                        </h2>
                        <p className="text-sm text-teal mt-1">
                            Kiểm tra thông tin trước khi xác nhận đơn.
                        </p>
                    </div>

                    <button
                        onClick={onClose}
                        className="w-9 h-9 rounded-xl bg-white border border-sky flex items-center justify-center text-navy hover:bg-beige transition"
                    >
                        <XCircle size={18} />
                    </button>
                </div>

                <div className="p-6 space-y-5">
                    <div className="grid grid-cols-2 gap-4">
                        <InfoCard title="Thông tin khách hàng">
                            <InfoLine icon={UserRound} label="Khách hàng" value={order.customer} />
                            <InfoLine icon={Phone} label="Số điện thoại" value={order.phone} />
                            <InfoLine icon={MapPinned} label="Địa chỉ" value={order.address} />
                        </InfoCard>

                        <InfoCard title="Thông tin dịch vụ">
                            <InfoLine icon={Icon} label="Gói dịch vụ" value={order.service} />
                            <InfoLine icon={Home} label="Loại dịch vụ" value={order.type} />
                            <InfoLine icon={CalendarDays} label="Thời gian" value={order.time} />
                        </InfoCard>
                    </div>

                    <div className="border border-sky rounded-2xl p-5 bg-slate-50/60">
                        <div className="flex items-center justify-between">
                            <div>
                                <p className="text-sm text-teal mb-1">Trạng thái đơn</p>
                                <StatusBadge status={order.status} />
                            </div>

                            <div className="text-right">
                                <p className="text-sm text-teal">Tổng tiền</p>
                                <p className="text-[22px] font-bold text-navy mt-1">
                                    {order.price}
                                </p>
                            </div>
                        </div>
                    </div>

                    {order.status === "Chờ xác nhận" && (
                        <div className="grid grid-cols-2 gap-3">
                            <button
                                onClick={onReject}
                                className="h-11 rounded-xl border border-red-200 text-red-500 font-semibold hover:bg-red-50 transition flex items-center justify-center gap-2"
                            >
                                <X size={17} />
                                Từ chối đơn
                            </button>

                            <button
                                onClick={onConfirm}
                                className="h-11 rounded-xl bg-navy text-white font-semibold hover:bg-teal transition flex items-center justify-center gap-2"
                            >
                                <Check size={17} />
                                Xác nhận đơn
                            </button>
                        </div>
                    )}

                    {order.status === "Đã xác nhận" && (
                        <button
                            onClick={onOpenRoute}
                            className="w-full h-11 rounded-xl bg-navy text-white font-semibold hover:bg-teal transition flex items-center justify-center gap-2"
                        >
                            <Map size={17} />
                            Chỉ đường
                        </button>
                    )}

                    {order.status === "Đã từ chối" && (
                        <div className="h-11 rounded-xl bg-red-50 text-red-500 font-semibold flex items-center justify-center">
                            Đơn này đã bị từ chối
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}

function RouteModal({ order, onClose, onArrived }) {
    return (
        <div className="fixed inset-0 bg-black/30 z-50 flex items-center justify-center px-4">
            <div className="w-full max-w-[820px] bg-white rounded-[26px] shadow-xl border border-sky overflow-hidden">
                <div className="px-6 py-4 border-b border-sky bg-[#EEF5FB] flex items-center justify-between">
                    <div>
                        <h2 className="text-[20px] font-bold text-navy">
                            Chỉ đường tới khách hàng
                        </h2>
                        <p className="text-sm text-teal mt-1">
                            Đơn #{order.id} • {order.customer}
                        </p>
                    </div>

                    <button
                        onClick={onClose}
                        className="w-9 h-9 rounded-xl bg-white border border-sky flex items-center justify-center text-navy hover:bg-beige transition"
                    >
                        <XCircle size={18} />
                    </button>
                </div>

                <div className="p-6 grid grid-cols-12 gap-5">
                    <div className="col-span-4 space-y-4">
                        <div className="border border-sky rounded-2xl p-5 bg-white">
                            <h3 className="text-[16px] font-bold text-navy mb-4">
                                Thông tin lộ trình
                            </h3>

                            <div className="space-y-4">
                                <RouteInfo
                                    icon={Navigation}
                                    label="Vị trí của bạn"
                                    value="Đường 3/2, Ninh Kiều, Cần Thơ"
                                    color="text-green-600"
                                />

                                <RouteInfo
                                    icon={MapPin}
                                    label="Địa chỉ khách hàng"
                                    value={order.address}
                                    color="text-red-500"
                                />

                                <div className="grid grid-cols-2 gap-3 pt-2">
                                    <div className="rounded-xl bg-[#EEF5FB] p-3">
                                        <p className="text-xs text-teal">Khoảng cách</p>
                                        <p className="text-[18px] font-bold text-navy mt-1">
                                            4.2 km
                                        </p>
                                    </div>

                                    <div className="rounded-xl bg-[#EEF5FB] p-3">
                                        <p className="text-xs text-teal">Dự kiến</p>
                                        <p className="text-[18px] font-bold text-navy mt-1">
                                            12 phút
                                        </p>
                                    </div>
                                </div>
                            </div>
                        </div>

                        <div className="border border-green-100 rounded-2xl p-4 bg-green-50">
                            <p className="text-sm font-semibold text-green-700">
                                Ghi chú
                            </p>
                            <p className="text-sm text-green-700 mt-1 leading-relaxed">
                                Vui lòng liên hệ khách hàng trước khi đến để xác nhận lại địa chỉ.
                            </p>
                        </div>
                    </div>

                    <div className="col-span-8">
                        <div className="h-[330px] rounded-2xl border border-sky overflow-hidden bg-[#EEF5FB] relative">
                            <div className="absolute inset-0 opacity-60 bg-[linear-gradient(90deg,#C8D9E6_1px,transparent_1px),linear-gradient(#C8D9E6_1px,transparent_1px)] bg-[size:38px_38px]" />

                            <div className="absolute left-[13%] bottom-[24%] flex items-center gap-2">
                                <div className="w-10 h-10 rounded-full bg-green-500 text-white flex items-center justify-center shadow-lg">
                                    <Navigation size={18} />
                                </div>
                                <span className="bg-white px-3 py-1 rounded-full text-xs font-semibold text-navy shadow">
                                    Bạn
                                </span>
                            </div>

                            <div className="absolute right-[14%] top-[24%] flex items-center gap-2">
                                <span className="bg-white px-3 py-1 rounded-full text-xs font-semibold text-navy shadow">
                                    Khách hàng
                                </span>
                                <div className="w-10 h-10 rounded-full bg-red-500 text-white flex items-center justify-center shadow-lg">
                                    <MapPin size={18} />
                                </div>
                            </div>

                            <svg
                                className="absolute inset-0 w-full h-full"
                                viewBox="0 0 600 330"
                                fill="none"
                            >
                                <path
                                    d="M110 250 C180 220, 200 160, 290 175 C390 190, 420 110, 500 85"
                                    stroke="#2F4156"
                                    strokeWidth="7"
                                    strokeLinecap="round"
                                    strokeDasharray="14 12"
                                />
                                <path
                                    d="M110 250 C180 220, 200 160, 290 175 C390 190, 420 110, 500 85"
                                    stroke="#4F8EF7"
                                    strokeWidth="4"
                                    strokeLinecap="round"
                                    strokeDasharray="14 12"
                                />
                            </svg>
                        </div>

                        <div className="grid grid-cols-2 gap-3 mt-4">
                            <button className="h-11 rounded-xl border border-sky text-navy font-semibold hover:bg-beige transition flex items-center justify-center gap-2">
                                <ExternalLink size={16} />
                                Mở Google Maps
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}

function InfoCard({ title, children }) {
    return (
        <div className="border border-sky rounded-2xl p-5 bg-white">
            <h3 className="text-[16px] font-bold text-navy mb-4">
                {title}
            </h3>
            <div className="space-y-3">
                {children}
            </div>
        </div>
    );
}

function InfoLine({ icon: Icon, label, value }) {
    return (
        <div className="flex items-start gap-3 text-sm">
            <Icon size={16} className="text-teal mt-0.5 shrink-0" />
            <div>
                <p className="text-xs text-teal">{label}</p>
                <p className="font-semibold text-navy mt-0.5">{value}</p>
            </div>
        </div>
    );
}

function RouteInfo({ icon: Icon, label, value, color }) {
    return (
        <div className="flex items-start gap-3">
            <div className={`w-9 h-9 rounded-xl bg-[#EEF5FB] flex items-center justify-center ${color}`}>
                <Icon size={17} />
            </div>

            <div>
                <p className="text-xs text-teal">{label}</p>
                <p className="text-sm font-semibold text-navy mt-1 leading-relaxed">
                    {value}
                </p>
            </div>
        </div>
    );
}

function StatusBadge({ status }) {
    const styles = {
        "Chờ xác nhận": "bg-orange-50 text-orange-500",
        "Đã xác nhận": "bg-green-50 text-green-600",
        "Đã từ chối": "bg-red-50 text-red-500",
    };

    return (
        <span
            className={`inline-flex items-center justify-center px-3 py-1 rounded-full text-[11px] font-semibold whitespace-nowrap ${styles[status]}`}
        >
            {status}
        </span>
    );
}