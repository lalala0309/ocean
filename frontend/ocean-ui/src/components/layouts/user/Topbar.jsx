import useChatTopbar from "../../../hooks/useChatTopbar";

import {
    Bell,
    CalendarDays,
    ChevronDown,
    Heart,
    House,
    LogOut,
    Map as MapIcon,
    MapPin,
    MessageCircleMore,
    Search,
    SlidersHorizontal,
    UserRound,
    X,
} from "lucide-react";

import {
    useCallback,
    useEffect,
    useLayoutEffect,
    useMemo,
    useRef,
    useState,
} from "react";

import { createPortal } from "react-dom";
import {
    NavLink,
    useLocation,
    useNavigate,
} from "react-router-dom";
import {
    getCachedProvinces as getAllProvinces,
    getCachedCommunesByProvince as getCommunesByProvince,
} from "../../../api/areaSearchCache";

import {
    getCachedSearchHistory,
    invalidateSearchHistoryCache,
} from "../../../api/searchHistoryCache";


import { getProfile } from "../../../api/UserApi";
import { resolveApiUrl } from "../../../utils/apiUrl";

import {
    clearSearchHistory,
    deleteSearchHistory,
    getServiceSearchSuggestions
} from "../../../api/SearchApi";

import Logo from "../../../assets/images/logo.png";


import useCustomerNotifications from "../../../hooks/useCustomerNotifications";

import { logout } from "../../Logout";

import NotificationSidebar from "./NotificationSidebar";

const SEARCH_HISTORY_PAGE_SIZE = 10;


/**
 * Chuyển thanh tìm kiếm vào banner trên trang dịch vụ.
 * Những trang khác giữ vị trí tìm kiếm ở Topbar.
 */
function SearchPlacement({ inBanner, children }) {
    const [target, setTarget] = useState(null);

    useLayoutEffect(() => {
        if (!inBanner) {
            setTarget(null);
            return;
        }

        // Outlet có thể mount sau Topbar (ví dụ lazy/Suspense).
        // Theo dõi DOM để tự gắn lại khi banner xuất hiện hoặc remount.
        const syncTarget = () => {
            const next = document.getElementById("ocean-banner-search-slot");
            setTarget(previous => previous === next ? previous : next);
        };
        const observer = new MutationObserver(syncTarget);
        observer.observe(document.body, { childList: true, subtree: true });
        syncTarget();
        return () => observer.disconnect();
    }, [inBanner]);

    // Trang kết quả giữ thanh tìm kiếm ngay dưới thanh điều hướng.
    if (!inBanner) return children;

    // Không render nhầm lên Topbar trong lúc chờ banner mount.
    return target?.isConnected ? createPortal(children, target) : null;
}

function buildHistoryKey(item) {
    const keyword = String(item?.keyword ?? "")
        .normalize("NFC")
        .trim()
        .toLocaleLowerCase("vi-VN")
        .replace(/\s+/g, " ");

    // Nếu có từ khóa, chỉ lọc trùng theo tên tìm kiếm.
    if (keyword) {
        return `keyword:${keyword}`;
    }

    // Nếu không có từ khóa, phân biệt theo bộ lọc.
    return [
        "filter",
        item?.adminCategoryId ?? "",
        item?.provinceCode ?? "",
        item?.communeCode ?? "",
    ].join("|");
}

// Giữ mục đầu tiên (mới nhất). Gom các historyId trùng
// vào duplicateIds để xóa được hết một lần.
function dedupeHistoryItems(items = []) {
    const byKey = new Map();

    for (const item of items) {
        const id =
            item?.historyId != null
                ? String(item.historyId)
                : null;

        if (!id) continue;

        const ids = [id, ...(item.duplicateIds ?? [])];
        const key = buildHistoryKey(item);
        const existing = byKey.get(key);

        if (existing) {
            ids.forEach((value) => {
                if (!existing.duplicateIds.includes(value)) {
                    existing.duplicateIds.push(value);
                }
            });
            continue;
        }

        byKey.set(key, {
            ...item,
            duplicateIds: [...new Set(ids)],
        });
    }

    return [...byKey.values()];
}

