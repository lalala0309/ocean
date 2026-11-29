import {
    ArrowRight,
    Heart,
    Star,
    Store,
    ImageOff,
    MapPin,
    Clock3,
    ChevronRight,
} from "lucide-react";

import {
    useEffect,
    useRef,
    useState,
} from "react";

import { useNavigate } from "react-router-dom";

import {
    addFavoriteService,
    removeFavoriteService,
} from "../../api/favoriteApi";

import {
    loadFavoriteServiceIds,
    invalidateFavoriteSearchCache,
} from "../../api/favoriteSearchCache";

import { getProviderServiceAreas } from "../../api/BookingApi";
// ============================================================
// HELPERS
// ============================================================

const getValidNumber = (value) => {
    if (value === null || value === undefined || value === "") {
        return null;
    }

    const number = Number(value);

    return Number.isFinite(number) && number >= 0
        ? number
        : null;
};

/* ============================================================
   LẤY KHU VỰC HOẠT ĐỘNG THẬT TỪ PROVIDER SERVICE
   Dùng chung kết quả cho các card cùng nhà cung cấp.
============================================================ */

const serviceAreaCache = new Map();

const SERVICE_AREA_CACHE_MS = 60 * 1000;

const loadProviderServiceAreas = (providerId) => {
    const cached = serviceAreaCache.get(providerId);

    if (
        cached &&
        (
            cached.expiresAt === null ||
            cached.expiresAt > Date.now()
        )
    ) {
        return cached.promise;
    }

    const promise = getProviderServiceAreas(providerId)
        .then((data) => {
            if (!Array.isArray(data)) {
                throw new Error(
                    "Dữ liệu khu vực hoạt động không hợp lệ"
                );
            }

            const uniqueAreas = new Map();

            data
                .filter(
                    (area) => area?.isActive === true
                )
                .forEach((area) => {
                    if (
                        !area?.provinceCode ||
                        !area?.communeCode
                    ) {
                        return;
                    }

                    const provinceCode =
                        String(area.provinceCode);

                    const communeCode =
                        String(area.communeCode);

                    const key =
                        `${provinceCode}-${communeCode}`;

                    if (uniqueAreas.has(key)) {
                        return;
                    }

                    uniqueAreas.set(key, {
                        key,
                        provinceCode,
                        communeCode,
                        provinceName:
                            area.provinceName || "",
                        communeName:
                            area.communeName || "",
                    });
                });

            // Đồng bộ thứ tự với ServiceDetail
            return Array.from(
                uniqueAreas.values()
            ).sort(
                (a, b) =>
                    a.provinceName.localeCompare(
                        b.provinceName,
                        "vi"
                    ) ||
                    a.communeName.localeCompare(
                        b.communeName,
                        "vi"
                    )
            );
        })
        .catch((error) => {
            const cachedEntry =
                serviceAreaCache.get(providerId);

            // Không giữ lỗi trong cache
            if (cachedEntry?.promise === promise) {
                serviceAreaCache.delete(providerId);
            }

            throw error;
        });

    serviceAreaCache.set(providerId, {
        promise,
        expiresAt: null,
    });

    // Chỉ giữ kết quả thành công trong 60 giây
    promise.then(
        () => {
            const cachedEntry =
                serviceAreaCache.get(providerId);

            if (cachedEntry?.promise === promise) {
                cachedEntry.expiresAt =
                    Date.now() + SERVICE_AREA_CACHE_MS;
            }
        },
        () => {}
    );

    return promise;
};

// ============================================================
// SERVICE CARD - DÙNG CHUNG
// ============================================================

