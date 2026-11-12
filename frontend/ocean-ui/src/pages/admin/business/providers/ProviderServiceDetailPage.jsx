import {
    ArrowLeft,
    Clock3,
    FileText,
    ListOrdered,
    MapPin,
    ShieldCheck,
    Star,
} from "lucide-react";

import { useEffect, useState } from "react";

import {
    useLocation,
    useNavigate,
    useParams,
} from "react-router-dom";

import { API_BASE_URL } from "../../../../api/apiClient";

import {
    getReviewsByServiceId,
} from "../../../../api/ReviewApi";

import {
    getPackagesByService,
    getServiceById,
} from "../../../../api/ServiceApi";

const fallbackPackages = [
    {
        packageId: 1,
        name: "Gói tiêu chuẩn",
        description:
            "Phù hợp nhu cầu cơ bản.",
        basePrice: 180000,
        discountedPrice: 150000,
        durationMinutes: 120,
        ratingAvg: 4.9,
        bookingCount: 54,
        hasDiscount: true,
    },
    {
        packageId: 2,
        name: "Gói nâng cao",
        description:
            "Phù hợp không gian lớn hơn.",
        basePrice: 250000,
        durationMinutes: 180,
        ratingAvg: 4.8,
        bookingCount: 32,
        hasDiscount: false,
    },
];

const fallbackServices = {
    1001: {
        serviceId: 1001,
        name: "Vệ sinh nhà theo giờ",
        categoryName: "Vệ sinh nhà",
        description:
            "Dịch vụ vệ sinh phòng khách, phòng ngủ, bếp và khu vực sinh hoạt.",
        imageUrl:
            "https://picsum.photos/seed/service-1001/900/700",
        ratingAvg: 4.9,
        ratingCount: 52,
        bookingCount: 86,
        location:
            "Phường An Khánh, Cần Thơ",
    },

    1002: {
        serviceId: 1002,
        name: "Vệ sinh căn hộ",
        categoryName: "Vệ sinh nhà",
        description:
            "Vệ sinh căn hộ diện tích từ 40 đến 80m².",
        imageUrl:
            "https://picsum.photos/seed/service-1002/900/700",
        ratingAvg: 4.8,
        ratingCount: 34,
        bookingCount: 61,
        location:
            "Phường An Khánh, Cần Thơ",
    },

    1003: {
        serviceId: 1003,
        name: "Vệ sinh máy lạnh",
        categoryName: "Máy lạnh",
        description:
            "Làm sạch dàn lạnh, lưới lọc và kiểm tra hoạt động của máy.",
        imageUrl:
            "https://picsum.photos/seed/service-1003/900/700",
        ratingAvg: 4.7,
        ratingCount: 28,
        bookingCount: 49,
        location:
            "Phường An Khánh, Cần Thơ",
    },

    1004: {
        serviceId: 1004,
        name: "Giặt sofa tại nhà",
        categoryName: "Sofa và nệm",
        description:
            "Giặt sofa vải, khử mùi và làm sạch bụi bẩn.",
        imageUrl:
            "https://picsum.photos/seed/service-1004/900/700",
        ratingAvg: 4.6,
        ratingCount: 19,
        bookingCount: 37,
        location:
            "Phường An Khánh, Cần Thơ",
    },
};

const resolveApiUrl = (url) => {
    if (!url) return "";

    if (
        url.startsWith("http://") ||
        url.startsWith("https://") ||
        url.startsWith("blob:") ||
        url.startsWith("data:")
    ) {
        return url;
    }

    return `${API_BASE_URL}${url}`;
};

