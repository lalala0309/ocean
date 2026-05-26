import {
    Wallet,
    ClipboardCheck,
    BarChart3,
    CalendarDays,
    Home,
    Wrench,
    Snowflake,
    CreditCard,
    Landmark,
    Banknote,
    Star,
    MessageSquareText,
} from "lucide-react";

const dailyRevenue = [
    { day: "25/5", amount: 1.4, y: 160 },
    { day: "26/5", amount: 2.1, y: 125 },
    { day: "27/5", amount: 1.7, y: 145 },
    { day: "28/5", amount: 3.0, y: 80 },
    { day: "29/5", amount: 2.5, y: 105 },
    { day: "30/5", amount: 3.4, y: 60 },
    { day: "31/5", amount: 2.2, y: 120 },
];

const topServices = [
    { name: "Vệ sinh căn hộ cơ bản", orders: "86 đơn", revenue: "12.450.000đ", icon: Home },
    { name: "Sửa điện nước tại nhà", orders: "48 đơn", revenue: "6.780.000đ", icon: Wrench },
    { name: "Vệ sinh máy lạnh", orders: "31 đơn", revenue: "4.340.000đ", icon: Snowflake },
];

const paymentMethods = [
    { name: "Sepay", value: "14.200.000đ", icon: CreditCard },
    { name: "Chuyển khoản", value: "9.850.000đ", icon: Landmark },
    { name: "Tiền mặt", value: "4.300.000đ", icon: Banknote },
];

const recentReviews = [
    {
        customer: "Nguyễn Minh Anh",
        service: "Vệ sinh căn hộ cơ bản",
        rating: 5,
        comment: "Dịch vụ nhanh, nhân viên hỗ trợ rất nhiệt tình.",
    },
    {
        customer: "Trần Quốc Bảo",
        service: "Sửa điện nước tại nhà",
        rating: 4,
        comment: "Hoàn thành đúng giờ, chất lượng tốt.",
    },
    {
        customer: "Lê Thanh Vy",
        service: "Vệ sinh máy lạnh",
        rating: 5,
        comment: "Làm sạch kỹ, tư vấn rõ ràng.",
    },
];

