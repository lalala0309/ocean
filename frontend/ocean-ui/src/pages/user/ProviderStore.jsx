
import {
    ArrowLeft,
    ArrowRight,
    BadgeCheck,
    Building2,
    UserRound,
    ChevronDown,
    ChevronLeft,
    ChevronRight,
    Clock3,
    Heart,
    House,
    LayoutGrid,
    MapPin,
    MessageCircle,
    Search,
    SlidersHorizontal,
    Star,
    Tag,
    X,
} from "lucide-react";

import {
    useCallback,
    useEffect,
    useMemo,
    useRef,
    useState,
} from "react";

import { createPortal } from "react-dom";
import { useNavigate, useParams } from "react-router-dom";

import {
    getStoreCategoriesByProvider,
    getStoreServicesByCategory,
} from "../../api/StoreApi";

import { getPublicProviderCompletedCount } from "../../api/BookingApi";
import { createStoreCustomerRoom } from "../../api/ChatApi";
import { getPublicProviderProfile } from "../../api/ProviderApi";

import {
    addFavoriteService,
    getFavoriteServices,
    removeFavoriteService,
} from "../../api/favoriteApi";
import defaultCover from "../../assets/images/ocean-background-default.png";
import { useAuth } from "../../context/AuthContext";
import { resolveApiUrl } from "../../utils/apiUrl";
// ======================================================
// COMMON
// ======================================================

const PANEL =
    "rounded-[14px] border border-[#DCE5EC] bg-white " +
    "shadow-[0_2px_8px_rgba(47,65,109,0.04)]";

const toArray = (value) =>
    Array.isArray(value) ? value : [];

const formatNumber = (value) =>
    Number(value ?? 0).toLocaleString("vi-VN");

const normalize = (value) =>
    String(value ?? "")
        .trim()
        .toLocaleLowerCase("vi-VN");

const bookingOf = (service) =>
    Number(
        service?.bookingCount ??
        service?.booked ??
        0
    );

const imageUrl = (
    value,
    fallback = "/service/dondep.jpg"
) => value ? resolveApiUrl(value) : fallback;

function getStorePublicAddress(profile) {
    const address = profile?.fullAddress ?? profile?.businessAddress ??
        profile?.address ?? profile?.providerAddress?.fullAddress;
    if (typeof address === "string" && address.trim()) return address.trim();
    const parts = [
        profile?.addressDetail ?? profile?.providerAddress?.addressDetail,
        profile?.communeName ?? profile?.wardName ?? profile?.providerAddress?.communeName,
        profile?.provinceName ?? profile?.cityName ?? profile?.providerAddress?.provinceName,
    ].filter((part) => typeof part === "string" && part.trim());
    // Codes such as communeCode/provinceCode are not human-readable addresses.
    return parts.join(", ");
}

function ProviderLocationSection({ address }) {
    return (
        <section className="space-y-3 border-t border-[#EDF1F6] pt-4">
            <div className="flex items-start gap-2.5">
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#EEF3F8] text-[#587C8D]">
                    <MapPin size={16} />
                </div>
                <div className="min-w-0 flex-1">
                    <p className="text-[12px] font-semibold text-[#2F416D]">Địa chỉ cửa hàng</p>
                    <p className="mt-1 break-words text-[11px] leading-[18px] text-[#587C8D]">
                        {address || "Chưa cập nhật địa chỉ cửa hàng"}
                    </p>
                </div>
            </div>
        </section>
    );
}

// ======================================================
// PRICE
// ======================================================

function getPriceInfo(service) {
    const rawBase =
        service?.originalMinPrice ??
        service?.minPrice ??
        service?.basePrice;

    const rawDiscount = service?.discountedMinPrice;

    const original = Number(rawBase ?? 0);
    const discounted = Number(rawDiscount ?? original);

    const validDiscount =
        service?.hasDiscount === true &&
        original > 0 &&
        discounted >= 0 &&
        discounted < original;

    return {
        known: rawBase != null || rawDiscount != null,
        original,
        value: validDiscount ? discounted : original,
        discounted: validDiscount,
        percent: validDiscount
            ? Math.round(
                ((original - discounted) / original) * 100
            )
            : 0,
    };
}

// So goi: chi ket luan khi API cung cap thong tin ro rang.
// Uu tien packageCount, hoac mang packages neu response co kem.
function hasMultiplePackages(service) {
    const rawCount =
        service?.packageCount ??
        service?.packagesCount ??
        service?.totalPackages ??
        service?.packageTotal;

    if (rawCount != null && rawCount !== "" &&
        Number.isFinite(Number(rawCount))) {
        return Number(rawCount) > 1;
    }

    const packages = service?.packages ?? service?.servicePackages;
    if (Array.isArray(packages)) {
        return packages.length > 1;
    }

    // Khoang gia khac nhau chung minh co nhieu muc gia.
    // Neu khong co maxPrice, khong suy doan tu minPrice.
    const minimum = Number(service?.minPrice ?? service?.originalMinPrice);
    const maximum = Number(service?.maxPrice ?? service?.originalMaxPrice);
    return Number.isFinite(minimum) && Number.isFinite(maximum) &&
        maximum > minimum;
}

// ======================================================
// LOADING
// ======================================================

