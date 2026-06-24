import {
    Briefcase,
    CheckCircle2,
    Compass,
    MapPin,
    Maximize2,
    Minimize2,
    Search,
    Star,
    User,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import ServiceCard from "./card/ServiceCard";

const DEFAULT_AVATAR = "https://cdn-icons-png.flaticon.com/512/149/149071.png";

const HIDDEN = 0;
const COLLAPSED = 68;

const getSnaps = () => {
    const h = window.innerHeight;
    return {
        hidden: HIDDEN,
        collapsed: COLLAPSED,
        half: h * 0.48,
        expanded: h * 0.82,
    };
};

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
    const [activeTab, setActiveTab] = useState("providers");
    const [sheetState, setSheetState] = useState("collapsed");
    const [sheetHeight, setSheetHeight] = useState(COLLAPSED);
    const [isFullscreen, setIsFullscreen] = useState(false);

    const isDragging = useRef(false);
    const dragStartY = useRef(0);
    const dragStartH = useRef(0);
    const dragStartTime = useRef(0);

    useEffect(() => {
        if (hasSearched && !isSearching) {
            setIsFullscreen(false);
            setSheetState("half");

            if (providers.length > 0) {
                setActiveTab("providers");
            } else if (services.length > 0) {
                setActiveTab("services");
            }
        }
    }, [hasSearched, isSearching, providers.length, services.length]);

    useEffect(() => {
        if (isSearching && sheetState !== "hidden") {
            setIsFullscreen(false);
            setSheetState("collapsed");
        }
    }, [isSearching]);

    useEffect(() => {
        if (isDragging.current || isFullscreen) return;
        const snaps = getSnaps();
        setSheetHeight(snaps[sheetState] ?? HIDDEN);
    }, [sheetState, isFullscreen]);

    const fullscreenHeight = window.innerHeight - headerHeight;
    const currentHeight = isFullscreen ? fullscreenHeight : sheetHeight;

    const priceLabel =
        priceRange === "low"
            ? "Dưới 150k"
            : priceRange === "mid"
            ? "150k–300k"
            : priceRange === "high"
            ? "Trên 300k"
            : "Mọi giá";

    const onPointerDown = (e) => {
        if (isFullscreen) return;
        isDragging.current = true;
        dragStartY.current = e.clientY;
        dragStartH.current = sheetHeight;
        dragStartTime.current = Date.now();
        e.currentTarget.setPointerCapture(e.pointerId);
    };

    const onPointerMove = (e) => {
        if (!isDragging.current) return;
        const delta = dragStartH.current - (e.clientY - dragStartY.current);
        const snaps = getSnaps();
        setSheetHeight(Math.max(COLLAPSED, Math.min(snaps.expanded, delta)));
    };

    const onPointerUp = (e) => {
        if (!isDragging.current) return;

        isDragging.current = false;
        e.currentTarget.releasePointerCapture(e.pointerId);

        const delta = e.clientY - dragStartY.current;
        const duration = Date.now() - dragStartTime.current;

        if (Math.abs(delta) < 8 && duration < 220) {
            if (!hasSearched) return;

            setSheetState((s) =>
                s === "collapsed"
                    ? "half"
                    : s === "half"
                    ? "expanded"
                    : "collapsed"
            );
            return;
        }

        const snaps = getSnaps();
        const candidates = hasSearched
            ? ["collapsed", "half", "expanded"]
            : ["collapsed"];

        const nearest = candidates.reduce((best, key) =>
            Math.abs(sheetHeight - snaps[key]) <
            Math.abs(sheetHeight - snaps[best])
                ? key
                : best
        );

        setSheetState(nearest);
    };

    const handleFullscreen = (e) => {
        e.stopPropagation();
        setIsFullscreen(true);
        setSheetHeight(fullscreenHeight);
    };

    const handleExitFullscreen = (e) => {
        e.stopPropagation();
        setIsFullscreen(false);
        setSheetHeight(getSnaps().half);
        setSheetState("half");
    };

    return (
        <div
            style={{
                height: currentHeight,
                top: isFullscreen ? headerHeight : "auto",
            }}
            className={`
                ${isFullscreen ? "fixed" : "absolute"}
                bottom-0 left-0 right-0 bg-white rounded-t-3xl
                shadow-[0_-6px_24px_rgba(0,0,0,0.10)]
                border-t border-[#CBD9E6] z-20 flex flex-col overflow-hidden
                ${isDragging.current ? "" : "transition-[height] duration-300 ease-out"}
            `}
        >
            <div
                onPointerDown={onPointerDown}
                onPointerMove={onPointerMove}
                onPointerUp={onPointerUp}
                className={`relative w-full px-3 py-2.5 flex items-center justify-end border-b border-slate-100 shrink-0 select-none group touch-none ${
                    isFullscreen
                        ? "cursor-default"
                        : "cursor-row-resize hover:bg-slate-50"
                } rounded-t-3xl`}
            >
                <div className="absolute left-1/2 -translate-x-1/2 flex flex-col items-center gap-1 pointer-events-none">
                    {!isFullscreen && (
                        <div className="w-10 h-1 bg-slate-200 group-hover:bg-[#587C8D] rounded-full transition-colors" />
                    )}

                    <span className="text-[12px] font-semibold text-[#587C8D]">
                        {isSearching
                            ? "Đang quét..."
                            : isFullscreen
                            ? "Toàn màn hình"
                            : sheetState === "collapsed"
                            ? "Xem kết quả"
                            : sheetState === "half"
                            ? "Kéo để mở rộng"
                            : "Kéo xuống thu nhỏ"}
                    </span>
                </div>

                {isFullscreen ? (
                    <button
                        type="button"
                        onPointerDown={(e) => e.stopPropagation()}
                        onClick={handleExitFullscreen}
                        title="Thu nhỏ lại"
                        className="p-1.5 rounded-xl text-[#587C8D] hover:bg-[#CBD9E6]/50 hover:text-[#2F416D] transition-all"
                    >
                        <Minimize2 size={16} />
                    </button>
                ) : (
                    <button
                        type="button"
                        onPointerDown={(e) => e.stopPropagation()}
                        onClick={handleFullscreen}
                        title="Mở toàn màn hình"
                        className="p-1.5 rounded-xl text-[#587C8D] hover:bg-[#CBD9E6]/50 hover:text-[#2F416D] transition-all"
                    >
                        <Maximize2 size={16} />
                    </button>
                )}
            </div>

            <div className="px-4 py-2.5 bg-[#F5EFEB]/40 border-b border-[#CBD9E6] flex items-center justify-between shrink-0 gap-3 flex-wrap">
                <div className="flex items-center gap-2">
                    <TabButton
                        active={activeTab === "providers"}
                        icon={User}
                        label="Nhà Cung Cấp"
                        count={providers.length}
                        onClick={() => setActiveTab("providers")}
                    />

                    <TabButton
                        active={activeTab === "services"}
                        icon={Briefcase}
                        label="Dịch Vụ"
                        count={services.length}
                        onClick={() => setActiveTab("services")}
                    />
                </div>

                <span className="text-[10px] font-bold text-[#587C8D] bg-white px-2.5 py-1 rounded-lg border border-[#CBD9E6]">
                    {radiusKm}km · {priceLabel}
                </span>
            </div>

            <div className="flex-1 overflow-y-auto px-4 py-4 bg-slate-50/50">
                {!hasSearched ? (
                    <StartState />
                ) : isSearching ? (
                    <LoadingState />
                ) : activeTab === "providers" ? (
                    providers.length === 0 ? (
                        <EmptyState />
                    ) : (
                        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4 w-full max-w-6xl">
                            {providers.map((p) => (
                                <ProviderCard
                                    key={p.id || p.providerId}
                                    provider={p}
                                    isSelected={
                                        selectedItem?.id === p.id ||
                                        selectedItem?.providerId === p.providerId
                                    }
                                    onSelect={onSelectCard}
                                />
                            ))}
                        </div>
                    )
                ) : services.length === 0 ? (
                    <EmptyState message="Chưa có dịch vụ phù hợp với bộ lọc." />
                ) : (
                    <ServiceSection services={services} />
                )}
            </div>
        </div>
    );
}

