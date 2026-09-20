import {
    AlertTriangle,
    ArrowLeft,
    PackageSearch,
    RefreshCw,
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
    getStoreServicesByCategory,
} from "../../../../api/StoreApi";

import ProviderServiceSection from "../../../../components/admin/business/providers/detail/ProviderServiceSection";

const ProviderCategoryServicesPage =
    () => {
        const {
            providerId,
            categoryId,
        } = useParams();

        const {
            state,
        } = useLocation();

        const navigate =
            useNavigate();

        const [
            services,
            setServices,
        ] = useState([]);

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
         * CATEGORY NAME
         * =====================================================
         */

        const categoryName =
            state?.categoryName ||
            state?.category?.name ||
            `Danh mục ${categoryId}`;

        /*
         * =====================================================
         * LOAD SERVICES
         * =====================================================
         */

        const loadServices =
            useCallback(async () => {
                try {
                    setLoading(true);
                    setError("");

                    const data =
                        await getStoreServicesByCategory(
                            categoryId
                        );

                    const items =
                        Array.isArray(data)
                            ? data
                            : [];

                    /*
                     * API theo category có thể trả về dịch vụ
                     * của nhiều provider.
                     *
                     * Chỉ giữ dịch vụ thuộc provider hiện tại.
                     */
                    const providerServices =
                        items.filter(
                            (
                                item
                            ) =>
                                Number(
                                    item.providerId
                                ) ===
                                Number(
                                    providerId
                                )
                        );

                    /*
                     * Chuẩn hóa một số field để component
                     * ProviderServiceSection không cần biết
                     * dữ liệu backend đang dùng tên gì.
                     */
                    const normalizedServices =
                        providerServices.map(
                            (
                                item
                            ) => ({
                                ...item,

                                serviceId:
                                    item.serviceId,

                                name:
                                    item.name ||
                                    item.serviceName ||
                                    "Chưa cập nhật",

                                description:
                                    item.description ||
                                    "",

                                imageUrl:
                                    item.imageUrl ||
                                    item.thumbnailUrl ||
                                    "",

                                basePrice:
                                    item.basePrice ??
                                    item.originalMinPrice ??
                                    item.minPrice ??
                                    null,

                                ratingAvg:
                                    item.ratingAvg ??
                                    0,

                                ratingCount:
                                    item.ratingCount ??
                                    0,

                                bookingCount:
                                    item.bookingCount ??
                                    0,
                            })
                        );

                    setServices(
                        normalizedServices
                    );
                } catch (err) {
                    console.error(
                        "LOAD PROVIDER CATEGORY SERVICES ERROR:",
                        err
                    );

                    setServices(
                        []
                    );

                    setError(
                        err?.response?.data
                            ?.message ||
                        err?.message ||
                        "Không thể tải danh sách dịch vụ."
                    );
                } finally {
                    setLoading(false);
                }
            }, [
                categoryId,
                providerId,
            ]);

        useEffect(() => {
            loadServices();
        }, [loadServices]);

        /*
         * =====================================================
         * SUMMARY
         * =====================================================
         */

        const serviceCount =
            services.length;

        const totalBookings =
            useMemo(
                () =>
                    services.reduce(
                        (
                            total,
                            service
                        ) =>
                            total +
                            Number(
                                service.bookingCount ||
                                0
                            ),
                        0
                    ),
                [services]
            );

        /*
         * =====================================================
         * NAVIGATION
         * =====================================================
         */

        const handleBack =
            () => {
                navigate(-1);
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
                    `/admin/business/providers/${providerId}/services/${service.serviceId}`,
                    {
                        state: {
                            provider:
                                state?.provider,

                            category: {
                                categoryId,
                                categoryName,
                            },

                            service,
                        },
                    }
                );
            };

        /*
         * =====================================================
         * RENDER
         * =====================================================
         */

        return (
            <div className="min-h-full w-full px-3 text-slate-900 md:px-4 xl:px-5">
                <div className="mx-auto max-w-[1600px] space-y-3">
                    {/* =========================================
                        HEADER
                    ========================================== */}

                    <header className="flex flex-col gap-3 border-b border-slate-200 pb-3 lg:flex-row lg:items-end lg:justify-between">
                        <div className="flex items-start gap-3">
                            <button
                                type="button"
                                onClick={
                                    handleBack
                                }
                                aria-label="Quay lại"
                                title="Quay lại"
                                className="
                                    mt-0.5
                                    flex
                                    h-9
                                    w-9
                                    shrink-0
                                    items-center
                                    justify-center
                                    rounded-md
                                    border
                                    border-slate-200
                                    bg-white
                                    text-slate-500
                                    transition-colors
                                    hover:bg-slate-50
                                    hover:text-[#2F416D]
                                "
                            >
                                <ArrowLeft
                                    size={
                                        17
                                    }
                                    strokeWidth={
                                        1.8
                                    }
                                />
                            </button>

                            <div>
                                <p className="text-xs font-medium text-[#587C8D]">
                                    Admin /
                                    Nghiệp vụ /
                                    Nhà cung
                                    cấp /
                                    Danh mục
                                </p>

                                <h1 className="mt-1 text-[26px] font-semibold tracking-tight text-[#172033]">
                                    {
                                        categoryName
                                    }
                                </h1>

                                <p className="mt-1 text-sm text-slate-500">
                                    Danh sách
                                    dịch vụ
                                    thuộc danh
                                    mục của
                                    nhà cung
                                    cấp{" "}
                                    <span className="font-medium text-slate-700">
                                        #
                                        {
                                            providerId
                                        }
                                    </span>
                                </p>
                            </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                            <div className="flex h-9 items-center gap-2 rounded-md border border-slate-200 bg-white px-3">
                                <PackageSearch
                                    size={
                                        14
                                    }
                                    className="text-[#587C8D]"
                                />

                                <span className="text-xs text-slate-500">
                                    Dịch
                                    vụ
                                </span>

                                <span className="text-sm font-semibold text-[#172033]">
                                    {
                                        serviceCount
                                    }
                                </span>
                            </div>

                            <div className="flex h-9 items-center gap-2 rounded-md border border-slate-200 bg-white px-3">
                                <span className="text-xs text-slate-500">
                                    Booking
                                </span>

                                <span className="text-sm font-semibold text-[#172033]">
                                    {
                                        totalBookings
                                    }
                                </span>
                            </div>

                            <button
                                type="button"
                                onClick={
                                    loadServices
                                }
                                disabled={
                                    loading
                                }
                                className="
                                    flex
                                    h-9
                                    items-center
                                    gap-2
                                    rounded-md
                                    border
                                    border-slate-200
                                    bg-white
                                    px-3
                                    text-xs
                                    font-medium
                                    text-slate-600
                                    transition-colors
                                    hover:bg-slate-50
                                    disabled:cursor-not-allowed
                                    disabled:opacity-50
                                "
                            >
                                <RefreshCw
                                    size={
                                        14
                                    }
                                    className={
                                        loading
                                            ? "animate-spin"
                                            : ""
                                    }
                                />

                                Làm mới
                            </button>
                        </div>
                    </header>

                    {/* =========================================
                        SECTION TITLE
                    ========================================== */}

                    <div className="flex items-center justify-between gap-3">
                        <div>
                            <h2 className="text-sm font-semibold text-[#172033]">
                                Tất cả dịch
                                vụ
                            </h2>

                            <p className="mt-0.5 text-xs text-slate-400">
                                Chọn một dịch
                                vụ để xem
                                thông tin chi
                                tiết.
                            </p>
                        </div>

                        {!loading &&
                            !error && (
                                <span className="text-xs text-slate-400">
                                    {
                                        serviceCount
                                    }{" "}
                                    dịch vụ
                                </span>
                            )}
                    </div>

                    {/* =========================================
                        LOADING
                    ========================================== */}

                    {loading && (
                        <LoadingState />
                    )}

                    {/* =========================================
                        ERROR
                    ========================================== */}

                    {!loading &&
                        error && (
                            <ErrorState
                                error={
                                    error
                                }
                                onRetry={
                                    loadServices
                                }
                            />
                        )}

                    {/* =========================================
                        EMPTY
                    ========================================== */}

                    {!loading &&
                        !error &&
                        services.length ===
                        0 && (
                            <EmptyState />
                        )}

                    {/* =========================================
                        SERVICES
                    ========================================== */}

                    {!loading &&
                        !error &&
                        services.length >
                        0 && (
                            <ProviderServiceSection
                                services={
                                    services
                                }
                                onOpenService={
                                    handleOpenService
                                }
                            />
                        )}
                </div>
            </div>
        );
    };

