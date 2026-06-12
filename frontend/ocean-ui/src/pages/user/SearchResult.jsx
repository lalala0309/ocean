import {
    ArrowLeft,
    ArrowRight,
    Loader2,
    MapPin,
    Search,
    SlidersHorizontal,
    Star,
    X
} from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import {
    getAdminCategories,
    getProvidersByAdminCategory,
    searchServicesFull
} from "../../api/SearchApi";

// ─── Helpers ──────────────────────────────────────────────────────────────────

const BASE_URL = "http://localhost:8080";

const resolveUrl = (url) => {
    if (!url) return null;
    if (url.startsWith("http") || url.startsWith("blob:")) return url;
    return `${BASE_URL}${url}`;
};

const formatPrice = (price) => {
    if (!price && price !== 0) return null;
    return new Intl.NumberFormat("vi-VN", { style: "currency", currency: "VND" })
        .format(price)
        .replace("₫", "đ");
};

// ─── ServiceCard ──────────────────────────────────────────────────────────────
const ServiceCard = ({ item }) => {
    const navigate = useNavigate();

    return (
        <div
            onClick={() => navigate(`/user/service/${item.serviceId}`)}
            className="w-full bg-white border border-sky/30 rounded-md overflow-hidden shadow-sm hover:shadow-md hover:-translate-y-1 transition-all duration-300 cursor-pointer select-none relative group flex flex-col justify-between"
        >
            {/* Ảnh dịch vụ */}
            <div className="w-full h-24 sm:h-28 overflow-hidden bg-sky/20 relative">
                <img
                    src={resolveUrl(item.thumbnail) || "/placeholder-service.jpg"}
                    alt={item.serviceName}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    onError={(e) => { e.target.src = "/placeholder-service.jpg"; }}
                />
                {item.adminCategoryName && (
                    <span className="absolute bottom-1.5 left-1.5 bg-navy/85 backdrop-blur-sm text-beige text-[9px] sm:text-[10px] font-semibold px-1.5 py-0.5 rounded-md">
                        {item.adminCategoryName}
                    </span>
                )}
            </div>

            <div className="p-2 sm:p-3 flex flex-col justify-between flex-1 min-h-[150px] sm:min-h-[175px]">
                <div>
                    {/* Provider info */}
                    <div className="flex items-center gap-1 mb-1.5 pb-1.5 border-b border-sky/10">
                        <img
                            src={resolveUrl(item.providerAvatar) || "/avatar-icon.svg"}
                            alt={item.providerName}
                            className="w-6 h-6 sm:w-9 sm:h-9 rounded-full object-cover border border-sky/30"
                            onError={(e) => { e.target.src = "/placeholder-avatar.jpg"; }}
                        />
                        <span className="text-[10px] sm:text-[12px] font-bold text-teal truncate flex-1 leading-tight">
                            {item.providerName}
                        </span>

                    </div>

                    {/* Tên dịch vụ */}
                    <h4 className="text-navy font-bold text-[11px] sm:text-xs line-clamp-2 group-hover:text-teal transition-colors min-h-[32px] sm:min-h-[36px] leading-tight">
                        {item.serviceName}
                    </h4>

                    {/* Địa điểm */}
                    {(item.ward || item.province) && (
                        <div className="flex items-center gap-0.5 text-teal/80 text-[10px] sm:text-[11px] mt-1">
                            <MapPin size={10} className="shrink-0 text-teal" />
                            <span className="truncate">
                                {[item.ward, item.province].filter(Boolean).join(", ")}
                            </span>
                        </div>
                    )}
                </div>

                {/* Rating & price */}
                <div className="mt-2 pt-1 border-t border-sky/15">
                    <div className="flex items-center gap-1 text-[10px] sm:text-[11px] text-navy/70">
                        <div className="flex items-center text-amber-500">

                            <span className="font-bold ml-0.5">
                                {item.ratingAvg ? item.ratingAvg.toFixed(1) : ""}
                            </span>
                        </div>
                        {item.ratingCount > 0 && (
                            <span className="truncate">• {item.ratingCount} đánh giá</span>
                        )}
                        {item.distanceKm && (
                            <span className="truncate ml-auto text-teal/70">
                                {item.distanceKm.toFixed(1)} km
                            </span>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
};

// ─── ProviderSliderCard ───────────────────────────────────────────────────────
const ProviderSliderCard = ({ provider, onClick }) => (
    <div
        onClick={onClick}
        className="flex flex-col items-center p-3 rounded-xl border border-sky/10 bg-gray-50/40 hover:bg-white hover:border-teal/40 hover:shadow-sm transition-all duration-300 cursor-pointer text-center min-w-[100px] sm:min-w-[130px] max-w-[130px] shrink-0 group select-none"
    >
        <div className="relative">
            <img
                src={resolveUrl(provider.avatarUrl) || "/placeholder-avatar.jpg"}
                alt={provider.shopName}
                className="w-12 h-12 sm:w-14 sm:h-14 rounded-full object-cover border-2 border-white shadow-sm group-hover:scale-105 transition-transform duration-300"
                onError={(e) => { e.target.src = "/placeholder-avatar.jpg"; }}
            />
        </div>
        <h3 className="text-[11px] sm:text-xs font-bold text-navy mt-2 line-clamp-1 group-hover:text-teal transition-colors w-full">
            {provider.shopName}
        </h3>
        {provider.isOpen !== undefined && (
            <span className={`text-[9px] sm:text-[10px] px-2 py-0.5 rounded-full font-medium mt-1 shrink-0 ${
                provider.isOpen ? "bg-emerald-50 text-emerald-600" : "bg-gray-100 text-gray-400"
            }`}>
                {provider.isOpen ? "Đang mở" : "Đã đóng"}
            </span>
        )}
    </div>
);

// ─── ProviderGridCard ─────────────────────────────────────────────────────────
const ProviderGridCard = ({ provider, onClick }) => (
    <div
        onClick={onClick}
        className="flex flex-col items-center p-3 sm:p-4 rounded-xl border border-sky/20 bg-gray-50/40 hover:bg-white hover:border-teal/50 hover:shadow-md transition-all duration-300 cursor-pointer text-center group select-none"
    >
        <div className="relative">
            <img
                src={resolveUrl(provider.avatarUrl) || "/placeholder-avatar.jpg"}
                alt={provider.shopName}
                className="w-14 h-14 sm:w-16 sm:h-16 rounded-full object-cover border-2 border-sky/10 shadow-sm group-hover:scale-105 transition-transform duration-300"
                onError={(e) => { e.target.src = "/placeholder-avatar.jpg"; }}
            />
        </div>
        <h3 className="text-xs font-extrabold text-navy mt-2 sm:mt-3 line-clamp-2 group-hover:text-teal transition-colors w-full h-8 flex items-center justify-center leading-tight">
            {provider.shopName}
        </h3>
        {provider.ratingAvg > 0 && (
            <div className="flex items-center gap-0.5 mt-1">
                <Star size={10} className="fill-amber-400 stroke-amber-400" />
                <span className="text-[10px] font-bold text-amber-600">
                    {provider.ratingAvg.toFixed(1)}
                </span>
                <span className="text-[10px] text-gray-400">({provider.ratingCount})</span>
            </div>
        )}
        <span className={`text-[10px] px-2.5 py-0.5 rounded-full font-bold mt-1.5 sm:mt-2 ${
            provider.isOpen ? "bg-emerald-50 text-emerald-600" : "bg-gray-100 text-gray-400"
        }`}>
            {provider.isOpen ? "Đang mở cửa" : "Đã đóng cửa"}
        </span>
    </div>
);

// ─── SearchPage ───────────────────────────────────────────────────────────────
export default function SearchPage() {
    const [searchParams, setSearchParams] = useSearchParams();
    const queryParam = searchParams.get("q") || "";
    const categoryParam = searchParams.get("cat") || "";
    const navigate = useNavigate();

    // ── State ──
    const [services, setServices]               = useState([]);
    const [providers, setProviders]             = useState([]);
    const [adminCategories, setAdminCategories] = useState([]);
    const [totalElements, setTotalElements]     = useState(0);

    const [sortBy, setSortBy]                       = useState("popular");
    const [selectedCategoryId, setSelectedCategoryId] = useState(categoryParam || "");
    const [showAllProviders, setShowAllProviders]   = useState(false);

    const [loadingServices, setLoadingServices] = useState(false);
    const [loadingProviders, setLoadingProviders] = useState(false);
    const [errorServices, setErrorServices]     = useState(null);

    // ── Load admin categories một lần ──
    useEffect(() => {
        getAdminCategories()
            .then(setAdminCategories)
            .catch(() => {});
    }, []);

    const parentCategories = useMemo(() => {
    return adminCategories.filter(cat => cat.parentId === null);
}, [adminCategories]);

    // ── Load providers khi đổi category ──
    useEffect(() => {
        if (!selectedCategoryId) {
            setProviders([]);
            return;
        }
        setLoadingProviders(true);
        getProvidersByAdminCategory(selectedCategoryId)
            .then(setProviders)
            .catch(() => setProviders([]))
            .finally(() => setLoadingProviders(false));
    }, [selectedCategoryId]);

    // ── Load services khi keyword hoặc category thay đổi ──
    const fetchServices = useCallback(async () => {
        setLoadingServices(true);
        setErrorServices(null);
        try {
            const providerIds = providers.map(p => p.profileId);
            const result = await searchServicesFull({
                keyword: queryParam,
                adminCategoryId: selectedCategoryId || null,
                providerIds: selectedCategoryId ? providerIds : [],
                page: 0,
                size: 40,
            });

            // result là Page<ServiceResponseDTO> — lấy content
            const content = result.content ?? result ?? [];
            setServices(content);
            setTotalElements(result.totalElements ?? content.length);
        } catch (err) {
            setErrorServices("Không thể tải dịch vụ. Vui lòng thử lại.");
            setServices([]);
        } finally {
            setLoadingServices(false);
        }
    }, [queryParam, selectedCategoryId, providers]);

    useEffect(() => {
        fetchServices();
    }, [fetchServices]);

    // ── Sort phía client ──
    const sortedServices = useMemo(() => {
        const list = [...services];
        if (sortBy === "rating") {
            list.sort((a, b) => (b.ratingAvg ?? 0) - (a.ratingAvg ?? 0));
        } else if (sortBy === "distance") {
            list.sort((a, b) => (a.distanceKm ?? 999) - (b.distanceKm ?? 999));
        }
        // "popular" giữ thứ tự server trả về
        return list;
    }, [services, sortBy]);

    const handleClearSearch = () => {
        setSortBy("popular");
        setSelectedCategoryId("");
        setSearchParams({});
    };

    const handleCategoryChange = (catId) => {
        setSelectedCategoryId(catId);
        const newParams = {};
        if (queryParam) newParams.q = queryParam;
        if (catId) newParams.cat = catId;
        setSearchParams(newParams);
    };

    // ── Skeleton loader ──
    const SkeletonCard = () => (
        <div className="w-full bg-white border border-sky/20 rounded-xl overflow-hidden animate-pulse">
            <div className="w-full h-24 sm:h-28 bg-sky/10" />
            <div className="p-2 sm:p-3 space-y-2">
                <div className="h-3 bg-sky/10 rounded w-3/4" />
                <div className="h-3 bg-sky/10 rounded w-full" />
                <div className="h-3 bg-sky/10 rounded w-1/2" />
            </div>
        </div>
    );

    return (
        <div className="min-h-screen bg-gray-50/60 pb-12 text-navy">
            <main className="max-w-8xl mx-auto px-4 sm:px-6 xl:px-20 pt-4">

                {/* ── Tag từ khóa tìm kiếm ── */}
                {queryParam && (
                    <div className="flex flex-wrap items-center gap-2 mb-3">
                        <span className="text-xs text-gray-400 font-medium">Đang tìm:</span>
                        <div className="flex items-center gap-1.5 px-3 py-1.5 bg-teal/10 border border-teal/30 rounded-full">
                            <Search size={12} className="text-teal shrink-0" />
                            <span className="text-xs font-bold text-teal">{queryParam}</span>
                            <button
                                onClick={handleClearSearch}
                                className="ml-1 text-teal/50 hover:text-teal transition-colors"
                            >
                                <X size={12} />
                            </button>
                        </div>
                        {!loadingServices && (
                            <span className="text-xs text-gray-400">
                                — <span className="font-semibold text-navy">{totalElements}</span> dịch vụ được tìm thấy
                            </span>
                        )}
                    </div>
                )}

                {/* ── Bộ lọc danh mục admin ── */}
                {adminCategories.length > 0 && (
                   <div className="flex flex-wrap items-center gap-2 mb-3 pb-1">
                        <button
                            onClick={() => handleCategoryChange("")}
                            className={`shrink-0 px-3 py-1.5 rounded-full text-xs font-bold border transition-all ${
                                !selectedCategoryId
                                    ? "bg-teal text-white border-teal shadow-sm"
                                    : "bg-white text-gray-500 border-sky/30 hover:border-teal/50 hover:text-teal"
                            }`}
                        >
                            Tất cả
                        </button>
                     {parentCategories.map(cat => (
                            <button
                                key={cat.categoryId}
                                onClick={() => handleCategoryChange(cat.categoryId)}
                                className={`shrink-0 px-3 py-1.5 rounded-full text-xs font-bold border transition-all ${
                                    selectedCategoryId === cat.categoryId
                                        ? "bg-teal text-white border-teal shadow-sm"
                                        : "bg-white text-gray-500 border-sky/30 hover:border-teal/50 hover:text-teal"
                                }`}
                            >
                                {cat.name}
                            </button>
                        ))}
                    </div>
                )}

                {/* ── Section nhà cung cấp ── */}
                {(providers.length > 0 || loadingProviders) && (
                    <section className="mb-8 bg-white border border-sky/20 rounded-md p-4 sm:p-5 shadow-sm">
                        <div className="flex items-center justify-between mb-4">
                            <div>
                                <h2 className="text-sm sm:text-sm font-extrabold text-navy uppercase">
                                    Nhà cung cấp dịch vụ nổi bật
                                </h2>
                                <p className="text-[11px] sm:text-xs text-gray-400 mt-0.5">
                                    {loadingProviders ? "Đang tải..." : `${providers.length} đối tác liên kết`}
                                </p>
                            </div>
                            {providers.length > 0 && (
                                <button
                                    onClick={() => setShowAllProviders(prev => !prev)}
                                    className="flex items-center gap-1 text-xs font-bold text-teal hover:underline group shrink-0"
                                >
                                    {showAllProviders ? (
                                        <><ArrowLeft size={14} /><span>Thu gọn</span></>
                                    ) : (
                                        <><span>Xem thêm</span><ArrowRight size={14} className="group-hover:translate-x-0.5 transition-transform" /></>
                                    )}
                                </button>
                            )}
                        </div>

                        {/* Slider avatar */}
                        {loadingProviders ? (
                            <div className="flex gap-3 overflow-hidden">
                                {[1, 2, 3, 4].map(i => (
                                    <div key={i} className="min-w-[100px] h-28 rounded-xl bg-sky/10 animate-pulse shrink-0" />
                                ))}
                            </div>
                        ) : (
                            <div className="flex items-center gap-3 sm:gap-2 overflow-x-auto no-scrollbar pb-1.5">
                                {providers.map(provider => (
                                    <ProviderSliderCard
                                        key={provider.profileId}
                                        provider={provider}
                                        onClick={() => navigate(`/user/provider/${provider.profileId}`)}
                                    />
                                ))}
                            </div>
                        )}

                        {/* Grid mở rộng */}
                        {showAllProviders && providers.length > 0 && (
                            <div className="mt-4 pt-4 border-t border-sky/10">
                                <p className="text-[11px] sm:text-xs text-gray-400 font-medium mb-3">
                                    Tất cả đối tác ({providers.length})
                                </p>
                                <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6 gap-2 sm:gap-3">
                                    {providers.map(provider => (
                                        <ProviderGridCard
                                            key={`grid-${provider.profileId}`}
                                            provider={provider}
                                            onClick={() => navigate(`/user/provider/${provider.profileId}`)}
                                        />
                                    ))}
                                </div>
                            </div>
                        )}
                    </section>
                )}

                {/* ── Thanh trạng thái & sort ── */}
                <div className="flex items-center justify-between text-xs sm:text-sm text-gray-500 mb-4 px-1">
                    <span>
                        {loadingServices ? (
                            <span className="flex items-center gap-1.5">
                                <Loader2 size={13} className="animate-spin text-teal" />
                                Đang tìm kiếm...
                            </span>
                        ) : queryParam ? (
                            <>Kết quả cho "<strong className="text-navy">{queryParam}</strong>" ({totalElements})</>
                        ) : (
                            <>Tất cả dịch vụ ({totalElements})</>
                        )}
                    </span>
                    <div className="flex items-center gap-1 font-semibold text-navy">
                        <SlidersHorizontal size={12} className="text-teal" />
                        <select
                            value={sortBy}
                            onChange={(e) => setSortBy(e.target.value)}
                            className="bg-transparent focus:outline-none cursor-pointer text-xs sm:text-sm text-teal"
                        >
                            <option value="popular">Phổ biến nhất</option>
                            <option value="rating">Đánh giá cao</option>
                            <option value="distance">Gần nhất</option>
                        </select>
                    </div>
                </div>

                {/* ── Grid dịch vụ ── */}
                {loadingServices ? (
                    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-2.5 sm:gap-3.5">
                        {Array.from({ length: 10 }).map((_, i) => <SkeletonCard key={i} />)}
                    </div>
                ) : errorServices ? (
                    <div className="text-center py-10 bg-white border border-red-100 rounded-2xl p-5 shadow-sm">
                        <p className="text-sm text-red-500 font-semibold">{errorServices}</p>
                        <button
                            onClick={fetchServices}
                            className="mt-3 px-5 py-2 bg-teal text-white text-xs font-bold rounded-xl hover:bg-teal/90 transition-all"
                        >
                            Thử lại
                        </button>
                    </div>
                ) : sortedServices.length > 0 ? (
                    <div className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-4 lg:grid-cols-5 gap-2 sm:gap-2">
                        {sortedServices.map(service => (
                            <ServiceCard key={service.serviceId} item={service} />
                        ))}
                    </div>
                ) : (
                    <>
                        {/* Empty state */}
                        <div className="text-center py-10 sm:py-12 bg-white border border-sky/20 rounded-2xl p-5 sm:p-6 shadow-sm">
                            <div className="w-14 h-14 sm:w-16 sm:h-16 bg-sky/15 rounded-full flex items-center justify-center mx-auto mb-4 text-teal">
                                <Search size={26} />
                            </div>
                            <h3 className="font-extrabold text-sm sm:text-base text-navy">
                                Không tìm thấy kết quả phù hợp
                            </h3>
                            <p className="text-xs text-gray-400 mt-1 mb-4">
                                Thử tìm với từ khóa khác
                            </p>

                        </div>
                    </>
                )}

            </main>
        </div>
    );
}
