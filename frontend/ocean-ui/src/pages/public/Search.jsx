import { AnimatePresence, motion } from "framer-motion";
import {
    CalendarDays,
    Check,
    Loader2,
    MapPin,
    Search,
    Star,
    X,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
    buildImageUrl,
    getAdminCategories,
    searchGuestServices,
} from "../../api/SearchApi";

import {
    getAllProvinces,
    getCommunesByProvince,
} from "../../api/AreaApi";
const fallbackServiceImage = "/service/dondep.jpg";

const resolveUrl = (url) => {
    if (!url) return null;
    return buildImageUrl(url);
};

//Lấy id cửa hàng từ package (frontend lấy id này để ghép package với đúng cửa hàng)
const getProviderIdFromPackage = (pkg) => {
    return pkg.categoryProviderId || pkg.providerId || null;
};


//Hàm chọn ảnh cho card dịch vụ theo thứ tự ưu tiên
const getImageUrl = (item, provider) => {
    return (
        resolveUrl(item.thumbnail) ||
        resolveUrl(item.imageUrl) ||
        resolveUrl(item.serviceImageUrl) ||
        resolveUrl(provider?.coverUrl) ||
        fallbackServiceImage
    );
};


//Hàm ghép provider với package (provider.profileID===Package.providerId)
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

//Không hiển thị nnhều gói cùng một dịch vụ
const groupPackagesByService = (provider, packages = []) => {
    const groupedByService = new Map();

    packages.forEach((pkg) => {
        const serviceKey =
            pkg.serviceId ||
            pkg.serviceName ||
            pkg.categoryName ||
            pkg.packageId;

        if (!groupedByService.has(serviceKey)) {
            groupedByService.set(serviceKey, {
                mainPackage: pkg,
                provider,
            });
        }
    });

    return Array.from(groupedByService.values());
};