/*
 * ============================================================
 * LOADING STATE
 * ============================================================
 */

const LoadingState = () => {
    return (
        <section className="overflow-hidden rounded-lg border border-slate-200 bg-white">
            <div className="border-b border-slate-100 px-4 py-3">
                <div className="h-4 w-36 animate-pulse rounded bg-slate-100" />
            </div>

            <div className="divide-y divide-slate-100">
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
                            className="px-4 py-3"
                        >
                            <div className="h-11 animate-pulse rounded-md bg-slate-100" />
                        </div>
                    )
                )}
            </div>
        </section>
    );
};

/*
 * ============================================================
 * ERROR STATE
 * ============================================================
 */

const ErrorState = ({
    error,
    onRetry,
}) => {
    return (
        <section className="rounded-lg border border-slate-200 bg-white px-4 py-14 text-center">
            <AlertTriangle
                size={30}
                strokeWidth={1.5}
                className="mx-auto text-rose-400"
            />

            <p className="mt-3 text-sm font-semibold text-slate-700">
                Không thể tải dịch vụ
            </p>

            <p className="mt-1 text-xs text-slate-400">
                {error}
            </p>

            <button
                type="button"
                onClick={
                    onRetry
                }
                className="
                    mt-4
                    inline-flex
                    h-9
                    items-center
                    gap-2
                    rounded-md
                    border
                    border-slate-200
                    bg-white
                    px-3
                    text-xs
                    font-medium
                    text-slate-600
                    transition-colors
                    hover:bg-slate-50
                "
            >
                <RefreshCw
                    size={14}
                />

                Thử lại
            </button>
        </section>
    );
};

/*
 * ============================================================
 * EMPTY STATE
 * ============================================================
 */

const EmptyState = () => {
    return (
        <section className="rounded-lg border border-slate-200 bg-white px-4 py-14 text-center">
            <PackageSearch
                size={32}
                strokeWidth={1.5}
                className="mx-auto text-slate-300"
            />

            <p className="mt-3 text-sm font-semibold text-[#172033]">
                Chưa có dịch vụ
            </p>

            <p className="mt-1 text-xs text-slate-400">
                Nhà cung cấp chưa tạo
                dịch vụ nào trong danh
                mục này.
            </p>
        </section>
    );
};

export default ProviderCategoryServicesPage;
