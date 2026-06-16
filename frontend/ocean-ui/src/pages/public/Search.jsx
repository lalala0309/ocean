import { AnimatePresence, motion } from "framer-motion";
import {
    Check,
    Loader2,
    MapPin,
    Search,
    Star,
    Store,
    User,
    X,
} from "lucide-react";
import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { buildImageUrl, searchGuestServices } from "../../api/SearchApi";

const BASE_URL = "http://localhost:8080";

const fallbackServiceImage = "/service/dondep.jpg";

const resolveUrl = (url) => {
    if (!url) return null;
    if (url.startsWith("http") || url.startsWith("blob:")) return url;

    const builtUrl = buildImageUrl(url);
    if (builtUrl) return builtUrl;

    return `${BASE_URL}${url}`;
};

const formatPrice = (price) => {
    if (!price && price !== 0) return null;

    return new Intl.NumberFormat("vi-VN", {
        style: "currency",
        currency: "VND",
    })
        .format(price)
        .replace("₫", "đ");
};

const formatRating = (value) => {
    if (!value && value !== 0) return "0.0";
    const numberValue = Number(value);
    if (Number.isNaN(numberValue)) return "0.0";
    return numberValue.toFixed(1);
};

const getProviderIdFromPackage = (pkg) => {
    return pkg.categoryProviderId || pkg.providerId || null;
};

const getImageUrl = (item, provider) => {
    return (
        resolveUrl(item.thumbnail) ||
        resolveUrl(item.imageUrl) ||
        resolveUrl(item.serviceImageUrl) ||
        resolveUrl(provider?.coverUrl) ||
        fallbackServiceImage
    );
};

const groupPackagesByService = (provider, packages = []) => {
    const groupedByService = new Map();

    packages.forEach((pkg) => {
        const serviceKey =
            pkg.serviceId ||
            pkg.serviceName ||
            pkg.categoryName ||
            pkg.packageId;

        if (!groupedByService.has(serviceKey)) {
            const relatedPackages = packages.filter(
                (item) =>
                    item.serviceId === pkg.serviceId ||
                    item.serviceName === pkg.serviceName
            );

            groupedByService.set(serviceKey, {
                mainPackage: pkg,
                relatedPackages,
                provider,
            });
        }
    });

    return Array.from(groupedByService.values());
};

const buildProvidersWithPackages = (providers = [], packages = []) => {
    return providers.map((provider) => {
        const matchedPackages = packages.filter((pkg) => {
            const providerId = getProviderIdFromPackage(pkg);
            return String(providerId) === String(provider.profileId);
        });

        return {
            ...provider,
            matchedPackages,
        };
    });
};