export default function ProviderServiceDetailPage() {
    const { providerId, serviceId } =
        useParams();

    const { state } =
        useLocation();

    const navigate =
        useNavigate();

    const [service, setService] =
        useState(
            state?.service ||
            fallbackServices[
            serviceId
            ] ||
            null
        );

    const [packages, setPackages] =
        useState([]);

    const [reviews, setReviews] =
        useState([]);

    const [tab, setTab] =
        useState("INFORMATION");

    const [image, setImage] =
        useState("");

    const [loading, setLoading] =
        useState(true);

    useEffect(() => {
        let active = true;

        Promise.allSettled([
            getServiceById(
                serviceId
            ),

            getPackagesByService(
                serviceId
            ),

            getReviewsByServiceId(
                localStorage.getItem(
                    "token"
                ),
                serviceId,
                localStorage.getItem(
                    "authId"
                )
            ),
        ])
            .then(
                ([
                    detailResult,
                    packageResult,
                    reviewResult,
                ]) => {
                    if (!active) {
                        return;
                    }

                    const detail =
                        detailResult.status ===
                            "fulfilled"
                            ? detailResult.value
                            : state?.service ||
                            fallbackServices[
                            serviceId
                            ];

                    const packageItems =
                        packageResult.status ===
                            "fulfilled"
                            ? packageResult.value
                            : [];

                    const reviewItems =
                        reviewResult.status ===
                            "fulfilled"
                            ? reviewResult.value
                            : [];

                    setService(
                        detail ||
                        null
                    );

                    setPackages(
                        Array.isArray(
                            packageItems
                        ) &&
                            packageItems.length
                            ? packageItems
                            : fallbackPackages
                    );

                    setReviews(
                        Array.isArray(
                            reviewItems
                        )
                            ? reviewItems
                            : []
                    );

                    setImage(
                        detail?.imageUrl ||
                        state?.service
                            ?.imageUrl ||
                        fallbackServices[
                            serviceId
                        ]?.imageUrl ||
                        ""
                    );
                }
            )
            .finally(() => {
                if (active) {
                    setLoading(
                        false
                    );
                }
            });

        return () => {
            active = false;
        };
    }, [
        serviceId,
        state?.service,
    ]);

    if (loading) {
        return (
            <div className="min-h-screen bg-[#F5EFEB] py-24 text-center font-semibold text-teal">
                Đang tải chi
                tiết dịch vụ...
            </div>
        );
    }

    const current =
        service ||
        state?.service ||
        fallbackServices[
        serviceId
        ] ||
        {};

    const price =
        packages.length
            ? Math.min(
                ...packages.map(
                    (item) =>
                        Number(
                            item.hasDiscount &&
                                item.discountedPrice
                                ? item.discountedPrice
                                : item.basePrice ||
                                0
                        )
                )
            )
            : Number(
                current.originalMinPrice ||
                0
            );

    const tabs = [
        {
            key: "INFORMATION",
            label: "Thông tin",
        },
        {
            key: "PACKAGES",
            label: "Gói dịch vụ",
            count: packages.length,
        },
        {
            key: "REVIEWS",
            label: "Đánh giá",
            count: reviews.length,
        },
    ];

    const imageUrl = image
        ? resolveApiUrl(image)
        : "/service/dondep.jpg";

    return (
        <div className="min-h-screen bg-[#F5EFEB] pb-10">
            <div className="bg-navy px-4 py-4 text-white sm:px-8">
                <div className="mx-auto flex max-w-[1440px] items-center gap-3">
                    <button
                        type="button"
                        onClick={() =>
                            navigate(-1)
                        }
                        className="flex h-10 w-10 items-center justify-center rounded-lg bg-white/15"
                    >
                        <ArrowLeft
                            size={
                                21
                            }
                        />
                    </button>

                    <div>
                        <p className="text-xs font-bold uppercase tracking-wider text-white/60">
                            Chi tiết
                            dịch vụ
                        </p>

                        <h1 className="text-xl font-black">
                            {current.name ||
                                current.serviceName ||
                                "Dịch vụ"}
                        </h1>
                    </div>
                </div>
            </div>

            <main className="mx-auto max-w-[1440px] px-4 py-6 sm:px-8">
                <section className="overflow-hidden rounded-xl border border-sky/40 bg-white shadow-sm">
                    <div className="grid gap-0 lg:grid-cols-[minmax(0,1fr)_420px]">
                        <div className="h-72 bg-sky/20 lg:h-[390px]">
                            <img
                                src={
                                    imageUrl
                                }
                                alt={
                                    current.name ||
                                    "Dịch vụ"
                                }
                                className="h-full w-full object-cover"
                            />
                        </div>

                        <div className="p-5 sm:p-7">
                            <div className="flex items-start justify-between gap-3">
                                <div>
                                    <h2 className="text-2xl font-black text-navy">
                                        {current.name ||
                                            current.serviceName ||
                                            "Dịch vụ"}
                                    </h2>

                                    <p className="mt-2 font-semibold text-teal">
                                        {current.categoryName ||
                                            state?.categoryName ||
                                            "Dịch vụ"}
                                    </p>
                                </div>

                                <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-700">
                                    {current.status ===
                                        "PENDING"
                                        ? "Chờ duyệt"
                                        : "Đang hoạt động"}
                                </span>
                            </div>

                            <div className="mt-5 flex flex-wrap gap-4 text-sm text-teal">
                                <span className="inline-flex items-center gap-1">
                                    <Star
                                        size={
                                            15
                                        }
                                        fill="currentColor"
                                        className="text-amber-500"
                                    />

                                    {Number(
                                        current.ratingAvg ??
                                        current.rating ??
                                        0
                                    ).toFixed(
                                        1
                                    )}

                                    {" ("}

                                    {current.ratingCount ??
                                        0}

                                    {")"}
                                </span>

                                <span>
                                    {current.bookingCount ??
                                        0}{" "}
                                    lượt đặt
                                </span>
                            </div>

                            <p className="mt-5 text-2xl font-black text-red-500">
                                Từ{" "}
                                {price.toLocaleString(
                                    "vi-VN"
                                )}
                                đ
                            </p>

                            <div className="mt-5 space-y-3 border-t border-sky/20 pt-5 text-sm text-teal">
                                <p className="flex items-center gap-2">
                                    <MapPin
                                        size={
                                            16
                                        }
                                    />

                                    {current.location ||
                                        "Đang cập nhật khu vực"}
                                </p>

                                <p className="flex items-center gap-2">
                                    <Clock3
                                        size={
                                            16
                                        }
                                    />

                                    {
                                        packages.length
                                    }{" "}
                                    gói dịch
                                    vụ
                                </p>
                            </div>
                        </div>
                    </div>

                    <nav className="flex border-t border-sky/20 px-3 sm:px-5">
                        {tabs.map(
                            (item) => (
                                <button
                                    type="button"
                                    key={
                                        item.key
                                    }
                                    onClick={() =>
                                        setTab(
                                            item.key
                                        )
                                    }
                                    className={`relative flex-1 px-3 py-4 text-sm font-bold ${tab ===
                                        item.key
                                        ? "text-navy"
                                        : "text-teal/65"
                                        }`}
                                >
                                    {
                                        item.label
                                    }

                                    {item.count !==
                                        undefined && (
                                            <span className="ml-1 text-xs">
                                                {
                                                    item.count
                                                }
                                            </span>
                                        )}

                                    {tab ===
                                        item.key && (
                                            <span className="absolute inset-x-5 bottom-0 h-0.5 bg-navy" />
                                        )}
                                </button>
                            )
                        )}
                    </nav>
                </section>

                <section className="mt-5 rounded-xl border border-sky/40 bg-white p-5 shadow-sm sm:p-6">
                    {tab ===
                        "INFORMATION" && (
                            <Description
                                service={
                                    current
                                }
                            />
                        )}

                    {tab ===
                        "PACKAGES" && (
                            <Packages
                                packages={
                                    packages
                                }
                            />
                        )}

                    {tab ===
                        "REVIEWS" && (
                            <Reviews
                                reviews={
                                    reviews
                                }
                                rating={
                                    current.ratingAvg ??
                                    0
                                }
                                count={
                                    current.ratingCount ??
                                    reviews.length
                                }
                            />
                        )}
                </section>
            </main>
        </div>
    );
}

