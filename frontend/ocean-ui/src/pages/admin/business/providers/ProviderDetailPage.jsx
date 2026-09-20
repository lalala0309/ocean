import {
    AlertTriangle,
    ArrowLeft,
    RefreshCw,
    Store,
} from "lucide-react";

import {
    useCallback,
    useEffect,
    useMemo,
    useState,
} from "react";

import {
    useLocation,
    useNavigate,
    useParams,
} from "react-router-dom";

import {
    getPublicProviderProfile,
} from "../../../../api/ProviderApi";

import {
    getStoreCategoriesByProvider,
    getStoreServicesByCategory,
} from "../../../../api/StoreApi";

import ProviderCategorySection from "../../../../components/admin/business/providers/detail/ProviderCategorySection";
import ProviderDetailHeader from "../../../../components/admin/business/providers/detail/ProviderDetailHeader";
import ProviderDetailTabs from "../../../../components/admin/business/providers/detail/ProviderDetailTabs";
import ProviderInformation from "../../../../components/admin/business/providers/detail/ProviderInformation";
import ProviderServiceSection from "../../../../components/admin/business/providers/detail/ProviderServiceSection";

/*
 * ============================================================
 * HELPERS
 * ============================================================
 */

const convertStatus = (
    status
) => {
    if (
        status === "ACTIVE" ||
        status === "Đang hoạt động"
    ) {
        return "Đang hoạt động";
    }

    if (
        status === "SUSPENDED" ||
        status === "Tạm khóa"
    ) {
        return "Tạm khóa";
    }

    if (
        status === "BANNED" ||
        status === "Khóa vĩnh viễn"
    ) {
        return "Khóa vĩnh viễn";
    }

    return "Đang hoạt động";
};

const convertProviderType = (
    value
) => {
    if (
        value === "ORGANIZATION" ||
        value ===
        "SERVICE_PROVIDER_ORGANIZATION" ||
        value === "Tập thể"
    ) {
        return "Tập thể";
    }

    return "Cá nhân";
};

const formatJoinDate = (
    value
) => {
    if (!value) {
        return "Chưa cập nhật";
    }

    const date =
        new Date(value);

    if (
        Number.isNaN(
            date.getTime()
        )
    ) {
        return value;
    }

    return date.toLocaleDateString(
        "vi-VN"
    );
};

const getFullAddress = (
    provider
) => {
    if (!provider) {
        return "Chưa cập nhật";
    }

    if (
        provider.fullAddress
    ) {
        return provider.fullAddress;
    }

    const values = [
        provider.addressDetail,
        provider.address,
        provider.communeName,
        provider.ward,
        provider.provinceName,
        provider.province,
    ].filter(Boolean);

    const uniqueValues =
        [...new Set(values)];

    return (
        uniqueValues.join(", ") ||
        "Chưa cập nhật"
    );
};

/*
 * Chuẩn hóa dữ liệu Provider.
 *
 * Component presentation không cần biết backend
 * đang dùng shopName / brandName / providerName...
 */
const normalizeProvider = (
    item,
    fallbackId
) => {
    if (!item) {
        return null;
    }

    const providerIdentity =
        item.authId ??
        item.profileId ??
        item.providerId ??
        fallbackId;

    return {
        ...item,

        profileId:
            item.profileId ??
            item.providerId ??
            fallbackId,

        authId:
            item.authId ??
            item.ownerAuthId ??
            null,

        id:
            item.id ||
            `NCC${String(
                providerIdentity ??
                fallbackId ??
                ""
            ).padStart(
                2,
                "0"
            )}`,

        brandName:
            item.brandName ||
            item.shopName ||
            item.providerName ||
            item.fullName ||
            "Chưa cập nhật",

        shopName:
            item.shopName ||
            item.brandName ||
            item.providerName ||
            "Chưa cập nhật",

        ownerName:
            item.ownerName ||
            item.ownerFullName ||
            item.fullName ||
            "Chưa cập nhật",

        email:
            item.email ||
            item.ownerEmail ||
            "Chưa cập nhật",

        phone:
            item.phone ||
            item.shopPhone ||
            item.ownerPhone ||
            "Chưa cập nhật",

        type:
            convertProviderType(
                item.type ||
                item.providerType ||
                item.role
            ),

        status:
            convertStatus(
                item.status
            ),

        avatarUrl:
            item.avatarUrl ||
            "",

        coverUrl:
            item.coverUrl ||
            "",

        address:
            getFullAddress(
                item
            ),

        joinDate:
            formatJoinDate(
                item.createdAt ||
                item.joinedAt
            ),

        ratingAvg:
            Number(
                item.ratingAvg ??
                item.rating ??
                0
            ),

        ratingCount:
            Number(
                item.ratingCount ??
                item.reviewCount ??
                0
            ),

        bookingCount:
            Number(
                item.bookingCount ??
                0
            ),

        staffCount:
            Number(
                item.staffCount ??
                0
            ),

        serviceCount:
            Number(
                item.serviceCount ??
                0
            ),
    };
};

