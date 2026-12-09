import {
    ArrowLeft,
    ArrowRight,
    ArrowDownUp,
    Check,
    ChevronDown,
    MapPin,
    Search,
    SlidersHorizontal,
    Store,
    X
} from "lucide-react";
import {
    useEffect,
    useMemo,
    useRef,
    useState,
} from "react";
import {
    useLocation,
    useNavigate,
    useSearchParams,
} from "react-router-dom";
import {
    getCachedProvinces as getAllProvinces,

    getCachedCommunesByProvince
        as getCommunesByProvince,

} from "../../api/areaSearchCache";
import { getAdminCategories, getProvidersByAdminCategory, searchServicesFull } from "../../api/SearchApi";
import { resolveApiUrl } from "../../utils/apiUrl";
import ProviderServiceCard from "../../components/card/ProviderServiceCard";
import ServiceCard from "../../components/card/ServiceCard";
import { getPublicProviderProfile } from "../../api/ProviderApi";
const PAGE_SIZE = 20;

function formatCurrency(value) {
    if (value === null || value === undefined || value === "") return "Liên hệ";
    const amount = Number(value);
    return Number.isFinite(amount) ? `${amount.toLocaleString("vi-VN")}đ` : "Liên hệ";
}

export default function SearchResult() {
    const [searchParams, setSearchParams] = useSearchParams();
    const navigate = useNavigate();
    const location = useLocation();

    const searchRequestId =
        location.state?.searchRequestId ?? null;

    const handleGoBack = () => {
        if (window.history.state?.idx > 0) {
            navigate(-1);
        } else {
            navigate("/user");
        }
    };
    const keyword = searchParams.get("q") || "";
    const categoryId = searchParams.get("cat") || "";
    const provinceCode = searchParams.get("province") || "";
    const communeCode = searchParams.get("ward") || "";

    const [services, setServices] = useState([]);
    const [providerProfiles, setProviderProfiles] = useState({});
    const [totalElements, setTotalElements] = useState(0);
    const [categories, setCategories] = useState([]);
        const [
        categoryProviderState,
        setCategoryProviderState,
    ] = useState({
        categoryId: null,
        providers: [],
    });

    const categoryProviders = useMemo(() => {

        if (
            !categoryId ||
            categoryProviderState.categoryId !== categoryId
        ) {
            return [];
        }

        return categoryProviderState.providers;

    }, [
        categoryId,
        categoryProviderState,
    ]);
    const [provinceNames, setProvinceNames] = useState({});
    const [communeNames, setCommuneNames] = useState({});

    const [filterOpen, setFilterOpen] = useState(false);
    const [showAllProviders, setShowAllProviders] = useState(false);

    // Bộ lọc đang được áp dụng
    const [priceFilter, setPriceFilter] = useState({
        minPrice: "",
        maxPrice: "",
        hasDiscount: false,
    });

    const {
        minPrice,
        maxPrice,
        hasDiscount,
    } = priceFilter;

    // Bộ lọc đang chỉnh trong bảng
    const [draftFilter, setDraftFilter] = useState({
        minPrice: "",
        maxPrice: "",
        hasDiscount: false,
    });

    // Mặc định: Phổ biến nhất
    const [sortBy, setSortBy] = useState("POPULAR");
    const [sortOpen, setSortOpen] = useState(false);
    const [filterError, setFilterError] = useState("");
    const [page, setPage] = useState(0);
    const [retryVersion, setRetryVersion] = useState(0);
    // ========================================================
    // SEARCH REQUEST STATE
    // ========================================================
    const searchKey = JSON.stringify([
        keyword,
        categoryId,
        provinceCode,
        communeCode,
        minPrice,
        maxPrice,
        hasDiscount,
        sortBy,
        page,
        searchRequestId,
        retryVersion,
    ]);

    const [
        searchState,
        setSearchState,
    ] = useState(() => ({

        key: searchKey,

        loading: true,

        error: null,
    }));

    if (searchState.key !== searchKey) {

        setSearchState({

            key: searchKey,

            loading: true,

            error: null,
        });
    }

    const loading =
        searchState.loading;

    const error =
        searchState.error;

    const requestIdRef = useRef(0);
    const searchAbortRef = useRef(null);
    const sortRef = useRef(null);
    const filterRef = useRef(null);

    useEffect(() => {
        const handleClickOutside = (event) => {
            if (
                sortRef.current &&
                !sortRef.current.contains(event.target)
            ) {
                setSortOpen(false);
            }

            if (
                filterRef.current &&
                !filterRef.current.contains(event.target)
            ) {
                setFilterOpen(false);
            }
        };

        document.addEventListener("mousedown", handleClickOutside);

        return () => {
            document.removeEventListener("mousedown", handleClickOutside);
        };
    }, []);

    const updateParams = (updates) => {
        const params = new URLSearchParams(searchParams);
        for (const [key, value] of Object.entries(updates)) {
            if (value === null || value === undefined || value === "") params.delete(key);
            else params.set(key, String(value));
        }
        setPage(0);
        setShowAllProviders(false);
        setSearchParams(params);
    };

    
    const handleApplyFilter = () => {
        const min = draftFilter.minPrice.trim();
        const max = draftFilter.maxPrice.trim();

        if (
            (min !== "" && (!/^\d+$/.test(min) || !Number.isSafeInteger(Number(min)))) ||
            (max !== "" && (!/^\d+$/.test(max) || !Number.isSafeInteger(Number(max))))
        ) {
            setFilterError("Vui lòng nhập số tiền hợp lệ.");
            return;
        }

        if (
            min !== "" &&
            max !== "" &&
            Number(min) > Number(max)
        ) {
            setFilterError("Giá từ không được lớn hơn giá đến.");
            return;
        }

        setFilterError("");

        setPriceFilter({
            minPrice: min,
            maxPrice: max,
            hasDiscount: draftFilter.hasDiscount,
        });

        setPage(0);
        setShowAllProviders(false);
        setFilterOpen(false);
    };

    // Đặt lại toàn bộ điều kiện lọc giá và ưu đãi
    const handleResetFilter = () => {
        const emptyFilter = {
            minPrice: "",
            maxPrice: "",
            hasDiscount: false,
        };

        setDraftFilter(emptyFilter);
        setPriceFilter(emptyFilter);
        setFilterError("");

        setPage(0);
        setShowAllProviders(false);
    };

    const handleRemovePriceFilter = () => {
        setPriceFilter((prev) => ({
            ...prev,
            minPrice: "",
            maxPrice: "",
        }));

        setDraftFilter((prev) => ({
            ...prev,
            minPrice: "",
            maxPrice: "",
        }));

        setPage(0);
        setShowAllProviders(false);
    };

    const handleRemoveDiscountFilter = () => {
        setPriceFilter((prev) => ({
            ...prev,
            hasDiscount: false,
        }));

        setDraftFilter((prev) => ({
            ...prev,
            hasDiscount: false,
        }));

        setPage(0);
        setShowAllProviders(false);
    };



    useEffect(() => {
        let active = true;
        getAdminCategories()
            .then((data) => { if (active) setCategories(Array.isArray(data) ? data : []); })
            .catch((err) => console.error("LOAD CATEGORIES ERROR:", err));
        getAllProvinces()
            .then((data) => {
                if (!active || !Array.isArray(data)) return;
                setProvinceNames(Object.fromEntries(data.map((item) => [String(item.code), item.name])));
            })
            .catch((err) => console.error("LOAD PROVINCES ERROR:", err));
        return () => { active = false; };
    }, []);

    useEffect(() => {

        if (!categoryId) {
            return;
        }

        let active = true;

        getProvidersByAdminCategory(categoryId)

            .then((data) => {

                if (!active) {
                    return;
                }

                setCategoryProviderState({

                    categoryId,

                    providers:
                        Array.isArray(data)
                            ? data
                            : [],
                });
            })

            .catch((error) => {

                if (!active) {
                    return;
                }

                console.error(
                    "LOAD CATEGORY PROVIDERS ERROR:",
                    error
                );

                setCategoryProviderState({

                    categoryId,

                    providers: [],
                });
            });

        return () => {

            active = false;
        };

    }, [categoryId]);

    // ========================================================
    // LOAD SEARCH RESULTS
    // ========================================================

    useEffect(() => {

        const controller =
            new AbortController();

        searchAbortRef.current?.abort();

        searchAbortRef.current =
            controller;

        const requestId =
            ++requestIdRef.current;


        searchServicesFull(
            {
                keyword:
                    keyword.trim(),

                adminCategoryId:
                    categoryId || null,

                providerIds: [],

                provinceCode:
                    provinceCode || null,

                communeCode:
                    communeCode || null,

                minPrice:
                    minPrice === ""
                        ? null
                        : Number(minPrice),

                maxPrice:
                    maxPrice === ""
                        ? null
                        : Number(maxPrice),

                hasDiscount,

                sortBy,

                page,

                size: PAGE_SIZE,
            },
            {
                signal:
                    controller.signal,
            }
        )

            .then((data) => {

                // Bỏ qua response đã hết hiệu lực.

                if (
                    controller.signal.aborted ||
                    requestId !== requestIdRef.current
                ) {
                    return;
                }


                const content =
                    Array.isArray(data)

                        ? data

                        : Array.isArray(data?.content)

                            ? data.content

                            : [];


                setServices(content);

                setTotalElements(
                    Number(
                        data?.totalElements ??
                        content.length
                    )
                );

                setSearchState({

                    key: searchKey,

                    loading: false,

                    error: null,
                });


                // Giữ nguyên sự kiện cập nhật
                // lịch sử tìm kiếm.

                if (
                    keyword.trim() &&
                    page === 0
                ) {

                    window.dispatchEvent(
                        new CustomEvent(
                            "search-history-updated"
                        )
                    );
                }
            })

            .catch((error) => {

                if (
                    controller.signal.aborted ||
                    requestId !== requestIdRef.current ||
                    error?.code === "ERR_CANCELED"
                ) {
                    return;
                }

                console.error(
                    "SEARCH ERROR:",
                    error
                );

                setServices([]);

                setTotalElements(0);

                setSearchState({

                    key: searchKey,

                    loading: false,

                    error:
                        error?.response?.data?.message ||
                        error?.message ||
                        "Không thể tải kết quả tìm kiếm",
                });
            })

            .finally(() => {

                if (
                    searchAbortRef.current === controller
                ) {

                    searchAbortRef.current =
                        null;
                }
            });


        // ====================================================
        // CLEANUP
        // ====================================================

        return () => {

            requestIdRef.current += 1;

            controller.abort();

            if (
                searchAbortRef.current === controller
            ) {

                searchAbortRef.current =
                    null;
            }
        };

    }, [
        keyword,
        categoryId,
        provinceCode,
        communeCode,
        minPrice,
        maxPrice,
        hasDiscount,
        sortBy,
        page,
        searchKey,
    ]);


    // ========================================================
    // RETRY SEARCH
    // ========================================================

    const handleRetrySearch = () => {

        setRetryVersion(
            (previous) => previous + 1
        );
    };
    // ========================================================
    // NORMALIZE PROVINCE CODES
    // ========================================================

    const provinceCodesKey = useMemo(() => {

        const codes = [
            ...new Set([

                provinceCode,

                ...services.map(
                    (service) =>
                        service.provinceCode ||
                        service.province
                ),

            ]
                .filter(Boolean)
                .map(String)
            ),
        ];

        return JSON.stringify(
            codes.sort()
        );

    }, [
        provinceCode,
        services,
    ]);


    // ========================================================
    // LOAD COMMUNE NAMES
    // ========================================================

    useEffect(() => {

        const codes =
            JSON.parse(provinceCodesKey);

        if (codes.length === 0) {
            return;
        }

        let active = true;

        Promise.all(

            codes.map(
                (code) =>
                    getCommunesByProvince(code)
                        .catch(() => [])
            )

        )
            .then((groups) => {

                if (!active) {
                    return;
                }

                const all =
                    groups
                        .flat()
                        .filter(Boolean);

                const names =
                    Object.fromEntries(

                        all.map(
                            (item) => [
                                String(item.code),
                                item.name,
                            ]
                        )
                    );

                setCommuneNames(names);
            });

        return () => {

            active = false;
        };

    }, [provinceCodesKey]);

    const cardItems = useMemo(() => {
        const result = services.map((service) => ({
            id: service.serviceId,
            serviceId: service.serviceId,
            title: service.serviceName,
            image: resolveApiUrl(service.thumbnail) || "",
            isDiscount: service.hasDiscount === true,
            discountType: service.discountType,
            discountPercent: service.discountType === "PERCENT" ? Number(service.discountValue) : null,
            discountValue: service.discountValue,
            oldPrice: service.hasDiscount && service.originalMinPrice != null ? formatCurrency(service.originalMinPrice) : null,
            price: service.hasDiscount
                ? (service.discountedMinPrice != null ? `Từ ${formatCurrency(service.discountedMinPrice)}` : "Liên hệ")
                : (service.minPrice != null ? `Từ ${formatCurrency(service.minPrice)}` : "Liên hệ"),
            rating: Number(service.ratingAvg ?? 0),
            reviewCount: Number(service.ratingCount ?? 0),
            bookingCount: Number(service.bookingCount ?? 0),
            providerAccountStatus: service.providerAccountStatus,
            currentOpen: service.currentOpen,
            provider: {
                profileId: service.providerId,
                name: service.providerName || "",
                avatar: resolveApiUrl(service.providerAvatar) || "",
            },
        }));
        return result;
    }, [services]);

    // ========================================================
    // LOAD THÔNG TIN NHÀ CUNG CẤP
    // Đồng bộ dữ liệu với ProviderStore.jsx
    // ========================================================

    const providerIdsKey = useMemo(() => {
        const ids = [
            ...new Set(
                services
                    .map((service) => service.providerId)
                    .filter((id) => id != null)
                    .map(String)
            ),
        ];

        return JSON.stringify(ids.sort());
    }, [services]);

    useEffect(() => {
        let active = true;

        const providerIds = JSON.parse(providerIdsKey);

        setProviderProfiles({});

        if (providerIds.length === 0) {
            return;
        }

        const loadProviderProfiles = async () => {
            const results = await Promise.allSettled(
                providerIds.map(async (id) => {
                    const profile =
                        await getPublicProviderProfile(id);

                    return [id, profile];
                })
            );

            if (!active) return;

            const profiles = {};

            results.forEach((result) => {
                if (result.status === "fulfilled") {
                    const [id, profile] = result.value;

                    profiles[id] = profile;
                } else {
                    console.error(
                        "LOAD PROVIDER PROFILE ERROR:",
                        result.reason
                    );
                }
            });

            setProviderProfiles(profiles);
        };

        void loadProviderProfiles();

        return () => {
            active = false;
        };
    }, [providerIdsKey]);

    const relatedProviders = useMemo(() => {
        const byId = new Map();

        const eligibleIds = new Set(
            services
                .filter((service) => service.providerId != null)
                .map((service) => String(service.providerId))
        );

        // Nhà cung cấp thuộc danh mục.
        for (const provider of categoryProviders) {
            const providerId =
                provider.profileId ??
                provider.providerId;

            if (providerId == null) continue;

            const key = String(providerId);

            if (!eligibleIds.has(key)) continue;

            byId.set(key, {
                ...provider,

                profileId: providerId,

                avatarUrl:
                    resolveApiUrl(
                        provider.avatarUrl ??
                        provider.avatar
                    ) || "",
            });
        }

        // Nhà cung cấp thuộc kết quả tìm kiếm.
        for (const service of services) {
            if (service.providerId == null) continue;

            const key = String(service.providerId);

            const existing = byId.get(key) || {};

            // Dữ liệu thật từ ProviderApi.
            const profile = providerProfiles[key] || {};

            byId.set(key, {
                ...existing,
                ...profile,

                profileId: service.providerId,

                shopName:
                    profile.shopName ||
                    existing.shopName ||
                    existing.name ||
                    service.providerName ||
                    "Nhà cung cấp",

                avatarUrl:
                    resolveApiUrl(profile.avatarUrl) ||
                    existing.avatarUrl ||
                    resolveApiUrl(service.providerAvatar) ||
                    "",

                // Điểm đánh giá thực tế của nhà cung cấp.
                ratingAvg:
                    profile.ratingAvg ??
                    existing.ratingAvg ??
                    null,

                // Tổng số lượt đánh giá.
                ratingCount:
                    profile.ratingCount ??
                    existing.ratingCount ??
                    null,

                // Tổng số lượt đặt của nhà cung cấp.
                bookingCount:
                    profile.bookingCount ??
                    existing.bookingCount ??
                    null,

                // Trạng thái mở cửa thực tế.
                currentOpen:
                    profile.isOpen ??
                    profile.currentOpen ??
                    existing.currentOpen ??
                    existing.isOpen ??
                    service.currentOpen ??
                    null,

                providerAccountStatus:
                    profile.status ??
                    profile.accountStatus ??
                    existing.providerAccountStatus ??
                    existing.accountStatus ??
                    service.providerAccountStatus ??
                    null,
            });
        }

        return [...byId.values()];

    }, [
        categoryProviders,
        services,
        providerProfiles,
    ]);

    const hasFilters = Boolean(
        keyword ||
        categoryId ||
        provinceCode ||
        communeCode ||
        priceFilter.minPrice !== "" ||
        priceFilter.maxPrice !== "" ||
        priceFilter.hasDiscount
    );
    const selectedCategory = categories.find((category) => String(category.categoryId) === String(categoryId));
    const locationLabel = [

        communeCode

            ? (
                provinceCodesKey !== "[]"

                    ? communeNames[String(communeCode)] ||
                      communeCode

                    : communeCode
            )

            : "",

        provinceCode

            ? provinceNames[String(provinceCode)] ||
              provinceCode

            : "",

    ]
        .filter(Boolean)
        .join(", ");
    const totalPages = Math.ceil(totalElements / PAGE_SIZE);
    const PROVIDER_PREVIEW_COUNT = 10;

    const visibleProviders = showAllProviders
        ? relatedProviders
        : relatedProviders.slice(0, PROVIDER_PREVIEW_COUNT);

    return (
        <div className="min-h-screen bg-[#F8FAFB] pb-12 text-[#2F416D]">
            <main className="mx-auto max-w-8xl px-4 pt-5 sm:px-6 xl:px-20">
                
                <header className="mb-5">
                    {/* ĐỀ MỤC ĐỒNG BỘ VỚI BOOKING HISTORY */}
                    <div className="flex items-center gap-3">
                        {/* Nút quay lại */}
                        <button
                            type="button"
                            onClick={handleGoBack}
                            title="Quay lại"
                            aria-label="Quay lại trang trước"
                            className="
                                flex h-9 w-9 shrink-0
                                items-center justify-center
                                rounded-xl
                                border border-[#E0E8F3]
                                bg-[#EDF3FB]
                                text-[#2F416D]
                                transition-all duration-200
                                hover:border-[#C7D5EA]
                                hover:bg-[#E3EBF7]
                                active:scale-95
                            "
                        >
                            <ArrowLeft size={19} strokeWidth={1.8} />
                        </button>

                        {/* Tên trang */}
                        <h1 className="text-[18px] font-bold tracking-tight text-[#2F416D]">
                            Kết quả tìm kiếm
                        </h1>
                    </div>

                    {hasFilters && (
                        <div className="mt-3 flex flex-wrap items-center gap-2 text-xs">
                            <span className="font-medium text-gray-400">Đang tìm:</span>
                            {keyword && (
                                <span className="inline-flex items-center gap-1.5 rounded-full border border-[#C9DCE4] bg-[#EAF3F6] px-3 py-1.5 font-bold text-[#587C8D]">
                                    <Search size={12} />{keyword}
                                    <button type="button" onClick={() => updateParams({ q: null })} aria-label="Xóa từ khóa" className="ml-1 hover:text-[#2F416D]"><X size={12} /></button>
                                </span>
                            )}
                            {locationLabel && (
                                <span className="inline-flex items-center gap-1.5 rounded-full border border-[#DDE5EC] bg-white px-3 py-1.5 text-[#587C8D]">
                                    <MapPin size={12} />{locationLabel}
                                    <button type="button" onClick={() => updateParams({ province: null, ward: null })} aria-label="Xóa bộ lọc khu vực" className="ml-1 hover:text-[#2F416D]"><X size={12} /></button>
                                </span>
                            )}
                            {selectedCategory && (
                                <span className="inline-flex items-center gap-1.5 rounded-full border border-[#DDE5EC] bg-white px-3 py-1.5 text-[#587C8D]">
                                    {selectedCategory.name}
                                    <button type="button" onClick={() => updateParams({ cat: null })} aria-label="Xóa danh mục" className="ml-1 hover:text-[#2F416D]"><X size={12} /></button>
                                </span>
                            )}
                            
                            {/* BỘ LỌC KHOẢNG GIÁ ĐÃ ÁP DỤNG */}
                            {(priceFilter.minPrice !== "" ||
                                priceFilter.maxPrice !== "") && (
                                <span className="inline-flex items-center gap-1.5 rounded-full border border-[#DDE5EC] bg-white px-3 py-1.5 text-[#587C8D]">

                                    {priceFilter.minPrice !== "" &&
                                    priceFilter.maxPrice !== ""
                                        ? `${formatCurrency(priceFilter.minPrice)} – ${formatCurrency(priceFilter.maxPrice)}`
                                        : priceFilter.minPrice !== ""
                                            ? `Từ ${formatCurrency(priceFilter.minPrice)}`
                                            : `Đến ${formatCurrency(priceFilter.maxPrice)}`}

                                    <button
                                        type="button"
                                        onClick={handleRemovePriceFilter}
                                        aria-label="Xóa bộ lọc khoảng giá"
                                        className="ml-1 transition-colors hover:text-[#2F416D]"
                                    >
                                        <X size={12} />
                                    </button>
                                </span>
                            )}

                            {/* BỘ LỌC ƯU ĐÃI ĐÃ ÁP DỤNG */}
                            {priceFilter.hasDiscount && (
                                <span className="inline-flex items-center gap-1.5 rounded-full border border-[#DDE5EC] bg-white px-3 py-1.5 text-[#587C8D]">

                                    Có ưu đãi

                                    <button
                                        type="button"
                                        onClick={handleRemoveDiscountFilter}
                                        aria-label="Xóa bộ lọc ưu đãi"
                                        className="ml-1 transition-colors hover:text-[#2F416D]"
                                    >
                                        <X size={12} />
                                    </button>
                                </span>
                            )}

                            {!loading && <span className="text-gray-400">— <strong className="text-[#2F416D]">{totalElements}</strong> dịch vụ được tìm thấy</span>}
                        </div>
                    )}
                </header>
                <div className="mb-5 flex flex-wrap items-center justify-between gap-3 border-b border-[#E4EAF0] pb-4">

                    {/* BỘ LỌC */}
                    <div ref={filterRef} className="relative">
                    <button
                        type="button"
                        onClick={() => {
                            if (!filterOpen) {
                                setDraftFilter({ ...priceFilter });
                                setFilterError("");
                                setSortOpen(false);
                            }

                            setFilterOpen((prev) => !prev);
                        }}
                        aria-expanded={filterOpen}
                        aria-haspopup="true"
                        className={`
                            flex h-10 min-w-[130px]
                            items-center justify-between gap-3
                            rounded-xl border bg-white
                            px-3.5
                            text-[12px] font-semibold text-[#2F416D]
                            shadow-[0_2px_8px_rgba(47,65,109,0.04)]
                            transition-all duration-200
                            hover:border-[#AFC4D2]
                            hover:shadow-[0_3px_12px_rgba(47,65,109,0.08)]
                            focus:outline-none
                            ${filterOpen
                                ? "border-[#587C8D] ring-2 ring-[#587C8D]/10"
                                : "border-[#DDE5EC]"
                            }
                        `}
                    >
                        <span className="flex items-center gap-2">
                            <SlidersHorizontal
                                size={14}
                                strokeWidth={1.8}
                                className="text-[#587C8D]"
                            />

                            Bộ lọc

                            {(priceFilter.minPrice !== "" ||
                                priceFilter.maxPrice !== "" ||
                                priceFilter.hasDiscount) && (
                                <span className="h-1.5 w-1.5 rounded-full bg-[#587C8D]" />
                            )}
                        </span>

                        <ChevronDown
                            size={15}
                            strokeWidth={1.8}
                            className={`
                                shrink-0 text-[#718096]
                                transition-transform duration-200
                                ${filterOpen ? "rotate-180" : ""}
                            `}
                        />
                    </button>


        {filterOpen && (
            <div
                className="
                    absolute left-0 top-full z-40 mt-2
                    w-[300px] max-w-[calc(100vw-32px)]
                    rounded-xl border border-[#E2E8F0]
                    bg-white p-4
                    shadow-[0_12px_35px_rgba(47,65,109,0.13)]
                "
            >

                <h3 className="mb-4 text-sm font-bold text-[#2F416D]">
                    Bộ lọc tìm kiếm
                </h3>

                {/* KHOẢNG GIÁ */}
                <label className="mb-2 block text-xs font-semibold text-[#2F416D]">
                    Khoảng giá (VNĐ)
                </label>

                <div className="flex items-center gap-2">
                    <input
                        type="text"
                        inputMode="numeric"
                        placeholder="Giá từ"
                        value={draftFilter.minPrice}
                        onChange={(event) =>
                            setDraftFilter((prev) => ({
                                ...prev,
                                minPrice: event.target.value,
                            }))
                        }
                        className="
                            h-10 w-0 min-w-0 flex-1
                            rounded-lg border border-[#DDE5EC]
                            bg-white px-3
                            text-[12px] font-medium text-[#2F416D]
                            placeholder:text-[#94A3B8]
                            outline-none
                            transition-all duration-200
                            hover:border-[#AFC4D2]
                            focus:border-[#587C8D]
                            focus:ring-2 focus:ring-[#587C8D]/10
                        "
                    />

                    <span className="text-gray-400">–</span>

                    <input
                        type="text"
                        inputMode="numeric"
                        placeholder="Giá đến"
                        value={draftFilter.maxPrice}
                        onChange={(event) =>
                            setDraftFilter((prev) => ({
                                ...prev,
                                maxPrice: event.target.value,
                            }))
                        }
                        className="
                            h-10 w-0 min-w-0 flex-1
                            rounded-lg border border-[#DDE5EC]
                            bg-white px-3
                            text-[12px] font-medium text-[#2F416D]
                            placeholder:text-[#94A3B8]
                            outline-none
                            transition-all duration-200
                            hover:border-[#AFC4D2]
                            focus:border-[#587C8D]
                            focus:ring-2 focus:ring-[#587C8D]/10
                        "
                    />
                </div>

                {/* ƯU ĐÃI */}
                <label className="mt-4 flex cursor-pointer items-center gap-2.5">
                    <input
                        type="checkbox"
                        checked={draftFilter.hasDiscount}
                        onChange={(event) =>
                            setDraftFilter((prev) => ({
                                ...prev,
                                hasDiscount: event.target.checked,
                            }))
                        }
                        className="h-4 w-4 accent-[#2F416D]"
                    />

                    <span className="text-xs font-medium text-[#2F416D]">
                        Chỉ dịch vụ đang có ưu đãi
                    </span>
                </label>

                {filterError && (
                    <p className="mt-3 text-xs text-red-500">
                        {filterError}
                    </p>
                )}

                {/* HÀNH ĐỘNG */}
                <div className="mt-5 flex gap-2">
                    <button
                        type="button"
                        onClick={handleResetFilter}
                        className="flex-1 rounded-lg border border-[#DDE5EC] bg-white px-3 py-2.5 text-xs font-semibold text-[#587C8D] transition hover:bg-[#F5F8FB]"
                    >
                        Đặt lại
                    </button>

                    <button
                        type="button"
                        onClick={handleApplyFilter}
                        className="flex-1 rounded-lg bg-[#2F416D] px-3 py-2.5 text-xs font-semibold text-white transition hover:bg-[#24365B]"
                    >
                        Áp dụng
                    </button>
                </div>
            </div>
        )}
    </div>

    {/* SẮP XẾP */}
    <div
        ref={sortRef}
        className="relative flex items-center gap-2.5"
    >
        <span className="whitespace-nowrap text-[12px] font-medium text-[#718096]">
            Sắp xếp:
        </span>

        <div className="relative">
            {/* NÚT HIỂN THỊ GIÁ TRỊ ĐANG CHỌN */}
            <button
                type="button"
                onClick={() => {
                    setFilterOpen(false);
                    setSortOpen((prev) => !prev);
                }}
                aria-expanded={sortOpen}
                aria-haspopup="true"
                className={`
                    flex h-10 min-w-[185px]
                    items-center justify-between gap-3
                    rounded-xl border bg-white
                    px-3.5
                    text-[12px] font-semibold
                    text-[#2F416D]
                    shadow-[0_2px_8px_rgba(47,65,109,0.04)]
                    transition-all duration-200
                    hover:border-[#AFC4D2]
                    hover:shadow-[0_3px_12px_rgba(47,65,109,0.08)]
                    focus:outline-none
                    ${sortOpen
                        ? "border-[#587C8D] ring-2 ring-[#587C8D]/10"
                        : "border-[#DDE5EC]"
                    }
                `}
            >
                <span className="flex items-center gap-2">
                    <ArrowDownUp
                        size={14}
                        strokeWidth={1.8}
                        className="text-[#587C8D]"
                    />

                    {sortBy === "POPULAR"
                        ? "Phổ biến nhất"
                        : sortBy === "RELEVANCE"
                            ? "Liên quan nhất"
                            : sortBy === "PRICE_ASC"
                                ? "Giá thấp đến cao"
                                : "Giá cao đến thấp"}
                </span>

                <ChevronDown
                    size={15}
                    strokeWidth={1.8}
                    className={`
                        shrink-0 text-[#718096]
                        transition-transform duration-200
                        ${sortOpen ? "rotate-180" : ""}
                    `}
                />
            </button>

            {/* DANH SÁCH SẮP XẾP */}
            {sortOpen && (
                <div
                    className="
                        absolute right-0 top-full z-40 mt-2
                        w-[215px] overflow-hidden
                        rounded-xl
                        border border-[#E2E8F0]
                        bg-white p-1.5
                        shadow-[0_12px_35px_rgba(47,65,109,0.13)]
                    "
                >
                    {[
                        { value: "POPULAR", label: "Phổ biến nhất" },
                        { value: "RELEVANCE", label: "Liên quan nhất" },
                        { value: "PRICE_ASC", label: "Giá thấp đến cao" },
                        { value: "PRICE_DESC", label: "Giá cao đến thấp" },
                    ].map((option) => {
                        const selected = sortBy === option.value;

                        return (
                            <button
                                key={option.value}
                                type="button"
                                onClick={() => {
                                    setSortBy(option.value);
                                    setPage(0);
                                    setShowAllProviders(false);
                                    setSortOpen(false);
                                }}
                                className={`
                                    flex w-full items-center
                                    justify-between gap-2
                                    rounded-lg px-3 py-2.5
                                    text-left text-[12px]
                                    transition-colors duration-150
                                    ${selected
                                        ? "bg-[#EDF4F8] font-semibold text-[#2F416D]"
                                        : "font-medium text-[#64748B] hover:bg-[#F5F8FB] hover:text-[#2F416D]"
                                    }
                                `}
                            >
                                <span>{option.label}</span>

                                {selected && (
                                    <Check
                                        size={15}
                                        strokeWidth={2}
                                        className="text-[#587C8D]"
                                    />
                                )}
                            </button>
                        );
                    })}
                </div>
            )}
        </div>
    </div>

</div>


                {!loading && !error && relatedProviders.length > 0 && (
                    <section className="mb-7">
                        <div className="mb-3 flex items-center justify-between gap-3">
                            <h2 className="flex items-center gap-2 text-[15px] font-bold"><Store size={17} className="text-[#587C8D]" /> Nhà cung cấp <span className="text-sm font-medium text-gray-400">({relatedProviders.length})</span></h2>
                            {relatedProviders.length > PROVIDER_PREVIEW_COUNT && (
                                <button
                                    type="button"
                                    onClick={() => setShowAllProviders((value) => !value)}
                                    className="text-xs font-semibold text-[#587C8D] hover:underline"
                                >
                                    {showAllProviders ? "Thu gọn" : "Xem tất cả"}
                                </button>
                            )}
                        </div>

                        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
                            {visibleProviders.map((provider) => (
                                <div
                                    key={provider.profileId}
                                    className="w-full min-w-0"
                                >
                                    <ProviderServiceCard provider={provider} />
                                </div>
                            ))}
                        </div>

                    </section>
                )}

                <section>
                    <h2 className="mb-3 text-[15px] font-bold">Dịch vụ <span className="font-medium text-gray-400">({totalElements})</span></h2>
                    {loading ? (
                        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
                            {Array.from({ length: 10 }, (_, index) => (
                                <div
                                    key={index}
                                    className="h-72 animate-pulse rounded-xl border border-[#DDE5EC] bg-white"
                                >
                                    <div className="h-36 rounded-t-xl bg-[#EAF1F5]" />

                                    <div className="space-y-3 p-3">
                                        <div className="h-3 w-4/5 rounded bg-[#EAF1F5]" />
                                        <div className="h-3 w-1/2 rounded bg-[#EAF1F5]" />
                                    </div>
                                </div>
                            ))}
                        </div>
                    ) : error ? (
                        <div className="rounded-xl border border-red-100 bg-white p-8 text-center"><p className="text-sm text-red-500">{error}</p><button type="button" onClick={handleRetrySearch} className="mt-3 rounded-lg bg-[#587C8D] px-4 py-2 text-xs font-semibold text-white">Thử lại</button></div>
                    ) : cardItems.length > 0 ? (
                        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
                            {cardItems.map((service) => <ServiceCard key={service.serviceId} item={service} />)}
                        </div>
                    ) : (
                        <div className="rounded-xl border border-[#DDE5EC] bg-white px-5 py-12 text-center shadow-sm">
                            <Search size={26} className="mx-auto mb-3 text-[#9DB7C2]" />
                            <h3 className="text-sm font-bold">Không tìm thấy dịch vụ phù hợp</h3>
                            <p className="mt-1 text-xs text-gray-400">Thử đổi từ khóa hoặc khu vực trên thanh tìm kiếm phía trên.</p>
                        </div>
                    )}
                    {!loading && !error && totalPages > 1 && (
                        <div className="mt-6 flex items-center justify-center gap-3">
                            <button type="button" aria-label="Trang trước" disabled={page === 0} onClick={() => setPage((value) => Math.max(0, value - 1))} className="flex h-9 w-9 items-center justify-center rounded-full border border-[#DDE5EC] bg-white disabled:opacity-40"><ArrowLeft size={16} /></button>
                            <span className="text-xs font-semibold">Trang {page + 1} / {totalPages}</span>
                            <button type="button" aria-label="Trang sau" disabled={page >= totalPages - 1} onClick={() => setPage((value) => value + 1)} className="flex h-9 w-9 items-center justify-center rounded-full border border-[#DDE5EC] bg-white disabled:opacity-40"><ArrowRight size={16} /></button>
                        </div>
                    )}
                </section>
            </main>
        </div>
    );
}
