import {
    ArrowLeft,
    ArrowRight,
    Loader2,
    Search,
    SlidersHorizontal,
    Star,
    X
} from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import {
    getAllProvinces,
    getCommunesByProvince
} from "../../api/AreaApi";
import {
    getAdminCategories,
    getProvidersByAdminCategory,
    searchServicesFull
} from "../../api/SearchApi";
import ServiceCard from "../../components/card/ServiceCard";

// ─── Helpers ──────────────────────────────────────────────────────────────────

const BASE_URL = "http://localhost:8080";

const resolveUrl = (url) => {
    if (!url) return null;
    if (url.startsWith("http") || url.startsWith("blob:")) return url;
    return `${BASE_URL}${url}`;
};

const formatCurrency = (value) => {
    if (value === null || value === undefined || value === "") {
        return "Liên hệ";
    }

    return Number(value).toLocaleString("vi-VN") + "đ";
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
            <span className={`text-[9px] sm:text-[10px] px-2 py-0.5 rounded-full font-medium mt-1 shrink-0 ${provider.isOpen ? "bg-emerald-50 text-emerald-600" : "bg-gray-100 text-gray-400"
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
        <span className={`text-[10px] px-2.5 py-0.5 rounded-full font-bold mt-1.5 sm:mt-2 ${provider.isOpen ? "bg-emerald-50 text-emerald-600" : "bg-gray-100 text-gray-400"
            }`}>
            {provider.isOpen ? "Đang mở cửa" : "Đã đóng cửa"}
        </span>
    </div>
);

// ─── SearchPage ───────────────────────────────────────────────────────────────
export default function SearchResult() {
    const [provinceMap, setProvinceMap] = useState({});
    const [communeMap, setCommuneMap] = useState({});
    const [searchParams, setSearchParams] = useSearchParams();
    const queryParam = searchParams.get("q") || "";
    const categoryParam = searchParams.get("cat") || "";
    const provinceParam = searchParams.get("province") || "";
    const wardParam = searchParams.get("ward") || "";
    const navigate = useNavigate();

    const [services, setServices] = useState([]);
    const [providers, setProviders] = useState([]);
    const [adminCategories, setAdminCategories] = useState([]);
    const [totalElements, setTotalElements] = useState(0);

    const [sortBy, setSortBy] = useState("popular");
    const [selectedCategoryId, setSelectedCategoryId] = useState(categoryParam || "");
    const [showAllProviders, setShowAllProviders] = useState(false);
    const lastSearchSignatureRef = useRef("");

    const [loadingServices, setLoadingServices] = useState(false);
    const [loadingProviders, setLoadingProviders] = useState(false);
    const [errorServices, setErrorServices] = useState(null);

    useEffect(() => {
        getAdminCategories()
            .then(setAdminCategories)
            .catch(() => { });
    }, []);

    const parentCategories = useMemo(() =>
        adminCategories.filter(cat => cat.parentId === null),
        [adminCategories]);

    useEffect(() => {
        if (!selectedCategoryId) {
            setProviders([]); return;
        }
        setLoadingProviders(true);
        getProvidersByAdminCategory(selectedCategoryId)
            .then(setProviders)
            .catch(() => setProviders([]))
            .finally(() => setLoadingProviders(false));
    }, [selectedCategoryId]);

    useEffect(() => {
        const loadProvinces = async () => {
            try {
                const data = await getAllProvinces();

                const map = {};
                data.forEach((p) => {
                    map[p.code] = p.name;
                });

                setProvinceMap(map);
            } catch (error) {
                console.error("Load provinces failed", error);
            }
        };

        loadProvinces();
    }, []);

    useEffect(() => {
        const loadCommunesForResults = async () => {
            const provinceCodes = [
                ...new Set(
                    services
                        .map((s) => s.provinceCode || s.province)
                        .filter(Boolean)
                ),
            ];

            if (provinceCodes.length === 0) return;

            try {
                const communeResults = await Promise.all(
                    provinceCodes.map((code) => getCommunesByProvince(code))
                );

                const map = {};

                communeResults.flat().forEach((c) => {
                    map[c.code] = c.name;
                });

                setCommuneMap(map);
            } catch (error) {
                console.error("Load communes failed", error);
            }
        };

        loadCommunesForResults();
    }, [services]);

    const fetchServices = useCallback(async () => {
        const providerIds = providers.map(p => p.profileId);
        const searchSignature = JSON.stringify({
            keyword: (queryParam || "").trim(),
            category: selectedCategoryId || "",
            province: provinceParam || "",
            ward: wardParam || "",
            providerIds: [...providerIds].sort((a, b) => Number(a) - Number(b)),
        });

        if (lastSearchSignatureRef.current === searchSignature) {
            return;
        }

        lastSearchSignatureRef.current = searchSignature;
        setLoadingServices(true);
        setErrorServices(null);
        try {
            const result = await searchServicesFull({
                keyword: queryParam,
                adminCategoryId: selectedCategoryId || null,
                providerIds: selectedCategoryId ? providerIds : [],
                provinceCode: provinceParam || null,
                communeCode: wardParam || null,
                page: 0,
                size: 40,
            });
            const content = result.content ?? result ?? [];
            setServices(content);
            setTotalElements(result.totalElements ?? content.length);

            if (queryParam?.trim()) {
                window.dispatchEvent(new CustomEvent("search-history-updated"));
            }
        } catch (error) {
            console.error("SEARCH ERROR:", error);

            console.error("STATUS:", error?.response?.status);
            console.error("DATA:", error?.response?.data);
            console.error("URL:", error?.config?.url);

            setErrorServices(
                error?.response?.data?.message ||
                error?.message ||
                "Không thể tải dịch vụ"
            );

            setServices([]);
        } finally {
            setLoadingServices(false);
        }
    }, [queryParam, selectedCategoryId, providers, provinceParam, wardParam]);

    useEffect(() => { fetchServices(); }, [fetchServices]);

    const sortedServices = useMemo(() => {
        const list = [...services];
        if (sortBy === "rating")
            list.sort((a, b) => (b.ratingAvg ?? 0) - (a.ratingAvg ?? 0));
        else if (sortBy === "distance")
            list.sort((a, b) => (a.distanceKm ?? 999) - (b.distanceKm ?? 999));
        return list;
    }, [services, sortBy]);

    // ── Adapter: map ServiceResponseDTO → shape mà ServiceCard mong đợi ──────
    const mapToCardItem = (service) => ({
        id: service.serviceId,
        title: service.serviceName,
        image: resolveUrl(service.thumbnail) || "/placeholder-service.jpg",
        badge: service.adminCategoryName || null,

        isDiscount: service.hasDiscount === true,

        discountPercent:
            service.discountType === "PERCENT"
                ? Number(service.discountValue)
                : null,

        discountType: service.discountType,

        discountValue:
            service.discountValue != null
                ? Number(service.discountValue)
                : null,

        oldPrice:
            service.hasDiscount
                ? formatCurrency(service.originalMinPrice)
                : null,

        price:
            service.hasDiscount
                ? `Từ ${formatCurrency(service.discountedMinPrice)}`
                : service.minPrice
                    ? `Từ ${formatCurrency(service.minPrice)}`
                    : "Liên hệ",

        rating: service.ratingAvg
            ? Number(service.ratingAvg).toFixed(1)
            : "0.0",
        reviewCount: Number(service.ratingCount ?? 0),

        bookingCount: Number(service.bookingCount ?? 0),

        location: [
            communeMap[service.communeCode || service.ward] ||
            service.ward,
            provinceMap[service.provinceCode || service.province] ||
            service.province,
        ]
            .filter(Boolean)
            .join(", ") || "Chưa cập nhật",

        provider: {
            avatar: resolveUrl(service.providerAvatar) || "/avatar-icon.svg",
            name: service.providerName || "",
            verified: false,
            profileId: service.providerId,
        },

        providerAccountStatus: service.providerAccountStatus,

    });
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

    const SkeletonCard = () => (
        <div className="w-full bg-white border border-sky/20 rounded-xl overflow-hidden animate-pulse">
            <div className="w-full h-32 sm:h-36 bg-sky/10" />
            <div className="p-3 space-y-2">
                <div className="h-3 bg-sky/10 rounded w-3/4" />
                <div className="h-3 bg-sky/10 rounded w-full" />
                <div className="h-3 bg-sky/10 rounded w-1/2" />
            </div>
        </div>
    );

    return (
        <div className="min-h-screen bg-gray-50/60 pb-12 text-navy">
            <main className="max-w-8xl mx-auto px-4 sm:px-6 xl:px-20 pt-4">

                {/* Tag từ khóa */}
                {queryParam && (
                    <div className="flex flex-wrap items-center gap-2 mb-3">
                        <span className="text-xs text-gray-400 font-medium">Đang tìm:</span>
                        <div className="flex items-center gap-1.5 px-3 py-1.5 bg-teal/10 border border-teal/30 rounded-full">
                            <Search size={12} className="text-teal shrink-0" />
                            <span className="text-xs font-bold text-teal">{queryParam}</span>
                            <button onClick={handleClearSearch} className="ml-1 text-teal/50 hover:text-teal transition-colors">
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

                {/* Bộ lọc danh mục */}
                {adminCategories.length > 0 && (
                    <div className="flex flex-wrap items-center gap-2 mb-3 pb-1">
                        <button
                            onClick={() => handleCategoryChange("")}
                            className={`shrink-0 px-3 py-1.5 rounded-full text-xs font-bold border transition-all ${!selectedCategoryId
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
                                className={`shrink-0 px-3 py-1.5 rounded-full text-xs font-bold border transition-all ${selectedCategoryId === cat.categoryId
                                    ? "bg-teal text-white border-teal shadow-sm"
                                    : "bg-white text-gray-500 border-sky/30 hover:border-teal/50 hover:text-teal"
                                    }`}
                            >
                                {cat.name}
                            </button>
                        ))}
                    </div>
                )}

                {/* Section nhà cung cấp */}
                {(providers.length > 0 || loadingProviders) && (
                    <section className="mb-8 bg-white border border-sky/20 rounded-md p-4 sm:p-5 shadow-sm">
                        <div className="flex items-center justify-between mb-4">
                            <div>
                                <h2 className="text-sm font-extrabold text-navy uppercase">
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
                                    {showAllProviders
                                        ? <><ArrowLeft size={14} /><span>Thu gọn</span></>
                                        : <><span>Xem thêm</span><ArrowRight size={14} /></>
                                    }
                                </button>
                            )}
                        </div>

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
                                        onClick={() => navigate(`/user/provider-store/${provider.profileId}`)}
                                    />
                                ))}
                            </div>
                        )}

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
                                            onClick={() => navigate(`/user/provider-store/${provider.profileId}`)}
                                        />
                                    ))}
                                </div>
                            </div>
                        )}
                    </section>
                )}

                {/* Thanh sort */}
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

                {/* Grid dịch vụ */}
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
                    <div className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-4 lg:grid-cols-7 gap-1 sm:gap-1">
                        {sortedServices.map(service => (
                            <ServiceCard
                                key={service.serviceId}
                                item={mapToCardItem(service)}
                            />
                        ))}
                    </div>
                ) : (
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
                )}
            </main>
        </div>
    );
}
