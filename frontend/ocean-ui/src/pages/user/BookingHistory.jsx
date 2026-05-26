import { useState } from "react";
import {
    Calendar,
    Clock,
    MapPin,
    Phone,
    MessageSquare,
    RefreshCw,
    Trash2,
    Star,
    CheckCircle2,
    AlertCircle,
    FileText,
    ChevronRight,
    Search
} from "lucide-react";

// Dữ liệu giả lập lịch sử đặt dịch vụ tại nhà
const MOCK_HISTORY_BOOKINGS = [
    {
        id: "BK-8492",
        providerName: "CleanHome Việt Nam",
        providerAvatar: "https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=100&auto=format&fit=crop&q=60",
        serviceTitle: "Dọn dẹp căn hộ toàn diện 3 phòng ngủ",
        category: "cleaning",
        status: "pending", // Chờ xác nhận
        price: 450000,
        date: "26/05/2026",
        time: "08:30 - 11:30",
        address: "Căn hộ 1205, Tòa S2.05 Vinhomes, Gia Lâm, Hà Nội",
        notes: "Nhà có nuôi mèo, vui lòng hút bụi kỹ thảm phòng khách giúp em.",
        phone: "0912.345.678"
    },
    {
        id: "BK-9031",
        providerName: "Viện Tóc HairStar",
        providerAvatar: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=100&auto=format&fit=crop&q=80",
        serviceTitle: "Combo Cắt tạo kiểu Hàn Quốc & Uốn Sidepart tại nhà",
        category: "beauty",
        status: "arriving", // Đang đến
        price: 350000,
        date: "25/05/2026",
        time: "14:00 - 15:30",
        address: "Số 42 Ngõ 102 Phố Chùa Láng, Đống Đa, Hà Nội",
        phone: "0988.777.666"
    },
    {
        id: "BK-3829",
        providerName: "Sửa Điều Hòa Bách Khoa",
        providerAvatar: "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=100&auto=format&fit=crop&q=60",
        serviceTitle: "Vệ sinh 2 máy lạnh Daikin 9000 BTU & Nạp gas bổ sung",
        category: "repair",
        status: "inprogress", // Đang thực hiện
        price: 280000,
        date: "25/05/2026",
        time: "09:00 - 10:30",
        address: "Biệt thự liền kề 03, KĐT Trung Hòa Nhân Chính, Cầu Giấy, Hà Nội",
        phone: "0904.555.999"
    },
    {
        id: "BK-1102",
        providerName: "Spa Thú Cưng PetCare",
        providerAvatar: "https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=100&auto=format&fit=crop&q=60",
        serviceTitle: "Combo Tắm sấy, cắt tỉa lông & Vệ sinh tai cho mèo",
        category: "pet",
        status: "completed", // Đã hoàn thành
        price: 180000,
        date: "20/05/2026",
        time: "15:00 - 16:30",
        address: "P.803, Chung cư Mipec Riverside, Long Biên, Hà Nội",
        phone: "0963.222.111",
        isRated: true,
        ratingScore: 5
    },
    {
        id: "BK-5541",
        providerName: "MUA Trâm Anh",
        providerAvatar: "https://images.unsplash.com/photo-1508214751196-bcfd4ca60f91?w=100&auto=format&fit=crop&q=60",
        serviceTitle: "Trang điểm cá nhân đi tiệc cưới nhẹ nhàng phong cách Thái",
        category: "beauty",
        status: "cancelled", // Đã hủy
        price: 300000,
        date: "18/05/2026",
        time: "11:00 - 12:30",
        address: "Số 15 Hàng Bông, Hoàn Kiếm, Hà Nội",
        phone: "0975.111.222",
        cancelReason: "Thay đổi kế hoạch đột xuất."
    }
];

