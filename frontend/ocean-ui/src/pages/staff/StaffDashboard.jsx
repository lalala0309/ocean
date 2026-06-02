import {
    Calendar,
    ClipboardList,
    Clock,
    Coins,
    Package,
    Star,
    Target,
    TrendingUp,
    User
} from "lucide-react";
import { useState } from "react";
import { Link } from "react-router-dom";

export default function StaffDashboard() {
    // Trạng thái lọc mốc thời gian thống kê doanh thu: "week" hoặc "month"
    const [revenuePeriod, setRevenuePeriod] = useState("week");

    // Thông tin cửa hàng chi nhánh nhân viên đang làm việc
    const currentStore = {
        name: "Ocean Services - Chi nhánh Cầu Giấy",
        address: "Số 12 Chùa Hà, Quan Hoa, Cầu Giấy, Hà Nội",
        manager: "Nguyễn Hải Nam",
        managerPhone: "0987.654.321",
        shift: "Ca sáng (08:00 - 12:00)",
        colleaguesCount: 8,
        coverImage: "https://images.unsplash.com/photo-1600585154340-be6161a56a0c?w=600&auto=format&fit=crop&q=80",
        logoImage: "https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=150&auto=format&fit=crop&q=80"
    };

    // Dữ liệu chỉ số nhanh (Compact cards)
    const cards = [
        { title: "Đơn phân công", value: "02", icon: ClipboardList, link: "/staff/orders", desc: "Chờ thực hiện", color: "text-[#2F416D] bg-[#CBD9E6]/30" },
        { title: "Đánh giá cá nhân", value: "4.8/5", icon: Star, link: "/staff/reviews", desc: "42 khách hàng", color: "text-amber-600 bg-amber-50" },
        { title: "Đơn hoàn thành", value: "128", icon: Package, link: "/staff/packages", desc: "Tổng đơn tháng", color: "text-emerald-600 bg-emerald-50" },
        { title: "Lương tạm tính", value: "8.450.000đ", icon: Coins, link: "/staff/profile", desc: "Thực lĩnh tháng", color: "text-[#587C8D] bg-[#F5EFEB]" },
    ];

    // Lịch trình chi tiết các ca trực/Đơn phân công trong ngày của nhân viên (Agenda khoa học)
    const todayAgenda = [
        { id: "A1", time: "08:00", type: "system", title: "Điểm danh ca sáng (Check-in)", status: "done", desc: "Đã xác nhận vân tay tại chi nhánh" },
        { id: "A2", time: "08:30 - 11:30", type: "order", orderId: "BK-8492", title: "Đơn: Dọn dẹp căn hộ 3PN", status: "inprogress", desc: "Khách hàng: Minh Hải - Căn hộ 1205 Vinhomes" },
        { id: "A3", time: "14:00 - 15:30", type: "order", orderId: "BK-9031", title: "Đơn: Cắt tạo kiểu Hàn Quốc", status: "pending", desc: "Khách hàng: Độc Cô Cầu Bại - Chùa Láng" }
    ];

    // Các phím tắt tiện ích nhanh
    const shortcuts = [
        { title: "Đơn được phân công", path: "/staff/orders", description: "Cập nhật tiến độ đơn hàng" },
        { title: "Xem phản hồi khách", path: "/staff/reviews", description: "Bình luận và chấm sao" },
        { title: "Đăng ký ca trực tuần", path: "/staff/profile", description: "Chọn lịch trực tiếp theo" },
    ];

    // Giả lập dữ liệu thu nhập hàng ngày
    const weeklyRevenue = [
        { day: "T2", value: 350000, percentage: "45%" },
        { day: "T3", value: 500000, percentage: "65%" },
        { day: "T4", value: 200000, percentage: "25%" },
        { day: "T5", value: 750000, percentage: "95%" },
        { day: "T6", value: 450000, percentage: "60%" },
        { day: "T7", value: 850000, percentage: "100%" },
        { day: "CN", value: 600000, percentage: "78%" },
    ];

    // Tiến độ đạt chỉ tiêu KPI thưởng tháng
    const kpiTarget = {
        current: 8450000,
        target: 15000000,
        percentage: 56.3,
    };

    return (
        <div className="space-y-4 max-w-7xl mx-auto p-4 bg-[#F5EFEB]/30 rounded-2xl select-none">

            {/* TIÊU ĐỀ TRANG (COMPACT HEADER) */}
            <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between pb-2 border-b border-[#CBD9E6]/40">
                <div>
                    <h1 className="text-xl font-black text-[#2F416D] uppercase tracking-tight">Trang tổng quan nhân viên</h1>
                    <p className="text-xs text-[#587C8D] font-bold mt-0.5">Hệ thống điều phối ca trực, hiệu suất công tác và thống kê tài chính cá nhân.</p>
                </div>

                <Link
                    to="/staff/orders"
                    className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#2F416D] px-4 py-2 text-xs font-bold text-white transition hover:bg-[#587C8D] shadow-sm shrink-0"
                >
                    <ClipboardList size={14} /> Mở đơn phân công
                </Link>
            </div>

            {/* BỐ CỤC CHÍNH CHIA 3 CỘT KHA HỌC HƠN */}
            <div className="grid gap-4 lg:grid-cols-3 items-start">

                {/* PHÂN VÙNG BÊN TRÁI & TRUNG TÂM (CHIẾM 2 PHẦN: CHỈ SỐ, TÀI CHÍNH & KPI) */}
                <div className="lg:col-span-2 space-y-4">

                    {/* 1. KHU VỰC THẺ CHỈ SỐ QUẢN LÝ (Grid 4 Cột) */}
                    <div className="grid gap-3 grid-cols-2 sm:grid-cols-4">
                        {cards.map((item) => {
                            const Icon = item.icon;
                            return (
                                <Link
                                    key={item.title}
                                    to={item.link}
                                    className="group rounded-2xl border border-[#CBD9E6]/60 bg-white p-3 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md flex flex-col justify-between min-h-[100px]"
                                >
                                    <div className="flex items-start justify-between gap-1.5">
                                        <div className="min-w-0">
                                            <p className="text-[9px] font-extrabold uppercase tracking-wider text-[#587C8D] truncate">{item.title}</p>
                                            <h2 className="mt-1 text-base font-black text-[#2F416D] leading-tight truncate">{item.value}</h2>
                                        </div>
                                        <div className={`rounded-xl p-2 shrink-0 transition ${item.color}`}>
                                            <Icon size={14} />
                                        </div>
                                    </div>
                                    <p className="mt-1.5 text-[9px] font-bold text-slate-400 truncate">{item.desc}</p>
                                </Link>
                            );
                        })}
                    </div>

                    {/* 2. KHU VỰC TRUNG TÂM TÀI CHÍNH & TIẾN TRÌNH KPI THÁNG */}
                    <section className="rounded-2xl border border-[#CBD9E6]/60 bg-white p-4 shadow-sm space-y-3.5">

                        {/* Header của mục thống kê */}
                        <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
                            <div className="flex items-center gap-1.5">
                                <TrendingUp className="text-[#2F416D]" size={16} />
                                <h3 className="font-extrabold text-xs text-[#2F416D] uppercase tracking-wide">Thống kê thu nhập & Mục tiêu KPI</h3>
                            </div>

                            <div className="flex bg-[#F5EFEB] rounded-lg p-0.5 border border-[#CBD9E6]/40 shrink-0">
                                <button
                                    onClick={() => setRevenuePeriod("week")}
                                    className={`px-2 py-0.5 text-[9px] font-black rounded-md transition-all ${revenuePeriod === "week" ? "bg-[#2F416D] text-white shadow-sm" : "text-[#587C8D]"}`}
                                >
                                    Tuần này
                                </button>
                                <button
                                    onClick={() => setRevenuePeriod("month")}
                                    className={`px-2 py-0.5 text-[9px] font-black rounded-md transition-all ${revenuePeriod === "month" ? "bg-[#2F416D] text-white shadow-sm" : "text-[#587C8D]"}`}
                                >
                                    Tháng này
                                </button>
                            </div>
                        </div>

                        {/* Thanh đo lường KPI thưởng */}
                        <div className="bg-[#F5EFEB]/20 border border-[#CBD9E6]/30 rounded-xl p-2.5 text-[11px]">
                            <div className="flex items-center justify-between font-bold text-[#2F416D] mb-1">
                                <span className="flex items-center gap-1 text-[10px]">
                                    <Target size={12} className="text-[#587C8D]" />
                                    TIẾN ĐỘ KPI THÁNG: <span className="text-[#587C8D]">{kpiTarget.percentage}%</span>
                                </span>
                                <span className="text-[10px] text-slate-500">
                                    {kpiTarget.current.toLocaleString('vi-VN')}đ / <span className="text-[#2F416D]">{kpiTarget.target.toLocaleString('vi-VN')}đ</span>
                                </span>
                            </div>
                            <div className="w-full bg-[#CBD9E6]/40 h-1.5 rounded-full overflow-hidden">
                                <div
                                    style={{ width: `${kpiTarget.percentage}%` }}
                                    className="bg-gradient-to-r from-[#587C8D] to-[#2F416D] h-full rounded-full transition-all duration-1000"
                                />
                            </div>
                        </div>

                        {/* Bảng chiết khấu chi tiết và Biểu đồ */}
                        <div className="grid gap-3 md:grid-cols-3 items-stretch">
                            {/* Chi tiết chiết khấu ví */}
                            <div className="md:col-span-1 space-y-2 bg-[#F5EFEB]/30 border border-[#CBD9E6]/40 rounded-xl p-3 flex flex-col justify-center text-[11px] font-bold text-[#587C8D]">
                                <div className="flex justify-between">
                                    <span>Doanh số:</span>
                                    <span className="text-slate-800 font-extrabold">14.500.000đ</span>
                                </div>
                                <div className="flex justify-between">
                                    <span>Hoa hồng (55%):</span>
                                    <span className="text-emerald-600 font-extrabold">7.975.000đ</span>
                                </div>

                                <div className="border-t border-dashed border-[#CBD9E6] pt-1.5 mt-1 flex justify-between text-[#2F416D] font-black">
                                    <span>Thực lĩnh:</span>
                                    <span className="text-red-500">{kpiTarget.current.toLocaleString('vi-VN')}đ</span>
                                </div>
                            </div>

                            {/* Sparkline Column Chart vẽ biểu đồ mini */}
                            <div className="md:col-span-2 flex flex-col justify-between bg-slate-50/40 border border-[#CBD9E6]/20 rounded-xl p-2.5">
                                <span className="text-[9px] font-black text-[#587C8D] uppercase tracking-wider">Doanh thu tuần theo ngày</span>
                                <div className="flex items-end justify-between gap-1 h-20 pt-1.5">
                                    {weeklyRevenue.map((item, index) => (
                                        <div key={index} className="flex-1 flex flex-col items-center gap-1 h-full group/bar relative">
                                            {/* Tooltip khi di chuột */}
                                            <div className="opacity-0 group-hover/bar:opacity-100 absolute -translate-y-6 bg-[#2F416D] text-white text-[8px] font-bold px-1.5 py-0.5 rounded shadow-sm transition-all pointer-events-none z-10">
                                                {item.value.toLocaleString('vi-VN')}đ
                                            </div>
                                            {/* Cột dữ liệu */}
                                            <div className="w-full bg-[#CBD9E6]/30 rounded-t h-[75%] flex flex-col justify-end overflow-hidden">
                                                <div
                                                    style={{ height: item.percentage }}
                                                    className="w-full bg-[#587C8D] group-hover/bar:bg-[#2F416D] rounded-t transition-colors duration-300"
                                                />
                                            </div>
                                            <span className="text-[8px] font-black text-[#587C8D]">{item.day}</span>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        </div>

                    </section>

                </div>

                {/* PHÂN VÙNG BÊN PHẢI (CHIM 1 PHẦN: CHI NHÁNH & AGENDA NHIỆM VỤ TRONG NGÀY) */}
                <div className="lg:col-span-1 space-y-4">

                    {/* 1. PROFILE CHI NHÁNH CỦA TIỆM (BANNER & AVATAR ĐỒNG BỘ) */}
                    <section className="rounded-2xl border border-[#CBD9E6]/60 bg-white shadow-sm overflow-hidden flex flex-col">
                        <div className="relative h-20 w-full bg-slate-100 shrink-0">
                            <img src={currentStore.coverImage} alt="Store Cover" className="w-full h-full object-cover" />
                            <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent" />

                            <div className="absolute -bottom-4 left-3.5 w-10 h-10 rounded-xl border-2 border-white shadow bg-white overflow-hidden">
                                <img src={currentStore.logoImage} alt="Store Logo" className="w-full h-full object-cover" />
                            </div>
                        </div>

                        <div className="p-3.5 pt-5 space-y-2.5">
                            <div>
                                <span className="text-[8px] font-black text-[#587C8D] uppercase tracking-wider block">Cơ sở trực thuộc</span>
                                <h3 className="text-xs font-black text-[#2F416D] leading-tight block mt-0.5">{currentStore.name}</h3>
                                <p className="text-[9px] text-slate-400 font-bold mt-0.5">{currentStore.address}</p>
                            </div>

                            <div className="bg-[#F5EFEB]/40 border border-[#CBD9E6]/40 rounded-xl p-2 space-y-1 text-[9px] font-bold text-slate-700">
                                <div className="flex items-center gap-1.5">
                                    <Clock size={11} className="text-[#587C8D]" />
                                    <span>Ca trực: <span className="text-[#2F416D] font-extrabold">{currentStore.shift}</span></span>
                                </div>
                                <div className="flex items-center gap-1.5">
                                    <User size={11} className="text-[#587C8D]" />
                                    <span>Quản lý: <span className="text-[#2F416D] font-extrabold">{currentStore.manager}</span></span>
                                </div>
                            </div>
                        </div>
                    </section>

                    {/* 2. LỊCH TRÌNH & ĐƠN PHÂN CÔNG HÔM NAY (Nhiệm vụ chi tiết) */}
                    <section className="rounded-2xl border border-[#CBD9E6]/60 bg-white p-3.5 shadow-sm space-y-3">
                        <div className="flex items-center gap-1.5 border-b border-slate-100 pb-2">
                            <Calendar size={14} className="text-[#2F416D]" />
                            <h3 className="font-extrabold text-xs text-[#2F416D] uppercase tracking-wide">Lịch trình hôm nay</h3>
                        </div>

                        <div className="space-y-3 relative before:absolute before:left-3 before:top-2 before:bottom-2 before:w-0.5 before:bg-[#CBD9E6]/40">
                            {todayAgenda.map((agenda) => (
                                <div key={agenda.id} className="flex gap-3 relative items-start">
                                    {/* Điểm nút trạng thái */}
                                    <div className={`w-6 h-6 rounded-full flex items-center justify-center text-[9px] font-bold shrink-0 z-10 ${
                                        agenda.status === "done" ? "bg-emerald-50 text-emerald-600 border border-emerald-200" :
                                        agenda.status === "inprogress" ? "bg-indigo-50 text-indigo-600 border border-indigo-200 animate-pulse" :
                                        "bg-amber-50 text-amber-600 border border-amber-200"
                                    }`}>
                                        {agenda.time.split(" ")[0]}
                                    </div>

                                    {/* Chi tiết công việc */}
                                    <div className="flex-1 min-w-0 bg-[#F5EFEB]/20 border border-[#CBD9E6]/20 rounded-lg p-2 hover:bg-slate-50/50 transition-colors">
                                        <div className="flex items-center justify-between gap-1">
                                            <span className="text-[10px] font-black text-[#2F416D] truncate leading-tight">{agenda.title}</span>
                                            {agenda.orderId && (
                                                <span className="text-[8px] font-bold text-[#587C8D] shrink-0">#{agenda.orderId}</span>
                                            )}
                                        </div>
                                        <p className="text-[9px] text-slate-500 font-bold mt-0.5 line-clamp-1">{agenda.desc}</p>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </section>

                    {/* 3. PHÍM TẮT THAO TÁC NHANH (Bọc gọn gàng) */}
                    <div className="grid gap-2 grid-cols-3">
                        {shortcuts.map((item, index) => (
                            <Link
                                key={index}
                                to={item.path}
                                className="rounded-xl border border-[#CBD9E6]/60 bg-white p-2 text-center shadow-sm hover:border-[#587C8D] hover:shadow transition-all group flex flex-col justify-between"
                            >
                                <span className="text-[9px] font-extrabold text-[#2F416D] group-hover:text-[#587C8D] transition-colors leading-tight line-clamp-2">{item.title}</span>
                            </Link>
                        ))}
                    </div>

                </div>

            </div>

        </div>
    );
}
