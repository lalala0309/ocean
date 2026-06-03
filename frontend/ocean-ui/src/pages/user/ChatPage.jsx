import { AlertCircle, ArrowLeft, CheckCheck, Image, Info, Mail, MapPin, Paperclip, Phone, Search, Send, ShieldCheck, Star, X } from "lucide-react";
import { useState } from "react";
import { useNavigate } from "react-router-dom";

// Dữ liệu mẫu danh sách người dùng bên cột trái
const usersList = [
    { id: 1, name: "Tiệm nail của Vy", avatar: "/avata-provider/makeup.jpg", lastMsg: "Mình hẹn nhau lúc 4h nhé", time: "10 phút trước", unread: 2, online: true, isMe: false },
    { id: 2, name: "Sumi pet shop", avatar: "/avata-provider/avt.jpg", lastMsg: "Xong luận văn xoá nhóm", time: "1 giờ trước", unread: 0, online: true, isMe: true },
    { id: 3, name: "Gọi đầu dưỡng sinh HoangTram", avatar: "/avata-provider/hair.jpg", lastMsg: "Mình 50 tuổi có gội đầu được không", time: "Hôm qua", unread: 0, online: false, isMe: false },
];

// Dữ liệu mẫu nhà cung cấp bên cột phải ứng với cuộc gọi hiện tại
const providerInfo = {
    name: "Tiệm nail của Vy",
    type: "Dịch vụ làm đẹp",
    rating: 4.9,
    reviews: 1240,
    phone: "0123 456 789",
    email: "hihihihahaha@gmail.com",
    address: "Số 1, Ngõ 2, Đường 3, Làng Lá, Cần Thơ",
    status: "Đã xác minh đối tác chiến lược",
    description: "Chuyên cung cấp các dịch vụ xe limousine VIP, xe giường nằm cao cấp tuyến liên tỉnh với chất lượng phục vụ 5 sao."
};

