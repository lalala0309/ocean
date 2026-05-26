import {
    Eye,
    Home,
    Wrench,
    Snowflake,
    CalendarDays,
    Phone,
    UserRound,
    Search,
} from "lucide-react";

const orders = [
    {
        id: "01",
        customer: "Nguyễn Văn A",
        phone: "0901 234 567",
        service: "Vệ sinh căn hộ cơ bản",
        type: "Chăm sóc nhà cửa",
        date: "20/05/2026",
        time: "14:00",
        status: "Hoàn thành",
        rating: "5.0",
        icon: Home,
    },
    {
        id: "02",
        customer: "Trần Thị Bích",
        phone: "0932 345 678",
        service: "Tổng vệ sinh sau xây dựng",
        type: "Chăm sóc nhà cửa",
        date: "20/05/2026",
        time: "15:30",
        status: "Hoàn thành",
        rating: "4.5",
        icon: Home,
    },
    {
        id: "03",
        customer: "Lê Minh Cường",
        phone: "0987 654 321",
        service: "Sửa điện nước tại nhà",
        type: "Sửa chữa gia đình",
        date: "19/05/2026",
        time: "16:00",
        status: "Hoàn thành",
        rating: "5.0",
        icon: Wrench,
    },
    {
        id: "04",
        customer: "Phạm Thu Hà",
        phone: "0912 345 678",
        service: "Vệ sinh máy lạnh",
        type: "Điện lạnh",
        date: "18/05/2026",
        time: "10:00",
        status: "Đã hủy",
        rating: "-",
        icon: Snowflake,
    },
    {
        id: "05",
        customer: "Hoàng Đức Minh",
        phone: "0909 876 543",
        service: "Sửa khóa cửa",
        type: "Sửa chữa gia đình",
        date: "17/05/2026",
        time: "09:30",
        status: "Đã từ chối",
        rating: "-",
        icon: Wrench,
    },
];

export default function CompletedOrders() {
    return (
        <div className="space-y-5">
            <div>
                <h1 className="text-[26px] font-bold text-navy">
                    Lịch sử đơn
                </h1>

                <p className="text-teal mt-1">
                    Danh sách các đơn đã hoàn thành, đã hủy hoặc đã từ chối.
                </p>
            </div>

            <section className="flex items-center gap-3">
                {["Tất cả", "Hoàn thành", "Đã hủy", "Đã từ chối"].map((item, index) => (
                    <button
                        key={item}
                        className={`px-4 h-10 rounded-xl border text-sm font-bold transition ${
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
                <div className="p-5 border-b border-sky grid grid-cols-12 gap-4">
                    <div className="col-span-3 grid grid-cols-2 gap-3">
                        <div className="h-11 rounded-xl border border-sky px-4 flex items-center justify-between text-sm text-navy">
                            <span>Từ ngày</span>
                            <CalendarDays size={16} />
                        </div>

                        <div className="h-11 rounded-xl border border-sky px-4 flex items-center justify-between text-sm text-navy">
                            <span>Đến ngày</span>
                            <CalendarDays size={16} />
                        </div>
                    </div>

                    <div className="col-span-6 h-11 rounded-xl border border-sky px-4 flex items-center gap-3">
                        <Search size={17} className="text-teal" />
                        <input
                            placeholder="Tìm kiếm khách hàng, dịch vụ, địa chỉ..."
                            className="flex-1 outline-none text-sm"
                        />
                    </div>
                </div>

                <div className="grid grid-cols-12 gap-4 px-5 py-4 bg-[#EEF5FB] text-[13px] font-bold text-navy">
                    <div className="col-span-3">Khách hàng</div>
                    <div className="col-span-3">Dịch vụ</div>
                    <div className="col-span-2">Ngày thực hiện</div>
                    <div className="col-span-2 text-center">Trạng thái</div>
                    <div className="col-span-1 text-center">Đánh giá</div>
                    <div className="col-span-1 text-center">Thao tác</div>
                </div>

                {orders.map((order) => {
                    const Icon = order.icon;

                    return (
                        <div
                            key={order.id}
                            className="grid grid-cols-12 gap-4 items-center px-5 py-5 border-b border-sky/70 hover:bg-[#F8FBFD] transition"
                        >
                            <div className="col-span-3 flex items-center gap-3">
                                <div className="w-11 h-11 rounded-full bg-[#EEF5FB] flex items-center justify-center">
                                    <UserRound size={18} className="text-navy" />
                                </div>

                                <div>
                                    <h3 className="text-sm font-bold text-navy">
                                        {order.customer}
                                    </h3>
                                    <p className="text-xs text-teal mt-1 flex items-center gap-1">
                                        <Phone size={12} />
                                        {order.phone}
                                    </p>
                                </div>
                            </div>

                            <div className="col-span-3 flex items-center gap-3">
                                <div className="w-10 h-10 rounded-xl bg-sky/40 flex items-center justify-center text-navy">
                                    <Icon size={18} />
                                </div>

                                <div>
                                    <h3 className="text-sm font-bold text-navy">
                                        {order.service}
                                    </h3>
                                    <p className="text-xs text-teal mt-1">
                                        {order.type}
                                    </p>
                                </div>
                            </div>

                            <div className="col-span-2 flex items-center gap-2 text-sm text-navy">
                                <CalendarDays size={16} className="text-teal" />
                                <div>
                                    <p>{order.date}</p>
                                    <p className="text-xs text-teal">{order.time}</p>
                                </div>
                            </div>

                            <div className="col-span-2 text-center">
                                <StatusBadge status={order.status} />
                            </div>

                            <div className="col-span-1 text-center text-sm font-bold text-navy">
                                {order.rating === "-" ? (
                                    <span className="text-teal">-</span>
                                ) : (
                                    <span className="text-amber-500">
                                        ★ {order.rating}
                                    </span>
                                )}
                            </div>

                            <div className="col-span-1 flex justify-center">
                                <button className="w-10 h-10 rounded-xl border border-sky text-navy flex items-center justify-center hover:bg-beige transition">
                                    <Eye size={14} />
                                </button>
                            </div>
                        </div>
                    );
                })}

                <div className="p-5 flex items-center justify-between text-sm text-navy">
                    <div className="flex items-center gap-2">
                        <button className="w-9 h-9 rounded-xl bg-beige text-teal">‹</button>
                        <button className="w-9 h-9 rounded-xl bg-navy text-white font-bold">1</button>
                        <button className="w-9 h-9 rounded-xl bg-white border border-sky text-navy">2</button>
                        <button className="w-9 h-9 rounded-xl bg-white border border-sky text-navy">3</button>
                        <button className="w-9 h-9 rounded-xl bg-beige text-teal">›</button>
                    </div>
                </div>
            </section>
        </div>
    );
}

function StatusBadge({ status }) {
    const styles = {
        "Hoàn thành": "bg-green-50 text-green-600",
        "Đã hủy": "bg-red-50 text-red-500",
        "Đã từ chối": "bg-orange-50 text-orange-500",
    };

    return (
        <span className={`inline-flex items-center justify-center px-3 py-1 rounded-full text-xs font-bold ${styles[status]}`}>
            {status}
        </span>
    );
}