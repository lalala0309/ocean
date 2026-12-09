import {
    ArrowRight,
    Briefcase,
    ChevronDown,
    ChevronLeft,
    ChevronRight,
    ChevronUp,
    Compass,
    MapPin,
    Route,
    Search,
    Star,
    User,
} from "lucide-react";
import {
    useEffect,
    useRef,
    useState,
} from "react";

import { useNavigate } from "react-router-dom";

const DEFAULT_AVATAR =
    "https://cdn-icons-png.flaticon.com/512/149/149071.png";

const DESKTOP_BREAKPOINT = 1024;
const DESKTOP_COLLAPSED_WIDTH = 58;
const DESKTOP_EXPANDED_WIDTH = 600;
const DESKTOP_MIN_WIDTH = 310;
const DESKTOP_MAP_MIN_WIDTH = 340;
const MOBILE_COLLAPSED_HEIGHT = 82;

export default function ServiceSheet({
    hasSearched,
    isSearching,
    providers = [],
    services = [],
    totalProviders = providers.length,
    totalServices = services.length,
    hasNext,
    loadingMore = {},
    pageErrors = {},
    onLoadMore,
    selectedItem,
    radiusKm,
    priceRange,
    onSelectCard,
    headerHeight = 72,
}) {
    const navigate = useNavigate();
    const panelRef = useRef(null);
    const dragRightRef = useRef(0);
    const [desktopWidth, setDesktopWidth] = useState(DESKTOP_EXPANDED_WIDTH);
    const [availableWidth, setAvailableWidth] = useState(null);
    useEffect(() => {
        const parent = panelRef.current?.parentElement;
        if (!parent) return;
        const update = () => setAvailableWidth(parent.clientWidth);
        update();
        const observer = new ResizeObserver(update);
        observer.observe(parent);
        return () => observer.disconnect();
    }, []);
    const maxDesktopWidth = Math.max(DESKTOP_MIN_WIDTH,
        (availableWidth || (typeof window === "undefined" ? 1024 : window.innerWidth)) - DESKTOP_MAP_MIN_WIDTH);
    const [isDragging, setIsDragging] = useState(false);

    const openProviderStore = (provider) => {
        const id = provider?.providerId ?? provider?.id;
        if (id == null) return;
        navigate(`/user/provider-store/${id}`);
    };

    const openServiceDetail = (service) => {
        if (service?.serviceId == null) return;
        navigate(`/user/service/${service.serviceId}`);
    };

    const [activeTab, setActiveTab] = useState(() => {
        try {
            return sessionStorage.getItem("ocean_map_results_tab") === "services"
                ? "services"
                : "providers";
        } catch {
            return "providers";
        }
    });

    const restoredTabRef = useRef(true);

    useEffect(() => {
        try {
            sessionStorage.setItem("ocean_map_results_tab", activeTab);
        } catch {
            // Không ảnh hưởng đến việc hiển thị kết quả.
        }
    }, [activeTab]);

    const [
        isOpen,
        setIsOpen,
    ] =
        useState(false);

    const [
        isDesktop,
        setIsDesktop,
    ] =
        useState(() =>
            typeof window !==
            "undefined"
                ? window.innerWidth >=
                  DESKTOP_BREAKPOINT
                : true
        );

    const [
        isServiceSectionOpen,
        setIsServiceSectionOpen,
    ] =
        useState(true);

    const autoOpenedForSearchRef =
        useRef(false);

    const hasResults =
        providers.length > 0 ||
        services.length > 0;

    const priceLabel =
        priceRange === "low"
            ? "Dưới 150k"
            : priceRange === "mid"
              ? "150k–300k"
              : priceRange === "high"
                ? "Trên 300k"
                : "Mọi giá";

    // =========================================================
    // RESPONSIVE
    // Desktop: drawer dọc bên phải.
    // Mobile/tablet: bottom drawer nhỏ để không chiếm ngang màn hình.
    // =========================================================

    useEffect(() => {
        const handleResize =
            () => {
                setIsDesktop(
                    window.innerWidth >=
                        DESKTOP_BREAKPOINT
                );
            };

        handleResize();

        window.addEventListener(
            "resize",
            handleResize
        );

        return () =>
            window.removeEventListener(
                "resize",
                handleResize
            );
    }, []);

    // =========================================================
    // SEARCH BEHAVIOR
    //
    // - Trước khi tìm: drawer luôn xếp vào.
    // - Đang tìm: tiếp tục xếp vào để nhìn radar.
    // - Có kết quả: tự trượt ra.
    // - Không có kết quả: không tự mở.
    // - User thu gọn thủ công: giữ nguyên cho tới lần search tiếp theo.
    // =========================================================

    useEffect(() => {
        if (isSearching) {
            setIsOpen(false);

            autoOpenedForSearchRef.current = false;
            restoredTabRef.current = false;
            return;
        }

        if (
            hasSearched &&
            hasResults &&
            !autoOpenedForSearchRef.current
        ) {
            setIsOpen(true);

            autoOpenedForSearchRef.current = true;
            if (!restoredTabRef.current) {
                setActiveTab(providers.length > 0 ? "providers" : "services");
            }

            restoredTabRef.current = false;
        }
    }, [
        hasSearched,
        isSearching,
        hasResults,
        providers.length,
        services.length,
    ]);

    // Bấm trực tiếp marker provider thì mở panel để xem card tương ứng.
    useEffect(() => {
        if (
            selectedItem?.type ===
                "provider" &&
            hasResults
        ) {
            setActiveTab(
                "providers"
            );

            setIsOpen(true);
        }
    }, [
        selectedItem,
        hasResults,
    ]);

    // Desktop: kéo mép trái của drawer để thay đổi chiều rộng.
    useEffect(() => {
        if (!isDragging) return undefined;

        const handleMove = (event) => {
            const maxWidth = maxDesktopWidth;
            const nextWidth = Math.max(
                DESKTOP_MIN_WIDTH,
                Math.min(maxWidth, dragRightRef.current - event.clientX)
            );
            setDesktopWidth(nextWidth);
        };

        const handleStop = () => setIsDragging(false);
        window.addEventListener("pointermove", handleMove);
        window.addEventListener("pointerup", handleStop);
        window.addEventListener("pointercancel", handleStop);
        window.addEventListener("blur", handleStop);
        const previousCursor = document.body.style.cursor;
        const previousSelection = document.body.style.userSelect;
        document.body.style.cursor = "col-resize";
        document.body.style.userSelect = "none";

        return () => {
            window.removeEventListener("pointermove", handleMove);
            window.removeEventListener("pointerup", handleStop);
            window.removeEventListener("pointercancel", handleStop);
            window.removeEventListener("blur", handleStop);
            document.body.style.cursor = previousCursor;
            document.body.style.userSelect = previousSelection;
        };
    }, [isDragging, maxDesktopWidth]);

    const startResize = (event) => {
        if (!isDesktop || !isOpen) return;
        event.preventDefault();
        event.stopPropagation();
        dragRightRef.current = panelRef.current?.getBoundingClientRect().right
            ?? window.innerWidth;
        setIsDragging(true);
    };

    const currentSize =
        isDesktop
            ? isOpen
                ? Math.min(desktopWidth, maxDesktopWidth)
                : DESKTOP_COLLAPSED_WIDTH
            : isOpen
              ? Math.min(
                    window.innerHeight *
                        0.58,
                    window.innerHeight -
                        Number(
                            headerHeight ||
                                72
                        ) -
                        12
                )
              : MOBILE_COLLAPSED_HEIGHT;

    return (
        <aside
            ref={panelRef}
            style={
                isDesktop
                    ? {
                          width:
                              currentSize,
                          maxWidth: isOpen ? maxDesktopWidth : undefined,
                      }
                    : {
                          height:
                              currentSize,
                      }
            }
            className={`
                bg-white
                min-h-0
                min-w-0
                max-h-full
                overflow-hidden
                font-sans
                text-[#2F416D]

                ${
                    isDesktop
                        ? `
                            relative
                            z-20
                            shrink-0
                            self-stretch
                            h-full
                            min-h-0
                            max-h-full
                            border-l
                            border-[#D8E2E8]
                            shadow-[-12px_0_30px_rgba(47,65,109,0.08)]
                            ${isDragging ? "" : "transition-[width] duration-500"}
                            ease-[cubic-bezier(0.22,1,0.36,1)]
                        `
                        : `
                            absolute
                            z-30
                            bottom-0
                            left-0
                            right-0
                            rounded-t-[26px]
                            border-t
                            border-[#D8E2E8]
                            shadow-[0_-12px_32px_rgba(47,65,109,0.10)]
                            transition-[height]
                            duration-500
                            ease-[cubic-bezier(0.22,1,0.36,1)]
                        `
                }
            `}
        >
            {isDesktop && isOpen && (
                <div
                    role="separator"
                    aria-label="Kéo để thay đổi chiều rộng kết quả"
                    aria-orientation="vertical"
                    title="Kéo ngang để thay đổi chiều rộng"
                    onPointerDown={startResize}
                    className="absolute bottom-0 left-0 top-0 z-50 flex w-[9px] cursor-col-resize items-center justify-center bg-transparent hover:bg-[#E1EAF7]/80"
                    style={{ touchAction: "none" }}
                >
                    <div className="h-14 w-[4px] rounded-full bg-[#B4C6DD] shadow-sm hover:bg-[#2F416D]" />
                </div>
            )}
            {isDesktop ? (
                isOpen ? (
                    <DesktopExpandedPanel
                totalProviders={totalProviders}
                totalServices={totalServices}
                hasNext={hasNext}
                loadingMore={loadingMore}
                pageErrors={pageErrors}
                onLoadMore={onLoadMore}
                        activeTab={
                            activeTab
                        }
                        setActiveTab={
                            setActiveTab
                        }
                        setIsOpen={
                            setIsOpen
                        }
                        hasSearched={
                            hasSearched
                        }
                        isSearching={
                            isSearching
                        }
                        providers={
                            providers
                        }
                        services={
                            services
                        }
                        selectedItem={
                            selectedItem
                        }
                        radiusKm={
                            radiusKm
                        }
                        priceLabel={
                            priceLabel
                        }
                        onSelectCard={
                            onSelectCard
                        }
                        onOpenProvider={openProviderStore}
                        onOpenService={openServiceDetail}
                        isServiceSectionOpen={
                            isServiceSectionOpen
                        }
                        setIsServiceSectionOpen={
                            setIsServiceSectionOpen
                        }
                    />
                ) : (
                    <DesktopCollapsedRail
                        hasSearched={
                            hasSearched
                        }
                        isSearching={
                            isSearching
                        }
                        hasResults={
                            hasResults
                        }
                        providersCount={
                            totalProviders
                        }
                        servicesCount={
                            totalServices
                        }
                        onOpen={() => {
                            if (
                                hasResults
                            ) {
                                setIsOpen(
                                    true
                                );
                            }
                        }}
                    />
                )
            ) : (
                <MobileDrawer
                totalProviders={totalProviders}
                totalServices={totalServices}
                hasNext={hasNext}
                loadingMore={loadingMore}
                pageErrors={pageErrors}
                onLoadMore={onLoadMore}
                    isOpen={
                        isOpen
                    }
                    setIsOpen={
                        setIsOpen
                    }
                    activeTab={
                        activeTab
                    }
                    setActiveTab={
                        setActiveTab
                    }
                    hasSearched={
                        hasSearched
                    }
                    isSearching={
                        isSearching
                    }
                    hasResults={
                        hasResults
                    }
                    providers={
                        providers
                    }
                    services={
                        services
                    }
                    selectedItem={
                        selectedItem
                    }
                    radiusKm={
                        radiusKm
                    }
                    priceLabel={
                        priceLabel
                    }
                    onSelectCard={
                        onSelectCard
                    }
                        onOpenProvider={openProviderStore}
                        onOpenService={openServiceDetail}
                    isServiceSectionOpen={
                        isServiceSectionOpen
                    }
                    setIsServiceSectionOpen={
                        setIsServiceSectionOpen
                    }
                />
            )}
        </aside>
    );
}

// =========================================================
// DESKTOP - COLLAPSED RAIL
// =========================================================

const DesktopCollapsedRail = ({
    hasSearched,
    isSearching,
    hasResults,
    providersCount,
    servicesCount,
    onOpen,
}) => (
    <div
        className="
            relative
            h-full
            w-full
            bg-white/95
            backdrop-blur-sm
            flex
            flex-col
            items-center
            border-l
            border-white
        "
    >
        <div
            className="
                pt-3
                flex
                flex-col
                items-center
                gap-2
            "
        >
            <button
                type="button"
                onClick={onOpen}
                disabled={!hasResults}
                title={
                    hasResults
                        ? "Mở kết quả"
                        : isSearching
                          ? "Đang tìm kiếm..."
                          : "Chưa có kết quả"
                }
                className={`
                    flex
                    h-9
                    w-9
                    items-center
                    justify-center
                    rounded-xl
                    border
                    transition-all

                    ${
                        hasResults
                            ? `
                                border-[#CBD9E6]
                                bg-[#F8FAFB]
                                text-[#2F416D]
                                hover:bg-[#EEF3F5]
                                hover:-translate-x-0.5
                                cursor-pointer
                            `
                            : `
                                border-[#E5EBEF]
                                bg-[#F8FAFB]
                                text-[#AAB8C0]
                                cursor-default
                            `
                    }
                `}
            >
                <ChevronLeft
                    size={17}
                />
            </button>

            {(hasResults ||
                isSearching) && (
                <div
                    className="
                        relative
                        flex
                        h-9
                        w-9
                        items-center
                        justify-center
                        rounded-xl
                        bg-[#EEF3F5]
                        text-[#2F416D]
                    "
                >
                    <Search
                        size={15}
                        className={
                            isSearching
                                ? "animate-pulse"
                                : ""
                        }
                    />

                    {isSearching && (
                        <span
                            className="
                                absolute
                                inset-0
                                rounded-xl
                                border
                                border-cyan-400/50
                                animate-ping
                            "
                        />
                    )}
                </div>
            )}
        </div>

        <button
            type="button"
            onClick={onOpen}
            disabled={!hasResults}
            className={`
                flex-1
                w-full
                flex
                items-center
                justify-center

                ${
                    hasResults
                        ? "cursor-pointer"
                        : "cursor-default"
                }
            `}
        >
            <div
                style={{
                    writingMode:
                        "vertical-rl",
                    transform:
                        "rotate(180deg)",
                }}
                className="
                    flex
                    items-center
                    gap-2
                    text-[10px]
                    font-extrabold
                    uppercase
                    tracking-[0.18em]
                    text-[#587C8D]
                "
            >
                <span>
                    {isSearching
                        ? "Đang quét"
                        : hasResults
                          ? "Kết quả"
                          : hasSearched
                            ? "Chưa có kết quả"
                            : "Kết quả"}
                </span>
            </div>
        </button>

        {hasResults && (
            <div
                className="
                    pb-3
                    flex
                    flex-col
                    items-center
                    gap-1.5
                "
            >
                <span
                    className="
                        flex
                        h-7
                        min-w-7
                        items-center
                        justify-center
                        rounded-lg
                        bg-[#2F416D]
                        px-1.5
                        text-[9px]
                        font-extrabold
                        text-white
                    "
                    title={`${providersCount} nhà cung cấp`}
                >
                    {providersCount}
                </span>

                <span
                    className="
                        flex
                        h-7
                        min-w-7
                        items-center
                        justify-center
                        rounded-lg
                        bg-[#EEF3F5]
                        px-1.5
                        text-[9px]
                        font-extrabold
                        text-[#587C8D]
                    "
                    title={`${servicesCount} dịch vụ`}
                >
                    {servicesCount}
                </span>
            </div>
        )}
    </div>
);

// =========================================================
// DESKTOP - EXPANDED PANEL
// =========================================================

const DesktopExpandedPanel = ({
    totalProviders, totalServices, hasNext, loadingMore, pageErrors, onLoadMore,
    activeTab,
    setActiveTab,
    setIsOpen,
    hasSearched,
    isSearching,
    providers,
    services,
    selectedItem,
    radiusKm,
    priceLabel,
    onSelectCard,
    onOpenProvider,
    onOpenService,
    isServiceSectionOpen,
    setIsServiceSectionOpen,
}) => (
    <div
        className="
            h-full
            max-h-full
            min-h-0
            min-w-0
            w-full
            flex
            flex-col
            overflow-hidden
            bg-[#F8FAFB]
        "
    >
        <div
            className="
                shrink-0
                bg-white
                border-b
                border-[#E2E9ED]
                px-3.5
                pt-3.5
                pb-3
            "
        >
            <div
                className="
                    flex
                    items-start
                    justify-between
                    gap-3
                "
            >
                <div className="min-w-0">
                    <div
                        className="
                            flex
                            items-center
                            gap-2
                        "
                    >
                        <span
                            className={`
                                h-2.5
                                w-2.5
                                rounded-full
                                shrink-0

                                ${
                                    isSearching
                                        ? "bg-cyan-500 animate-pulse"
                                        : "bg-emerald-500"
                                }
                            `}
                        />
                        <h2 className="text-[14px] font-bold tracking-tight text-[#2F416D]">
                            Kết quả quanh bạn
                        </h2>
                    </div>

                    <p
                        className="
                            mt-1
                            text-[10px]
                            font-semibold
                            text-[#7B909C]
                        "
                    >
                        {totalProviders} nhà cung cấp
                        {" · "}
                        {totalServices} dịch vụ
                    </p>
                </div>

                <button
                    type="button"
                    onClick={() =>
                        setIsOpen(
                            false
                        )
                    }
                    className="
                        flex
                        h-9
                        w-9
                        shrink-0
                        items-center
                        justify-center
                        rounded-xl
                        border
                        border-[#DCE5EA]
                        bg-[#F8FAFB]
                        text-[#587C8D]
                        transition-all
                        hover:bg-[#EEF3F5]
                        hover:text-[#2F416D]
                        hover:translate-x-0.5
                    "
                    title="Thu gọn kết quả"
                    aria-label="Thu gọn kết quả"
                >
                    <ChevronRight
                        size={17}
                    />
                </button>
            </div>

            <div
                className="
                    mt-3
                    flex
                    items-center
                    justify-between
                    gap-2
                "
            >
                <div
                    className="
                        flex
                        gap-2
                        min-w-0
                    "
                >
                    <TabButton
                        active={
                            activeTab ===
                            "providers"
                        }
                        icon={User}
                        label="Nhà cung cấp"
                        count={
                            totalProviders
                        }
                        onClick={() =>
                            setActiveTab(
                                "providers"
                            )
                        }
                    />

                    <TabButton
                        active={
                            activeTab ===
                            "services"
                        }
                        icon={Briefcase}
                        label="Dịch vụ"
                        count={
                            totalServices
                        }
                        onClick={() =>
                            setActiveTab(
                                "services"
                            )
                        }
                    />
                </div>


                <span
                    className="
                        inline-flex shrink-0 items-center gap-1
                        whitespace-nowrap
                        rounded-md
                        border border-[#E8DCD3]
                        bg-[#F5EFEB]
                        px-2 py-1
                        text-[10px]
                        transition-colors duration-200
                    "
                >
                    <span className="font-semibold text-[#2F416D]">
                        {radiusKm} km
                    </span>

                    <span className="text-[#C3B1A5]">
                        ·
                    </span>

                    <span className="font-medium text-[#806C60]">
                        {priceLabel}
                    </span>
                </span>

            </div>
        </div>

        <ResultBody
                totalProviders={totalProviders}
                totalServices={totalServices}
                hasNext={hasNext}
                loadingMore={loadingMore}
                pageErrors={pageErrors}
                onLoadMore={onLoadMore}
            onOpenProvider={onOpenProvider}
            onOpenService={onOpenService}
            hasSearched={
                hasSearched
            }
            isSearching={
                isSearching
            }
            activeTab={
                activeTab
            }
            providers={
                providers
            }
            services={
                services
            }
            selectedItem={
                selectedItem
            }
            onSelectCard={
                onSelectCard
            }
            isServiceSectionOpen={
                isServiceSectionOpen
            }
            setIsServiceSectionOpen={
                setIsServiceSectionOpen
            }
        />
    </div>
);

// =========================================================
// MOBILE / TABLET
// =========================================================

const MobileDrawer = ({
    totalProviders, totalServices, hasNext, loadingMore, pageErrors, onLoadMore,
    isOpen,
    setIsOpen,
    activeTab,
    setActiveTab,
    hasSearched,
    isSearching,
    hasResults,
    providers,
    services,
    selectedItem,
    radiusKm,
    priceLabel,
    onSelectCard,
    onOpenProvider,
    onOpenService,
    isServiceSectionOpen,
    setIsServiceSectionOpen,
}) => {
    if (!isOpen) {
        return (
            <button
                type="button"
                onClick={() => {
                    if (
                        hasResults
                    ) {
                        setIsOpen(
                            true
                        );
                    }
                }}
                className="
                    h-full
                    w-full
                    bg-white
                    px-4
                    pt-2
                    pb-3
                    text-left
                "
            >
                <div
                    className="
                        mx-auto
                        mb-2
                        h-1
                        w-10
                        rounded-full
                        bg-[#CBD5E1]
                    "
                />

                <div
                    className="
                        flex
                        items-center
                        gap-3
                    "
                >
                    <div
                        className={`
                            flex
                            h-9
                            w-9
                            shrink-0
                            items-center
                            justify-center
                            rounded-xl

                            ${
                                isSearching
                                    ? "bg-cyan-50 text-cyan-600"
                                    : "bg-[#EEF3F5] text-[#2F416D]"
                            }
                        `}
                    >
                        <Search
                            size={15}
                            className={
                                isSearching
                                    ? "animate-pulse"
                                    : ""
                            }
                        />
                    </div>

                    <div
                        className="
                            min-w-0
                            flex-1
                        "
                    >
                        <p
                            className="
                                truncate
                                text-[11px]
                                font-extrabold
                                text-[#2F416D]
                            "
                        >
                            {isSearching
                                ? "Đang quét khu vực..."
                                : hasResults
                                  ? `${totalProviders} nhà cung cấp · ${totalServices} dịch vụ`
                                  : hasSearched
                                    ? "Chưa tìm thấy kết quả"
                                    : "Kết quả tìm kiếm"}
                        </p>

                        <p
                            className="
                                mt-0.5
                                truncate
                                text-[9px]
                                font-semibold
                                text-[#7B909C]
                            "
                        >
                            {hasResults
                                ? `Trong bán kính ${radiusKm} km · ${priceLabel}`
                                : "Kết quả sẽ xuất hiện sau khi tìm kiếm"}
                        </p>
                    </div>

                    {hasResults && (
                        <ChevronUp
                            size={16}
                            className="text-[#587C8D]"
                        />
                    )}
                </div>
            </button>
        );
    }

    return (
        <div
            className="
                h-full
                max-h-full
                min-h-0
                min-w-0
                w-full
                flex
                flex-col
                overflow-hidden
                bg-[#F8FAFB]
            "
        >
            <div
                className="
                    shrink-0
                    bg-white
                    border-b
                    border-[#E2E9ED]
                    px-3
                    pt-2
                    pb-3
                "
            >
                <div
                    className="
                        mx-auto
                        mb-2
                        h-1
                        w-10
                        rounded-full
                        bg-[#CBD5E1]
                    "
                />

                <div
                    className="
                        flex
                        items-center
                        justify-between
                        gap-2
                    "
                >
                    <div>
                        <p className="text-[13px] font-bold text-[#2F416D]">
                            Kết quả quanh bạn
                        </p>

                        <p
                            className="
                                mt-0.5
                                text-[9px]
                                font-semibold
                                text-[#7B909C]
                            "
                        >
                            {totalProviders} nhà cung cấp
                            {" · "}
                            {totalServices} dịch vụ
                        </p>
                    </div>

                    <button
                        type="button"
                        onClick={() =>
                            setIsOpen(
                                false
                            )
                        }
                        className="
                            flex
                            h-8
                            w-8
                            items-center
                            justify-center
                            rounded-xl
                            border
                            border-[#DCE5EA]
                            bg-[#F8FAFB]
                            text-[#587C8D]
                        "
                        title="Thu gọn"
                    >
                        <ChevronDown
                            size={16}
                        />
                    </button>
                </div>

                <div
                    className="
                        mt-2.5
                        flex
                        gap-2
                    "
                >
                    <TabButton
                        active={
                            activeTab ===
                            "providers"
                        }
                        icon={User}
                        label="Nhà cung cấp"
                        count={
                            totalProviders
                        }
                        onClick={() =>
                            setActiveTab(
                                "providers"
                            )
                        }
                    />

                    <TabButton
                        active={
                            activeTab ===
                            "services"
                        }
                        icon={Briefcase}
                        label="Dịch vụ"
                        count={
                            totalServices
                        }
                        onClick={() =>
                            setActiveTab(
                                "services"
                            )
                        }
                    />
                </div>
            </div>

            <ResultBody
                totalProviders={totalProviders}
                totalServices={totalServices}
                hasNext={hasNext}
                loadingMore={loadingMore}
                pageErrors={pageErrors}
                onLoadMore={onLoadMore}
                onOpenProvider={onOpenProvider}
                onOpenService={onOpenService}
                hasSearched={
                    hasSearched
                }
                isSearching={
                    isSearching
                }
                activeTab={
                    activeTab
                }
                providers={
                    providers
                }
                services={
                    services
                }
                selectedItem={
                    selectedItem
                }
                onSelectCard={
                    onSelectCard
                }
                isServiceSectionOpen={
                    isServiceSectionOpen
                }
                setIsServiceSectionOpen={
                    setIsServiceSectionOpen
                }
            />
        </div>
    );
};

// =========================================================
// RESULT BODY
// =========================================================

const ResultBody = ({
    totalProviders, totalServices, hasNext, loadingMore, pageErrors, onLoadMore,
    hasSearched,
    isSearching,
    activeTab,
    providers,
    services,
    selectedItem,
    onSelectCard,
    onOpenProvider,
    onOpenService,
    isServiceSectionOpen,
    setIsServiceSectionOpen,
}) => {
    const scrollRef = useRef(null);
    const sentinelRef = useRef(null);
    const count = activeTab === "providers" ? providers.length : services.length;
    const canLoad = Boolean(hasNext?.[activeTab]?.hasNext && !loadingMore?.[activeTab] && !pageErrors?.[activeTab]);
    useEffect(() => { if (scrollRef.current) scrollRef.current.scrollTop = 0; }, [activeTab, hasNext?.searchId]);
    useEffect(() => {
        if (!hasSearched || isSearching || !canLoad || !scrollRef.current || !sentinelRef.current) return;
        // Reflow khi kéo rộng panel cũng làm sentinel tiến vào vùng quan sát.
        const observer = new IntersectionObserver(([entry]) => {
            if (entry.isIntersecting) { observer.disconnect(); onLoadMore?.(activeTab); }
        }, { root: scrollRef.current, rootMargin: "0px 0px 120px 0px" });
        observer.observe(sentinelRef.current);
        return () => observer.disconnect();
    }, [hasSearched, isSearching, canLoad, activeTab, count, hasNext?.searchId, onLoadMore]);
    const extraProvider = activeTab === "providers" && selectedItem?.type === "provider" &&
        !providers.some(p => p.providerId === selectedItem.providerId) ? selectedItem : null;
    useEffect(() => {
        if (activeTab !== "providers" || selectedItem?.type !== "provider" || !scrollRef.current) return;
        const id = String(selectedItem.providerId ?? selectedItem.id);
        const card = [...scrollRef.current.querySelectorAll("[data-map-provider-id]")]
            .find(element => element.dataset.mapProviderId === id);
        if (card) scrollRef.current.scrollTop += card.getBoundingClientRect().top - scrollRef.current.getBoundingClientRect().top - 12;
    }, [activeTab, selectedItem?.providerId, selectedItem?.id]);
    return (
    <div
        ref={scrollRef}
        style={{ scrollbarGutter: "stable" }}
        className="
            flex-1
            min-h-0
            min-w-0
            overflow-y-auto
            overflow-x-hidden
            overscroll-contain
            bg-[#F8FAFB]
            px-3
            py-3
        "
    >
        {!hasSearched ? (
            <StartState />
        ) : isSearching ? (
            <LoadingState />
        ) : activeTab ===
          "providers" ? (
            providers.length ===
            0 ? (
                <EmptyState />
            ) : (
                <div
                    className="
                        grid
                        min-w-0
                        items-start
                        content-start
                        gap-2
                    "
                    style={{
                        gridTemplateColumns:
                            "repeat(auto-fill, min(100%, 195px))"
                    }}
                >
                    {(extraProvider ? [extraProvider, ...providers] : providers).map(
                        (provider) => (
                            <ProviderCard
                                key={
                                    provider.id ||
                                    provider.providerId
                                }
                                provider={
                                    provider
                                }
                                isSelected={
                                    selectedItem?.id ===
                                        provider.id ||
                                    selectedItem?.providerId ===
                                        provider.providerId
                                }
                                onSelect={onOpenProvider}
                            />
                        )
                    )}
                </div>
            )
        ) : services.length ===
          0 ? (
            <EmptyState message="Chưa có dịch vụ phù hợp với bộ lọc." />
        ) : (
            <ServiceSection
                onOpenService={onOpenService}
                onOpenProvider={onOpenProvider}
                services={
                    services
                }
                isOpen={
                    isServiceSectionOpen
                }
                onToggle={() =>
                    setIsServiceSectionOpen(
                        (current) =>
                            !current
                    )
                }
            />
        )}
        {hasSearched && !isSearching && (
            <>
                {loadingMore?.[activeTab] && <p role="status" className="py-3 text-center text-xs text-[#587C8D]">Đang tải thêm kết quả...</p>}
                {pageErrors?.[activeTab] && <p role="alert" className="py-3 text-center text-xs text-red-500">{pageErrors[activeTab]}</p>}
                {hasNext?.[activeTab]?.hasNext && <div ref={sentinelRef} className="h-1" aria-hidden="true" />}
            </>
        )}
    </div>
    );
};

// =========================================================
// TAB
// =========================================================

const TabButton = ({
    active,
    icon: Icon,
    label,
    count,
    onClick,
}) => (
    <button
        type="button"
        onClick={onClick}
        className={`
            min-w-0
            rounded-xl
            px-2.5
            py-2
            text-[11px]
            font-semibold
            flex
            items-center
            gap-1.5
            transition-all

            ${
                active
                    ? "bg-[#2F416D] text-white shadow-sm"
                    : "bg-[#F8FAFB] text-[#587C8D] border border-[#DCE5EA] hover:bg-[#EEF3F5]"
            }
        `}
    >
        <Icon
            size={12}
            className="shrink-0"
        />

        <span className="truncate">
            {label}
        </span>

        <span
            className={`
                shrink-0
                rounded-full
                px-1.5
                py-0.5
                text-[9px]
                leading-none

                ${
                    active
                        ? "bg-white/15"
                        : "bg-white"
                }
            `}
        >
            {count}
        </span>
    </button>
);

// =========================================================
// PROVIDER CARD
// =========================================================


const ProviderCard = ({
    provider,
    isSelected,
    onSelect,
}) => {
    const priceMin = Number(
        provider.priceMin ?? provider.minPrice ?? 0
    );

    const rating = Number(
        provider.rating ?? provider.ratingAvg ?? 0
    );


    const rawDistance = provider.routeDistanceKm;

    const distance =
        rawDistance != null &&
        rawDistance !== "" &&
        Number.isFinite(Number(rawDistance)) &&
        Number(rawDistance) >= 0
            ? Number(rawDistance)
            : null;


    const providerName =
        provider.name ||
        provider.shopName ||
        "Nhà cung cấp";

    const providerType = String(
        provider.providerType ?? ""
    ).toUpperCase();

    const providerTypeLabel =
        providerType === "INDIVIDUAL"
            ? "Nhà cung cấp cá nhân"
            : providerType === "ORGANIZATION"
            ? "Nhà cung cấp tập thể"
            : "Nhà cung cấp";

    const serviceCount = Number(
        provider.serviceCount ??
        provider.services?.length ??
        0
    );

    return (
        <button
            type="button"
            data-map-provider-id={provider.providerId ?? provider.id}
            onClick={() => onSelect?.(provider)}
            className={`
                group flex h-[178px] w-full max-w-[195px] min-w-0
                flex-col overflow-hidden rounded-[14px]
                border bg-white p-1.5 text-left
                transition-all duration-200
                hover:-translate-y-0.5
                hover:border-[#AFC2D9]
                hover:shadow-[0_8px_20px_rgba(47,65,109,0.10)]
                ${
                    isSelected
                        ? "border-[#2F416D] ring-1 ring-[#2F416D]/10"
                        : "border-[#E3E8ED]"
                }
            `}
        >
            {/* ẢNH ĐẠI DIỆN */}
            <div className="relative h-[84px] w-full shrink-0 overflow-hidden rounded-[9px] bg-[#F5EFEB]">
                <img
                    src={
                        provider.avatar ||
                        provider.avatarUrl ||
                        DEFAULT_AVATAR
                    }
                    alt={providerName}
                    loading="lazy"
                    className="
                        h-full w-full object-cover
                        transition-transform duration-300
                        group-hover:scale-105
                    "
                    onError={(e) => {
                        e.currentTarget.onerror = null;
                        e.currentTarget.src = DEFAULT_AVATAR;
                    }}
                />
            </div>

            {/* THÔNG TIN */}
            <div className="flex min-h-0 flex-1 flex-col px-1.5 pt-2 pb-1">

                {/* TÊN VÀ LOẠI NHÀ CUNG CẤP */}
                <div className="min-w-0">
                    <div className="flex min-w-0 items-center gap-1">
                        <h4
                            className="
                                min-w-0 truncate
                                text-[13px] font-bold
                                leading-[18px] tracking-[-0.1px]
                                text-[#2F416D]
                            "
                            title={providerName}
                        >
                            {providerName}
                        </h4>
                        <span
                            title={provider.isOpen ? "Đang hoạt động" : "Đóng cửa"}
                            aria-label={provider.isOpen ? "Đang hoạt động" : "Đóng cửa"}
                            className={`
                                inline-block shrink-0 rounded-full
                                h-1.5 w-1.5
                                ring-2 ring-white
                                ${provider.isOpen ? "bg-emerald-500" : "bg-slate-400"}
                            `}
                        />
                    </div>

                    {/* <p
                        className="
                            mt-0.5 truncate
                            text-[10px] font-normal
                            leading-[15px] text-[#8A929E]
                        "
                    >
                        {providerTypeLabel}
                    </p> */}
                </div>


                {/* ĐÁNH GIÁ - KHOẢNG CÁCH */}
                <div
                    className="
                        mt-1 flex min-w-0 items-center
                        gap-2 text-[10px]
                        leading-4
                    "
                >
                    <span className="inline-flex shrink-0 items-center gap-0.5 font-semibold text-[#2F416D]">
                        <Star
                            size={11}
                            className="fill-[#F5B301] text-[#F5B301]"
                        />
                        {rating.toFixed(1)}
                    </span>
                    <span
                        className="inline-flex min-w-0 items-center gap-0.5 text-[#71829E]"
                        title="Khoảng cách đường đi tham khảo tại thời điểm quét"
                    >
                        <Route size={10} className="shrink-0" />

                        <span className="truncate">
                            {distance !== null
                                ? `${distance.toFixed(2)} km`
                                : "Chưa xác định"}
                        </span>
                    </span>

                </div>

                {/* DÒNG CUỐI */}
                <div
                    className="
                        mt-auto flex min-w-0 items-center
                        justify-between gap-1
                        border-t border-[#EDF0F2]
                        pt-1.5
                    "
                >
                    <span className="shrink-0 text-[9px] font-medium text-[#8492A3]">
                        {serviceCount} dịch vụ
                    </span>

                    <span
                        className="
                            min-w-0 truncate text-right
                            text-[12px] font-bold
                            text-[#E12D43]
                        "
                        title={
                            priceMin > 0
                                ? `Từ ${priceMin.toLocaleString("vi-VN")}đ`
                                : "Liên hệ"
                        }
                    >
                        {priceMin > 0
                            ? `Từ ${priceMin.toLocaleString("vi-VN")}đ`
                            : "Liên hệ"}
                    </span>
                </div>
            </div>
        </button>
    );
};


// =========================================================
// CARD DỊCH VỤ - KIỂU CARD ƯU ĐÃI PROVIDERSTORE
// =========================================================
const SearchServiceCard = ({ service, onOpen, onOpenProvider, }) => {
    const price = Number(service?.basePrice ?? 0);
    const rawRating = service?.rating;
    const rating = rawRating == null || rawRating === "" ? null : Number(rawRating);
   
    const rawDistance = service?.routeDistanceKm;

    const distance =
        rawDistance != null &&
        rawDistance !== "" &&
        Number.isFinite(Number(rawDistance)) &&
        Number(rawDistance) >= 0
            ? Number(rawDistance)
            : null;

    const duration = Number(service?.durationMinutes);
    const hasDuration = service?.durationMinutes != null && Number.isFinite(duration) && duration > 0;
    const img = service?.image;
    const name = service?.serviceName || service?.name || "Chưa có tên dịch vụ";
    const rawBookingCount =
        service?.bookingCount ??
        service?.booked ??
        null;

    const bookingCount =
        rawBookingCount !== null &&
        rawBookingCount !== "" &&
        Number.isFinite(Number(rawBookingCount)) &&
        Number(rawBookingCount) >= 0
            ? Number(rawBookingCount)
            : null;
    return (
        <div
            onClick={onOpen}
            onKeyDown={(e) => {
                if (e.target !== e.currentTarget) return;

                if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    onOpen?.();
                }
            }}
            role="link"
            tabIndex={0}
            aria-label={`Xem chi tiết ${name}`}
            className="
                group
                flex
                min-h-[148px]
                w-full
                max-w-[270px]
                min-w-0
                cursor-pointer
                items-stretch
                gap-2.5
                rounded-[15px]
                border
                border-[#DFE6F0]
                bg-white
                p-2.5
                text-left
                shadow-[0_4px_14px_rgba(47,65,109,0.07)]
                transition-all
                duration-200
                hover:-translate-y-0.5
                hover:border-[#AFC2D9]
                hover:shadow-[0_10px_22px_rgba(47,65,109,0.12)]
            "
        >
            {/* Anh vuong ben trai, giong card uu dai ProviderStore */}
            <div className="h-[88px] w-[88px] shrink-0 self-start overflow-hidden rounded-[11px] bg-[#F5EFEB] max-[380px]:h-[82px] max-[380px]:w-[82px]">
                {img ? (
                    <img
                        src={img}
                        alt={name}
                        loading="lazy"
                        className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                    />
                ) : (
                    <div className="flex h-full items-center justify-center bg-[#EDF3FB] text-[11px] font-medium text-[#8B9BAB]">
                        Chưa có ảnh
                    </div>
                )}
            </div>

            {/* Thong tin chinh */}
            <div className="flex min-w-0 flex-1 flex-col justify-between gap-1.5 py-0">
                <div className="min-w-0">
                    <h4 className="line-clamp-2 text-[14px] font-bold leading-[19px] tracking-[-0.2px] text-[#2F416D]">
                        {name}
                    </h4>
                    {service?.providerName && (
                        <button
                            type="button"
                            onClick={(e) => {
                                e.stopPropagation();
                                onOpenProvider?.(service);
                            }}
                            className="
                                group/provider mt-1.5 flex min-w-0 max-w-full
                                items-center gap-1.5 rounded-full
                                text-left text-[11px] font-medium
                                text-[#587C8D]
                                transition-all duration-200
                                hover:text-[#2F416D]
                                focus-visible:outline-none
                                focus-visible:ring-2
                                focus-visible:ring-[#587C8D]/30
                            "
                            title={`Xem cửa hàng ${service.providerName}`}
                        >
                            <img
                                src={
                                    service.provider?.avatar ||
                                    service.providerAvatar ||
                                    DEFAULT_AVATAR
                                }
                                alt=""
                                className="
                                    h-5 w-5 shrink-0 rounded-full
                                    border border-[#DCE5EA] object-cover
                                    transition-all duration-200
                                    group-hover/provider:scale-110
                                    group-hover/provider:border-[#587C8D]
                                    group-hover/provider:shadow-[0_0_0_3px_rgba(88,124,141,0.12)]
                                "
                                onError={(e) => {
                                    e.currentTarget.onerror = null;
                                    e.currentTarget.src = DEFAULT_AVATAR;
                                }}
                            />

                            <span
                                className="
                                    min-w-0 truncate
                                    transition-all duration-200
                                    group-hover/provider:underline
                                    group-hover/provider:underline-offset-2
                                "
                            >
                                {service.providerName}
                            </span>

                            <ChevronRight
                                size={12}
                                className="
                                    shrink-0 opacity-0
                                    -translate-x-1
                                    transition-all duration-200
                                    group-hover/provider:translate-x-0
                                    group-hover/provider:opacity-100
                                "
                            />
                        </button>
                    )}
                </div>

                {/* Chi hien thong tin co du lieu. Khong hien categoryName = Dich vu. */}
                {(
                    <div className="flex min-w-0 flex-wrap items-center gap-x-2.5 gap-y-1 text-[10px] font-medium leading-4 text-[#587C8D]">
                        {Number.isFinite(rating) && (
                            <span className="inline-flex items-center gap-1 whitespace-nowrap font-semibold text-[#2F416D]">
                                <Star size={12} className="fill-[#F5B301] text-[#F5B301]" />
                                {rating.toFixed(1)}
                            </span>
                        )}

                        <span
                            className="inline-flex items-center gap-1 whitespace-nowrap"
                            title="Khoảng cách đường đi tham khảo tại thời điểm quét"
                        >
                            <Route
                                size={12}
                                className="shrink-0 text-[#587C8D]"
                            />

                            {distance !== null
                                ? `${distance.toFixed(2)} km`
                                : "Chưa xác định"}
                        </span>

                        {hasDuration && (
                            <span className="whitespace-nowrap">{duration} phút</span>
                        )}
                        {bookingCount !== null && (
                            <span className="inline-flex items-center gap-1 whitespace-nowrap">
                                <Briefcase size={12} className="text-[#587C8D]" />
                                {bookingCount.toLocaleString("vi-VN")} lượt đặt
                            </span>
                        )}
                    </div>
                )}

                <div className="flex min-w-0 items-center justify-between gap-2 border-t border-[#EDF1F6] pt-2">
                    <span className="min-w-0 text-[14px] font-bold tabular-nums leading-5 text-[#E12D43]">
                        {price > 0 ? `${price.toLocaleString("vi-VN")}đ` : "Liên hệ báo giá"}
                    </span>
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-[#DCE4EF] bg-[#F8FAFD] text-[#2F416D] transition-all group-hover:translate-x-0.5 group-hover:bg-[#E8EFF8]">
                        <ArrowRight size={15} />
                    </span>
                </div>
            </div>
        </div>
    );
};

// =========================================================
// SERVICE SECTION - CÓ NÚT MŨI TÊN THU GỌN
// =========================================================


const ServiceSection = ({
    services,
    onOpenService,
    onOpenProvider,
}) => (
    <div
        className="
            grid
            w-full
            min-w-0
            items-start
            content-start
            gap-2.5
        "
        style={{
            gridTemplateColumns:
                "repeat(auto-fill, min(100%, 270px))"
        }}
    >
        {services.map((service, index) => (
            <SearchServiceCard
                key={`${service.providerId || "provider"}-${service.serviceId || "service"}-${service.packageId || "package"}-${index}`}
                service={service}
                onOpen={() => onOpenService?.(service)}
                onOpenProvider={onOpenProvider}
            />
        ))}
    </div>
);


// =========================================================
// =========================================================
// STATES
// =========================================================

const StartState = () => (
    <div
        className="
            h-full
            min-h-[220px]
            flex
            flex-col
            items-center
            justify-center
            text-center
            px-4
            py-8
        "
    >
        <div
            className="
                mb-3
                flex
                h-14
                w-14
                items-center
                justify-center
                rounded-2xl
                bg-[#EEF3F5]
                text-[#2F416D]
            "
        >
            <Compass
                size={25}
            />
        </div>

        <p
            className="
                text-[12px]
                font-extrabold
                text-[#2F416D]
            "
        >
            Bắt đầu tìm kiếm dịch vụ
        </p>

        <p
            className="
                mt-1
                max-w-[230px]
                text-[10px]
                leading-4
                font-medium
                text-[#7B909C]
            "
        >
            Sau khi tìm thấy kết quả,
            bảng này sẽ tự động trượt ra
            từ bên phải.
        </p>
    </div>
);

const LoadingState = () => (
    <div
        className="
            h-full
            min-h-[220px]
            flex
            flex-col
            items-center
            justify-center
            gap-3
            text-center
        "
    >
        <div className="relative">
            <div
                className="
                    h-12
                    w-12
                    rounded-full
                    border
                    border-cyan-400/25
                    animate-ping
                "
            />

            <div
                className="
                    absolute
                    inset-2
                    rounded-full
                    border-2
                    border-[#2F416D]
                    border-t-cyan-400
                    animate-spin
                "
            />
        </div>

        <div>
            <p
                className="
                    text-[12px]
                    font-extrabold
                    text-[#2F416D]
                "
            >
                Radar đang quét khu vực
            </p>

            <p
                className="
                    mt-1
                    text-[10px]
                    font-medium
                    text-[#7B909C]
                "
            >
                Đang tìm nhà cung cấp phù hợp...
            </p>
        </div>
    </div>
);

const EmptyState = ({
    message =
        "Không tìm thấy kết quả phù hợp.",
}) => (
    <div
        className="
            h-full
            min-h-[220px]
            flex
            flex-col
            items-center
            justify-center
            text-center
            px-4
            py-8
        "
    >
        <div
            className="
                mb-3
                flex
                h-12
                w-12
                items-center
                justify-center
                rounded-2xl
                bg-[#F1F5F7]
                text-[#94A3B8]
            "
        >
            <Search
                size={21}
            />
        </div>

        <p
            className="
                text-[12px]
                font-extrabold
                text-[#2F416D]
            "
        >
            {message}
        </p>

        <p
            className="
                mt-1
                text-[10px]
                font-medium
                text-[#94A3B8]
            "
        >
            Thử mở rộng bán kính hoặc
            thay đổi bộ lọc.
        </p>
    </div>
);
