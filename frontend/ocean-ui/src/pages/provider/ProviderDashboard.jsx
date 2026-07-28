import {
    Plus,
    Package,
    ClipboardCheck,
    Star,
    Layers,
    Clock,
    MapPin,
    ChevronRight,
    Home,
    Wrench,
    Lightbulb,
} from "lucide-react";
import ProviderLocationCard from "../../components/provider/ProviderLocationCard";

const providerServices = [
    {
        serviceName: "Chăm sóc nhà cửa",
        description: "Dọn dẹp, vệ sinh và chăm sóc không gian sống.",
        icon: Home,
        packages: [
            {
                name: "Vệ sinh căn hộ cơ bản",
                price: "350.000đ",
                rating: "4.9",
                orders: "248",
                status: "Đang hoạt động",
                location: "Cần Thơ",
                image: "/service/dondep.jpg",
            },
            {
                name: "Tổng vệ sinh sau xây dựng",
                price: "850.000đ",
                rating: "4.8",
                orders: "96",
                status: "Đang hoạt động",
                location: "Cần Thơ",
                image: "/avata-provider/dondep.png",
            },
            {
                name: "Vệ sinh máy lạnh",
                price: "180.000đ",
                rating: "4.7",
                orders: "120",
                status: "Tạm dừng",
                location: "Cần Thơ",
                image: "/avata-provider/maylanh.jpg",
            },
        ],
    },
    {
        serviceName: "Sửa chữa gia đình",
        description: "Sửa điện nước và hỗ trợ kỹ thuật tại nhà.",
        icon: Wrench,
        packages: [
            {
                name: "Sửa điện nước tại nhà",
                price: "250.000đ",
                rating: "4.7",
                orders: "183",
                status: "Đang hoạt động",
                location: "Cần Thơ",
                image: "https://images.unsplash.com/photo-1607472586893-edb57bdc0e39?auto=format&fit=crop&w=800&q=80",
            },
            {
                name: "Lắp đặt thiết bị gia đình",
                price: "300.000đ",
                rating: "4.8",
                orders: "75",
                status: "Đang hoạt động",
                location: "Cần Thơ",
                image: "https://images.unsplash.com/photo-1581092918056-0c4c3acd3789?auto=format&fit=crop&w=800&q=80",
            },
        ],
    },
];

const pendingOrders = [
    { customer: "Nguyễn Văn A", service: "Vệ sinh căn hộ", time: "14:00 hôm nay" },
    { customer: "Trần Minh Khang", service: "Sửa điện nước", time: "16:30 hôm nay" },
];

const summary = [
    { label: "Gói dịch vụ", value: "05", icon: Package },
    { label: "Loại dịch vụ", value: "02", icon: Layers },
    { label: "Đơn chờ", value: "02", icon: ClipboardCheck },
    { label: "Đánh giá", value: "4.9", icon: Star },
];

