import {
    CheckCircle2,
    ChevronDown,
    ChevronUp,
    Clock,
    Compass,
    ExternalLink,
    History,
    Info,
    MapPin,
    Navigation,
    Play
} from "lucide-react";
import { useState } from "react";

// Dữ liệu mẫu ban đầu gồm cả đơn được phân công, đơn trong kho lưu trữ và lịch sử
const initialOrders = [
  {
    id: "SO-101",
    customer: "Nguyễn Thị Lan",
    service: "Dọn nhà căn hộ 2 phòng ngủ",
    address: "123 Lê Lợi, Quận 1, TP.HCM",
    eta: "14:20",
    status: "assigned", // assigned | arrived | completed
    distance: "3.4 km",
    provider: "Ocean HomeCare",
    phone: "0901 234 567",
    notes: "Nhà có nuôi mèo, vui lòng mang theo dụng cụ hút lông.",
    lat: 10.776,
    lng: 106.701
  },
  {
    id: "SO-104",
    customer: "Trần Văn Minh",
    service: "Sửa chữa đường ống nước",
    address: "45 Nguyễn Du, Quận 3, TP.HCM",
    eta: "15:10",
    status: "assigned",
    distance: "5.1 km",
    provider: "Sửa Nhanh 247",
    phone: "0912 345 678",
    notes: "Ống nước bồn rửa chén bị rò rỉ mạnh.",
    lat: 10.779,
    lng: 106.695
  },
  {
    id: "SO-099",
    customer: "Phạm Minh Hoàng",
    service: "Vệ sinh máy lạnh Inverter",
    address: "789 Điện Biên Phủ, Bình Thạnh, TP.HCM",
    eta: "09:30",
    status: "completed",
    distance: "2.8 km",
    provider: "Điện Lạnh Xanh",
    phone: "0987 654 321",
    notes: "Đã hoàn thành xuất sắc, khách hàng đánh giá 5 sao.",
    lat: 10.798,
    lng: 106.712
  }
];

