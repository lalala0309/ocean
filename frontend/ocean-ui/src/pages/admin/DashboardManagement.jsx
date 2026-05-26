import React from "react";
import {
  TrendingUp,
  ShoppingBag,
  Users,
  ShieldCheck,
  Layers,
  ShieldAlert,
  Flame,
  ChevronLeft,
  ChevronRight
} from "lucide-react";

const DashboardManagement = () => {
  const statistics = [
    { label: "Doanh thu sàn (Hôm nay)", value: "4.850.000 đ", trend: "+12.5%", icon: <TrendingUp size={13} />, color: "text-emerald-600 bg-emerald-50 border-emerald-100" },
    { label: "Số đơn hàng đặt mới", value: "32 đơn", trend: "+4 đơn", icon: <ShoppingBag size={13} />, color: "text-blue-600 bg-blue-50 border-blue-100" },
    { label: "Số khách hàng", value: "1.240 người", icon: <Users size={13} />, color: "text-indigo-600 bg-indigo-50 border-indigo-100" },
    { label: "Số đối tác", value: "86 nhà", icon: <ShieldCheck size={13} />, color: "text-teal bg-teal/10 border-sky/20" },
    { label: "Số loại dịch vụ", value: "12 danh mục", icon: <Layers size={13} />, color: "text-slate-600 bg-slate-50 border-slate-100" },
    { label: "Số khiếu nại cần xử lý", value: "3 đơn", icon: <ShieldAlert size={13} />, color: "text-rose-600 bg-rose-50 border-rose-100" },
  ];

  const revenueChartData = [
    { day: "T2", value: "3.2M", percent: 45 },
    { day: "T3", value: "4.1M", percent: 58 },
    { day: "T4", value: "3.8M", percent: 52 },
    { day: "T5", value: "5.5M", percent: 78 },
    { day: "T6", value: "6.8M", percent: 92 },
    { day: "T7", value: "7.2M", percent: 100 },
    { day: "CN", value: "4.8M", percent: 68 },
  ];

  const calendarDays = Array.from({ length: 31 }, (_, i) => i + 1);

  const trendingSearches = [
    { keyword: "Dọn dẹp nhà theo giờ", category: "Vệ sinh", searches: "1.450", growth: "+24%" },
    { keyword: "Trang điểm cô dâu", category: "Làm đẹp", searches: "980", growth: "+15%" },
    { keyword: "Sửa bo mạch điều hòa", category: "Điện lạnh", searches: "820", growth: "+38%" },
  ];

  const topProviders = [
    { name: "Thẩm Mỹ Viện HouseSpa", orders: 142, revenue: "86.4M đ", rating: "4.9" },
    { name: "CleanPro Việt Nam", orders: 98, revenue: "42.0M đ", rating: "4.8" },
    { name: "Chuyên Viên Makeup Tô An", orders: 19, revenue: "9.5M đ", rating: "4.5" },
  ];

  return (
    <div className="space-y-3 antialiased text-navy w-full p-4">

      {/* TIÊU ĐỀ */}
      <div className="flex items-center justify-between border-b border-sky/30 pb-3">
        <div>
          <h1 className="text-sm font-bold text-navy tracking-tight">Tổng quan hệ thống</h1>
          <p className="text-[10px] text-teal/80 mt-0.5">Thông tin phân tích số liệu thời gian thực của nền tảng.</p>
        </div>
        <div className="flex items-center gap-1 text-[10px] font-bold text-emerald-600 bg-emerald-50 border border-emerald-100 px-2 py-0.5 rounded">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
          Live
        </div>
      </div>

      {/* KPI GRID */}
      <div className="grid grid-cols-2 lg:grid-cols-3 gap-2.5">
        {statistics.map((stat, i) => (
          <div key={i} className="bg-white border border-sky/30 p-2.5 rounded-xl flex items-center justify-between shadow-2xs">
            <div className="space-y-0.5">
              <p className="text-[10px] text-teal/60 font-medium">{stat.label}</p>
              <div className="flex items-center gap-1.5">
                <h3 className="text-[13px] font-bold text-navy tracking-tight">{stat.value}</h3>
                {stat.trend && (
                  <span className="text-[9px] font-bold text-emerald-600">{stat.trend}</span>
                )}
              </div>
            </div>
            <div className={`w-6 h-6 rounded border flex items-center justify-center flex-shrink-0 ${stat.color}`}>
              {stat.icon}
            </div>
          </div>
        ))}
      </div>

      {/* BIỂU ĐỒ + LỊCH */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-2.5">

        {/* BIỂU ĐỒ */}
        <div className="bg-white border border-sky/30 rounded-xl p-3.5 shadow-2xs lg:col-span-2 flex flex-col justify-between">
          <div className="mb-2.5 flex justify-between items-center">
            <h3 className="font-bold text-[11px] text-navy tracking-tight">Biến động doanh thu tuần này</h3>
            <span className="text-[10px] text-teal/50 font-normal">Đơn vị: Triệu VND (M)</span>
          </div>

          <div className="h-28 border-b border-sky/20 relative flex flex-col justify-between">
            <div className="absolute inset-0 flex flex-col justify-between pointer-events-none pb-0.5">
              <div className="w-full border-t border-dashed border-sky/10 h-0" />
              <div className="w-full border-t border-dashed border-sky/10 h-0" />
            </div>
            <div className="w-full h-full flex items-end justify-between relative z-10 px-4">
              {revenueChartData.map((data, i) => (
                <div key={i} className="w-5 relative group/bar flex flex-col items-center h-full justify-end">
                  <div
                    className="w-full bg-[#4A677A]/15 group-hover/bar:bg-[#4A677A] rounded-t-sm transition-all duration-200 ease-out cursor-pointer relative"
                    style={{ height: `${data.percent}%` }}
                  >
                    <span className="absolute top-[-20px] left-1/2 -translate-x-1/2 bg-navy text-white text-[9px] font-medium px-1 py-0.5 rounded opacity-0 group-hover/bar:opacity-100 transition-opacity whitespace-nowrap z-20 shadow-xs">
                      {data.value}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="flex justify-between text-[10px] text-teal/60 font-medium pt-1.5 px-4 select-none">
            {revenueChartData.map((data, i) => (
              <span key={i} className={data.day === "CN" ? "text-[#4A677A] font-bold" : ""}>{data.day}</span>
            ))}
          </div>
        </div>

        {/* LỊCH */}
        <div className="bg-white border border-sky/30 rounded-xl p-3 shadow-2xs flex flex-col justify-between">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[11px] font-bold text-navy">Tháng 05, 2026</span>
            <div className="flex gap-1">
              <button className="p-0.5 hover:bg-sky/10 border border-sky/20 rounded cursor-pointer text-teal/70 transition-colors">
                <ChevronLeft size={11} />
              </button>
              <button className="p-0.5 hover:bg-sky/10 border border-sky/20 rounded cursor-pointer text-teal/70 transition-colors">
                <ChevronRight size={11} />
              </button>
            </div>
          </div>

          <div className="grid grid-cols-7 text-center text-[9px] font-bold text-teal/50 uppercase tracking-wider mb-1">
            <span>Hai</span><span>Ba</span><span>Tư</span><span>Năm</span><span>Sáu</span><span>Bảy</span><span>CN</span>
          </div>

          <div className="grid grid-cols-7 gap-0.5 text-center text-[10px] font-medium text-navy">
            <div className="h-5" /><div className="h-5" /><div className="h-5" />
            {calendarDays.slice(0, 28).map((day) => (
              <div
                key={day}
                className={`h-5 flex items-center justify-center rounded cursor-pointer transition-colors text-[10px] ${
                  day === 25
                    ? "bg-[#4A677A] text-white font-bold shadow-2xs"
                    : "hover:bg-sky/10"
                }`}
              >
                {day}
              </div>
            ))}
          </div>
        </div>

      </div>

      {/* TRENDING + TOP ĐỐI TÁC */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-2.5">

        {/* XU HƯỚNG TÌM KIẾM */}
        <div className="bg-white border border-sky/30 rounded-xl p-3.5 shadow-2xs">
          <div className="flex items-center justify-between mb-2.5 pb-2 border-b border-sky/10">
            <div className="flex items-center gap-1.5">
              <h3 className="font-bold text-[11px] text-navy tracking-tight">Dịch vụ tìm kiếm nhiều</h3>
              <Flame size={11} className="text-orange-500 fill-orange-500" />
            </div>
          </div>
          <div className="divide-y divide-sky/10">
            {trendingSearches.map((item, index) => (
              <div key={index} className="py-2 flex items-center justify-between first:pt-0 last:pb-0">
                <div>
                  <h4 className="text-[11px] font-bold text-navy">{item.keyword}</h4>
                  <p className="text-[10px] text-teal/50 mt-0.5">Mục: {item.category}</p>
                </div>
                <div className="text-right">
                  <p className="text-[11px] font-semibold text-navy">{item.searches} <span className="text-[10px] text-teal/40 font-normal">lượt</span></p>
                  <span className="text-[9px] font-bold text-emerald-600 bg-emerald-50 px-1.5 py-0.5 rounded mt-0.5 inline-block">
                    {item.growth}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* TOP ĐỐI TÁC */}
        <div className="bg-white border border-sky/30 rounded-xl p-3.5 shadow-2xs">
          <div className="flex items-center justify-between mb-2.5 pb-2 border-b border-sky/10">
            <h3 className="font-bold text-[11px] text-navy tracking-tight">Đối tác tiêu biểu tuần</h3>
            <span className="text-[10px] text-teal/40 font-medium">Theo doanh số</span>
          </div>
          <div className="divide-y divide-sky/10">
            {topProviders.map((provider, index) => (
              <div key={index} className="py-2 flex items-center justify-between first:pt-0 last:pb-0">
                <div className="flex items-center gap-2">
                  <span className="w-4 h-4 flex items-center justify-center rounded bg-sky/5 border border-sky/20 text-[10px] font-bold text-teal/70 flex-shrink-0">
                    {index + 1}
                  </span>
                  <div>
                    <h4 className="text-[11px] font-bold text-navy">{provider.name}</h4>
                    <p className="text-[10px] text-teal/50 mt-0.5">{provider.orders} đơn thành công</p>
                  </div>
                </div>
                <div className="text-right">
                  <p className="text-[11px] font-bold text-emerald-600">{provider.revenue}</p>
                  <p className="text-[10px] font-medium text-teal/40 mt-0.5">★ {provider.rating}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

      </div>

    </div>
  );
};

export default DashboardManagement;