export default function ProviderDashboard() {
    const providerUserId = Number(
        localStorage.getItem("authId")
    );
    return (
        <div className="space-y-5">
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-[26px] font-bold text-navy">
                        Trang tổng quan
                    </h1>
                    <p className="text-sm text-teal mt-1">
                        Theo dõi nhanh dịch vụ, gói dịch vụ và đơn đặt mới.
                    </p>
                </div>

                <button className="flex items-center gap-2 px-5 py-3 rounded-xl bg-navy text-white text-sm font-bold hover:bg-teal transition shadow-sm">
                    <Plus size={16} />
                    Thêm gói dịch vụ
                </button>
            </div>

            <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
                {summary.map((item) => {
                    const Icon = item.icon;

                    return (
                        <div
                            key={item.label}
                            className="bg-white border border-[#C8D9E6]/70 rounded-2xl px-4 py-3 shadow-sm flex items-center gap-3"
                        >
                            <div className="w-10 h-10 rounded-xl bg-[#C8D9E6]/35 flex items-center justify-center shrink-0">
                                <Icon size={18} className="text-navy" />
                            </div>

                            <div>
                                <h3 className="text-[20px] font-bold text-navy leading-none">
                                    {item.value}
                                </h3>
                                <p className="text-xs text-teal mt-1">
                                    {item.label}
                                </p>
                            </div>
                        </div>
                    );
                })}
            </section>

            <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
                <main className="space-y-4 xl:col-span-8">
                    {providerServices.map((service) => {
                        const ServiceIcon = service.icon;

                        return (
                            <section
                                key={service.serviceName}
                                className="bg-white border border-[#C8D9E6]/70 rounded-2xl p-5 shadow-sm"
                            >
                                <div className="flex items-center justify-between mb-4">
                                    <div className="flex items-center gap-3">
                                        <div className="w-10 h-10 rounded-xl bg-[#C8D9E6]/35 flex items-center justify-center">
                                            <ServiceIcon size={19} className="text-navy" />
                                        </div>

                                        <div>
                                            <h2 className="text-[18px] font-bold text-navy">
                                                {service.serviceName}
                                            </h2>
                                            <p className="text-sm text-teal mt-0.5">
                                                {service.description}
                                            </p>
                                        </div>
                                    </div>

                                    <div className="flex items-center gap-4">
                                        <span className="text-xs font-bold text-navy bg-white border border-[#C8D9E6]/80 rounded-full px-3 py-1">
                                            {service.packages.length} gói
                                        </span>

                                        <button className="flex items-center gap-1 text-sm font-bold text-teal hover:text-navy">
                                            Quản lý
                                            <ChevronRight size={15} />
                                        </button>
                                    </div>
                                </div>

                                <div
                                    className={`grid gap-3 ${
                                        service.packages.length >= 3
                                            ? "grid-cols-3"
                                            : "grid-cols-2"
                                    }`}
                                >
                                    {service.packages.map((pkg) => (
                                        <PackageCard key={pkg.name} pkg={pkg} />
                                    ))}
                                </div>
                            </section>
                        );
                    })}
                </main>

                <aside className="space-y-4 xl:col-span-4">
                    <ProviderLocationCard
                        userId={providerUserId}
                    />
                    <section className="bg-white border border-[#C8D9E6]/70 rounded-2xl p-5 shadow-sm">
                        <div className="flex items-center justify-between mb-4">
                            <div>
                                <h2 className="text-[18px] font-bold text-navy">
                                    Đơn cần xử lý
                                </h2>
                                <p className="text-sm text-teal">
                                    Đơn mới gần nhất.
                                </p>
                            </div>

                            <button className="text-sm font-bold text-teal hover:text-navy">
                                Xem tất cả
                            </button>
                        </div>

                        <div className="space-y-3">
                            {pendingOrders.map((order) => (
                                <div
                                    key={order.customer}
                                    className="rounded-xl border border-[#C8D9E6]/70 bg-slate-50/50 p-4"
                                >
                                    <div className="flex items-center gap-1.5 text-xs text-teal">
                                        <Clock size={13} />
                                        {order.time}
                                    </div>

                                    <h3 className="font-bold text-navy text-sm mt-2">
                                        {order.service}
                                    </h3>

                                    <p className="text-xs text-teal mt-0.5">
                                        {order.customer}
                                    </p>

                                    <button className="w-full mt-3 py-2 rounded-lg bg-navy text-white text-xs font-bold hover:bg-teal transition">
                                        Xem đơn
                                    </button>
                                </div>
                            ))}
                        </div>
                    </section>

                    <section className="bg-white border border-[#C8D9E6]/70 rounded-2xl p-5 shadow-sm flex items-start gap-4">
                        <div className="w-11 h-11 rounded-xl bg-yellow-50 flex items-center justify-center shrink-0">
                            <Lightbulb size={20} className="text-yellow-500" />
                        </div>

                        <div>
                            <h2 className="text-[17px] font-bold text-navy">
                                Gợi ý hôm nay
                            </h2>

                            <p className="text-sm text-teal mt-2 leading-relaxed">
                                Bạn có 2 đơn mới cần xác nhận. Nên xử lý sớm để tăng độ uy tín của nhà cung cấp.
                            </p>
                        </div>
                    </section>
                </aside>
            </div>
        </div>
    );
}

function PackageCard({ pkg }) {
    return (
        <div className="bg-white border border-[#C8D9E6]/70 rounded-xl overflow-hidden hover:shadow-md transition">
            <div className="h-[105px] bg-slate-100 overflow-hidden">
                <img
                    src={pkg.image}
                    alt={pkg.name}
                    className="w-full h-full object-cover"
                />
            </div>

            <div className="p-3">
                <div className="flex items-start justify-between gap-2">
                    <h4 className="font-bold text-navy text-sm leading-snug line-clamp-2">
                        {pkg.name}
                    </h4>

                    <span
                        className={`text-[10px] font-bold px-2 py-1 rounded-full whitespace-nowrap ${
                            pkg.status === "Đang hoạt động"
                                ? "bg-emerald-50 text-emerald-600"
                                : "bg-orange-50 text-orange-500"
                        }`}
                    >
                        {pkg.status}
                    </span>
                </div>

                <div className="flex items-center gap-1 text-xs text-teal mt-2">
                    <MapPin size={12} />
                    {pkg.location}
                </div>

                <div className="flex items-end justify-between mt-4">
                    <div>
                        <p className="text-[11px] text-teal">Giá từ</p>
                        <p className="text-[15px] font-bold text-navy">
                            {pkg.price}
                        </p>
                    </div>

                    <div className="text-right text-xs text-teal">
                        <p className="font-bold text-navy">★ {pkg.rating}</p>
                        <p>{pkg.orders} lượt đặt</p>
                    </div>
                </div>
            </div>
        </div>
    );
}