
import {
    ArrowLeft,
    ChevronLeft,
    ChevronRight,
    RefreshCw,
    SearchX,
} from "lucide-react";

import {
    useNavigate,
    useParams,
    useSearchParams,
} from "react-router-dom";

import { useQuery } from "@tanstack/react-query";

import ServiceCard from "../../components/card/ServiceCard";

import {
    getHomeServicePage,
} from "../../api/SearchApi";

import {
    getPersonalizedRecommendations,
} from "../../api/RecommendationApi";

import { useAuth } from "../../context/AuthContext";

import { resolveApiUrl } from "../../utils/apiUrl";


// =====================================================
// CONFIG
// =====================================================

const PAGE_SIZE = 20;

const GROUPS = {

    discovery: {
        title: "Khám phá dịch vụ",
        subtitle: "Tìm dịch vụ phù hợp với nhu cầu của bạn",
    },

    promotions: {
        title: "Ưu đãi đang diễn ra",
        subtitle: "Trải nghiệm nhiều hơn, tiết kiệm hơn",
    },

    recommended: {
        title: "Có thể bạn sẽ thích",
        subtitle: "Gợi ý dành riêng cho bạn",
    },

    popular: {
        title: "Dịch vụ được đặt nhiều",
        subtitle: "Những dịch vụ được khách hàng lựa chọn",
    },
};


// =====================================================
// FORMAT PRICE
// =====================================================

const formatCurrency = (value) => {

    if (value == null || value === "") {
        return "Liên hệ";
    }

    const amount = Number(value);

    return Number.isFinite(amount)

        ? `${amount.toLocaleString("vi-VN")}đ`

        : "Liên hệ";
};


// =====================================================
// NORMALIZE SERVICE CARD
// =====================================================

const normalizeService = (service) => {

    const serviceId =
        service?.serviceId ??
        service?.id;

    const discount =
        service?.hasDiscount === true ||
        service?.isDiscount === true;

    const priceValue = discount

        ? service?.discountedMinPrice ??
          service?.lowestPrice ??
          service?.minPrice ??
          service?.price

        : service?.lowestPrice ??
          service?.minPrice ??
          service?.price;

    const originalPrice =
        service?.originalMinPrice;

    return {

        ...service,

        id: serviceId,

        serviceId,

        title:
            service?.serviceName ??
            service?.name ??
            service?.title ??
            "Dịch vụ",

        image: resolveApiUrl(
            service?.thumbnail ??
            service?.imageUrl ??
            service?.serviceImage ??
            service?.image
        ) || "",

        price:

            priceValue == null

                ? "Liên hệ"

                : Number.isFinite(Number(priceValue))

                    ? `Từ ${formatCurrency(priceValue)}`

                    : String(priceValue),

        oldPrice:

            discount && originalPrice != null

                ? formatCurrency(originalPrice)

                : service?.oldPrice ?? null,

        isDiscount: discount,

        hasDiscount: discount,

        discountType:
            service?.discountType,

        discountValue:
            service?.discountValue,

        discountPercent:
            service?.discountType === "PERCENT"
                ? Number(service?.discountValue ?? 0)
                : null,

        discountEndAt:
            service?.discountEndAt ?? null,

        rating: Number(
            service?.averageRating ??
            service?.ratingAvg ??
            service?.rating ??
            0
        ),

        reviewCount: Number(
            service?.reviewCount ??
            service?.ratingCount ??
            0
        ),

        bookingCount: Number(
            service?.bookingCount ?? 0
        ),

        providerAccountStatus:
            service?.providerAccountStatus ??
            service?.providerStatus,

        currentOpen:
            service?.currentOpen ??
            service?.providerOpen,

        provider: {

            ...(service?.provider || {}),

            profileId:
                service?.providerId ??
                service?.provider?.profileId,

            name:
                service?.providerName ??
                service?.provider?.name ??
                "",

            avatar: resolveApiUrl(
                service?.providerAvatar ??
                service?.providerAvatarUrl ??
                service?.provider?.avatar
            ) || "",
        },
    };
};


// =====================================================
// REMOVE DUPLICATE SERVICES
// =====================================================

const normalizeServices = (items) => {

    const map = new Map();

    for (const service of items) {

        if (!service) continue;

        const item = normalizeService(service);

        if (item.serviceId == null) continue;

        const key = String(item.serviceId);

        if (!map.has(key)) {

            map.set(key, item);
        }
    }

    return [...map.values()];
};