const SearchServiceCard = ({ item }) => {
    const navigate = useNavigate();
    const { provider, mainPackage, relatedPackages } = item;

    const providerAvatar =
        resolveUrl(provider?.avatarUrl) ||
        resolveUrl(mainPackage.providerAvatar) ||
        "/avatar-icon.svg";

    const serviceName =
        mainPackage.serviceName ||
        mainPackage.categoryName ||
        mainPackage.name ||
        "Dịch vụ";

    const price =
        formatPrice(mainPackage.price) ||
        formatPrice(mainPackage.minPrice) ||
        null;

    return (
        <div
            onClick={() => navigate("/login")}
            className="w-full bg-white border border-sky/30 rounded-md overflow-hidden shadow-sm hover:shadow-md hover:-translate-y-1 transition-all duration-300 cursor-pointer select-none relative group flex flex-col justify-between"
        >
            <div className="w-full h-24 sm:h-28 overflow-hidden bg-sky/20 relative">
                <img
                    src={getImageUrl(mainPackage, provider)}
                    alt={serviceName}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    onError={(e) => {
                        e.currentTarget.src = fallbackServiceImage;
                    }}
                />

                {(mainPackage.adminCategoryName || mainPackage.categoryName) && (
                    <span className="absolute bottom-1.5 left-1.5 bg-navy/85 text-beige text-[9px] px-1.5 py-0.5 rounded-md">
                        {mainPackage.adminCategoryName || mainPackage.categoryName}
                    </span>
                )}
            </div>

            <div className="p-2 sm:p-3 flex flex-col justify-between flex-1 min-h-[150px]">
                <div>
                    <div className="flex items-center gap-1 mb-1.5 pb-1.5 border-b border-sky/10">
                        <img
                            src={providerAvatar}
                            alt={provider?.shopName || mainPackage.providerName || "Cửa hàng"}
                            className="w-6 h-6 sm:w-9 sm:h-9 rounded-full object-cover border border-sky/30 cursor-pointer"
                            onError={(e) => {
                                e.currentTarget.src = "/avatar-icon.svg";
                            }}
                            onClick={(e) => {
                                e.stopPropagation();
                                navigate("/login");
                            }}
                        />

                        <span className="text-[10px] sm:text-[12px] font-bold text-teal truncate flex-1">
                            {provider?.shopName || mainPackage.providerName || "Cửa hàng"}
                        </span>
                    </div>

                    <h4 className="text-navy font-bold text-[11px] sm:text-xs line-clamp-2">
                        {serviceName}
                    </h4>

                    <p className="mt-1 text-[10px] leading-4 text-slate-500 line-clamp-2">
                        {mainPackage.serviceDescription ||
                            mainPackage.description ||
                            "Dịch vụ đang được cung cấp bởi cửa hàng."}
                    </p>

                    {(mainPackage.ward || mainPackage.province) && (
                        <div className="flex items-center gap-0.5 text-teal/80 text-[10px] mt-1">
                            <MapPin size={10} />
                            <span className="truncate">
                                {[mainPackage.ward, mainPackage.province]
                                    .filter(Boolean)
                                    .join(", ")}
                            </span>
                        </div>
                    )}
                </div>

                <div className="mt-2 pt-1 border-t border-sky/15">
                    <div className="flex items-center justify-between gap-1 text-[10px] text-navy/70">
                        <div className="flex items-center gap-1">
                            <span className="font-bold text-amber-500">
                                {formatRating(provider?.ratingAvg || mainPackage.ratingAvg)}
                            </span>
                            {(provider?.ratingCount || mainPackage.ratingCount) > 0 && (
                                <span>
                                    • {provider?.ratingCount || mainPackage.ratingCount} đánh giá
                                </span>
                            )}
                        </div>

                        {price && (
                            <span className="font-extrabold text-teal shrink-0">
                                {price}
                            </span>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
};

const ProviderSliderCard = ({ provider, onClick }) => (
    <div
        onClick={onClick}
        className="flex flex-col items-center p-3 rounded-xl border border-sky/10 bg-gray-50/40 hover:bg-white hover:border-teal/40 hover:shadow-sm transition-all duration-300 cursor-pointer text-center min-w-[100px] sm:min-w-[130px] max-w-[130px] shrink-0 group select-none"
    >
        <div className="relative">
            <img
                src={resolveUrl(provider.avatarUrl) || "/placeholder-avatar.jpg"}
                alt={provider.shopName || "Cửa hàng"}
                className="w-12 h-12 sm:w-14 sm:h-14 rounded-full object-cover border-2 border-white shadow-sm group-hover:scale-105 transition-transform duration-300"
                onError={(e) => {
                    e.currentTarget.src = "/placeholder-avatar.jpg";
                }}
            />
        </div>

        <h3 className="text-[11px] sm:text-xs font-bold text-navy mt-2 line-clamp-1 group-hover:text-teal transition-colors w-full">
            {provider.shopName || "Cửa hàng"}
        </h3>

        {provider.isOpen !== undefined && (
            <span
                className={`text-[9px] sm:text-[10px] px-2 py-0.5 rounded-full font-medium mt-1 shrink-0 ${
                    provider.isOpen
                        ? "bg-emerald-50 text-emerald-600"
                        : "bg-gray-100 text-gray-400"
                }`}
            >
                {provider.isOpen ? "Đang mở" : "Đã đóng"}
            </span>
        )}
    </div>
);

const ProviderGridCard = ({ provider, onClick }) => (
    <div
        onClick={onClick}
        className="flex flex-col items-center p-3 sm:p-4 rounded-xl border border-sky/20 bg-gray-50/40 hover:bg-white hover:border-teal/50 hover:shadow-md transition-all duration-300 cursor-pointer text-center group select-none"
    >
        <div className="relative">
            <img
                src={resolveUrl(provider.avatarUrl) || "/placeholder-avatar.jpg"}
                alt={provider.shopName || "Cửa hàng"}
                className="w-14 h-14 sm:w-16 sm:h-16 rounded-full object-cover border-2 border-sky/10 shadow-sm group-hover:scale-105 transition-transform duration-300"
                onError={(e) => {
                    e.currentTarget.src = "/placeholder-avatar.jpg";
                }}
            />
        </div>

        <h3 className="text-xs font-extrabold text-navy mt-2 sm:mt-3 line-clamp-2 group-hover:text-teal transition-colors w-full h-8 flex items-center justify-center leading-tight">
            {provider.shopName || "Cửa hàng"}
        </h3>

        {provider.serviceCategoryName && (
            <p className="text-[10px] text-teal mt-1 line-clamp-1">
                {provider.serviceCategoryName}
            </p>
        )}

        {provider.ratingAvg > 0 && (
            <div className="flex items-center gap-0.5 mt-1">
                <Star size={10} className="fill-amber-400 stroke-amber-400" />
                <span className="text-[10px] font-bold text-amber-600">
                    {Number(provider.ratingAvg).toFixed(1)}
                </span>
                <span className="text-[10px] text-gray-400">
                    ({provider.ratingCount || 0})
                </span>
            </div>
        )}

        <span
            className={`text-[10px] px-2.5 py-0.5 rounded-full font-bold mt-1.5 sm:mt-2 ${
                provider.isOpen
                    ? "bg-emerald-50 text-emerald-600"
                    : "bg-gray-100 text-gray-400"
            }`}
        >
            {provider.isOpen ? "Đang mở cửa" : "Đã đóng cửa"}
        </span>
    </div>
);

export default function SearchPage() {
    const [searchInput, setSearchInput] = useState("");
    const [searchedKeyword, setSearchedKeyword] = useState("");
    const [providers, setProviders] = useState([]);
    const [packages, setPackages] = useState([]);
    const [activeTab, setActiveTab] = useState("all");
    const [loading, setLoading] = useState(false);
    const [toast, setToast] = useState(null);
    const [showAllProviders, setShowAllProviders] = useState(false);

    const providersWithPackages = useMemo(() => {
        return buildProvidersWithPackages(providers, packages);
    }, [providers, packages]);

    const serviceCards = useMemo(() => {
        return providersWithPackages.flatMap((provider) =>
            groupPackagesByService(provider, provider.matchedPackages || [])
        );
    }, [providersWithPackages]);

    const totalResults = providers.length + serviceCards.length;

    const triggerToast = (message, type = "success") => {
        setToast({ message, type });
        setTimeout(() => setToast(null), 3500);
    };

    const handleSearch = async () => {
        const keyword = searchInput.trim();

        if (!keyword) {
            setSearchedKeyword("");
            setProviders([]);
            setPackages([]);
            setActiveTab("all");
            setShowAllProviders(false);
            return;
        }

        try {
            setLoading(true);
            setSearchedKeyword(keyword);

            const data = await searchGuestServices({ keyword });

            setProviders(Array.isArray(data?.providers) ? data.providers : []);
            setPackages(Array.isArray(data?.packages) ? data.packages : []);
            setActiveTab("all");
            setShowAllProviders(false);
        } catch (error) {
            console.error("Search error:", error);
            triggerToast("Không thể tải dữ liệu tìm kiếm.", "error");
            setProviders([]);
            setPackages([]);
        } finally {
            setLoading(false);
        }
    };

    const handleKeyDown = (event) => {
        if (event.key === "Enter") {
            handleSearch();
        }
    };

    const handleClearSearch = () => {
        setSearchInput("");
        setSearchedKeyword("");
        setProviders([]);
        setPackages([]);
        setActiveTab("all");
        setShowAllProviders(false);
    };

    return (
        <div className="min-h-screen bg-beige/50 pb-12 select-none text-slate-800 font-sans selection:bg-[#CBD9E6] selection:text-[#2F416D]">
            <AnimatePresence>
                {toast && (
                    <motion.div
                        initial={{ opacity: 0, y: -50, scale: 0.9 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: -20, scale: 0.9 }}
                        className={`fixed top-6 left-1/2 -translate-x-1/2 z-[100] px-6 py-4 rounded-2xl shadow-xl flex items-center gap-3 border ${
                            toast.type === "error"
                                ? "bg-red-50 border-red-200 text-red-800"
                                : "bg-emerald-50 border-emerald-200 text-emerald-800"
                        }`}
                    >
                        {toast.type === "error" ? (
                            <div className="w-6 h-6 rounded-full bg-red-500 text-white flex items-center justify-center font-bold">
                                !
                            </div>
                        ) : (
                            <Check className="w-5 h-5 text-emerald-600" />
                        )}

                        <span className="font-semibold text-sm">{toast.message}</span>
                    </motion.div>
                )}
            </AnimatePresence>

            <main className="max-w-8xl mx-auto px-4 sm:px-6 xl:px-20 pt-6">
                <section className="w-full bg-white rounded-2xl shadow-sm border border-sky/20 p-4 sm:p-5 mb-6">
                    <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-6 border-b border-sky/20 pb-4 mb-4">
                        <div>
                            <div className="flex items-center gap-1">
                                <div className="p-1 rounded-xl text-navy">
                                    <Search size={20} className="stroke-[2.5]" />
                                </div>

                                <h2 className="text-base sm:text-lg font-extrabold text-navy uppercase tracking-tight">
                                    Tìm kiếm dịch vụ quanh bạn
                                </h2>
                            </div>

                            <p className="text-teal mt-2 text-xs sm:text-sm">
                                Nhập tên dịch vụ hoặc tên cửa hàng rồi nhấn Enter để tìm kiếm
                            </p>
                        </div>

                        <div className="w-full md:w-[560px] relative flex gap-2">
                            <div className="relative flex-1">
                                <input
                                    type="text"
                                    placeholder="Tìm kiếm dịch vụ hoặc cửa hàng..."
                                    value={searchInput}
                                    onChange={(e) => setSearchInput(e.target.value)}
                                    onKeyDown={handleKeyDown}
                                    className="w-full pl-10 pr-10 py-3 rounded-xl border border-sky/40 focus:outline-none focus:ring-2 focus:ring-teal bg-white text-sm"
                                />

                                <Search className="absolute left-3 top-3.5 w-4 h-4 text-teal/70" />

                                {searchInput && (
                                    <button
                                        type="button"
                                        onClick={handleClearSearch}
                                        className="absolute right-3 top-3 rounded-full p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
                                    >
                                        <X className="w-4 h-4" />
                                    </button>
                                )}
                            </div>

                            <button
                                type="button"
                                onClick={handleSearch}
                                className="px-4 py-3 rounded-xl bg-teal text-white text-xs font-extrabold hover:bg-teal/90 transition-all"
                            >
                                Tìm
                            </button>
                        </div>
                    </div>

                    {searchedKeyword && (
                        <div className="mb-4 flex flex-wrap items-center gap-2">
                            <span className="text-xs text-gray-400 font-medium">
                                Đang tìm:
                            </span>

                            <div className="flex items-center gap-1.5 px-3 py-1.5 bg-teal/10 border border-teal/30 rounded-full">
                                <Search size={12} className="text-teal shrink-0" />

                                <span className="text-xs font-bold text-teal">
                                    {searchedKeyword}
                                </span>

                                <button
                                    onClick={handleClearSearch}
                                    className="ml-1 text-teal/50 hover:text-teal transition-colors"
                                >
                                    <X size={12} />
                                </button>
                            </div>
                        </div>
                    )}

                    <div className="mb-4">
                        <h3 className="text-sm font-extrabold text-navy uppercase">
                            {searchedKeyword
                                ? `Kết quả cho: "${searchedKeyword}"`
                                : "Tìm kiếm dịch vụ"}
                        </h3>

                        <p className="text-xs text-teal mt-1">
                            {loading
                                ? "Đang tìm kiếm..."
                                : searchedKeyword
                                    ? `Tìm thấy ${totalResults} kết quả phù hợp`
                                    : "Nhập từ khóa để bắt đầu tìm kiếm"}
                        </p>
                    </div>

                    {searchedKeyword && (
                        <div className="mb-4 flex flex-wrap gap-2">
                            <button
                                onClick={() => setActiveTab("all")}
                                className={`px-3 py-1.5 rounded-full text-xs font-bold border transition-all ${
                                    activeTab === "all"
                                        ? "bg-teal text-white border-teal"
                                        : "bg-white text-gray-500 border-sky/30 hover:text-teal"
                                }`}
                            >
                                Tất cả ({totalResults})
                            </button>

                            <button
                                onClick={() => setActiveTab("providers")}
                                className={`px-3 py-1.5 rounded-full text-xs font-bold border transition-all ${
                                    activeTab === "providers"
                                        ? "bg-teal text-white border-teal"
                                        : "bg-white text-gray-500 border-sky/30 hover:text-teal"
                                }`}
                            >
                                Cửa hàng ({providers.length})
                            </button>

                            <button
                                onClick={() => setActiveTab("services")}
                                className={`px-3 py-1.5 rounded-full text-xs font-bold border transition-all ${
                                    activeTab === "services"
                                        ? "bg-teal text-white border-teal"
                                        : "bg-white text-gray-500 border-sky/30 hover:text-teal"
                                }`}
                            >
                                Dịch vụ ({serviceCards.length})
                            </button>
                        </div>
                    )}

                    {loading ? (
                        <div className="py-16 flex flex-col items-center justify-center text-slate-500">
                            <Loader2 className="w-8 h-8 animate-spin text-navy" />
                            <p className="mt-3 text-sm font-semibold">
                                Đang tìm kiếm...
                            </p>
                        </div>
                    ) : !searchedKeyword ? (
                        <div className="py-16 text-center text-slate-400">
                            <Search className="mx-auto mb-3 w-10 h-10 text-slate-300" />
                            Nhập từ khóa và nhấn Enter để tìm kiếm.
                        </div>
                    ) : totalResults === 0 ? (
                        <div className="py-16 text-center text-slate-400">
                            <Store className="mx-auto mb-3 w-10 h-10 text-slate-300" />
                            Không tìm thấy kết quả phù hợp.
                        </div>
                    ) : (
                        <>
                            {(activeTab === "all" || activeTab === "providers") &&
                                providersWithPackages.length > 0 && (
                                    <div className="mb-6">
                                        <div className="flex items-center justify-between mb-3">
                                            <h4 className="text-xs font-extrabold text-navy uppercase">
                                                Cửa hàng phù hợp
                                            </h4>

                                            {providersWithPackages.length > 0 && (
                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        setShowAllProviders((prev) => !prev)
                                                    }
                                                    className="text-xs font-bold text-teal hover:underline"
                                                >
                                                    {showAllProviders
                                                        ? "Thu gọn"
                                                        : "Xem dạng lưới"}
                                                </button>
                                            )}
                                        </div>

                                        {!showAllProviders ? (
                                            <div className="flex items-center gap-3 sm:gap-2 overflow-x-auto no-scrollbar pb-1.5">
                                                {providersWithPackages.map((provider) => (
                                                    <ProviderSliderCard
                                                        key={provider.profileId}
                                                        provider={provider}
                                                        onClick={() => navigate("/login")}
                                                    />
                                                ))}
                                            </div>
                                        ) : (
                                            <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6 gap-2 sm:gap-3">
                                                <AnimatePresence>
                                                    {providersWithPackages.map((provider) => (
                                                        <motion.div
                                                            key={provider.profileId}
                                                            layout
                                                            initial={{
                                                                opacity: 0,
                                                                scale: 0.96,
                                                            }}
                                                            animate={{
                                                                opacity: 1,
                                                                scale: 1,
                                                            }}
                                                            exit={{
                                                                opacity: 0,
                                                                scale: 0.96,
                                                            }}
                                                        >
                                                            <ProviderGridCard
                                                                provider={provider}
                                                                onClick={() => navigate("/login")}
                                                            />
                                                        </motion.div>
                                                    ))}
                                                </AnimatePresence>
                                            </div>
                                        )}
                                    </div>
                                )}

                            {(activeTab === "all" || activeTab === "services") &&
                                serviceCards.length > 0 && (
                                    <div>
                                        <h4 className="text-xs font-extrabold text-navy uppercase mb-3">
                                            Dịch vụ phù hợp
                                        </h4>

                                        <div className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-4 lg:grid-cols-5 gap-2 sm:gap-2">
                                            <AnimatePresence>
                                                {serviceCards.map((item) => (
                                                    <motion.div
                                                        key={`${item.provider.profileId}-${
                                                            item.mainPackage.serviceId ||
                                                            item.mainPackage.packageId
                                                        }`}
                                                        layout
                                                        initial={{
                                                            opacity: 0,
                                                            scale: 0.96,
                                                        }}
                                                        animate={{
                                                            opacity: 1,
                                                            scale: 1,
                                                        }}
                                                        exit={{
                                                            opacity: 0,
                                                            scale: 0.96,
                                                        }}
                                                    >
                                                        <SearchServiceCard item={item} />
                                                    </motion.div>
                                                ))}
                                            </AnimatePresence>
                                        </div>
                                    </div>
                                )}
                        </>
                    )}
                </section>
            </main>
        </div>
    );
}