export default function Topbar() {
    const navigate = useNavigate();
    const location = useLocation();

    // =====================================================
    // CUSTOMER
    // =====================================================

    const [userName, setUserName] = useState(
        localStorage.getItem("fullName") ||
        localStorage.getItem("userName") ||
        "Người dùng"
    );

    const [userAvatar, setUserAvatar] = useState(
        localStorage.getItem("userAvatar") || ""
    );

    const [userRole, setUserRole] = useState(
        localStorage.getItem("roleDisplay") ||
        localStorage.getItem("userRoleDisplay") ||
        "Thành viên"
    );

    // =====================================================
    // SEARCH
    // =====================================================

    const [searchQuery, setSearchQuery] = useState("");
    const selectedSuggestionRef = useRef(null);
    const selectedCategoryRef = useRef(""); // danh mục lấy từ lịch sử
    // Gợi ý tìm kiếm: tên dịch vụ, danh mục và nhà cung cấp.
    const [searchSuggestions, setSearchSuggestions] = useState([]);
    const [loadingSuggestions, setLoadingSuggestions] = useState(false);
    const [suggestionsError, setSuggestionsError] = useState(false);
    const [activeSuggestionIndex, setActiveSuggestionIndex] = useState(-1);

    const [searchHistory, setSearchHistory] = useState([]);
    const [showSearchHistory, setShowSearchHistory] = useState(false);
    const [loadingSearchHistory, setLoadingSearchHistory] = useState(false);
    const [searchHistoryPage, setSearchHistoryPage] = useState(0);
    const [hasMoreSearchHistory, setHasMoreSearchHistory] = useState(true);

    const loadingSearchHistoryRef = useRef(false);
    const searchHistoryRequestIdRef = useRef(0);

    const searchHistoryTokenRef = useRef(null);
    const searchHistoryContainerRef = useRef(null);
    const searchHistoryRef = useRef(null);
    const searchInputRef = useRef(null);

    // =====================================================
    // LOCATION
    // =====================================================

    const [isOpenLocationPopup, setIsOpenLocationPopup] =
        useState(false);

    const [isMobileFilterOpen, setIsMobileFilterOpen] =
        useState(false);

    const [selectedProvince, setSelectedProvince] =
        useState("");

    const [selectedWard, setSelectedWard] =
        useState("");

    const [provinces, setProvinces] = useState([]);
    const [communes, setCommunes] = useState([]);

    const [loadingCommunes, setLoadingCommunes] = useState(false);
    const [communesError, setCommunesError] = useState("");
    const [activeDropdown, setActiveDropdown] =
        useState("");

    const [
        searchProvinceKeyword,
        setSearchProvinceKeyword,
    ] = useState("");

    const [
        searchWardKeyword,
        setSearchWardKeyword,
    ] = useState("");

    const locationPopupRef = useRef(null);
    const locationBtnRef = useRef(null);

    const mobileFilterRef = useRef(null);
    const mobileFilterBtnRef = useRef(null);

    // =====================================================
    // FAVORITES
    // =====================================================

    const [favoritePulse, setFavoritePulse] =
        useState("");

    const favoritePulseTimerRef = useRef(null);

    // =====================================================
    // CUSTOMER NOTIFICATION
    // =====================================================

    const [isOpenNotification, setIsOpenNotification] =
        useState(false);

    const notificationRef = useRef(null);
    const bellButtonRef = useRef(null);

    const {
        notifications,
        unreadCount,

        loading: notificationLoading,
        loadingMore: notificationLoadingMore,
        updating: notificationUpdating,

        connected: notificationConnected,
        hasMore: notificationHasMore,
        error: notificationError,

        refresh: refreshNotifications,
        loadMore: loadMoreNotifications,

        markAsRead: markNotificationAsRead,
        markAllAsRead: markAllNotificationsAsRead,
    } = useCustomerNotifications();

    const hasUnread = unreadCount > 0;

    // =====================================================
    // ROUTE
    // =====================================================

    const isChatPage =
        location.pathname === "/user/chat";

    const isServiceHome =
        location.pathname === "/user" ||
        location.pathname === "/user/";

    const isSearchResultPage =
        location.pathname === "/user/search-result";

    const hideSearchBar =
        !isServiceHome && !isSearchResultPage;

    useEffect(() => {
        if (!hideSearchBar) return;

        setShowSearchHistory(false);
        setIsOpenLocationPopup(false);
        setIsMobileFilterOpen(false);
        setActiveSuggestionIndex(-1);
        setActiveDropdown("");
    }, [hideSearchBar]);

    // Cache và đồng bộ badge Chat dùng chung.
    const unreadChatCount = useChatTopbar((room, event) => ({
        ...room,
        ...event,

        roomId:
            event.roomId ||
            room?.roomId,

        lastMessage:
            event.lastMessage ||
            room?.lastMessage,

        lastMessageAt:
            event.lastMessageAt ||
            room?.lastMessageAt,

        senderName:
            room?.roomType ===
                "BOOKING_STAFF_CUSTOMER"
                ? room?.targetDisplayName
                : room?.providerName ||
                room?.targetDisplayName,

        senderAvatar:
            room?.roomType ===
                "BOOKING_STAFF_CUSTOMER"
                ? room?.targetAvatarUrl
                : room?.providerAvatarUrl ||
                room?.targetAvatarUrl ||
                room?.roomAvatar ||
                room?.avatarUrl,
    }));


    // =====================================================
    // CHAT NOTIFICATION TOAST
    // =====================================================

    const [chatToast, setChatToast] =
        useState(null);

    const chatToastTimerRef =
        useRef(null);

    // Đóng thông báo tin nhắn.
    const closeChatToast = useCallback(() => {
        window.clearTimeout(
            chatToastTimerRef.current
        );

        setChatToast(null);
    }, []);

    // Lắng nghe sự kiện tin nhắn mới.
    useEffect(() => {
        const handleChatToast = (event) => {
            const detail = event.detail;

            if (
                !detail?.roomId ||
                isChatPage
            ) {
                return;
            }

            window.clearTimeout(
                chatToastTimerRef.current
            );

            setChatToast(detail);

            // Tự động đóng sau 4 giây.
            chatToastTimerRef.current =
                window.setTimeout(
                    () => setChatToast(null),
                    4000
                );
        };

        if (isChatPage) {
            closeChatToast();
        }

        window.addEventListener(
            "ocean-chat-toast",
            handleChatToast
        );

        return () => {
            window.removeEventListener(
                "ocean-chat-toast",
                handleChatToast
            );

            window.clearTimeout(
                chatToastTimerRef.current
            );
        };
    }, [
        isChatPage,
        closeChatToast,
    ]);

    // =====================================================
    // ĐỒNG BỘ SEARCH BAR VỚI URL TRANG KẾT QUẢ
    // =====================================================

    useEffect(() => {
        // Chỉ đồng bộ khi đang ở trang kết quả.
        // Không xóa lựa chọn khi khách chuyển sang trang khác.
        if (location.pathname !== "/user/search-result") {
            return;
        }

        const params = new URLSearchParams(location.search);

        const keyword = params.get("q") || "";
        const provinceCode = params.get("province") || "";
        const communeCode = provinceCode
            ? params.get("ward") || ""
            : "";

        selectedCategoryRef.current = params.get("cat") || "";

        setSearchQuery(keyword);
        setSelectedProvince(provinceCode);
        setSelectedWard(communeCode);

        // Đóng popup/gợi ý cũ sau khi điều hướng.
        setShowSearchHistory(false);
        setActiveSuggestionIndex(-1);
        setIsOpenLocationPopup(false);
        setIsMobileFilterOpen(false);
        setActiveDropdown("");

        setSearchProvinceKeyword("");
        setSearchWardKeyword("");

    }, [location.pathname, location.search]);

    // =====================================================
    // LOAD SEARCH SUGGESTIONS
    // =====================================================

    // Gọi API sau 300ms; bỏ qua kết quả cũ khi người dùng gõ tiếp.
    useEffect(() => {
        const keyword = searchQuery.trim();

        // Nếu vừa chọn một gợi ý thì không cần gọi lại API.
        if (
            selectedSuggestionRef.current !== null &&
            selectedSuggestionRef.current === keyword
        ) {
            setLoadingSuggestions(false);
            setSuggestionsError(false);
            return;
        }

        const controller = new AbortController();

        let active = true;

        setSearchSuggestions([]);

        setActiveSuggestionIndex(-1);

        setSuggestionsError(false);

        if (keyword.length < 2) {
            setLoadingSuggestions(false);

            return () => {
                active = false;

                controller.abort();
            };
        }

        setLoadingSuggestions(true);

        const timeoutId = setTimeout(async () => {
            if (
                !active ||
                controller.signal.aborted
            ) {
                return;
            }

            try {
                const result =
                    await getServiceSearchSuggestions(
                        keyword,
                        {
                            signal: controller.signal,
                        }
                    );

                if (
                    !active ||
                    controller.signal.aborted
                ) {
                    return;
                }

                setSearchSuggestions(
                    Array.isArray(result)
                        ? result.slice(0, 8)
                        : []
                );
            } catch (error) {
                if (
                    !active ||
                    controller.signal.aborted ||
                    error?.code === "ERR_CANCELED"
                ) {
                    return;
                }

                console.error(
                    "SEARCH SUGGESTIONS ERROR:",
                    error
                );

                setSuggestionsError(true);

                setSearchSuggestions([]);
            } finally {
                if (
                    active &&
                    !controller.signal.aborted
                ) {
                    setLoadingSuggestions(false);
                }
            }
        }, 300);

        return () => {
            active = false;

            clearTimeout(timeoutId);

            controller.abort();
        };
    }, [searchQuery]);

    // =====================================================
    // LOAD SEARCH HISTORY
    // =====================================================

    const loadSearchHistory = useCallback(
        async ({
            page = 0,
            reset = false,
        } = {}) => {
            const authId =
                localStorage.getItem("authId");

            const token =
                localStorage.getItem("token");

            // Kiểm tra phiên đăng nhập.

            if (
                searchHistoryTokenRef.current !== token
            ) {
                searchHistoryTokenRef.current = token;

                searchHistoryRequestIdRef.current += 1;

                loadingSearchHistoryRef.current = false;

                setSearchHistory([]);

                setSearchHistoryPage(0);

                setHasMoreSearchHistory(true);

                page = 0;

                reset = true;
            }

            if (!authId || !token) {
                searchHistoryRequestIdRef.current += 1;

                loadingSearchHistoryRef.current = false;

                setSearchHistory([]);

                setSearchHistoryPage(0);

                setLoadingSearchHistory(false);

                setHasMoreSearchHistory(false);

                return;
            }

            // Không gửi request phân trang trùng.
            // Nhưng cho phép reset thay thế request cũ.

            if (
                loadingSearchHistoryRef.current &&
                !reset
            ) {
                return;
            }

            const requestId =
                ++searchHistoryRequestIdRef.current;

            const isCurrentRequest = () => {
                return (
                    requestId ===
                    searchHistoryRequestIdRef.current &&

                    token ===
                    localStorage.getItem("token")
                );
            };

            try {
                loadingSearchHistoryRef.current = true;

                setLoadingSearchHistory(true);

                const data =
                    await getCachedSearchHistory({
                        page,
                        size: SEARCH_HISTORY_PAGE_SIZE,
                    });

                if (!isCurrentRequest()) {
                    return;
                }

                const content =
                    Array.isArray(data?.content)
                        ? data.content
                        : [];

                setSearchHistory((previous) => {
                    const merged =
                        reset
                            ? content
                            : [
                                ...previous,
                                ...content,
                            ];

                    return dedupeHistoryItems(
                        merged
                    );
                });

                setSearchHistoryPage(page);

                setHasMoreSearchHistory(
                    data?.last === false
                );
            } catch (error) {
                if (!isCurrentRequest()) {
                    return;
                }

                console.error(
                    "LOAD SEARCH HISTORY ERROR:",
                    error
                );

                if (reset) {
                    setSearchHistory([]);
                }

                setHasMoreSearchHistory(false);
            } finally {
                if (isCurrentRequest()) {
                    loadingSearchHistoryRef.current =
                        false;

                    setLoadingSearchHistory(false);
                }
            }
        },
        []
    );

    useEffect(() => {

        const handleSearchHistoryUpdated = () => {
            invalidateSearchHistoryCache();

            searchHistoryRequestIdRef.current += 1;

            loadingSearchHistoryRef.current = false;

            setLoadingSearchHistory(false);

            setSearchHistoryPage(0);

            setHasMoreSearchHistory(true);

            if (
                !localStorage.getItem("authId") ||
                !localStorage.getItem("token")
            ) {
                setSearchHistory([]);

                setHasMoreSearchHistory(false);

                return;
            }

            // Chỉ tải lại khi dropdown đang mở.
            // Khi đóng dropdown, lần mở tiếp theo
            // sẽ tải dữ liệu mới từ backend.

            if (!showSearchHistory) {
                return;
            }

            void loadSearchHistory({
                page: 0,
                reset: true,
            });
        };

        window.addEventListener(
            "search-history-updated",
            handleSearchHistoryUpdated
        );

        return () => {
            window.removeEventListener(
                "search-history-updated",
                handleSearchHistoryUpdated
            );
        };
    }, [loadSearchHistory]);

    // Sau khi gộp trùng, danh sách có thể quá ngắn để có thanh cuộn.
    // Khi đó tự tải trang kế tiếp cho đến khi đủ mục hoặc hết dữ liệu.
    useEffect(() => {
        if (
            !showSearchHistory ||
            searchQuery.trim() ||
            loadingSearchHistory ||
            !hasMoreSearchHistory ||
            searchHistory.length === 0 ||
            searchHistory.length >= SEARCH_HISTORY_PAGE_SIZE
        ) {
            return;
        }

        void loadSearchHistory({
            page: searchHistoryPage + 1,
            reset: false,
        });
    }, [
        showSearchHistory,
        searchQuery,
        loadingSearchHistory,
        hasMoreSearchHistory,
        searchHistory.length,
        searchHistoryPage,
        loadSearchHistory,
    ]);

    const handleSearchHistoryScroll = (event) => {
        const element = event.currentTarget;

        const nearBottom =
            element.scrollTop +
            element.clientHeight >=
            element.scrollHeight - 24;

        if (
            nearBottom &&
            hasMoreSearchHistory &&
            !loadingSearchHistory
        ) {
            void loadSearchHistory({
                page: searchHistoryPage + 1,
                reset: false,
            });
        }
    };

    // =====================================================
    // CLEAR SEARCH HISTORY
    // =====================================================

    const handleClearSearchHistory = async () => {
        const token =
            localStorage.getItem("token");

        if (!token) {
            return;
        }

        try {
            await clearSearchHistory();

            if (
                localStorage.getItem("token") !== token
            ) {
                return;
            }

            invalidateSearchHistoryCache();

            searchHistoryRequestIdRef.current += 1;

            loadingSearchHistoryRef.current = false;

            setLoadingSearchHistory(false);

            setSearchHistory([]);

            setSearchHistoryPage(0);

            setHasMoreSearchHistory(false);
        } catch (error) {
            console.error(
                "CLEAR SEARCH HISTORY ERROR:",
                error
            );
        }
    };

    // =====================================================
    // DELETE ONE SEARCH HISTORY
    // =====================================================

    const handleDeleteSearchHistory = async (item) => {
        const token = localStorage.getItem("token");

        if (!token || !item) {
            return;
        }

        // Xóa mục này cùng tất cả bản trùng đã gộp.
        const ids = item.duplicateIds?.length
            ? item.duplicateIds
            : [item.historyId];

        try {
            const results = await Promise.allSettled(
                ids.map((id) => deleteSearchHistory(id))
            );

            const allFailed = results.every(
                (result) => result.status === "rejected"
            );

            if (allFailed) {
                console.error(
                    "DELETE SEARCH HISTORY ERROR:",
                    results
                );
                return;
            }

            if (localStorage.getItem("token") !== token) {
                return;
            }

            invalidateSearchHistoryCache();

            searchHistoryRequestIdRef.current += 1;
            loadingSearchHistoryRef.current = false;
            setLoadingSearchHistory(false);

            const removed = new Set(ids.map(String));

            setSearchHistory((previous) =>
                previous.filter(
                    (entry) =>
                        !removed.has(String(entry.historyId))
                )
            );

            await loadSearchHistory({
                page: 0,
                reset: true,
            });
        } catch (error) {
            console.error(
                "DELETE SEARCH HISTORY ERROR:",
                error
            );
        }
    };

    // =====================================================
    // SELECT SEARCH HISTORY (chỉ điền lại bộ lọc, không tìm)
    // =====================================================

    const handleSelectSearchHistory = (item) => {
        const keyword = String(item.keyword || "");

        // Không gọi lại API gợi ý cho từ khóa vừa chọn.
        selectedSuggestionRef.current = keyword.trim();
        selectedCategoryRef.current = item.adminCategoryId
            ? String(item.adminCategoryId)
            : "";

        setSearchQuery(keyword);

        // Chỉ ghi đè khu vực khi mục lịch sử có lưu tỉnh.
        if (item.provinceCode) {
            setSelectedProvince(String(item.provinceCode));
            setSelectedWard(
                item.communeCode ? String(item.communeCode) : ""
            );
        }

        setSearchSuggestions([]);
        setLoadingSuggestions(false);
        setSuggestionsError(false);
        setActiveSuggestionIndex(-1);
        setShowSearchHistory(false);

        // Không navigate: chỉ tìm khi bấm nút Tìm kiếm.
    };

    // =====================================================
    // FAVORITE ANIMATION
    // =====================================================

    useEffect(() => {
        const handleFavoriteUpdated = (event) => {
            if (favoritePulseTimerRef.current) {
                clearTimeout(
                    favoritePulseTimerRef.current
                );
            }

            setFavoritePulse("");

            const isAdding =
                event?.detail?.isFavorite === true;

            requestAnimationFrame(() => {
                setFavoritePulse(
                    isAdding ? "add" : "remove"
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

            if (favoritePulseTimerRef.current) {
                clearTimeout(
                    favoritePulseTimerRef.current
                );
            }
        };
    }, []);

    // =====================================================
    // CUSTOMER PROFILE SYNC
    // =====================================================

    const refreshCustomerProfile = useCallback(async () => {
        const token = localStorage.getItem("token");

        if (!token) return;

        try {
            const data = await getProfile(token);

            const fullName = data?.fullName || "Người dùng";
            const avatarUrl = data?.avatarUrl || "";

            setUserName(fullName);
            setUserAvatar(avatarUrl);

            localStorage.setItem("fullName", fullName);
            localStorage.setItem("userName", fullName);

            if (avatarUrl) {
                localStorage.setItem("userAvatar", avatarUrl);
            } else {
                localStorage.removeItem("userAvatar");
            }
        } catch (error) {
            console.error("LOAD CUSTOMER PROFILE ERROR:", error);
        }
    }, []);

    useEffect(() => {
        const handleProfileUpdated = () => {
            void refreshCustomerProfile();
        };

        const handleStorageChange = () => {
            setUserName(
                localStorage.getItem("fullName") ||
                localStorage.getItem("userName") ||
                "Người dùng"
            );

            setUserAvatar(
                localStorage.getItem("userAvatar") || ""
            );

            setUserRole(
                localStorage.getItem("roleDisplay") ||
                localStorage.getItem("userRoleDisplay") ||
                "Thành viên"
            );
        };

        // Tải hồ sơ thật khi Topbar được khởi tạo
        void refreshCustomerProfile();

        // Đồng bộ khi UserProfile cập nhật
        window.addEventListener(
            "ocean-profile-updated",
            handleProfileUpdated
        );

        // Đồng bộ khi localStorage thay đổi ở tab khác
        window.addEventListener(
            "storage",
            handleStorageChange
        );

        return () => {
            window.removeEventListener(
                "ocean-profile-updated",
                handleProfileUpdated
            );

            window.removeEventListener(
                "storage",
                handleStorageChange
            );
        };
    }, [refreshCustomerProfile]);

    // =====================================================
    // LOAD PROVINCES
    // =====================================================

    useEffect(() => {
        const loadProvinces = async () => {
            try {
                const data = await getAllProvinces();

                setProvinces(
                    Array.isArray(data) ? data : []
                );
            } catch (error) {
                console.error(
                    "LOAD PROVINCES ERROR:",
                    error
                );
            }
        };

        void loadProvinces();
    }, []);

    // =====================================================
    // FILTER LOCATION
    // =====================================================

    const filteredProvinces = useMemo(() => {
        const keyword = searchProvinceKeyword.toLowerCase();

        return provinces.filter((province) =>
            String(province?.name || "")
                .toLowerCase()
                .includes(keyword)
        );
    }, [provinces, searchProvinceKeyword]);

    const availableWards = useMemo(() => {
        const keyword = searchWardKeyword.toLowerCase();

        return communes.filter((commune) =>
            String(commune?.name || "")
                .toLowerCase()
                .includes(keyword)
        );
    }, [communes, searchWardKeyword]);

    const handleSelectProvince = (provinceCode) => {
        // Đổi tỉnh thì bỏ phường/xã đã chọn trước đó.
        setSelectedProvince(String(provinceCode || ""));
        setSelectedWard("");

        setSearchProvinceKeyword("");
        setSearchWardKeyword("");

        setCommunesError("");
        setActiveDropdown("");
    };


    // =====================================================
    // TẢI PHƯỜNG/XÃ THEO TỈNH ĐANG CHỌN
    // Hỗ trợ chọn trực tiếp và khôi phục từ URL
    // =====================================================

    useEffect(() => {
        let active = true;

        setCommunes([]);
        setCommunesError("");

        if (!selectedProvince) {
            setLoadingCommunes(false);

            return () => {
                active = false;
            };
        }

        const loadCommunes = async () => {
            setLoadingCommunes(true);

            try {
                const data = await getCommunesByProvince(
                    selectedProvince
                );

                if (!active) return;

                setCommunes(
                    Array.isArray(data) ? data : []
                );

            } catch (error) {
                if (!active) return;

                console.error(
                    "LOAD COMMUNES ERROR:",
                    error
                );

                setCommunes([]);

                setCommunesError(
                    "Không thể tải danh sách phường/xã. Vui lòng thử lại."
                );

            } finally {
                if (active) {
                    setLoadingCommunes(false);
                }
            }
        };

        void loadCommunes();

        return () => {
            active = false;
        };

    }, [selectedProvince]);


    const handleSelectWard = (communeCode) => {
        setSelectedWard(communeCode);
        setActiveDropdown("");
    };

    const handleClearLocation = () => {
        setSelectedProvince("");
        setSelectedWard("");

        setSearchProvinceKeyword("");
        setSearchWardKeyword("");

        setActiveDropdown("");
        setCommunes([]);
    };

    const selectedProvinceLabel = useMemo(() => {
        if (!selectedProvince) {
            return "Chọn Tỉnh / Thành phố";
        }

        return (
            provinces.find(
                (item) =>
                    String(item.code) ===
                    String(selectedProvince)
            )?.name ||
            "Chọn Tỉnh / Thành phố"
        );
    }, [selectedProvince, provinces]);

    const locationDisplayLabel = useMemo(() => {
        if (!selectedProvince) return "Toàn quốc";

        const province = provinces.find(
            (item) =>
                String(item.code) ===
                String(selectedProvince)
        );

        const commune = communes.find(
            (item) =>
                String(item.code) ===
                String(selectedWard)
        );

        if (!commune) {
            return province?.name || "Toàn quốc";
        }

        return `${commune.name}, ${province?.name || ""}`;
    }, [
        selectedProvince,
        selectedWard,
        provinces,
        communes,
    ]);

    // =====================================================
    // EXECUTE SEARCH
    // =====================================================

    const executeSearch = (keywordOverride = null) => {
        // Không gửi tìm kiếm khi dữ liệu khu vực
        // đang tải hoặc gặp lỗi.
        if (loadingCommunes || communesError) {
            return;
        }

        const params = new URLSearchParams();

        const keyword =
            typeof keywordOverride === "string"
                ? keywordOverride.trim()
                : searchQuery.trim();

        // 1. Từ khóa (không bắt buộc)
        if (keyword) {
            params.set("q", keyword);
        }

        // 2. Danh mục lấy từ lịch sử (không bắt buộc)
        if (selectedCategoryRef.current) {
            params.set("cat", selectedCategoryRef.current);
        }

        // 3. Tỉnh/thành (không bắt buộc, chỉ gửi khi có chọn)
        if (selectedProvince) {
            params.set("province", selectedProvince);
        }

        // 4. Phường/xã (chỉ gửi khi đã có tỉnh)
        if (selectedProvince && selectedWard) {
            params.set("ward", selectedWard);
        }

        setShowSearchHistory(false);
        setActiveSuggestionIndex(-1);
        setIsOpenLocationPopup(false);
        setIsMobileFilterOpen(false);
        setActiveDropdown("");

        navigate(
            `/user/search-result?${params.toString()}`,
            {
                state: {
                    searchRequestId: crypto.randomUUID(),
                },
            }
        );
    };


    const handleSelectSuggestion = (suggestion) => {
        const keyword = String(suggestion || "").trim();

        if (!keyword) return;

        // Đánh dấu từ khóa được chọn từ danh sách gợi ý.
        selectedSuggestionRef.current = keyword;

        // Chỉ cập nhật nội dung ô tìm kiếm.
        setSearchQuery(keyword);

        // Đóng danh sách gợi ý.
        setShowSearchHistory(false);
        setActiveSuggestionIndex(-1);

        // Reset trạng thái gợi ý.
        setSearchSuggestions([]);
        setLoadingSuggestions(false);
        setSuggestionsError(false);
    };

    const handleSearch = (event) => {
        if (event.key === "Escape") {
            setShowSearchHistory(false);
            setActiveSuggestionIndex(-1);
            return;
        }

        if (event.key === "Enter") {
            event.preventDefault();
            event.stopPropagation();

            const selected =
                showSearchHistory && activeSuggestionIndex >= 0
                    ? searchSuggestions[activeSuggestionIndex]
                    : null;

            if (selected) {
                handleSelectSuggestion(selected);
            }

            // Không tự động tìm kiếm khi nhấn Enter.
            return;
        }

        if (
            event.key === "ArrowDown" &&
            searchQuery.trim().length >= 2 &&
            searchSuggestions.length
        ) {
            event.preventDefault();
            setShowSearchHistory(true);

            setActiveSuggestionIndex((index) =>
                Math.min(
                    index + 1,
                    searchSuggestions.length - 1
                )
            );

            return;
        }

        if (
            event.key === "ArrowUp" &&
            searchQuery.trim().length >= 2 &&
            searchSuggestions.length
        ) {
            event.preventDefault();

            setActiveSuggestionIndex((index) =>
                Math.max(index - 1, -1)
            );
        }
    };


    // =====================================================
    // CUSTOMER NOTIFICATION - ACTIONS
    // =====================================================

    const handleCustomerNotificationClick = (notification) => {
        if (!notification) return;

        const type = String(notification.type || "")
            .trim()
            .toUpperCase();

        const category = String(notification.category || "")
            .trim()
            .toUpperCase();

        const referenceType = String(notification.referenceType || "")
            .trim()
            .toUpperCase();

        // Thanh toán / hoàn tiền được ưu tiên xử lý trước Booking.
        // referenceType của thông báo thanh toán cũng là BOOKING.
        const isPaymentRefund =
            category === "PAYMENT_REFUND" ||
            type.startsWith("PAYMENT_") ||
            type.startsWith("REFUND_");

        const rawMetadata = notification.metadata ?? notification.data ?? {};
        let metadata = {};

        if (rawMetadata && typeof rawMetadata === "object" && !Array.isArray(rawMetadata)) {
            metadata = rawMetadata;
        } else if (typeof rawMetadata === "string") {
            try {
                const parsed = JSON.parse(rawMetadata);
                if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
                    metadata = parsed;
                }
            } catch {
                metadata = {};
            }
        }

        const rawBookingId =
            notification.bookingId ??
            (referenceType === "BOOKING" ? notification.referenceId : null) ??
            metadata.bookingId;

        const bookingId = Number(rawBookingId);
        const validBookingId =
            rawBookingId != null &&
            String(rawBookingId).trim() !== "" &&
            Number.isSafeInteger(bookingId) &&
            bookingId > 0;

        if (isPaymentRefund && !validBookingId) {
            console.error("PAYMENT NOTIFICATION MISSING BOOKING ID:", notification);
            return;
        }

        const unreadIds = Array.isArray(notification.groupUnreadNotificationIds)
            ? notification.groupUnreadNotificationIds
            : notification.isRead === false && notification.notificationId != null
                ? [notification.notificationId]
                : [];

        // Đóng và điều hướng ngay; không chờ request đánh dấu đã đọc.
        setIsOpenNotification(false);

        if (isPaymentRefund) {
            navigate(`/user/booking-detail/${bookingId}`, {
                state: {
                    focusSection: "PAYMENT",
                    highlightPayment: true,
                    focusNotificationId: notification.notificationId ?? null,
                    notificationType: type,
                    fromNotification: true,
                },
            });

            // Sidebar đã đánh dấu riêng thông báo vừa được chọn.
            return;
        }

        // Booking và các loại thông báo khác giữ cơ chế đánh dấu đã đọc cũ.
        if (unreadIds.length > 0) {
            void Promise.allSettled(
                [...new Set(unreadIds)].map((id) => markNotificationAsRead(id))
            ).then((results) => {
                const failures = results.filter((result) => result.status === "rejected");
                if (failures.length > 0) {
                    console.error("MARK GROUP NOTIFICATIONS READ ERROR:", failures);
                }
            });
        }

        // Ưu tiên mở phản hồi đánh giá trước điều hướng đơn thông thường.
        if (type === "REVIEW_REPLIED" && validBookingId) {
            navigate(`/user/booking-detail/${bookingId}`, {
                state: {
                    focusSection: "REVIEW",
                    focusNotificationId:
                        notification.notificationId ?? null,
                    fromNotification: true,
                    notificationType: type,
                },
            });

            return;
        }

        // Điều hướng đến chi tiết đơn dịch vụ.
        if (referenceType === "BOOKING" && validBookingId) {
            const focusSection = String(
                notification.focusSection || ""
            ).toUpperCase();

            navigate(`/user/booking-detail/${bookingId}`, {
                state: [
                    "ARRIVAL_CONFIRMATION",
                    "COMPLETION_CONFIRMATION",
                ].includes(focusSection)
                    ? {
                        focusSection,
                        fromNotification: true,
                        notificationType: type,
                    }
                    : undefined,
            });

            return;
        }
    };


    // =====================================================
    // CUSTOMER NOTIFICATION - MARK ALL AS READ
    // =====================================================

    const handleMarkAllNotificationsRead = async () => {
        try {
            await markAllNotificationsAsRead();
        } catch (error) {
            console.error(
                "MARK ALL CUSTOMER NOTIFICATIONS READ ERROR:",
                error
            );
        }
    };

    // =====================================================
    // CUSTOMER NOTIFICATION - OPEN / CLOSE
    // =====================================================

    const handleNotificationToggle = () => {
        const nextOpen = !isOpenNotification;

        setIsOpenNotification(nextOpen);

        if (nextOpen) {
            refreshNotifications().catch((error) => {
                console.error(
                    "REFRESH CUSTOMER NOTIFICATIONS ERROR:",
                    error
                );
            });
        }
    };


    // =====================================================
    // CLICK OUTSIDE
    // =====================================================

    useEffect(() => {
        const handleClickOutside = (event) => {
            const target = event.target;

            if (
                notificationRef.current &&
                bellButtonRef.current &&
                !notificationRef.current.contains(target) &&
                !bellButtonRef.current.contains(target)
            ) {
                setIsOpenNotification(false);
            }

            if (
                locationPopupRef.current &&
                locationBtnRef.current &&
                !locationPopupRef.current.contains(target) &&
                !locationBtnRef.current.contains(target)
            ) {
                setIsOpenLocationPopup(false);
                setActiveDropdown("");
            }

            if (
                mobileFilterRef.current &&
                mobileFilterBtnRef.current &&
                !mobileFilterRef.current.contains(target) &&
                !mobileFilterBtnRef.current.contains(target)
            ) {
                setIsMobileFilterOpen(false);
            }

            if (
                searchHistoryRef.current &&
                searchInputRef.current &&
                !searchHistoryRef.current.contains(target) &&
                !searchInputRef.current.contains(target)
            ) {
                setShowSearchHistory(false);
            }
        };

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
    }, []);

    // =====================================================
    // LOGOUT
    // =====================================================

    const handleLogout = () => {

        logout();
        navigate("/login");
    };

    // =====================================================
    // NAVIGATION STYLES
    // =====================================================

    const navClass = ({ isActive }) => `
        flex items-center gap-2
        px-3.5 py-1.5 rounded-xl
        font-semibold text-sm
        transition-all duration-300
        ${isActive
            ? "bg-white/15 text-beige shadow-md scale-105"
            : "text-white hover:bg-white/10 hover:text-beige"
        }
    `;

    const mobileNavClass = ({ isActive }) => `
        flex flex-col items-center justify-center
        p-2.5 rounded-xl
        transition-all duration-300
        ${isActive
            ? "bg-white/15 text-beige"
            : "text-white/80 hover:bg-white/10 hover:text-white"
        }
    `;

    // =====================================================
    // REUSABLE LOCATION SELECTOR
    // =====================================================

    const renderLocationFields = (mobile = false) => (
        <div className="flex flex-col gap-2">
            <div className="relative">
                <p className="mb-1 text-[10px] font-bold text-teal">
                    Tỉnh / Thành phố
                </p>

                <button
                    type="button"
                    onClick={() =>
                        setActiveDropdown(
                            activeDropdown === "province"
                                ? ""
                                : "province"
                        )
                    }
                    className="flex w-full items-center justify-between rounded-lg border border-teal/20 bg-white px-3 py-2 text-left text-[11px] font-semibold text-navy"
                >
                    <span className="truncate">
                        {selectedProvinceLabel}
                    </span>

                    <ChevronDown size={12} />
                </button>

                {activeDropdown === "province" && (
                    <div className="absolute left-0 top-full z-50 mt-1 w-full rounded-lg border border-teal/20 bg-white p-2 shadow-xl">
                        <input
                            type="text"
                            autoFocus
                            placeholder="Tìm tỉnh / thành phố..."
                            value={searchProvinceKeyword}
                            onChange={(event) =>
                                setSearchProvinceKeyword(
                                    event.target.value
                                )
                            }
                            className="mb-1 w-full rounded-lg border border-teal/10 bg-teal/5 px-2 py-1.5 text-[11px] text-navy outline-none"
                        />

                        <div className="max-h-36 overflow-y-auto">
                            <button
                                type="button"
                                onClick={() =>
                                    handleSelectProvince("")
                                }
                                className="block w-full rounded px-2 py-2 text-left text-[11px] text-navy hover:bg-teal/5"
                            >
                                -- Toàn quốc --
                            </button>

                            {filteredProvinces.map(
                                (province) => (
                                    <button
                                        type="button"
                                        key={province.code}
                                        onClick={() =>
                                            handleSelectProvince(
                                                province.code
                                            )
                                        }
                                        className="block w-full rounded px-2 py-2 text-left text-[11px] text-navy hover:bg-teal/5"
                                    >
                                        {province.name}
                                    </button>
                                )
                            )}

                            {filteredProvinces.length === 0 && (
                                <p className="p-2 text-center text-[11px] text-teal/60">
                                    Không tìm thấy tỉnh
                                </p>
                            )}
                        </div>
                    </div>
                )}
            </div>

            <div className="relative">
                <p className="mb-1 text-[10px] font-bold text-teal">
                    Xã / Phường
                </p>

                <button
                    type="button"
                    disabled={!selectedProvince || loadingCommunes}
                    onClick={() =>
                        setActiveDropdown(
                            activeDropdown === "ward"
                                ? ""
                                : "ward"
                        )
                    }
                    className="flex w-full items-center justify-between rounded-lg border border-teal/20 bg-white px-3 py-2 text-left text-[11px] font-semibold text-navy disabled:cursor-not-allowed disabled:opacity-40"
                >

                    <span className="truncate">
                        {loadingCommunes
                            ? "Đang tải phường/xã..."
                            : selectedWard
                                ? (
                                    communes.find(
                                        (item) =>
                                            String(item.code) ===
                                            String(selectedWard)
                                    )?.name || selectedWard
                                )
                                : selectedProvince
                                    ? "Tất cả phường/xã"
                                    : "Chọn tỉnh trước"}
                    </span>

                    <ChevronDown size={12} />
                </button>

                {communesError && (
                    <p className="mt-1 text-[10px] text-red-500">
                        {communesError}
                    </p>
                )}

                {selectedProvince &&
                    activeDropdown === "ward" && (
                        <div className="absolute left-0 top-full z-50 mt-1 w-full rounded-lg border border-teal/20 bg-white p-2 shadow-xl">
                            <input
                                type="text"
                                autoFocus
                                placeholder="Tìm xã / phường..."
                                value={searchWardKeyword}
                                onChange={(event) =>
                                    setSearchWardKeyword(
                                        event.target.value
                                    )
                                }
                                className="mb-1 w-full rounded-lg border border-teal/10 bg-teal/5 px-2 py-1.5 text-[11px] text-navy outline-none"
                            />

                            <div className="max-h-36 overflow-y-auto">
                                <button
                                    type="button"
                                    onClick={() =>
                                        handleSelectWard("")
                                    }
                                    className="block w-full rounded px-2 py-2 text-left text-[11px] text-navy hover:bg-teal/5"
                                >
                                    -- Tất cả --
                                </button>

                                {availableWards.map(
                                    (commune) => (
                                        <button
                                            type="button"
                                            key={commune.code}
                                            onClick={() =>
                                                handleSelectWard(
                                                    commune.code
                                                )
                                            }
                                            className="block w-full rounded px-2 py-2 text-left text-[11px] text-navy hover:bg-teal/5"
                                        >
                                            {commune.name}
                                        </button>
                                    )
                                )}

                                {availableWards.length === 0 && (
                                    <p className="p-2 text-center text-[11px] text-teal/60">
                                        Không tìm thấy khu vực
                                    </p>
                                )}
                            </div>
                        </div>
                    )}
            </div>

            <div className="flex gap-2 pt-1">
                <button
                    type="button"
                    onClick={handleClearLocation}
                    className="flex-1 rounded-lg border border-teal/20 bg-teal/5 py-2 text-[11px] font-semibold text-teal"
                >
                    Xóa lọc
                </button>


                <button
                    type="button"
                    disabled={
                        loadingCommunes ||
                        Boolean(communesError)
                    }
                    onClick={() => {
                        setActiveDropdown("");
                        setIsOpenLocationPopup(false);
                        setIsMobileFilterOpen(false);
                    }}
                    className="
                        flex-1 rounded-lg bg-teal
                        py-2 text-[11px] font-bold text-white
                        transition-colors hover:bg-teal/90
                        disabled:cursor-not-allowed
                        disabled:opacity-50
                    "
                >
                    {mobile ? "Áp dụng" : "Xác nhận"}
                </button>

            </div>
        </div>
    );

    // =====================================================
    // RENDER
    // =====================================================

    return (
        <header className="sticky top-0 z-[2000] w-full shrink-0 select-none border-b border-sky/20 shadow-lg">
            {/* =================================================
                MAIN TOPBAR
            ================================================= */}

            <div className="relative z-30 w-full bg-navy">
                <div className="mx-auto flex max-w-8xl items-center justify-between px-4 py-2.5 sm:px-6 xl:px-20">
                    {/* LOGO */}
                    <NavLink
                        to="/"
                        className="flex shrink-0 items-center gap-2 text-2xl font-black italic tracking-tight text-sky"
                    >
                        <img
                            src={Logo}
                            alt="Ocean"
                            className="h-11 w-11 object-contain"
                        />

                        <span className="hidden sm:inline">
                            Ocean
                        </span>
                    </NavLink>

                    {/* DESKTOP NAV */}
                    <nav className="hidden items-center gap-1.5 md:flex">
                        <NavLink
                            to="/user/booking-map"
                            end
                            className={navClass}
                        >
                            <House size={16} />
                            Trang chủ
                        </NavLink>

                        <NavLink
                            to="/user"
                            end
                            className={navClass}
                        >
                            <MapIcon size={16} />
                            Dịch vụ
                        </NavLink>

                        <NavLink
                            to="/user/booking-history"
                            className={navClass}
                        >
                            <CalendarDays size={16} />
                            Lịch sử đặt
                        </NavLink>
                    </nav>

                    {/* MOBILE NAV */}
                    <nav className="flex items-center gap-0.5 md:hidden">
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
                            <MapIcon size={18} />
                        </NavLink>

                        <NavLink
                            to="/user/booking-history"
                            className={mobileNavClass}
                            title="Lịch sử đặt"
                        >
                            <CalendarDays size={18} />
                        </NavLink>
                    </nav>

                    {/* RIGHT ACTIONS */}
                    <div className="flex shrink-0 items-center gap-1 sm:gap-2">
                        {/* FAVORITES */}
                        <div className="relative">
                            <button
                                type="button"
                                onClick={() =>
                                    navigate("/user/favorites")
                                }
                                className={`
                                    relative group rounded-xl
                                    p-2 transition-all duration-300
                                    sm:p-2.5
                                    ${favoritePulse === "add"
                                        ? "scale-110 bg-white/10"
                                        : favoritePulse === "remove"
                                            ? "scale-95"
                                            : ""
                                    }
                                    ${location.pathname ===
                                        "/user/favorites"
                                        ? "bg-white/10"
                                        : "hover:bg-white/10"
                                    }
                                `}
                                title="Danh mục yêu thích"
                            >
                                {favoritePulse === "add" && (
                                    <span className="pointer-events-none absolute inset-1 animate-ping rounded-full bg-red-400/25" />
                                )}

                                <Heart
                                    size={18}
                                    className={`
                                        relative z-10 transition-all
                                        ${favoritePulse === "add"
                                            ? "scale-125 -rotate-6 fill-red-400 text-red-400"
                                            : favoritePulse === "remove"
                                                ? "scale-90"
                                                : location.pathname ===
                                                    "/user/favorites"
                                                    ? "fill-red-400 text-red-400"
                                                    : "text-white group-hover:fill-red-400 group-hover:text-red-400"
                                        }
                                    `}
                                />
                            </button>
                        </div>

                        {/* CHAT */}
                        <div className="relative">
                            <button
                                type="button"
                                onClick={() => {
                                    navigate("/user/chat");
                                }}
                                className={`
                                    group relative rounded-xl
                                    p-2 transition-all sm:p-2.5
                                    ${isChatPage
                                        ? "bg-white/15"
                                        : "hover:bg-white/10"
                                    }
                                `}
                                title="Tin nhắn trò chuyện"
                            >
                                <MessageCircleMore
                                    size={20}
                                    className={
                                        isChatPage
                                            ? "fill-sky/15 text-sky"
                                            : "text-white group-hover:text-sky"
                                    }
                                />

                                {unreadChatCount > 0 && (
                                    <span className="absolute -right-1 -top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full border border-navy bg-red-500 px-1 text-[10px] font-bold text-white shadow-sm">
                                        {unreadChatCount > 99
                                            ? "99+"
                                            : unreadChatCount}
                                    </span>
                                )}
                            </button>
                        </div>

                        {/* =====================================
                            CUSTOMER NOTIFICATION
                        ===================================== */}

                        <div className="relative">
                            <button
                                type="button"
                                ref={bellButtonRef}
                                onClick={handleNotificationToggle}
                                className={`
                                    group relative rounded-xl
                                    p-2 transition-all sm:p-2.5
                                    ${isOpenNotification
                                        ? "bg-white/15"
                                        : "hover:bg-white/10"
                                    }
                                `}
                                title="Thông báo"
                                aria-label={
                                    hasUnread
                                        ? `Thông báo, ${unreadCount} chưa đọc`
                                        : "Thông báo"
                                }
                                aria-expanded={
                                    isOpenNotification
                                }
                            >
                                <Bell
                                    size={18}
                                    className={`
                                        transition-colors
                                        ${isOpenNotification
                                            ? "fill-amber-400 text-amber-400"
                                            : "text-white group-hover:text-sky"
                                        }
                                    `}
                                />

                                {hasUnread && (
                                    <span className="absolute -right-1 -top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full border border-navy bg-red-500 px-1 text-[9px] font-bold text-white shadow-sm">
                                        {unreadCount > 99
                                            ? "99+"
                                            : unreadCount}
                                    </span>
                                )}
                            </button>

                            <NotificationSidebar
                                sidebarRef={notificationRef}
                                isOpen={isOpenNotification}
                                onClose={() => setIsOpenNotification(false)}
                                notifications={notifications}
                                unreadCount={unreadCount}
                                loading={notificationLoading}
                                loadingMore={notificationLoadingMore}
                                updating={notificationUpdating}
                                hasMore={notificationHasMore}
                                connected={notificationConnected}
                                error={notificationError}
                                onMarkAllRead={handleMarkAllNotificationsRead}
                                onNotificationClick={handleCustomerNotificationClick}
                                onLoadMore={loadMoreNotifications}
                                onRefresh={refreshNotifications}
                            />
                        </div>

                        {/* DIVIDER */}
                        <div className="mx-0.5 hidden h-5 w-[1px] bg-sky/20 sm:block" />

                        {/* PROFILE */}
                        <button
                            type="button"
                            onClick={() =>
                                navigate("/user/profile")
                            }
                            className="group flex items-center gap-2 rounded-xl py-1 pl-1 pr-2 transition-colors hover:bg-white/10 sm:pr-3"
                        >
                            <div className="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-full border-2 border-white bg-[#E5EFF3] transition-colors group-hover:border-[#CBD9E6]">
                                {userAvatar ? (
                                    <img
                                        src={resolveApiUrl(userAvatar)}
                                        alt="Ảnh đại diện"
                                        referrerPolicy="no-referrer"
                                        className="h-full w-full object-cover"
                                    />
                                ) : (
                                    <UserRound
                                        size={23}
                                        strokeWidth={1.8}
                                        color="#587C8D"
                                    />
                                )}
                            </div>

                            <div className="hidden flex-col text-left sm:flex">
                                <span className="line-clamp-1 text-sm font-bold text-white group-hover:text-beige">
                                    {userName}
                                </span>

                                <span className="text-[10px] text-sky/60">
                                    {userRole}
                                </span>
                            </div>
                        </button>

                        {/* LOGOUT */}
                        <button
                            type="button"
                            onClick={handleLogout}
                            className="rounded-xl p-2 text-white transition-all hover:scale-105 hover:bg-white/10 sm:p-2.5"
                            title="Đăng xuất"
                        >
                            <LogOut size={16} />
                        </button>
                    </div>
                </div>
            </div>

            {/* =================================================
                SEARCH + LOCATION
            ================================================= */}


            {!hideSearchBar && (
                <SearchPlacement inBanner={isServiceHome}>
                    <div
                        className={
                            isServiceHome
                                ? "relative z-40 w-full bg-transparent py-0"
                                : "relative z-10 w-full border-t border-[#DDE5EC] bg-white py-2"
                        }
                    >
                        <div className="mx-auto max-w-8xl px-4 sm:px-6 xl:px-20">
                            {/* DESKTOP */}

                            <div
                                className={`
                                mx-auto hidden max-w-[1000px]
                                items-center gap-2
                                border p-1.5 md:flex
                                transition-shadow duration-200

                                rounded-full border-[#DDE5EC] bg-white shadow-[0_8px_30px_rgba(47,65,109,0.15)]
                            `}
                            >

                                {/* SEARCH INPUT */}
                                <div className="relative min-w-0 flex-[2.5]">
                                    <input
                                        ref={searchInputRef}
                                        type="text"
                                        placeholder="Tìm dịch vụ bạn cần..."
                                        value={searchQuery}
                                        onChange={(event) => {
                                            // Người dùng nhập từ khóa mới.
                                            selectedSuggestionRef.current = null;
                                            selectedCategoryRef.current = "";

                                            setSearchQuery(event.target.value);
                                            setActiveSuggestionIndex(-1);
                                            setShowSearchHistory(true);
                                        }}
                                        onFocus={() => {
                                            setShowSearchHistory(true);
                                            if (!searchQuery.trim()) {
                                                setSearchHistoryPage(0);
                                                setHasMoreSearchHistory(true);
                                                void loadSearchHistory({
                                                    page: 0,
                                                    reset: true,
                                                });
                                            }
                                        }}
                                        onKeyDown={handleSearch}
                                        className={`
                                        w-full bg-transparent py-2.5
                                        pl-4 pr-8 text-[13px]
                                        outline-none

                                        text-[#2F416D] placeholder:text-[#94A3B8]
                                    `}
                                    />

                                    {searchQuery && (
                                        <button
                                            type="button"
                                            onClick={() => {
                                                selectedSuggestionRef.current = null;
                                                selectedCategoryRef.current = "";
                                                setSearchQuery("");
                                            }}
                                            className="absolute right-3 top-1/2 -translate-y-1/2 text-[#94A3B8] hover:text-[#2F416D]"
                                        >
                                            <X size={14} />
                                        </button>
                                    )}

                                    {/* SEARCH HISTORY */}
                                    {showSearchHistory && (
                                        <div
                                            ref={searchHistoryRef}
                                            className="absolute left-0 right-0 top-full z-50 mt-3 overflow-hidden rounded-xl border border-sky/20 bg-white shadow-2xl"
                                        >
                                            {searchQuery.trim().length > 0 ? (
                                                <>
                                                    <div className="border-b border-sky/10 px-4 py-3 text-xs font-bold text-navy">
                                                        Gợi ý tìm kiếm
                                                    </div>
                                                    {searchQuery.trim().length < 2 ? (
                                                        <div className="px-4 py-4 text-xs text-gray-400">
                                                            Nhập ít nhất 2 ký tự để xem gợi ý.
                                                        </div>
                                                    ) : loadingSuggestions ? (
                                                        <div className="px-4 py-4 text-xs text-gray-400">
                                                            Đang tìm gợi ý...
                                                        </div>
                                                    ) : suggestionsError ? (
                                                        <div className="px-4 py-4 text-xs text-gray-400">
                                                            Không tải được gợi ý. Bạn vẫn có thể nhấn Tìm kiếm.
                                                        </div>
                                                    ) : searchSuggestions.length === 0 ? (
                                                        <div className="px-4 py-4 text-xs text-gray-400">
                                                            Không tìm thấy gợi ý phù hợp.
                                                        </div>
                                                    ) : (
                                                        <div className="max-h-72 overflow-y-auto py-1">
                                                            {searchSuggestions.map((suggestion, index) => (
                                                                <button
                                                                    key={`${suggestion}-${index}`}
                                                                    type="button"
                                                                    onMouseDown={(event) => {
                                                                        event.preventDefault();
                                                                        event.stopPropagation();
                                                                    }}

                                                                    onMouseEnter={() => {
                                                                        setActiveSuggestionIndex(index);
                                                                    }}

                                                                    onClick={(event) => {
                                                                        event.preventDefault();
                                                                        event.stopPropagation();

                                                                        handleSelectSuggestion(suggestion);
                                                                    }}
                                                                    className={`flex w-full items-center gap-3 px-4 py-2.5 text-left text-xs font-semibold text-navy transition-colors ${activeSuggestionIndex === index ? "bg-teal/10" : "hover:bg-teal/5"}`}
                                                                >
                                                                    <Search size={14} className="shrink-0 text-teal" />
                                                                    <span className="min-w-0 truncate">{suggestion}</span>
                                                                </button>
                                                            ))}
                                                        </div>
                                                    )}
                                                </>
                                            ) : (
                                                <>
                                                    <div className="flex items-center justify-between border-b border-sky/10 px-4 py-3">
                                                        <span className="text-xs font-bold text-navy">
                                                            Lịch sử tìm kiếm
                                                        </span>

                                                        {searchHistory.length > 0 && (
                                                            <button
                                                                type="button"
                                                                onClick={
                                                                    handleClearSearchHistory
                                                                }
                                                                className="text-[11px] font-semibold text-red-500 hover:underline"
                                                            >
                                                                Xóa tất cả
                                                            </button>
                                                        )}
                                                    </div>

                                                    {loadingSearchHistory &&
                                                        searchHistory.length === 0 ? (
                                                        <div className="px-4 py-4 text-xs text-gray-400">
                                                            Đang tải lịch sử...
                                                        </div>
                                                    ) : searchHistory.length === 0 ? (
                                                        <div className="px-4 py-4 text-xs text-gray-400">
                                                            Chưa có lịch sử tìm kiếm.
                                                        </div>
                                                    ) : (
                                                        <div
                                                            ref={
                                                                searchHistoryContainerRef
                                                            }
                                                            onScroll={
                                                                handleSearchHistoryScroll
                                                            }
                                                            className="custom-scrollbar max-h-72 overflow-y-auto"
                                                        >
                                                            {searchHistory.map(
                                                                (item) => (
                                                                    <div
                                                                        key={
                                                                            item.historyId
                                                                        }
                                                                        className="flex items-center gap-2 border-b border-gray-100 px-3 py-2 last:border-0 hover:bg-gray-50"
                                                                    >
                                                                        <button
                                                                            type="button"
                                                                            onClick={() =>
                                                                                handleSelectSearchHistory(
                                                                                    item
                                                                                )
                                                                            }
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
                                                                                    {item.resultCount ??
                                                                                        0}{" "}
                                                                                    kết quả
                                                                                </p>
                                                                            </div>
                                                                        </button>

                                                                        <button
                                                                            type="button"
                                                                            onClick={(
                                                                                event
                                                                            ) => {
                                                                                event.stopPropagation();

                                                                                void handleDeleteSearchHistory(
                                                                                    item
                                                                                );
                                                                            }}
                                                                            className="rounded-full p-1 text-gray-400 hover:bg-red-50 hover:text-red-500"
                                                                            title="Xóa lịch sử"
                                                                        >
                                                                            <X
                                                                                size={13}
                                                                            />
                                                                        </button>
                                                                    </div>
                                                                )
                                                            )}

                                                            {loadingSearchHistory && (
                                                                <div className="px-4 py-3 text-center text-[11px] text-gray-400">
                                                                    Đang tải thêm...
                                                                </div>
                                                            )}

                                                            {!hasMoreSearchHistory &&
                                                                searchHistory.length >
                                                                0 && (
                                                                    <div className="px-4 py-2 text-center text-[10px] text-gray-300">
                                                                        Đã hiển thị toàn
                                                                        bộ lịch sử
                                                                    </div>
                                                                )}
                                                        </div>
                                                    )}
                                                </>
                                            )}
                                        </div>
                                    )}
                                </div>

                                <div className={`h-6 w-px bg-[#DDE5EC]`} />

                                {/* DESKTOP LOCATION */}
                                <div className="relative min-w-[130px] flex-[1.2]">
                                    <button
                                        type="button"
                                        ref={locationBtnRef}
                                        onClick={() =>
                                            setIsOpenLocationPopup(
                                                (previous) => !previous
                                            )
                                        }
                                        className={`
                                        flex w-full items-center justify-between
                                        rounded-full px-3 py-2.5
                                        text-left text-[12px] font-medium
                                        transition-colors

                                        bg-transparent text-[#2F416D] hover:bg-[#F5EFEB]/60
                                    `}
                                    >
                                        <span className="flex min-w-0 items-center gap-1.5">
                                            <MapPin
                                                size={12}
                                                className="shrink-0 text-[#587C8D]"
                                            />

                                            <span className="truncate">
                                                {locationDisplayLabel}
                                            </span>
                                        </span>

                                        <ChevronDown
                                            size={11}
                                            className={`shrink-0 text-[#587C8D]`}
                                        />
                                    </button>

                                    {isOpenLocationPopup && (
                                        <div
                                            ref={locationPopupRef}
                                            className="absolute right-0 top-full z-50 mt-2 flex w-72 flex-col gap-3 rounded-xl border border-teal/20 bg-white p-4 shadow-2xl"
                                        >
                                            <div className="flex items-center justify-between border-b border-teal/10 pb-2">
                                                <span className="text-xs font-bold text-teal">
                                                    Lọc theo vị trí
                                                </span>

                                                {(selectedProvince ||
                                                    selectedWard) && (
                                                        <button
                                                            type="button"
                                                            onClick={
                                                                handleClearLocation
                                                            }
                                                            className="text-[11px] font-semibold text-red-500"
                                                        >
                                                            Xóa lọc
                                                        </button>
                                                    )}
                                            </div>

                                            {renderLocationFields(false)}
                                        </div>
                                    )}
                                </div>

                                {/* SEARCH BUTTON */}
                                <button
                                    type="button"
                                    onClick={() => executeSearch()}
                                    disabled={loadingCommunes || Boolean(communesError)}
                                    aria-label="Tìm kiếm dịch vụ"
                                    className={`
                                    flex shrink-0 items-center
                                    justify-center gap-2
                                    rounded-full
                                    transition-colors
                                    disabled:cursor-not-allowed
                                    disabled:opacity-50

                                    h-10 w-12 bg-[#587C8D] text-white hover:bg-[#2F416D]
                                `}
                                >
                                    <Search size={17} />
                                </button>

                            </div>

                            {/* MOBILE */}
                            <div className={`
                            flex items-center gap-2 md:hidden
                            rounded-full border border-[#DDE5EC] bg-white p-1.5 shadow-lg
                        `}>
                                <div className="relative min-w-0 flex-1">
                                    <input
                                        type="text"
                                        placeholder="Tìm kiếm dịch vụ..."
                                        value={searchQuery}
                                        onChange={(event) => {
                                            selectedSuggestionRef.current = null;
                                            selectedCategoryRef.current = "";
                                            setSearchQuery(event.target.value);
                                        }}
                                        onKeyDown={handleSearch}
                                        className="w-full rounded-xl bg-transparent py-1.5 pl-3.5 pr-9 text-sm text-[#2F416D] outline-none placeholder:text-[#94A3B8]"
                                    />

                                    <button
                                        type="button"
                                        onClick={() => executeSearch()}
                                        className="absolute right-3 top-1/2 -translate-y-1/2 text-[#587C8D]"
                                        title="Tìm kiếm"
                                    >
                                        <Search size={14} />
                                    </button>
                                </div>

                                {/* MOBILE FILTER */}
                                <div className="relative shrink-0">
                                    <button
                                        type="button"
                                        ref={mobileFilterBtnRef}
                                        onClick={() =>
                                            setIsMobileFilterOpen(
                                                (previous) => !previous
                                            )
                                        }
                                        className={`
                                        flex items-center gap-1 rounded-xl
                                        border px-2.5 py-1.5
                                        text-[11px] font-bold
                                        ${isMobileFilterOpen ||
                                                selectedProvince
                                                ? "border-[#587C8D] bg-[#E8F0F5] text-[#2F416D]"
                                                : "border-[#DDE5EC] bg-white text-[#587C8D]"
                                            }
                                    `}
                                    >
                                        <SlidersHorizontal size={13} />

                                        <span className="max-w-28 truncate">
                                            {selectedProvince
                                                ? locationDisplayLabel
                                                : "Lọc"}
                                        </span>
                                    </button>

                                    {isMobileFilterOpen && (
                                        <div
                                            ref={mobileFilterRef}
                                            className="absolute right-0 top-full z-50 mt-2 flex w-64 flex-col gap-3 rounded-xl border border-teal/20 bg-white p-4 shadow-2xl"
                                        >
                                            <div className="flex items-center justify-between border-b border-teal/10 pb-2">
                                                <span className="text-xs font-bold text-teal">
                                                    Khu vực
                                                </span>

                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        setIsMobileFilterOpen(
                                                            false
                                                        )
                                                    }
                                                >
                                                    <X
                                                        size={14}
                                                        className="text-teal"
                                                    />
                                                </button>
                                            </div>

                                            {renderLocationFields(true)}
                                        </div>
                                    )}
                                </div>
                            </div>
                        </div>
                    </div>
                </SearchPlacement>
            )}


            {/* =================================================
                CHAT NOTIFICATION TOAST
            ================================================= */}

            {chatToast && createPortal(
                <aside
                    role="status"
                    className="
                        fixed right-4 top-20
                        z-[2100]
                        w-[340px]
                        max-w-[calc(100vw-2rem)]
                        rounded-xl
                        border border-slate-200
                        bg-white p-3
                        shadow-xl
                    "
                >
                    {/* Tiêu đề thông báo */}

                    <div className="
                        mb-2 flex items-center
                        justify-between
                        text-xs text-teal
                    ">
                        <span className="
                            flex items-center gap-1.5
                        ">
                            <MessageCircleMore
                                size={14}
                            />

                            Tin nhắn mới
                        </span>

                        <button
                            type="button"
                            onClick={closeChatToast}
                            aria-label="Đóng thông báo tin nhắn"
                            className="
                                rounded p-1
                                hover:bg-slate-100
                            "
                        >
                            <X size={15} />
                        </button>
                    </div>

                    {/* Nội dung tin nhắn */}

                    <button
                        type="button"
                        className="
                            flex w-full
                            items-center gap-3
                            text-left
                        "
                        onClick={() => {
                            const roomId =
                                chatToast.roomId;

                            closeChatToast();

                            navigate(
                                "/user/chat",
                                {
                                    state: {
                                        openedRoomId: roomId,
                                    },
                                }
                            );
                        }}
                    >
                        {/* Ảnh đại diện */}

                        <div className="
                            flex h-10 w-10 shrink-0
                            items-center justify-center
                            overflow-hidden
                            rounded-full
                            bg-[#CBD9E6]
                        ">
                            {chatToast.senderAvatar ? (
                                <img
                                    src={resolveApiUrl(
                                        chatToast.senderAvatar
                                    )}
                                    alt=""
                                    className="
                                        h-full w-full
                                        object-cover
                                    "
                                    onError={(event) => {
                                        event.currentTarget.style.display =
                                            "none";
                                    }}
                                />
                            ) : (
                                <UserRound
                                    size={20}
                                    className="text-teal"
                                />
                            )}
                        </div>

                        {/* Tên và nội dung */}

                        <div className="min-w-0 flex-1">
                            <p className="
                                truncate text-sm
                                font-semibold text-navy
                            ">
                                {chatToast.senderName ||
                                    "Tin nhắn mới"}
                            </p>

                            <p className="
                                line-clamp-2
                                text-xs text-slate-600
                            ">
                                {chatToast.lastMessage ||
                                    "Bạn có tin nhắn mới."}
                            </p>

                            <p className="
                                mt-1 text-xs
                                font-medium text-teal
                            ">
                                Xem tin nhắn
                            </p>
                        </div>
                    </button>
                </aside>,

                document.body
            )}

            {/* =================================================
                LOCAL SCROLLBAR STYLE
            ================================================= */}

            <style>{`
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