function Description({
    service,
}) {
    const blocks = [
        {
            title: "Mô tả chi tiết",
            value:
                service.description,
            icon: FileText,
        },
        {
            title:
                "Quy trình thực hiện",
            value: service.steps,
            icon: ListOrdered,
        },
        {
            title:
                "Điều kiện áp dụng",
            value:
                service.condition,
            icon: FileText,
        },
        {
            title:
                "Chính sách dịch vụ",
            value: service.policy,
            icon: ShieldCheck,
        },
        {
            title: "Lưu ý",
            value: service.notes,
            icon: FileText,
        },
    ].filter(
        (item) => item.value
    );

    const visibleBlocks =
        blocks.length
            ? blocks
            : [
                {
                    title:
                        "Mô tả chi tiết",
                    value:
                        "Chưa có thông tin chi tiết.",
                    icon: FileText,
                },
            ];

    return (
        <div>
            <p className="text-xs font-bold uppercase tracking-wider text-teal/65">
                Thông tin chi tiết
            </p>

            <h2 className="mt-1 text-xl font-black text-navy">
                Mô tả, quy trình
                và chính sách
            </h2>

            <div className="mt-5 space-y-3">
                {visibleBlocks.map(
                    ({
                        title,
                        value,
                        icon: Icon,
                    }) => (
                        <div
                            key={
                                title
                            }
                            className="rounded-xl border border-sky/30 bg-[#F8FAFC] p-4"
                        >
                            <h3 className="flex items-center gap-2 font-black text-navy">
                                <Icon
                                    size={
                                        17
                                    }
                                />
                                {
                                    title
                                }
                            </h3>

                            <p className="mt-3 whitespace-pre-line text-sm leading-7 text-teal">
                                {
                                    value
                                }
                            </p>
                        </div>
                    )
                )}
            </div>
        </div>
    );
}

