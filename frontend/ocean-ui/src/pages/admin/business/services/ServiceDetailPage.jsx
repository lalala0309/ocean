import {
    useCallback,
    useEffect,
    useState,
} from "react";

import {
    useNavigate,
    useParams,
} from "react-router-dom";

import {
    getAdminServiceDetail,
    getAdminServiceReviews,
} from "../../../../api/admin/services/AdminServiceDetailApi";

import ServiceDetailHeader from "../../../../components/admin/business/services/detail/ServiceDetailHeader";

import ServiceOverview from "../../../../components/admin/business/services/detail/ServiceOverview";

import ServiceDetailTabs from "../../../../components/admin/business/services/detail/ServiceDetailTabs";

import ServiceInformation from "../../../../components/admin/business/services/detail/ServiceInformation";

import ServicePackageList from "../../../../components/admin/business/services/detail/ServicePackageList";

import ServiceReviews from "../../../../components/admin/business/services/detail/ServiceReviews";


const REVIEW_PAGE_SIZE = 100;


const getErrorMessage = (
    error,
    fallback
) => {
    const data =
        error?.response?.data;

    if (
        typeof data ===
        "string"
    ) {
        return data;
    }

    if (
        data?.message
    ) {
        return data.message;
    }

    return (
        error?.message ||
        fallback
    );
};


