import { useEffect, useRef, useState } from "react";
import { NavLink, useLocation, useNavigate } from "react-router-dom";
import Logo from "../../../assets/images/logo.png";
import { logout } from "../../Logout";

import {
    AlertCircle,
    Bell,
    CalendarDays,
    Check,
    ChevronDown,
    DollarSign,
    Heart,
    House,
    LogOut,
    Map,
    MapPin,
    MessageCircleMore,
    Search,
    SlidersHorizontal,
    Star,
    Tag,
    Truck,
    X
} from "lucide-react";
import NotificationSidebar from "./NotificationSidebar";

export default function Topbar() {
    const navigate = useNavigate();
    const location = useLocation();
    const [searchQuery, setSearchQuery] = useState("");
    const fullName = localStorage.getItem("fullName");

    const handleLogout = () => {
        logout();
        navigate("/login");
    };

    const handleSearch = (e) => {
        if (e.key === "Enter" && searchQuery.trim()) {
            navigate(`/user/search-result?q=${encodeURIComponent(searchQuery.trim())}`);
        }
    };

    const handleSearchClick = () => {
        if (searchQuery.trim()) {
            navigate(`/user/search-result?q=${encodeURIComponent(searchQuery.trim())}`);
        }
    };

    const [userName,   setUserName]   = useState(
        localStorage.getItem("fullName") || localStorage.getItem("userName") || "Người dùng"
    );
    const [userAvatar, setUserAvatar] = useState(
        localStorage.getItem("userAvatar") || ""
    );
    const [userRole, setUserRole] = useState(
        localStorage.getItem("roleDisplay") || localStorage.getItem("userRoleDisplay") || "Thành viên"
    );
    const DEFAULT_AVATAR =
    "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=400&auto=format&fit=crop&q=80";

    const getAvatarUrl = (url) => {
        if (!url) return DEFAULT_AVATAR;

        if (url.startsWith("http")) {
            return url;
        }

        if (url.startsWith("blob:")) {
            return url;
        }

        return `http://localhost:8081${url}`;
    };

    useEffect(() => {
        const handleStorageChange = () => {
            setUserName(localStorage.getItem("fullName") || localStorage.getItem("userName") || "Người dùng");
            setUserAvatar(localStorage.getItem("userAvatar") || "");
            setUserRole(localStorage.getItem("roleDisplay") || localStorage.getItem("userRoleDisplay") || "Thành viên");
        };
        window.addEventListener("storage", handleStorageChange);
        return () => window.removeEventListener("storage", handleStorageChange);
    }, []);

    const hideSearchBar =
        location.pathname === "/user/booking-map" ||
        location.pathname === "/user/profile" ||
        location.pathname === "/user/chat";

    const isChatPage = location.pathname === "/user/chat";

    const [radius, setRadius] = useState("0");
    const [serviceType, setServiceType] = useState("all");
    const [priceRange, setPriceRange] = useState("all");

    const [unreadChatCount, setUnreadChatCount] = useState(5);
    const [isOpenNotification, setIsOpenNotification] = useState(false);
    const [isFilterOpen, setIsFilterOpen] = useState(false);
    const notificationRef = useRef(null);
    const bellButtonRef = useRef(null);
    const filterRef = useRef(null);
    const filterBtnRef = useRef(null);

    const [notificationSections] = useState([
        {
            title: "Mới nhất",
            items: [
                {
                    id: 1, type: "service",
                    avatar: "/avata-provider/maylanh.jpg",
                    badgeIcon: <Truck className="w-2.5 h-2.5 text-white" />,
                    badgeBg: "bg-blue-600",
                    title: "Dịch vụ tận nhà",
                    content: "Kỹ thuật viên Nguyễn Văn A đang trên đường di chuyển đến nhà bạn. Dự kiến tới sau 15 phút.",
                    time: "Vừa xong", isUnread: true
                },
                {
                    id: 2, type: "complaint",
                    avatar: "https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=100&auto=format&fit=crop&q=80",
                    badgeIcon: <AlertCircle className="w-2.5 h-2.5 text-white" />,
                    badgeBg: "bg-red-500",
                    title: "Khiếu nại của bạn",
                    content: "Yêu cầu hoàn tiền mã đơn #OCEAN-9921 đã được Ban quản trị phê duyệt thành công.",
                    time: "2 giờ trước", isUnread: true
                }
            ]
        },
        {
            title: "Trước đó",
            items: [
                {
                    id: 3, type: "review",
                    avatar: "/avata-provider/makeup.jpg",
                    badgeIcon: <Star className="w-2.5 h-2.5 text-white fill-white" />,
                    badgeBg: "bg-amber-500",
                    title: "Đánh giá dịch vụ",
                    content: "Trải nghiệm của bạn thế nào về 'Dịch vụ nail'? Hãy để lại phản hồi để chúng tôi cải thiện nhé.",
                    time: "1 ngày trước", isUnread: false
                }
            ]
        }
    ]);

    const hasUnread = notificationSections.some(s => s.items.some(i => i.isUnread));

    useEffect(() => {
        function handleClickOutside(e) {
            if (notificationRef.current && !notificationRef.current.contains(e.target) &&
                bellButtonRef.current && !bellButtonRef.current.contains(e.target)) {
                setIsOpenNotification(false);
            }
            if (filterRef.current && !filterRef.current.contains(e.target) &&
                filterBtnRef.current && !filterBtnRef.current.contains(e.target)) {
                setIsFilterOpen(false);
            }
        }
        document.addEventListener("mousedown", handleClickOutside);
        return () => document.removeEventListener("mousedown", handleClickOutside);
    }, []);

    const navClass = ({ isActive }) =>
        `flex items-center gap-2 px-3.5 py-1.5 rounded-xl font-semibold text-sm transition-all duration-300 ${
            isActive ? "bg-white/15 text-beige shadow-md scale-105" : "text-white hover:bg-white/10 hover:text-beige"
        }`;

    // giao diện mobile chỉ có icon
    const mobileNavClass = ({ isActive }) =>
        `flex flex-col items-center justify-center p-2.5 rounded-xl transition-all duration-300 ${
            isActive ? "bg-white/15 text-beige" : "text-white/80 hover:bg-white/10 hover:text-white"
        }`;

    // Count active filters
    const activeFilterCount = [
        radius !== "0",
        serviceType !== "all",
        priceRange !== "all"
    ].filter(Boolean).length;

    const filterOptions = {
        radius: [
            { value: "0", label: "Tất cả khu vực" },
            { value: "1", label: "Trong vòng 1 km" },
            { value: "3", label: "Trong vòng 3 km" },
            { value: "5", label: "Trong vòng 5 km" },
            { value: "10", label: "Trong vòng 10 km" },
        ],
      serviceType: [
            { value: "all", label: "Tất cả dịch vụ" },
            { value: "cleaning", label: "Nấu ăn & Dọn dẹp" },
            { value: "beauty", label: "Làm đẹp & Làm tóc" },
            { value: "pet", label: "Chăm sóc thú cưng" },
            { value: "repair", label: "Sửa chữa gia dụng" },
        ],
        priceRange: [
            { value: "all", label: "Mọi mức giá" },
            { value: "low", label: "Dưới 500.000đ" },
            { value: "mid", label: "500k – 1.5tr" },
            { value: "high", label: "1.5tr – 3tr" },
            { value: "luxury", label: "Trên 3.000.000đ" },
        ],
    };

    return (
        <header className="w-full border-b border-sky/20 sticky top-0 z-50 shadow-lg select-none">

            {/* topbar */}
            <div className="w-full bg-navy backdrop-blur relative z-30">
                <div className="max-w-8xl mx-auto flex items-center justify-between px-4 sm:px-6 xl:px-20 py-2.5">

                    {/* logo */}
                    <NavLink to="/" className="text-2xl font-black text-sky italic tracking-tight flex items-center gap-2 cursor-pointer shrink-0">
                        <img src={Logo} alt="logo" className="w-11 h-11 object-contain" />
                        <span className="hidden sm:inline">Ocean</span>
                    </NavLink>

                    {/* Nút điều hướng desktop */}
                    <nav className="hidden md:flex items-center gap-1.5">
                        <NavLink to="/user" end className={navClass}><House size={16} />Trang chủ</NavLink>
                        <NavLink to="/user/booking-map" className={navClass}><Map size={16} />Bản đồ</NavLink>
                        <NavLink to="/user/booking-history" className={navClass}><CalendarDays size={16} />Lịch sử đặt</NavLink>
                    </nav>

                    {/* Thanh điều hướng ở giao diện mobile*/}
                    <nav className="flex md:hidden items-center gap-0.5">
                        <NavLink to="/user" end className={mobileNavClass} title="Trang chủ">
                            <House size={18} />
                        </NavLink>
                        <NavLink to="/user/booking-map" className={mobileNavClass} title="Bản đồ">
                            <Map size={18} />
                        </NavLink>
                        <NavLink to="/user/booking-history" className={mobileNavClass} title="Lịch sử đặt">
                            <CalendarDays size={18} />
                        </NavLink>
                    </nav>


                    <div className="flex items-center gap-1 sm:gap-2 shrink-0">

                        {/* út danh mục yêu thích */}
                        <button
                            onClick={() => navigate("/user/favorites")}
                            className={` xs:flex p-2 sm:p-2.5 rounded-xl transition-all group ${location.pathname === "/user/favorites" ? "bg-white/10" : "hover:bg-white/10"}`}
                            title="Danh mục yêu thích"
                        >
                            <Heart size={18}
                                className={`transition-all ${location.pathname === "/user/favorites" ? "text-red-400 fill-red-400" : "text-white group-hover:text-red-400 group-hover:fill-red-400"}`}
                            />
                        </button>

                        {/* Thanh ngắn tin */}
                        <div className="relative">
                            <button
                                onClick={() => navigate("/user/chat")}
                                className={`p-2 sm:p-2.5 rounded-xl transition-all group relative ${isChatPage ? "bg-white/15" : "hover:bg-white/10"}`}
                                title="Tin nhắn trò chuyện"
                            >
                                <MessageCircleMore size={20}
                                    className={`transition-all ${isChatPage ? "text-sky fill-sky/15" : "text-white group-hover:text-sky group-hover:fill-sky/10"}`}
                                />
                                {unreadChatCount > 0 && (
                                    <span className="absolute -top-1 -right-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-red-500 px-1 text-[10px] font-bold text-white border border-navy shadow-sm">
                                        {unreadChatCount > 99 ? "99+" : unreadChatCount}
                                    </span>
                                )}
                            </button>
                        </div>

                        {/* thông báo */}
                        <div className="relative">
                            <button
                                ref={bellButtonRef}
                                onClick={() => setIsOpenNotification(!isOpenNotification)}
                                className={`p-2 sm:p-2.5 rounded-xl transition-all relative group ${isOpenNotification ? "bg-white/15" : "hover:bg-white/10"}`}
                                title="Thông báo"
                            >
                                <Bell size={18}
                                    className={`transition-colors ${isOpenNotification ? "text-amber-400 fill-amber-400" : "text-white group-hover:text-sky group-hover:fill-sky"}`}
                                />
                                {hasUnread && !isOpenNotification && (
                                    <span className="absolute top-2 right-2 w-2 h-2 bg-red-500 rounded-full border border-navy"></span>
                                )}
                            </button>
                            <NotificationSidebar
                                sidebarRef={notificationRef}
                                isOpen={isOpenNotification}
                                onClose={() => setIsOpenNotification(false)}
                                sections={notificationSections}
                            />
                        </div>

                        <div className="w-[1px] h-5 bg-sky/20 hidden sm:block mx-0.5"></div>

                        {/* Avt, ở giao diện mobile chỉ còn at */}
                        <div
                            onClick={() => navigate("/user/profile")}
                            className="flex items-center gap-2 pl-1 pr-2 sm:pr-3 py-1 rounded-xl hover:bg-white/10 cursor-pointer transition-all group"
                        >
                        <img
                            src={getAvatarUrl(userAvatar)}
                            alt="User avatar"
                            referrerPolicy="no-referrer"
                            className="w-8 h-8 rounded-full object-cover border-2 border-teal group-hover:border-beige transition-colors"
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
                            className="p-2 sm:p-2.5 rounded-xl text-white hover:bg-white/10 hover:scale-105 transition-all"
                            title="Đăng xuất"
                        >
                            <LogOut size={16} />
                        </button>
                    </div>
                </div>
            </div>

            {/* Thanh search và fileter */}
            {!hideSearchBar && (
                <div className="w-full bg-teal py-2.5 border-t border-white/10 relative z-10">
                    <div className="max-w-8xl mx-auto px-4 sm:px-6 xl:px-20">


                        <div className="hidden md:flex items-center gap-2">
                            <div className="relative flex-[2] min-w-0">
                                <input
                                    type="text"
                                    placeholder="Tìm kiếm dịch vụ ..."
                                    value={searchQuery}
                                    onChange={(e) => setSearchQuery(e.target.value)}
                                    onKeyDown={handleSearch}
                                    className="w-full bg-navy/25 border border-white/20 rounded-xl py-2 pl-4 pr-10 text-white placeholder-white/60 text-sm focus:outline-none focus:bg-navy/35 transition-all"
                                />
                                <Search
                                    onClick={handleSearchClick}
                                    className="absolute right-3.5 top-2.5 text-white/60 w-4 h-4 pointer-events-none"
                                />
                            </div>

                            {[
                                { value: radius, setter: setRadius, options: filterOptions.radius },
                                { value: serviceType, setter: setServiceType, options: filterOptions.serviceType },
                                { value: priceRange, setter: setPriceRange, options: filterOptions.priceRange },
                            ].map((f, i) => (
                                <div key={i} className="relative flex-1 min-w-0">
                                    <select
                                        value={f.value}
                                        onChange={e => f.setter(e.target.value)}
                                        className="w-full appearance-none bg-navy/25 border border-white/20 rounded-xl py-2 pl-3 pr-7 text-white text-xs font-semibold focus:outline-none hover:bg-navy/40 transition-all cursor-pointer"
                                    >
                                        {f.options.map(o => (
                                            <option key={o.value} value={o.value}>{o.label}</option>
                                        ))}
                                    </select>
                                    <ChevronDown size={12} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-white/70 pointer-events-none" />
                                </div>
                            ))}

                            <button className="flex-shrink-0 px-4 py-2 text-xs font-bold bg-white/15 hover:bg-white/25 text-white border border-white/20 rounded-xl transition-colors">
                                Áp dụng
                            </button>
                        </div>

                        {/*Search ở mobile */}
                        <div className="flex md:hidden items-center gap-2">

                            {/* Search */}
                            <div className="relative flex-1 min-w-0">
                                <input
                                    type="text"
                                    placeholder="Tìm kiếm dịch vụ ..."
                                    value={searchQuery}
                                    onChange={(e) => setSearchQuery(e.target.value)}
                                    onKeyDown={handleSearch}
                                    className="w-full bg-navy/25 border border-white/20 rounded-xl py-2 pl-4 pr-10 text-white placeholder-white/60 text-sm focus:outline-none focus:bg-navy/35 transition-all"
                                />
                                <Search
                                    onClick={handleSearchClick}
                                    className="absolute right-3.5 top-2.5 text-white/60 w-4 h-4 pointer-events-none"
                                />
                            </div>

                            {/* Filter button */}
                            <div className="relative">
                                <button
                                    ref={filterBtnRef}
                                    onClick={() => setIsFilterOpen(!isFilterOpen)}
                                    className={`relative flex items-center gap-1.5 px-3 py-2 rounded-xl border text-xs font-bold transition-all ${
                                        isFilterOpen || activeFilterCount > 0
                                            ? "bg-white/20 border-white/40 text-white"
                                            : "bg-navy/25 border-white/20 text-white/80 hover:bg-navy/40"
                                    }`}
                                    title="Bộ lọc"
                                >
                                    <SlidersHorizontal size={15} />
                                    <span className="hidden xs:inline">Lọc</span>
                                    {activeFilterCount > 0 && (
                                        <span className="flex h-4 min-w-[16px] items-center justify-center rounded-full bg-amber-400 text-navy px-1 text-[10px] font-black">
                                            {activeFilterCount}
                                        </span>
                                    )}
                                </button>


                                {isFilterOpen && (
                                    <div
                                        ref={filterRef}
                                        className="absolute right-0 top-full mt-2 w-72 bg-navy rounded-2xl shadow-2xl border border-white/10 overflow-hidden z-50"
                                        style={{ animation: "slideDown 0.18s ease" }}
                                    >
                                        {/* Header */}
                                        <div className="flex items-center justify-between px-4 py-3 border-b border-white/10">
                                            <span className="text-white font-bold text-sm">Bộ lọc tìm kiếm</span>
                                            <button
                                                onClick={() => setIsFilterOpen(false)}
                                                className="p-1 rounded-lg hover:bg-white/10 text-white/60 hover:text-white transition-colors"
                                            >
                                                <X size={15} />
                                            </button>
                                        </div>

                                        <div className="p-4 flex flex-col gap-4">

                                            {/* Khu vực */}
                                            <FilterGroup
                                                icon={<MapPin size={14} className="text-sky" />}
                                                label="Khu vực"
                                                options={filterOptions.radius}
                                                value={radius}
                                                onChange={setRadius}
                                            />

                                            {/* Loại dịch vụ */}
                                            <FilterGroup
                                                icon={<Tag size={14} className="text-teal-300" />}
                                                label="Loại dịch vụ"
                                                options={filterOptions.serviceType}
                                                value={serviceType}
                                                onChange={setServiceType}
                                            />

                                            {/* Mức giá */}
                                            <FilterGroup
                                                icon={<DollarSign size={14} className="text-amber-400" />}
                                                label="Mức giá"
                                                options={filterOptions.priceRange}
                                                value={priceRange}
                                                onChange={setPriceRange}
                                            />
                                        </div>

                                        {/* Footer actions */}
                                        <div className="flex gap-2 px-4 pb-4">
                                            <button
                                                onClick={() => { setRadius("0"); setServiceType("all"); setPriceRange("all"); }}
                                                className="flex-1 py-2 rounded-xl text-xs font-semibold text-white/60 border border-white/15 hover:bg-white/10 hover:text-white transition-colors"
                                            >
                                                Xóa lọc
                                            </button>
                                            <button
                                                onClick={() => setIsFilterOpen(false)}
                                                className="flex-1 py-2 rounded-xl text-xs font-bold bg-sky/80 hover:bg-sky text-navy transition-colors"
                                            >
                                                Áp dụng
                                            </button>
                                        </div>
                                    </div>
                                )}
                            </div>
                        </div>

                    </div>
                </div>
            )}

            {/* Slide-down keyframe */}
            <style>{`
                @keyframes slideDown {
                    from { opacity: 0; transform: translateY(-8px); }
                    to   { opacity: 1; transform: translateY(0); }
                }
            `}</style>
        </header>
    );
}

/* ── Sub-component: Filter group with pill selector ── */
function FilterGroup({ icon, label, options, value, onChange }) {
    return (
        <div className="flex flex-col gap-2">
            <div className="flex items-center gap-1.5 text-white/70 text-xs font-semibold uppercase tracking-wider">
                {icon}
                {label}
            </div>
            <div className="flex flex-wrap gap-1.5">
                {options.map(opt => (
                    <button
                        key={opt.value}
                        onClick={() => onChange(opt.value)}
                        className={`flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-medium transition-all ${
                            value === opt.value
                                ? "bg-sky/20 text-sky border border-sky/40"
                                : "bg-white/5 text-white/70 border border-white/10 hover:bg-white/10 hover:text-white"
                        }`}
                    >
                        {value === opt.value && <Check size={10} />}
                        {opt.label}
                    </button>
                ))}
            </div>
        </div>
    );
}