const normalizeService = (
    service
) => {
    return {
        ...service,

        serviceId:
            service.serviceId,

        categoryId:
            service.categoryId,

        name:
            service.name ||
            service.serviceName ||
            "Chưa cập nhật",

        description:
            service.description ||
            "",

        imageUrl:
            service.imageUrl ||
            service.thumbnailUrl ||
            "",

        basePrice:
            service.basePrice ??
            service.originalMinPrice ??
            service.minPrice ??
            null,

        ratingAvg:
            Number(
                service.ratingAvg ??
                0
            ),

        ratingCount:
            Number(
                service.ratingCount ??
                0
            ),

        bookingCount:
            Number(
                service.bookingCount ??
                0
            ),
    };
};

/*
 * ============================================================
 * PAGE
 * ============================================================
 */

const ProviderDetailPage =
    () => {
        const {
            profileId,
            providerId,
        } = useParams();

        const {
            state,
        } = useLocation();

        const navigate =
            useNavigate();

        const id =
            profileId ??
            providerId;

        /*
         * Dữ liệu truyền từ ProvidersPage chỉ dùng
         * để có dữ liệu ban đầu.
         *
         * Sau đó page vẫn gọi API thật.
         */
        const stateProvider =
            useMemo(
                () =>
                    normalizeProvider(
                        state?.provider,
                        id
                    ),
                [
                    state?.provider,
                    id,
                ]
            );

        const [
            provider,
            setProvider,
        ] = useState(
            stateProvider
        );

        const [
            categories,
            setCategories,
        ] = useState([]);

        const [
            services,
            setServices,
        ] = useState([]);

        const [
            activeTab,
            setActiveTab,
        ] = useState(
            "information"
        );

        const [
            activeCategory,
            setActiveCategory,
        ] = useState(
            "all"
        );

        const [
            loading,
            setLoading,
        ] = useState(true);

        const [
            error,
            setError,
        ] = useState("");

        /*
         * =====================================================
         * LOAD DETAIL
         * =====================================================
         */

        const loadProviderDetail =
            useCallback(
                async () => {
                    if (!id) {
                        setError(
                            "Không tìm thấy mã nhà cung cấp."
                        );

                        setLoading(
                            false
                        );

                        return;
                    }

                    try {
                        setLoading(
                            true
                        );

                        setError("");

                        /*
                         * 1. Profile
                         * 2. Danh mục của provider
                         */
                        const [
                            profileData,
                            categoryData,
                        ] =
                            await Promise.all(
                                [
                                    getPublicProviderProfile(
                                        id
                                    ),

                                    getStoreCategoriesByProvider(
                                        id
                                    ),
                                ]
                            );

                        const normalizedProfile =
                            normalizeProvider(
                                profileData,
                                id
                            );

                        const safeCategories =
                            Array.isArray(
                                categoryData
                            )
                                ? categoryData
                                : [];

                        /*
                         * Lấy service của từng category.
                         *
                         * Một category có thể chứa service
                         * từ nhiều provider nên phải lọc lại.
                         */
                        const categoryResults =
                            await Promise.all(
                                safeCategories.map(
                                    async (
                                        category
                                    ) => {
                                        try {
                                            const data =
                                                await getStoreServicesByCategory(
                                                    category.categoryId
                                                );

                                            const items =
                                                Array.isArray(
                                                    data
                                                )
                                                    ? data
                                                    : [];

                                            return items.filter(
                                                (
                                                    service
                                                ) =>
                                                    Number(
                                                        service.providerId
                                                    ) ===
                                                    Number(
                                                        id
                                                    )
                                            );
                                        } catch (
                                        serviceError
                                        ) {
                                            console.error(
                                                "LOAD CATEGORY SERVICES ERROR:",
                                                category.categoryId,
                                                serviceError
                                            );

                                            return [];
                                        }
                                    }
                                )
                            );

                        /*
                         * Gộp service và loại trùng theo serviceId.
                         */
                        const uniqueServices =
                            Array.from(
                                new Map(
                                    categoryResults
                                        .flat()
                                        .map(
                                            (
                                                service
                                            ) => [
                                                    service.serviceId,
                                                    normalizeService(
                                                        service
                                                    ),
                                                ]
                                        )
                                ).values()
                            );

                        setProvider({
                            ...normalizedProfile,

                            serviceCount:
                                uniqueServices.length,
                        });

                        setCategories(
                            safeCategories
                        );

                        setServices(
                            uniqueServices
                        );
                    } catch (
                    loadError
                    ) {
                        console.error(
                            "LOAD PROVIDER DETAIL ERROR:",
                            loadError
                        );

                        /*
                         * Nếu navigate từ list sang thì vẫn còn
                         * dữ liệu thật đã lấy ở list.
                         *
                         * Không dùng mock.
                         */
                        if (
                            stateProvider
                        ) {
                            setProvider(
                                stateProvider
                            );
                        } else {
                            setProvider(
                                null
                            );
                        }

                        setCategories(
                            []
                        );

                        setServices(
                            []
                        );

                        setError(
                            loadError
                                ?.response
                                ?.status ===
                                404
                                ? "Nhà cung cấp không tồn tại hoặc đã bị gỡ."
                                : "Không thể tải đầy đủ thông tin nhà cung cấp."
                        );
                    } finally {
                        setLoading(
                            false
                        );
                    }
                },
                [
                    id,
                    stateProvider,
                ]
            );

        useEffect(() => {
            window.scrollTo(
                0,
                0
            );

            loadProviderDetail();
        }, [
            id,
            loadProviderDetail,
        ]);

        /*
         * =====================================================
         * FILTER SERVICES
         * =====================================================
         */

        const visibleServices =
            useMemo(() => {
                if (
                    activeCategory ===
                    "all"
                ) {
                    return services;
                }

                return services.filter(
                    (
                        service
                    ) =>
                        Number(
                            service.categoryId
                        ) ===
                        Number(
                            activeCategory
                        )
                );
            }, [
                services,
                activeCategory,
            ]);

        /*
         * Nếu danh mục bị reload/xóa thì tránh giữ
         * một activeCategory không còn tồn tại.
         */
        useEffect(() => {
            if (
                activeCategory ===
                "all"
            ) {
                return;
            }

            const exists =
                categories.some(
                    (
                        category
                    ) =>
                        Number(
                            category.categoryId
                        ) ===
                        Number(
                            activeCategory
                        )
                );

            if (!exists) {
                setActiveCategory(
                    "all"
                );
            }
        }, [
            categories,
            activeCategory,
        ]);

        /*
         * =====================================================
         * NAVIGATION
         * =====================================================
         */

        const handleBack =
            () => {
                navigate(-1);
            };

        const handleOpenCategory =
            (
                category
            ) => {
                if (
                    !category
                        ?.categoryId
                ) {
                    return;
                }

                navigate(
                    `/admin/business/providers/${id}/categories/${category.categoryId}`,
                    {
                        state: {
                            provider,

                            categoryName:
                                category.name ||
                                category.categoryName ||
                                `Danh mục ${category.categoryId}`,
                        },
                    }
                );
            };

        const handleOpenService =
            (
                service
            ) => {
                if (
                    !service
                        ?.serviceId
                ) {
                    return;
                }

                navigate(
                    `/admin/business/providers/${id}/services/${service.serviceId}`,
                    {
                        state: {
                            provider,
                            service,
                        },
                    }
                );
            };

        /*
         * =====================================================
         * LOADING
         * =====================================================
         */

        if (
            loading &&
            !provider
        ) {
            return (
                <ProviderLoadingState />
            );
        }

        /*
         * =====================================================
         * NOT FOUND / ERROR
         * =====================================================
         */

        if (!provider) {
            return (
                <ProviderErrorState
                    error={
                        error ||
                        "Không tìm thấy nhà cung cấp."
                    }
                    onBack={
                        handleBack
                    }
                    onRetry={
                        loadProviderDetail
                    }
                />
            );
        }

        /*
         * =====================================================
         * RENDER
         * =====================================================
         */

        return (
            <div className="min-h-full w-full px-3 text-slate-900 md:px-4 xl:px-5">
                <div className="mx-auto max-w-[1600px] space-y-3">
                    {/* =========================================
                        WARNING WHEN PARTIAL DATA
                    ========================================== */}

                    {error && (
                        <div className="flex items-start justify-between gap-3 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3">
                            <div className="flex items-start gap-2">
                                <AlertTriangle
                                    size={
                                        16
                                    }
                                    className="mt-0.5 shrink-0 text-amber-600"
                                />

                                <div>
                                    <p className="text-xs font-semibold text-amber-800">
                                        Dữ
                                        liệu
                                        chưa
                                        đầy
                                        đủ
                                    </p>

                                    <p className="mt-0.5 text-xs text-amber-700">
                                        {
                                            error
                                        }
                                    </p>
                                </div>
                            </div>

                            <button
                                type="button"
                                onClick={
                                    loadProviderDetail
                                }
                                className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-md border border-amber-200 bg-white px-2.5 text-xs font-medium text-amber-700 hover:bg-amber-50"
                            >
                                <RefreshCw
                                    size={
                                        13
                                    }
                                />

                                Thử
                                lại
                            </button>
                        </div>
                    )}

                    {/* =========================================
                        HEADER
                    ========================================== */}

                    <ProviderDetailHeader
                        provider={
                            provider
                        }
                        onBack={
                            handleBack
                        }
                        onRefresh={
                            loadProviderDetail
                        }
                        loading={
                            loading
                        }
                    />

                    {/* =========================================
                        TABS
                    ========================================== */}

                    <ProviderDetailTabs
                        activeTab={
                            activeTab
                        }
                        onChange={
                            setActiveTab
                        }
                        isOrganization={
                            false
                        }
                    />

                    {/* =========================================
                        INFORMATION
                    ========================================== */}

                    {activeTab ===
                        "information" && (
                            <ProviderInformation
                                provider={
                                    provider
                                }
                            />
                        )}

                    {/* =========================================
                        CATEGORIES
                    ========================================== */}

                    {activeTab ===
                        "categories" && (
                            <ProviderCategorySection
                                categories={
                                    categories
                                }
                                onOpenCategory={
                                    handleOpenCategory
                                }
                            />
                        )}

                    {/* =========================================
                        SERVICES
                    ========================================== */}

                    {activeTab ===
                        "services" && (
                            <div className="space-y-3">
                                <section className="rounded-lg border border-slate-200 bg-white p-3">
                                    <div className="flex flex-col gap-2 lg:flex-row lg:items-center lg:justify-between">
                                        <div>
                                            <h2 className="text-sm font-semibold text-[#172033]">
                                                Dịch
                                                vụ
                                                của
                                                nhà
                                                cung
                                                cấp
                                            </h2>

                                            <p className="mt-0.5 text-xs text-slate-400">
                                                {
                                                    visibleServices.length
                                                }{" "}
                                                dịch
                                                vụ
                                                đang
                                                hiển
                                                thị.
                                            </p>
                                        </div>

                                        {/* CATEGORY FILTER */}

                                        <div className="flex max-w-full gap-1.5 overflow-x-auto">
                                            <CategoryFilterButton
                                                active={
                                                    activeCategory ===
                                                    "all"
                                                }
                                                onClick={() =>
                                                    setActiveCategory(
                                                        "all"
                                                    )
                                                }
                                            >
                                                Tất
                                                cả
                                                (
                                                {
                                                    services.length
                                                }
                                                )
                                            </CategoryFilterButton>

                                            {categories.map(
                                                (
                                                    category
                                                ) => {
                                                    const count =
                                                        services.filter(
                                                            (
                                                                service
                                                            ) =>
                                                                Number(
                                                                    service.categoryId
                                                                ) ===
                                                                Number(
                                                                    category.categoryId
                                                                )
                                                        ).length;

                                                    return (
                                                        <CategoryFilterButton
                                                            key={
                                                                category.categoryId
                                                            }
                                                            active={
                                                                Number(
                                                                    activeCategory
                                                                ) ===
                                                                Number(
                                                                    category.categoryId
                                                                )
                                                            }
                                                            onClick={() =>
                                                                setActiveCategory(
                                                                    category.categoryId
                                                                )
                                                            }
                                                        >
                                                            {category.name ||
                                                                category.categoryName ||
                                                                "Danh mục"}{" "}
                                                            (
                                                            {
                                                                count
                                                            }
                                                            )
                                                        </CategoryFilterButton>
                                                    );
                                                }
                                            )}
                                        </div>
                                    </div>
                                </section>

                                <ProviderServiceSection
                                    services={
                                        visibleServices
                                    }
                                    onOpenService={
                                        handleOpenService
                                    }
                                />
                            </div>
                        )}
                </div>
            </div>
        );
    };