export default function ServiceDetailPage() {

    const {
        serviceId,
    } = useParams();

    const navigate =
        useNavigate();


    const [
        activeTab,
        setActiveTab,
    ] = useState(
        "INFORMATION"
    );


    const [
        detail,
        setDetail,
    ] = useState(null);

    const [
        loadingDetail,
        setLoadingDetail,
    ] = useState(true);

    const [
        detailError,
        setDetailError,
    ] = useState("");


    const [
        reviews,
        setReviews,
    ] = useState([]);

    const [
        loadingReviews,
        setLoadingReviews,
    ] = useState(false);

    const [
        reviewError,
        setReviewError,
    ] = useState("");


    const [
        reviewFilters,
        setReviewFilters,
    ] = useState({
        rating: "ALL",
        packageId: "ALL",
        hasImages: false,
    });


    /*
     * Lấy thông tin chi tiết dịch vụ thật.
     */
    const loadDetail =
        useCallback(
            async ({
                signal,
            } = {}) => {

                setLoadingDetail(
                    true
                );

                setDetailError("");

                try {

                    const data =
                        await getAdminServiceDetail(
                            serviceId,
                            {
                                signal,
                            }
                        );

                    setDetail(
                        data
                    );

                } catch (
                error
                ) {

                    if (
                        error?.name ===
                        "AbortError" ||
                        error?.code ===
                        "ERR_CANCELED"
                    ) {
                        return;
                    }

                    console.error(
                        "LOAD ADMIN SERVICE DETAIL ERROR:",
                        error
                    );

                    setDetail(
                        null
                    );

                    setDetailError(
                        getErrorMessage(
                            error,
                            "Không thể tải thông tin dịch vụ."
                        )
                    );

                } finally {

                    if (
                        !signal?.aborted
                    ) {
                        setLoadingDetail(
                            false
                        );
                    }
                }
            },
            [
                serviceId,
            ]
        );


    /*
     * Gọi API detail khi serviceId thay đổi.
     */
    useEffect(() => {

        const controller =
            new AbortController();

        void loadDetail({
            signal:
                controller.signal,
        });

        return () => {
            controller.abort();
        };

    }, [
        loadDetail,
    ]);


    /*
     * Lấy review thật.
     *
     * Chỉ gọi khi đang mở tab REVIEWS.
     * Khi filter thay đổi thì gọi lại backend.
     */
    const loadReviews =
        useCallback(
            async ({
                signal,
            } = {}) => {

                if (
                    activeTab !==
                    "REVIEWS"
                ) {
                    return;
                }

                setLoadingReviews(
                    true
                );

                setReviewError("");

                try {

                    const data =
                        await getAdminServiceReviews(
                            serviceId,
                            {
                                rating:
                                    reviewFilters.rating,

                                packageId:
                                    reviewFilters.packageId,

                                hasImages:
                                    reviewFilters.hasImages,

                                page: 0,

                                size:
                                    REVIEW_PAGE_SIZE,

                                signal,
                            }
                        );

                    setReviews(
                        data?.content ??
                        []
                    );

                } catch (
                error
                ) {

                    if (
                        error?.name ===
                        "AbortError" ||
                        error?.code ===
                        "ERR_CANCELED"
                    ) {
                        return;
                    }

                    console.error(
                        "LOAD ADMIN SERVICE REVIEWS ERROR:",
                        error
                    );

                    setReviews(
                        []
                    );

                    setReviewError(
                        getErrorMessage(
                            error,
                            "Không thể tải danh sách đánh giá."
                        )
                    );

                } finally {

                    if (
                        !signal?.aborted
                    ) {
                        setLoadingReviews(
                            false
                        );
                    }
                }
            },
            [
                activeTab,
                serviceId,
                reviewFilters,
            ]
        );


    /*
     * Khi mở tab review hoặc đổi filter,
     * gọi API review thật.
     */
    useEffect(() => {

        if (
            activeTab !==
            "REVIEWS"
        ) {
            return undefined;
        }

        const controller =
            new AbortController();

        void loadReviews({
            signal:
                controller.signal,
        });

        return () => {
            controller.abort();
        };

    }, [
        activeTab,
        loadReviews,
    ]);


    /*
     * Loading detail.
     */
    if (
        loadingDetail
    ) {
        return (
            <div
                className="
                    min-h-full
                    bg-[#F8FAFC]
                "
            >
                <div
                    className="
                        px-4 py-4
                        sm:px-15
                    "
                >
                    <div
                        className="
                            animate-pulse
                            overflow-hidden
                            rounded-lg
                            border
                            border-slate-200
                            bg-white
                        "
                    >
                        <div
                            className="
                                h-16
                                border-b
                                border-slate-200
                                bg-slate-100
                            "
                        />

                        <div
                            className="
                                grid gap-3
                                p-5
                            "
                        >
                            <div
                                className="
                                    h-48
                                    rounded-lg
                                    bg-slate-100
                                "
                            />

                            <div
                                className="
                                    h-10
                                    rounded-md
                                    bg-slate-100
                                "
                            />

                            <div
                                className="
                                    h-40
                                    rounded-lg
                                    bg-slate-100
                                "
                            />
                        </div>
                    </div>
                </div>
            </div>
        );
    }


    /*
     * Lỗi API detail.
     */
    if (
        detailError
    ) {
        return (
            <div
                className="
                    min-h-full
                    bg-[#F8FAFC]
                "
            >
                <div
                    className="
                        px-4 py-4
                        sm:px-15
                    "
                >
                    <div
                        className="
                            rounded-lg
                            border
                            border-slate-200
                            bg-white
                            p-8
                            text-center
                        "
                    >
                        <p
                            className="
                                text-sm
                                font-semibold
                                text-[#172033]
                            "
                        >
                            Không thể tải dữ liệu dịch vụ.
                        </p>

                        <p
                            className="
                                mt-1
                                text-xs
                                text-slate-500
                            "
                        >
                            {detailError}
                        </p>

                        <button
                            type="button"
                            onClick={() =>
                                loadDetail()
                            }
                            className="
                                mt-4
                                rounded-md
                                bg-[#2F416D]
                                px-4 py-2
                                text-xs
                                font-medium
                                text-white
                                transition
                                hover:bg-[#24345c]
                            "
                        >
                            Thử lại
                        </button>
                    </div>
                </div>
            </div>
        );
    }


    /*
     * Backend không trả dữ liệu.
     */
    if (
        !detail ||
        !detail.service
    ) {
        return (
            <div
                className="
                    min-h-full
                    bg-[#F8FAFC]
                "
            >
                <div
                    className="
                        px-4 py-4
                        sm:px-15
                    "
                >
                    <div
                        className="
                            rounded-lg
                            border
                            border-slate-200
                            bg-white
                            p-8
                            text-center
                            text-sm
                            text-slate-500
                        "
                    >
                        Không tìm thấy dữ liệu dịch vụ.
                    </div>
                </div>
            </div>
        );
    }


    const {
        service,
        category,
        images = [],
        packages = [],
        discounts = [],
        provider,
    } = detail;


    const handleViewProvider =
        () => {

            if (
                !provider?.profileId
            ) {
                return;
            }

            navigate(
                `/admin/business/providers/${provider.profileId}`
            );
        };


    /*
     * Không dùng reviews.length nữa.
     *
     * ratingCount là tổng số review thật
     * được backend lưu trong service.
     */
    const reviewCount =
        Number(
            service?.ratingCount ??
            0
        );


    return (
        <div
            className="
                min-h-full
                bg-[#F8FAFC]
            "
        >

            <ServiceDetailHeader
                service={
                    service
                }
                onBack={() =>
                    navigate(-1)
                }
            />


            <main
                className="
                    grid gap-2
                    px-4
                    pb-4
                    sm:px-15
                "
            >

                <ServiceOverview
                    service={
                        service
                    }
                    category={
                        category
                    }
                    images={
                        images
                    }
                    packages={
                        packages
                    }
                    provider={
                        provider
                    }
                    onViewProvider={
                        handleViewProvider
                    }
                />


                <ServiceDetailTabs
                    activeTab={
                        activeTab
                    }
                    onChange={
                        setActiveTab
                    }
                    packageCount={
                        packages.length
                    }
                    reviewCount={
                        reviewCount
                    }
                />


                <div>

                    {activeTab ===
                        "INFORMATION" && (

                            <ServiceInformation
                                service={
                                    service
                                }
                                category={
                                    category
                                }
                            />

                        )}


                    {activeTab ===
                        "PACKAGES" && (

                            <ServicePackageList
                                packages={
                                    packages
                                }
                                discounts={
                                    discounts
                                }
                                serviceId={
                                    service.serviceId
                                }
                            />

                        )}


                    {activeTab ===
                        "REVIEWS" && (

                            <>
                                {loadingReviews ? (

                                    <div
                                        className="
                                            rounded-lg
                                            border
                                            border-slate-200
                                            bg-white
                                            px-5 py-12
                                            text-center
                                            text-sm
                                            text-slate-500
                                        "
                                    >
                                        Đang tải đánh giá...
                                    </div>

                                ) : reviewError ? (

                                    <div
                                        className="
                                            rounded-lg
                                            border
                                            border-slate-200
                                            bg-white
                                            px-5 py-10
                                            text-center
                                        "
                                    >
                                        <p
                                            className="
                                                text-sm
                                                font-medium
                                                text-[#172033]
                                            "
                                        >
                                            Không thể tải đánh giá.
                                        </p>

                                        <p
                                            className="
                                                mt-1
                                                text-xs
                                                text-slate-500
                                            "
                                        >
                                            {reviewError}
                                        </p>

                                        <button
                                            type="button"
                                            onClick={() =>
                                                loadReviews()
                                            }
                                            className="
                                                mt-4
                                                rounded-md
                                                bg-[#2F416D]
                                                px-4 py-2
                                                text-xs
                                                font-medium
                                                text-white
                                                transition
                                                hover:bg-[#24345c]
                                            "
                                        >
                                            Thử lại
                                        </button>
                                    </div>

                                ) : (

                                    <ServiceReviews
                                        service={
                                            service
                                        }
                                        reviews={
                                            reviews
                                        }
                                        packages={
                                            packages
                                        }
                                        filters={
                                            reviewFilters
                                        }
                                        onFiltersChange={
                                            setReviewFilters
                                        }
                                    />

                                )}
                            </>

                        )}

                </div>

            </main>

        </div>
    );
}
