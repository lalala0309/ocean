import { useEffect, useRef, useState } from "react";
import {
    Star, MapPin, Search, User, Briefcase,
    Sparkles, CheckCircle2, ChevronDown, ChevronUp,
    Maximize2, Minimize2, Compass
} from "lucide-react";

// ─── ServiceCard ──────────────────────────────────────────────────────────────
const ServiceCard = ({ item, onSelect }) => (
    <div
        onClick={() => onSelect?.(item)}
        className="w-full bg-white border border-[#CBD9E6] rounded-xl overflow-hidden shadow-sm hover:shadow-md hover:-translate-y-1 transition-all duration-300 cursor-pointer select-none relative group flex flex-col"
    >
        {item.oldPrice && (
            <div className="absolute top-0 right-0 bg-red-500 text-white font-bold text-[10px] px-2 py-0.5 rounded-bl-xl z-10">
                -{Math.round((1 - item.price / item.oldPrice) * 100)}%
            </div>
        )}
        <div className="w-full h-24 sm:h-28 overflow-hidden bg-slate-100 relative">
            <img
                src={item.image} alt={item.title}
                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
            />
            <span className="absolute bottom-1.5 left-1.5 bg-[#2F416D]/85 backdrop-blur-sm text-[#F5EFEB] text-[9px] font-semibold px-1.5 py-0.5 rounded">
                Dịch vụ
            </span>
        </div>
        <div className="p-2.5 flex flex-col flex-1 min-h-[110px] justify-between">
            <div>
                <h4 className="text-[#2F416D] font-bold text-xs line-clamp-2 leading-snug min-h-[32px]">
                    {item.title}
                </h4>
                <span className="text-[9px] font-semibold text-gray-400 block mt-1 truncate">
                    Đơn vị: {item.providerName}
                </span>
            </div>
            <div className="mt-2 pt-1.5 border-t border-slate-100 flex items-center justify-between">
                <span className="text-[#2F416D] font-extrabold text-xs sm:text-sm">
                    {item.price.toLocaleString("vi-VN")}đ
                </span>
                <div className="flex items-center gap-0.5 text-amber-500 text-[10px] font-bold">
                    <Star size={10} className="fill-current" /> {item.rating}
                </div>
            </div>
        </div>
    </div>
);

// ─── ServiceSection ───────────────────────────────────────────────────────────
const ServiceSection = ({ services, onSelect }) => (
    <section className="w-full bg-white rounded-2xl shadow-sm border border-sky/20 p-4 mb-6 animate-in fade-in slide-in-from-bottom-2 duration-300">
        <div className="flex items-center gap-2 border-b border-sky/20 pb-3 mb-4">
            <div className="p-1.5 bg-sky/20 rounded-xl text-navy">
                <Sparkles size={18} className="stroke-[2.5]" />
            </div>
            <h3 className="text-base font-extrabold text-[#2F416D] uppercase tracking-tight">
                Kết quả tìm kiếm
            </h3>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3">
            {services.map((s) => <ServiceCard key={s.id} item={s} onSelect={onSelect} />)}
        </div>
    </section>
);

// ─── Snap heights ─────────────────────────────────────────────────────────────
const HIDDEN = 0;
const COLLAPSED = 68;

const getSnaps = () => {
    const h = window.innerHeight;
    return { hidden: HIDDEN, collapsed: COLLAPSED, half: h * 0.48, expanded: h * 0.82 };
};