// =====================================================
// SKELETON
// =====================================================

function ServiceSkeleton() {

    return (
        <div className="
            grid grid-cols-2
            sm:grid-cols-4
            lg:grid-cols-5
            items-stretch gap-3
        ">
            {Array.from({ length: PAGE_SIZE }).map((_, index) => (

                <div

                    key={index}

                    className="
                        min-h-[290px]
                        animate-pulse
                        rounded-[14px]
                        border border-[#DDE5EC]
                        bg-white p-[6px]
                    "
                >

                    <div className="
                        aspect-[1.65/1]
                        rounded-[10px]
                        bg-[#E7EDF2]
                    " />

                    <div className="space-y-3 p-2">

                        <div className="h-4 w-4/5 rounded bg-[#E7EDF2]" />

                        <div className="h-3 w-3/5 rounded bg-[#E7EDF2]" />

                        <div className="h-3 w-2/5 rounded bg-[#E7EDF2]" />

                        <div className="h-3 w-3/4 rounded bg-[#E7EDF2]" />

                        <div className="
                            flex items-center
                            justify-between gap-2 pt-5
                        ">

                            <div className="h-4 w-2/5 rounded bg-[#E7EDF2]" />

                            <div className="h-8 w-2/5 rounded bg-[#E7EDF2]" />

                        </div>

                    </div>

                </div>

            ))}

        </div>
    );
}


// =====================================================
// SERVICE GROUP PAGE
// =====================================================

export default function ServiceGroupPage() {

    const { categoryKey } = useParams();

    const navigate = useNavigate();

    const { user, token } = useAuth();

    const [searchParams, setSearchParams] =
        useSearchParams();

    const section = GROUPS[categoryKey];

    const isRecommended =
        categoryKey === "recommended";

    const customerId = Number(
        user?.authId ??
        localStorage.getItem("authId")
    );

    const validCustomerId =
        Number.isSafeInteger(customerId) &&
        customerId > 0;


    // =================================================
    // PHÂN TRANG
    // =================================================

    // Recommendation sử dụng page thông thường.

    const rawPage = Number(
        searchParams.get("page") || 1
    );

    const recommendationPage =

        Number.isSafeInteger(rawPage) &&
        rawPage > 0

            ? rawPage - 1

            : 0;


    // Home sử dụng danh sách cursor để hỗ trợ
    // cả Trang trước và Trang sau.

    const cursorHistory = (
        searchParams.get("cursors") || ""
    )
        .split(",")
        .filter(cursor => /^\d+:\d+$/.test(cursor));

    const cursor =
        cursorHistory.length > 0

            ? cursorHistory[cursorHistory.length - 1]

            : null;

    const page = isRecommended

        ? recommendationPage

        : cursorHistory.length;


    // =================================================
    // LOAD DATA - TANSTACK QUERY
    // =================================================

    const groupQuery = useQuery({

        queryKey: [

            "home-service-group",

            categoryKey,

            isRecommended ? customerId : null,

            isRecommended ? recommendationPage : cursor,

            PAGE_SIZE,
        ],

        enabled:

            Boolean(section) &&

            (
                !isRecommended ||
                Boolean(token && validCustomerId)
            ),

        queryFn: async ({ signal }) => {

            // =========================================
            // GỢI Ý CÁ NHÂN HÓA
            // =========================================

            if (isRecommended) {

                const response =
                    await getPersonalizedRecommendations(

                        customerId,

                        recommendationPage,

                        PAGE_SIZE
                    );

                const items = Array.isArray(response)

                    ? response

                    : response?.content ?? [];

                if (!Array.isArray(items)) {

                    throw new Error(
                        "Dữ liệu đề xuất không hợp lệ."
                    );
                }

                return {

                    content:
                        normalizeServices(items),

                    hasNext:
                        response?.hasNext ??
                        (items.length === PAGE_SIZE),

                    nextCursor: null,
                };
            }


            // =========================================
            // DISCOVERY / PROMOTIONS / POPULAR
            // =========================================

            const response =
                await getHomeServicePage(

                    {
                        group: categoryKey,

                        cursor,

                        size: PAGE_SIZE,
                    },

                    { signal }
                );

            if (!Array.isArray(response?.content)) {

                throw new Error(
                    "Dữ liệu danh sách không hợp lệ."
                );
            }

            return {

                content:
                    normalizeServices(
                        response.content
                    ),

                hasNext:
                    Boolean(
                        response.hasNext &&
                        response.nextCursor
                    ),

                nextCursor:
                    response.nextCursor ?? null,
            };
        },

        staleTime:
            isRecommended ? 0 : 30_000,

        gcTime: 5 * 60_000,

        retry: 1,

        refetchOnWindowFocus: false,
    });


    const services =
        groupQuery.data?.content ?? [];

    const hasNext =
        groupQuery.data?.hasNext ?? false;

    const loading =
        groupQuery.isLoading;

    const error =
        groupQuery.error;


    // =================================================
    // GO BACK
    // =================================================

    const handleGoBack = () => {

        if (window.history.state?.idx > 0) {

            navigate(-1);

        } else {

            navigate("/user", {
                replace: true,
            });
        }
    };


    // =================================================
    // CHANGE PAGE
    // =================================================

    const changePage = (direction) => {

        if (loading) return;

        if (direction > 0 && !hasNext) {
            return;
        }

        if (direction < 0 && page === 0) {
            return;
        }

        if (isRecommended) {

            setSearchParams(

                {
                    page: String(
                        page + direction + 1
                    ),
                },

                { replace: true }
            );

        } else {

            const nextHistory =
                [...cursorHistory];

            if (direction > 0) {

                const nextCursor =
                    groupQuery.data?.nextCursor;

                if (!nextCursor) return;

                nextHistory.push(nextCursor);

            } else {

                nextHistory.pop();
            }

            const params = new URLSearchParams();

            if (nextHistory.length > 0) {

                params.set(
                    "cursors",
                    nextHistory.join(",")
                );
            }

            setSearchParams(

                params,

                { replace: true }
            );
        }

        window.scrollTo({
            top: 0,
            behavior: "smooth",
        });
    };


    // =================================================
    // INVALID GROUP
    // =================================================

    if (!section) {

        return (

            <div className="py-16 text-center">

                <h1 className="font-bold text-[#2F416D]">
                    Không tìm thấy nhóm dịch vụ
                </h1>

                <button
                    type="button"
                    onClick={handleGoBack}
                    className="mt-4 text-sm text-[#587C8D]"
                >
                    Quay lại
                </button>

            </div>
        );
    }


    const isGeneralRecommendation =

        isRecommended &&

        services.length > 0 &&

        services.every(
            item =>
                item.reasonType === "COLD_START" ||
                item.reasonType === "POPULAR_FALLBACK"
        );


    const title = isGeneralRecommendation

        ? "Dịch vụ gợi ý"

        : section.title;


    const subtitle = isGeneralRecommendation

        ? "Khám phá những dịch vụ nổi bật trên Ocean"

        : section.subtitle;


    const buttonClassName = `
        inline-flex h-9 items-center
        justify-center gap-1.5
        rounded-lg border border-[#CBD9E6]
        bg-white px-3
        text-xs font-semibold text-[#2F416D]
        transition-colors
        hover:bg-[#EAF1F5]
        disabled:cursor-not-allowed
        disabled:opacity-40
    `;


    // =================================================
    // RENDER
    // =================================================

    return (

        <main className="
            min-h-screen
            bg-[#F5EFEB]/50
            pb-10 text-[#2F416D]
        ">

            <div className="
                mx-auto max-w-[1380px]
                px-4 py-5
                sm:px-6
                xl:px-12
            ">

                {/* QUAY LẠI */}

                <button

                    type="button"

                    onClick={handleGoBack}

                    className="
                        mb-4 inline-flex
                        items-center gap-2
                        text-sm font-semibold
                        text-[#587C8D]
                        hover:text-[#2F416D]
                    "
                >

                    <ArrowLeft size={18} />

                    Quay lại

                </button>


                {/* Tiêu đề đồng bộ với từng nhóm trên Home */}
                <header className={`mb-5 py-5 text-center sm:py-7 ${categoryKey === "promotions" ? "rounded-xl bg-[#2F416D] text-white" : "text-[#2F416D]"}`}>
                    <div className="flex items-center justify-center gap-4">
                        <span aria-hidden="true" className={`hidden h-px w-12 sm:block ${categoryKey === "promotions" ? "bg-white/40" : "bg-[#AFC4D2]"}`} />
                        <h1 className="text-xl font-bold tracking-tight sm:text-[26px]">{title}</h1>
                        <span aria-hidden="true" className={`hidden h-px w-12 sm:block ${categoryKey === "promotions" ? "bg-white/40" : "bg-[#AFC4D2]"}`} />
                    </div>
                    <p className={`mt-1.5 text-sm ${categoryKey === "promotions" ? "text-[#DDE8F1]" : "text-[#587C8D]"}`}>{subtitle}</p>
                </header>

                {/* Danh sách không có khung nền bao ngoài */}
                <section className="min-w-0">

                    {/* THÔNG TIN */}

                    <div className="
                        mb-4 flex items-center border-b border-[#CBD9E6] pb-3
                        justify-between gap-3
                        text-xs sm:text-sm
                        text-[#587C8D]
                    ">

                        <span>

                            {loading

                                ? "Đang tải dịch vụ..."

                                : error

                                    ? "Không tải được dữ liệu"

                                    : `Hiển thị ${services.length} dịch vụ`
                            }

                        </span>

                        <span>
                            Trang {page + 1}
                        </span>

                    </div>


                    {/* LOADING */}

                    {loading && (
                        <ServiceSkeleton />
                    )}


                    {/* ERROR */}

                    {!loading && error && (

                        <div className="
                            rounded-xl
                            bg-white
                            px-5 py-12
                            text-center
                        ">

                            <p className="font-semibold">
                                Không thể tải dịch vụ
                            </p>

                            <p className="
                                mt-2 text-sm
                                text-[#587C8D]
                            ">

                                {error.message ||
                                    "Vui lòng thử lại."}

                            </p>

                            <button

                                type="button"

                                onClick={() =>
                                    groupQuery.refetch()
                                }

                                className="
                                    mt-4 inline-flex
                                    items-center gap-2
                                    rounded-lg
                                    bg-[#2F416D]
                                    px-4 py-2
                                    text-xs font-semibold
                                    text-white
                                "
                            >

                                <RefreshCw size={15} />

                                Thử lại

                            </button>

                        </div>

                    )}


                    {/* EMPTY */}

                    {!loading &&
                        !error &&
                        services.length === 0 && (

                            <div className="
                                rounded-xl bg-white
                                px-5 py-12
                                text-center
                            ">

                                <SearchX

                                    size={30}

                                    className="
                                        mx-auto mb-3
                                        text-[#91AAB7]
                                    "
                                />

                                <p className="font-semibold">

                                    {isRecommended &&
                                        !validCustomerId

                                        ? "Vui lòng đăng nhập"

                                        : "Chưa có dịch vụ phù hợp"
                                    }

                                </p>

                                <button

                                    type="button"

                                    onClick={handleGoBack}

                                    className="
                                        mt-4 text-sm
                                        font-semibold
                                        text-[#587C8D]
                                    "
                                >

                                    Quay lại

                                </button>

                            </div>

                        )}


                    {/* SERVICE CARD */}

                    {!loading &&
                        !error &&
                        services.length > 0 && (

                            <div className="
                                grid grid-cols-2
                                sm:grid-cols-4
                                lg:grid-cols-5
                                items-stretch gap-3
                            ">

                                {services.map(item => (

                                    <div

                                        key={item.serviceId}

                                        className="
                                            flex min-w-0
                                            [&>*]:w-full
                                        "
                                    >

                                        <ServiceCard
                                            item={item}
                                        />

                                    </div>

                                ))}

                            </div>

                        )}


                    {/* PAGINATION */}

                    {!loading &&
                        !error &&
                        (page > 0 || hasNext) && (

                            <div className="
                                mt-6 flex items-center
                                justify-center gap-2
                                border-t
                                border-[#CBD9E6]/60
                                pt-4
                            ">

                                <button

                                    type="button"

                                    disabled={page === 0}

                                    onClick={() =>
                                        changePage(-1)
                                    }

                                    className={buttonClassName}
                                >

                                    <ChevronLeft size={16} />

                                    Trang trước

                                </button>


                                <span

                                    aria-current="page"

                                    className="
                                        flex h-9 min-w-9
                                        items-center
                                        justify-center
                                        rounded-lg
                                        bg-[#2F416D]
                                        px-3
                                        text-sm font-bold
                                        text-white
                                    "
                                >

                                    {page + 1}

                                </span>


                                <button

                                    type="button"

                                    disabled={!hasNext}

                                    onClick={() =>
                                        changePage(1)
                                    }

                                    className={buttonClassName}
                                >

                                    Trang sau

                                    <ChevronRight size={16} />

                                </button>

                            </div>

                        )}

                </section>

            </div>

        </main>
    );
}