function LoadingSkeleton() {
    return (
        <div className="min-h-screen bg-[#F5EFEB]/50 px-4 py-4">
            <div className="mx-auto max-w-[1380px] animate-pulse space-y-4">
                <div
                    className={`${PANEL} h-48 bg-[#CBD9E6]`}
                />

                <div className="grid gap-3 md:grid-cols-[245px_minmax(0,1fr)] xl:grid-cols-[275px_minmax(0,1fr)]">
                    <div
                        className={`${PANEL} h-[500px] bg-[#CBD9E6]`}
                    />

                    <div className="space-y-4">
                        <div
                            className={`${PANEL} h-44 bg-[#CBD9E6]`}
                        />

                        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                            {[1, 2, 3, 4].map((item) => (
                                <div
                                    key={item}
                                    className={`${PANEL} h-48 bg-[#CBD9E6]`}
                                />
                            ))}
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}

// ======================================================
// SHOP SERVICE CARD
// ======================================================

function ShopServiceCard({
    service,
    isFavorite,
    onFavorite,
    onOpen,
    variant = "compact",
}) {
    const price = getPriceInfo(service);
    const multiplePackages = hasMultiplePackages(service);
    const name = service?.name || "Dịch vụ";

    const horizontal = variant === "horizontal";
    const promotion = variant === "promotion";
    const compact = variant === "compact";

    const rawRating =
        service?.ratingAvg ?? service?.rating;

    const rawReviews =
        service?.ratingCount ?? service?.reviewCount;

    const rawBookings =
        service?.bookingCount ?? service?.booked;

    const rating =
        rawRating != null &&
            Number.isFinite(Number(rawRating))
            ? Number(rawRating)
            : null;

    const reviews =
        rawReviews != null &&
            Number.isFinite(Number(rawReviews))
            ? Number(rawReviews)
            : null;

    const bookings =
        rawBookings != null &&
            Number.isFinite(Number(rawBookings))
            ? Number(rawBookings)
            : null;

    const duration = service?.durationMinutes;

    // ==================================================
    // STATS
    // ==================================================

    const stats = (
        <div
            className={`
                flex min-w-0 flex-wrap items-center
                gap-x-1.5 gap-y-0.5 text-[#587C8D]
                ${promotion ? "text-[10px]" : "text-[11px]"}
            `}
        >
            {rating !== null && (
                <span className="inline-flex items-center gap-1 whitespace-nowrap">
                    <Star
                        size={12}
                        fill="#F5B301"
                        stroke="#F5B301"
                    />

                    <span className="font-semibold text-[#2F416D]">
                        {rating.toFixed(1)}
                    </span>

                    {reviews !== null && (
                        <span>
                            ({formatNumber(reviews)})
                        </span>
                    )}
                </span>
            )}

            {rating !== null && bookings !== null && (
                <span className="text-[#CBD9E6]">
                    ·
                </span>
            )}

            {bookings !== null && (
                <span className="whitespace-nowrap">
                    {formatNumber(bookings)} lượt đặt
                </span>
            )}
        </div>
    );

    // ==================================================
    // PRICE
    // ==================================================

    const priceBlock = (
        <div className="flex min-w-0 flex-wrap items-baseline gap-x-1.5 gap-y-0.5">
            {price.known ? (
                <>
                    <strong className="whitespace-nowrap text-[14px] font-bold tabular-nums text-[#E12D43]">
                        {multiplePackages ? "Từ " : ""}{formatNumber(price.value)}đ
                    </strong>

                    {price.discounted && (
                        <span className="whitespace-nowrap text-[9px] text-[#8797AA] line-through">
                            {formatNumber(price.original)}đ
                        </span>
                    )}
                </>
            ) : (
                <span className="text-[11px] font-medium text-[#587C8D]">
                    Liên hệ báo giá
                </span>
            )}
        </div>
    );

    // ==================================================
    // OPEN BUTTON
    // ==================================================

    const openButton = (
        <button
            type="button"
            onClick={() => onOpen(service)}
            aria-label={`Xem chi tiết ${name}`}
            title="Xem chi tiết"
            className="
                flex h-[30px] w-[30px] shrink-0
                items-center justify-center rounded-full
                border border-[#CBD9E6] bg-white
                text-[#2F416D]
                transition-all duration-200
                hover:translate-x-0.5
                hover:bg-[#CBD9E6]
                hover:shadow-sm
                active:scale-95
            "
        >
            <ArrowRight size={15} />
        </button>
    );

    // ==================================================
    // FAVORITE BUTTON
    // ==================================================

    const favoriteButton = (
        <button
            type="button"
            onClick={() => onFavorite(service.serviceId)}
            title={
                isFavorite
                    ? "Bỏ yêu thích"
                    : "Yêu thích"
            }
            aria-label={
                isFavorite
                    ? "Bỏ yêu thích"
                    : "Yêu thích"
            }
            aria-pressed={isFavorite}
            className={`
                flex h-8 w-8 shrink-0 items-center
                justify-center rounded-full border
                border-[#CBD9E6] bg-white
                transition-all duration-200
                hover:scale-110 active:scale-95
                ${isFavorite
                    ? "text-[#E12D43]"
                    : "text-[#587C8D]"
                }
            `}
        >
            <Heart
                size={15}
                fill={
                    isFavorite
                        ? "currentColor"
                        : "none"
                }
            />
        </button>
    );

    // ==================================================
    // CARD ƯU ĐÃI TRANG CHỦ
    // Giữ nguyên kiểu card ngang, ảnh nhỏ bên trái
    // ==================================================

    if (promotion) {
        return (
            <article
                className="
                    group flex h-[108px] min-w-0
                    items-center gap-2.5
                    rounded-[15px]
                    border border-[#F1E1E4]
                    bg-white p-2
                    shadow-[0_2px_8px_rgba(47,65,109,0.06)]
                    transition-all duration-300 ease-out
                    hover:-translate-y-1
                    hover:border-[#E9BFC8]
                    hover:shadow-[0_14px_28px_rgba(47,65,109,0.14),0_6px_18px_rgba(225,45,67,0.13)]
                "
            >
                {/* ẢNH DỊCH VỤ */}
                <button
                    type="button"
                    onClick={() => onOpen(service)}
                    aria-label={`Xem ${name}`}
                    className="
                        relative h-[90px] w-[90px]
                        shrink-0 overflow-hidden
                        rounded-[11px] bg-[#F5EFEB]
                    "
                >
                    <img
                        src={imageUrl(service?.imageUrl)}
                        alt={name}
                        loading="lazy"
                        className="
                            h-full w-full object-cover
                            transition-transform duration-500
                            group-hover:scale-105
                        "
                    />
                </button>

                {/* NỘI DUNG */}
                <div className="flex h-full min-w-0 flex-1 flex-col justify-between py-0.5">

                    {/* TÊN + GIẢM GIÁ */}
                    <div className="flex min-w-0 items-start justify-between gap-1.5">
                        <button
                            type="button"
                            onClick={() => onOpen(service)}
                            className="
                                line-clamp-2 min-w-0 flex-1
                                text-left text-[12px] font-bold
                                leading-[16px] text-[#2F416D]
                                transition-colors
                                hover:text-[#587C8D]
                            "
                        >
                            {name}
                        </button>

                        {price.discounted && (
                            <span
                                className="
                                    inline-flex h-[20px] shrink-0
                                    items-center justify-center
                                    rounded-full bg-[#FF5A55]
                                    px-2 text-[9px] font-bold text-white
                                    shadow-[0_3px_8px_rgba(255,90,85,0.22)]
                                "
                            >
                                -{price.percent}%
                            </span>
                        )}
                    </div>

                    {/* ĐÁNH GIÁ */}
                    <div className="flex min-w-0 items-center">
                        {stats}
                    </div>

                    {/* GIÁ + MŨI TÊN */}
                    <div className="flex min-w-0 items-end justify-between gap-1">
                        <div className="flex min-w-0 flex-wrap items-baseline gap-x-1.5 gap-y-0.5">
                            {price.known ? (
                                <>
                                    <span className="whitespace-nowrap text-[13px] font-bold tabular-nums text-[#E12D43]">
                                        {multiplePackages ? "Từ " : ""}{formatNumber(price.value)}đ
                                    </span>

                                    {price.discounted && (
                                        <span className="whitespace-nowrap text-[9px] text-[#8797AA] line-through">
                                            {formatNumber(price.original)}đ
                                        </span>
                                    )}
                                </>
                            ) : (
                                <span className="text-[10px] text-[#587C8D]">
                                    Liên hệ báo giá
                                </span>
                            )}
                        </div>

                        <button
                            type="button"
                            onClick={() => onOpen(service)}
                            aria-label={`Xem chi tiết ${name}`}
                            className="
                                flex h-[28px] w-[28px]
                                shrink-0 items-center justify-center
                                rounded-full border border-[#DCE4EF]
                                bg-[#F8FAFD] text-[#2F416D]
                                shadow-[0_2px_5px_rgba(47,65,109,0.08)]
                                transition-all duration-200
                                hover:translate-x-0.5
                                hover:bg-[#E8EFF8]
                                active:scale-95
                            "
                        >
                            <ArrowRight
                                size={15}
                                strokeWidth={2}
                            />
                        </button>
                    </div>
                </div>
            </article>
        );
    }

    // ==================================================
    // CARD THƯỜNG
    //
    // DÙNG CHUNG CHO:
    // - TẤT CẢ DỊCH VỤ TRANG CHỦ
    // - DANH SÁCH TẤT CẢ ƯU ĐÃI
    //
    // variant="compact": ảnh lớn nằm phía trên
    // variant="horizontal": ảnh nằm bên trái
    // ==================================================

    return (
        <article
            className={`
                group flex h-full min-w-0 overflow-hidden
                rounded-[14px] border border-[#CBD9E6]
                bg-white
                shadow-[0_2px_8px_rgba(47,65,109,0.06)]
                transition-all duration-300
                hover:-translate-y-0.5
                hover:border-[#587C8D]
                hover:shadow-[0_8px_20px_rgba(47,65,109,0.12)]
                ${horizontal
                    ? "flex-col p-2 sm:flex-row sm:gap-3"
                    : "flex-col p-1.5"
                }
            `}
        >
            {/* ẢNH */}
            <div
                className={`
                    relative shrink-0 overflow-hidden
                    bg-[#F5EFEB]
                    ${horizontal
                        ? "h-[150px] w-full rounded-[10px] sm:w-[150px]"
                        : "aspect-[1.65/1] w-full rounded-[9px]"
                    }
                `}
            >
                <button
                    type="button"
                    onClick={() => onOpen(service)}
                    className="block h-full w-full"
                    aria-label={`Xem ${name}`}
                >
                    <img
                        src={imageUrl(service?.imageUrl)}
                        alt={name}
                        loading="lazy"
                        className="
                            h-full w-full object-cover
                            transition-transform duration-500
                            group-hover:scale-105
                        "
                    />
                </button>

                {price.discounted && (
                    <span
                        className="
                            absolute right-2 top-2
                            rounded-md bg-[#E12D43]
                            px-2 py-1 text-[9px]
                            font-bold text-white shadow-sm
                        "
                    >
                        -{price.percent}%
                    </span>
                )}
            </div>

            {/* NỘI DUNG */}
            <div
                className={`
                    flex min-w-0 flex-1 flex-col
                    gap-1 px-2 pb-2 pt-2
                    ${compact ? "min-h-[96px]" : ""}
                `}
            >
                {/* TÊN DỊCH VỤ */}
                <div className="flex min-w-0 items-start justify-between gap-2">
                    <button
                        type="button"
                        onClick={() => onOpen(service)}
                        className="
                            line-clamp-2 min-w-0 text-left
                            text-[13px] font-bold leading-[17px]
                            text-[#2F416D]
                            transition-colors duration-200
                            hover:text-[#587C8D]
                        "
                    >
                        {name}
                    </button>

                    {horizontal && favoriteButton}
                </div>

                {/* MÔ TẢ CHO CARD NGANG */}
                {horizontal && service?.description && (
                    <p className="line-clamp-2 text-[11px] leading-[17px] text-[#587C8D]">
                        {service.description}
                    </p>
                )}

                {/* ĐÁNH GIÁ */}
                {stats}

                {/* THỜI LƯỢNG */}
                {duration != null && (
                    <div className="flex items-center gap-1 text-[11px] text-[#587C8D]">
                        <Clock3 size={12} />
                        <span>{duration} phút</span>
                    </div>
                )}

                {/* GIÁ */}
                <div className="mt-auto flex min-w-0 items-center justify-between gap-2 pt-1">
                    {priceBlock}
                    {openButton}
                </div>
            </div>
        </article>
    );
}

// ======================================================
// SERVICE CAROUSEL
// ======================================================

function ServiceCarousel({
    items,
    renderCard,
    columns = 4,
}) {
    const trackRef = useRef(null);

    const [canLeft, setCanLeft] = useState(false);
    const [canRight, setCanRight] = useState(false);

    const updateArrows = useCallback(() => {
        const el = trackRef.current;

        if (!el) return;

        setCanLeft(el.scrollLeft > 2);

        setCanRight(
            el.scrollLeft + el.clientWidth <
            el.scrollWidth - 2
        );
    }, []);

    useEffect(() => {
        updateArrows();

        const el = trackRef.current;
        if (!el) return;

        const observer =
            typeof ResizeObserver !== "undefined"
                ? new ResizeObserver(updateArrows)
                : null;

        observer?.observe(el);

        const onResize = () => updateArrows();

        window.addEventListener("resize", onResize);

        return () => {
            observer?.disconnect();
            window.removeEventListener("resize", onResize);
        };
    }, [items, updateArrows]);

    const move = (direction) => {
        const el = trackRef.current;

        if (!el) return;

        const firstCard = el.firstElementChild;

        const step = firstCard
            ? firstCard.getBoundingClientRect().width + 8
            : 246;

        el.scrollBy({
            left: direction * step,
            behavior: "smooth",
        });
    };

    return (
        <div className="relative min-w-0">
            <div
                ref={trackRef}
                onScroll={updateArrows}
                className="
                    flex min-w-0 snap-x snap-mandatory
                    gap-2 overflow-x-auto
                    pb-3 pt-1 scroll-smooth
                    [justify-content:safe_center]
                    [scrollbar-width:none]
                    [&::-webkit-scrollbar]:hidden
                "
                aria-label="Danh sách dịch vụ, cuộn ngang"
            >
                {items.map((service) => (
                    <div
                        key={service.serviceId}
                        className={`
                            flex h-auto shrink-0 snap-start [&>*]:w-full
                            w-[82%]
                            sm:w-[calc((100%_-_8px)/2)]
                            ${columns === 3
                                ? "lg:w-[calc((100%_-_16px)/3)]"
                                : "lg:w-[calc((100%_-_16px)/3)] xl:w-[calc((100%_-_24px)/4)]"
                            }
                        `}
                    >
                        {renderCard(service)}
                    </div>
                ))}
            </div>

            {canLeft && (
                <button
                    type="button"
                    onClick={() => move(-1)}
                    aria-label="Xem dịch vụ phía trước"
                    className="
                        absolute -left-2 top-[40%] z-10
                        flex h-9 w-9 items-center justify-center
                        rounded-full border border-[#CBD9E6]
                        bg-white text-[#2F416D] shadow-md
                        transition hover:scale-105
                        hover:bg-[#F5EFEB] active:scale-95
                    "
                >
                    <ChevronLeft size={19} />
                </button>
            )}

            {canRight && (
                <button
                    type="button"
                    onClick={() => move(1)}
                    aria-label="Xem dịch vụ tiếp theo"
                    className="
                        absolute -right-2 top-[40%] z-10
                        flex h-9 w-9 items-center justify-center
                        rounded-full border border-[#CBD9E6]
                        bg-white text-[#2F416D] shadow-md
                        transition hover:scale-105
                        hover:bg-[#F5EFEB] active:scale-95
                    "
                >
                    <ChevronRight size={19} />
                </button>
            )}
        </div>
    );
}

// ======================================================
// PROVIDER STORE
// ======================================================

export default function ProviderStore() {
    const { profileId } = useParams();
    const navigate = useNavigate();
    const { user, token } = useAuth();

    // ==================================================
    // STATE
    // ==================================================

    const [store, setStore] = useState(null);
    const [categories, setCategories] = useState([]);
    const [categoryServices, setCategoryServices] = useState({});
    const [allServices, setAllServices] = useState([]);

    const [favoriteIds, setFavoriteIds] = useState(
        new Set()
    );

    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    // home | catalog | offers
    const [view, setView] = useState("home");

    const [categoriesOpen, setCategoriesOpen] =
        useState(false);

    const [selectedGroupKey, setSelectedGroupKey] =
        useState("");

    const [selectedCategoryId, setSelectedCategoryId] =
        useState("");

    const [search, setSearch] = useState("");
    const [sort, setSort] = useState("popular");

    const [saleOnly, setSaleOnly] = useState(false);
    const [bestOnly, setBestOnly] = useState(false);

    const [page, setPage] = useState(1);

    const [providerInfoOpen, setProviderInfoOpen] =
        useState(false);

    const [chatBusy, setChatBusy] = useState(false);

    // So don hoan thanh phai lay tu Booking-Service, khong su dung bookingCount.
    const [completedBookingCount, setCompletedBookingCount] = useState(null);
    const [completedCountLoading, setCompletedCountLoading] = useState(false);
    const [completedCountError, setCompletedCountError] = useState("");
    const [completedCountRefresh, setCompletedCountRefresh] = useState(0);

    // Booking.providerId luu profileId (khong phai userId/authId).
    const completedCountProviderId = store?.profileId ?? profileId;

    useEffect(() => {
        let cancelled = false;
        const id = Number(completedCountProviderId);

        setCompletedBookingCount(null);
        setCompletedCountError("");

        if (!Number.isSafeInteger(id) || id <= 0) {
            setCompletedCountLoading(false);
            setCompletedCountError("Mã nhà cung cấp không hợp lệ.");
            return undefined;
        }

        setCompletedCountLoading(true);

        getPublicProviderCompletedCount(id)
            .then((data) => {
                if (cancelled) return;
                const raw = data?.completedBookingCount;
                const count = Number(raw);

                if (raw == null || !Number.isSafeInteger(count) || count < 0) {
                    console.error("Completed count: unexpected response", data);
                    setCompletedCountError("Dữ liệu thống kê không hợp lệ.");
                    return;
                }

                setCompletedBookingCount(count);
            })
            .catch((requestError) => {
                if (cancelled) return;
                const status = requestError?.response?.status;
                const message = status === 401 || status === 403
                    ? "Không có quyền truy cập thống kê."
                    : status === 404
                        ? "API thống kê chưa khả dụng (404)."
                        : status === 502 || status === 503
                            ? "Booking-Service đang không khả dụng."
                            : "Không tải được số đơn hoàn thành.";
                setCompletedCountError(message);
                console.error("GET completed-count failed", {
                    providerId: id,
                    status,
                    response: requestError?.response?.data,
                    error: requestError,
                });
            })
            .finally(() => {
                if (!cancelled) setCompletedCountLoading(false);
            });

        return () => { cancelled = true; };
    }, [completedCountProviderId, completedCountRefresh]);

    // Keep the modal mounted briefly to play its closing animation.
    const [providerInfoMounted, setProviderInfoMounted] = useState(false);
    const modalCloseRef = useRef(null);

    useEffect(() => {
        if (providerInfoOpen) {
            setProviderInfoMounted(true);
        } else if (providerInfoMounted) {
            const timeout = window.setTimeout(() => {
                setProviderInfoMounted(false);
            }, 220);
            return () => window.clearTimeout(timeout);
        }
    }, [providerInfoOpen, providerInfoMounted]);

    useEffect(() => {
        if (!providerInfoMounted) return;

        const previousOverflow = document.body.style.overflow;
        document.body.style.overflow = "hidden";

        const handleKeyDown = (event) => {
            if (event.key === "Escape") {
                setProviderInfoOpen(false);
            }
        };

        window.addEventListener("keydown", handleKeyDown);
        if (providerInfoOpen) modalCloseRef.current?.focus();

        return () => {
            document.body.style.overflow = previousOverflow;
            window.removeEventListener("keydown", handleKeyDown);
        };
    }, [providerInfoMounted, providerInfoOpen]);

    // ==================================================
    // LOAD STORE
    // ==================================================

    useEffect(() => {
        let cancelled = false;

        async function loadStore() {
            setLoading(true);
            setError("");

            setView("home");
            setCategoriesOpen(false);
            setSelectedGroupKey("");
            setSelectedCategoryId("");
            setPage(1);
            setSearch("");

            try {
                const [profile, rawCategories] =
                    await Promise.all([
                        getPublicProviderProfile(profileId),
                        getStoreCategoriesByProvider(profileId),
                    ]);

                const categoryList = toArray(rawCategories);

                const results = await Promise.all(
                    categoryList.map(async (category) => {
                        const data =
                            await getStoreServicesByCategory(
                                category.categoryId
                            );

                        return {
                            id: String(category.categoryId),
                            services: toArray(data).filter(
                                (service) =>
                                    String(service.providerId) ===
                                    String(profileId)
                            ),
                        };
                    })
                );

                if (cancelled) return;

                const map = Object.fromEntries(
                    results.map((result) => [
                        result.id,
                        result.services,
                    ])
                );

                const unique = Array.from(
                    new Map(
                        results
                            .flatMap(
                                (result) => result.services
                            )
                            .map((service) => [
                                String(service.serviceId),
                                service,
                            ])
                    ).values()
                );

                setStore(profile);
                setCategories(categoryList);
                setCategoryServices(map);
                setAllServices(unique);
            } catch (loadError) {
                console.error(
                    "Load provider store failed:",
                    loadError
                );

                if (!cancelled) {
                    setError(
                        "Không thể tải thông tin cửa hàng."
                    );
                }
            } finally {
                if (!cancelled) {
                    setLoading(false);
                }
            }
        }

        loadStore();
        window.scrollTo(0, 0);

        return () => {
            cancelled = true;
        };
    }, [profileId]);

    // ==================================================
    // LOAD FAVORITES
    // ==================================================

    useEffect(() => {
        let cancelled = false;

        async function loadFavorites() {
            try {
                const data = await getFavoriteServices();

                if (!cancelled) {
                    setFavoriteIds(
                        new Set(
                            toArray(data).map((item) =>
                                String(item.serviceId)
                            )
                        )
                    );
                }
            } catch (loadError) {
                console.error(
                    "Load favorites failed:",
                    loadError
                );
            }
        }

        loadFavorites();

        return () => {
            cancelled = true;
        };
    }, []);

    // ==================================================
    // GROUP CATEGORIES
    // ==================================================

    const groups = useMemo(() => {
        const map = new Map();

        categories.forEach((category) => {
            const items = toArray(
                categoryServices[
                String(category.categoryId)
                ]
            );

            const sample = items[0] || {};

            const parentName =
                category.parentCategoryName ||
                category.parentName ||
                sample.parentCategoryName ||
                category.name ||
                "Dịch vụ khác";

            const key = normalize(parentName);

            if (!map.has(key)) {
                map.set(key, {
                    key,
                    name: parentName,
                    services: [],
                    categories: [],
                });
            }

            const group = map.get(key);

            group.categories.push({
                id: String(category.categoryId),
                name: category.name || parentName,
                services: items,
            });

            items.forEach((service) => {
                if (
                    !group.services.some(
                        (old) =>
                            String(old.serviceId) ===
                            String(service.serviceId)
                    )
                ) {
                    group.services.push(service);
                }
            });
        });

        return [...map.values()]
            .map((group) => ({
                ...group,

                activeCount: group.services.filter(
                    (service) =>
                        service?.isActive !== false
                ).length,

                totalBookings: group.services
                    .filter(
                        (service) =>
                            service?.isActive !== false
                    )
                    .reduce(
                        (sum, service) =>
                            sum + bookingOf(service),
                        0
                    ),
            }))
            .sort(
                (a, b) =>
                    b.totalBookings - a.totalBookings
            );
    }, [categories, categoryServices]);

    // ==================================================
    // SERVICE LISTS
    // ==================================================

    const visibleServices = useMemo(
        () =>
            allServices.filter(
                (service) =>
                    service?.isActive !== false
            ),
        [allServices]
    );

    // Danh sách tất cả dịch vụ giảm giá hiện tại.
    const saleServices = useMemo(
        () =>
            visibleServices
                .filter(
                    (service) =>
                        getPriceInfo(service).discounted
                )
                .sort(
                    (a, b) =>
                        getPriceInfo(b).percent -
                        getPriceInfo(a).percent ||
                        bookingOf(b) - bookingOf(a)
                ),
        [visibleServices]
    );

    const saleIds = useMemo(
        () =>
            new Set(
                saleServices.map((item) =>
                    String(item.serviceId)
                )
            ),
        [saleServices]
    );

    const bestSellingServices = useMemo(
        () =>
            visibleServices
                .filter(
                    (service) =>
                        !saleIds.has(
                            String(service.serviceId)
                        ) &&
                        bookingOf(service) > 0
                )
                .sort(
                    (a, b) =>
                        bookingOf(b) - bookingOf(a)
                ),
        [visibleServices, saleIds]
    );

    const bestSellingIds = useMemo(
        () =>
            new Set(
                bestSellingServices.map((item) =>
                    String(item.serviceId)
                )
            ),
        [bestSellingServices]
    );

    // ==================================================
    // SEARCH
    // ==================================================

    const searchMatches = (service) =>
        normalize(
            `${service.name ?? ""} ${service.description ?? ""
            }`
        ).includes(normalize(search));

    const homeSearchResults = useMemo(
        () =>
            search.trim()
                ? visibleServices.filter(searchMatches)
                : [],
        [visibleServices, search]
    );

    const selectedGroup = useMemo(
        () =>
            groups.find(
                (group) =>
                    group.key === selectedGroupKey
            ),
        [groups, selectedGroupKey]
    );

    const selectedChild =
        selectedGroup?.categories.find(
            (child) =>
                child.id === selectedCategoryId
        );

    // ==================================================
    // FILTER + SORT
    //
    // GIỮ NGUYÊN LOGIC CHO TRANG DANH MỤC
    // ==================================================

    const displayedServices = useMemo(() => {
        let items;

        if (selectedGroupKey) {
            items = selectedCategoryId
                ? selectedChild?.services ?? []
                : selectedGroup?.services ?? [];
        } else {
            items = visibleServices;
        }

        items = items.filter(
            (service) =>
                service?.isActive !== false
        );

        if (saleOnly) {
            items = items.filter(
                (service) =>
                    getPriceInfo(service).discounted
            );
        }

        if (bestOnly) {
            items = items.filter(
                (service) =>
                    bestSellingIds.has(
                        String(service.serviceId)
                    )
            );
        }

        if (search.trim()) {
            items = items.filter(searchMatches);
        }

        const sorted = [...items];

        if (sort === "newest") {
            sorted.sort((a, b) => {
                const dateA =
                    new Date(
                        a.createdAt ??
                        a.createdDate ??
                        0
                    ).getTime() || 0;

                const dateB =
                    new Date(
                        b.createdAt ??
                        b.createdDate ??
                        0
                    ).getTime() || 0;

                return (
                    dateB - dateA ||
                    Number(b.serviceId ?? 0) -
                    Number(a.serviceId ?? 0)
                );
            });
        } else if (sort === "low") {
            sorted.sort(
                (a, b) =>
                    (getPriceInfo(a).known
                        ? getPriceInfo(a).value
                        : Infinity) -
                    (getPriceInfo(b).known
                        ? getPriceInfo(b).value
                        : Infinity)
            );
        } else if (sort === "high") {
            sorted.sort(
                (a, b) =>
                    (getPriceInfo(b).known
                        ? getPriceInfo(b).value
                        : -1) -
                    (getPriceInfo(a).known
                        ? getPriceInfo(a).value
                        : -1)
            );
        } else {
            sorted.sort(
                (a, b) =>
                    bookingOf(b) - bookingOf(a)
            );
        }

        return sorted;
    }, [
        selectedGroupKey,
        selectedCategoryId,
        selectedGroup,
        selectedChild,
        visibleServices,
        saleOnly,
        bestOnly,
        bestSellingIds,
        search,
        sort,
    ]);

    // ==================================================
    // NEW: FILTER + SORT CHO TẤT CẢ ƯU ĐÃI
    //
    // Chỉ dùng saleServices thuộc cửa hàng hiện tại.
    // Không làm thay đổi displayedServices của catalog.
    // ==================================================

    const displayedOfferServices = useMemo(() => {
        let items = [...saleServices];

        if (search.trim()) {
            const keyword = normalize(search);

            items = items.filter((service) =>
                normalize(
                    `${service.name ?? ""} ${service.description ?? ""
                    }`
                ).includes(keyword)
            );
        }

        if (sort === "newest") {
            items.sort((a, b) => {
                const dateA =
                    new Date(
                        a.createdAt ??
                        a.createdDate ??
                        0
                    ).getTime() || 0;

                const dateB =
                    new Date(
                        b.createdAt ??
                        b.createdDate ??
                        0
                    ).getTime() || 0;

                return (
                    dateB - dateA ||
                    Number(b.serviceId ?? 0) -
                    Number(a.serviceId ?? 0)
                );
            });
        } else if (sort === "low") {
            items.sort(
                (a, b) =>
                    getPriceInfo(a).value -
                    getPriceInfo(b).value
            );
        } else if (sort === "high") {
            items.sort(
                (a, b) =>
                    getPriceInfo(b).value -
                    getPriceInfo(a).value
            );
        } else {
            items.sort(
                (a, b) =>
                    bookingOf(b) - bookingOf(a)
            );
        }

        return items;
    }, [saleServices, search, sort]);

    // ==================================================
    // NAVIGATION
    // ==================================================

    const navigateHome = () => {
        setView("home");
        setCategoriesOpen(false);
        setSelectedGroupKey("");
        setSelectedCategoryId("");

        setSearch("");
        setSort("popular");
        setSaleOnly(false);
        setBestOnly(false);

        setPage(1);

    };

    const navigateCatalog = (
        key = "",
        categoryId = "",
        special = ""
    ) => {
        setView("catalog");
        setCategoriesOpen(true);

        setSelectedGroupKey(key);
        setSelectedCategoryId(categoryId);

        setSearch("");
        setSort("popular");

        setSaleOnly(special === "sale");
        setBestOnly(special === "best");

        setPage(1);

    };

    const navigateCategory = (
        key,
        categoryId = ""
    ) => navigateCatalog(key, categoryId);

    // ==================================================
    // NEW: MỞ MỤC TẤT CẢ ƯU ĐÃI
    // ==================================================

    const navigateOffers = () => {
        setView("offers");

        setCategoriesOpen(false);

        setSelectedGroupKey("");
        setSelectedCategoryId("");

        setSearch("");
        setSort("popular");

        setSaleOnly(false);
        setBestOnly(false);

        setPage(1);

    };

    const navigateService = (service) => {
        if (service?.serviceId != null) {
            navigate(
                `/user/service/${service.serviceId}`
            );
        }
    };

    // ==================================================
    // FAVORITE
    // ==================================================

    const toggleFavorite = async (serviceId) => {
        if (!user?.authId || !token) {
            navigate("/login");
            return;
        }

        const key = String(serviceId);

        try {
            if (favoriteIds.has(key)) {
                await removeFavoriteService(serviceId);
            } else {
                await addFavoriteService(serviceId);
            }

            setFavoriteIds((previous) => {
                const next = new Set(previous);

                if (next.has(key)) {
                    next.delete(key);
                } else {
                    next.add(key);
                }

                return next;
            });
        } catch (favoriteError) {
            console.error(
                "Toggle favorite failed:",
                favoriteError
            );
        }
    };

    // ==================================================
    // CHAT
    // ==================================================

    const openChat = async () => {
        if (!user?.authId || !token) {
            navigate("/login");
            return;
        }

        if (chatBusy) return;

        setChatBusy(true);

        try {
            const response =
                await createStoreCustomerRoom(
                    token,
                    {
                        providerId: Number(profileId),
                        customerId: user.authId,
                    }
                );

            navigate("/user/chat", {
                state: {
                    openedRoomId: response.data.roomId,
                },
            });
        } catch (chatError) {
            console.error(
                "Open store chat failed:",
                chatError
            );

            alert(
                "Không thể mở trò chuyện với cửa hàng."
            );
        } finally {
            setChatBusy(false);
        }
    };

    // ==================================================
    // CARD RENDERERS
    // ==================================================

    const renderHomeCarousel = (
        items,
        columns = 4,
        variant = "compact"
    ) => (
        <ServiceCarousel
            items={items}
            columns={columns}
            renderCard={(service) => (
                <ShopServiceCard
                    service={service}
                    variant={variant}
                    isFavorite={favoriteIds.has(
                        String(service.serviceId)
                    )}
                    onFavorite={toggleFavorite}
                    onOpen={navigateService}
                />
            )}
        />
    );

    const renderCards = (
        items,
        variant = "horizontal"
    ) => (
        <div
            className={`
                grid gap-2
                ${variant === "horizontal"
                    ? "grid-cols-1 lg:grid-cols-2"
                    : "grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4"
                }
            `}
        >
            {items.map((service) => (
                <ShopServiceCard
                    key={service.serviceId}
                    service={service}
                    variant={variant}
                    isFavorite={favoriteIds.has(
                        String(service.serviceId)
                    )}
                    onFavorite={toggleFavorite}
                    onOpen={navigateService}
                />
            ))}
        </div>
    );

    // ==================================================
    // NEW: PHÂN TRANG DÙNG CHUNG
    // ==================================================

    const renderPagination = (total) => {
        const totalPages = Math.ceil(total / 8);

        if (totalPages <= 1) return null;

        return (
            <div className="mt-5 flex items-center justify-center gap-3 text-[11px]">
                <button
                    type="button"
                    disabled={page === 1}
                    onClick={() => {
                        setPage((old) =>
                            Math.max(1, old - 1)
                        );
                    }}
                    className="
                        rounded-lg border border-[#CBD9E6]
                        bg-white px-3 py-1.5
                        text-[#2F416D]
                        transition hover:bg-[#F5EFEB]
                        disabled:cursor-not-allowed
                        disabled:opacity-40
                    "
                >
                    Trước
                </button>

                <span className="font-semibold text-[#2F416D]">
                    {page} / {totalPages}
                </span>

                <button
                    type="button"
                    disabled={page >= totalPages}
                    onClick={() => {
                        setPage((old) =>
                            Math.min(totalPages, old + 1)
                        );
                    }}
                    className="
                        rounded-lg border border-[#CBD9E6]
                        bg-white px-3 py-1.5
                        text-[#2F416D]
                        transition hover:bg-[#F5EFEB]
                        disabled:cursor-not-allowed
                        disabled:opacity-40
                    "
                >
                    Sau
                </button>
            </div>
        );
    };

    // ======================================================
    // SEARCH BOX
    // ======================================================

    const searchBox = (
        <div className="group flex h-10 w-full items-center gap-2 rounded-lg border border-[#CBD9E6] bg-white pl-2.5 pr-1 shadow-sm transition-all duration-200 hover:border-[#587C8D] focus-within:border-[#587C8D] focus-within:ring-2 focus-within:ring-[#CBD9E6]/70">
            <Search
                size={16}
                className="shrink-0 text-[#587C8D]"
            />

            <input
                type="search"
                aria-label={`Tìm kiếm dịch vụ trong ${store?.shopName || "cửa hàng"
                    }`}
                value={search}
                onChange={(event) => {
                    setSearch(event.target.value);
                    setPage(1);
                }}
                placeholder={`Tìm kiếm dịch vụ trong ${store?.shopName || "cửa hàng"
                    }`}
                className="
                    min-w-0 flex-1 bg-transparent
                    text-[12px] text-[#2F416D]
                    outline-none placeholder:text-[#587C8D]
                    [&::-webkit-search-cancel-button]:hidden
                "
            />

            {search.trim() && (
                <button
                    type="button"
                    onClick={() => {
                        setSearch("");
                        setPage(1);
                    }}
                    aria-label="Xóa từ khóa"
                    className="rounded-full p-1 text-[#587C8D] hover:bg-[#CBD9E6]"
                >
                    <X size={13} />
                </button>
            )}

            <button
                type="button"
                aria-label="Tìm kiếm"
                onClick={() => {
                    if (view !== "home") {
                        setPage(1);
                    }
                }}
                className="
                    flex h-7 w-9 shrink-0 items-center
                    justify-center rounded-lg
                    bg-[#2F416D] text-white
                    transition hover:bg-[#587C8D]
                    active:scale-95
                "
            >
                <Search size={15} />
            </button>
        </div>
    );

    // ==================================================
    // LOADING / ERROR
    // ==================================================

    if (loading) {
        return <LoadingSkeleton />;
    }

    if (error) {
        return (
            <div className="min-h-screen bg-[#F5EFEB] p-10 text-center text-[#2F416D]">
                <p>{error}</p>

                <button
                    type="button"
                    onClick={() =>
                        window.location.reload()
                    }
                    className="mt-3 rounded-lg bg-[#2F416D] px-4 py-2 text-white"
                >
                    Tải lại
                </button>
            </div>
        );
    }

    // ==================================================
    // CATALOG TITLE
    // ==================================================

    const catalogTitle = bestOnly
        ? "Dịch vụ bán chạy"
        : saleOnly && !selectedGroupKey
            ? "Dịch vụ đang giảm giá"
            : selectedGroup
                ? selectedChild &&
                    selectedGroup.categories.length > 1
                    ? `${selectedGroup.name} · ${selectedChild.name}`
                    : selectedGroup.name
                : "Danh sách dịch vụ";

    // Loại nhà cung cấp lấy từ hồ sơ công khai hiện có.
    const providerType = String(
        store?.providerType ?? store?.type ?? ""
    ).trim().toUpperCase();

    const providerTypeLabel = providerType === "ORGANIZATION"
        ? "Nhà cung cấp tổ chức"
        : providerType === "INDIVIDUAL"
            ? "Nhà cung cấp cá nhân"
            : "Chưa cập nhật loại nhà cung cấp";

    const ProviderTypeIcon = providerType === "ORGANIZATION"
        ? Building2
        : providerType === "INDIVIDUAL" ? UserRound : null;

    // ==================================================
    // MAIN UI
    // ==================================================

    return (
        <div className="min-h-screen bg-[#F5EFEB]/50 pb-10 font-sans text-[#2F416D] antialiased">
            <main className="mx-auto max-w-[1380px] space-y-4 px-4 py-4 sm:px-6 xl:px-8">

                {/* ==========================================
                    NÚT QUAY LẠI
                ========================================== */}

                <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                        <button
                            type="button"
                            onClick={() => navigate(-1)}
                            aria-label="Quay lại trang trước"
                            title="Quay lại"
                            className="
                                flex h-9 w-9 items-center
                                justify-center rounded-xl
                                border border-[#E0E8F3]
                                bg-white text-[#2F416D]
                                shadow-sm
                                transition-all duration-200
                                hover:bg-[#EDF3FB]
                                active:scale-95
                            "
                        >
                            <ArrowLeft size={17} />
                        </button>

                        <h1 className="text-[18px] font-bold tracking-tight text-[#203257]">
                            Nhà cung cấp dịch vụ
                        </h1>
                    </div>
                </div>

                {/* ==========================================
                    HEADER CỬA HÀNG
                ========================================== */}

                <header className={`${PANEL} overflow-hidden`}>

                    {/* ẢNH BÌA */}
                    <div className="h-[110px] overflow-hidden bg-[#CBD9E6] sm:h-[155px]">
                        <img
                            src={imageUrl(store?.coverUrl, defaultCover)}
                            alt="Ảnh bìa cửa hàng"
                            className="
                                h-full w-full object-cover
                                transition-transform duration-700
                                hover:scale-[1.02]
                            "
                        />
                    </div>

                    {/* THÔNG TIN CỬA HÀNG */}
                    <div className="relative flex flex-col gap-3 px-4 pb-4 pt-3 sm:flex-row sm:items-center sm:justify-between sm:px-6">
                        <div className="flex min-w-0 items-start gap-3 sm:gap-5">

                            {/* AVATAR */}
                            <button
                                type="button"
                                onClick={() =>
                                    setProviderInfoOpen(true)
                                }
                                title="Xem thông tin nhà cung cấp"
                                className="
                                    relative z-10 -mt-9 h-[86px] w-[86px]
                                    shrink-0 overflow-hidden
                                    rounded-full border-4 border-white
                                    bg-white shadow-md
                                    transition-transform hover:scale-105
                                    sm:h-[108px] sm:w-[108px]
                                "
                            >
                                <img
                                    src={imageUrl(
                                        store?.avatarUrl,
                                        "/default-avatar.png"
                                    )}
                                    alt={
                                        store?.shopName ||
                                        "Cửa hàng"
                                    }
                                    className="h-full w-full object-cover"
                                />
                            </button>

                            {/* TÊN + THỐNG KÊ */}
                            <div className="min-w-0 pt-1">
                                <button
                                    type="button"
                                    onClick={() =>
                                        setProviderInfoOpen(true)
                                    }
                                    className="
                                        flex max-w-full items-center
                                        gap-1.5 text-left text-[22px]
                                        font-bold leading-tight text-[#2F416D]
                                    "
                                >
                                    <span className="truncate">
                                        {store?.shopName || "Cửa hàng"}
                                    </span>

                                    <ChevronRight size={18} className="shrink-0 text-[#587C8D]" />
                                </button>

                                {/* Loại nhà cung cấp từ hồ sơ công khai */}
                                <div className="mt-1 flex items-center gap-1.5 text-[12px] font-medium text-[#587C8D]">
                                    {ProviderTypeIcon && <ProviderTypeIcon size={14} aria-hidden="true" />}
                                    <span>{providerTypeLabel}</span>
                                </div>


                                <div className="mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[12px] text-[#2F416D]">
                                    <span className="inline-flex items-center gap-1">
                                        <Star
                                            size={13}
                                            className="fill-[#F5B301] text-[#F5B301]"
                                        />

                                        {store?.ratingAvg != null
                                            ? Number(
                                                store.ratingAvg
                                            ).toFixed(1)
                                            : "—"}

                                        {store?.ratingCount != null &&
                                            ` (${formatNumber(
                                                store.ratingCount
                                            )} đánh giá)`}
                                    </span>

                                    {store?.bookingCount != null && (
                                        <span>
                                            {formatNumber(
                                                store.bookingCount
                                            )} lượt đặt
                                        </span>
                                    )}

                                    <span>
                                        {allServices.length} dịch vụ
                                    </span>
                                </div>

                                {/* TRẠNG THÁI */}
                                <div className="mt-1.5 flex flex-wrap items-center gap-2 text-[10px]">
                                    <span
                                        className={
                                            "inline-flex items-center gap-1.5 rounded-full " +
                                            "px-3 py-1 text-[11px] font-bold " +
                                            "transition-all duration-200 " +
                                            (
                                                store?.status === "SUSPENDED" ||
                                                    store?.isOpen === false
                                                    ? "bg-amber-50 text-amber-700"
                                                    : "bg-[#DCFCE7] text-[#15803D]"
                                            )
                                        }
                                    >
                                        <span
                                            className={
                                                "h-[6px] w-[6px] shrink-0 rounded-full " +
                                                (
                                                    store?.status === "SUSPENDED" ||
                                                        store?.isOpen === false
                                                        ? "bg-amber-500"
                                                        : "bg-[#22C55E]"
                                                )
                                            }
                                        />

                                        {store?.status === "SUSPENDED"
                                            ? "Tạm ngưng"
                                            : store?.isOpen === false
                                                ? "Đang đóng cửa"
                                                : "Đang hoạt động"}
                                    </span>


                                </div>
                            </div>
                        </div>

                        {/* NHẮN TIN */}
                        <div className="flex shrink-0 gap-2 self-end sm:self-center">
                            <button
                                type="button"
                                onClick={openChat}
                                disabled={chatBusy}
                                className="
                                    group inline-flex h-[38px]
                                    items-center justify-center gap-2
                                    rounded-[10px]
                                    bg-[#2F416D] px-4
                                    text-[12px] font-semibold text-white
                                    shadow-[0_4px_12px_rgba(47,65,109,0.22)]
                                    transition-all duration-300
                                    hover:-translate-y-0.5
                                    hover:bg-[#3D578A]
                                    hover:shadow-[0_7px_16px_rgba(47,65,109,0.30)]
                                    active:translate-y-0
                                    active:scale-[0.98]
                                    disabled:cursor-not-allowed
                                    disabled:opacity-60
                                "
                            >
                                <MessageCircle
                                    size={16}
                                    strokeWidth={2}
                                    className="
                                        transition-transform duration-300
                                        group-hover:scale-110
                                    "
                                />

                                Nhắn tin
                            </button>
                        </div>
                    </div>
                </header>

                {/* ==========================================
                    SIDEBAR + MAIN CONTENT
                ========================================== */}

                <div className="grid items-start gap-3 md:grid-cols-[245px_minmax(0,1fr)] xl:grid-cols-[275px_minmax(0,1fr)]">

                    {/* ======================================
                        SIDEBAR
                    ====================================== */}

                    <aside
                        className={`${PANEL} min-w-0 p-3 md:sticky md:top-3`}
                        aria-label="Điều hướng cửa hàng"
                    >
                        <p className="mb-2 px-3 pt-1 text-[13px] font-semibold uppercase tracking-wide text-[#587C8D]">Cửa hàng</p>

                        {/* TRANG CHỦ */}
                        <button
                            type="button"
                            onClick={navigateHome}
                            aria-current={
                                view === "home"
                                    ? "page"
                                    : undefined
                            }
                            className={`
                                group flex w-full items-center
                                gap-2.5 rounded-xl
                                px-3 py-2.5 text-left
                                text-[14px] font-bold
                                transition-all duration-200 ease-out
                                hover:translate-x-0.5
                                active:scale-[0.99]
                                ${view === "home"
                                    ? "bg-[#E8F0F8] text-[#2F416D]"
                                    : "text-[#2F416D] hover:bg-[#F5EFEB]"
                                }
                            `}
                        >
                            <House
                                size={18}
                                strokeWidth={1.9}
                            />

                            <span>Trang chủ</span>
                        </button>

                        {/* DANH MỤC DỊCH VỤ */}
                        <button
                            type="button"
                            onClick={() => {
                                setCategoriesOpen(
                                    (previous) => !previous
                                );
                            }}
                            aria-expanded={categoriesOpen}
                            aria-controls="provider-store-category-list"
                            className={`
                                group mt-1 flex w-full
                                items-center justify-between
                                gap-2 rounded-xl
                                px-3 py-2.5 text-left
                                text-[14px] font-bold text-[#2F416D]
                                transition-all duration-200 ease-out
                                hover:translate-x-0.5
                                hover:bg-[#CBD9E6]
                                active:scale-[0.99]
                                ${categoriesOpen
                                    ? "bg-[#F5EFEB]"
                                    : "bg-white"
                                }
                            `}
                        >
                            <span className="flex min-w-0 items-center gap-2.5">
                                <LayoutGrid
                                    size={18}
                                    strokeWidth={1.9}
                                />

                                <span className="break-words">
                                    Danh mục dịch vụ
                                </span>
                            </span>

                            <ChevronDown
                                size={16}
                                strokeWidth={1.9}
                                className={`
                                    shrink-0 transition-transform
                                    duration-300 ease-in-out
                                    ${categoriesOpen
                                        ? "rotate-180"
                                        : "rotate-0"
                                    }
                                `}
                            />
                        </button>

                        {/* DANH SÁCH DANH MỤC */}
                        <div
                            id="provider-store-category-list"
                            inert={!categoriesOpen}
                            className={`
                                grid
                                transition-[grid-template-rows,opacity]
                                duration-300 ease-in-out
                                ${categoriesOpen
                                    ? "grid-rows-[1fr] opacity-100"
                                    : "grid-rows-[0fr] opacity-0"
                                }
                            `}
                        >
                            <div className="min-h-0 overflow-hidden">
                                <div className="ml-3 mt-1 space-y-0.5 border-l border-[#CBD9E6] pl-2.5">

                                    {/* TẤT CẢ DỊCH VỤ */}
                                    <button
                                        type="button"
                                        onClick={() =>
                                            navigateCatalog()
                                        }
                                        aria-current={
                                            view === "catalog" &&
                                                !selectedGroupKey
                                                ? "page"
                                                : undefined
                                        }
                                        className={`
                                            flex min-h-[38px] w-full
                                            items-center rounded-lg
                                            px-3 py-2 text-left
                                            text-[13px] font-semibold
                                            transition-all duration-200
                                            hover:translate-x-0.5
                                            ${view === "catalog" &&
                                                !selectedGroupKey
                                                ? "bg-[#E8F0F7] text-[#2F416D]"
                                                : "text-[#587C8D] hover:bg-[#F5EFEB]"
                                            }
                                        `}
                                    >
                                        Tất cả dịch vụ
                                    </button>

                                    {/* CÁC DANH MỤC */}
                                    {groups.map((group) => {
                                        const active =
                                            view === "catalog" &&
                                            selectedGroupKey === group.key;

                                        const showChildren =
                                            active &&
                                            group.categories.length > 1;

                                        return (
                                            <div key={group.key}>
                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        navigateCategory(
                                                            group.key
                                                        )
                                                    }
                                                    aria-current={
                                                        active &&
                                                            !selectedCategoryId
                                                            ? "page"
                                                            : undefined
                                                    }
                                                    aria-expanded={
                                                        showChildren
                                                    }
                                                    className={`
                                                        group/item flex min-h-[39px]
                                                        w-full items-center
                                                        justify-between gap-2
                                                        rounded-lg px-3 py-2
                                                        text-left text-[13px]
                                                        transition-all duration-200
                                                        hover:translate-x-0.5
                                                        ${active
                                                            ? "bg-[#E8F0F7] font-bold text-[#2F416D]"
                                                            : "font-medium text-[#2F416D] hover:bg-[#F5EFEB]"
                                                        }
                                                    `}
                                                >
                                                    <span className="min-w-0 break-words">
                                                        {group.name}
                                                    </span>

                                                    {group.categories.length > 1 && (
                                                        <ChevronRight
                                                            size={15}
                                                            className={`
                                                                shrink-0 text-[#587C8D]
                                                                transition-transform duration-200
                                                                ${showChildren
                                                                    ? "rotate-90"
                                                                    : ""
                                                                }
                                                            `}
                                                        />
                                                    )}
                                                </button>

                                                {/* DANH MỤC CON */}
                                                {showChildren && (
                                                    <div className="ml-3 mt-0.5 border-l border-[#CBD9E6] pl-2">
                                                        {group.categories.map(
                                                            (child) => {
                                                                const childActive =
                                                                    selectedCategoryId ===
                                                                    child.id;

                                                                return (
                                                                    <button
                                                                        type="button"
                                                                        key={child.id}
                                                                        onClick={() =>
                                                                            navigateCategory(
                                                                                group.key,
                                                                                child.id
                                                                            )
                                                                        }
                                                                        aria-current={
                                                                            childActive
                                                                                ? "page"
                                                                                : undefined
                                                                        }
                                                                        className={`
                                                                            flex min-h-[35px]
                                                                            w-full items-center
                                                                            rounded-md px-2.5 py-1.5
                                                                            text-left text-[12px]
                                                                            transition-all duration-200
                                                                            hover:translate-x-0.5
                                                                            ${childActive
                                                                                ? "bg-[#CBD9E6] font-semibold text-[#2F416D]"
                                                                                : "text-[#587C8D] hover:bg-[#F5EFEB]"
                                                                            }
                                                                        `}
                                                                    >
                                                                        <span className="break-words">
                                                                            {child.name}
                                                                        </span>
                                                                    </button>
                                                                );
                                                            }
                                                        )}
                                                    </div>
                                                )}
                                            </div>
                                        );
                                    })}

                                    {groups.length === 0 && (
                                        <p className="px-3 py-3 text-[13px] text-[#587C8D]">
                                            Chưa có danh mục dịch vụ.
                                        </p>
                                    )}
                                </div>
                            </div>
                        </div>
                    </aside>

                    {/* ======================================
                        MAIN CONTENT
                    ====================================== */}

                    <div className="min-w-0 space-y-3">

                        {/* TÌM KIẾM */}
                        <div className={`${PANEL} flex items-center px-3 py-2.5`}>
                            {searchBox}
                        </div>

                        {/* ==================================
                            VIEW 1: TRANG CHỦ
                        ================================== */}

                        {view === "home" && (
                            search.trim() ? (

                                // KẾT QUẢ TÌM KIẾM
                                <section className={`${PANEL} p-3 sm:p-4`}>
                                    <h2 className="mb-3 border-b border-[#CBD9E6] pb-2 text-[15px] font-bold tracking-[-0.01em]">
                                        Kết quả tìm kiếm ({homeSearchResults.length})
                                    </h2>

                                    {homeSearchResults.length ? (
                                        renderCards(
                                            homeSearchResults,
                                            "horizontal"
                                        )
                                    ) : (
                                        <p className="py-10 text-center text-[12px] text-[#2F416D]">
                                            Không tìm thấy dịch vụ phù hợp.
                                        </p>
                                    )}
                                </section>

                            ) : (

                                // TRANG CHỦ:
                                // ƯU ĐÃI + TẤT CẢ DỊCH VỤ
                                <section
                                    className={`${PANEL} min-w-0 overflow-visible bg-white`}
                                >
                                    {/* ƯU ĐÃI NỔI BẬT */}
                                    {saleServices.length > 0 && (
                                        <div className="min-w-0 rounded-t-[14px] bg-[#FFF3EF] px-4 pb-3 pt-4 sm:px-5">

                                            {/* HEADER */}
                                            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                                                <div className="flex min-w-0 items-center gap-2.5">
                                                    <div
                                                        className="
                                                            flex h-8 w-8 shrink-0
                                                            items-center justify-center
                                                            rounded-[10px]
                                                            bg-[#E12D43] text-white
                                                            shadow-[0_5px_12px_rgba(225,45,67,0.22)]
                                                        "
                                                    >
                                                        <Tag
                                                            size={16}
                                                            strokeWidth={2}
                                                        />
                                                    </div>

                                                    <div className="min-w-0">
                                                        <h2 className="text-[14px] font-bold leading-5 text-[#D62839]">
                                                            Ưu đãi nổi bật
                                                        </h2>

                                                        <p className="text-[10px] text-[#8A5A63]">
                                                            Các dịch vụ đang được giảm giá
                                                        </p>
                                                    </div>
                                                </div>

                                                {/* NEW: XEM TẤT CẢ ƯU ĐÃI */}
                                                <button
                                                    type="button"
                                                    onClick={navigateOffers}
                                                    className="
                                                        group inline-flex h-8 shrink-0
                                                        items-center justify-center gap-1.5
                                                        rounded-full border border-[#E4EAF1]
                                                        bg-white px-3
                                                        text-[10px] font-semibold
                                                        text-[#2F416D]
                                                        transition-all duration-200
                                                        hover:-translate-y-0.5
                                                        hover:border-[#E12D43]
                                                        hover:text-[#D62839]
                                                        hover:shadow-sm
                                                    "
                                                >
                                                    Xem tất cả ưu đãi

                                                    <ArrowRight
                                                        size={13}
                                                        className="transition-transform duration-200 group-hover:translate-x-0.5"
                                                    />
                                                </button>
                                            </div>

                                            {/* CARD NHỎ NGANG */}
                                            {renderHomeCarousel(
                                                saleServices,
                                                3,
                                                "promotion"
                                            )}
                                        </div>
                                    )}

                                    {/* TẤT CẢ DỊCH VỤ */}
                                    <div className="min-w-0 rounded-b-[14px] bg-white px-3 pb-4 pt-4 sm:px-4">
                                        <h2 className="mb-4 text-[17px] font-bold leading-6 text-[#2F416D]">
                                            Tất cả dịch vụ
                                        </h2>

                                        <div className="space-y-4">
                                            {groups
                                                .filter(
                                                    (group) =>
                                                        group.activeCount > 0
                                                )
                                                .map((group) => {
                                                    const groupItems =
                                                        group.services
                                                            .filter(
                                                                (item) =>
                                                                    item.isActive !== false
                                                            )
                                                            .sort(
                                                                (a, b) =>
                                                                    bookingOf(b) -
                                                                    bookingOf(a)
                                                            );

                                                    return (
                                                        <div
                                                            key={group.key}
                                                            className="min-w-0"
                                                        >
                                                            {/* HEADER NHÓM */}
                                                            <div className="mb-2 flex min-h-9 items-center justify-between gap-2 border-b border-[#DCE5EC] pb-2">
                                                                <h3 className="text-[14px] font-bold leading-5 text-[#2F416D]">
                                                                    {group.name}
                                                                </h3>

                                                                <button
                                                                    type="button"
                                                                    onClick={() =>
                                                                        navigateCategory(
                                                                            group.key
                                                                        )
                                                                    }
                                                                    className="
                                                                        group inline-flex
                                                                        items-center gap-1
                                                                        text-[10px] font-semibold
                                                                        text-[#2F416D]
                                                                        transition
                                                                        hover:text-[#587C8D]
                                                                    "
                                                                >
                                                                    Xem tất cả

                                                                    <ArrowRight
                                                                        size={13}
                                                                        className="transition-transform group-hover:translate-x-0.5"
                                                                    />
                                                                </button>
                                                            </div>

                                                            {/* CARD COMPACT */}
                                                            {renderHomeCarousel(
                                                                groupItems,
                                                                4
                                                            )}
                                                        </div>
                                                    );
                                                })}
                                        </div>

                                        {visibleServices.length === 0 && (
                                            <p className="py-10 text-center text-[12px] text-[#587C8D]">
                                                Cửa hàng chưa có dịch vụ.
                                            </p>
                                        )}
                                    </div>
                                </section>
                            )
                        )}

                        {/* ==================================
                            VIEW 2: TẤT CẢ ƯU ĐÃI
                            CHỨC NĂNG MỚI
                        ================================== */}

                        {view === "offers" && (
                            <section
                                className={`${PANEL} min-w-0 p-3 sm:p-4`}
                            >
                                {/* HEADER ƯU ĐÃI - ĐỒNG BỘ TRANG CHỦ */}
                                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                                    <div className="flex min-w-0 items-center gap-2.5">

                                        {/* ICON */}
                                        <div
                                            className="
                                                flex h-8 w-8 shrink-0
                                                items-center justify-center
                                                rounded-[10px]
                                                bg-[#E12D43] text-white
                                                shadow-[0_5px_12px_rgba(225,45,67,0.22)]
                                            "
                                        >
                                            <Tag size={16} strokeWidth={2} />
                                        </div>

                                        {/* TIÊU ĐỀ + MÔ TẢ */}
                                        <div className="min-w-0">
                                            <h2 className="text-[14px] font-bold leading-5 text-[#D62839]">
                                                Ưu đãi của cửa hàng
                                            </h2>

                                            <p className="text-[10px] text-[#8A5A63]">
                                                Các dịch vụ đang được giảm giá tại{" "}
                                                <span className="font-semibold">
                                                    {store?.shopName || "cửa hàng"}
                                                </span>
                                            </p>
                                        </div>
                                    </div>

                                    {/* NÚT QUAY LẠI TRANG CHỦ CỬA HÀNG */}
                                    <button
                                        type="button"
                                        onClick={navigateHome}
                                        className="
                                            group inline-flex h-8 shrink-0
                                            items-center justify-center gap-1.5
                                            rounded-full border border-[#E4EAF1]
                                            bg-white px-3
                                            text-[10px] font-semibold text-[#2F416D]
                                            transition-all duration-200
                                            hover:-translate-y-0.5
                                            hover:border-[#E12D43]
                                            hover:text-[#D62839]
                                            hover:shadow-sm
                                        "
                                    >
                                        <ArrowLeft
                                            size={13}
                                            className="transition-transform duration-200 group-hover:-translate-x-0.5"
                                        />
                                    </button>
                                </div>


                                {/* HEADER DANH SÁCH + SẮP XẾP */}
                                <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-[#E8EEF5] pb-3">
                                    <div>
                                        <h3 className="text-[14px] font-bold text-[#2F416D]">
                                            Tất cả dịch vụ giảm giá
                                        </h3>

                                        <p className="mt-0.5 text-[10px] text-[#7185A0]">
                                            {displayedOfferServices.length} dịch vụ
                                            {search.trim()
                                                ? " phù hợp với tìm kiếm"
                                                : " đang có ưu đãi"}
                                        </p>
                                    </div>

                                    {/* SẮP XẾP */}
                                    <label
                                        className="
                                            group flex h-8 items-center
                                            gap-1.5 rounded-lg
                                            border border-[#CBD9E6]
                                            bg-white px-2.5
                                            text-[11px] shadow-sm
                                            transition-all duration-200
                                            hover:border-[#587C8D]
                                            hover:bg-[#F5EFEB]
                                            focus-within:border-[#2F416D]
                                        "
                                    >
                                        <SlidersHorizontal size={13} />

                                        <select
                                            aria-label="Sắp xếp dịch vụ giảm giá"
                                            value={sort}
                                            onChange={(event) => {
                                                setSort(event.target.value);
                                                setPage(1);
                                            }}
                                            className="
                                                max-w-[156px]
                                                cursor-pointer bg-transparent
                                                font-semibold text-[#2F416D]
                                                outline-none
                                            "
                                        >
                                            <option value="popular">
                                                Phổ biến
                                            </option>

                                            <option value="newest">
                                                Mới nhất
                                            </option>

                                            <option value="low">
                                                Giá thấp → cao
                                            </option>

                                            <option value="high">
                                                Giá cao → thấp
                                            </option>
                                        </select>
                                    </label>
                                </div>

                                {/* ==================================
                                    CARD ƯU ĐÃI DẠNG COMPACT
                                    GIỐNG HỆT TẤT CẢ DỊCH VỤ
                                ================================== */}

                                {displayedOfferServices.length > 0 ? (
                                    <>
                                        {renderCards(
                                            displayedOfferServices.slice(
                                                (page - 1) * 8,
                                                page * 8
                                            ),
                                            "compact"
                                        )}

                                        {renderPagination(
                                            displayedOfferServices.length
                                        )}
                                    </>
                                ) : (
                                    <div className="flex min-h-[180px] flex-col items-center justify-center rounded-xl bg-[#FAFBFD] px-4 py-8 text-center">
                                        <div className="flex h-11 w-11 items-center justify-center rounded-full bg-[#FFF0F2] text-[#E12D43]">
                                            <Tag size={20} />
                                        </div>

                                        <p className="mt-3 text-[12px] font-semibold text-[#2F416D]">
                                            {search.trim()
                                                ? "Không tìm thấy dịch vụ ưu đãi phù hợp."
                                                : "Cửa hàng hiện chưa có dịch vụ giảm giá."}
                                        </p>

                                        <p className="mt-1 text-[10px] text-[#8292AB]">
                                            {search.trim()
                                                ? "Bạn có thể thử tìm kiếm bằng từ khóa khác."
                                                : "Các ưu đãi mới sẽ được hiển thị tại đây."}
                                        </p>

                                        {search.trim() && (
                                            <button
                                                type="button"
                                                onClick={() => {
                                                    setSearch("");
                                                    setPage(1);
                                                }}
                                                className="
                                                    mt-3 rounded-lg
                                                    border border-[#CBD9E6]
                                                    bg-white px-3 py-2
                                                    text-[11px] font-semibold
                                                    text-[#2F416D]
                                                    hover:bg-[#F5EFEB]
                                                "
                                            >
                                                Xóa tìm kiếm
                                            </button>
                                        )}
                                    </div>
                                )}
                            </section>
                        )}

                        {/* ==================================
                            VIEW 3: TRANG DANH MỤC
                            GIỮ NGUYÊN CARD NGANG
                        ================================== */}

                        {view === "catalog" && (
                            <section className={`${PANEL} p-3 sm:p-4`}>
                                <div className="mb-3 flex min-h-[34px] flex-wrap items-center justify-between gap-2 border-b border-[#CBD9E6] pb-2.5">

                                    {/* TIÊU ĐỀ */}
                                    <h2 className="text-[15px] font-bold tracking-[-0.01em]">
                                        {catalogTitle} ({displayedServices.length})
                                    </h2>

                                    <div className="flex flex-wrap items-center gap-2">

                                        {/* LỌC BÁN CHẠY */}
                                        {bestOnly && (
                                            <button
                                                type="button"
                                                onClick={() => {
                                                    setBestOnly(false);
                                                    setPage(1);
                                                }}
                                                className="
                                                    inline-flex h-8 items-center gap-1
                                                    rounded-lg border border-[#2F416D]
                                                    bg-[#2F416D] px-3
                                                    text-[11px] font-semibold text-white
                                                    transition hover:opacity-90
                                                "
                                            >
                                                Bán chạy
                                                <X size={12} />
                                            </button>
                                        )}

                                        {/* LỌC GIẢM GIÁ */}
                                        <button
                                            type="button"
                                            aria-pressed={saleOnly}
                                            onClick={() => {
                                                setSaleOnly(
                                                    (old) => !old
                                                );
                                                setBestOnly(false);
                                                setPage(1);
                                            }}
                                            className={`
                                                group inline-flex h-8 items-center
                                                gap-1.5 rounded-lg border px-3
                                                text-[11px] font-semibold shadow-sm
                                                transition-all duration-200 ease-out
                                                hover:-translate-y-0.5
                                                hover:shadow-md
                                                active:translate-y-0
                                                focus-visible:outline-none
                                                focus-visible:ring-2
                                                focus-visible:ring-[#2F416D]/30
                                                ${saleOnly
                                                    ? "border-[#2F416D] bg-[#2F416D] text-white"
                                                    : "border-[#CBD9E6] bg-white text-[#2F416D] hover:border-[#587C8D] hover:bg-[#F5EFEB]"
                                                }
                                            `}
                                        >
                                            <Tag
                                                size={13}
                                                className="transition-transform duration-200 group-hover:rotate-[-12deg]"
                                            />

                                            Đang giảm giá

                                            {saleOnly && (
                                                <X
                                                    size={12}
                                                    className="ml-0.5"
                                                />
                                            )}
                                        </button>

                                        {/* SẮP XẾP */}
                                        <label className="group flex h-8 items-center gap-1.5 rounded-lg border border-[#CBD9E6] bg-white px-2.5 text-[11px] shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:border-[#587C8D] hover:bg-[#F5EFEB] hover:shadow-md focus-within:border-[#2F416D] focus-within:ring-2 focus-within:ring-[#2F416D]/10">
                                            <SlidersHorizontal
                                                size={13}
                                                className="transition-transform duration-200 group-hover:rotate-12"
                                            />

                                            <select
                                                aria-label="Sắp xếp dịch vụ"
                                                value={sort}
                                                onChange={(event) => {
                                                    setSort(event.target.value);
                                                    setPage(1);
                                                }}
                                                className="
                                                    max-w-[156px]
                                                    cursor-pointer bg-transparent
                                                    font-semibold text-[#2F416D]
                                                    outline-none
                                                "
                                            >
                                                <option value="popular">
                                                    Phổ biến
                                                </option>

                                                <option value="newest">
                                                    Mới nhất
                                                </option>

                                                <option value="low">
                                                    Giá thấp → cao
                                                </option>

                                                <option value="high">
                                                    Giá cao → thấp
                                                </option>
                                            </select>
                                        </label>
                                    </div>
                                </div>

                                {/* DANH SÁCH CARD NGANG */}
                                {displayedServices.length ? (
                                    renderCards(
                                        displayedServices.slice(
                                            (page - 1) * 8,
                                            page * 8
                                        ),
                                        "horizontal"
                                    )
                                ) : (
                                    <p className="py-12 text-center text-[12px] text-[#2F416D]">
                                        Không tìm thấy dịch vụ phù hợp.
                                    </p>
                                )}

                                {/* PHÂN TRANG */}
                                {renderPagination(
                                    displayedServices.length
                                )}
                            </section>
                        )}
                    </div>
                </div>
            </main>

            {/* ==========================================
                MODAL THÔNG TIN NHÀ CUNG CẤP
                - Cá nhân: không địa chỉ / lịch / giới thiệu
                - Tổ chức: thêm địa chỉ cửa hàng (nếu có)
                - Không dùng lượt đặt thay cho đơn hoàn thành
            ========================================== */}

            {providerInfoMounted && createPortal((() => {
                // Dùng dữ liệu thực tế của provider; không gán mặc định chứng nhận.
                const providerType = String(
                    store?.providerType ?? store?.type ?? ""
                ).trim().toUpperCase();
                const isOrganization = providerType === "ORGANIZATION";

                const completedRaw = completedBookingCount;
                const completedCount =
                    completedRaw !== null &&
                        completedRaw !== "" &&
                        Number.isFinite(Number(completedRaw))
                        ? Number(completedRaw)
                        : null;

                const rating =
                    store?.ratingAvg != null &&
                        Number.isFinite(Number(store.ratingAvg))
                        ? Number(store.ratingAvg).toFixed(1)
                        : "—";
                const reviewCount =
                    store?.ratingCount != null &&
                        Number.isFinite(Number(store.ratingCount))
                        ? formatNumber(store.ratingCount)
                        : null;

                const address = getStorePublicAddress(store);

                const suspended = store?.status === "SUSPENDED";
                const closed = store?.isOpen === false;
                const statusKnown =
                    suspended || typeof store?.isOpen === "boolean" ||
                    ["ACTIVE", "INACTIVE", "SUSPENDED"].includes(
                        String(store?.status ?? "").toUpperCase()
                    );
                const inactive = suspended || closed || store?.status === "INACTIVE";
                const statusLabel = suspended
                    ? "Tạm ngưng"
                    : closed
                        ? "Đang đóng cửa"
                        : store?.status === "INACTIVE"
                            ? "Chưa hoạt động"
                            : statusKnown
                                ? "Đang hoạt động"
                                : "Chưa cập nhật trạng thái";

                return (
                    <div
                        className={`fixed inset-0 z-[9999] flex items-stretch justify-end ${providerInfoOpen
                            ? "animate-[oceanOverlayIn_220ms_ease-out_both]"
                            : "animate-[oceanOverlayOut_220ms_ease-in_both]"
                            }`}
                        onMouseDown={(event) => {
                            if (event.target === event.currentTarget) {
                                setProviderInfoOpen(false);
                            }
                        }}
                    >
                        <style>{`
                            @keyframes oceanOverlayIn {
                                from { background: rgba(26,39,63,0); backdrop-filter: blur(0px); }
                                to { background: rgba(26,39,63,.54); backdrop-filter: blur(3px); }
                            }
                            @keyframes oceanOverlayOut {
                                from { background: rgba(26,39,63,.54); backdrop-filter: blur(3px); }
                                to { background: rgba(26,39,63,0); backdrop-filter: blur(0px); }
                            }
                            @keyframes oceanModalIn {
                                from { opacity: 0.85; transform: translateX(100%); }
                                to { opacity: 1; transform: translateX(0); }
                            }
                            @keyframes oceanModalOut {
                                from { opacity: 1; transform: translateX(0); }
                                to { opacity: .85; transform: translateX(100%); }
                            }
                            @media (prefers-reduced-motion: reduce) {
                                .ocean-provider-modal { animation-duration: 1ms !important; }
                            }
                        `}</style>

                        <div
                            role="dialog"
                            aria-modal="true"
                            aria-label="Thông tin nhà cung cấp"
                            className={`ocean-provider-modal flex h-full min-h-0 w-full max-w-[440px] flex-col overflow-hidden rounded-none border-l border-[#E1E8F0] bg-white shadow-[-18px_0_55px_rgba(20,33,58,0.24)] sm:rounded-l-[20px] ${providerInfoOpen
                                ? "animate-[oceanModalIn_260ms_cubic-bezier(0.2,0.8,0.2,1)_both]"
                                : "animate-[oceanModalOut_200ms_ease-in_both]"
                                }`}
                        >
                            {/* TIÊU ĐỀ NGĂN THÔNG TIN */}
                            <div className="flex shrink-0 items-center justify-between border-b border-[#E9EFF5] px-4 py-3.5 sm:px-5">
                                <h2 className="text-[15px] font-bold text-[#2F416D]">
                                    Thông tin nhà cung cấp
                                </h2>
                                <button
                                    ref={modalCloseRef}
                                    type="button"
                                    onClick={() => setProviderInfoOpen(false)}
                                    aria-label="Đóng thông tin nhà cung cấp"
                                    className="flex h-8 w-8 items-center justify-center rounded-lg text-[#71839A] transition-all duration-200 hover:rotate-90 hover:bg-[#F2F5F9] hover:text-[#2F416D] focus-visible:outline-2 focus-visible:outline-[#2F416D]"
                                >
                                    <X size={17} />
                                </button>
                            </div>

                            <div className="min-h-0 flex-1 space-y-4 overflow-y-auto overscroll-contain px-4 py-4 sm:px-5">
                                {/* 1. HỒ SƠ VÀ TRẠNG THÁI */}
                                <div className="flex min-w-0 items-center gap-3">
                                    <img
                                        src={imageUrl(store?.avatarUrl, "/default-avatar.png")}
                                        alt={store?.shopName || "Nhà cung cấp"}
                                        className="h-[68px] w-[68px] shrink-0 rounded-[14px] border border-[#E1E8F0] bg-[#F5EFEB] object-cover shadow-sm"
                                    />
                                    <div className="min-w-0 flex-1">
                                        <p className="truncate text-[16px] font-bold text-[#2F416D]">
                                            {store?.shopName || "Nhà cung cấp"}
                                        </p>
                                        <p className="mt-0.5 text-[11px] text-[#71839A]">
                                            {providerTypeLabel}
                                        </p>
                                        <span className={`mt-2 inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[10px] font-semibold ${!statusKnown
                                            ? "bg-[#F1F4F8] text-[#71839A]"
                                            : inactive
                                                ? "bg-amber-50 text-amber-700"
                                                : "bg-[#E7F8ED] text-[#15803D]"
                                            }`}>
                                            <span className={`h-1.5 w-1.5 rounded-full ${!statusKnown
                                                ? "bg-[#9CA9B9]"
                                                : inactive ? "bg-amber-500" : "bg-[#22C55E]"
                                                }`} />
                                            {statusLabel}
                                        </span>
                                    </div>
                                </div>

                                {/* 2. THỐNG KÊ: HIỂN THỊ ĐỦ CẢ BA MỤC */}
                                <div className="grid grid-cols-3 gap-2">
                                    <div className="flex min-w-0 flex-col items-center justify-center rounded-xl border border-[#EDF1F6] bg-[#F6F8FB] px-1 py-3 text-center">
                                        <div className="flex items-center gap-1">
                                            <Star size={13} fill="#F5B301" stroke="#F5B301" />
                                            <span className="text-[16px] font-bold tabular-nums text-[#2F416D]">{rating}</span>
                                        </div>
                                        <span className="mt-1 text-[10px] text-[#587C8D]">Đánh giá</span>
                                        <span className="mt-0.5 text-[9px] text-[#8797AA]">
                                            {reviewCount !== null ? `${reviewCount} lượt đánh giá` : "Chưa có dữ liệu"}
                                        </span>
                                    </div>
                                    <div className="flex min-w-0 flex-col items-center justify-center rounded-xl border border-[#EDF1F6] bg-[#F6F8FB] px-1 py-3 text-center">
                                        <span className="text-[16px] font-bold tabular-nums text-[#2F416D]">
                                            {completedCount !== null ? formatNumber(completedCount) : "—"}
                                        </span>
                                        <span className="mt-1 text-[10px] text-[#587C8D]">Đơn hoàn thành</span>
                                        <span className="mt-0.5 text-[9px] text-[#8797AA]">
                                            {completedCountLoading
                                                ? "Đang tải..."
                                                : completedCount !== null
                                                    ? "Đã thực hiện"
                                                    : completedCountError || "Chưa có dữ liệu"}
                                        </span>
                                    </div>
                                    <div className="flex min-w-0 flex-col items-center justify-center rounded-xl border border-[#EDF1F6] bg-[#F6F8FB] px-1 py-3 text-center">
                                        <span className="text-[16px] font-bold tabular-nums text-[#2F416D]">
                                            {formatNumber(visibleServices.length)}
                                        </span>
                                        <span className="mt-1 text-[10px] text-[#587C8D]">Dịch vụ</span>
                                        <span className="mt-0.5 text-[9px] text-[#8797AA]">Đang cung cấp</span>
                                    </div>
                                </div>

                                {completedCountError && !completedCountLoading && (
                                    <div className="flex items-center justify-between gap-2 rounded-lg border border-[#F0E0DD] bg-[#FFF9F7] px-3 py-2">
                                        <p className="text-[11px] text-[#A34032]">
                                            {completedCountError}
                                        </p>
                                        <button
                                            type="button"
                                            onClick={() => setCompletedCountRefresh((value) => value + 1)}
                                            className="shrink-0 rounded-md border border-[#EBC7C1] bg-white px-2.5 py-1 text-[10px] font-semibold text-[#A34032] transition hover:bg-[#FFF0ED]"
                                        >
                                            Thử lại
                                        </button>
                                    </div>
                                )}

                                {/* 3. ĐỊA CHỈ CỦA TỔ CHỨC */}
                                {isOrganization && (
                                    <ProviderLocationSection
                                        address={address}
                                    />
                                )}

                                {/* XÁC THỰC NHÀ CUNG CẤP BỞI OCEAN */}
                                <section className="space-y-2">

                                    <h3 className="
                                        text-[11px] font-semibold
                                        uppercase tracking-[0.06em]
                                        text-[#587C8D]
                                    ">
                                        Xác thực nhà cung cấp
                                    </h3>

                                    <div className="
                                        flex items-center gap-3
                                        rounded-xl
                                        border border-[#CDE5D7]
                                        bg-[#F0F7F3]
                                        px-3.5 py-3
                                    ">
                                        {/* Biểu tượng xác nhận phê duyệt */}
                                        <div className="
                                            flex h-11 w-11 shrink-0
                                            items-center justify-center
                                            rounded-full
                                            bg-[#DCEFE4]
                                            text-[#25865B]
                                        ">
                                            <BadgeCheck
                                                size={25}
                                                strokeWidth={1.9}
                                            />
                                        </div>

                                        {/* Thông tin xác nhận hồ sơ */}
                                        <div className="min-w-0 flex-1">
                                            <p className="
                                                text-[13px] font-bold
                                                leading-5 text-[#236C4B]
                                            ">
                                                Đã được Ocean phê duyệt
                                            </p>

                                            <p className="
                                                mt-0.5 text-[11px]
                                                leading-[17px]
                                                text-[#527665]
                                            ">
                                                Hồ sơ nhà cung cấp đã được Ocean
                                                kiểm tra và xét duyệt.
                                            </p>
                                        </div>
                                    </div>

                                </section>

                            </div>

                            {/* 5. NHẮN TIN */}
                            <div className="shrink-0 border-t border-[#E9EFF5] px-4 py-3 sm:px-5">
                                <button
                                    type="button"
                                    disabled={chatBusy}
                                    onClick={() => {
                                        setProviderInfoOpen(false);
                                        openChat();
                                    }}
                                    className="group flex h-10 w-full items-center justify-center gap-2 rounded-[10px] bg-[#2F416D] text-[12px] font-semibold text-white shadow-[0_4px_12px_rgba(47,65,109,0.18)] transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#3D578A] hover:shadow-[0_6px_15px_rgba(47,65,109,0.25)] active:translate-y-0 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-60"
                                >
                                    <MessageCircle size={16} className="transition-transform group-hover:scale-110" />
                                    Nhắn tin cho cửa hàng
                                </button>
                            </div>
                        </div>
                    </div>
                );
            })(), document.body)}
        </div>
    );
}