/*
 * ============================================================
 * CATEGORY FILTER BUTTON
 * ============================================================
 */

const CategoryFilterButton = ({
    active,
    onClick,
    children,
}) => {
    return (
        <button
            type="button"
            onClick={
                onClick
            }
            className={`
                h-8
                shrink-0
                rounded-md
                border
                px-3
                text-xs
                font-medium
                transition-colors

                ${active
                    ? "border-[#2F416D] bg-[#2F416D] text-white"
                    : "border-slate-200 bg-white text-slate-500 hover:bg-slate-50 hover:text-slate-700"
                }
            `}
        >
            {children}
        </button>
    );
};

/*
 * ============================================================
 * LOADING STATE
 * ============================================================
 */

const ProviderLoadingState =
    () => {
        return (
            <div className="min-h-full w-full px-3 md:px-4 xl:px-5">
                <div className="mx-auto max-w-[1600px] space-y-3">
                    <div className="border-b border-slate-200 pb-4">
                        <div className="h-3 w-48 animate-pulse rounded bg-slate-100" />

                        <div className="mt-3 h-8 w-72 animate-pulse rounded-md bg-slate-100" />

                        <div className="mt-2 h-4 w-96 max-w-full animate-pulse rounded bg-slate-100" />
                    </div>

                    <div className="rounded-lg border border-slate-200 bg-white p-4">
                        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                            {Array.from({
                                length: 6,
                            }).map(
                                (
                                    _,
                                    index
                                ) => (
                                    <div
                                        key={
                                            index
                                        }
                                        className="h-14 animate-pulse rounded-md bg-slate-100"
                                    />
                                )
                            )}
                        </div>
                    </div>
                </div>
            </div>
        );
    };

