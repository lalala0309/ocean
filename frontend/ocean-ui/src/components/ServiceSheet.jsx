import {
    Briefcase,
    CheckCircle2,
    ChevronDown,
    ChevronLeft,
    ChevronRight,
    ChevronUp,
    Compass,
    MapPin,
    Search,
    Star,
    User,
} from "lucide-react";
import {
    useEffect,
    useRef,
    useState,
} from "react";

import ServiceCard from "./card/ServiceCard";

const DEFAULT_AVATAR =
    "https://cdn-icons-png.flaticon.com/512/149/149071.png";

const DESKTOP_BREAKPOINT = 1024;
const DESKTOP_COLLAPSED_WIDTH = 58;
const DESKTOP_EXPANDED_WIDTH = 390;
const MOBILE_COLLAPSED_HEIGHT = 82;

export default function ServiceSheet({
    hasSearched,
    isSearching,
    providers = [],
    services = [],
    selectedItem,
    radiusKm,
    priceRange,
    onSelectCard,
    headerHeight = 72,
}) {
    const [
        activeTab,
        setActiveTab,
    ] =
        useState("providers");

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

            autoOpenedForSearchRef.current =
                false;

            return;
        }

        if (
            hasSearched &&
            hasResults &&
            !autoOpenedForSearchRef.current
        ) {
            setIsOpen(true);

            autoOpenedForSearchRef.current =
                true;

            if (
                providers.length > 0
            ) {
                setActiveTab(
                    "providers"
                );
            } else {
                setActiveTab(
                    "services"
                );
            }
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

    const currentSize =
        isDesktop
            ? isOpen
                ? DESKTOP_EXPANDED_WIDTH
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
            style={
                isDesktop
                    ? {
                          width:
                              currentSize,
                      }
                    : {
                          height:
                              currentSize,
                      }
            }
            className={`
                bg-white
                overflow-hidden

                ${
                    isDesktop
                        ? `
                            relative
                            z-20
                            shrink-0
                            self-stretch
                            h-auto
                            border-l
                            border-[#D8E2E8]
                            shadow-[-12px_0_30px_rgba(47,65,109,0.08)]
                            transition-[width]
                            duration-500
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
            {isDesktop ? (
                isOpen ? (
                    <DesktopExpandedPanel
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
                            providers.length
                        }
                        servicesCount={
                            services.length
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
    isServiceSectionOpen,
    setIsServiceSectionOpen,
}) => (
    <div
        className="
            h-full
            w-full
            flex
            flex-col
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

                        <h2
                            className="
                                text-[13px]
                                font-extrabold
                                text-[#2F416D]
                            "
                        >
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
                        {providers.length} nhà cung cấp
                        {" · "}
                        {services.length} dịch vụ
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
                            providers.length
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
                            services.length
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
                        shrink-0
                        rounded-lg
                        border
                        border-[#DCE5EA]
                        bg-[#F8FAFB]
                        px-2
                        py-1
                        text-[9px]
                        font-extrabold
                        text-[#587C8D]
                    "
                >
                    {radiusKm}km ·{" "}
                    {priceLabel}
                </span>
            </div>
        </div>

        <ResultBody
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
                                  ? `${providers.length} nhà cung cấp · ${services.length} dịch vụ`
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
                w-full
                flex
                flex-col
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
                        <p
                            className="
                                text-[11px]
                                font-extrabold
                                text-[#2F416D]
                            "
                        >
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
                            {providers.length} nhà cung cấp
                            {" · "}
                            {services.length} dịch vụ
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
                            providers.length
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
                            services.length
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
    hasSearched,
    isSearching,
    activeTab,
    providers,
    services,
    selectedItem,
    onSelectCard,
    isServiceSectionOpen,
    setIsServiceSectionOpen,
}) => (
    <div
        className="
            flex-1
            min-h-0
            overflow-y-auto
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
                        grid-cols-1
                        gap-2.5
                    "
                >
                    {providers.map(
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
                                onSelect={
                                    onSelectCard
                                }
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
    </div>
);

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
            text-[10px]
            font-extrabold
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
    const priceMin =
        Number(
            provider.priceMin ??
                provider.minPrice ??
                0
        );

    const rating =
        Number(
            provider.rating ??
                provider.ratingAvg ??
                0
        );

    const distance =
        Number(
            provider.distance ??
                provider.distanceKm ??
                0
        );

    return (
        <button
            type="button"
            onClick={() =>
                onSelect?.(
                    provider
                )
            }
            className={`
                w-full
                text-left
                rounded-2xl
                border
                bg-white
                p-3
                transition-all
                duration-200

                ${
                    isSelected
                        ? "border-[#2F416D] ring-2 ring-[#2F416D]/10 shadow-[0_8px_22px_rgba(47,65,109,0.10)]"
                        : "border-[#E1E8EC] hover:border-[#AFC2CC] hover:shadow-sm"
                }
            `}
        >
            <div
                className="
                    flex
                    gap-3
                "
            >
                <div className="relative shrink-0">
                    <img
                        src={
                            provider.avatar ||
                            provider.avatarUrl ||
                            DEFAULT_AVATAR
                        }
                        alt={
                            provider.name ||
                            provider.shopName ||
                            "Nhà cung cấp"
                        }
                        className="
                            h-12
                            w-12
                            rounded-2xl
                            object-cover
                            border
                            border-[#DCE5EA]
                        "
                        onError={(
                            event
                        ) => {
                            event.currentTarget.src =
                                DEFAULT_AVATAR;
                        }}
                    />

                    <span
                        className={`
                            absolute
                            -right-1
                            -bottom-1
                            h-3
                            w-3
                            rounded-full
                            border-2
                            border-white

                            ${
                                provider.isOpen
                                    ? "bg-[#22C55E]"
                                    : "bg-[#94A3B8]"
                            }
                        `}
                    />
                </div>

                <div
                    className="
                        min-w-0
                        flex-1
                    "
                >
                    <div
                        className="
                            flex
                            items-center
                            gap-1.5
                        "
                    >
                        <h4
                            className="
                                truncate
                                text-[12px]
                                font-extrabold
                                text-[#2F416D]
                            "
                        >
                            {provider.name ||
                                provider.shopName ||
                                "Nhà cung cấp"}
                        </h4>

                        {provider.verified && (
                            <CheckCircle2
                                size={12}
                                className="
                                    shrink-0
                                    text-emerald-500
                                "
                            />
                        )}
                    </div>

                    <p
                        className="
                            mt-1
                            flex
                            items-center
                            gap-1
                            truncate
                            text-[10px]
                            font-medium
                            text-[#7B909C]
                        "
                    >
                        <MapPin
                            size={10}
                            className="shrink-0"
                        />

                        {provider.address ||
                            "Nhà cung cấp dịch vụ"}
                    </p>

                    <div
                        className="
                            mt-2
                            flex
                            flex-wrap
                            items-center
                            gap-x-2
                            gap-y-1
                            text-[10px]
                            font-bold
                            text-[#587C8D]
                        "
                    >
                        <span>
                            {distance.toFixed(
                                2
                            )}{" "}
                            km
                        </span>

                        <span>•</span>

                        <span
                            className="
                                flex
                                items-center
                                gap-0.5
                                text-amber-500
                            "
                        >
                            <Star
                                size={10}
                                className="fill-current"
                            />

                            {rating.toFixed(
                                1
                            )}
                        </span>

                        <span>•</span>

                        <span
                            className={
                                provider.isOpen
                                    ? "text-emerald-600"
                                    : "text-slate-500"
                            }
                        >
                            {provider.isOpen
                                ? "Đang hoạt động"
                                : "Đóng cửa"}
                        </span>
                    </div>
                </div>
            </div>

            <div
                className="
                    mt-2.5
                    flex
                    items-center
                    justify-between
                    gap-3
                    border-t
                    border-slate-100
                    pt-2.5
                "
            >
                <span
                    className="
                        text-[9px]
                        font-semibold
                        text-[#94A3B8]
                    "
                >
                    {Number(
                        provider.serviceCount ||
                            provider.services
                                ?.length ||
                            0
                    )}{" "}
                    dịch vụ
                </span>

                <span
                    className="
                        text-[11px]
                        font-extrabold
                        text-[#2F416D]
                    "
                >
                    {priceMin > 0
                        ? `Từ ${priceMin.toLocaleString(
                              "vi-VN"
                          )}đ`
                        : "Liên hệ"}
                </span>
            </div>
        </button>
    );
};

// =========================================================
// SERVICE SECTION - CÓ NÚT MŨI TÊN THU GỌN
// =========================================================

const ServiceSection = ({
    services,
    isOpen,
    onToggle,
}) => (
    <section
        className="
            w-full
            overflow-hidden
            rounded-2xl
            border
            border-[#E1E8EC]
            bg-white
            shadow-sm
        "
    >
        <button
            type="button"
            onClick={onToggle}
            className="
                w-full
                flex
                items-center
                justify-between
                gap-3
                px-3
                py-3
                text-left
                transition
                hover:bg-[#F8FAFB]
            "
            aria-expanded={
                isOpen
            }
        >
            <div
                className="
                    flex
                    items-center
                    gap-2.5
                    min-w-0
                "
            >
                <div
                    className="
                        flex
                        h-8
                        w-8
                        shrink-0
                        items-center
                        justify-center
                        rounded-xl
                        bg-[#EEF3F5]
                        text-[#2F416D]
                    "
                >
                    <Briefcase
                        size={14}
                    />
                </div>

                <div className="min-w-0">
                    <h3
                        className="
                            text-[12px]
                            font-extrabold
                            text-[#2F416D]
                        "
                    >
                        Dịch vụ gần bạn
                    </h3>

                    <p
                        className="
                            mt-0.5
                            text-[9px]
                            font-semibold
                            text-[#7B909C]
                        "
                    >
                        {services.length} dịch vụ phù hợp
                    </p>
                </div>
            </div>

            <div
                className="
                    flex
                    h-8
                    w-8
                    shrink-0
                    items-center
                    justify-center
                    rounded-xl
                    border
                    border-[#DCE5EA]
                    bg-[#F8FAFB]
                    text-[#587C8D]
                "
            >
                {isOpen ? (
                    <ChevronUp
                        size={15}
                    />
                ) : (
                    <ChevronDown
                        size={15}
                    />
                )}
            </div>
        </button>

        <div
            className={`
                grid
                transition-all
                duration-300
                ease-out

                ${
                    isOpen
                        ? "grid-rows-[1fr] opacity-100"
                        : "grid-rows-[0fr] opacity-0"
                }
            `}
        >
            <div
                className="
                    min-h-0
                    overflow-hidden
                "
            >
                <div
                    className="
                        border-t
                        border-[#EEF2F4]
                        bg-[#F8FAFB]
                        p-2.5
                    "
                >
                    <div
                        className="
                            grid
                            grid-cols-1
                            gap-2
                        "
                    >
                        {services.map(
                            (
                                service,
                                index
                            ) => (
                                <ServiceCard
                                    key={`${service.providerId || "provider"}-${service.serviceId || "service"}-${service.packageId || "package"}-${index}`}
                                    item={
                                        service
                                    }
                                />
                            )
                        )}
                    </div>
                </div>
            </div>
        </div>
    </section>
);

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
