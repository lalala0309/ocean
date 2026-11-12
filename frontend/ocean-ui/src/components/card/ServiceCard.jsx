
import {
    CalendarCheck,
    Heart,
    Star,
    Store,
    ImageOff,
} from "lucide-react";

import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

import {
    addFavoriteService,
    getFavoriteServices,
    removeFavoriteService,
} from "../../api/favoriteApi";

export default function ServiceCard({ item }) {
    const navigate = useNavigate();

    const [liked, setLiked] = useState(false);
    const [favoriteLoading, setFavoriteLoading] = useState(false);
    const [imageFailed, setImageFailed] = useState(false);
    const [providerAvatarFailed, setProviderAvatarFailed] = useState(false);
    // ==========================================
    // THÔNG TIN DỊCH VỤ
    // ==========================================
    const serviceId = item?.serviceId ?? item?.id;

    const serviceName =
        item?.title ||
        item?.name ||
        "Dịch vụ";

    const image =
        item?.image ||
        item?.imageUrl ||
        "";

    const provider = item?.provider || {};

    const profileId =
        provider?.profileId ??
        item?.providerProfileId;

    const providerName =
        provider?.name ||
        provider?.shopName ||
        item?.providerName ||
        "";

    const providerAvatar =
        provider?.avatar ||
        provider?.avatarUrl ||
        item?.providerAvatar ||
        "";
    useEffect(() => {
        setProviderAvatarFailed(false);
    }, [providerAvatar]);

    const isSuspended =
        item?.providerAccountStatus === "SUSPENDED" ||
        item?.providerStatus === "SUSPENDED";

    const currentOpen =
        item?.currentOpen ??
        item?.providerCurrentOpen ??
        provider?.currentOpen;

    const isClosed = currentOpen === false;
    const isUnavailable = isSuspended || isClosed;

    // ==========================================
    // ĐÁNH GIÁ VÀ LƯỢT ĐẶT
    // ==========================================

    const getValidNumber = (value) => {
        if (
            value === null ||
            value === undefined ||
            value === ""
        ) {
            return null;
        }

        const number = Number(value);

        return Number.isFinite(number) && number >= 0
            ? number
            : null;
    };

    // Điểm đánh giá
    const rating = getValidNumber(
        item?.rating ??
        item?.ratingAvg ??
        item?.serviceRatingAvg
    );

    // Số lượt đánh giá
    const reviews = getValidNumber(
        item?.reviewCount ??
        item?.ratingCount ??
        item?.serviceRatingCount
    );

    // Số lượt đặt
    const bookings = getValidNumber(
        item?.bookingCount ??
        item?.booked ??
        item?.serviceBookingCount
    );


    // ==========================================
    // GIÁ VÀ ƯU ĐÃI
    // ==========================================
    const discount = item?.isDiscount === true;

    const price = item?.price || "Liên hệ";
    const oldPrice = item?.oldPrice || null;

    const discountLabel = (() => {
        if (!discount) return "";

        if (item?.discountType === "PERCENT") {
            const percent = Number(
                item?.discountPercent ??
                item?.discountValue
            );

            return Number.isFinite(percent) && percent > 0
                ? `-${percent}%`
                : "";
        }

        const amount = Number(item?.discountValue);

        return Number.isFinite(amount) && amount > 0
            ? `-${amount.toLocaleString("vi-VN")}đ`
            : "";
    })();

    // ==========================================
    // RESET ẢNH
    // ==========================================
    useEffect(() => {
        setImageFailed(false);
    }, [image]);

    // ==========================================
    // YÊU THÍCH
    // ==========================================
    useEffect(() => {
        setLiked(false);

        if (serviceId == null || !localStorage.getItem("token")) {
            return;
        }

        let active = true;

        getFavoriteServices()
            .then((data) => {
                const values = Array.isArray(data)
                    ? data
                    : Array.isArray(data?.data)
                        ? data.data
                        : Array.isArray(data?.content)
                            ? data.content
                            : [];

                if (!active) return;

                const isFavorite = values.some((entry) => {
                    const id =
                        entry?.serviceId ??
                        entry?.id ??
                        entry?.service?.serviceId;

                    return String(id) === String(serviceId);
                });

                setLiked(isFavorite);
            })
            .catch((error) => {
                console.warn("SEARCH CARD FAVORITES:", error);
            });

        return () => {
            active = false;
        };
    }, [serviceId]);

    // ==========================================
    // ĐIỀU HƯỚNG
    // ==========================================
    const openService = () => {
        if (serviceId == null) return;

        navigate(`/user/service/${serviceId}`);
    };

    const openProvider = (event) => {
        event.stopPropagation();

        if (profileId == null) return;

        navigate(`/user/provider-store/${profileId}`);
    };

    // ==========================================
    // BẬT / TẮT YÊU THÍCH
    // ==========================================
    const toggleFavorite = async (event) => {
        event.stopPropagation();

        if (serviceId == null || favoriteLoading) return;

        if (!localStorage.getItem("token")) {
            navigate("/login");
            return;
        }

        const previous = liked;

        setLiked(!previous);
        setFavoriteLoading(true);

        try {
            if (previous) {
                await removeFavoriteService(serviceId);
            } else {
                await addFavoriteService(serviceId);
            }

            window.dispatchEvent(
                new CustomEvent("ocean-favorite-updated", {
                    detail: {
                        serviceId,
                        isFavorite: !previous,
                    },
                })
            );
        } catch (error) {
            setLiked(previous);
            console.error("SEARCH FAVORITE ERROR:", error);
        } finally {
            setFavoriteLoading(false);
        }
    };

    // ==========================================
    // GIAO DIỆN CARD DỊCH VỤ
    // ==========================================
    return (
        <article
            onClick={openService}
            className="
                group flex h-full w-full min-w-0
                cursor-pointer flex-col
                overflow-hidden
                rounded-[18px]
                border border-[#DDE5EC]
                bg-white
                p-[7px]
                shadow-[0_2px_6px_rgba(47,65,109,0.08)]
                transition-all duration-300
                hover:-translate-y-1
                hover:border-[#587C8D]/40
                hover:shadow-[0_8px_20px_rgba(47,65,109,0.12)]
            "
        >
            {/* ==================================
                1. ẢNH DỊCH VỤ
            ================================== */}
            <div
                className="
                    relative aspect-[1.65/1]
                    w-full overflow-hidden
                    rounded-[14px]
                    bg-[#EDF3F6]
                "
            >
                {image && !imageFailed ? (
                    <img
                        src={image}
                        alt={serviceName}
                        loading="lazy"
                        className="
                            h-full w-full object-cover
                            transition-transform duration-500
                            group-hover:scale-105
                        "
                        onError={() => setImageFailed(true)}
                    />
                ) : (
                    <div
                        className="
                            flex h-full w-full
                            flex-col items-center justify-center
                            gap-2 text-[#91AAB7]
                        "
                    >
                        <ImageOff size={25} strokeWidth={1.5} />
                        <span className="text-[11px]">
                            Chưa có ảnh
                        </span>
                    </div>
                )}

                {/* Tag giảm giá */}
                {discountLabel && (
                    <span
                        className="
                            absolute left-2 top-2
                            rounded-full
                            bg-[#EF3445]
                            px-3 py-1
                            text-[12px] font-bold
                            text-white
                            shadow-sm
                        "
                    >
                        {discountLabel}
                    </span>
                )}
                {/* Nút yêu thích */}
                <button
                    type="button"
                    onClick={toggleFavorite}
                    disabled={favoriteLoading}
                    aria-label={liked ? "Bỏ yêu thích" : "Thêm yêu thích"}
                    aria-pressed={liked}
                    className="
                        absolute right-2 top-2
                        flex h-[30px] w-[30px]
                        items-center justify-center
                        rounded-full
                        border border-white/80
                        bg-white/95
                        shadow-[0_2px_8px_rgba(47,65,109,0.12)]
                        backdrop-blur-sm
                        transition-all duration-200
                        hover:scale-110
                        hover:bg-white
                        hover:shadow-[0_4px_12px_rgba(47,65,109,0.18)]
                        active:scale-95
                        disabled:opacity-60
                    "
                >
                    <Heart
                        size={16}
                        strokeWidth={2}
                        className={
                            liked
                                ? "fill-red-500 text-red-500"
                                : "text-[#2F416D]"
                        }
                    />
                </button>


                {/* Trạng thái nhà cung cấp */}
                {isUnavailable && (
                    <div
                        className="
                            absolute inset-x-0 bottom-0
                            bg-[#2F416D]/85
                            px-2 py-1.5
                            text-center text-[10px]
                            font-semibold text-white
                        "
                    >
                        {isSuspended
                            ? "Tạm ngừng hoạt động"
                            : "Đã đóng cửa"}
                    </div>
                )}
            </div>

            {/* ==================================
                2. NỘI DUNG
            ================================== */}
            <div
                className="
                    flex flex-1 flex-col
                    px-2.5 pb-2.5 pt-4
                "
            >
                {/* Tên dịch vụ */}
                <h3
                    title={serviceName}
                    className="
                        line-clamp-2
                        min-h-[23px]
                        text-[15px]
                        font-bold
                        leading-[20px]
                        text-[#2F416D]
                        transition-colors
                        group-hover:text-[#587C8D]
                    "
                >
                    {serviceName}
                </h3>

                {/* NHÀ CUNG CẤP - AVATAR + TÊN */}
                {providerName && (
                    <button
                        type="button"
                        onClick={openProvider}
                        disabled={profileId == null}
                        title={`Xem cửa hàng ${providerName}`}
                        className="
                            group/provider
                            mt-1.5 flex max-w-full min-w-0
                            items-center gap-2 self-start
                            rounded-full
                            py-0.5 pl-0.5 pr-2.5
                            text-left
                            transition-all duration-300
                            hover:bg-[#EAF3FF]
                            hover:shadow-[0_2px_8px_rgba(22,141,152,0.10)]
                            focus-visible:outline-2
                            focus-visible:outline-[#168D98]
                            disabled:cursor-default
                        "
                    >
                        {/* Avatar */}
                        <div
                            className="
                                flex h-[25px] w-[25px]
                                shrink-0 items-center justify-center
                                overflow-hidden rounded-full
                                border border-[#DDE5EC]
                                bg-[#EAF3F3]
                                text-[#587C8D]
                                transition-all duration-300
                                group-hover/provider:scale-110
                                group-hover/provider:border-[#168D98]
                                group-hover/provider:shadow-[0_0_0_3px_rgba(22,141,152,0.12)]
                            "
                        >
                            {providerAvatar && !providerAvatarFailed ? (
                                <img
                                    src={providerAvatar}
                                    alt={providerName}
                                    loading="lazy"
                                    className="
                                        h-full w-full object-cover
                                        transition-transform duration-300
                                        group-hover/provider:scale-110
                                    "
                                    onError={() => setProviderAvatarFailed(true)}
                                />
                            ) : (
                                <Store size={13} strokeWidth={1.8} />
                            )}
                        </div>

                        {/* Tên nhà cung cấp */}
                        
                        <span
                            className="
                                min-w-0 truncate
                                text-[11px] font-semibold
                                text-[#2F416D]
                                transition-colors duration-300
                                group-hover/provider:text-[#5B8FC9]
                            "
                        >
                            {providerName}
                        </span>

                    </button>
                )}

                {/* ==================================
                    3. ĐÁNH GIÁ VÀ LƯỢT ĐẶT
                ================================== */}

                <div
                className="
                    mt-1.5 flex min-h-[18px]
                    flex-wrap items-center
                    gap-x-2 gap-y-1
                    text-[11px]
                    text-[#52647E]
                "
                >
                {/* ĐÁNH GIÁ */}
                <span className="inline-flex items-center gap-1">
                    <Star
                    size={14}
                    className="fill-amber-400 text-amber-400"
                    />

                    {rating !== null ? (
                    <>
                        <strong className="text-[#2F416D]">
                        {rating.toFixed(1)}
                        </strong>

                        {reviews !== null && (
                        <span className="text-[#587C8D]">
                            ({reviews.toLocaleString("vi-VN")})
                        </span>
                        )}
                    </>
                    ) : (
                    <span className="text-[#8191A5]">
                        Chưa có đánh giá
                    </span>
                    )}
                </span>

                <span className="text-[#9AAEB9]">·</span>

                {/* LƯỢT ĐẶT */}
                <span className="text-[#587C8D]">
                    {bookings !== null
                    ? `Đã đặt ${bookings.toLocaleString("vi-VN")}`
                    : "Chưa có dữ liệu lượt đặt"}
                </span>
                </div>


                {/* ==================================
                    4. GIÁ + NÚT ĐẶT NGAY
                ================================== */}
                <div className="mt-auto pt-5">
                    <div
                        className="
                            flex items-end
                            justify-between
                            gap-2
                        "
                    >
                        {/* Giá */}
                        <div className="min-w-0 flex-1">
                            <div
                                className="
                                    flex flex-wrap
                                    items-baseline
                                    gap-x-1.5 gap-y-0.5
                                "
                            >
                                <span
                                    className={`
                                        text-[14px]
                                        font-bold
                                        leading-5
                                        ${
                                            discount
                                                ? "text-red-600"
                                                : "text-[#2F416D]"
                                        }
                                    `}
                                >
                                    {price}
                                </span>

                                {discount && oldPrice && (
                                    <span
                                        className="
                                            text-[10px]
                                            text-gray-400
                                            line-through
                                        "
                                    >
                                        {oldPrice}
                                    </span>
                                )}
                            </div>
                        </div>

                        {/* Nút đặt ngay */}
                        <button
                            type="button"
                            onClick={(event) => {
                                event.stopPropagation();

                                if (!isUnavailable) {
                                    openService();
                                }
                            }}
                            disabled={
                                isUnavailable ||
                                serviceId == null
                            }
                            className={`
                                flex h-[34px]
                                shrink-0
                                items-center
                                justify-center
                                gap-1.5
                                rounded-lg
                                px-3
                                text-[11px]
                                font-bold
                                shadow-sm
                                transition-all duration-200
                                ${
                                    isUnavailable
                                        ? "cursor-not-allowed bg-gray-200 text-gray-500"
                                        : "bg-[#2F416D] text-white hover:bg-[#26375E]"
                                }
                            `}
                        >
                            <CalendarCheck size={14} />

                            <span>
                                {isSuspended
                                    ? "Tạm ngừng"
                                    : isClosed
                                        ? "Đã đóng"
                                        : "Đặt ngay"}
                            </span>
                        </button>
                    </div>
                </div>
            </div>
        </article>
    );
}