/*
 * ============================================================
 * ERROR STATE
 * ============================================================
 */

const ProviderErrorState = ({
    error,
    onBack,
    onRetry,
}) => {
    return (
        <div className="min-h-full w-full px-3 md:px-4 xl:px-5">
            <div className="mx-auto max-w-[1600px]">
                <section className="rounded-lg border border-slate-200 bg-white px-4 py-16 text-center">
                    <Store
                        size={34}
                        strokeWidth={
                            1.5
                        }
                        className="mx-auto text-slate-300"
                    />

                    <h1 className="mt-4 text-lg font-semibold text-[#172033]">
                        Không
                        thể
                        mở
                        nhà
                        cung
                        cấp
                    </h1>

                    <p className="mt-2 text-sm text-slate-500">
                        {
                            error
                        }
                    </p>

                    <div className="mt-5 flex justify-center gap-2">
                        <button
                            type="button"
                            onClick={
                                onBack
                            }
                            className="inline-flex h-9 items-center gap-2 rounded-md border border-slate-200 bg-white px-3 text-xs font-medium text-slate-600 hover:bg-slate-50"
                        >
                            <ArrowLeft
                                size={
                                    14
                                }
                            />

                            Quay
                            lại
                        </button>

                        <button
                            type="button"
                            onClick={
                                onRetry
                            }
                            className="inline-flex h-9 items-center gap-2 rounded-md bg-[#2F416D] px-3 text-xs font-medium text-white hover:bg-[#26385f]"
                        >
                            <RefreshCw
                                size={
                                    14
                                }
                            />

                            Thử
                            lại
                        </button>
                    </div>
                </section>
            </div>
        </div>
    );
};

export default ProviderDetailPage;
