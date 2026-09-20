import { AlertCircle, Bell, CalendarDays, ChevronDown, Heart, House, LogOut, Map, MapPin, MessageCircleMore, Search, SlidersHorizontal, Star, Truck, X } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { NavLink, useLocation, useNavigate } from "react-router-dom";
import { getAllProvinces, getCommunesByProvince } from "../../../api/AreaApi";
import { getMyChatRooms } from "../../../api/ChatApi";
import { clearSearchHistory, deleteSearchHistory, getMySearchHistory, } from "../../../api/SearchApi";
import Logo from "../../../assets/images/logo.png";
import { createChatClient } from "../../../websocket/chatSocket";
import { logout } from "../../Logout";
import NotificationSidebar from "./NotificationSidebar";

export default function Topbar() {
    const navigate = useNavigate(); const location = useLocation(); const [searchQuery, setSearchQuery] = useState(""); const fullName = localStorage.getItem("fullName"); const [unreadChatCount, setUnreadChatCount] = useState(0); const chatClientRef = useRef(null); const [searchHistory, setSearchHistory] = useState([]); const [showSearchHistory, setShowSearchHistory] = useState(false); const [loadingSearchHistory, setLoadingSearchHistory] = useState(false);

    const [searchHistoryPage, setSearchHistoryPage] = useState(0);
    const [hasMoreSearchHistory, setHasMoreSearchHistory] = useState(true);

    const searchHistoryContainerRef = useRef(null);
    const loadingSearchHistoryRef = useRef(false);
    const SEARCH_HISTORY_PAGE_SIZE = 10;

    /*
     * ""       : không chạy hiệu ứng
     * "add"    : pulse mạnh + ripple khi thêm yêu thích
     * "remove" : thu nhẹ khi bỏ yêu thích
     */
    const [favoritePulse, setFavoritePulse] = useState("");
    const favoritePulseTimerRef = useRef(null);

    useEffect(() => {
        const authId = localStorage.getItem("authId");

        if (!authId) return;

        loadUnreadChatCount();

        const client = createChatClient(authId);

        client.onConnect = () => {
            console.log("TOPBAR WS CONNECTED:", authId);
            client.subscribe(`/topic/chat/users/${authId}/rooms`, async (frame) => {
                try {
                    const event = JSON.parse(frame.body);
                    console.log("TOPBAR ROOM EVENT:", event);

                    if (String(event.senderId) === String(authId)) {
                        await loadUnreadChatCount();
                        return;
                    }

                    const rooms = await loadUnreadChatCount();
                    const room = rooms.find(
                        (r) => String(r.roomId) === String(event.roomId)
                    );

                    console.log("TOAST ROOM MERGED:", room);

                    window.dispatchEvent(
                        new CustomEvent("ocean-chat-toast", {
                            detail: {
                                ...room,
                                ...event,

                                roomId: event.roomId || room?.roomId,
                                lastMessage: event.lastMessage || room?.lastMessage,
                                lastMessageAt: event.lastMessageAt || room?.lastMessageAt,

                                senderName:
                                    room?.roomType === "BOOKING_STAFF_CUSTOMER"
                                        ? room?.targetDisplayName
                                        : room?.providerName || room?.targetDisplayName,

                                senderAvatar:
                                    room?.roomType === "BOOKING_STAFF_CUSTOMER"
                                        ? room?.targetAvatarUrl
                                        : room?.providerAvatarUrl ||
                                        room?.targetAvatarUrl ||
                                        room?.roomAvatar ||
                                        room?.avatarUrl,
                            },
                        })
                    );
                } catch (error) {
                    console.error("CHAT TOAST EVENT ERROR:", error);
                }
            });
        };
        console.log("TOPBAR ACTIVATING...", authId);

        client.activate();
        chatClientRef.current = client;

        return () => {
            chatClientRef.current?.deactivate();
        };
    }, []);


    useEffect(() => {
        const handleChatRead = () => {
            loadUnreadChatCount();
        };

        const handleSearchHistoryUpdated = () => {
            if (!localStorage.getItem("authId")) return;

            setSearchHistoryPage(0);
            setHasMoreSearchHistory(true);
            loadSearchHistory({ page: 0, reset: true });
        };

        window.addEventListener("ocean-chat-read", handleChatRead);
        window.addEventListener("search-history-updated", handleSearchHistoryUpdated);

        return () => {
            window.removeEventListener("ocean-chat-read", handleChatRead);
            window.removeEventListener("search-history-updated", handleSearchHistoryUpdated);
        };
    }, []);

    /*
     * ServiceCard phát event này sau khi API thêm/bỏ yêu thích thành công.
     *
     * Khi nhận event:
     * - cập nhật lại badge;
     * - icon tim trên Topbar nảy nhẹ;
     * - tạo ripple ngắn để người dùng biết thao tác đã thành công.
     */
    useEffect(() => {
        const handleFavoriteUpdated = (
            event
        ) => {
            if (
                favoritePulseTimerRef.current
            ) {
                clearTimeout(
                    favoritePulseTimerRef.current
                );
            }

            const isAdding =
                event?.detail?.isFavorite === true;

            /*
             * Reset trước để các lần bấm liên tiếp
             * vẫn chạy lại animation.
             */
            setFavoritePulse("");

            requestAnimationFrame(() => {
                setFavoritePulse(
                    isAdding
                        ? "add"
                        : "remove"
                );
            });

            favoritePulseTimerRef.current =
                setTimeout(() => {
                    setFavoritePulse("");
                }, 450);
        };

        window.addEventListener(
            "ocean-favorite-updated",
            handleFavoriteUpdated
        );

        return () => {
            window.removeEventListener(
                "ocean-favorite-updated",
                handleFavoriteUpdated
            );

            if (
                favoritePulseTimerRef.current
            ) {
                clearTimeout(
                    favoritePulseTimerRef.current
                );
            }
        };
    }, []);

    const handleLogout = () => {
        logout();
        navigate("/login");
    };

    const handleSearch = (e) => {
        if (e.key === "Enter" && searchQuery.trim()) {
            executeSearch();
        }
    };

    const handleSearchClick = () => {
        if (searchQuery.trim()) {
            executeSearch();
        }
    };

    const loadUnreadChatCount = async () => {
        try {
            const token = localStorage.getItem("token");
            const authId = localStorage.getItem("authId");

            if (!token || !authId) return [];

            const res = await getMyChatRooms(token, authId);
            const rooms = res.data || [];

            const totalUnread = rooms.reduce(
                (sum, room) => sum + (room.unreadCount || 0),
                0
            );

            setUnreadChatCount(totalUnread);
            return rooms;
        } catch (error) {
            console.error("LOAD UNREAD CHAT COUNT ERROR:", error);
            return [];
        }
    };

    const dedupeHistoryItems = (items = []) => {
        const seen = new Set();

        return items.filter((item) => {
            const id = item?.historyId != null ? String(item.historyId) : null;

            if (!id || seen.has(id)) {
                return false;
            }

            seen.add(id);
            return true;
        });
    };

    const loadSearchHistory = async ({
        page = 0,
        reset = false,
    } = {}) => {
        const authId = localStorage.getItem("authId");

        if (!authId) {
            setSearchHistory([]);
            setHasMoreSearchHistory(false);
            return;
        }

        if (loadingSearchHistoryRef.current) return;

        try {
            loadingSearchHistoryRef.current = true;
            setLoadingSearchHistory(true);

            const data = await getMySearchHistory({
                page,
                size: SEARCH_HISTORY_PAGE_SIZE,
            });

            const content = Array.isArray(data?.content)
                ? data.content
                : [];

            setSearchHistory((prev) => {
                const merged = reset
                    ? content
                    : [...prev, ...content];

                const nextItems = dedupeHistoryItems(merged);
                return nextItems.slice(0, SEARCH_HISTORY_PAGE_SIZE * (page + 1));
            });

            setSearchHistoryPage(page);
            setHasMoreSearchHistory(data?.last === false);
        } catch (error) {
            console.error(
                "LOAD SEARCH HISTORY ERROR:",
                error
            );

            if (reset) {
                setSearchHistory([]);
            }

            setHasMoreSearchHistory(false);
        } finally {
            loadingSearchHistoryRef.current = false;
            setLoadingSearchHistory(false);
        }
    };

    const executeSearch = () => {
        const params = new URLSearchParams();
        if (searchQuery.trim()) params.append("q", searchQuery.trim());
        if (selectedProvince) params.append("province", selectedProvince);
        if (selectedWard) params.append("ward", selectedWard);

        navigate(`/user/search-result?${params.toString()}`);
    };

    const [userName, setUserName] = useState(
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
        if (url.startsWith("http") || url.startsWith("blob:")) return url;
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

    // ── QUẢN LÝ LOCATION POPUP & DATA (CHỢ TỐT CUSTOM LIST STYLE) ──
    const [isOpenLocationPopup, setIsOpenLocationPopup] = useState(false);
    const [selectedProvince, setSelectedProvince] = useState("");
    const [selectedWard, setSelectedWard] = useState("");
    const [provinces, setProvinces] = useState([]);
    const [communes, setCommunes] = useState([]);

    useEffect(() => {
        const loadProvinces = async () => {
            try {
                const data = await getAllProvinces();
                setProvinces(data);
            } catch (err) {
                console.error("Load provinces failed", err);
            }
        };

        loadProvinces();
    }, []);

    // Trạng thái bật/tắt hiển thị danh sách + ô search tương ứng khi được nhấn
    const [activeDropdown, setActiveDropdown] = useState(""); // "" | "province" | "ward"

    const [searchProvinceKeyword, setSearchProvinceKeyword] = useState("");
    const [searchWardKeyword, setSearchWardKeyword] = useState("");


    const filteredProvinces = useMemo(() => {
        return provinces.filter(p =>
            p.name.toLowerCase()
                .includes(searchProvinceKeyword.toLowerCase())
        );
    }, [provinces, searchProvinceKeyword]);

    const availableWards = useMemo(() => {
        return communes.filter(c =>
            c.name.toLowerCase()
                .includes(searchWardKeyword.toLowerCase())
        );
    }, [communes, searchWardKeyword]);

    const handleSelectProvince = async (provinceCode) => {
        setSelectedProvince(provinceCode);
        setSelectedWard("");

        setSearchWardKeyword("");
        setActiveDropdown("");

        if (!provinceCode) {
            setCommunes([]);
            return;
        }

        try {
            const data = await getCommunesByProvince(provinceCode);
            setCommunes(data);
        } catch (err) {
            console.error("Load communes failed", err);
            setCommunes([]);
        }
    };

    const handleSelectWard = (communeCode) => {
        setSelectedWard(communeCode);
        setActiveDropdown("");
    };

    const selectedProvinceLabel = useMemo(() => {
        if (!selectedProvince) return "Chọn Tỉnh / Thành phố";

        return provinces.find(
            p => p.code === selectedProvince
        )?.name || "Chọn Tỉnh / Thành phố";
    }, [selectedProvince, provinces]);

    const locationDisplayLabel = useMemo(() => {
        if (!selectedProvince) return "Toàn quốc";

        const province = provinces.find(
            p => p.code === selectedProvince
        );

        const commune = communes.find(
            c => c.code === selectedWard
        );

        if (!commune) {
            return province?.name || "Toàn quốc";
        }

        return `${commune.name}, ${province?.name}`;
    }, [
        selectedProvince,
        selectedWard,
        provinces,
        communes
    ]);


    const handleSearchHistoryScroll = (event) => {
        const element = event.currentTarget;

        const nearBottom =
            element.scrollTop
            + element.clientHeight
            >= element.scrollHeight - 24;

        if (
            nearBottom
            && hasMoreSearchHistory
            && !loadingSearchHistory
        ) {
            loadSearchHistory({
                page: searchHistoryPage + 1,
                reset: false,
            });
        }
    };


    const [isOpenNotification, setIsOpenNotification] = useState(false);
    const [isMobileFilterOpen, setIsMobileFilterOpen] = useState(false);

    const notificationRef = useRef(null);
    const bellButtonRef = useRef(null);
    const locationPopupRef = useRef(null);
    const locationBtnRef = useRef(null);
    const mobileFilterRef = useRef(null);
    const mobileFilterBtnRef = useRef(null);
    const searchHistoryRef = useRef(null);
    const searchInputRef = useRef(null);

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
            if (
                notificationRef.current
                && !notificationRef.current.contains(e.target)
                && bellButtonRef.current
                && !bellButtonRef.current.contains(e.target)
            ) {
                setIsOpenNotification(false);
            }

            if (
                locationPopupRef.current
                && !locationPopupRef.current.contains(e.target)
                && locationBtnRef.current
                && !locationBtnRef.current.contains(e.target)
            ) {
                setIsOpenLocationPopup(false);
                setActiveDropdown("");
            }

            if (
                mobileFilterRef.current
                && !mobileFilterRef.current.contains(e.target)
                && mobileFilterBtnRef.current
                && !mobileFilterBtnRef.current.contains(e.target)
            ) {
                setIsMobileFilterOpen(false);
            }

            if (
                showSearchHistory
                && searchHistoryRef.current
                && !searchHistoryRef.current.contains(e.target)
                && searchInputRef.current
                && !searchInputRef.current.contains(e.target)
            ) {
                setShowSearchHistory(false);
            }
        }

        document.addEventListener(
            "mousedown",
            handleClickOutside
        );

        return () => {
            document.removeEventListener(
                "mousedown",
                handleClickOutside
            );
        };
    }, [showSearchHistory]);

    const navClass = ({ isActive }) =>
        `flex items-center gap-2 px-3.5 py-1.5 rounded-xl font-semibold text-sm transition-all duration-300 ${isActive ? "bg-white/15 text-beige shadow-md scale-105" : "text-white hover:bg-white/10 hover:text-beige"
        }`;

    const mobileNavClass = ({ isActive }) =>
        `flex flex-col items-center justify-center p-2.5 rounded-xl transition-all duration-300 ${isActive ? "bg-white/15 text-beige" : "text-white/80 hover:bg-white/10 hover:text-white"
        }`;

    return (
        <header className="w-full border-b border-sky/20 sticky top-0 z-50 shadow-lg select-none">
            {/* Topbar chính */}
            <div className="w-full bg-navy backdrop-blur relative z-30">
                <div className="max-w-8xl mx-auto flex items-center justify-between px-4 sm:px-6 xl:px-20 py-2.5">
                    {/* Logo */}
                    <NavLink to="/" className="text-2xl font-black text-sky italic tracking-tight flex items-center gap-2 cursor-pointer shrink-0">
                        <img src={Logo} alt="logo" className="w-11 h-11 object-contain" />
                        <span className="hidden sm:inline">Ocean</span>
                    </NavLink>

                    {/* Điều hướng Desktop */}
                    <nav className="hidden md:flex items-center gap-1.5">
                        <NavLink to="/user/booking-map" end className={navClass}>
                            <House size={16} />
                            Trang chủ
                        </NavLink>

                        <NavLink to="/user" end className={navClass}>
                            <Map size={16} />
                            Dịch vụ
                        </NavLink>

                        <NavLink to="/user/booking-history" className={navClass}>
                            <CalendarDays size={16} />
                            Lịch sử đặt
                        </NavLink>
                    </nav>

                    {/* Điều hướng Mobile */}
                    {/* Mobile */}
                    <nav className="flex md:hidden items-center gap-0.5">
                        <NavLink
                            to="/user/booking-map"
                            end
                            className={mobileNavClass}
                            title="Trang chủ"
                        >
                            <House size={18} />
                        </NavLink>

                        <NavLink
                            to="/user"
                            end
                            className={mobileNavClass}
                            title="Dịch vụ"
                        >
                            <Map size={18} />
                        </NavLink>

                        <NavLink
                            to="/user/booking-history"
                            className={mobileNavClass}
                            title="Lịch sử đặt"
                        >
                            <CalendarDays size={18} />
                        </NavLink>
                    </nav>

                    {/* Khối chức năng bên phải */}
                    <div className="flex items-center gap-1 sm:gap-2 shrink-0">
                        <div className="relative">
                            <button
                                onClick={() => navigate("/user/favorites")}
                                className={`
                                    relative
                                    p-2
                                    sm:p-2.5
                                    rounded-xl
                                    transition-all
                                    duration-300
                                    group
                                    ${favoritePulse === "add"
                                        ? "scale-110 bg-white/10"
                                        : favoritePulse === "remove"
                                            ? "scale-95"
                                            : ""
                                    }
                                    ${location.pathname === "/user/favorites"
                                        ? "bg-white/10"
                                        : "hover:bg-white/10"
                                    }
                                `}
                                title="Danh mục yêu thích"
                            >
                                {/* Ripple khi danh sách yêu thích vừa thay đổi */}
                                {favoritePulse === "add" && (
                                    <span
                                        className="
                                            pointer-events-none
                                            absolute
                                            inset-1
                                            rounded-full
                                            bg-red-400/25
                                            animate-ping
                                        "
                                    />
                                )}

                                <Heart
                                    size={18}
                                    className={`
                                        relative
                                        z-10
                                        transition-all
                                        duration-300
                                        ${favoritePulse === "add"
                                            ? "text-red-400 fill-red-400 scale-125 -rotate-6"
                                            : favoritePulse === "remove"
                                                ? "scale-90"
                                                : location.pathname === "/user/favorites"
                                                    ? "text-red-400 fill-red-400"
                                                    : "text-white group-hover:text-red-400 group-hover:fill-red-400"
                                        }
                                    `}
                                />
                            </button>
                        </div>

                        <div className="relative">
                            <button
                                onClick={() => {
                                    setUnreadChatCount(0);
                                    navigate("/user/chat");
                                }}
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

            {/* Thanh Search tích hợp Bộ lọc Địa điểm */}
            {!hideSearchBar && (
                <div className="w-full bg-teal py-2 border-t border-white/10 relative z-10">
                    <div className="max-w-8xl mx-auto px-4 sm:px-6 xl:px-20">

                        {/* GIAO DIỆN SEARCH & FILTER CHO DESKTOP */}
                        <div className="hidden md:flex items-center gap-2 max-w-5xl mx-auto bg-navy/25 border border-white/20 rounded-xl p-1">

                            {/* Ô nhập từ khóa tìm kiếm chính */}
                            <div className="relative flex-[2.5] min-w-0">
                                <input
                                    ref={searchInputRef}
                                    type="text"
                                    placeholder="Tìm kiếm dịch vụ..."
                                    value={searchQuery}
                                    onChange={(e) => {
                                        setSearchQuery(e.target.value);
                                        setShowSearchHistory(true);
                                    }}
                                    onFocus={() => {
                                        setShowSearchHistory(true);

                                        setSearchHistoryPage(0);
                                        setHasMoreSearchHistory(true);

                                        loadSearchHistory({
                                            page: 0,
                                            reset: true,
                                        });
                                    }}
                                    onKeyDown={handleSearch}
                                    className="w-full bg-transparent text-white placeholder-white/50 text-sm pl-3 pr-8 py-1 focus:outline-none"
                                />
                                {searchQuery && (
                                    <X
                                        size={14}
                                        className="absolute right-3 top-1/2 -translate-y-1/2 text-white/40 hover:text-white cursor-pointer"
                                        onClick={() => setSearchQuery("")}
                                    />
                                )}

                                {showSearchHistory && (
                                    <div
                                        ref={searchHistoryRef}
                                        className="absolute left-0 right-0 top-full mt-3 z-50 rounded-xl border border-sky/20 bg-white shadow-2xl overflow-hidden"
                                    >
                                        <div className="flex items-center justify-between border-b border-sky/10 px-4 py-3">
                                            <span className="text-xs font-bold text-navy">
                                                Lịch sử tìm kiếm
                                            </span>

                                            {searchHistory.length > 0 && (
                                                <button
                                                    type="button"
                                                    onClick={async () => {
                                                        try {
                                                            await clearSearchHistory();

                                                            setSearchHistory([]);
                                                            setSearchHistoryPage(0);
                                                            setHasMoreSearchHistory(false);
                                                        } catch (error) {
                                                            console.error(
                                                                "CLEAR SEARCH HISTORY ERROR:",
                                                                error
                                                            );
                                                        }
                                                    }}
                                                    className="text-[11px] font-semibold text-red-500 hover:underline"
                                                >
                                                    Xóa tất cả
                                                </button>
                                            )}
                                        </div>

                                        {loadingSearchHistory && searchHistory.length === 0 ? (
                                            <div className="px-4 py-4 text-xs text-gray-400">
                                                Đang tải lịch sử...
                                            </div>
                                        ) : searchHistory.length === 0 ? (
                                            <div className="px-4 py-4 text-xs text-gray-400">
                                                Chưa có lịch sử tìm kiếm.
                                            </div>
                                        ) : (
                                            <div
                                                ref={searchHistoryContainerRef}
                                                onScroll={handleSearchHistoryScroll}
                                                className="max-h-72 overflow-y-auto custom-scrollbar"
                                            >
                                                {searchHistory.map((item) => (
                                                    <div
                                                        key={item.historyId}
                                                        className="flex items-center gap-2 border-b border-gray-100 px-3 py-2 last:border-0 hover:bg-gray-50"
                                                    >
                                                        <button
                                                            type="button"
                                                            onClick={() => {
                                                                const params =
                                                                    new URLSearchParams();

                                                                if (item.keyword) {
                                                                    params.set(
                                                                        "q",
                                                                        item.keyword
                                                                    );
                                                                }

                                                                if (item.adminCategoryId) {
                                                                    params.set(
                                                                        "cat",
                                                                        item.adminCategoryId
                                                                    );
                                                                }

                                                                if (item.provinceCode) {
                                                                    params.set(
                                                                        "province",
                                                                        item.provinceCode
                                                                    );
                                                                }

                                                                if (item.communeCode) {
                                                                    params.set(
                                                                        "ward",
                                                                        item.communeCode
                                                                    );
                                                                }

                                                                setSearchQuery(
                                                                    item.keyword || ""
                                                                );

                                                                setShowSearchHistory(false);

                                                                navigate(
                                                                    `/user/search-result?${params.toString()}`
                                                                );
                                                            }}
                                                            className="flex min-w-0 flex-1 items-center gap-2 text-left"
                                                        >
                                                            <Search
                                                                size={13}
                                                                className="shrink-0 text-teal"
                                                            />

                                                            <div className="min-w-0">
                                                                <p className="truncate text-xs font-semibold text-navy">
                                                                    {item.keyword ||
                                                                        "Tìm kiếm theo bộ lọc"}
                                                                </p>

                                                                <p className="text-[10px] text-gray-400">
                                                                    {item.resultCount ?? 0} kết quả
                                                                </p>
                                                            </div>
                                                        </button>

                                                        <button
                                                            type="button"
                                                            onClick={async (event) => {
                                                                event.stopPropagation();

                                                                try {
                                                                    await deleteSearchHistory(
                                                                        item.historyId
                                                                    );

                                                                    setSearchHistory((prev) =>
                                                                        dedupeHistoryItems(
                                                                            prev.filter(
                                                                                (history) =>
                                                                                    history.historyId !==
                                                                                    item.historyId
                                                                            )
                                                                        )
                                                                    );
                                                                } catch (error) {
                                                                    console.error(
                                                                        "DELETE SEARCH HISTORY ERROR:",
                                                                        error
                                                                    );
                                                                }
                                                            }}
                                                            className="rounded-full p-1 text-gray-400 hover:bg-red-50 hover:text-red-500"
                                                        >
                                                            <X size={13} />
                                                        </button>
                                                    </div>
                                                ))}

                                                {loadingSearchHistory && (
                                                    <div className="px-4 py-3 text-center text-[11px] text-gray-400">
                                                        Đang tải thêm...
                                                    </div>
                                                )}

                                                {!hasMoreSearchHistory &&
                                                    searchHistory.length > 0 && (
                                                        <div className="px-4 py-2 text-center text-[10px] text-gray-300">
                                                            Đã hiển thị toàn bộ lịch sử
                                                        </div>
                                                    )}
                                            </div>
                                        )}
                                    </div>
                                )}
                            </div>

                            <div className="w-[1px] h-5 bg-white/20"></div>

                            {/* TAG CHỌN KHU VỰC */}
                            <div className="relative flex-[1.2] min-w-[130px]">
                                <button
                                    ref={locationBtnRef}
                                    onClick={() => setIsOpenLocationPopup(!isOpenLocationPopup)}
                                    className="w-full flex items-center justify-between text-left text-[11px] font-semibold text-white px-2.5 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 border border-white/10 transition-all"
                                >
                                    <div className="flex items-center gap-1.5 truncate">
                                        <MapPin size={12} className="text-sky shrink-0" />
                                        <span className="truncate text-white/90">{locationDisplayLabel}</span>
                                    </div>
                                    <ChevronDown size={11} className="text-white/60 shrink-0 ml-1" />
                                </button>

                                {/* POPUP KHUNG TÌM KIẾM ĐỊA ĐIỂM TÙY CHỈNH */}
                                {isOpenLocationPopup && (
                                    <div
                                        ref={locationPopupRef}
                                        className="absolute right-0 top-full mt-2 w-72 bg-white rounded-xl shadow-2xl border border-teal/20 p-4 z-50 flex flex-col gap-3"
                                        style={{ animation: "slideDown 0.15s ease-out" }}
                                    >
                                        <div className="flex items-center justify-between border-b border-teal/10 pb-2">
                                            <span className="text-teal font-bold text-xs">Lọc theo vị trí</span>
                                            {(selectedProvince || selectedWard) && (
                                                <button
                                                    onClick={() => {
                                                        setSelectedProvince("");
                                                        setSelectedWard("");
                                                        setSearchProvinceKeyword("");
                                                        setSearchWardKeyword("");
                                                        setActiveDropdown("");
                                                    }}
                                                    className="text-[11px] text-red-500 font-medium hover:underline"
                                                >
                                                    Xóa lọc
                                                </button>
                                            )}
                                        </div>

                                        {/* Cấp 1: Tỉnh / Thành phố */}
                                        <div className="flex flex-col gap-1 relative">
                                            <label className="text-[10px] text-teal/80 uppercase font-semibold mb-0.5">Tỉnh / Thành phố</label>

                                            {/* Tag Nút nhấn Chọn - Khi Click mới hiển thị List & Search */}
                                            <div
                                                onClick={() => setActiveDropdown(activeDropdown === "province" ? "" : "province")}
                                                className={`w-full flex items-center justify-between border rounded-md px-2.5 py-1.5 text-[11px] font-medium transition-colors cursor-pointer ${activeDropdown === "province" ? "border-teal bg-teal/5 text-teal" : "border-teal/20 text-teal-900 bg-white hover:bg-teal/5"
                                                    }`}
                                            >
                                                <span className="truncate">{selectedProvinceLabel}</span>
                                                <ChevronDown size={12} className={`text-teal/50 transition-transform ${activeDropdown === "province" ? "rotate-180" : ""}`} />
                                            </div>

                                            {/* Khung tìm kiếm và Danh sách tỉnh chỉ hiển thị khi bấm */}
                                            {activeDropdown === "province" && (
                                                <div className="absolute left-0 top-[102%] w-full bg-white border border-teal/20 rounded-md shadow-xl z-50 p-2 flex flex-col gap-1.5 animate-[slideDown_0.12s_ease-out]">
                                                    <div className="relative">
                                                        <Search size={11} className="absolute left-2.5 top-2.5 text-teal/40" />
                                                        <input
                                                            type="text"
                                                            autoFocus
                                                            placeholder="Nhập tên tỉnh cần tìm..."
                                                            value={searchProvinceKeyword}
                                                            onChange={(e) => setSearchProvinceKeyword(e.target.value)}
                                                            className="w-full bg-teal/5 text-teal text-[11px] border border-teal/10 rounded pl-6 pr-2 py-1.5 focus:outline-none focus:border-teal/40"
                                                        />
                                                    </div>
                                                    <div className="max-h-36 overflow-y-auto custom-scrollbar flex flex-col">
                                                        <div
                                                            onClick={() => handleSelectProvince("")}
                                                            className="px-2.5 py-1.5 text-[11px] text-teal-900 hover:bg-teal/5 cursor-pointer rounded"
                                                        >
                                                            -- Toàn quốc --
                                                        </div>
                                                        {filteredProvinces.map(p => (
                                                            <div
                                                                key={p.code}
                                                                onClick={() => handleSelectProvince(p.code)}
                                                                className={`px-2.5 py-1.5 text-[11px] hover:bg-teal/5 cursor-pointer rounded flex items-center justify-between ${selectedProvince === p.code
                                                                    ? "text-teal font-bold bg-teal/5"
                                                                    : "text-teal-900"
                                                                    }`}
                                                            >
                                                                <span>{p.name}</span>
                                                            </div>
                                                        ))}
                                                        {filteredProvinces.length === 0 && (
                                                            <span className="text-[10px] text-teal/40 p-2 text-center">Không tìm thấy tỉnh</span>
                                                        )}
                                                    </div>
                                                </div>
                                            )}
                                        </div>

                                        {/* Cấp 2: Quận / Huyện */}
                                        <div className="flex flex-col gap-1 relative">
                                            <label className="text-[10px] text-teal/80 uppercase font-semibold mb-0.5">Xã / Phường</label>

                                            {/* Tag Nút nhấn Chọn Quận/Huyện */}
                                            <div
                                                onClick={() => selectedProvince && setActiveDropdown(activeDropdown === "ward" ? "" : "ward")}
                                                className={`w-full flex items-center justify-between border rounded-md px-2.5 py-1.5 text-[11px] font-medium transition-colors ${!selectedProvince
                                                    ? "bg-teal/5 border-teal/5 text-teal/30 cursor-not-allowed"
                                                    : activeDropdown === "ward" ? "border-teal bg-teal/5 text-teal cursor-pointer" : "border-teal/20 text-teal-900 bg-white hover:bg-teal/5 cursor-pointer"
                                                    }`}
                                            >
                                                <span className="truncate">
                                                    {
                                                        communes.find(c => c.code === selectedWard)?.name ||
                                                        (selectedProvince ? "Tất cả" : "Vui lòng chọn tỉnh trước")
                                                    }
                                                </span>
                                                <ChevronDown size={12} className={`text-teal/50 transition-transform ${activeDropdown === "ward" ? "rotate-180" : ""}`} />
                                            </div>

                                            {/* Khung tìm kiếm và Danh sách Quận/Huyện chỉ hiển thị khi bấm */}
                                            {selectedProvince && activeDropdown === "ward" && (
                                                <div className="absolute left-0 top-[102%] w-full bg-white border border-teal/20 rounded-md shadow-xl z-50 p-2 flex flex-col gap-1.5 animate-[slideDown_0.12s_ease-out]">
                                                    <div className="relative">
                                                        <Search size={11} className="absolute left-2.5 top-2.5 text-teal/40" />
                                                        <input
                                                            type="text"
                                                            autoFocus
                                                            placeholder="Nhập xã/phường cần tìm..."
                                                            value={searchWardKeyword}
                                                            onChange={(e) => setSearchWardKeyword(e.target.value)}
                                                            className="w-full bg-teal/5 text-teal text-[11px] border border-teal/10 rounded pl-6 pr-2 py-1.5 focus:outline-none focus:border-teal/40"
                                                        />
                                                    </div>
                                                    <div className="max-h-36 overflow-y-auto custom-scrollbar flex flex-col">
                                                        <div
                                                            onClick={() => handleSelectWard("")}
                                                            className="px-2.5 py-1.5 text-[11px] text-teal-900 hover:bg-teal/5 cursor-pointer rounded"
                                                        >
                                                            -- Tất cả --
                                                        </div>
                                                        {availableWards.map(commune => (
                                                            <div
                                                                key={commune.code}
                                                                onClick={() => handleSelectWard(commune.code)}
                                                                className={`px-2.5 py-1.5 text-[11px] hover:bg-teal/5 cursor-pointer rounded flex items-center justify-between ${selectedWard === commune.code
                                                                    ? "text-teal font-bold bg-teal/5"
                                                                    : "text-teal-900"
                                                                    }`}
                                                            >
                                                                <span>{commune.name}</span>
                                                            </div>
                                                        ))}
                                                        {availableWards.length === 0 && (
                                                            <span className="text-[10px] text-teal/40 p-2 text-center">Không tìm thấy khu vực</span>
                                                        )}
                                                    </div>
                                                </div>
                                            )}
                                        </div>

                                        <button
                                            onClick={() => setIsOpenLocationPopup(false)}
                                            className="w-full py-2 bg-teal hover:bg-teal-600 text-white font-bold text-[11px] rounded-lg text-center transition-colors shadow-sm mt-1.5 relative z-10"
                                        >
                                            Xác nhận
                                        </button>
                                    </div>
                                )}
                            </div>

                            {/* Nút Tìm kiếm */}
                            <button
                                onClick={handleSearchClick}
                                className="px-4 py-1.5 text-[11px] font-bold bg-sky hover:bg-sky/90 text-navy rounded-lg transition-colors flex items-center gap-1 shrink-0"
                            >
                                <Search size={12} />
                                Tìm kiếm
                            </button>
                        </div>

                        {/* GIAO DIỆN SEARCH & FILTER CHO MOBILE */}
                        <div className="flex md:hidden items-center gap-2">
                            <div className="relative flex-1 min-w-0">
                                <input
                                    type="text"
                                    placeholder="Tìm kiếm dịch vụ..."
                                    value={searchQuery}
                                    onChange={(e) => setSearchQuery(e.target.value)}
                                    onKeyDown={handleSearch}
                                    className="w-full bg-navy/25 border border-white/20 rounded-xl py-1.5 pl-3.5 pr-9 text-white placeholder-white/60 text-sm focus:outline-none focus:bg-navy/35 transition-all"
                                />
                                <Search
                                    onClick={handleSearchClick}
                                    className="absolute right-3 top-2.5 text-white/60 w-3.5 h-3.5 cursor-pointer"
                                />
                            </div>

                            {/* Nút Lọc Địa điểm Mobile */}
                            <div className="relative shrink-0">
                                <button
                                    ref={mobileFilterBtnRef}
                                    onClick={() => setIsMobileFilterOpen(!isMobileFilterOpen)}
                                    className={`flex items-center gap-1 px-2.5 py-1.5 rounded-xl border text-[11px] font-bold transition-all ${isMobileFilterOpen || selectedProvince
                                        ? "bg-white/20 border-white/40 text-white"
                                        : "bg-navy/25 border-white/20 text-white/80"
                                        }`}
                                >
                                    <SlidersHorizontal size={13} />
                                    <span>{selectedProvince ? locationDisplayLabel : "Lọc"}</span>
                                </button>

                                {/* POPUP ĐỊA ĐIỂM MOBILE (CHỢ TỐT CUSTOM LIST STYLE) */}
                                {isMobileFilterOpen && (
                                    <div
                                        ref={mobileFilterRef}
                                        className="absolute right-0 top-full mt-2 w-64 bg-white rounded-xl shadow-2xl border border-teal/20 p-4 z-50 flex flex-col gap-3.5"
                                    >
                                        <div className="flex items-center justify-between border-b border-teal/10 pb-1.5">
                                            <span className="text-teal font-bold text-xs">Khu vực</span>
                                            <X size={14} className="text-teal/60 cursor-pointer" onClick={() => setIsMobileFilterOpen(false)} />
                                        </div>

                                        {/* Tỉnh Mobile */}
                                        <div className="flex flex-col gap-1 relative">
                                            <div
                                                onClick={() => setActiveDropdown(activeDropdown === "province" ? "" : "province")}
                                                className="w-full flex items-center justify-between border border-teal/20 bg-white rounded-md px-2.5 py-1.5 text-[11px] text-teal-900 cursor-pointer"
                                            >
                                                <span className="truncate">{selectedProvinceLabel}</span>
                                                <ChevronDown size={11} className="text-teal/40" />
                                            </div>

                                            {activeDropdown === "province" && (
                                                <div className="absolute left-0 top-[102%] w-full bg-white border border-teal/20 rounded-md shadow-xl z-50 p-2 flex flex-col gap-1.5">
                                                    <input
                                                        type="text"
                                                        autoFocus
                                                        placeholder="Tìm tỉnh..."
                                                        value={searchProvinceKeyword}
                                                        onChange={(e) => setSearchProvinceKeyword(e.target.value)}
                                                        className="w-full bg-teal/5 text-teal text-[11px] border border-teal/10 rounded px-2 py-1 focus:outline-none"
                                                    />
                                                    <div className="max-h-28 overflow-y-auto flex flex-col">
                                                        <div onClick={() => handleSelectProvince("")} className="px-2 py-1 text-[11px] text-teal-900">-- Toàn quốc --</div>
                                                        {filteredProvinces.map(p => (
                                                            <div key={p.code} onClick={() => handleSelectProvince(p.code)} className="px-2 py-1 text-[11px] text-teal-900">{p.name}</div>
                                                        ))}
                                                    </div>
                                                </div>
                                            )}
                                        </div>

                                        {/* Xã Mobile */}
                                        <div className="flex flex-col gap-1 relative">
                                            <div
                                                onClick={() => selectedProvince && setActiveDropdown(activeDropdown === "ward" ? "" : "ward")}
                                                className={`w-full flex items-center justify-between border rounded-md px-2.5 py-1.5 text-[11px] ${selectedProvince ? "border-teal/20 bg-white text-teal-900 cursor-pointer" : "bg-teal/5 border-teal/5 text-teal/30 cursor-not-allowed"}`}
                                            >
                                                <span className="truncate">
                                                    {
                                                        communes.find(c => c.code === selectedWard)?.name ||
                                                        (selectedProvince ? "Tất cả" : "Chọn tỉnh trước")
                                                    }
                                                </span>
                                                <ChevronDown size={11} className="text-teal/40" />
                                            </div>

                                            {selectedProvince && activeDropdown === "ward" && (
                                                <div className="absolute left-0 top-[102%] w-full bg-white border border-teal/20 rounded-md shadow-xl z-50 p-2 flex flex-col gap-1.5">
                                                    <input
                                                        type="text"
                                                        autoFocus
                                                        placeholder="Tìm xã/phường..."
                                                        value={searchWardKeyword}
                                                        onChange={(e) => setSearchWardKeyword(e.target.value)}
                                                        className="w-full bg-teal/5 text-teal text-[11px] border border-teal/10 rounded px-2 py-1 focus:outline-none"
                                                    />
                                                    <div className="max-h-28 overflow-y-auto flex flex-col">
                                                        <div onClick={() => handleSelectWard("")} className="px-2 py-1 text-[11px] text-teal-900">-- Tất cả --</div>
                                                        {availableWards.map(commune => (
                                                            <div key={commune.code} onClick={() => handleSelectWard(commune.code)} className="px-2 py-1 text-[11px] text-teal-900">{commune.name}</div>
                                                        ))}
                                                    </div>
                                                </div>
                                            )}
                                        </div>

                                        <div className="flex gap-2 pt-1 relative z-10">
                                            <button
                                                onClick={() => {
                                                    setSelectedProvince("");
                                                    setSelectedWard("");
                                                    setSearchProvinceKeyword("");
                                                    setSearchWardKeyword("");
                                                    setActiveDropdown("");
                                                }}
                                                className="flex-1 py-1.5 rounded-md text-[11px] font-semibold text-teal/60 border border-teal/20 bg-teal/5 text-center"
                                            >
                                                Xóa
                                            </button>
                                            <button
                                                onClick={() => { setIsMobileFilterOpen(false); executeSearch(); }}
                                                className="flex-1 py-1.5 bg-teal hover:bg-teal-600 text-white font-bold text-[11px] rounded-md shadow-sm"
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

            {/* Khung hiệu ứng keyframes và tùy chỉnh thanh cuộn nội bộ */}
            <style>{`
            @keyframes slideDown {
                from { opacity: 0; transform: translateY(-8px); }
                to   { opacity: 1; transform: translateY(0); }
            }
            .custom-scrollbar::-webkit-scrollbar {
                width: 4px;
            }
            .custom-scrollbar::-webkit-scrollbar-track {
                background: rgba(20, 110, 120, 0.05);
                border-radius: 4px;
            }
            .custom-scrollbar::-webkit-scrollbar-thumb {
                background: rgba(20, 110, 120, 0.2);
                border-radius: 4px;
            }
            .custom-scrollbar::-webkit-scrollbar-thumb:hover {
                background: rgba(20, 110, 120, 0.4);
            }
        `}</style>
        </header>
    );

}
