import {
    AlertCircle,
    CheckCircle2,
    ChevronRight,
    Clock,
    FileText,
    MapPin,
    MessageSquare,
    RefreshCw,
    Search,
    Star,
    Trash2,
    X // Thêm icon X để đóng chi tiết trên mobile
} from "lucide-react";
import { useState } from "react";

// Dữ liệu giả lập lịch sử đặt dịch vụ tại nhà
const MOCK_HISTORY_BOOKINGS = [
    {
        id: "BK-8492",
        providerName: "CleanHome Việt Nam",
        providerAvatar: "/avata-provider/dondep.png",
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
        providerAvatar: "/avata-provider/hair.jpg",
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
        providerAvatar: "/avata-provider/maylanh.jpg",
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
        providerAvatar: "/avata-provider/spathucung.jpg",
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
        providerAvatar: "/avata-provider/makeup.jpg",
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
        <div className="h-screen lg:h-[calc(100vh-112px)] bg-beige font-sans flex flex-col overflow-hidden select-none">

            {/* PHẦN ĐẦU TRANG (HEADER - Responsive padding cho Mobile) */}
            <div className="w-full bg-white border-b border-sky shrink-0 shadow-sm z-30 px-4 lg:px-0">
                <div className="max-w-7xl mx-auto py-3 lg:py-2">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-2 mb-2">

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
                        <div className="relative w-full sm:w-80 lg:w-100">
                            <input
                                type="text"
                                placeholder="Tìm kiếm đơn đặt dịch vụ ..."
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                className="w-full bg-beige/50 border border-sky rounded-lg py-2 lg:py-1 pl-9 pr-3 text-[12px] lg:text-[11px] font-semibold text-navy outline-none focus:border-navy transition-colors"
                            />
                            <Search size={14} className="absolute left-3 top-2.5 lg:top-2 text-teal" />
                        </div>

                    </div>

                    {/* THANH ĐIỀU HƯỚNG TABS (Hỗ trợ vuốt ngang mượt mà trên Mobile) */}
                    <div className="flex items-center gap-1.5 overflow-x-auto pb-2 lg:pb-1 scrollbar-none border-t border-slate-100 pt-2 -mx-4 px-4 lg:mx-0 lg:px-0">
                        {TABS.map((tab) => (
                            <button
                                key={tab.id}
                                onClick={() => {
                                    setActiveTab(tab.id);
                                    setSelectedBooking(null);
                                }}
                                className={`px-3.5 py-1.5 lg:px-2.5 lg:py-1 rounded-md text-[12px] lg:text-[11px] font-bold transition-all duration-200 shrink-0 border ${activeTab === tab.id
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

            {/* PHẦN THÂN TRANG */}
            <main className="flex-1 max-w-7xl w-full mx-auto p-3 lg:py-3 flex flex-col lg:flex-row gap-3 overflow-hidden">

                {/* DANH SÁCH ĐƠN HÀNG (Dạng Feed diễn đàn trên Mobile, cuộn độc lập trên Desktop) */}
                <div className="flex-1 overflow-y-auto pr-0 lg:pr-1 space-y-2.5 h-full pb-24 lg:pb-4 scrollbar-thin">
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
                                    className={`bg-white border rounded-xl p-3 lg:p-2.5 cursor-pointer transition-all duration-300 relative group flex flex-col justify-between active:scale-[0.99] lg:active:scale-100 ${selectedBooking?.id === booking.id
                                        ? "border-navy ring-2 ring-navy/10 shadow-sm"
                                        : "border-sky shadow-sm hover:border-teal"
                                        }`}
                                >
                                    {/* Đầu thẻ: Mã đơn & Trạng thái */}
                                    <div className="flex items-center justify-between gap-2 pb-2 border-b border-slate-100">
                                        <div className="flex items-center gap-1.5">
                                            <span className="text-[10px] lg:text-[9px] font-bold text-navy bg-sky/35 px-1.5 py-0.5 rounded uppercase">
                                                Mã: {booking.id}
                                            </span>
                                            <span className="text-[10px] lg:text-[9px] text-gray-400 font-bold">{booking.date}</span>
                                        </div>

                                        {/* Badge Trạng thái */}
                                        <span className={`text-[10px] lg:text-[9px] font-bold px-2 py-0.5 lg:px-1.5 rounded-full border flex items-center gap-1 ${statusCfg.bg}`}>
                                            <span className={`w-1 h-1 rounded-full ${statusCfg.dotBg}`} />
                                            {statusCfg.label}
                                        </span>
                                    </div>

                                    {/* Chi tiết Nhà cung cấp & Gói dịch vụ */}
                                    <div className="flex gap-3 lg:gap-2 py-2.5 lg:py-2">
                                        <img
                                            src={booking.providerAvatar}
                                            alt={booking.providerName}
                                            className="w-12 h-12 lg:w-11 lg:h-11 rounded-full object-cover border border-sky shrink-0"
                                        />
                                        <div className="min-w-0 flex-1">
                                            <div className="flex items-center gap-1">
                                                <h3 className="font-extrabold text-[12px] lg:text-[11px] text-navy truncate">{booking.providerName}</h3>
                                                <CheckCircle2 size={10} className="text-emerald-500 fill-emerald-50 shrink-0" />
                                            </div>
                                            <h4 className="font-bold text-[12px] lg:text-[11px] text-slate-700 mt-0.5 line-clamp-2 lg:line-clamp-1 group-hover:text-teal transition-colors">
                                                {booking.serviceTitle}
                                            </h4>

                                            <div className="flex flex-col sm:flex-row sm:flex-wrap gap-y-1 gap-x-2 mt-2 text-[11px] lg:text-[9px] text-teal font-bold">
                                                <span className="flex items-center gap-1">
                                                    <Clock size={11} /> {booking.time}
                                                </span>
                                                <span className="flex items-center gap-1 truncate max-w-full lg:max-w-[400px]">
                                                    <MapPin size={11} /> <span className="truncate">{booking.address}</span>
                                                </span>
                                            </div>
                                        </div>

                                        {/* Icon chỉ hướng trên Mobile tạo cảm giác click xem chi tiết như diễn đàn */}
                                        <div className="flex lg:hidden items-center text-slate-300">
                                            <ChevronRight size={16} />
                                        </div>
                                    </div>

                                    {/* Đáy thẻ: Giá cả & Các phím tương tác nhanh */}
                                    <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100" onClick={(e) => e.stopPropagation()}>
                                        <div className="flex items-baseline gap-0.5">
                                            <span className="text-[11px] lg:text-[10px] text-gray-400 font-bold">Tổng: </span>
                                            <span className="text-[12px] lg:text-[10px] font-black text-red-500">{booking.price.toLocaleString('vi-VN')}đ</span>
                                        </div>

                                        {/* Nút tác vụ tương thích với Trạng thái */}
                                        <div className="flex items-center gap-1.5 lg:gap-1">
                                            <button className="flex items-center justify-center gap-1 px-2 py-1 lg:px-1.5 lg:py-0.5 border border-sky hover:bg-beige text-navy text-[10px] lg:text-[9px] font-bold rounded transition-colors">
                                                <MessageSquare size={11} />
                                                Liên hệ
                                            </button>

                                            {booking.status === "pending" && (
                                                <button className="flex items-center justify-center gap-1 px-2 py-1 lg:px-1.5 lg:py-0.5 border border-rose-200 hover:bg-rose-50 text-rose-600 text-[10px] lg:text-[9px] font-bold rounded transition-colors">
                                                    <Trash2 size={11} />
                                                    Hủy
                                                </button>
                                            )}

                                            {booking.status === "completed" && !booking.isRated && (
                                                <button className="flex items-center justify-center gap-1 px-2 py-1 lg:px-1.5 lg:py-0.5 bg-amber-500 hover:bg-amber-600 text-white text-[10px] lg:text-[9px] font-bold rounded transition-colors shadow-sm">
                                                    <Star size={11} className="fill-current" />
                                                    Đánh giá
                                                </button>
                                            )}

                                            {(booking.status === "completed" || booking.status === "cancelled") && (
                                                <button className="flex items-center justify-center gap-1 px-2 py-1 lg:px-1.5 lg:py-0.5 bg-navy hover:bg-teal text-white text-[10px] lg:text-[9px] font-bold rounded transition-colors shadow-sm">
                                                    <RefreshCw size={11} />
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

                {/* BẢNG CHI TIẾT ĐƠN HÀNG (Desktop giữ nguyên - Mobile biến đổi thành Bottom Sheet / Drawer vuốt lên siêu mượt) */}
                <div className={`
                    fixed inset-0 z-50 bg-black/40 backdrop-blur-xs transition-opacity duration-300 lg:relative lg:inset-auto lg:z-0 lg:bg-transparent lg:backdrop-blur-none
                    ${selectedBooking ? "opacity-100 pointer-events-auto" : "opacity-0 pointer-events-none lg:opacity-100 lg:pointer-events-auto"}
                    w-full lg:w-[380px] h-full lg:h-[88%] shrink-0 flex flex-col justify-end lg:justify-start
                `}>

                    {/* Nền mờ bấm để đóng nhanh chi tiết trên Mobile */}
                    <div className="absolute inset-0 lg:hidden" onClick={() => setSelectedBooking(null)} />

                    {selectedBooking ? (
                        <div className={`
                            bg-white rounded-t-2xl lg:rounded-xl border border-sky shadow-xl lg:shadow-sm flex flex-col max-h-[85vh] lg:h-full w-full overflow-hidden z-10 transform transition-transform duration-300
                            ${selectedBooking ? "translate-y-0" : "translate-y-full lg:translate-y-0"}
                        `}>
                            {/* Khung tiêu đề chi tiết cố định - Bổ sung nút Đóng (X) cho Mobile */}
                            <div className="flex justify-between items-center p-3.5 lg:p-2.5 border-b border-slate-100 shrink-0 bg-slate-50/40">
                                <div className="flex items-center gap-2">
                                    {/* Thanh kéo gờ nhận diện trên Mobile (UI Bottom Sheet) */}
                                    <div className="w-8 h-1 bg-slate-300 rounded-full absolute top-1.5 left-1/2 -translate-x-1/2 lg:hidden" />
                                    <h3 className="font-bold text-[11px] lg:text-[10px] text-slate-700 uppercase tracking-wider">
                                        Chi tiết đơn dịch vụ
                                    </h3>
                                </div>
                                <div className="flex items-center gap-2">
                                    <span className="text-[10px] lg:text-[9px] font-mono font-medium text-slate-400">
                                        #{selectedBooking.id}
                                    </span>
                                    <button
                                        onClick={() => setSelectedBooking(null)}
                                        className="p-1 text-slate-400 hover:text-slate-600 lg:hidden"
                                    >
                                        <X size={16} />
                                    </button>
                                </div>
                            </div>

                            {/* Khung nội dung cuộn nội bộ */}
                            <div className="flex-1 overflow-y-auto p-4 lg:p-2.5 space-y-3.5 lg:space-y-3 scrollbar-thin">
                                {/* Nhà cung cấp */}
                                <div className="flex items-center gap-2.5 pb-0.5">
                                    <img
                                        src={selectedBooking.providerAvatar}
                                        alt={selectedBooking.providerName}
                                        className="w-12 h-12 rounded-full object-cover ring-1 ring-slate-100"
                                    />
                                    <div className="min-w-0 flex-1">
                                        <h4 className="font-bold text-[12px] lg:text-[11px] text-slate-800 truncate">{selectedBooking.providerName}</h4>
                                        <span className="text-[10px] lg:text-[8px] text-slate-400 font-medium block mt-0.5">Liên hệ: {selectedBooking.phone}</span>
                                    </div>
                                </div>

                                {/* Chi tiết gói và lịch hẹn */}
                                <div className="bg-slate-50/70 border border-slate-100 rounded-md p-3 lg:p-2 space-y-2.5 lg:space-y-2 text-[11px] lg:text-[10px] text-slate-600">
                                    <div className="text-slate-800 font-bold pb-2 lg:pb-1.5 border-b border-slate-200/60 text-[12px] lg:text-[10px]">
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

                                    <div className="pt-2 lg:pt-1.5 border-t border-slate-200/60">
                                        <span className="text-slate-400 font-normal block mb-0.5">Địa chỉ dịch vụ:</span>
                                        <span className="text-slate-700 font-semibold leading-relaxed block text-[10px] lg:text-[9px]">
                                            {selectedBooking.address}
                                        </span>
                                    </div>
                                </div>

                                {/* Ghi chú */}
                                {selectedBooking.notes && (
                                    <div className="text-[11px] lg:text-[10px] bg-amber-50/50 border border-amber-100 rounded-md p-3 lg:p-2 text-amber-900">
                                        <strong className="block mb-0.5 font-bold text-amber-800">Ghi chú:</strong>
                                        <p className="font-medium leading-relaxed text-amber-700">{selectedBooking.notes}</p>
                                    </div>
                                )}

                                {/* Lý do hủy */}
                                {selectedBooking.status === "cancelled" && selectedBooking.cancelReason && (
                                    <div className="text-[11px] lg:text-[10px] bg-rose-50/60 border border-rose-100 rounded-md p-3 lg:p-2 text-rose-900 flex items-start gap-1.5">
                                        <AlertCircle size={13} className="shrink-0 mt-0.5 text-rose-500" />
                                        <div>
                                            <strong className="font-bold text-rose-800">Lý do hủy đơn:</strong>
                                            <p className="font-medium leading-relaxed mt-0.5 text-rose-700">{selectedBooking.cancelReason}</p>
                                        </div>
                                    </div>
                                )}

                                {/* Hóa đơn thanh toán */}
                                <div className="border-t border-slate-100 pt-3 lg:pt-2 space-y-2 lg:space-y-1.5 text-[11px] lg:text-[10px] text-slate-600">
                                    <div className="flex justify-between items-center">
                                        <span className="text-slate-400 font-normal">Phí dịch vụ:</span>
                                        <span className="font-semibold text-slate-700">{selectedBooking.price.toLocaleString('vi-VN')}đ</span>
                                    </div>

                                    <div className="flex justify-between items-center">
                                        <span className="text-slate-400 font-normal">Phí di chuyển:</span>
                                        <span className="font-semibold text-emerald-600 bg-emerald-50 px-1 py-0.2 rounded text-[10px] lg:text-[9px]">Miễn phí</span>
                                    </div>

                                    <div className="flex justify-between items-center border-t border-slate-100 pt-3 lg:pt-2 mt-0.5">
                                        <span className="font-bold text-slate-700 text-[11px] lg:text-[10px]">Tổng thanh toán:</span>
                                        <span className="text-[14px] lg:text-[12px] font-black text-rose-600">
                                            {selectedBooking.price.toLocaleString('vi-VN')}đ
                                        </span>
                                    </div>
                                </div>
                            </div>
                        </div>
                    ) : (
                        /* Trạng thái trống trên Desktop (Ẩn hoàn toàn trên Mobile vì không cần thiết) */
                        <div className="hidden lg:flex h-full flex-col items-center justify-center text-center p-4 text-teal">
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