function Packages({
    packages,
}) {
    return (
        <div>
            <p className="text-xs font-bold uppercase tracking-wider text-teal/65">
                Cấu hình dịch vụ
            </p>

            <h2 className="mt-1 text-xl font-black text-navy">
                Gói dịch vụ
            </h2>

            <div className="mt-5 divide-y divide-sky/20 overflow-hidden rounded-xl border border-sky/30">
                {packages.map(
                    (item) => {
                        const finalPrice =
                            item.hasDiscount &&
                                item.discountedPrice
                                ? item.discountedPrice
                                : item.basePrice;

                        return (
                            <div
                                key={
                                    item.packageId
                                }
                                className="grid gap-4 p-5 sm:grid-cols-[1fr_auto]"
                            >
                                <div>
                                    <h3 className="font-black text-navy">
                                        {
                                            item.name
                                        }
                                    </h3>

                                    <p className="mt-1 text-sm text-teal">
                                        {item.description ||
                                            "Chưa có mô tả gói."}
                                    </p>

                                    <div className="mt-3 flex gap-4 text-xs text-teal">
                                        <span>
                                            <Clock3
                                                size={
                                                    13
                                                }
                                                className="mr-1 inline"
                                            />

                                            {item.durationMinutes ||
                                                0}{" "}
                                            phút
                                        </span>

                                        <span>
                                            <Star
                                                size={
                                                    13
                                                }
                                                className="mr-1 inline text-amber-500"
                                                fill="currentColor"
                                            />

                                            {Number(
                                                item.ratingAvg ??
                                                0
                                            ).toFixed(
                                                1
                                            )}

                                            {" · "}

                                            {item.bookingCount ??
                                                0}{" "}
                                            lượt
                                            đặt
                                        </span>
                                    </div>
                                </div>

                                <div className="text-left sm:text-right">
                                    {item.hasDiscount && (
                                        <p className="text-xs text-teal line-through">
                                            {Number(
                                                item.basePrice
                                            ).toLocaleString(
                                                "vi-VN"
                                            )}
                                            đ
                                        </p>
                                    )}

                                    <p className="text-lg font-black text-red-500">
                                        {Number(
                                            finalPrice
                                        ).toLocaleString(
                                            "vi-VN"
                                        )}
                                        đ
                                    </p>
                                </div>
                            </div>
                        );
                    }
                )}
            </div>
        </div>
    );
}