export default function BookingHistory() {
    // Trạng thái tab đang hoạt động
    const [activeTab, setActiveTab] = useState("all");
    const [searchQuery, setSearchQuery] = useState("");
    const [selectedBooking, setSelectedBooking] = useState(null);

    // Cấu hình danh sách tab điều hướng
    const TABS = [
        { id: "all", label: "Tất cả" },
        { id: "pending", label: "Chờ xác nhận" },
        { id: "arriving", label: "Đang đến" },
        { id: "inprogress", label: "Đang thực hiện" },
        { id: "completed", label: "Đã hoàn thành" },
        { id: "cancelled", label: "Đã hủy" }
    ];

    // Lọc danh sách dịch vụ dựa trên Tab hoạt động và từ khóa tìm kiếm
    const filteredBookings = MOCK_HISTORY_BOOKINGS.filter(booking => {
        const matchTab = activeTab === "all" || booking.status === activeTab;
        const matchSearch =
            booking.serviceTitle.toLowerCase().includes(searchQuery.toLowerCase()) ||
            booking.providerName.toLowerCase().includes(searchQuery.toLowerCase()) ||
            booking.id.toLowerCase().includes(searchQuery.toLowerCase());
        return matchTab && matchSearch;
    });

    // Hàm nhận diện Badge trạng thái
    const getStatusConfig = (status) => {
        switch (status) {
            case "pending":
                return {
                    label: "Chờ xác nhận",
                    bg: "bg-amber-50 text-amber-600 border-amber-200",
                    dotBg: "bg-amber-500"
                };
            case "arriving":
                return {
                    label: "Đang đến",
                    bg: "bg-sky-50 text-navy border-sky",
                    dotBg: "bg-teal"
                };
            case "inprogress":
                return {
                    label: "Đang thực hiện",
                    bg: "bg-indigo-50 text-indigo-600 border-indigo-200",
                    dotBg: "bg-indigo-500"
                };
            case "completed":
                return {
                    label: "Đã hoàn thành",
                    bg: "bg-emerald-50 text-emerald-600 border-emerald-200",
                    dotBg: "bg-emerald-500"
                };
            case "cancelled":
                return {
                    label: "Đã hủy",
                    bg: "bg-rose-50 text-rose-600 border-rose-200",
                    dotBg: "bg-rose-500"
                };
            default:
                return {
                    label: "Không xác định",
                    bg: "bg-gray-50 text-gray-600 border-gray-200",
                    dotBg: "bg-gray-500"
                };
        }
    };

    return (
        <div className="h-[calc(100vh-112px)] bg-beige font-sans flex flex-col overflow-hidden select-none">

            {/* PHẦN ĐẦU TRANG (HEADER - CỐ ĐỊNH CO BỚT PADDING & DÙNG BIẾN COLOR @THEME) */}
            <div className="w-full bg-white border-b border-sky shrink-0 shadow-sm z-30">
                <div className="max-w-7xl mx-auto py-2">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">

                        {/* Tiêu đề trang */}
                        <div className="flex items-center gap-2">
                            <div className="p-1.5 bg-navy/10 text-navy rounded-lg">
                                <FileText size={16} className="stroke-[2.5]" />
                            </div>
                            <div>
                                <h1 className="text-sm font-extrabold text-navy uppercase tracking-tight">Lịch sử đặt dịch vụ</h1>
                            </div>
                        </div>

                        {/* Thanh tìm kiếm nhanh */}
                        <div className="relative w-full sm:w-100">
                            <input
                                type="text"
                                placeholder="Tìm kiếm đơn đặt dịch vụ ..."
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                className="w-full bg-beige/50 border border-sky rounded-lg py-1 pl-8 pr-3 text-[11px] font-semibold text-navy outline-none focus:border-navy transition-colors"
                            />
                            <Search size={12} className="absolute left-2.5 top-2 text-teal" />
                        </div>

                    </div>

                    {/* THANH ĐIỀU HƯỚNG TABS (CỐ ĐỊNH GIẢM CỠ CHỮ & PADDING) */}
                    <div className="flex items-center gap-1 overflow-x-auto pb-1 scrollbar-none border-t border-slate-100 pt-2">
                        {TABS.map((tab) => (
                            <button
                                key={tab.id}
                                onClick={() => {
                                    setActiveTab(tab.id);
                                    setSelectedBooking(null);
                                }}
                                className={`px-2.5 py-1 rounded-md text-[11px] font-bold transition-all duration-200 shrink-0 border ${activeTab === tab.id
                                    ? "bg-navy text-white border-navy shadow-sm"
                                    : "bg-white text-teal border-sky hover:bg-beige"
                                    }`}
                            >
                                {tab.label}
                            </button>
                        ))}
                    </div>

                </div>
            </div>

            {/* PHẦN THÂN TRANG (BODY - CUỘN CHIA CỘT ĐỘC LẬP) */}
            <main className="flex-1 max-w-7xl w-full mx-auto py-3 flex flex-col lg:flex-row gap-3 overflow-hidden">

                {/* DANH SÁCH ĐƠN HÀNG BÊN TRÁI (TỰ CUỘN DỌC ĐỘC LẬP) */}
                <div className="flex-1 overflow-y-auto pr-1 space-y-2 h-full pb-4 scrollbar-thin">
                    {filteredBookings.length === 0 ? (
                        <div className="bg-white rounded-xl border border-sky p-8 text-center text-teal shadow-sm">
                            <div className="p-2.5 bg-beige rounded-full w-10 h-10 flex items-center justify-center mx-auto mb-2">
                                <FileText size={20} className="text-navy" />
                            </div>
                            <h3 className="font-extrabold text-xs text-navy mb-0.5">Không tìm thấy lịch sử đặt</h3>
                            <p className="text-[10px]">Không có dữ liệu dịch vụ nào phù hợp</p>
                        </div>
                    ) : (
                        filteredBookings.map((booking) => {
                            const statusCfg = getStatusConfig(booking.status);
                            return (
                                <div
                                    key={booking.id}
                                    onClick={() => setSelectedBooking(booking)}
                                    className={`bg-white border rounded-xl p-2.5 cursor-pointer transition-all duration-300 relative group flex flex-col justify-between ${selectedBooking?.id === booking.id
                                        ? "border-navy ring-2 ring-navy/10 shadow-sm"
                                        : "border-sky shadow-sm hover:border-teal hover:shadow-sm"
                                        }`}
                                >
                                    {/* Đầu thẻ: Mã đơn & Trạng thái */}
                                    <div className="flex items-center justify-between gap-2 pb-1.5 border-b border-slate-100">
                                        <div className="flex items-center gap-1">
                                            <span className="text-[9px] font-bold text-navy bg-sky/35 px-1 py-0.5 rounded uppercase">
                                                Mã đơn: {booking.id}
                                            </span>
                                            <span className="text-[9px] text-gray-400 font-bold">{booking.date}</span>
                                        </div>

                                        {/* Badge Trạng thái */}
                                        <span className={`text-[9px] font-bold px-1.5 py-0.5 rounded-full border flex items-center gap-1 ${statusCfg.bg}`}>
                                            <span className={`w-1 h-1 rounded-full ${statusCfg.dotBg}`} />
                                            {statusCfg.label}
                                        </span>
                                    </div>

                                    {/* Chi tiết Nhà cung cấp & Gói dịch vụ */}
                                    <div className="flex gap-2 py-2">
                                        <img
                                            src={booking.providerAvatar}
                                            alt={booking.providerName}
                                            className="w-8 h-8 rounded-full object-cover border border-sky shrink-0"
                                        />
                                        <div className="min-w-0 flex-1">
                                            <div className="flex items-center gap-1">
                                                <h3 className="font-extrabold text-[11px] text-navy truncate">{booking.providerName}</h3>
                                                <CheckCircle2 size={9} className="text-emerald-500 fill-emerald-50 shrink-0" />
                                            </div>
                                            <h4 className="font-bold text-[11px] text-slate-700 mt-0.5 line-clamp-1 group-hover:text-teal transition-colors">
                                                {booking.serviceTitle}
                                            </h4>

                                            <div className="flex flex-wrap gap-x-2 gap-y-0.5 mt-1.5 text-[9px] text-teal font-bold">
                                                <span className="flex items-center gap-0.5">
                                                    <Clock size={10} /> {booking.time}
                                                </span>
                                                <span className="flex items-center gap-0.5 truncate max-w-[400px]">
                                                    <MapPin size={10} /> {booking.address}
                                                </span>
                                            </div>
                                        </div>
                                    </div>

                                    {/* Đáy thẻ: Giá cả & Các phím tương tác nhanh */}
                                    <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-100" onClick={(e) => e.stopPropagation()}>
                                        <div className="flex items-baseline gap-0.5">
                                            <span className="text-[10px] text-gray-400 font-bold">Tổng thanh toán: </span>
                                            <span className="text-[10px] font-black text-red-500">{booking.price.toLocaleString('vi-VN')}đ</span>
                                        </div>

                                        {/* Nút tác vụ tương thích với Trạng thái */}
                                        <div className="flex items-center gap-1">

                                            <button className="flex items-center justify-center gap-0.5 px-1.5 py-0.5 border border-sky hover:bg-beige text-navy text-[9px] font-bold rounded transition-colors">
                                                <MessageSquare size={10} />
                                                Liên hệ
                                            </button>

                                            {booking.status === "pending" && (
                                                <button className="flex items-center justify-center gap-0.5 px-1.5 py-0.5 border border-rose-200 hover:bg-rose-50 text-rose-600 text-[9px] font-bold rounded transition-colors">
                                                    <Trash2 size={10} />
                                                    Hủy
                                                </button>
                                            )}

                                            {booking.status === "completed" && !booking.isRated && (
                                                <button className="flex items-center justify-center gap-0.5 px-1.5 py-0.5 bg-amber-500 hover:bg-amber-600 text-white text-[9px] font-bold rounded transition-colors shadow-sm">
                                                    <Star size={10} className="fill-current" />
                                                    Đánh giá
                                                </button>
                                            )}

                                            {(booking.status === "completed" || booking.status === "cancelled") && (
                                                <button className="flex items-center justify-center gap-0.5 px-1.5 py-0.5 bg-navy hover:bg-teal text-white text-[9px] font-bold rounded transition-colors shadow-sm">
                                                    <RefreshCw size={10} />
                                                    Đặt lại
                                                </button>
                                            )}

                                        </div>
                                    </div>
                                </div>
                            );
                        })
                    )}
                </div>

                {/* BẢNG CHI TIẾT ĐƠN HÀNG BÊN PHẢI (CỐ ĐỊNH HOÀN TOÀN TRÊN VIEWPORT) */}
                <div className="w-full lg:w-[380px] h-[88%] shrink-0 flex flex-col bg-white rounded-xl border border-sky shadow-sm overflow-hidden mb-4 lg:mb-0">
                    {selectedBooking ? (
                        <div className="flex flex-col h-full overflow-hidden bg-white rounded-lg border border-slate-100">
                            {/* Khung tiêu đề chi tiết cố định - Đồng bộ tone màu sạch sẽ */}
                            <div className="flex justify-between items-center p-2.5 border-b border-slate-100 shrink-0 bg-slate-50/40">
                                <h3 className="font-bold text-[10px] text-slate-700 uppercase tracking-wider">
                                    Chi tiết đơn dịch vụ
                                </h3>
                                <span className="text-[9px] font-mono font-medium text-slate-400">
                                    #{selectedBooking.id}
                                </span>
                            </div>

                            {/* Khung nội dung cuộn nội bộ */}
                            <div className="flex-1 overflow-y-auto p-2.5 space-y-3 scrollbar-thin">
                                {/* Nhà cung cấp - Tách biệt avatar và thông tin bằng độ tương phản nhạt */}
                                <div className="flex items-center gap-2 pb-0.5">
                                    <img
                                        src={selectedBooking.providerAvatar}
                                        alt={selectedBooking.providerName}
                                        className="w-7 h-7 rounded-full object-cover ring-1 ring-slate-100"
                                    />
                                    <div className="min-w-0 flex-1">
                                        <h4 className="font-bold text-[11px] text-slate-800 truncate">{selectedBooking.providerName}</h4>
                                        <span className="text-[8px] text-slate-400 font-medium block mt-0.5">Liên hệ: {selectedBooking.phone}</span>
                                    </div>
                                </div>

                                {/* Chi tiết gói và lịch hẹn - Thay nền beige chói bằng màu slate dịu mắt, bớt kẻ dashed gây rối */}
                                <div className="bg-slate-50/70 border border-slate-100 rounded-md p-2 space-y-2 text-[10px] text-slate-600">
                                    <div className="text-slate-800 font-bold pb-1.5 border-b border-slate-200/60">
                                        {selectedBooking.serviceTitle}
                                    </div>

                                    <div className="flex justify-between items-center">
                                        <span className="text-slate-400 font-normal">Ngày thực hiện:</span>
                                        <span className="font-semibold text-slate-700">{selectedBooking.date}</span>
                                    </div>

                                    <div className="flex justify-between items-center">
                                        <span className="text-slate-400 font-normal">Khung giờ:</span>
                                        <span className="font-semibold text-slate-700">{selectedBooking.time}</span>
                                    </div>

                                    <div className="pt-1.5 border-t border-slate-200/60">
                                        <span className="text-slate-400 font-normal block mb-0.5">Địa chỉ dịch vụ:</span>
                                        <span className="text-slate-700 font-semibold leading-relaxed block text-[9px]">
                                            {selectedBooking.address}
                                        </span>
                                    </div>
                                </div>

                                {/* Ghi chú - Bo góc nhỏ lại theo tỷ lệ component, giảm độ đậm */}
                                {selectedBooking.notes && (
                                    <div className="text-[10px] bg-amber-50/50 border border-amber-100 rounded-md p-2 text-amber-900">
                                        <strong className="block mb-0.5 font-bold text-amber-800">Ghi chú:</strong>
                                        <p className="font-medium leading-relaxed text-amber-700">{selectedBooking.notes}</p>
                                    </div>
                                )}

                                {/* Lý do hủy */}
                                {selectedBooking.status === "cancelled" && selectedBooking.cancelReason && (
                                    <div className="text-[10px] bg-rose-50/60 border border-rose-100 rounded-md p-2 text-rose-900 flex items-start gap-1.5">
                                        <AlertCircle size={12} className="shrink-0 mt-0.5 text-rose-500" />
                                        <div>
                                            <strong className="font-bold text-rose-800">Lý do hủy đơn:</strong>
                                            <p className="font-medium leading-relaxed mt-0.5 text-rose-700">{selectedBooking.cancelReason}</p>
                                        </div>
                                    </div>
                                )}

                                {/* Hóa đơn thanh toán - Làm sạch phần tính tiền, tăng kích thước điểm nhấn cuối */}
                                <div className="border-t border-slate-100 pt-2 space-y-1.5 text-[10px] text-slate-600">
                                    <div className="flex justify-between items-center">
                                        <span className="text-slate-400 font-normal">Phí dịch vụ:</span>
                                        <span className="font-semibold text-slate-700">{selectedBooking.price.toLocaleString('vi-VN')}đ</span>
                                    </div>

                                    <div className="flex justify-between items-center">
                                        <span className="text-slate-400 font-normal">Phí di chuyển:</span>
                                        <span className="font-semibold text-emerald-600 bg-emerald-50 px-1 py-0.2 rounded text-[9px]">Miễn phí</span>
                                    </div>

                                    <div className="flex justify-between items-center border-t border-slate-100 pt-2 mt-0.5">
                                        <span className="font-bold text-slate-700 text-[10px]">Tổng thanh toán:</span>
                                        <span className="text-[12px] font-black text-rose-600">
                                            {selectedBooking.price.toLocaleString('vi-VN')}đ
                                        </span>
                                    </div>
                                </div>
                            </div>
                        </div>
                    ) : (
                        <div className="h-full flex flex-col items-center justify-center text-center p-4 text-teal">
                            <div className="p-2 bg-beige rounded-full w-8 h-8 flex items-center justify-center mx-auto mb-1.5">
                                <AlertCircle size={14} className="text-navy" />
                            </div>
                            <h4 className="font-bold text-[12px] text-navy mb-0.5">Xem chi tiết đơn</h4>
                            <p className="text-[10px] leading-relaxed max-w-[200px]">Nhấp vào một đơn đặt lịch từ danh sách bên trái để kiểm tra hóa đơn và chi tiết đầy đủ</p>
                        </div>
                    )}
                </div>

            </main>

        </div>
    );
}