const TabButton = ({ active, icon: Icon, label, count, onClick }) => (
    <button
        type="button"
        onClick={onClick}
        className={`px-3 py-2.5 rounded-xl text-xs font-extrabold flex items-center gap-1.5 transition-all ${
            active
                ? "bg-[#2F416D] text-white shadow-md"
                : "bg-white text-[#587C8D] border border-[#CBD9E6] hover:bg-[#CBD9E6]/30"
        }`}
    >
        <Icon size={12} />
        {label}
        <span className="ml-0.5 text-[10px] opacity-80">({count})</span>
    </button>
);

const ProviderCard = ({ provider, isSelected, onSelect }) => {
    const priceMin = Number(provider.priceMin ?? provider.minPrice ?? 0);
    const rating = Number(provider.rating ?? provider.ratingAvg ?? 0);
    const distance = Number(provider.distance ?? provider.distanceKm ?? 0);

    return (
        <div
            onClick={() => onSelect?.(provider)}
            className={`bg-white border rounded-2xl p-4 cursor-pointer transition-all duration-300 flex flex-col justify-between min-h-[130px] ${
                isSelected
                    ? "border-[#2F416D] ring-2 ring-[#2F416D]/10 shadow-md"
                    : "border-[#CBD9E6] shadow-sm hover:border-[#587C8D] hover:shadow"
            }`}
        >
            <div className="flex gap-3">
                <img
                    src={provider.avatar || provider.avatarUrl || DEFAULT_AVATAR}
                    alt={provider.name || provider.shopName || "Nhà cung cấp"}
                    className="w-12 h-12 rounded-full object-cover border-2 border-[#CBD9E6] shrink-0"
                    onError={(e) => {
                        e.currentTarget.src = DEFAULT_AVATAR;
                    }}
                />

                <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-1.5">
                        <h4 className="font-extrabold text-sm text-[#2F416D] truncate">
                            {provider.name || provider.shopName || "Nhà cung cấp"}
                        </h4>

                        {provider.verified && (
                            <CheckCircle2
                                size={12}
                                className="text-emerald-500 shrink-0"
                            />
                        )}
                    </div>

                    <p className="text-[10px] text-gray-400 font-bold mt-0.5">
                        {provider.isOpen ? "Đang mở cửa" : "Đang đóng cửa"}
                    </p>

                    <p className="text-[11px] text-[#587C8D] truncate mt-1 flex items-center gap-1">
                        <MapPin size={10} className="shrink-0" />
                        {provider.address || "Nhà cung cấp dịch vụ"}
                    </p>
                </div>
            </div>

            <div className="flex items-center justify-between pt-2.5 mt-2.5 border-t border-slate-100">
                <span className="text-xs font-bold text-[#587C8D]">
                    Cách{" "}
                    <span className="text-[#2F416D]">
                        {distance.toFixed(2)} km
                    </span>
                </span>

                <div className="flex items-center gap-3">
                    <span className="flex items-center gap-0.5 text-amber-500 text-xs font-bold">
                        <Star size={11} className="fill-current" />
                        {rating.toFixed(1)}
                    </span>

                    <span className="text-xs font-extrabold text-[#2F416D]">
                        Từ {priceMin.toLocaleString("vi-VN")}đ
                    </span>
                </div>
            </div>
        </div>
    );
};

