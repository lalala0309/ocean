import { useState, useEffect, useRef } from "react";
import Logo from "../../../assets/images/logo.png";
import { useNavigate, NavLink, useLocation } from "react-router-dom";
import {
    House,
    Search,
    Map,
    CalendarDays,
    Bell,
    CircleHelp,
    Heart,
    ChevronDown,
    Truck,
    AlertCircle,
    Star,
    MessageCircleMore,
    LogOut // Đổi sang icon bong bóng chat hình tròn có 3 chấm hiện đại hơn
} from "lucide-react";
import NotificationSidebar from "./NotificationSidebar";

export default function Topbar() {
    const navigate = useNavigate();

    const fullName = localStorage.getItem("fullName");

    const handleLogout = () => {
        localStorage.removeItem("token");
        localStorage.removeItem("authId");
        localStorage.removeItem("fullName");
        localStorage.removeItem("email");
        localStorage.removeItem("role");

        // Xóa thêm các khóa lưu bởi Google login để tránh "dính" tài khoản Google
        localStorage.removeItem("accessToken");
        localStorage.removeItem("tokenType");
        localStorage.removeItem("userName");
        localStorage.removeItem("userEmail");
        localStorage.removeItem("userAvatar");
        localStorage.removeItem("userRoleId");
        localStorage.removeItem("userRoleName");
        localStorage.removeItem("userRoleDisplay");

        navigate("/login");
    };

    const location = useLocation();
    const [userName,   setUserName]   = useState(
        localStorage.getItem("fullName") || localStorage.getItem("userName") || "Người dùng"
    );
    const [userAvatar, setUserAvatar] = useState(
        localStorage.getItem("userAvatar") || ""
    );
    const [userRole,   setUserRole]   = useState(
        localStorage.getItem("roleDisplay") || localStorage.getItem("userRoleDisplay") || "Thành viên"
    );

    // ← THÊM: lắng nghe thay đổi localStorage từ UserProfile
    useEffect(() => {
        const handleStorageChange = () => {
            setUserName(
                localStorage.getItem("fullName") || localStorage.getItem("userName") || "Người dùng"
            );
            setUserAvatar(localStorage.getItem("userAvatar") || "");
            setUserRole(
                localStorage.getItem("roleDisplay") || localStorage.getItem("userRoleDisplay") || "Thành viên"
            );
        };

        window.addEventListener("storage", handleStorageChange);
        return () => window.removeEventListener("storage", handleStorageChange);
    }, []);

    const hideSearchBar =
        location.pathname === "/user/booking-map" ||
        location.pathname === "/user/profile" ||
        location.pathname === "/user/chat";

    const isChatPage =
        location.pathname === "/user/chat";

    const [radius, setRadius] = useState("0");
    const [serviceType, setServiceType] = useState("all");
    const [priceRange, setPriceRange] = useState("all");

    // Số lượng tin nhắn chưa đọc mẫu
    const [unreadChatCount, setUnreadChatCount] = useState(5);

    // Quản lý Trạng thái Ẩn/Hiện Sidebar thông báo
    const [isOpenNotification, setIsOpenNotification] = useState(false);
    const notificationRef = useRef(null);
    const bellButtonRef = useRef(null);

    // Mock data thông báo 
    const [notificationSections, setNotificationSections] = useState([
        {
            title: "Mới nhất",
            items: [
                {
                    id: 1,
                    type: "service",
                    avatar: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=100&auto=format&fit=crop&q=80",
                    badgeIcon: <Truck className="w-2.5 h-2.5 text-white" />,
                    badgeBg: "bg-blue-600",
                    title: "Dịch vụ tận nhà",
                    content: "Kỹ thuật viên Nguyễn Văn A đang trên đường di chuyển đến nhà bạn. Dự kiến tới sau 15 phút.",
                    time: "Vừa xong",
                    isUnread: true
                },
                {
                    id: 2,
                    type: "complaint",
                    avatar: "https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=100&auto=format&fit=crop&q=80",
                    badgeIcon: <AlertCircle className="w-2.5 h-2.5 text-white" />,
                    badgeBg: "bg-red-500",
                    title: "Khiếu nại của bạn",
                    content: "Yêu cầu hoàn tiền mã đơn #OCEAN-9921 đã được Ban quản trị phê duyệt thành công.",
                    time: "2 giờ trước",
                    isUnread: true
                }
            ]
        },
        {
            title: "Trước đó",
            items: [
                {
                    id: 3,
                    type: "review",
                    avatar: "https://images.unsplash.com/photo-1517841905240-472988babdf9?w=100&auto=format&fit=crop&q=80",
                    badgeIcon: <Star className="w-2.5 h-2.5 text-white fill-white" />,
                    badgeBg: "bg-amber-500",
                    title: "Đánh giá dịch vụ",
                    content: "Trải nghiệm của bạn thế nào về 'Tour lặn biển'? Hãy để lại phản hồi để chúng tôi cải thiện nhé.",
                    time: "1 ngày trước",
                    isUnread: false
                }
            ]
        }
    ]);

    // Kiểm tra xem hệ thống có thông báo chưa đọc nào không để hiện chấm đỏ
    const hasUnread = notificationSections.some(section =>
        section.items.some(item => item.isUnread)
    );

    // Click ra ngoài tự động đóng sidebar
    useEffect(() => {
        function handleClickOutside(event) {
            if (
                notificationRef.current &&
                !notificationRef.current.contains(event.target) &&
                bellButtonRef.current &&
                !bellButtonRef.current.contains(event.target)
            ) {
                setIsOpenNotification(false);
            }
        }
        document.addEventListener("mousedown", handleClickOutside);
        return () => document.removeEventListener("mousedown", handleClickOutside);
    }, []);

    const navClass = ({ isActive }) =>
        `flex items-center gap-2 px-3.5 py-1.5 rounded-xl font-semibold text-sm transition-all duration-300 ${isActive
            ? "bg-white/15 text-beige shadow-md scale-105"
            : "text-white hover:bg-white/10 hover:text-beige"
        }`;

    return (
        <header className="w-full border-b border-sky/20 sticky top-0 z-50 shadow-lg select-none">

            {/* TẦNG TRÊN: NỀN NAVY */}
            <div className="w-full bg-navy backdrop-blur relative z-30">
                <div className="max-w-8xl mx-auto flex items-center justify-between px-6 xl:px-20 py-2.5">

                    {/* LOGO */}
                    <NavLink
                        to="/"
                        className="text-2xl font-black text-sky italic tracking-tight flex items-center gap-2 cursor-pointer shrink-0"
                    >
                        <img src={Logo} alt="logo" className="w-11 h-11 object-contain" />
                        <span className="hidden sm:inline">Ocean</span>
                    </NavLink>

                    {/* ĐIỀU HƯỚNG */}
                    <nav className="hidden md:flex items-center gap-1.5">
                        <NavLink to="/user" end className={navClass}>
                            <House size={16} />Trang chủ
                        </NavLink>

                        <NavLink to="/user/booking-map" className={navClass}>
                            <Map size={16} />Bản đồ
                        </NavLink>
                        <NavLink to="/user/booking-history" className={navClass}>
                            <CalendarDays size={16} />Lịch sử đặt
                        </NavLink>
                    </nav>

                    {/* TIỆN ÍCH & USER */}
                    <div className="flex items-center gap-2 sm:gap-3 shrink-0">
                        <button
                            onClick={() => navigate("/user/favorites")}
                            className={`p-2.5 rounded-xl transition-all group ${location.pathname === "/user/favorites" ? "bg-white/10" : "hover:bg-white/10"}`}
                            title="Danh mục yêu thích"
                        >
                            <Heart
                                size={20}
                                className={`transition-all ${location.pathname === "/user/favorites" ? "text-red-400 fill-red-400" : "text-white group-hover:text-red-400 group-hover:fill-red-400"}`}
                            />
                        </button>

                        {/* NÚT BONG BÓNG CHAT MỚI */}
                        <div className="relative">
                            <button
                                onClick={() => navigate("/user/chat")}
                                className={`p-2.5 rounded-xl transition-all group relative ${isChatPage ? "bg-white/15" : "hover:bg-white/10"}`}
                                title="Tin nhắn trò chuyện"
                            >
                                <MessageCircleMore
                                    size={22} /* Tăng nhẹ size lên 22 nhìn sẽ vừa vặn và đẹp hơn */
                                    className={`transition-all ${isChatPage
                                        ? "text-sky fill-sky/15"
                                        : "text-white group-hover:text-sky group-hover:fill-sky/10"
                                        }`}
                                />

                                {/* Badge hiển thị số lượng tin nhắn chưa đọc ở góc phải */}
                                {unreadChatCount > 0 && (
                                    <span className="absolute -top-1 -right-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-red-500 px-1 text-[10px] font-bold text-white border border-navy shadow-sm animate-fadeIn">
                                        {unreadChatCount > 99 ? "99+" : unreadChatCount}
                                    </span>
                                )}
                            </button>
                        </div>

                        {/* NÚT CHUÔNG THÔNG BÁO */}
                        <div className="relative">
                            <button
                                ref={bellButtonRef}
                                onClick={() => setIsOpenNotification(!isOpenNotification)}
                                className={`p-2.5 rounded-xl transition-all relative group ${isOpenNotification ? 'bg-white/15' : 'hover:bg-white/10'}`}
                                title="Thông báo"
                            >
                                <Bell
                                    size={20}
                                    className={`transition-colors ${isOpenNotification
                                        ? 'text-amber-400 fill-amber-400'
                                        : 'text-white group-hover:text-sky group-hover:fill-sky'
                                        }`}
                                />

                                {/* Chấm ĐỎ thông báo khi có thư chưa đọc và đang ĐÓNG bảng */}
                                {hasUnread && !isOpenNotification && (
                                    <span className="absolute top-2 right-2 w-2.5 h-2.5 bg-red-500 rounded-full border border-navy"></span>
                                )}
                            </button>

                            {/* SIDEBAR THÔNG BÁO */}
                            <NotificationSidebar
                                sidebarRef={notificationRef}
                                isOpen={isOpenNotification}
                                onClose={() => setIsOpenNotification(false)}
                                sections={notificationSections}
                            />
                        </div>

                        <div className="w-[1px] h-6 bg-sky/20 hidden sm:block mx-1"></div>

                        <div
                            onClick={() => navigate("/user/profile")}
                            className="flex items-center gap-2.5 pl-1.5 pr-3 py-1 rounded-xl hover:bg-white/10 cursor-pointer transition-all group"
                        >
                            <img
                                src={userAvatar}
                                alt="User avatar"
                                referrerPolicy="no-referrer"
                                className="w-8.5 h-8.5 rounded-full object-cover border-2 border-teal group-hover:border-beige transition-colors"
                            />
                            <div className="hidden sm:flex flex-col text-left">
                                <span className="text-sm font-bold text-white group-hover:text-beige transition-colors line-clamp-1">
                                    {fullName || userName || "Người dùng"}
                                </span>
                                <span className="text-[10px] text-sky/60">{userRole}</span>
                            </div>
                        </div>

                        <button
                            onClick={handleLogout}
                            className="p-2.5 rounded-xl text-white hover:bg-white/10 hover:scale-105 transition-all"
                            title="Đăng xuất"
                        >
                            <LogOut size={18} />
                        </button>

                    </div>
                </div>
            </div>

            {/* TẦNG DƯỚI: SEARCH + FILTERS INLINE */}
            {!hideSearchBar && (
                <div className="w-full bg-teal py-2.5 border-t border-white/10 px-20 relative z-10">
                    <div className="max-w-8xl mx-auto flex items-center gap-2 px-6 xl:px-20">

                        {/* Search Input */}
                        <div className="relative flex-[2] min-w-0">
                            <input
                                type="text"
                                placeholder="Tìm kiếm dịch vụ ..."
                                className="w-full bg-navy/25 border border-white/20 rounded-xl py-2 pl-4 pr-10 text-white placeholder-white/60 text-sm focus:outline-none focus:bg-navy/35 transition-all"
                            />
                            <Search className="absolute right-3.5 top-2.5 text-white/60 w-4 h-4 pointer-events-none" />
                        </div>

                        {/* Bán kính */}
                        <div className="relative flex-1 min-w-0">
                            <select
                                value={radius}
                                onChange={(e) => setRadius(e.target.value)}
                                className="w-full appearance-none bg-navy/25 border border-white/20 rounded-xl py-2 pl-3 pr-7 text-white text-xs font-semibold focus:outline-none hover:bg-navy/40 transition-all cursor-pointer"
                            >
                                <option value="0">Tất cả khu vực</option>
                                <option value="1">Trong vòng 1 km</option>
                                <option value="3">Trong vòng 3 km</option>
                                <option value="5">Trong vòng 5 km</option>
                                <option value="10">Trong vòng 10 km</option>
                            </select>
                            <ChevronDown size={12} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-white/70 pointer-events-none" />
                        </div>

                        {/* Loại dịch vụ */}
                        <div className="relative flex-1 min-w-0">
                            <select
                                value={serviceType}
                                onChange={(e) => setServiceType(e.target.value)}
                                className="w-full appearance-none bg-navy/25 border border-white/20 rounded-xl py-2 pl-3 pr-7 text-white text-xs font-semibold focus:outline-none hover:bg-navy/40 transition-all cursor-pointer"
                            >
                                <option value="all">Tất cả dịch vụ</option>
                                <option value="hotel">Khách sạn & Lưu trú</option>
                                <option value="restaurant">Nhà hàng & Ăn uống</option>
                                <option value="tour">Tour du lịch biển</option>
                                <option value="vehicle">Thuê xe / Phương tiện</option>
                            </select>
                            <ChevronDown size={12} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-white/70 pointer-events-none" />
                        </div>

                        {/* Khoảng giá */}
                        <div className="relative flex-1 min-w-0">
                            <select
                                value={priceRange}
                                onChange={(e) => setPriceRange(e.target.value)}
                                className="w-full appearance-none bg-navy/25 border border-white/20 rounded-xl py-2 pl-3 pr-7 text-white text-xs font-semibold focus:outline-none hover:bg-navy/40 transition-all cursor-pointer"
                            >
                                <option value="all">Mọi mức giá</option>
                                <option value="low">Dưới 500.000đ</option>
                                <option value="mid">500k – 1.5tr</option>
                                <option value="high">1.5tr – 3tr</option>
                                <option value="luxury">Trên 3.000.000đ</option>
                            </select>
                            <ChevronDown size={12} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-white/70 pointer-events-none" />
                        </div>

                        <button className="flex-shrink-0 px-4 py-2 text-xs font-bold bg-white/15 hover:bg-white/25 text-white border border-white/20 rounded-xl transition-colors">
                            Áp dụng
                        </button>

                    </div>
                </div>
            )}
        </header>
    );
}