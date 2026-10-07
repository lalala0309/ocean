import {
    CalendarCheck,
    Heart,
    MapPin,
    Percent,
    Star,
} from "lucide-react";

import {
    useEffect,
    useRef,
    useState,
} from "react";

import {
    useNavigate,
} from "react-router-dom";

import {
    addFavoriteService,
    getFavoriteServices,
    removeFavoriteService,
} from "../../api/favoriteApi";

export default function ServiceCard({
    item,
    isFavorite = false,
    onToggleFavorite,
}) {
    const navigate = useNavigate();

    const serviceId =
        item?.serviceId ??
        item?.id;

    const provider =
        item?.provider ?? {};

    const isSuspended =
        item?.providerAccountStatus === "SUSPENDED" ||
        item?.providerStatus === "SUSPENDED" ||
        provider?.status === "SUSPENDED";

    const currentOpen =
        item?.currentOpen ??
        item?.providerCurrentOpen ??
        provider?.currentOpen;

    const isClosed =
        currentOpen === false ||
        (
            currentOpen == null &&
            (
                item?.isOpen === false ||
                provider?.isOpen === false
            )
        );

    const isUnavailable =
        isSuspended || isClosed;

    const [
        liked,
        setLiked,
    ] = useState(isFavorite);

    /*
     * Hiệu ứng khi thêm / bỏ yêu thích.
     *
     * "add":
     * - tim phóng nhẹ;
     * - xuất hiện vòng ripple quanh tim.
     *
     * "remove":
     * - tim thu nhẹ rồi trở về bình thường.
     */
    const [
        favoriteEffect,
        setFavoriteEffect,
    ] = useState("");

    const favoriteEffectTimerRef =
        useRef(null);

    const playFavoriteEffect = (
        isAdding
    ) => {
        if (
            favoriteEffectTimerRef.current
        ) {
            clearTimeout(
                favoriteEffectTimerRef.current
            );
        }

        setFavoriteEffect(
            isAdding
                ? "add"
                : "remove"
        );

        favoriteEffectTimerRef.current =
            setTimeout(() => {
                setFavoriteEffect("");
            }, 420);
    };

    useEffect(() => {
        return () => {
            if (
                favoriteEffectTimerRef.current
            ) {
                clearTimeout(
                    favoriteEffectTimerRef.current
                );
            }
        };
    }, []);

    /*
     * Đồng bộ lại khi prop isFavorite thay đổi.
     */
    useEffect(() => {
        setLiked(isFavorite);
    }, [isFavorite]);

    /*
     * Kiểm tra trạng thái yêu thích từ API.
     */
    useEffect(() => {
        if (!serviceId) {
            return;
        }

        let isMounted = true;

        const loadFavoriteState = async () => {
            try {
                const response =
                    await getFavoriteServices();

                /*
                 * Phòng trường hợp API trả trực tiếp array
                 * hoặc trả trong response.data/content.
                 */
                const favorites = Array.isArray(response)
                    ? response
                    : response?.data ??
                    response?.content ??
                    [];

                const found =
                    favorites.some((fav) => {
                        const favoriteServiceId =
                            fav?.serviceId ??
                            fav?.id ??
                            fav?.service?.serviceId;

                        return (
                            Number(favoriteServiceId) ===
                            Number(serviceId)
                        );
                    });

                if (isMounted) {
                    setLiked(found);
                }
            } catch (error) {
                console.error(
                    "LOAD FAVORITE ERROR:",
                    error
                );
            }
        };

        loadFavoriteState();

        return () => {
            isMounted = false;
        };
    }, [serviceId]);

    const handleFavorite = async (event) => {
        event.stopPropagation();

        if (!serviceId) {
            console.error(
                "Không xác định được serviceId"
            );

            return;
        }

        const previousLiked = liked;

        /*
         * Cập nhật trước để giao diện phản hồi nhanh.
         */
        setLiked(!previousLiked);

        /*
         * Chạy hiệu ứng ngay khi người dùng bấm.
         */
        playFavoriteEffect(
            !previousLiked
        );

        try {
            if (previousLiked) {
                await removeFavoriteService(
                    serviceId
                );
            } else {
                await addFavoriteService(
                    serviceId
                );
            }

            /*
             * Thông báo cho component cha nếu có truyền callback.
             */
            onToggleFavorite?.(
                serviceId,
                !previousLiked
            );

            /*
             * Báo cho Topbar biết danh sách yêu thích vừa thay đổi.
             * Topbar sẽ pulse icon và cập nhật badge số lượng.
             */
            window.dispatchEvent(
                new CustomEvent(
                    "ocean-favorite-updated",
                    {
                        detail: {
                            serviceId,
                            isFavorite:
                                !previousLiked,
                        },
                    }
                )
            );
        } catch (error) {
            /*
             * API lỗi thì trả giao diện về trạng thái cũ.
             */
            setLiked(previousLiked);
            setFavoriteEffect("");

            console.error(
                "FAVORITE ERROR:",
                error
            );
        }
    };

    const handleBookNow = (event) => {
        event.stopPropagation();

        if (
            isUnavailable ||
            !serviceId
        ) {
            return;
        }

        /*
         * Có thể đổi route này theo route đặt lịch
         * thực tế của project.
         */
        navigate(
            `/user/service/${serviceId}`
        );
    };

    const handleOpenService = () => {
        if (!serviceId) {
            return;
        }

        navigate(
            `/user/service/${serviceId}`
        );
    };

    const handleOpenProvider = (event) => {
        event.stopPropagation();

        const profileId =
            provider?.profileId ??
            item?.providerProfileId;

        if (!profileId) {
            return;
        }

        navigate(
            `/user/provider-store/${profileId}`
        );
    };

    return (
        <div
            onClick={handleOpenService}
            className="
                w-full
                bg-white
                border
                border-sky/30
                rounded-md
                overflow-hidden
                shadow-sm
                hover:shadow-md
                hover:-translate-y-1
                transition-all
                duration-300
                cursor-pointer
                select-none
                relative
                group
                flex
                flex-col
                justify-between
            "
        >
            {/* Nhãn giảm giá */}
            {item?.isDiscount && (
                <div
                    className="
            absolute
            top-0
            right-0
            bg-red-500
            text-white
            font-bold
            text-[11px]
            px-2
            py-0.5
            rounded-bl-xl
            z-10
            flex
            items-center
            gap-0.5
            shadow-sm
        "
                >
                    <Percent size={10} />

                    <span>
                        {item.discountType === "PERCENT"
                            ? `${item.discountPercent}%`
                            : `-${Number(item.discountValue).toLocaleString("vi-VN")}đ`}
                    </span>
                </div>
            )}

            {/* Ảnh dịch vụ */}
            <div className="w-full h-20 sm:h-26 overflow-hidden bg-sky/20 relative">
                <img
                    src={
                        item?.image ||
                        item?.imageUrl ||
                        "/images/default-service.png"
                    }
                    alt={
                        item?.title ||
                        item?.name ||
                        "Dịch vụ"
                    }
                    className="
                        w-full
                        h-full
                        object-cover
                        group-hover:scale-105
                        transition-transform
                        duration-500
                    "
                />

                {item?.badge && (
                    <span
                        className="
                            absolute
                            bottom-2
                            left-2
                            bg-navy/85
                            backdrop-blur-sm
                            text-beige
                            text-[10px]
                            font-semibold
                            px-2
                            py-0.5
                            rounded-md
                        "
                    >
                        {item.badge}
                    </span>
                )}

                {isUnavailable && (
                    <div
                        className="
                            absolute
                            inset-0
                            bg-black/45
                            flex
                            items-center
                            justify-center
                            z-[5]
                        "
                    >
                        <span
                            className="
                                bg-white/90
                                text-red-600
                                text-[11px]
                                font-bold
                                px-2
                                py-1
                                rounded-md
                            "
                        >
                            {isSuspended
                                ? "Tạm ngừng hoạt động"
                                : "Đã đóng cửa"}
                        </span>
                    </div>
                )}
            </div>

            {/* Nội dung */}
            <div className="p-3 flex flex-col justify-between flex-1 min-h-[160px]">
                <div>
                    {/* Nhà cung cấp */}
                    <div className="flex items-center gap-1.5 pb-1 border-b border-sky/10">
                        <img
                            src={
                                provider?.avatar ||
                                provider?.avatarUrl ||
                                "/images/default-avatar.png"
                            }
                            alt={
                                provider?.name ||
                                provider?.shopName ||
                                "Nhà cung cấp"
                            }
                            className="
                                w-9
                                h-9
                                rounded-full
                                object-cover
                                border
                                border-sky/30
                                cursor-pointer
                            "
                            onClick={
                                handleOpenProvider
                            }
                        />

                        <span className="text-[12px] font-bold text-teal truncate flex-1 leading-tight">
                            {provider?.name ||
                                provider?.shopName ||
                                item?.providerName ||
                                "Nhà cung cấp"}
                        </span>
                    </div>

                    {/* Tiêu đề */}
                    <h4
                        className="
                            text-navy
                            font-bold
                            text-xs
                            sm:text-[13px]
                            line-clamp-2
                            group-hover:text-teal
                            transition-colors
                            min-h-[30px]
                            leading-tight
                        "
                    >
                        {item?.title ||
                            item?.name ||
                            "Dịch vụ"}
                    </h4>

                    {/* Địa điểm */}
                    <div className="flex items-center mt-2 gap-1 text-teal/80 text-[11px] min-w-0">
                        <MapPin
                            size={12}
                            className="shrink-0 text-teal"
                        />

                        <span
                            className="truncate flex-1 min-w-0"
                            title={
                                item?.location ||
                                ""
                            }
                        >
                            {item?.location ||
                                "Chưa cập nhật khu vực"}
                        </span>
                    </div>

                    {/* Giá */}
                    <div className="flex items-center gap-2 mt-2">
                        {item.isDiscount && (
                            <span className="text-[11px] text-gray-400 line-through">
                                {item.oldPrice}
                            </span>
                        )}

                        <span
                            className={`font-bold text-sm ${item.isDiscount
                                ? "text-red-500"
                                : "text-teal"
                                }`}
                        >
                            {item.price}
                        </span>
                    </div>
                </div>

                {/* Đánh giá và lượt đặt */}
                <div className="flex items-center gap-1 text-[11px] text-navy/70">
                    <div className="flex items-center text-amber-500">
                        <Star
                            size={11}
                            className="fill-amber-500 stroke-amber-500"
                        />

                        <span className="font-bold ml-0.5">
                            {Number(
                                item?.rating ?? 0
                            ).toFixed(1)}
                        </span>
                    </div>

                    <span>
                        (
                        {item?.reviewCount ??
                            item?.ratingCount ??
                            0}{" "}
                        đánh giá)
                    </span>

                    <span>•</span>

                    <span>
                        Đã đặt{" "}
                        {item?.bookingCount ?? 0}
                    </span>
                </div>

                {/* Các nút */}
                <div className="flex items-center gap-2 border-t border-sky/5">
                    <button
                        type="button"
                        onClick={handleFavorite}
                        className="
                            relative
                            p-1.5
                            transition-transform
                            duration-200
                            active:scale-95
                            outline-none
                            group/btn
                            flex
                            items-center
                            justify-center
                        "
                        title={
                            liked
                                ? "Bỏ yêu thích"
                                : "Yêu thích"
                        }
                    >
                        {/* Ripple chỉ xuất hiện khi thêm vào yêu thích */}
                        {favoriteEffect === "add" && (
                            <span
                                className="
                                    pointer-events-none
                                    absolute
                                    inset-0
                                    m-auto
                                    w-6
                                    h-6
                                    rounded-full
                                    bg-red-400/25
                                    animate-ping
                                "
                            />
                        )}

                        <Heart
                            size={16}
                            className={`
                                relative
                                z-10
                                transition-all
                                duration-300
                                ${favoriteEffect === "add"
                                    ? "scale-125 -rotate-6"
                                    : favoriteEffect === "remove"
                                        ? "scale-90"
                                        : "scale-100 rotate-0"
                                }
                                ${liked
                                    ? "fill-red-500 stroke-red-500 text-red-500"
                                    : "text-gray-500 stroke-current hover:text-red-500 hover:fill-red-500 hover:stroke-red-500 group-hover/btn:fill-red-500 group-hover/btn:stroke-red-500 group-hover/btn:text-red-500"
                                }
                            `}
                        />
                    </button>

                    <button
                        type="button"
                        onClick={handleBookNow}
                        disabled={isUnavailable}
                        className={`
                            flex-1
                            text-white
                            text-[11px]
                            sm:text-xs
                            font-bold
                            py-1
                            px-3
                            rounded-lg
                            flex
                            items-center
                            justify-center
                            gap-1
                            shadow-sm
                            transition-all
                            duration-200
                            ${
                                isUnavailable
                                    ? "bg-gray-300 text-gray-500 cursor-not-allowed opacity-80 shadow-none"
                                    : "bg-teal text-white hover:bg-teal-hover hover:shadow"
                            }
                        `}
                    >
                        <CalendarCheck
                            size={14}
                        />

                        <span>
                            {isSuspended
                                ? "Tạm ngừng"
                                : isClosed
                                    ? "Đóng cửa"
                                    : "Đặt ngay"}
                        </span>
                    </button>
                </div>
            </div>
        </div>
    );
}
