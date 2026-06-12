import React, { useEffect, useMemo, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
    Check,
    CheckCircle2,
    Loader2,
    MapPin,
    PackageCheck,
    Search,
    Star,
    Store,
    User,
    X,
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import { buildImageUrl, searchGuestServices } from "../../api/SearchApi";

const fallbackServiceImage = "/service/dondep.jpg";

const normalizeText = (value = "") =>
    value
        .toString()
        .trim()
        .toLowerCase()
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .replace(/đ/g, "d");

const isPackageMatchKeyword = (pkg, keyword) => {
    const q = normalizeText(keyword);
    if (!q) return true;

    return [
        pkg.name,
        pkg.description,
        pkg.serviceName,
        pkg.serviceDescription,
        pkg.categoryName,
        pkg.parentCategoryName,
    ]
        .filter(Boolean)
        .some((value) => normalizeText(value).includes(q));
};

const isProviderMatchKeyword = (provider, keyword) => {
    const q = normalizeText(keyword);
    if (!q) return true;

    return [
        provider.shopName,
        provider.description,
        provider.serviceCategoryName,
    ]
        .filter(Boolean)
        .some((value) => normalizeText(value).includes(q));
};

const getUniqueServiceNames = (packages = []) => {
    return [
        ...new Set(
            packages
                .map((pkg) => pkg.categoryName || pkg.serviceName || pkg.name)
                .filter(Boolean)
        ),
    ];
};

const getImageUrl = (item, provider) => {
    return (
        buildImageUrl(item.imageUrl) ||
        buildImageUrl(item.serviceImageUrl) ||
        buildImageUrl(provider.coverUrl) ||
        fallbackServiceImage
    );
};

const getProviderAvatarUrl = (provider) => buildImageUrl(provider.avatarUrl);

const getProviderCoverUrl = (provider) => buildImageUrl(provider.coverUrl);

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

const SearchServiceCard = ({ item }) => {
    const navigate = useNavigate();
    const { provider, mainPackage, relatedPackages } = item;
    const providerAvatarUrl = getProviderAvatarUrl(provider);

    return (
        <div
            onClick={() => navigate("/login")}
            className="w-full bg-white border border-sky/30 rounded-xl overflow-hidden shadow-sm hover:shadow-md hover:-translate-y-1 transition-all duration-300 cursor-pointer select-none relative group flex flex-col justify-between"
        >
            <div className="w-full h-32 sm:h-36 overflow-hidden bg-sky/20 relative">
                <img
                    src={getImageUrl(mainPackage, provider)}
                    alt={mainPackage.serviceName || mainPackage.name}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    onError={(e) => {
                        e.currentTarget.src = fallbackServiceImage;
                    }}
                />

                <span className="absolute bottom-2 left-2 bg-navy/85 backdrop-blur-sm text-beige text-[10px] font-semibold px-2 py-0.5 rounded-md">
                    {mainPackage.categoryName || provider.serviceCategoryName || "Dịch vụ"}
                </span>
            </div>

            <div className="p-3 flex flex-col justify-between flex-1 min-h-[185px]">
                <div>
                    <div className="flex items-center gap-1.5 mb-2 pb-2 border-b border-sky/10">
                        <div className="w-9 h-9 rounded-full overflow-hidden border border-sky/30 bg-gray-100 flex items-center justify-center shrink-0">
                            {providerAvatarUrl ? (
                                <img
                                    src={providerAvatarUrl}
                                    alt={provider.shopName}
                                    className="w-full h-full object-cover"
                                    onError={(e) => {
                                        e.currentTarget.style.display = "none";
                                    }}
                                />
                            ) : (
                                <User size={16} className="text-gray-500" />
                            )}
                        </div>

                        <span className="text-[12px] font-bold text-teal truncate flex-1 leading-tight">
                            {provider.shopName}
                        </span>

                        <CheckCircle2
                            size={11}
                            className="text-emerald-500 fill-emerald-500/10 shrink-0"
                        />
                    </div>

                    <h4 className="text-navy font-bold text-xs sm:text-sm line-clamp-2 group-hover:text-teal transition-colors min-h-[36px] sm:min-h-[40px] leading-tight">
                        {mainPackage.serviceName || mainPackage.categoryName || mainPackage.name}
                    </h4>

                    <p className="mt-1.5 text-[11px] leading-4 text-slate-500 line-clamp-2">
                        {mainPackage.serviceDescription ||
                            mainPackage.description ||
                            "Dịch vụ đang được cung cấp bởi cửa hàng."}
                    </p>
                </div>

                {relatedPackages.length > 0 && (
                    <div className="mt-2.5 pt-1.5 border-t border-sky/15">
                        <div className="rounded-lg bg-beige/70 border border-sky/20 p-2">
                            <div className="flex items-center gap-1 text-[10px] font-extrabold text-navy mb-1.5">
                                <PackageCheck size={12} />
                                Các gói trong dịch vụ
                            </div>

                            <div className="space-y-1">
                                {relatedPackages.slice(0, 3).map((pkg) => (
                                    <div
                                        key={pkg.packageId}
                                        className="flex items-center justify-between gap-2 text-[10px]"
                                    >
                                        <span className="line-clamp-1 text-slate-600 font-semibold">
                                            {pkg.name}
                                        </span>
                                        <span className="shrink-0 text-navy font-bold">
                                            {pkg.durationMinutes
                                                ? `${pkg.durationMinutes} phút`
                                                : pkg.unit || "Gói"}
                                        </span>
                                    </div>
                                ))}
                            </div>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
};

const ShopCard = ({ provider }) => {
    const navigate = useNavigate();
    const packages = provider.matchedPackages || [];
    const serviceNames = getUniqueServiceNames(packages);
    const providerAvatarUrl = getProviderAvatarUrl(provider);
    const providerCoverUrl = getProviderCoverUrl(provider);

    return (
        <div
            onClick={() => navigate("/login")}
            className="w-full bg-white border border-sky/30 rounded-xl overflow-hidden shadow-sm hover:shadow-md hover:-translate-y-1 transition-all duration-300 cursor-pointer select-none relative group flex flex-col justify-between"
        >
            <div className="w-full h-32 sm:h-36 overflow-hidden bg-sky/20 relative">
                {providerCoverUrl ? (
                    <img
                        src={providerCoverUrl}
                        alt={provider.shopName}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                        onError={(e) => {
                            e.currentTarget.style.display = "none";
                        }}
                    />
                ) : (
                    <div className="w-full h-full flex items-center justify-center bg-sky/20">
                        <Store className="w-10 h-10 text-teal/60" />
                    </div>
                )}

                <span className="absolute bottom-2 left-2 bg-navy/85 backdrop-blur-sm text-beige text-[10px] font-semibold px-2 py-0.5 rounded-md">
                    {provider.serviceCategoryName || "Cửa hàng"}
                </span>
            </div>

            <div className="p-3 flex flex-col justify-between flex-1 min-h-[190px]">
                <div>
                    <div className="flex items-center gap-1.5 mb-2 pb-2 border-b border-sky/10">
                        <div className="w-9 h-9 rounded-full overflow-hidden border border-sky/30 bg-gray-100 flex items-center justify-center shrink-0">
                            {providerAvatarUrl ? (
                                <img
                                    src={providerAvatarUrl}
                                    alt={provider.shopName}
                                    className="w-full h-full object-cover"
                                    onError={(e) => {
                                        e.currentTarget.style.display = "none";
                                    }}
                                />
                            ) : (
                                <User size={16} className="text-gray-500" />
                            )}
                        </div>

                        <span className="text-[12px] font-bold text-teal truncate flex-1 leading-tight">
                            {provider.shopName}
                        </span>

                        <CheckCircle2
                            size={11}
                            className="text-emerald-500 fill-emerald-500/10 shrink-0"
                        />
                    </div>

                    <h4 className="text-navy font-bold text-xs sm:text-sm line-clamp-2 group-hover:text-teal transition-colors min-h-[36px] sm:min-h-[40px] leading-tight">
                        {provider.shopName}
                    </h4>

                    <div className="flex items-center gap-1 text-teal/80 text-[11px] mt-1.5">
                        <MapPin size={12} className="shrink-0 text-teal" />
                        <span className="truncate">Khu vực gần bạn</span>
                    </div>

                    <p className="mt-2 text-[11px] leading-4 text-slate-500 line-clamp-2">
                        {provider.description || "Cửa hàng chưa cập nhật mô tả."}
                    </p>

                    {serviceNames.length > 0 && (
                        <div className="mt-2 rounded-lg bg-beige/70 border border-sky/20 p-2">
                            <div className="flex items-center gap-1 text-[10px] font-extrabold text-navy mb-1.5">
                                <PackageCheck size={12} />
                                Dịch vụ của cửa hàng
                            </div>

                            <div className="space-y-1">
                                {serviceNames.slice(0, 4).map((serviceName) => (
                                    <div
                                        key={serviceName}
                                        className="line-clamp-1 text-slate-600 font-semibold text-[10px]"
                                    >
                                        {serviceName}
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}
                </div>

                <div className="mt-2.5 pt-1.5 border-t border-sky/15">
                    <div className="flex items-center gap-1 text-[11px] text-navy/70">
                        <div className="flex items-center text-amber-500">
                            <Star size={11} className="fill-amber-500 stroke-amber-500" />
                            <span className="font-bold ml-0.5">{provider.ratingAvg || "0.0"}</span>
                        </div>
                        <span>• {provider.ratingCount || 0} đánh giá</span>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default function SearchPage() {
    const [searchQuery, setSearchQuery] = useState("");
    const [providers, setProviders] = useState([]);
    const [loading, setLoading] = useState(false);
    const [toast, setToast] = useState(null);

    const isSearching = searchQuery.trim().length > 0;

    const allServiceCards = useMemo(() => {
        return providers.flatMap((provider) =>
            groupPackagesByService(provider, provider.matchedPackages || [])
        );
    }, [providers]);

    const serviceCards = useMemo(() => {
        if (!isSearching) return [];

        return providers.flatMap((provider) => {
            const packages = provider.matchedPackages || [];
            const matchedPackages = packages.filter((pkg) =>
                isPackageMatchKeyword(pkg, searchQuery)
            );

            return groupPackagesByService(provider, matchedPackages);
        });
    }, [providers, isSearching, searchQuery]);

    const providerCards = useMemo(() => {
        if (!isSearching) return providers;
        return providers.filter((provider) =>
            isProviderMatchKeyword(provider, searchQuery)
        );
    }, [providers, isSearching, searchQuery]);

    const isShopSearch = isSearching && providerCards.length > 0;
    const isServiceSearch = isSearching && serviceCards.length > 0 && !isShopSearch;

    const triggerToast = (message, type = "success") => {
        setToast({ message, type });
        setTimeout(() => setToast(null), 3500);
    };

    useEffect(() => {
        const timer = setTimeout(() => {
            fetchSearchData();
        }, 350);

        return () => clearTimeout(timer);
    }, [searchQuery]);

    const fetchSearchData = async () => {
        try {
            setLoading(true);
            const data = await searchGuestServices({ keyword: searchQuery });
            setProviders(Array.isArray(data) ? data : []);
        } catch (error) {
            console.error("Search error:", error);
            triggerToast("Không thể tải dữ liệu tìm kiếm.", "error");
        } finally {
            setLoading(false);
        }
    };

    const resultText = loading
        ? "Đang tìm kiếm..."
        : isShopSearch
            ? `Tìm thấy ${providerCards.length} cửa hàng phù hợp`
            : isServiceSearch
                ? `Tìm thấy ${serviceCards.length} dịch vụ phù hợp`
                : `Tìm thấy ${providers.length} cửa hàng phù hợp`;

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
                            <div className="flex items-center gap-2">
                                <div className="p-1.5 bg-sky/20 rounded-xl text-navy">
                                    <Search size={20} className="stroke-[2.5]" />
                                </div>
                                <h2 className="text-base sm:text-lg font-extrabold text-navy uppercase tracking-tight">
                                    Tìm kiếm dịch vụ quanh bạn
                                </h2>
                            </div>
                            <p className="text-teal mt-2 text-xs sm:text-sm">
                                Tìm theo tên dịch vụ hoặc tên cửa hàng.
                            </p>
                        </div>

                        <div className="w-full md:w-[520px] relative">
                            <input
                                type="text"
                                placeholder="Ví dụ: nặn mụn, chăm sóc da, Spa..."
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                className="w-full pl-10 pr-10 py-3 rounded-xl border border-sky/40 focus:outline-none focus:ring-2 focus:ring-teal bg-white text-sm"
                            />
                            <Search className="absolute left-3 top-3.5 w-4 h-4 text-teal/70" />

                            {searchQuery && (
                                <button
                                    type="button"
                                    onClick={() => setSearchQuery("")}
                                    className="absolute right-3 top-3 rounded-full p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
                                >
                                    <X className="w-4 h-4" />
                                </button>
                            )}
                        </div>
                    </div>

                    <div className="mb-4">
                        <h3 className="text-sm font-extrabold text-navy uppercase">
                            {isSearching
                                ? `Kết quả cho: "${searchQuery}"`
                                : "Danh sách cửa hàng"}
                        </h3>
                        <p className="text-xs text-teal mt-1">{resultText}</p>
                    </div>

                    {loading ? (
                        <div className="py-16 flex flex-col items-center justify-center text-slate-500">
                            <Loader2 className="w-8 h-8 animate-spin text-navy" />
                            <p className="mt-3 text-sm font-semibold">Đang tìm kiếm...</p>
                        </div>
                    ) : isShopSearch ? (
                        <>
                            <div className="mb-6">
                                <h4 className="text-xs font-extrabold text-navy uppercase mb-3">
                                    Cửa hàng phù hợp
                                </h4>

                                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3.5 sm:gap-4">
                                    <AnimatePresence>
                                        {providerCards.map((provider) => (
                                            <motion.div
                                                key={provider.profileId}
                                                layout
                                                initial={{ opacity: 0, scale: 0.96 }}
                                                animate={{ opacity: 1, scale: 1 }}
                                                exit={{ opacity: 0, scale: 0.96 }}
                                            >
                                                <ShopCard provider={provider} />
                                            </motion.div>
                                        ))}
                                    </AnimatePresence>
                                </div>
                            </div>

                            <div>
                                <h4 className="text-xs font-extrabold text-navy uppercase mb-3">
                                    Các loại dịch vụ của cửa hàng
                                </h4>

                                {allServiceCards.length > 0 ? (
                                    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3.5 sm:gap-4">
                                        <AnimatePresence>
                                            {allServiceCards.map((item) => (
                                                <motion.div
                                                    key={`${item.provider.profileId}-${item.mainPackage.serviceId || item.mainPackage.packageId}`}
                                                    layout
                                                    initial={{ opacity: 0, scale: 0.96 }}
                                                    animate={{ opacity: 1, scale: 1 }}
                                                    exit={{ opacity: 0, scale: 0.96 }}
                                                >
                                                    <SearchServiceCard item={item} />
                                                </motion.div>
                                            ))}
                                        </AnimatePresence>
                                    </div>
                                ) : (
                                    <div className="py-10 text-center text-slate-400">
                                        Chưa có dịch vụ nào để hiển thị.
                                    </div>
                                )}
                            </div>
                        </>
                    ) : isServiceSearch ? (
                        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3.5 sm:gap-4">
                            <AnimatePresence>
                                {serviceCards.map((item) => (
                                    <motion.div
                                        key={`${item.provider.profileId}-${item.mainPackage.serviceId || item.mainPackage.packageId}`}
                                        layout
                                        initial={{ opacity: 0, scale: 0.96 }}
                                        animate={{ opacity: 1, scale: 1 }}
                                        exit={{ opacity: 0, scale: 0.96 }}
                                    >
                                        <SearchServiceCard item={item} />
                                    </motion.div>
                                ))}
                            </AnimatePresence>
                        </div>
                    ) : (
                        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3.5 sm:gap-4">
                            <AnimatePresence>
                                {providers.length > 0 ? (
                                    providers.map((provider) => (
                                        <motion.div
                                            key={provider.profileId}
                                            layout
                                            initial={{ opacity: 0, scale: 0.96 }}
                                            animate={{ opacity: 1, scale: 1 }}
                                            exit={{ opacity: 0, scale: 0.96 }}
                                        >
                                            <ShopCard provider={provider} />
                                        </motion.div>
                                    ))
                                ) : (
                                    <div className="col-span-full py-12 text-center text-slate-400">
                                        <Store className="mx-auto mb-3 w-10 h-10 text-slate-300" />
                                        Không tìm thấy nhà cung cấp dịch vụ nào phù hợp với yêu cầu.
                                    </div>
                                )}
                            </AnimatePresence>
                        </div>
                    )}
                </section>
            </main>
        </div>
    );
}