const SearchServiceCard = ({
    item,
    provinceMap,
    communeMap,
}) => {

    const navigate = useNavigate();
    const { provider, mainPackage } = item;
    const provinceName =
        provinceMap[provider?.provinceCode] || null;

    const communeName =
        communeMap[provider?.communeCode] || null;

    const providerLocation =
        [communeName, provinceName]
            .filter(Boolean)
            .join(", ") || "Chưa cập nhật";

    const providerAvatar =
        resolveUrl(provider?.avatarUrl) ||
        resolveUrl(mainPackage.providerAvatar) ||
        "/avatar-icon.svg";

    const serviceName =
        mainPackage.serviceName ||
        mainPackage.categoryName ||
        mainPackage.name ||
        "Dịch vụ";

    return (
        <div
            onClick={() => navigate("/login")}
            className="w-full overflow-hidden rounded-xl border border-sky/30 bg-white shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-md cursor-pointer select-none group"
        >
            <div className="relative h-36 w-full overflow-hidden bg-sky/20">
                <img
                    src={getImageUrl(mainPackage, provider)}
                    alt={serviceName}
                    className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                    onError={(e) => {
                        e.currentTarget.src = fallbackServiceImage;
                    }}
                />

                {(mainPackage.adminCategoryName || mainPackage.categoryName) && (
                    <span className="absolute bottom-2 left-2 rounded-md bg-navy/85 px-2 py-1 text-[10px] font-bold text-beige">
                        {mainPackage.adminCategoryName || mainPackage.categoryName}
                    </span>
                )}
            </div>

            <div className="p-2">
                <div className="mb-2 flex items-center gap-2 border-b border-sky/10 pb-1">
                    <img
                        src={providerAvatar}
                        alt={provider?.shopName || mainPackage.providerName || "Cửa hàng"}
                        className="h-9 w-9 rounded-full border border-sky/30 object-cover"
                        onError={(e) => {
                            e.currentTarget.src = "/avatar-icon.svg";
                        }}
                    />

                    <span className="flex-1 truncate text-[13px] font-extrabold text-teal">
                        {provider?.shopName || mainPackage.providerName || "Cửa hàng"}
                    </span>
                </div>

                <h4 className="min-h-[42px] text-sm font-semibold leading-5 text-navy line-clamp-2">
                    {serviceName}
                </h4>

                <div className="mt-1 flex min-w-0 items-center gap-1 text-[11px] text-teal/80">
                    <MapPin
                        size={12}
                        className="shrink-0"
                    />

                    <span
                        className="min-w-0 flex-1 truncate"
                        title={providerLocation}
                    >
                        {providerLocation}
                    </span>
                </div>

                <div className="border-t border-sky/15 pt-0.5">
                    <div className="flex flex-wrap items-center gap-1 text-[11px] text-navy/70">
                        <Star
                            size={12}
                            className="fill-amber-500 stroke-amber-500"
                        />

                        <span className="font-bold text-amber-500">
                            {Number(
                                mainPackage.serviceRatingAvg ?? 0
                            ).toFixed(1)}
                        </span>

                        <span>
                            ({mainPackage.serviceRatingCount ?? 0} đánh giá)
                        </span>

                        <span>•</span>

                        <span>
                            Đã đặt {mainPackage.serviceBookingCount ?? 0}
                        </span>
                    </div>

                    <div className="mt-3">
                        <button
                            type="button"
                            onClick={(e) => {
                                e.stopPropagation();
                                navigate("/login");
                            }}
                            className="flex h-9 w-full items-center justify-center gap-1.5 rounded-lg bg-teal text-xs font-extrabold text-white hover:bg-teal/90"
                        >
                            <CalendarDays size={15} />
                            Đặt ngay
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
};

const ProviderGridCard = ({ provider, onClick }) => (
    <div
        onClick={onClick}
        className="flex flex-col items-center rounded-xl border border-sky/20 bg-gray-50/40 p-3 text-center transition-all duration-300 hover:border-teal/50 hover:bg-white hover:shadow-md cursor-pointer select-none group"
    >
        <img
            src={resolveUrl(provider.avatarUrl) || "/placeholder-avatar.jpg"}
            alt={provider.shopName || "Cửa hàng"}
            className="h-14 w-14 rounded-full border-2 border-sky/10 object-cover shadow-sm transition-transform duration-300 group-hover:scale-105 sm:h-16 sm:w-16"
            onError={(e) => {
                e.currentTarget.src = "/placeholder-avatar.jpg";
            }}
        />

        <h3 className="mt-2 flex h-8 w-full items-center justify-center text-xs font-extrabold leading-tight text-navy line-clamp-2 group-hover:text-teal sm:mt-3">
            {provider.shopName || "Cửa hàng"}
        </h3>

        {provider.serviceCategoryName && (
            <p className="mt-1 text-[10px] text-teal line-clamp-1">
                {provider.serviceCategoryName}
            </p>
        )}

        <span
            className={`mt-2 rounded-full px-2.5 py-0.5 text-[10px] font-bold ${provider.isOpen
                ? "bg-emerald-50 text-emerald-600"
                : "bg-gray-100 text-gray-400"
                }`}
        >
            {provider.isOpen ? "Đang mở cửa" : "Đã đóng cửa"}
        </span>
    </div>
);

export default function SearchPage() {
    const navigate = useNavigate();

    const [searchInput, setSearchInput] = useState("");
    const [searchedKeyword, setSearchedKeyword] = useState("");
    const [providers, setProviders] = useState([]);
    const [packages, setPackages] = useState([]);
    const [categoryProviders, setCategoryProviders] = useState([]);
    const [categoryPackages, setCategoryPackages] = useState([]);
    const [categories, setCategories] = useState([]);
    const [selectedCategoryId, setSelectedCategoryId] = useState(null);
    const [loading, setLoading] = useState(false);
    const [toast, setToast] = useState(null);
    const [provinceMap, setProvinceMap] = useState({});
    const [communeMap, setCommuneMap] = useState({});

    const providersWithPackages = useMemo(() => {
        return buildProvidersWithPackages(providers, packages);
    }, [providers, packages]);

    const keywordServiceCards = useMemo(() => {
        return providersWithPackages.flatMap((provider) =>
            groupPackagesByService(provider, provider.matchedPackages || [])
        );
    }, [providersWithPackages]);

    const categoryProvidersWithPackages = useMemo(() => {
        return buildProvidersWithPackages(categoryProviders, categoryPackages);
    }, [categoryProviders, categoryPackages]);

    const categoryServiceCards = useMemo(() => {
        return categoryProvidersWithPackages.flatMap((provider) =>
            groupPackagesByService(provider, provider.matchedPackages || [])
        );
    }, [categoryProvidersWithPackages]);

    const visibleServiceCards =
        selectedCategoryId === null ? keywordServiceCards : categoryServiceCards;

    const visibleProviders =
        selectedCategoryId === null ? [] : categoryProvidersWithPackages;


    //Load danh mục khi mở trang
    useEffect(() => {
        const loadCategories = async () => {
            try {
                const data = await getAdminCategories();
                const list = Array.isArray(data) ? data : [];

                setCategories(
                    list.filter(
                        (category) =>
                            category.isActive !== false &&
                            (category.parentId === null ||
                                category.parentId === undefined)
                    )
                );
            } catch (error) {
                console.error("Load categories error:", error);
                setCategories([]);
            }
        };

        loadCategories();
    }, []);

    useEffect(() => {
        const loadProvinces = async () => {
            try {
                const data = await getAllProvinces();

                const map = {};

                (Array.isArray(data) ? data : [])
                    .forEach((province) => {
                        map[province.code] = province.name;
                    });

                setProvinceMap(map);
            } catch (error) {
                console.error(
                    "Load provinces error:",
                    error
                );

                setProvinceMap({});
            }
        };

        loadProvinces();
    }, []);


    useEffect(() => {
        const loadCommunes = async () => {

            const allProviders = [
                ...providers,
                ...categoryProviders,
            ];

            const provinceCodes = [
                ...new Set(
                    allProviders
                        .map(
                            (provider) =>
                                provider?.provinceCode
                        )
                        .filter(Boolean)
                ),
            ];

            if (provinceCodes.length === 0) {
                setCommuneMap({});
                return;
            }

            try {
                const results = await Promise.all(
                    provinceCodes.map(
                        (provinceCode) =>
                            getCommunesByProvince(
                                provinceCode
                            )
                    )
                );

                const map = {};

                results
                    .flat()
                    .forEach((commune) => {
                        map[commune.code] =
                            commune.name;
                    });

                setCommuneMap(map);
            } catch (error) {
                console.error(
                    "Load communes error:",
                    error
                );

                setCommuneMap({});
            }
        };

        loadCommunes();
    }, [providers, categoryProviders]);

    const triggerToast = (message, type = "success") => {
        setToast({ message, type });
        setTimeout(() => setToast(null), 3500);
    };


    /*
    Khi khách nhập->tìm sẽ gọi hàm searchGuestServices (GET /api/search/guest?keyword=)
    Backend trả providers, packages -> frontend lưu vào providers, packages
     */
    const loadByKeyword = async (keywordValue) => {
        const keyword = keywordValue.trim();

        if (!keyword) {
            setSearchedKeyword("");
            setProviders([]);
            setPackages([]);
            setCategoryProviders([]);
            setCategoryPackages([]);
            setSelectedCategoryId(null);
            return;
        }

        try {
            setLoading(true);
            setSelectedCategoryId(null);
            setSearchedKeyword(keyword);

            const data = await searchGuestServices({ keyword });

            setProviders(Array.isArray(data?.providers) ? data.providers : []);
            setPackages(Array.isArray(data?.packages) ? data.packages : []);
            setCategoryProviders([]);
            setCategoryPackages([]);
        } catch (error) {
            console.error("Search error:", error);
            triggerToast("Không thể tải dữ liệu tìm kiếm.", "error");
            setProviders([]);
            setPackages([]);
            setCategoryProviders([]);
            setCategoryPackages([]);
        } finally {
            setLoading(false);
        }
    };



    //GET /api/search/guest?keyword=&categoryId=1
    const loadByCategory = async (categoryId) => {
        try {
            setLoading(true);
            setSelectedCategoryId(categoryId);

            const data = await searchGuestServices({
                keyword: "",
                categoryId,
            });

            setCategoryProviders(
                Array.isArray(data?.providers) ? data.providers : []
            );
            setCategoryPackages(
                Array.isArray(data?.packages) ? data.packages : []
            );
        } catch (error) {
            console.error("Category search error:", error);
            triggerToast("Không thể tải dữ liệu loại dịch vụ.", "error");
            setCategoryProviders([]);
            setCategoryPackages([]);
        } finally {
            setLoading(false);
        }
    };

    const handleSearch = async () => {
        await loadByKeyword(searchInput);
    };


    //Bấm tất cả thì selectedCategoryId = null và quay lại kq tìm kiếm theo từ khóa
    const handleCategoryClick = async (categoryId) => {
        if (categoryId === null) {
            setSelectedCategoryId(null);
            return;
        }

        await loadByCategory(categoryId);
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
        setCategoryProviders([]);
        setCategoryPackages([]);
        setSelectedCategoryId(null);
    };

    return (
        <div className="min-h-screen bg-beige/50 pb-12 select-none text-slate-800 font-sans selection:bg-[#CBD9E6] selection:text-[#2F416D]">
            <AnimatePresence>
                {toast && (
                    <motion.div
                        initial={{ opacity: 0, y: -50, scale: 0.9 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: -20, scale: 0.9 }}
                        className={`fixed left-1/2 top-6 z-[100] flex -translate-x-1/2 items-center gap-3 rounded-2xl border px-6 py-4 shadow-xl ${toast.type === "error"
                            ? "border-red-200 bg-red-50 text-red-800"
                            : "border-emerald-200 bg-emerald-50 text-emerald-800"
                            }`}
                    >
                        {toast.type === "error" ? (
                            <div className="flex h-6 w-6 items-center justify-center rounded-full bg-red-500 font-bold text-white">
                                !
                            </div>
                        ) : (
                            <Check className="h-5 w-5 text-emerald-600" />
                        )}

                        <span className="text-sm font-semibold">{toast.message}</span>
                    </motion.div>
                )}
            </AnimatePresence>

            <main className="mx-auto max-w-8xl px-4 pt-6 sm:px-6 xl:px-20">
                <section className="mb-6 w-full rounded-2xl border border-sky/20 bg-white p-4 shadow-sm sm:p-5">
                    <div className="mb-4 flex flex-col items-start justify-between gap-6 border-b border-sky/20 pb-4 md:flex-row md:items-end">
                        <div>
                            <div className="flex items-center gap-1">
                                <div className="rounded-xl p-1 text-navy">
                                    <Search size={20} className="stroke-[2.5]" />
                                </div>

                                <h2 className="text-base font-extrabold uppercase tracking-tight text-navy sm:text-lg">
                                    Tìm kiếm dịch vụ quanh bạn
                                </h2>
                            </div>
                        </div>

                        <div className="relative flex w-full gap-2 md:w-[560px]">
                            <div className="relative flex-1">
                                <input
                                    type="text"
                                    placeholder="Nhập tên dịch vụ cần tìm"
                                    value={searchInput}
                                    onChange={(e) => setSearchInput(e.target.value)}
                                    onKeyDown={handleKeyDown}
                                    className="w-full rounded-xl border border-sky/40 bg-white py-3 pl-10 pr-10 text-sm focus:outline-none focus:ring-2 focus:ring-teal"
                                />

                                <Search className="absolute left-3 top-3.5 h-4 w-4 text-teal/70" />

                                {searchInput && (
                                    <button
                                        type="button"
                                        onClick={handleClearSearch}
                                        className="absolute right-3 top-3 rounded-full p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
                                    >
                                        <X className="h-4 w-4" />
                                    </button>
                                )}
                            </div>

                            <button
                                type="button"
                                onClick={handleSearch}
                                className="flex items-center justify-center rounded-xl bg-teal px-4 py-3 text-white transition-all hover:bg-teal/90"
                            >
                                <Search size={18} />
                            </button>
                        </div>
                    </div>

                    <div className="mb-4 flex flex-wrap gap-2">
                        <button
                            onClick={() => handleCategoryClick(null)}
                            className={`rounded-full border px-4 py-2 text-xs font-bold transition-all ${selectedCategoryId === null
                                ? "border-teal bg-teal text-white shadow-sm"
                                : "border-sky/30 bg-white text-gray-500 hover:border-teal/50 hover:text-teal"
                                }`}
                        >
                            Tất cả
                        </button>

                        {categories.map((category) => (
                            <button
                                key={category.categoryId}
                                onClick={() => handleCategoryClick(category.categoryId)}
                                className={`rounded-full border px-4 py-2 text-xs font-bold transition-all ${String(selectedCategoryId) ===
                                    String(category.categoryId)
                                    ? "border-teal bg-teal text-white shadow-sm"
                                    : "border-sky/30 bg-white text-gray-500 hover:border-teal/50 hover:text-teal"
                                    }`}
                            >
                                {category.name}
                            </button>
                        ))}
                    </div>

                    {loading ? (
                        <div className="flex flex-col items-center justify-center py-16 text-slate-500">
                            <Loader2 className="h-8 w-8 animate-spin text-navy" />
                            <p className="mt-3 text-sm font-semibold">
                                Đang tải dữ liệu...
                            </p>
                        </div>
                    ) : !searchedKeyword && selectedCategoryId === null ? (
                        <div className="py-16 text-center text-slate-400">
                            <Search className="mx-auto mb-3 h-10 w-10 text-slate-300" />
                            Nhập dịch vụ bạn cần tìm kiếm
                        </div>
                    ) : (
                        <>
                            {selectedCategoryId !== null && visibleProviders.length > 0 && (
                                <div className="mb-6">
                                    <h4 className="mb-3 text-xs font-extrabold uppercase text-navy">
                                        Cửa hàng thuộc loại dịch vụ
                                    </h4>

                                    <div className="grid grid-cols-3 gap-2 sm:grid-cols-4 sm:gap-3 md:grid-cols-5 lg:grid-cols-6">
                                        <AnimatePresence>
                                            {visibleProviders.map((provider) => (
                                                <motion.div
                                                    key={provider.profileId}
                                                    layout
                                                    initial={{ opacity: 0, scale: 0.96 }}
                                                    animate={{ opacity: 1, scale: 1 }}
                                                    exit={{ opacity: 0, scale: 0.96 }}
                                                >
                                                    <ProviderGridCard
                                                        provider={provider}
                                                        onClick={() => navigate("/login")}
                                                    />
                                                </motion.div>
                                            ))}
                                        </AnimatePresence>
                                    </div>
                                </div>
                            )}

                            {visibleServiceCards.length > 0 ? (
                                <div>
                                    <h4 className="mb-3 text-xs font-extrabold uppercase text-navy">
                                        {selectedCategoryId === null
                                            ? "Dịch vụ phù hợp"
                                            : "Dịch vụ thuộc loại dịch vụ"}
                                    </h4>

                                    <div className="grid grid-cols-2 gap-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-6 xl:grid-cols-6">                                        <AnimatePresence>
                                        {visibleServiceCards.map((item) => (
                                            <motion.div
                                                key={`${item.provider.profileId}-${item.mainPackage.serviceId ||
                                                    item.mainPackage.packageId
                                                    }`}
                                                layout
                                                initial={{ opacity: 0, scale: 0.96 }}
                                                animate={{ opacity: 1, scale: 1 }}
                                                exit={{ opacity: 0, scale: 0.96 }}
                                            >
                                                <SearchServiceCard
                                                    item={item}
                                                    provinceMap={provinceMap}
                                                    communeMap={communeMap}
                                                />
                                            </motion.div>
                                        ))}
                                    </AnimatePresence>
                                    </div>
                                </div>
                            ) : (
                                <div className="py-16 text-center text-slate-400">
                                    <Search className="mx-auto mb-3 h-10 w-10 text-slate-300" />
                                    Không tìm thấy dịch vụ phù hợp.
                                </div>
                            )}
                        </>
                    )}
                </section>
            </main>
        </div>
    );
}