const ServiceSection = ({ services }) => (
    <section className="w-full bg-white rounded-2xl shadow-sm border border-sky/20 p-4 mb-6">
        <div className="flex items-center gap-2 border-b border-sky/20 pb-3 mb-4">
            <h3 className="text-base font-bold text-[#2F416D]">
                Dịch vụ gần bạn
            </h3>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-2">
            {services.map((s, index) => (
                <ServiceCard
                    key={`${s.providerId || "provider"}-${s.serviceId || "service"}-${s.packageId || "package"}-${index}`}
                    item={s}
                />
            ))}
        </div>
    </section>
);

const StartState = () => (
    <div className="h-full flex flex-col items-center justify-center text-center py-10 text-[#587C8D]">
        <div className="p-4 bg-[#F5EFEB] rounded-full mb-3">
            <Compass
                size={32}
                className="text-[#2F416D] animate-[spin_6s_linear_infinite]"
            />
        </div>

        <p className="text-xs font-extrabold text-[#2F416D] mb-1">
            Bắt đầu tìm kiếm dịch vụ
        </p>

        <p className="text-[11px] text-[#587C8D] max-w-xs leading-relaxed">
            Chọn bộ lọc và nhấn{" "}
            <strong className="text-[#2F416D]">Tìm kiếm</strong> để tìm dịch vụ
            gần bạn.
        </p>
    </div>
);

const LoadingState = () => (
    <div className="h-full flex flex-col items-center justify-center gap-3 text-[#587C8D]">
        <div className="w-10 h-10 border-4 border-[#2F416D] border-t-transparent rounded-full animate-spin" />
        <p className="text-xs font-bold">Đang quét radar...</p>
    </div>
);

const EmptyState = ({ message = "Không tìm thấy kết quả phù hợp." }) => (
    <div className="h-full flex flex-col items-center justify-center text-center py-12 text-[#587C8D]">
        <Search size={30} className="opacity-40 mb-2" />
        <p className="text-xs font-bold">{message}</p>
        <p className="text-[10px] mt-1 text-gray-400">
            Thử mở rộng bán kính hoặc thay đổi bộ lọc.
        </p>
    </div>
);