export default function ChatPage() {
    const navigate = useNavigate();
    const [selectedUser, setSelectedUser] = useState(usersList[0]);
    const [message, setMessage] = useState("");

    // State phục vụ bộ lọc tìm kiếm và bộ lọc trạng thái đọc tin nhắn
    const [searchQuery, setSearchQuery] = useState("");
    const [filterTab, setFilterTab] = useState("all"); // "all" | "unread" | "read"

    // State đóng/mở thông báo quy tắc cộng đồng khi click vào nút chấm than
    const [showWarning, setShowWarning] = useState(false);

    // STATE MỚI: Quản lý view hiển thị trên Mobile ("list" hiển thị danh sách, "chat" hiển thị nội dung chat)
    const [mobileView, setMobileView] = useState("list");

    // STATE MỚI: Quản lý ẩn/hiện thông tin chi tiết shop trên Mobile
    const [showMobileProviderInfo, setShowMobileProviderInfo] = useState(false);

    // Xử lý bộ lọc danh sách người dùng dựa vào ô tìm kiếm + Tab bộ lọc
    const filteredUsers = usersList.filter((user) => {
        const matchesSearch = user.name.toLowerCase().includes(searchQuery.toLowerCase());
        if (!matchesSearch) return false;

        if (filterTab === "unread") return user.unread > 0;
        if (filterTab === "read") return user.unread === 0;
        return true;
    });

    // Hàm khi click chọn user trên danh sách
    const handleSelectUser = (user) => {
        setSelectedUser(user);
        setMobileView("chat"); // Chuyển sang màn hình chat trên mobile
    };

    // Hàm xử lý nút Back trên Mobile / Desktop
    const handleBackClick = () => {
        if (mobileView === "chat") {
            setMobileView("list"); // Trên mobile, nếu đang chat thì quay về danh sách
        } else {
            navigate(-1); // Nếu đang ở danh sách hoặc trên desktop thì quay lại trang trước
        }
    };

    return (
        <div className="h-[calc(100vh-64px)] w-full flex bg-beige/30 text-navy font-sans overflow-hidden relative">

            {/* CỘT TRÁI: DANH SÁCH CHAT */}
            <div className={`w-full md:w-80 md:w-90 bg-white border-r border-sky flex flex-col h-full shrink-0
                ${mobileView === "list" ? "flex" : "hidden md:flex"}`}
            >
                {/* Header list chuẩn Messenger */}
                <div className="p-4 pb-2 flex flex-col gap-2 bg-white relative">
                    <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                            <button
                                onClick={() => navigate(-1)}
                                className="p-2 hover:bg-beige rounded-full text-teal transition-colors"
                                title="Quay lại"
                            >
                                <ArrowLeft size={18} />
                            </button>
                            <h2 className="text-xl font-extrabold tracking-tight text-navy">Đoạn chat</h2>
                        </div>

                        {/* NÚT CHẤM THAN THÔNG BÁO QUY TẮC AN TOÀN */}
                        <div className="relative">
                            <button
                                onClick={() => setShowWarning(!showWarning)}
                                onMouseEnter={() => setShowWarning(true)}
                                onMouseLeave={() => setShowWarning(false)}
                                className="p-2 hover:bg-beige rounded-full text-teal hover:text-amber-600 transition-colors"
                                title="Lưu ý an toàn"
                            >
                                <AlertCircle size={20} />
                            </button>

                            {/* Khung nội dung thông báo popover */}
                            {showWarning && (
                                <div className="absolute right-0 top-10 w-72 bg-white border border-beige shadow-xl rounded-2xl p-4 z-50 text-xs text-navy space-y-2 pointer-events-none md:pointer-events-auto">
                                    <div className="flex items-center gap-1.5 font-bold text-teal text-sm border-b border-beige pb-1.5">
                                        <AlertCircle size={16} />
                                        <span>Khuyến cáo an toàn</span>
                                    </div>
                                    <p className="leading-relaxed">
                                        • <span className="font-semibold text-red-500">Tuyệt đối không</span> cung cấp thông tin cá nhân bảo mật, thông tin tài chính hoặc tự ý chuyển khoản ngoài hệ thống để tránh rủi ro lừa đảo.
                                    </p>
                                    <p className="leading-relaxed">
                                        • Tôn trọng đối tác, <span className="font-semibold">không sử dụng từ ngữ kém văn minh</span>, thô tục, xúc phạm hoặc có hành vi gây thù địch.
                                    </p>
                                    <p className="leading-relaxed">
                                        • Nghiêm cấm chia sẻ, <span className="font-semibold">không gửi hình ảnh phản cảm</span>, đồi trụy, rùng rợn, <span className="font-semibold">máu me hoặc bạo lực</span>.
                                    </p>
                                    <p className="leading-relaxed">
                                        • Tuân thủ quy định chung, <span className="font-semibold">không thực hiện các hành vi vi phạm pháp luật</span> dưới mọi hình thức.
                                    </p>
                                </div>
                            )}
                        </div>
                    </div>

                    {/* Thanh tìm kiếm bo tròn dạng Messenger */}
                    <div className="relative flex items-center mt-1">
                        <Search className="absolute left-3 text-teal/60" size={16} />
                        <input
                            type="text"
                            placeholder="Tìm kiếm trên đoạn chat"
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            className="w-full pl-9 pr-4 py-2 bg-beige/40 border border-transparent rounded-full text-sm focus:outline-none focus:bg-beige/60 transition-all text-navy"
                        />
                    </div>
                </div>

                {/* Bộ lọc tin nhắn: Tất cả / Chưa đọc / Đã đọc */}
                <div className="px-4 pb-2 flex gap-1.5 border-b border-sky/30 text-xs font-semibold">
                    <button
                        onClick={() => setFilterTab("all")}
                        className={`px-3 py-1.5 rounded-full transition-all ${filterTab === "all" ? "bg-sky/40 text-navy" : "text-teal hover:bg-beige/50"}`}
                    >
                        Tất cả
                    </button>
                    <button
                        onClick={() => setFilterTab("unread")}
                        className={`px-3 py-1.5 rounded-full transition-all ${filterTab === "unread" ? "bg-sky/40 text-navy" : "text-teal hover:bg-beige/50"}`}
                    >
                        Chưa đọc
                    </button>
                    <button
                        onClick={() => setFilterTab("read")}
                        className={`px-3 py-1.5 rounded-full transition-all ${filterTab === "read" ? "bg-sky/40 text-navy" : "text-teal hover:bg-beige/50"}`}
                    >
                        Đã đọc
                    </button>
                </div>

                {/* Danh sách cuộn chuẩn Messenger */}
                <div className="flex-1 overflow-y-auto space-y-0.5 p-2">
                    {filteredUsers.length > 0 ? (
                        filteredUsers.map((user) => (
                            <div
                                key={user.id}
                                onClick={() => handleSelectUser(user)}
                                className={`flex items-center gap-3 p-2.5 rounded-xl cursor-pointer transition-all ${selectedUser.id === user.id ? 'bg-sky/20' : 'hover:bg-beige/30'}`}
                            >
                                <div className="relative shrink-0">
                                    <img src={user.avatar} alt={user.name} className="w-12 h-12 rounded-full object-cover" />
                                    {user.online && <span className="absolute bottom-0 right-0 w-3.5 h-3.5 rounded-full bg-emerald-500 border-2 border-white"></span>}
                                </div>
                                <div className="flex-1 min-w-0">
                                    <h4 className={`text-sm truncate ${user.unread > 0 ? 'font-bold text-navy' : 'font-medium text-navy/90'}`}>
                                        {user.name}
                                    </h4>
                                    <div className="flex items-center gap-1 text-xs mt-0.5">
                                        <p className={`truncate max-w-[75%] ${user.unread > 0 ? 'text-navy font-bold' : 'text-teal/70'}`}>
                                            {user.isMe && <span className="text-teal/50 mr-0.5">Bạn:</span>}
                                            {user.lastMsg}
                                        </p>
                                        <span className="text-[11px] text-teal/40 shrink-0">· {user.time.replace(" trước", "")}</span>
                                    </div>
                                </div>

                                <div className="shrink-0 flex items-center justify-center w-5 h-5">
                                    {user.unread > 0 ? (
                                        <span className="w-2.5 h-2.5 bg-teal rounded-full"></span>
                                    ) : (
                                        user.isMe && <CheckCheck size={14} className="text-teal/40" />
                                    )}
                                </div>
                            </div>
                        ))
                    ) : (
                        <div className="text-center text-xs text-teal/60 py-8">
                            Không có đoạn chat nào phù hợp.
                        </div>
                    )}
                </div>
            </div>

            {/* CỘT GIỮA: NỘI DUNG CHÍNH ĐOẠN CHAT */}
            <div className={`flex-1 flex flex-col bg-white h-full relative
                ${mobileView === "chat" ? "flex" : "hidden md:flex"}`}
            >
                {/* Header thanh Chat */}
                <div className="p-4 border-b border-sky flex justify-between items-center bg-white shadow-xs z-10">
                    <div className="flex items-center gap-3 min-w-0">
                        {/* NÚT BACK CHO MOBILE */}
                        <button
                            onClick={handleBackClick}
                            className="p-2 hover:bg-beige rounded-full text-teal transition-colors md:hidden"
                            title="Quay lại danh sách"
                        >
                            <ArrowLeft size={18} />
                        </button>

                        <img src={selectedUser.avatar} alt={selectedUser.name} className="w-10 h-10 rounded-full object-cover" />
                        <div className="min-w-0">
                            <h3 className="font-bold text-base text-navy truncate">{selectedUser.name}</h3>
                            <p className="text-xs text-emerald-600 flex items-center gap-1">
                                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
                                Đang hoạt động
                            </p>
                        </div>
                    </div>

                    {/* NÚT XEM CHI TIẾT SHOP DÀNH RIÊNG CHO MOBILE (Ẩn trên màn hình lớn lg) */}
                    <button
                        onClick={() => setShowMobileProviderInfo(true)}
                        className="p-2 text-teal hover:bg-beige rounded-full transition-colors lg:hidden shrink-0"
                        title="Xem chi tiết shop"
                    >
                        <Info size={22} />
                    </button>
                </div>

                {/* Khu vực tin nhắn cuộn */}
                <div className="flex-1 p-4 md:p-6 bg-beige/10 overflow-y-auto space-y-4">
                    {/* Tin nhắn đối phương */}
                    <div className="flex items-end gap-2 max-w-[85%] md:max-w-[70%]">
                        <img src={selectedUser.avatar} alt="" className="w-8 h-8 rounded-full object-cover" />
                        <div className="bg-sky/30 p-3.5 rounded-2xl rounded-bl-none text-navy text-sm shadow-xs leading-relaxed">
                            Chào anh/chị, bên em có thể cung cấp dịch vụ gì cho anh chị
                            <span className="block text-[9px] text-teal mt-1.5 text-right">10:42 AM</span>
                        </div>
                    </div>

                    {/* Tin nhắn của chính mình */}
                    <div className="flex items-end gap-2 max-w-[85%] md:max-w-[70%] ml-auto justify-end">
                        <div className="bg-teal p-3.5 rounded-2xl rounded-br-none text-white text-sm shadow-sm leading-relaxed">
                            Mình là sinh viên CTU, đang làm luận văn, còn độc thân, nhà ở An Giang Cần Thơ có book cạo lông thú cưng được không
                            <span className="block text-[9px] text-sky/70 mt-1.5 text-right">10:45 AM</span>
                        </div>
                    </div>
                </div>

                {/* Khung nhập liệu chân trang */}
                <div className="p-3 md:p-4 bg-white border-t border-sky flex items-center gap-2 md:gap-3">
                    <button className="p-2 text-teal hover:text-navy hover:bg-beige rounded-xl transition-colors shrink-0">
                        <Paperclip size={20} />
                    </button>
                    <button className="p-2 text-teal hover:text-navy hover:bg-beige rounded-xl transition-colors shrink-0">
                        <Image size={20} />
                    </button>
                    <input
                        type="text"
                        value={message}
                        onChange={(e) => setMessage(e.target.value)}
                        placeholder="Nhập tin nhắn..."
                        className="flex-1 px-3 md:px-4 py-2.5 bg-beige/40 border border-sky rounded-xl text-sm focus:outline-none focus:border-teal focus:bg-white transition-all text-navy min-w-0"
                    />
                    <button className="px-3 md:px-4 py-2.5 bg-teal hover:bg-navy text-white font-medium rounded-xl flex items-center gap-1.5 md:gap-2 shadow-sm transition-colors active:scale-95 shrink-0">
                        <span className="hidden sm:inline">Gửi</span>
                        <Send size={14} />
                    </button>
                </div>
            </div>

            {/* CỘT PHẢI: THÔNG TIN NHÀ CUNG CẤP DỊCH VỤ (Giữ nguyên cho DESKTOP, ẩn trên lg) */}
            <div className="w-80 lg:w-96 bg-beige/20 border-l border-sky h-full flex flex-col overflow-y-auto shrink-0 hidden lg:flex">
                {/* Phần Cover & Avatar lớn */}
                <div className="p-6 text-center border-b border-sky bg-white">
                    <div className="w-20 h-20 rounded-2xl bg-gradient-to-br from-teal to-navy text-white text-xl font-bold flex items-center justify-center mx-auto mb-3 shadow-md">
                        HV
                    </div>
                    <h3 className="font-bold text-base text-navy px-2">{providerInfo.name}</h3>
                    <p className="text-xs text-teal mt-0.5">{providerInfo.type}</p>

                    <div className="inline-flex items-center gap-1 bg-teal/10 text-navy text-[11px] font-semibold px-2.5 py-1 rounded-full mt-3">
                        <ShieldCheck size={14} className="text-teal" />
                        <span>{providerInfo.status}</span>
                    </div>
                </div>

                {/* Phần Đánh giá */}
                <div className="p-5 border-b border-sky bg-white/60 space-y-3">
                    <div className="flex items-center justify-between text-sm">
                        <span className="text-teal font-medium">Điểm đánh giá</span>
                        <div className="flex items-center gap-1 font-bold text-navy">
                            <Star size={15} className="fill-amber-400 text-amber-400" />
                            <span>{providerInfo.rating}</span>
                            <span className="text-xs font-normal text-teal">({providerInfo.reviews})</span>
                        </div>
                    </div>
                </div>

                {/* Phần Thông tin liên hệ */}
                <div className="p-5 space-y-4 flex-1">
                    <h4 className="text-xs font-bold uppercase text-teal">Thông tin liên hệ</h4>
                    <div className="space-y-3 text-xs">
                        <div className="flex gap-3 items-start p-2 bg-white rounded-xl shadow-xs">
                            <Phone size={16} className="text-teal shrink-0 mt-0.5" />
                            <div>
                                <p className="text-teal font-medium mb-0.5">Hotline đặt dịch vụ</p>
                                <p className="font-semibold text-navy text-sm">{providerInfo.phone}</p>
                            </div>
                        </div>

                        <div className="flex gap-3 items-start p-2 bg-white rounded-xl shadow-xs">
                            <Mail size={16} className="text-teal shrink-0 mt-0.5" />
                            <div>
                                <p className="text-teal font-medium mb-0.5">Email hỗ trợ</p>
                                <p className="font-semibold text-navy break-all">{providerInfo.email}</p>
                            </div>
                        </div>

                        <div className="flex gap-3 items-start p-2 bg-white rounded-xl shadow-xs">
                            <MapPin size={16} className="text-teal shrink-0 mt-0.5" />
                            <div>
                                <p className="text-teal font-medium mb-0.5">Địa chỉ</p>
                                <p className="font-medium text-navy leading-relaxed">{providerInfo.address}</p>
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            {/* GIAO DIỆN MỚI: DRAWER CHI TIẾT SHOP TRÊN MOBILE (Kích hoạt khi bấm nút Info, ẩn trên lg) */}
            {showMobileProviderInfo && (
                <div className="fixed inset-0 z-50 flex justify-end lg:hidden animate-fade-in">
                    {/* Lớp nền mờ khi mở panel */}
                    <div
                        className="absolute inset-0 bg-black/40 backdrop-blur-xs transition-opacity"
                        onClick={() => setShowMobileProviderInfo(false)}
                    />

                    {/* Khung nội dung thông tin tràn từ phải qua giống Sidebar */}
                    <div className="relative w-[85%] max-w-sm bg-white h-full shadow-2xl flex flex-col overflow-y-auto animate-slide-in-right">
                        {/* Thanh Header Drawer */}
                        <div className="p-4 border-b border-sky flex items-center justify-between sticky top-0 bg-white z-10">
                            <h3 className="font-bold text-navy text-base">Thông tin đối tác</h3>
                            <button
                                onClick={() => setShowMobileProviderInfo(false)}
                                className="p-1.5 hover:bg-beige rounded-full text-teal transition-colors"
                            >
                                <X size={20} />
                            </button>
                        </div>

                        {/* Nội dung chi tiết nhà cung cấp sao chép nguyên vẹn từ bản desktop */}
                        <div className="p-6 text-center border-b border-sky bg-white">
                            <div className="w-20 h-20 rounded-2xl bg-gradient-to-br from-teal to-navy text-white text-xl font-bold flex items-center justify-center mx-auto mb-3 shadow-md">
                                HV
                            </div>
                            <h3 className="font-bold text-base text-navy px-2">{providerInfo.name}</h3>
                            <p className="text-xs text-teal mt-0.5">{providerInfo.type}</p>

                            <div className="inline-flex items-center gap-1 bg-teal/10 text-navy text-[11px] font-semibold px-2.5 py-1 rounded-full mt-3">
                                <ShieldCheck size={14} className="text-teal" />
                                <span>{providerInfo.status}</span>
                            </div>
                        </div>

                        <div className="p-5 border-b border-sky bg-white/60 space-y-3">
                            <div className="flex items-center justify-between text-sm">
                                <span className="text-teal font-medium">Điểm đánh giá</span>
                                <div className="flex items-center gap-1 font-bold text-navy">
                                    <Star size={15} className="fill-amber-400 text-amber-400" />
                                    <span>{providerInfo.rating}</span>
                                    <span className="text-xs font-normal text-teal">({providerInfo.reviews})</span>
                                </div>
                            </div>
                        </div>

                        <div className="p-5 space-y-4 flex-1">
                            <h4 className="text-xs font-bold uppercase text-teal">Thông tin liên hệ</h4>
                            <div className="space-y-3 text-xs">
                                <div className="flex gap-3 items-start p-3 bg-beige/20 rounded-xl">
                                    <Phone size={16} className="text-teal shrink-0 mt-0.5" />
                                    <div>
                                        <p className="text-teal font-medium mb-0.5">Hotline đặt dịch vụ</p>
                                        <p className="font-semibold text-navy text-sm">{providerInfo.phone}</p>
                                    </div>
                                </div>

                                <div className="flex gap-3 items-start p-3 bg-beige/20 rounded-xl">
                                    <Mail size={16} className="text-teal shrink-0 mt-0.5" />
                                    <div>
                                        <p className="text-teal font-medium mb-0.5">Email hỗ trợ</p>
                                        <p className="font-semibold text-navy break-all">{providerInfo.email}</p>
                                    </div>
                                </div>

                                <div className="flex gap-3 items-start p-3 bg-beige/20 rounded-xl">
                                    <MapPin size={16} className="text-teal shrink-0 mt-0.5" />
                                    <div>
                                        <p className="text-teal font-medium mb-0.5">Địa chỉ</p>
                                        <p className="font-medium text-navy leading-relaxed">{providerInfo.address}</p>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            )}

        </div>
    );
}