export default function ServiceCard({ item }) {
    const navigate = useNavigate();

    const [liked, setLiked] = useState(false);
    const [favoriteLoading, setFavoriteLoading] = useState(false);
    const favoriteRequestIdRef = useRef(0);

    const favoriteActionRef = useRef(false);

    const favoriteSessionToken =
        localStorage.getItem("token");
    const [imageFailed, setImageFailed] = useState(false);
    const [providerAvatarFailed, setProviderAvatarFailed] =
        useState(false);

    // ========================================================
    // THÔNG TIN DỊCH VỤ
    // ========================================================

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
        item?.providerProfileId ??
        item?.providerId ??
        null;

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

    
    // ========================================================
    // KHU VỰC HOẠT ĐỘNG THẬT
    // ========================================================

    const [providerAreas, setProviderAreas] = useState({
        providerId: null,
        loading: false,
        loaded: false,
        areas: [],
        error: false,
    });

    useEffect(() => {
        const providerId = Number(profileId);

        if (
            !Number.isInteger(providerId) ||
            providerId <= 0
        ) {
            setProviderAreas({
                providerId: null,
                loading: false,
                loaded: false,
                areas: [],
                error: false,
            });

            return;
        }

        let active = true;

        setProviderAreas({
            providerId,
            loading: true,
            loaded: false,
            areas: [],
            error: false,
        });

        loadProviderServiceAreas(providerId)
            .then((areas) => {
                if (!active) return;

                setProviderAreas({
                    providerId,
                    loading: false,
                    loaded: true,
                    areas,
                    error: false,
                });
            })
            .catch((error) => {
                if (!active) return;

                console.error(
                    "ServiceCard - Load service areas:",
                    error
                );

                setProviderAreas({
                    providerId,
                    loading: false,
                    loaded: false,
                    areas: [],
                    error: true,
                });
            });

        return () => {
            active = false;
        };
    }, [profileId]);

    // ========================================================
    // CHỈ HIỂN THỊ MỘT KHU VỰC ĐẠI DIỆN
    // ========================================================

    const currentProviderId = Number(profileId);

    const validProviderAreas =
        Number.isInteger(currentProviderId) &&
        currentProviderId > 0 &&
        providerAreas.providerId === currentProviderId
            ? providerAreas
            : {
                providerId: currentProviderId,
                loading: true,
                loaded: false,
                areas: [],
                error: false,
            };

    const firstArea =
        validProviderAreas.areas[0] ?? null;

    const remainingAreas = Math.max(
        0,
        validProviderAreas.areas.length - 1
    );

    const firstAreaText = firstArea
        ? [
            firstArea.communeName,
            firstArea.provinceName,
        ]
            .filter(Boolean)
            .join(", ")
        : "";


    // ========================================================
    // TRẠNG THÁI NHÀ CUNG CẤP
    // ========================================================

    const isSuspended =
        item?.providerAccountStatus === "SUSPENDED" ||
        item?.providerStatus === "SUSPENDED";

    const currentOpen =
        item?.currentOpen ??
        item?.providerCurrentOpen ??
        provider?.currentOpen;

    const isClosed = currentOpen === false;
    const isUnavailable = isSuspended || isClosed;

    // ========================================================
    // ĐÁNH GIÁ VÀ LƯỢT ĐẶT
    // ========================================================

    const rating = getValidNumber(
        item?.rating ??
        item?.ratingAvg ??
        item?.serviceRatingAvg
    );

    const reviews = getValidNumber(
        item?.reviewCount ??
        item?.ratingCount ??
        item?.serviceRatingCount
    );

    const bookings = getValidNumber(
        item?.bookingCount ??
        item?.booked ??
        item?.serviceBookingCount
    );

    // ========================================================
    // GIÁ VÀ KHUYẾN MÃI
    // ========================================================

    const discount = item?.isDiscount === true;

    const price = item?.price || "Liên hệ";
    const oldPrice = item?.oldPrice || null;
    const discountEndAt =
        item?.discountEndAt ??
        item?.discountEndTime ??
        item?.promotionEndAt ??
        null;


    const parseDiscountEndTime = (value) => {
        if (!value) return NaN;

        const text = String(value).trim();

        // Đã có timezone hoặc ký hiệu UTC thì giữ nguyên.
        if (/(Z|[+-]\d{2}:\d{2})$/i.test(text)) {
            return new Date(text).getTime();
        }

        // LocalDateTime từ backend:
        // diễn giải theo giờ Việt Nam (UTC+07:00).
        return new Date(`${text}+07:00`).getTime();
    };

    const endTimestamp =
        parseDiscountEndTime(discountEndAt);


    const hasDiscountEndTime = Number.isFinite(endTimestamp);

    const [now, setNow] = useState(() => Date.now());

    useEffect(() => {
        if (!discount || !hasDiscountEndTime) return;

        setNow(Date.now());

        const timer = window.setInterval(() => {
            setNow(Date.now());
        }, 1000);

        return () => window.clearInterval(timer);
    }, [discount, hasDiscountEndTime, endTimestamp]);

    const remainingSeconds = Math.max(
        0,
        Math.ceil((endTimestamp - now) / 1000) || 0
    );

    const days = Math.floor(remainingSeconds / 86400);
    const hours = Math.floor((remainingSeconds % 86400) / 3600);
    const minutes = Math.floor((remainingSeconds % 3600) / 60);
    const seconds = remainingSeconds % 60;

    const padTime = (value) => String(value).padStart(2, "0");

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

    // ========================================================
    // RESET ẢNH
    // ========================================================

    useEffect(() => {
        setImageFailed(false);
    }, [image]);

    useEffect(() => {
        setProviderAvatarFailed(false);
    }, [providerAvatar]);


    // ========================================================
    // KIỂM TRA TRẠNG THÁI YÊU THÍCH
    // SỬ DỤNG CACHE CHUNG
    // ========================================================

    useEffect(() => {
        let active = true;

        const token =
            favoriteSessionToken;

        const requestId =
            ++favoriteRequestIdRef.current;

        setLiked(false);

        if (serviceId == null || !token) {
            return;
        }

        loadFavoriteServiceIds()

            .then((favoriteIds) => {
                if (
                    !active ||
                    favoriteActionRef.current ||
                    requestId !== favoriteRequestIdRef.current ||
                    localStorage.getItem("token") !== token
                ) {
                    return;
                }

                setLiked(
                    favoriteIds.has(
                        String(serviceId)
                    )
                );
            })

            .catch((error) => {
                if (!active) {
                    return;
                }

                console.warn(
                    "SERVICE CARD FAVORITES:",
                    error
                );
            });

        // Đồng bộ các card cùng hiển thị một dịch vụ.

        const handleFavoriteUpdated = (event) => {
            if (
                localStorage.getItem("token") !== token
            ) {
                setLiked(false);

                return;
            }

            const updatedServiceId =
                event.detail?.serviceId;

            const isFavorite =
                event.detail?.isFavorite;

            if (
                String(updatedServiceId) !==
                String(serviceId)
            ) {
                return;
            }

            if (typeof isFavorite !== "boolean") {
                return;
            }

            // Ngăn response cũ ghi đè trạng thái mới.

            favoriteRequestIdRef.current += 1;

            setLiked(isFavorite);
        };

        const handleStorageChanged = () => {
            if (
                localStorage.getItem("token") !== token
            ) {
                favoriteRequestIdRef.current += 1;

                setLiked(false);
            }
        };

        window.addEventListener(
            "ocean-favorite-updated",
            handleFavoriteUpdated
        );

        window.addEventListener(
            "storage",
            handleStorageChanged
        );

        return () => {
            active = false;

            favoriteRequestIdRef.current += 1;

            window.removeEventListener(
                "ocean-favorite-updated",
                handleFavoriteUpdated
            );

            window.removeEventListener(
                "storage",
                handleStorageChanged
            );
        };
    }, [
        serviceId,
        favoriteSessionToken,
    ]);

    // ========================================================
    // ĐIỀU HƯỚNG
    // ========================================================

    const openService = () => {
        if (serviceId == null) return;

        navigate(`/user/service/${serviceId}`);
    };

    const openProvider = (event) => {
        event.stopPropagation();

        if (profileId == null) return;

        navigate(`/user/provider-store/${profileId}`);
    };

    // ========================================================
    // BẬT / TẮT YÊU THÍCH
    // ========================================================

    const toggleFavorite = async (event) => {
        event.stopPropagation();

        if (
            serviceId == null ||
            favoriteLoading ||
            favoriteActionRef.current
        ) {
            return;
        }

        const token =
            localStorage.getItem("token");

        if (!token) {
            navigate("/login");

            return;
        }

        favoriteActionRef.current = true;

        // Vô hiệu hóa response kiểm tra favorite cũ.

        favoriteRequestIdRef.current += 1;

        const previous = liked;

        const next = !previous;

        // Giữ nguyên Optimistic UI.

        setLiked(next);

        setFavoriteLoading(true);

        try {
            if (previous) {
                await removeFavoriteService(
                    serviceId
                );
            } else {
                await addFavoriteService(
                    serviceId
                );
            }

            // Vô hiệu hóa dữ liệu cache sau khi
            // backend cập nhật thành công.

            invalidateFavoriteSearchCache();

            if (
                localStorage.getItem("token") !== token
            ) {
                return;
            }

            window.dispatchEvent(
                new CustomEvent(
                    "ocean-favorite-updated",
                    {
                        detail: {
                            serviceId,

                            isFavorite: next,
                        },
                    }
                )
            );
        } catch (error) {
            invalidateFavoriteSearchCache();

            if (
                localStorage.getItem("token") === token
            ) {
                // Khôi phục trạng thái nếu API lỗi.

                setLiked(previous);
            }

            console.error(
                "SERVICE CARD FAVORITE ERROR:",
                error
            );
        } finally {
            favoriteActionRef.current = false;

            setFavoriteLoading(false);
        }
    };

    // ========================================================
    // RENDER
    // ========================================================

    return (
        <article
            onClick={openService}
            className="
                group flex h-full min-h-[290px] w-full max-w-[220px] min-w-0
                cursor-pointer flex-col
                overflow-hidden
                rounded-[14px]
                border border-[#DDE5EC]
                bg-white p-[6px]
                shadow-[0_2px_6px_rgba(47,65,109,0.06)]
                transition-all duration-300
                hover:-translate-y-0.5
                hover:border-[#587C8D]/40
                hover:shadow-[0_6px_16px_rgba(47,65,109,0.10)]
            "
        >
            {/* =================================================
                1. ẢNH DỊCH VỤ
            ================================================= */}

            <div
                className="
                    relative aspect-[1.65/1]
                    w-full overflow-hidden
                    rounded-[10px] bg-[#EDF3F6]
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
                            gap-1.5 text-[#91AAB7]
                        "
                    >
                        <ImageOff
                            size={22}
                            strokeWidth={1.5}
                        />

                        <span className="text-[11px]">
                            Chưa có ảnh
                        </span>
                    </div>
                )}


                {/* TAG GIẢM GIÁ - GÓC TRÊN BÊN PHẢI */}
                {discountLabel && (
                    <div
                        className="
                            pointer-events-none
                            absolute -right-[28px] top-[13px]
                            z-10 flex h-[23px] w-[105px]
                            rotate-45 items-center justify-center
                            bg-[#EF3445]
                            shadow-sm
                        "
                    >
                        <span className="whitespace-nowrap text-[10px] font-bold text-white">
                            {discountLabel}
                        </span>
                    </div>
                )}


                {/* TRẠNG THÁI NHÀ CUNG CẤP */}

                {isUnavailable && (
                    <div
                        className="
                            absolute inset-x-0 bottom-0
                            bg-[#2F416D]/85
                            px-2 py-1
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

            {/* =================================================
                2. NỘI DUNG CARD
            ================================================= */}

            <div className="flex flex-1 flex-col px-2 pb-2 pt-1.5">
                {/* TÊN DỊCH VỤ */}

                <h3
                    title={serviceName}
                    className="
                        line-clamp-2
                        min-h-[19px]
                        text-[13px] font-bold
                        leading-[18px]
                        text-[#2F416D]
                        transition-colors
                        group-hover:text-[#587C8D]
                    "
                >
                    {serviceName}
                </h3>

                {/* =================================================
                    3. NHÀ CUNG CẤP
                ================================================= */}

                {providerName && (
                    <button
                        type="button"
                        onClick={openProvider}
                        disabled={profileId == null}
                        title={`Xem cửa hàng ${providerName}`}
                        className="
                            group/provider
                            mt-0 flex max-w-full min-w-0
                            items-center gap-1.5 self-start
                            rounded-full
                            py-0 pl-0.5 pr-2
                            text-left
                            transition-colors duration-200
                            hover:bg-[#EAF3FF]
                            focus-visible:outline-2
                            focus-visible:outline-[#587C8D]
                            disabled:cursor-default
                        "
                    >
                        {/* AVATAR */}

                        <div
                            className="
                                flex h-[21px] w-[21px]
                                shrink-0 items-center justify-center
                                overflow-hidden rounded-full
                                border border-[#DDE5EC]
                                bg-[#EAF3F3]
                                text-[#587C8D]
                            "
                        >
                            {providerAvatar &&
                            !providerAvatarFailed ? (
                                <img
                                    src={providerAvatar}
                                    alt={providerName}
                                    loading="lazy"
                                    className="h-full w-full object-cover"
                                    onError={() =>
                                        setProviderAvatarFailed(true)
                                    }
                                />
                            ) : (
                                <Store
                                    size={12}
                                    strokeWidth={1.8}
                                />
                            )}
                        </div>

                        <span
                            className="
                                min-w-0 truncate
                                text-[10px] font-medium
                                text-[#2F416D]
                                group-hover/provider:text-[#587C8D]
                            "
                        >
                            {providerName}
                        </span>
                    </button>
                )}

                {/* =================================================
                    4. ĐÁNH GIÁ VÀ LƯỢT ĐẶT
                ================================================= */}

                <div
                    className="
                        mt-0.5 flex min-h-[16px]
                        flex-wrap items-center
                        gap-x-1.5 gap-y-0.5
                        text-[10px] leading-[15px]
                        text-[#52647E]
                    "
                >
                    <span className="inline-flex items-center gap-1">
                        <Star
                            size={12}
                            className="fill-amber-400 text-amber-400"
                        />

                        {rating !== null ? (
                            <>
                                <strong className="font-semibold text-[#2F416D]">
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

                    <span className="text-[#587C8D]">
                        {bookings !== null
                            ? `Đã đặt ${bookings.toLocaleString("vi-VN")}`
                            : "Chưa có dữ liệu lượt đặt"}
                    </span>
                </div>

                {/* =================================================
                    5. KHU VỰC HOẠT ĐỘNG - DỮ LIỆU THẬT
                    Hiển thị 1 dòng, không làm biến dạng card
                ================================================= */}

                <div
                    className="
                        mt-0.5 flex h-[18px] min-w-0
                        items-center gap-1.5
                    "
                >
                    <MapPin
                        size={12}
                        strokeWidth={1.8}
                        className="shrink-0 text-[#587C8D]"
                    />

                    <div
                        className="
                            flex min-w-0 flex-1
                            items-center gap-1
                        "
                    >
                        {validProviderAreas.loading ? (
                            <span
                                className="
                                    min-w-0 truncate
                                    text-[10px] leading-[16px]
                                    text-[#94A3B8]
                                "
                            >
                                Đang tải khu vực...
                            </span>
                        ) : validProviderAreas.error ? (
                            <span
                                className="
                                    min-w-0 truncate
                                    text-[10px] leading-[16px]
                                    text-[#94A3B8]
                                "
                            >
                                Không thể tải khu vực
                            </span>
                        ) : firstArea ? (
                            <>
                                {/* MỘT KHU VỰC ĐẠI DIỆN */}
                                <span
                                    title={firstAreaText}
                                    className="
                                        min-w-0 flex-1 truncate
                                        text-[10px] leading-[16px]
                                        text-[#52647E]
                                    "
                                >
                                    {firstAreaText}
                                </span>

                                {/* SỐ KHU VỰC CÒN LẠI */}
                                {remainingAreas > 0 && (
                                    <button
                                        type="button"
                                        onClick={(event) => {
                                            event.stopPropagation();

                                            if (serviceId != null) {
                                                navigate(
                                                    `/user/service/${serviceId}`
                                                );
                                            }
                                        }}
                                        title={`Xem tất cả ${validProviderAreas.areas.length} khu vực hoạt động`}
                                        aria-label={`Xem thêm ${remainingAreas} khu vực tại trang chi tiết dịch vụ`}
                                        className="
                                            inline-flex shrink-0
                                            items-center gap-0.5
                                            whitespace-nowrap
                                            text-[10px] font-semibold
                                            leading-[16px]
                                            text-[#587C8D]

                                            transition-colors
                                            hover:text-[#2F416D]
                                            hover:underline
                                        "
                                    >
                                        +{remainingAreas}

                                        <ChevronRight
                                            size={11}
                                            strokeWidth={2}
                                        />
                                    </button>
                                )}
                            </>
                        ) : (
                            <span
                                className="
                                    min-w-0 truncate
                                    text-[10px] leading-[16px]
                                    text-[#94A3B8]
                                "
                            >
                                Chưa có khu vực hoạt động
                            </span>
                        )}
                    </div>
                </div>


                {/* THỜI GIAN KẾT THÚC GIẢM GIÁ */}
                {discount && hasDiscountEndTime && (
                    <div
                        className="
                            mt-1.5 flex min-w-0 items-center
                            justify-between gap-1.5
                            rounded-md border border-[#F6D8D2]
                            bg-[#FFF4F1]
                            px-2 py-1
                        "
                    >
                        <span
                            className="
                                inline-flex shrink-0 items-center
                                gap-1 text-[9px] font-medium
                                text-[#A65A50]
                            "
                        >
                            <Clock3 size={11} strokeWidth={1.8} />
                            Còn lại
                        </span>

                        <span
                            className="
                                min-w-0 whitespace-nowrap
                                text-[10px] font-bold
                                leading-[14px] tabular-nums
                                text-[#C4453E]
                            "
                        >
                            {remainingSeconds === 0
                                ? "Đã kết thúc"
                                : `${padTime(days)}:${padTime(hours)}:${padTime(minutes)}:${padTime(seconds)}`}
                        </span>
                    </div>
                )}

                {/* =================================================
                    6. GIÁ - YÊU THÍCH - XEM DỊCH VỤ
                ================================================= */}

                <div className="mt-auto pt-2.5">

                    <div className="flex items-center justify-between gap-2">

                        {/* GIÁ DỊCH VỤ */}

                        <div className="min-w-0 flex-1">

                            <div className="flex flex-wrap items-baseline gap-x-1 gap-y-0.5">

                                <span
                                    className={`
                                        break-words text-[13px]
                                        font-bold leading-[18px]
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
                                    <span className="text-[10px] text-gray-400 line-through">
                                        {oldPrice}
                                    </span>
                                )}

                            </div>

                        </div>

                        {/* HAI NÚT THAO TÁC */}

                        <div className="flex shrink-0 items-center gap-1.5">

                            {/* NÚT YÊU THÍCH - KHÔNG VIỀN, CÓ HOVER */}

                            <button
                                type="button"
                                onClick={toggleFavorite}
                                disabled={favoriteLoading}
                                aria-label={liked ? "Bỏ yêu thích" : "Thêm yêu thích"}
                                aria-pressed={liked}
                                title={liked ? "Bỏ yêu thích" : "Thêm yêu thích"}
                                className={`
                                    group/heart
                                    relative flex h-[32px] w-[32px]
                                    shrink-0 items-center justify-center
                                    rounded-full border-0
                                    outline-none

                                    transition-all duration-300 ease-out

                                    hover:scale-110
                                    active:scale-90

                                    focus-visible:ring-2
                                    focus-visible:ring-[#587C8D]/50

                                    disabled:cursor-not-allowed
                                    disabled:opacity-60

                                    motion-reduce:transform-none
                                    motion-reduce:transition-none

                                    ${
                                        liked
                                            ? "bg-rose-50 text-[#EF3352] hover:bg-rose-100"
                                            : "bg-transparent text-[#71829E] hover:bg-[#FFF0F3] hover:text-[#EF3352]"
                                    }
                                `}
                            >
                                <Heart
                                    size={19}
                                    strokeWidth={1.9}
                                    fill={liked ? "currentColor" : "none"}
                                    className="
                                        transition-transform duration-300 ease-out
                                        group-hover/heart:scale-110
                                        motion-reduce:transform-none
                                    "
                                />
                            </button>


                            {/* NÚT ĐẶT NGAY */}

                            <button
                                type="button"
                                onClick={(event) => {
                                    event.stopPropagation();

                                    if (serviceId != null) {
                                        openService();
                                    }
                                }}
                                disabled={serviceId == null}
                                aria-label="Đặt ngay"
                                title="Xem chi tiết và đặt dịch vụ"
                                className="
                                    group/book
                                    flex h-[32px] shrink-0
                                    items-center justify-center
                                    rounded-lg
                                    bg-[#2F416D]
                                    px-2.5
                                    text-[11px] font-semibold
                                    text-white
                                    shadow-[0_2px_6px_rgba(47,65,109,0.14)]

                                    transition-all duration-300 ease-out

                                    hover:-translate-y-[2px]
                                    hover:bg-[#587C8D]
                                    hover:shadow-[0_5px_12px_rgba(47,65,109,0.22)]

                                    active:translate-y-0
                                    active:scale-95

                                    focus-visible:outline-2
                                    focus-visible:outline-offset-2
                                    focus-visible:outline-[#587C8D]

                                    disabled:cursor-not-allowed
                                    disabled:bg-[#DCE2E9]
                                    disabled:shadow-none

                                    motion-reduce:transform-none
                                    motion-reduce:transition-none
                                "
                            >
                                Đặt ngay
                            </button>


                        </div>

                    </div>

                </div>

            </div>
        </article>
    );
}