function Reviews({
    reviews,
    rating,
    count,
}) {
    const bars = [
        5,
        4,
        3,
        2,
        1,
    ];

    return (
        <div>
            <p className="text-xs font-bold uppercase tracking-wider text-teal/65">
                Phản hồi khách hàng
            </p>

            <h2 className="mt-1 text-xl font-black text-navy">
                Đánh giá
            </h2>

            <div className="mt-5 grid gap-5 rounded-xl border border-sky/30 bg-[#F8FAFC] p-5 md:grid-cols-[180px_1fr]">
                <div className="text-center">
                    <p className="text-4xl font-black text-red-500">
                        {Number(
                            rating
                        ).toFixed(1)}
                    </p>

                    <div className="mt-2 flex justify-center text-amber-500">
                        {[
                            1,
                            2,
                            3,
                            4,
                            5,
                        ].map(
                            (
                                star
                            ) => (
                                <Star
                                    key={
                                        star
                                    }
                                    size={
                                        16
                                    }
                                    fill={
                                        star <=
                                            Math.round(
                                                rating
                                            )
                                            ? "currentColor"
                                            : "none"
                                    }
                                />
                            )
                        )}
                    </div>

                    <p className="mt-2 text-xs text-teal">
                        {count} đánh giá
                    </p>
                </div>

                <div className="space-y-2">
                    {bars.map(
                        (star) => {
                            const amount =
                                reviews.filter(
                                    (
                                        review
                                    ) =>
                                        review.rating ===
                                        star
                                ).length;

                            const percentage =
                                reviews.length
                                    ? (amount /
                                        reviews.length) *
                                    100
                                    : 0;

                            return (
                                <div
                                    key={
                                        star
                                    }
                                    className="flex items-center gap-2 text-xs text-teal"
                                >
                                    <span className="w-10">
                                        {
                                            star
                                        }{" "}
                                        sao
                                    </span>

                                    <span className="h-2 flex-1 overflow-hidden rounded-full bg-sky/40">
                                        <span
                                            className="block h-full rounded-full bg-navy"
                                            style={{
                                                width: `${percentage}%`,
                                            }}
                                        />
                                    </span>

                                    <span className="w-5 text-right">
                                        {
                                            amount
                                        }
                                    </span>
                                </div>
                            );
                        }
                    )}
                </div>
            </div>

            <div className="mt-4 divide-y divide-sky/20 rounded-xl border border-sky/30">
                {reviews.length ? (
                    reviews.map(
                        (review) => (
                            <article
                                key={
                                    review.reviewId
                                }
                                className="p-5"
                            >
                                <div className="flex items-center justify-between gap-3">
                                    <strong className="text-navy">
                                        {review.displayName ||
                                            "Khách hàng"}
                                    </strong>

                                    <span className="text-xs text-teal">
                                        {review.createdAt
                                            ? new Date(
                                                review.createdAt
                                            ).toLocaleDateString(
                                                "vi-VN"
                                            )
                                            : ""}
                                    </span>
                                </div>

                                <div className="mt-2 flex text-amber-500">
                                    {[
                                        1,
                                        2,
                                        3,
                                        4,
                                        5,
                                    ].map(
                                        (
                                            star
                                        ) => (
                                            <Star
                                                key={
                                                    star
                                                }
                                                size={
                                                    14
                                                }
                                                fill={
                                                    star <=
                                                        review.rating
                                                        ? "currentColor"
                                                        : "none"
                                                }
                                            />
                                        )
                                    )}
                                </div>

                                <p className="mt-3 text-sm leading-6 text-teal">
                                    {
                                        review.comment
                                    }
                                </p>
                            </article>
                        )
                    )
                ) : (
                    <div className="p-10 text-center text-sm text-teal">
                        Chưa có đánh giá
                    </div>
                )}
            </div>
        </div>
    );
}