// ─── ServiceSheet ─────────────────────────────────────────────────────────────
export default function ServiceSheet({
    hasSearched,
    isSearching,
    providers = [],
    services = [],
    selectedItem,
    radiusKm,
    priceRange,
    onSelectCard,
    // headerHeight: chiều cao header tính bằng px, để sheet fullscreen chừa đúng khoảng
    headerHeight = 72,
}) {
    const [activeTab, setActiveTab] = useState("providers");
    const [sheetState, setSheetState] = useState("collapsed"); // "hidden" | "collapsed" | "half" | "expanded"
    const [sheetHeight, setSheetHeight] = useState(COLLAPSED);
    const [isFullscreen, setIsFullscreen] = useState(false);

    const isDragging = useRef(false);
    const dragStartY = useRef(0);
    const dragStartH = useRef(0);
    const dragStartTime = useRef(0);

    // Khi tìm xong → kéo lên half, thoát fullscreen nếu đang bật
    useEffect(() => {
        if (hasSearched && !isSearching) {
            setIsFullscreen(false);
            setSheetState("half");
        }
    }, [hasSearched, isSearching]);

    // Đang tìm → thu collapsed
    useEffect(() => {
        if (isSearching && sheetState !== "hidden") {
            setIsFullscreen(false);
            setSheetState("collapsed");
        }
    }, [isSearching]);

    // Đồng bộ height theo state (khi không fullscreen, không drag)
    useEffect(() => {
        if (isDragging.current || isFullscreen) return;
        const snaps = getSnaps();
        setSheetHeight(snaps[sheetState] ?? HIDDEN);
    }, [sheetState, isFullscreen]);

    // Fullscreen: chiều cao = toàn bộ viewport trừ header
    const fullscreenHeight = window.innerHeight - headerHeight;

    // ── Drag handlers ──
    const onPointerDown = (e) => {
        if (isFullscreen) return; // Không kéo khi đang fullscreen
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
            cycleState();
            return;
        }

        const snaps = getSnaps();
        const candidates = hasSearched ? ["collapsed", "half", "expanded"] : ["collapsed"];
        const nearest = candidates.reduce((best, key) =>
            Math.abs(sheetHeight - snaps[key]) < Math.abs(sheetHeight - snaps[best]) ? key : best
        );
        setSheetState(nearest);
    };

    const cycleState = () => {
        if (!hasSearched) return;
        setSheetState((s) => s === "collapsed" ? "half" : s === "half" ? "expanded" : "collapsed");
    };

    const handleCollapse = (e) => {
        e.stopPropagation();
        setIsFullscreen(false);
        setSheetState("collapsed");
    };

    const handleFullscreen = (e) => {
        e.stopPropagation();
        setIsFullscreen(true);
        // Cập nhật height ngay lập tức
        setSheetHeight(fullscreenHeight);
    };

    const handleExitFullscreen = (e) => {
        e.stopPropagation();
        setIsFullscreen(false);
        const snaps = getSnaps();
        setSheetHeight(snaps["half"]);
        setSheetState("half");
    };

    const priceLabel = priceRange === "low" ? "Dưới 150k"
        : priceRange === "mid" ? "150k–300k"
            : priceRange === "high" ? "Trên 300k"
                : "Mọi giá";

    const currentHeight = isFullscreen ? fullscreenHeight : sheetHeight;

    return (
        <div
            style={{
                height: currentHeight,
                top: isFullscreen ? headerHeight : "auto",
            }}
            className={`
    ${isFullscreen ? "fixed" : "absolute"}
    bottom-0 left-0 right-0 bg-white rounded-t-3xl shadow-[0_-6px_24px_rgba(0,0,0,0.10)] border-t border-[#CBD9E6] z-20 flex flex-col overflow-hidden
                ${isDragging.current ? "" : "transition-[height] duration-300 ease-out"}`}
        >
            {/* ── Handle bar ── */}
            <div
                onPointerDown={onPointerDown}
                onPointerMove={onPointerMove}
                onPointerUp={onPointerUp}
                className={`relative w-full px-3 py-2.5 flex items-center justify-end border-b border-slate-100 shrink-0 select-none group touch-none
        ${isFullscreen ? "cursor-default" : "cursor-row-resize hover:bg-slate-50"} rounded-t-3xl`}
            >

                {/* Thanh giữa + label */}
                <div className="absolute left-1/2 -translate-x-1/2 flex flex-col items-center gap-1 pointer-events-none">
                    {!isFullscreen && (
                        <div className="w-10 h-1 bg-slate-200 group-hover:bg-[#587C8D] rounded-full transition-colors" />
                    )}
                    <span className="text-[10px] font-semibold text-[#587C8D] uppercase">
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

                {/* Action buttons */}
                <div className="flex items-center gap-1">



                    {/* Fullscreen */}
                    {isFullscreen ? (
                        <button
                            onPointerDown={(e) => e.stopPropagation()}
                            onClick={handleExitFullscreen}
                            title="Thu nhỏ lại"
                            className="p-1.5 rounded-xl text-[#587C8D] hover:bg-[#CBD9E6]/50 hover:text-[#2F416D] transition-all"
                        >
                            <Minimize2 size={16} />
                        </button>
                    ) : (
                        <button
                            onPointerDown={(e) => e.stopPropagation()}
                            onClick={handleFullscreen}
                            title="Mở toàn màn hình"
                            className="p-1.5 rounded-xl text-[#587C8D] hover:bg-[#CBD9E6]/50 hover:text-[#2F416D] transition-all"
                        >
                            <Maximize2 size={16} />
                        </button>
                    )}
                </div>
            </div>

            {/* ── Tabs + Badge ── */}
            <div className="px-4 py-2.5 bg-[#F5EFEB]/40 border-b border-[#CBD9E6] flex items-center justify-between shrink-0 gap-3 flex-wrap">
                <div className="flex items-center gap-2">
                    {[
                        { key: "providers", icon: User, label: "Nhà Cung Cấp", count: providers.length },
                        { key: "services", icon: Briefcase, label: "Gói Dịch Vụ", count: services.length },
                    ].map(({ key, icon: Icon, label, count }) => (
                        <button
                            key={key}
                            onClick={() => {
                                setActiveTab(key);
                                if (sheetState === "collapsed" && !isFullscreen) setSheetState("half");
                            }}
                            className={`px-3 py-2.5 rounded-xl text-xs font-extrabold flex items-center gap-1.5 transition-all ${activeTab === key
                                ? "bg-[#2F416D] text-white shadow-md"
                                : "bg-white text-[#587C8D] border border-[#CBD9E6] hover:bg-[#CBD9E6]/30"
                                }`}
                        >
                            <Icon size={12} />
                            {label}
                        </button>
                    ))}
                </div>
                <span className="text-[10px] font-bold text-[#587C8D] bg-white px-2.5 py-1 rounded-lg border border-[#CBD9E6]">
                    {radiusKm}km · {priceLabel}
                </span>
            </div>


            {/* ── Content ── */}
            <div className="flex-1 overflow-y-auto px-4 py-4 bg-slate-50/50">
                {!hasSearched ? (
                    <div className="h-full flex flex-col items-center justify-center text-center py-10 text-[#587C8D]">
                        <div className="p-4 bg-[#F5EFEB] rounded-full mb-3">
                            <Compass size={32} className="text-[#2F416D] animate-[spin_6s_linear_infinite]" />
                        </div>
                        <p className="text-xs font-extrabold text-[#2F416D] mb-1">Bắt đầu tìm kiếm dịch vụ</p>
                        <p className="text-[11px] text-[#587C8D] max-w-xs leading-relaxed">
                            Chọn bộ lọc và nhấn <strong className="text-[#2F416D]">Tìm kiếm</strong> để tìm dịch vụ gần bạn.
                        </p>
                    </div>
                ) : isSearching ? (
                    <div className="h-full flex flex-col items-center justify-center gap-3 text-[#587C8D]">
                        <div className="w-10 h-10 border-4 border-[#2F416D] border-t-transparent rounded-full animate-spin" />
                        <p className="text-xs font-bold">Đang quét radar...</p>
                    </div>
                ) : activeTab === "providers" ? (
                    providers.length === 0 ? (
                        <EmptyState />
                    ) : (
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 max-w-5xl mx-auto">
                            {providers.map((p) => (
                                <ProviderCard
                                    key={p.id}
                                    provider={p}
                                    isSelected={selectedItem?.id === p.id}
                                    onSelect={onSelectCard}
                                />
                            ))}
                        </div>
                    )
                ) : (
                    services.length === 0 ? (
                        <EmptyState />
                    ) : (
                        <ServiceSection services={services} onSelect={onSelectCard} />
                    )
                )}
            </div>
        </div >
    );
}