export default function RevenueStatistics() {
    const points = dailyRevenue
        .map((item, index) => `${70 + index * 95},${item.y}`)
        .join(" ");

    return (
        <div className="space-y-4">
            <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
                <div>
                    <h1 className="text-[22px] font-bold text-navy">
                        Thống kê doanh thu
                    </h1>
                    <p className="text-[13px] text-teal mt-1">
                        Tổng quan doanh thu, đơn hoàn thành, đánh giá và phương thức thanh toán.
                    </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                    <button className="h-9 px-3 rounded-lg bg-white border border-sky/70 text-navy text-xs font-bold">
                        Hôm nay
                    </button>

                    <button className="h-9 px-3 rounded-lg bg-navy text-white text-xs font-bold shadow-sm">
                        Tuần này
                    </button>

                    <button className="h-9 px-3 rounded-lg bg-white border border-sky/70 text-navy text-xs font-bold flex items-center gap-2">
                        <CalendarDays size={14} />
                        20/05 - 26/05
                    </button>
                </div>
            </div>

            <section className="grid grid-cols-1 md:grid-cols-4 gap-3">
                <SummaryCard icon={Wallet} label="Tổng doanh thu" value="16.300.000đ" note="+18.6% so với tuần trước" />
                <SummaryCard icon={ClipboardCheck} label="Đơn hoàn thành" value="42 đơn" note="+12.4% so với tuần trước" />
                <SummaryCard icon={BarChart3} label="Trung bình / đơn" value="388.000đ" note="+8.7% so với tuần trước" />
                <SummaryCard icon={Star} label="Đánh giá TB" value="4.8/5" note="+0.3 so với tuần trước" />
            </section>

            <section className="grid grid-cols-1 xl:grid-cols-12 gap-4">
                <div className="xl:col-span-8 bg-white border border-sky/70 rounded-2xl p-5 shadow-sm">
                    <div className="flex items-center justify-between">
                        <div>
                            <h2 className="text-[16px] font-bold text-navy">
                                Doanh thu tuần này
                            </h2>
                            <p className="text-[12px] text-teal mt-1">
                                Biểu đồ đường thể hiện doanh thu theo từng ngày.
                            </p>
                        </div>

                        <span className="px-3 py-1 rounded-full bg-[#EEF5FB] text-[11px] font-bold text-teal">
                            Đơn vị: triệu đồng
                        </span>
                    </div>

                    <div className="mt-5 rounded-[24px] bg-[#EEF6FA] border border-sky/40 p-4 overflow-x-auto">
                        <svg viewBox="0 0 720 260" className="w-full min-w-[620px] h-[260px]">
                            <line x1="50" y1="40" x2="690" y2="40" stroke="#D7EAF4" strokeDasharray="5 5" />
                            <line x1="50" y1="90" x2="690" y2="90" stroke="#D7EAF4" strokeDasharray="5 5" />
                            <line x1="50" y1="140" x2="690" y2="140" stroke="#D7EAF4" strokeDasharray="5 5" />
                            <line x1="50" y1="190" x2="690" y2="190" stroke="#D7EAF4" />

                            <text x="18" y="44" className="fill-teal text-[11px] font-bold">4tr</text>
                            <text x="18" y="94" className="fill-teal text-[11px] font-bold">3tr</text>
                            <text x="18" y="144" className="fill-teal text-[11px] font-bold">2tr</text>
                            <text x="18" y="194" className="fill-teal text-[11px] font-bold">1tr</text>

                            <polyline
                                points={points}
                                fill="none"
                                stroke="#1C4E80"
                                strokeWidth="4"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                            />

                            {dailyRevenue.map((item, index) => {
                                const x = 70 + index * 95;

                                return (
                                    <g key={item.day}>
                                        <circle cx={x} cy={item.y} r="11" fill="#1C4E80" opacity="0.13" />
                                        <circle cx={x} cy={item.y} r="6" fill="#1C4E80" />

                                        <text x={x} y={item.y - 16} textAnchor="middle" className="fill-navy text-[12px] font-bold">
                                            {item.amount}tr
                                        </text>

                                        <text x={x} y="230" textAnchor="middle" className="fill-teal text-[12px] font-bold">
                                            {item.day}
                                        </text>
                                    </g>
                                );
                            })}
                        </svg>
                    </div>
                </div>

                <div className="xl:col-span-4 bg-white border border-sky/70 rounded-2xl p-4 shadow-sm">
                    <h2 className="text-[16px] font-bold text-navy">
                        Gói doanh thu cao
                    </h2>

                    <div className="mt-4 space-y-3">
                        {topServices.map((service, index) => {
                            const Icon = service.icon;

                            return (
                                <div key={service.name} className="flex items-center gap-3 rounded-xl hover:bg-[#F6FAFD] p-2 transition">
                                    <div className="w-7 h-7 rounded-lg bg-beige flex items-center justify-center text-[11px] font-bold text-navy">
                                        {index + 1}
                                    </div>

                                    <div className="w-9 h-9 rounded-xl bg-sky/35 flex items-center justify-center text-navy shrink-0">
                                        <Icon size={16} />
                                    </div>

                                    <div className="flex-1 min-w-0">
                                        <h3 className="text-[13px] font-bold text-navy truncate">
                                            {service.name}
                                        </h3>
                                        <p className="text-[11px] text-teal">
                                            {service.orders}
                                        </p>
                                    </div>

                                    <p className="text-[12px] font-bold text-navy whitespace-nowrap">
                                        {service.revenue}
                                    </p>
                                </div>
                            );
                        })}
                    </div>
                </div>
            </section>

            <section className="grid grid-cols-1 xl:grid-cols-12 gap-4">
                <div className="xl:col-span-8 bg-white border border-sky/70 rounded-2xl p-4 shadow-sm">
                    <div className="flex items-center justify-between">
                        <div>
                            <h2 className="text-[16px] font-bold text-navy">
                                Đánh giá gần đây
                            </h2>
                            <p className="text-xs text-teal mt-1">
                                Nhận xét mới nhất từ khách hàng sau khi hoàn thành dịch vụ.
                            </p>
                        </div>

                        <span className="px-3 py-1 rounded-full bg-[#EEF5FB] text-[11px] font-bold text-teal">
                            128 đánh giá
                        </span>
                    </div>

                    <div className="mt-4 space-y-3">
                        {recentReviews.map((review) => (
                            <div key={review.customer} className="rounded-xl bg-[#F6FAFD] border border-sky/50 p-3 flex gap-3">
                                <div className="w-10 h-10 rounded-xl bg-white shadow-sm flex items-center justify-center text-navy shrink-0">
                                    <MessageSquareText size={18} />
                                </div>

                                <div className="flex-1 min-w-0">
                                    <div className="flex items-center justify-between gap-3">
                                        <div>
                                            <h3 className="text-[13px] font-bold text-navy">
                                                {review.customer}
                                            </h3>
                                            <p className="text-[11px] text-teal mt-0.5">
                                                {review.service}
                                            </p>
                                        </div>

                                        <div className="flex items-center gap-1 text-yellow-500 shrink-0">
                                            {Array.from({ length: review.rating }).map((_, index) => (
                                                <Star key={index} size={13} fill="currentColor" />
                                            ))}
                                        </div>
                                    </div>

                                    <p className="text-[12px] text-navy/80 mt-2 leading-relaxed">
                                        “{review.comment}”
                                    </p>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>

                <section className="xl:col-span-4 bg-white border border-sky/70 rounded-2xl p-4 shadow-sm">
                    <h2 className="text-[16px] font-bold text-navy">
                        Phương thức thanh toán
                    </h2>

                    <div className="mt-4 space-y-3">
                        {paymentMethods.map((item) => {
                            const Icon = item.icon;

                            return (
                                <div key={item.name} className="rounded-xl bg-[#F6FAFD] border border-sky/50 p-3 flex items-center gap-3">
                                    <div className="w-9 h-9 rounded-lg bg-white flex items-center justify-center text-navy shadow-sm">
                                        <Icon size={18} />
                                    </div>

                                    <div>
                                        <p className="text-[13px] font-bold text-navy">
                                            {item.name}
                                        </p>
                                        <p className="text-[12px] text-teal mt-0.5">
                                            {item.value}
                                        </p>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                </section>
            </section>
        </div>
    );
}

function SummaryCard({ icon: Icon, label, value, note }) {
    return (
        <div className="bg-white border border-sky/70 rounded-2xl p-4 shadow-sm hover:shadow-md transition">
            <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-sky/35 flex items-center justify-center shrink-0">
                    <Icon size={19} className="text-navy" />
                </div>

                <div className="min-w-0">
                    <p className="text-[12px] font-bold text-teal">
                        {label}
                    </p>

                    <h2 className="text-[20px] font-bold text-navy mt-0.5">
                        {value}
                    </h2>

                    <p className="text-[11px] text-green-600 mt-0.5">
                        ↑ {note}
                    </p>
                </div>
            </div>
        </div>
    );
}