export default function StaffOrders() {
  const [orders, setOrders] = useState(initialOrders);
  const [activeTab, setActiveTab] = useState("current"); // "current" | "history"
  const [selectedOrderForMap, setSelectedOrderForMap] = useState(
    initialOrders.find(o => o.status !== "completed") || null
  );
  const [showDirections, setShowDirections] = useState(false);

  // State quản lý việc mở rộng xem chi tiết đơn hàng trong Lịch sử (mặc định không mở rộng cái nào)
  const [expandedHistoryId, setExpandedHistoryId] = useState(null);

  // Lọc ra các đơn đang thực hiện (chỉ cho phép tối đa 1 đơn hoạt động thực sự)
  const activeOrders = orders.filter((o) => o.status === "assigned" || o.status === "arrived");
  const completedOrders = orders.filter((o) => o.status === "completed");

  const handleArrive = (orderId) => {
    setOrders((prev) =>
      prev.map((order) =>
        order.id === orderId ? { ...order, status: "arrived" } : order
      )
    );
    setShowDirections(true);
  };

  const handleComplete = (orderId) => {
    setOrders((prev) =>
      prev.map((order) =>
        order.id === orderId ? { ...order, status: "completed" } : order
      )
    );
    if (selectedOrderForMap?.id === orderId) {
      const nextActive = orders.find((o) => o.id !== orderId && (o.status === "assigned" || o.status === "arrived"));
      setSelectedOrderForMap(nextActive || null);
    }
    setShowDirections(false);
  };

  const handleViewRoute = (order) => {
    setSelectedOrderForMap(order);
    setShowDirections(true);
  };

  const toggleExpandHistory = (orderId) => {
    setExpandedHistoryId((prev) => (prev === orderId ? null : orderId));
  };

  return (
    <div className="space-y-3 max-w-7xl mx-auto p-2 sm:p-3 bg-[#F5EFEB] rounded-xl min-h-screen text-[#2F416D]">
      {/* Nhúng Font Inter và thiết lập font-family mặc định */}
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Inter:wght@100..900&display=swap');
        .font-inter {
          font-family: 'Inter', sans-serif;
        }
      `}</style>

      <div className="font-inter space-y-3">

        {/* Header & Bộ lọc Tabs */}
        <div className="flex flex-col gap-2 md:flex-row md:items-center md:justify-between border-b border-[#CBD9E6] pb-2.5">
          <div>
            <h1 className="text-base font-extrabold text-[#2F416D] tracking-tight uppercase">
            Quản lý đơn
            </h1>
            <p className="text-[11px] text-[#587C8D] mt-0.5">
              Quản lý đơn được phân công theo dõi tuyến đường
            </p>
          </div>

          {/* Tab Switcher - Căn sang phải bằng ml-auto */}
          <div className="flex bg-[#CBD9E6]/30 p-0.5 rounded-lg border border-[#CBD9E6] ml-auto self-end md:self-auto">
            <button
              onClick={() => setActiveTab("current")}
              className={`flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-bold transition-all duration-200 ${
                activeTab === "current"
                  ? "bg-white text-[#2F416D] shadow-xs"
                  : "text-[#587C8D] hover:text-[#2F416D]"
              }`}
            >
              <Play size={12} className={activeTab === "current" ? "text-[#587C8D]" : ""} />
              Đơn đang thực hiện
              {activeOrders.length > 0 && (
                <span className="ml-1 bg-[#2F416D] text-white text-[9px] px-1.5 py-0.5 rounded-full">
                  {activeOrders.length}
                </span>
              )}
            </button>
            <button
              onClick={() => setActiveTab("history")}
              className={`flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-bold transition-all duration-200 ${
                activeTab === "history"
                  ? "bg-white text-[#2F416D] shadow-xs"
                  : "text-[#587C8D] hover:text-[#2F416D]"
              }`}
            >
              <History size={12} className={activeTab === "history" ? "text-[#587C8D]" : ""} />
              Lịch sử nhận đơn ({completedOrders.length})
            </button>
          </div>
        </div>

        {/* Main Layout Grid - Thay đổi responsive grid linh hoạt dựa trên Tab */}
        <div className={`grid gap-3 ${activeTab === "current" ? "lg:grid-cols-[2.2fr_1.1fr]" : "grid-cols-1"}`}>

          {/* Left Column hoặc Full Width Column */}
          <div className="space-y-3">
            {activeTab === "current" ? (
              activeOrders.length === 0 ? (
                <div className="rounded-xl border border-dashed border-[#CBD9E6] bg-white p-6 text-center flex flex-col items-center justify-center">
                  <CheckCircle2 size={32} className="text-[#CBD9E6] mb-1.5" />
                  <h3 className="text-sm font-bold text-[#2F416D]">Tuyệt vời! Không có đơn hàng tồn đọng</h3>
                  <p className="text-[11px] text-[#587C8D] max-w-xs mt-0.5">
                    Tất cả các dịch vụ được phân công đều đã hoàn tất hoặc chưa có yêu cầu mới từ nhà cung cấp.
                  </p>
                </div>
              ) : (
                // Hiển thị danh sách đơn hàng đang thực hiện
                activeOrders.map((order, index) => {
                  const isCurrentExecuting = index === 0;
                  return (
                    <div
                      key={order.id}
                      className={`rounded-xl border transition-all duration-300 bg-white p-3.5 sm:p-4 ${
                        isCurrentExecuting
                          ? "border-[#587C8D] shadow-xs ring-1 ring-[#CBD9E6]/50"
                          : "border-[#CBD9E6]/60 opacity-60 grayscale-[15%] hover:opacity-90"
                      }`}
                    >
                      {/* Badge Trạng thái & Tiêu đề */}
                      <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                        <div>
                          <div className="flex flex-wrap items-center gap-1">
                            <span className="text-[9px] font-extrabold uppercase tracking-wider text-[#2F416D] bg-[#CBD9E6]/40 px-1.5 py-0.5 rounded">
                              {order.id}
                            </span>
                            {!isCurrentExecuting && (
                              <span className="text-[8px] font-bold text-[#587C8D] bg-[#F5EFEB] px-1 py-0.5 rounded border border-[#CBD9E6]/50">
                                Đang chờ
                              </span>
                            )}
                            {isCurrentExecuting && (
                              <span className="text-[8px] font-bold text-[#2F416D] bg-[#CBD9E6]/40 px-1 py-0.5 rounded flex items-center gap-1 border border-[#CBD9E6]">
                                Đang thực hiện
                              </span>
                            )}
                          </div>
                          <h2 className="mt-1.5 text-base font-extrabold text-[#2F416D]">
                            {order.service}
                          </h2>
                          <p className="mt-0.5 text-xs text-[#587C8D] font-medium flex items-center gap-1">
                            <span className="text-[#587C8D]/70">Khách hàng:</span> {order.customer}
                          </p>
                        </div>

                        {/* Các chỉ số khoảng cách và thời gian */}
                        <div className="flex flex-wrap gap-1 sm:self-start">
                          <span className="inline-flex items-center gap-1 rounded-full bg-[#CBD9E6]/30 px-2 py-1 text-[11px] font-bold text-[#2F416D] border border-[#CBD9E6]/60">
                            <MapPin size={11} className="text-[#587C8D]" /> {order.distance}
                          </span>
                          <span className="inline-flex items-center gap-1 rounded-full bg-[#2F416D]/5 px-2 py-1 text-[11px] font-bold text-[#2F416D] border border-[#CBD9E6]/30">
                            <Clock size={11} className="text-[#587C8D]" /> ETA {order.eta}
                          </span>
                        </div>
                      </div>

                      {/* Chi tiết thông tin di chuyển & liên lạc */}
                      <div className="mt-3 grid gap-2.5 sm:grid-cols-2">
                        <div className="rounded-lg bg-[#F5EFEB]/50 p-2.5 border border-[#CBD9E6]/40">
                          <p className="text-[8px] uppercase tracking-wider font-bold text-[#587C8D]">Địa chỉ nhận việc</p>
                          <p className="mt-0.5 text-xs font-bold text-[#2F416D] line-clamp-2">{order.address}</p>
                        </div>
                        <div className="rounded-lg bg-[#F5EFEB]/50 p-2.5 border border-[#CBD9E6]/40">
                          <p className="text-[8px] uppercase tracking-wider font-bold text-[#587C8D]">Nhà cung cấp dịch vụ</p>
                          <p className="mt-0.5 text-xs font-bold text-[#2F416D]">{order.provider}</p>
                        </div>
                      </div>

                      {/* Ghi chú đơn hàng */}
                      {order.notes && (
                        <div className="mt-2 text-xs text-[#587C8D] bg-[#F5EFEB]/80 p-2 rounded-lg border-l-2 border-[#2F416D]/60 border border-[#CBD9E6]/40">
                          <strong>Ghi chú:</strong> {order.notes}
                        </div>
                      )}

                      {/* Bộ nút Hành động */}
                      <div className="mt-3.5 pt-3 border-t border-[#CBD9E6]/50 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                        {/* Trạng thái hiện tại dạng Badge */}
                        <div className="text-xs font-bold">
                          <span
                            className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 ${
                              order.status === "assigned"
                                ? "bg-[#F5EFEB] text-[#2F416D] border border-[#CBD9E6]"
                                : "bg-[#CBD9E6]/30 text-[#2F416D] border border-[#CBD9E6]"
                            }`}
                          >
                            <span className={`w-1.5 h-1.5 rounded-full ${order.status === "assigned" ? "bg-[#587C8D]" : "bg-[#2F416D]"}`} />
                            Trạng thái: {order.status === "assigned" ? "Đã phân công" : "Đã đến nơi"}
                          </span>
                        </div>

                        {/* Nút bấm tương tác */}
                        <div className="flex flex-wrap gap-1">
                          {/* Xem chỉ đường */}
                          <button
                            onClick={() => handleViewRoute(order)}
                            className="inline-flex items-center gap-1 rounded-lg border border-[#CBD9E6] bg-white px-2.5 py-1.5 text-xs font-bold text-[#2F416D] hover:bg-[#F5EFEB] transition"
                          >
                            <Compass size={11} className="text-[#587C8D]" /> Xem chỉ đường
                          </button>

                          {/* Xác nhận đến nơi */}
                          <button
                            onClick={() => handleArrive(order.id)}
                            disabled={!isCurrentExecuting || order.status !== "assigned"}
                            className="rounded-lg bg-[#2F416D] hover:bg-[#2F416D]/90 px-2.5 py-1.5 text-xs font-bold text-white transition disabled:opacity-40 disabled:cursor-not-allowed shadow-xs"
                          >
                            Xác nhận đến nơi
                          </button>

                          {/* Xác nhận hoàn thành */}
                          <button
                            onClick={() => handleComplete(order.id)}
                            disabled={!isCurrentExecuting || order.status !== "arrived"}
                            className="rounded-lg border border-[#2F416D] px-2.5 py-1 text-xs font-extrabold text-[#2F416D] transition hover:bg-[#2F416D]/5 disabled:opacity-35 disabled:cursor-not-allowed"
                          >
                            Xác nhận hoàn thành
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })
              )
            ) : (
              // TAB LỊCH SỬ NHẬN ĐƠN (Completed Orders - Hiển thị dạng danh sách, bấm mới hiện chi tiết)
              completedOrders.length === 0 ? (
                <div className="rounded-xl border border-dashed border-[#CBD9E6] bg-white p-6 text-center flex flex-col items-center justify-center">
                  <History size={32} className="text-[#CBD9E6] mb-1.5" />
                  <h3 className="text-sm font-bold text-[#2F416D]">Lịch sử trống</h3>
                  <p className="text-[11px] text-[#587C8D] max-w-xs mt-0.5">
                    Chưa ghi nhận đơn hàng nào hoàn thành trong ca làm việc hôm nay.
                  </p>
                </div>
              ) : (
                <div className="space-y-1.5">
                  <div className="px-1 text-[12px] font-bold text-[#587C8D] ">
                    Danh sách đơn hoàn thành
                  </div>

                  {completedOrders.map((order) => {
                    const isExpanded = expandedHistoryId === order.id;
                    return (
                      <div
                        key={order.id}
                        onClick={() => toggleExpandHistory(order.id)}
                        className={`rounded-lg border transition-all duration-200 bg-white p-2.5 cursor-pointer select-none ${
                          isExpanded
                            ? "border-[#2F416D] shadow-xs"
                            : "border-[#CBD9E6] hover:border-[#587C8D]"
                        }`}
                      >
                        {/* Hàng tóm tắt (Luôn hiển thị) */}
                        <div className="flex flex-col md:flex-row md:items-center justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <span className="text-[8px] font-extrabold uppercase tracking-wider text-[#2F416D] bg-[#CBD9E6]/30 px-1 py-0.5 rounded border border-[#CBD9E6]/60">
                              {order.id}
                            </span>
                            <div>
                              <h3 className="text-xs font-extrabold text-[#2F416D]">{order.service}</h3>
                              <p className="text-[10px] text-[#587C8D]">Khách hàng: {order.customer}</p>
                            </div>
                          </div>

                          <div className="flex items-center justify-between md:justify-end gap-2 border-t md:border-t-0 pt-1 md:pt-0 border-[#CBD9E6]/30">
                            <span className="inline-flex items-center gap-1 text-[9px] text-emerald-700 font-bold bg-emerald-50 border border-emerald-100 px-1.5 py-0.5 rounded-full">
                              <CheckCircle2 size={10} /> Thành công
                            </span>

                            {isExpanded ? (
                              <ChevronUp size={14} className="text-[#587C8D]" />
                            ) : (
                              <ChevronDown size={14} className="text-[#587C8D]" />
                            )}
                          </div>
                        </div>

                        {/* Phần Chi tiết mở rộng (Chỉ hiển thị khi bấm chọn) */}
                        {isExpanded && (
                          <div className="mt-2.5 pt-2.5 border-t border-[#CBD9E6]/50 space-y-2 animate-fadeIn">
                            <div className="grid gap-2 sm:grid-cols-2 text-[10px]">
                              <div className="rounded bg-[#F5EFEB]/50 p-2 border border-[#CBD9E6]/40">
                                <span className="text-[#587C8D] font-medium block">Địa điểm thực hiện:</span>
                                <p className="font-semibold text-[#2F416D] mt-0.5">{order.address}</p>
                              </div>
                              <div className="rounded bg-[#F5EFEB]/50 p-2 border border-[#CBD9E6]/40">
                                <span className="text-[#587C8D] font-medium block">Nhà cung cấp & Liên hệ:</span>
                                <p className="font-semibold text-[#2F416D] mt-0.5">{order.provider} ({order.phone})</p>
                              </div>
                            </div>

                            {order.notes && (
                              <div className="text-[10px] bg-[#F5EFEB]/30 p-2 rounded border-l-2 border-[#2F416D] text-[#587C8D]">
                                <strong>Ghi chú dịch vụ:</strong> {order.notes}
                              </div>
                            )}

                            <div className="flex items-center gap-3 text-[9px] text-[#587C8D] px-0.5 pt-0.5">
                              <span className="flex items-center gap-1">
                                <MapPin size={10} /> Khoảng cách: <strong>{order.distance}</strong>
                              </span>
                              <span className="flex items-center gap-1">
                                <Clock size={10} /> Giờ hoàn thành dự kiến: <strong>{order.eta}</strong>
                              </span>
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )
            )}
          </div>

          {/* Right Column: Bản đồ chỉ đường thông minh và hướng dẫn (CHỈ HIỂN THỊ KHI Ở TAB ĐƠN ĐANG THỰC HIỆN) */}
          {activeTab === "current" && (
            <div className="space-y-3">

              {/* Bản đồ định vị tương tác */}
              <div className="rounded-xl border border-[#CBD9E6] bg-white p-3 shadow-xs sticky top-3">
                <div className="flex items-center justify-between gap-1.5 border-b border-[#CBD9E6]/50 pb-2">
                  <div>
                    <p className="text-[8px] uppercase tracking-wider font-extrabold text-[#587C8D]">Chỉ đường GPS</p>
                    <h3 className="text-xs font-extrabold text-[#2F416D]">Tuyến đường thực tế</h3>
                  </div>
                  <Compass size={14} className="text-[#587C8D]" />
                </div>

                {/* Khối Bản đồ (Giả lập SVG tương tác chất lượng cao) */}
                <div className="mt-2.5 relative overflow-hidden rounded-lg border border-[#CBD9E6]/60 bg-[#F5EFEB]/50 h-[220px]">
                  {selectedOrderForMap ? (
                    <div className="absolute inset-0 flex flex-col justify-between p-2.5">

                      {/* Bản đồ mô phỏng bằng SVG */}
                      <div className="absolute inset-0 z-0">
                        <svg width="100%" height="100%" viewBox="0 0 200 200" className="opacity-90">
                          {/* Lưới đường xá đô thị */}
                          <path d="M 0,50 L 200,50" stroke="#CBD9E6" strokeWidth="2" />
                          <path d="M 0,140 L 200,140" stroke="#CBD9E6" strokeWidth="3" />
                          <path d="M 40,0 L 40,200" stroke="#CBD9E6" strokeWidth="2" />
                          <path d="M 150,0 L 150,200" stroke="#CBD9E6" strokeWidth="3" />
                          <path d="M 0,100 Q 100,20 200,100" fill="none" stroke="#CBD9E6" strokeWidth="1" strokeDasharray="3,3" />

                          {/* Công viên / Khu vực xanh giả lập */}
                          <rect x="60" y="70" width="70" height="50" rx="6" fill="#CBD9E6" opacity="0.3" />
                          <text x="95" y="95" fill="#587C8D" fontSize="4.5" fontWeight="bold" opacity="0.6">Khu Vực Xanh</text>

                          {/* Tuyến đường di chuyển động */}
                          {showDirections && (
                            <>
                              <path
                                d="M 40,140 Q 90,140 150,140"
                                fill="none"
                                stroke="#2F416D"
                                strokeWidth="2"
                                strokeLinecap="round"
                                className="animate-[dash_2s_linear_infinite]"
                                strokeDasharray="6,4"
                              />
                              {/* Marker Nhân viên di động */}
                              <circle cx="95" cy="140" r="3" fill="#2F416D" className="animate-pulse" />
                            </>
                          )}

                          {/* Điểm xuất phát của nhân viên */}
                          <circle cx="40" cy="140" r="3.5" fill="#587C8D" />
                          <circle cx="40" cy="140" r="7" fill="#587C8D" fillOpacity="0.15" />

                          {/* Điểm đích đến của Khách hàng */}
                          <circle cx="150" cy="140" r="4.5" fill="#2F416D" />
                          <circle cx="150" cy="140" r="9" fill="#2F416D" fillOpacity="0.15" />
                        </svg>

                        {/* Tooltip ghim vị trí */}
                        <div className="absolute top-[35%] left-[15%] bg-[#587C8D] text-white text-[7px] px-1 py-0.5 rounded shadow-xs font-semibold">
                          Vị trí của bạn
                        </div>

                        <div className="absolute top-[35%] right-[10%] bg-[#2F416D] text-white text-[7px] px-1.5 py-0.5 rounded shadow-xs font-semibold border border-[#CBD9E6]">
                          {selectedOrderForMap.id}
                        </div>
                      </div>

                      {/* Header nổi trên bản đồ */}
                      <div className="z-10 flex justify-between items-start">
                        <div className="bg-white/95 backdrop-blur-xs p-1 rounded-md shadow-xs border border-[#CBD9E6] max-w-[80%]">
                          <p className="text-[8px] text-[#587C8D] font-bold uppercase">Điểm đến</p>
                          <p className="text-[10px] font-black text-[#2F416D] truncate">{selectedOrderForMap.address}</p>
                        </div>

                        {/* Nút giả lập mở Map ngoài */}
                        <a
                          href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(selectedOrderForMap.address)}`}
                          target="_blank"
                          rel="noreferrer"
                          className="bg-white p-1 rounded-md shadow-xs hover:bg-[#F5EFEB] transition border border-[#CBD9E6]"
                          title="Mở Google Maps"
                        >
                          <ExternalLink size={10} className="text-[#2F416D]" />
                        </a>
                      </div>

                      {/* Footer nổi hiển thị tình trạng di chuyển */}
                      <div className="z-10 bg-white/95 backdrop-blur-xs p-1.5 rounded-md shadow-xs border border-[#CBD9E6] w-full mt-auto flex items-center justify-between">
                        <div>
                          <p className="text-[7px] font-bold text-[#587C8D] uppercase">Khoảng cách còn lại</p>
                          <p className="text-[11px] font-black text-[#2F416D]">{selectedOrderForMap.distance}</p>
                        </div>
                        <div className="text-right">
                          <p className="text-[7px] font-bold text-[#587C8D] uppercase">Thời gian dự kiến</p>
                          <p className="text-[11px] font-black text-[#587C8D]">{selectedOrderForMap.eta}</p>
                        </div>
                      </div>

                    </div>
                  ) : (
                    <div className="absolute inset-0 flex flex-col items-center justify-center p-3 text-center">
                      <Navigation size={20} className="text-[#587C8D] animate-bounce" />
                      <p className="mt-1.5 text-xs font-bold text-[#2F416D]">Chưa chọn tuyến đường</p>
                      <p className="mt-0.5 text-[9px] text-[#587C8D] max-w-[140px]">
                        Hãy nhấn nút "Xem chỉ đường" ở đơn hàng bạn muốn đi để hiển thị bản đồ định vị.
                      </p>
                    </div>
                  )}
                </div>

                {/* Nhanh chóng cập nhật lộ trình nếu có đơn hàng */}
                {selectedOrderForMap && (
                  <div className="mt-2 bg-[#CBD9E6]/30 p-1.5 rounded-md flex items-center justify-between text-[10px] text-[#2F416D] border border-[#CBD9E6]/60">
                    <span className="font-semibold">Đang kết nối bản đồ đơn {selectedOrderForMap.id}</span>
                    <button
                      onClick={() => setShowDirections(!showDirections)}
                      className="bg-white border border-[#CBD9E6] hover:bg-[#F5EFEB] text-[#2F416D] font-bold px-1 py-0.5 rounded text-[9px] transition"
                    >
                      {showDirections ? "Ẩn" : "Mô phỏng"}
                    </button>
                  </div>
                )}
              </div>

              {/* Cẩm nang chỉ dẫn nhanh */}
              <div className="rounded-xl border border-[#CBD9E6] bg-white p-3 shadow-xs">
                <h4 className="text-xs font-extrabold text-[#2F416D] flex items-center gap-1">
                  <Info size={12} className="text-[#587C8D]" /> Hướng dẫn di chuyển & nghiệp vụ
                </h4>
                <div className="mt-2 space-y-2 text-[10px] text-[#587C8D]">
                  <div className="flex gap-1.5">
                    <span className="flex h-3.5 w-3.5 shrink-0 items-center justify-center rounded-full bg-[#CBD9E6]/50 font-bold text-[#2F416D] border border-[#CBD9E6] text-[9px]">1</span>
                    <p>Mỗi thời điểm <strong>chỉ thực hiện tối đa 1 đơn</strong>. Không nhận dồn nhiều đơn cùng lúc.</p>
                  </div>
                  <div className="flex gap-1.5">
                    <span className="flex h-3.5 w-3.5 shrink-0 items-center justify-center rounded-full bg-[#CBD9E6]/50 font-bold text-[#2F416D] border border-[#CBD9E6] text-[9px]">2</span>
                    <p>Bấm <strong>"Xác nhận đến nơi"</strong> khi đã có mặt tại nhà khách hàng.</p>
                  </div>
                  <div className="flex gap-1.5">
                    <span className="flex h-3.5 w-3.5 shrink-0 items-center justify-center rounded-full bg-[#CBD9E6]/50 font-bold text-[#2F416D] border border-[#CBD9E6] text-[9px]">3</span>
                    <p>Hoàn thành dọn dẹp và bấm <strong>"Xác nhận hoàn thành"</strong> trước khi rời đi.</p>
                  </div>
                </div>
              </div>

            </div>
          )}

        </div>
      </div>
    </div>
  );
}