// ─── ProviderCard ─────────────────────────────────────────────────────────────
const ProviderCard = ({ provider, isSelected, onSelect }) => (
    <div
        onClick={() => onSelect(provider)}
        className={`bg-white border rounded-2xl p-4 cursor-pointer transition-all duration-300 flex flex-col justify-between min-h-[130px] ${isSelected
            ? "border-[#2F416D] ring-2 ring-[#2F416D]/10 shadow-md"
            : "border-[#CBD9E6] shadow-sm hover:border-[#587C8D] hover:shadow"
            }`}
    >
        <div className="flex gap-3">
            <img
                src={provider.avatar} alt={provider.name}
                className="w-12 h-12 rounded-full object-cover border-2 border-[#CBD9E6] shrink-0"
            />
            <div className="flex-1 min-w-0">
                <div className="flex items-center gap-1.5">
                    <h4 className="font-extrabold text-sm text-[#2F416D] truncate">{provider.name}</h4>
                    {provider.verified && <CheckCircle2 size={12} className="text-emerald-500 shrink-0" />}
                </div>
                <p className="text-[10px] text-gray-400 font-bold mt-0.5 capitalize">
                    {{ cleaning: "Vệ sinh nhà cửa", beauty: "Làm đẹp / Makeup", pet: "Chăm sóc thú cưng", repair: "Sửa chữa gia dụng" }[provider.type] || provider.type}
                </p>
                <p className="text-[11px] text-[#587C8D] truncate mt-1 flex items-center gap-1">
                    <MapPin size={10} className="shrink-0" /> {provider.address}
                </p>
            </div>
        </div>
        <div className="flex items-center justify-between pt-2.5 mt-2.5 border-t border-slate-100">
            <span className="text-xs font-bold text-[#587C8D]">
                Cách <span className="text-[#2F416D]">{provider.distance} km</span>
            </span>
            <div className="flex items-center gap-3">
                <span className="flex items-center gap-0.5 text-amber-500 text-xs font-bold">
                    <Star size={11} className="fill-current" /> {provider.rating}
                </span>
                <span className="text-xs font-extrabold text-[#2F416D]">
                    Từ {provider.priceMin.toLocaleString("vi-VN")}đ
                </span>
            </div>
        </div>
    </div>
);

// ─── EmptyState ───────────────────────────────────────────────────────────────
const EmptyState = () => (
    <div className="h-full flex flex-col items-center justify-center text-center py-12 text-[#587C8D]">
        <Search size={30} className="opacity-40 mb-2" />
        <p className="text-xs font-bold">Không tìm thấy kết quả phù hợp.</p>
        <p className="text-[10px] mt-1 text-gray-400">Thử mở rộng bán kính hoặc thay đổi bộ lọc.</p>
    </div>
);