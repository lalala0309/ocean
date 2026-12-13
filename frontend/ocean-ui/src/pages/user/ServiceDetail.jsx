import { parseApiDateTime, BOOKING_SCHEDULE_OFFSET, getBusinessDateParts, DISPLAY_TIME_ZONE } from "../../utils/dateTime";

import {
    ArrowLeft,
    CalendarDays,
    Check,
    ChevronLeft,
    ChevronRight,
    Clock3,
    FileText,
    Heart,
    ImageOff,
    ListOrdered,
    MapPin,
    MessageCircle,
    MessageSquare,
    ShieldCheck,
    Star,
    Store,
    ThumbsUp,
    UserRound,
    WalletCards,
    X,
} from "lucide-react";

import {
    useEffect,
    useMemo,
    useRef,
    useState,
} from "react";

import {
    useNavigate,
    useParams,
} from "react-router-dom";

import {
    getInstantAvailability,
    getProviderServiceAreas,
} from "../../api/BookingApi";

import {
    createStoreCustomerRoom,
} from "../../api/ChatApi";

import {
    addFavoriteService,
    getFavoriteServices,
    removeFavoriteService,
} from "../../api/favoriteApi";

import {
    getProviderCurrentOpenStatus,
    getPublicProviderProfile,
} from "../../api/ProviderApi";

import {
    recordServiceView,
} from "../../api/RecommendationApi";

import {
    getReviewsByServiceId,
    markReviewHelpful,
    unmarkReviewHelpful,
} from "../../api/ReviewApi";

import {
    getPackagesByService,
    getServiceById,
} from "../../api/ServiceApi";
import { useQueryClient } from "@tanstack/react-query";
import SimilarServices from "../../components/service/SimilarServices";
import { useAuth } from "../../context/AuthContext";
import { resolveApiUrl } from "../../utils/apiUrl";

// ============================================================
// STYLE CHUNG - ĐỒNG BỘ BOOKING PAGE / BOOKING HISTORY
// ============================================================

const CARD =
    "min-w-0 rounded-[17px] border border-[#DCE5F1] " +
    "bg-white shadow-[0_4px_18px_rgba(47,65,109,0.045)]";

const BUTTON_PRIMARY =
    "inline-flex min-h-10 items-center justify-center gap-2 " +
    "rounded-xl bg-[#2F416D] px-4 text-[13px] font-bold " +
    "text-white transition-colors hover:bg-[#24365C] " +
    "disabled:cursor-not-allowed disabled:bg-[#DCE2E9] " +
    "disabled:text-[#94A3B8]";

const BUTTON_OUTLINE =
    "inline-flex min-h-10 items-center justify-center gap-2 " +
    "rounded-xl border border-[#DCE5F1] bg-white px-4 " +
    "text-[13px] font-semibold text-[#2F416D] " +
    "transition-colors hover:bg-[#F4F7FC]";

// ============================================================
// HELPER
// ============================================================

const formatVND = (value) => {
    if (value == null) return "—";

    const number = Number(value);

    return Number.isFinite(number)
        ? `${number.toLocaleString("vi-VN")}đ`
        : "—";
};

const formatCount = (value) => {
    const number = Number(value ?? 0);

    if (!Number.isFinite(number)) return "0";

    if (number >= 1000000) {
        return `${Number((number / 1000000).toFixed(1))}tr`;
    }

    if (number >= 1000) {
        return `${Number((number / 1000).toFixed(1))}k`;
    }

    return number.toLocaleString("vi-VN");
};

const formatReviewDate = (value) => {
    if (!value) return "";

    const date = (parseApiDateTime(value) ?? new Date(NaN));

    if (Number.isNaN(date.getTime())) return "";

    return date.toLocaleDateString("vi-VN", { timeZone: DISPLAY_TIME_ZONE });
};

const getDiscountEndAt = (pkg) => {
    const raw =
        pkg?.discountEndAt ??
        pkg?.discountEndsAt ??
        pkg?.discountEndDate ??
        pkg?.discountEndTime ??
        pkg?.promotionEndAt ??
        pkg?.endAt;

    if (!raw) return null;

    const date = parseApiDateTime(raw, BOOKING_SCHEDULE_OFFSET);

    return date;
};

const getCountdown = (endDate, now) => {
    if (!endDate) return null;

    const diff = endDate.getTime() - now.getTime();

    if (diff <= 0) return "Đã kết thúc";

    const totalSeconds = Math.floor(diff / 1000);
    const days = Math.floor(totalSeconds / 86400);
    const hours = Math.floor((totalSeconds % 86400) / 3600);
    const minutes = Math.floor((totalSeconds % 3600) / 60);
    const seconds = totalSeconds % 60;

    const clock = [
        hours,
        minutes,
        seconds,
    ]
        .map((value) => String(value).padStart(2, "0"))
        .join(":");

    return days > 0
        ? `${days} ngày ${clock}`
        : clock;
};

const getPackagePriceInfo = (pkg, now) => {
    const originalPrice = Number(
        pkg?.originalPrice ??
        pkg?.basePrice ??
        0
    );

    const basePrice = Number(pkg?.basePrice ?? originalPrice);

    const discountedPrice = Number(
        pkg?.discountedPrice ?? basePrice
    );

    const discountEndAt = getDiscountEndAt(pkg);

    const isExpired =
        discountEndAt != null &&
        discountEndAt.getTime() <= now.getTime();

    const hasDiscount =
        Boolean(pkg?.hasDiscount) &&
        originalPrice > discountedPrice &&
        !isExpired;

    return {
        originalPrice,
        finalPrice: hasDiscount
            ? discountedPrice
            : basePrice,
        hasDiscount,
        discountEndAt,
    };
};

// ============================================================
// LOCATION
// ============================================================

// ============================================================
// COMPONENT TIÊU ĐỀ CARD
// ============================================================

function SectionTitle({ icon: Icon, children }) {
    return (
        <div className="flex items-center gap-2 border-b border-[#EDF1F6] pb-2.5">
            <Icon
                size={17}
                strokeWidth={2}
                className="shrink-0 text-[#2F416D]"
            />

            <h2 className="text-[15px] font-bold leading-[22px] text-[#203257]">
                {children}
            </h2>
        </div>
    );
}

// ============================================================
// COMPONENT TIÊU ĐỀ MỤC CON
// ============================================================

function SubTitle({ icon: Icon, children }) {
    return (
        <div className="mb-2 flex items-center gap-2">
            <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-[#EDF3F7]">
                <Icon
                    size={14}
                    strokeWidth={1.9}
                    className="text-[#587C8D]"
                />
            </span>

            <h3 className="text-[13px] font-semibold leading-[20px] text-[#2F416D]">
                {children}
            </h3>
        </div>
    );
}

// ============================================================
// RATING STARS
// ============================================================

function RatingStars({ rating = 0, size = 13 }) {
    const value = Math.max(
        0,
        Math.min(5, Number(rating) || 0)
    );

    return (
        <div className="inline-flex items-center gap-0.5">
            {[1, 2, 3, 4, 5].map((star) => (
                <Star
                    key={star}
                    size={size}
                    fill={value >= star ? "#FBBF24" : "none"}
                    className={
                        value >= star
                            ? "text-amber-400"
                            : "text-[#CBD5E1]"
                    }
                />
            ))}
        </div>
    );
}

// ============================================================
// HIỂN THỊ CÁC DÒNG NỘI DUNG
// ============================================================

function TextLines({ value, numbered = false }) {
    if (!value) return null;

    const lines = String(value)
        .split("\n")
        .map((line) => line.trim())
        .filter(Boolean);

    return (
        <div className="space-y-2 pl-4">
            {lines.map((line, index) => (
                <div
                    key={index}
                    className="flex items-start gap-2.5"
                >
                    {numbered ? (
                        <span className="mt-[2px] flex h-[19px] w-[19px] shrink-0 items-center justify-center rounded-full bg-[#587C8D] text-[11px] font-semibold leading-none text-white">
                            {index + 1}
                        </span>
                    ) : (
                        <span className="mt-[8px] h-[5px] w-[5px] shrink-0 rounded-full bg-[#587C8D]" />
                    )}

                    <p className="min-w-0 flex-1 text-[13px] font-normal leading-[22px] text-[#42526C]">
                        {line}
                    </p>
                </div>
            ))}
        </div>
    );
}


// ============================================================
// SERVICE DETAIL
// ============================================================

export default function ServiceDetail() {
    const { id } = useParams();
    const navigate = useNavigate();
    const { user, token } = useAuth();
    const queryClient = useQueryClient();
    // ========================================================
    // STATE - SERVICE
    // ========================================================

    const [serviceDetail, setServiceDetail] = useState(null);
    const [packages, setPackages] = useState([]);
    const [selectedOpt, setSelectedOpt] = useState(null);
    const [activeImg, setActiveImg] = useState("");

    // ========================================================
    // STATE - PROVIDER
    // ========================================================

    const [provider, setProvider] = useState(null);

    const [
        providerCurrentOpen,
        setProviderCurrentOpen,
    ] = useState(null);

    // ========================================================
    // STATE - KHU VỰC PHỤC VỤ THỰC TẾ
    // ========================================================

    const [providerServiceAreas, setProviderServiceAreas] = useState({
        providerId: null,
        loading: false,
        loaded: false,
        areas: [],
        error: "",
    });

    const [showAllServiceAreas, setShowAllServiceAreas] = useState(false);

    // ========================================================
    // STATE - FAVORITE
    // ========================================================

    const [isLiked, setIsLiked] = useState(false);

    const [
        favoriteSubmitting,
        setFavoriteSubmitting,
    ] = useState(false);

    // ========================================================
    // STATE - INSTANT AVAILABILITY
    // ========================================================

    const [
        instantAvailability,
        setInstantAvailability,
    ] = useState(null);

    const [
        instantAvailabilityLoading,
        setInstantAvailabilityLoading,
    ] = useState(false);

    const [
        instantBookingSubmitting,
        setInstantBookingSubmitting,
    ] = useState(false);

    // ========================================================
    // STATE - REVIEWS
    // ========================================================

    const reviewToken = token || localStorage.getItem("token");
    const reviewUserId = user?.authId || localStorage.getItem("authId");
    const reviewKey = JSON.stringify([id, reviewToken, reviewUserId]);

    const [reviewState, setReviewState] = useState(() => ({
        key: reviewKey,
        items: [],
        pending: [],
    }));
    const [activeFilter, setActiveFilter] = useState("all");
    const [currentPage, setCurrentPage] = useState(1);
    const [previewImage, setPreviewImage] = useState(null);
    const helpfulRequestsRef = useRef(new Map());

    if (reviewState.key !== reviewKey) {
        setReviewState({ key: reviewKey, items: [], pending: [] });
        setActiveFilter("all");
        setCurrentPage(1);
        setPreviewImage(null);
    }

    const reviews = reviewState.items;
    const pendingHelpful = reviewState.pending;

    // ========================================================
    // STATE - COMMON
    // ========================================================

    const [currentTime, setCurrentTime] = useState(
        () => new Date()
    );

    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    // ========================================================
    // SCROLL TO TOP
    // ========================================================

    useEffect(() => {
        window.scrollTo(0, 0);
    }, [id]);

    // ========================================================
    // DISCOUNT CLOCK
    // ========================================================

    useEffect(() => {
        const intervalId = window.setInterval(() => {
            setCurrentTime(new Date());
        }, 1000);

        return () => {
            window.clearInterval(intervalId);
        };
    }, []);

    // ========================================================
    // LOAD SERVICE / PACKAGES / PROVIDER
    // ========================================================

    useEffect(() => {
        let active = true;

        const fetchService = async () => {
            setLoading(true);
            setError("");

            setServiceDetail(null);
            setPackages([]);
            setSelectedOpt(null);
            setProvider(null);
            setActiveImg("");

            try {
                const data = await getServiceById(id);

                if (!active) return;

                setServiceDetail(data);

                if (data?.imageUrl) {
                    setActiveImg(
                        resolveApiUrl(data.imageUrl)
                    );
                }

                const packageData =
                    await getPackagesByService(id);

                if (!active) return;

                const packageList =
                    Array.isArray(packageData)
                        ? packageData
                        : [];

                setPackages(packageList);

                if (packageList.length > 0) {
                    setSelectedOpt(
                        packageList[0].packageId
                    );
                }

            // =====================================================
            // GHI NHẬN LƯỢT XEM VÀ CẬP NHẬT ĐỀ XUẤT
            // =====================================================

            const currentUserId = Number(
                user?.authId ??
                localStorage.getItem("authId")
            );

            const viewedServiceId = Number(
                data?.serviceId ?? id
            );

            if (
                token &&
                Number.isSafeInteger(currentUserId) &&
                currentUserId > 0 &&
                Number.isSafeInteger(viewedServiceId) &&
                viewedServiceId > 0
            ) {

                recordServiceView(
                    currentUserId,
                    viewedServiceId
                )
                    .then((response) => {

                        if (response?.recorded === true) {

                            void queryClient.invalidateQueries({

                                queryKey: [
                                    "personalized-recommendations",
                                    currentUserId,
                                ],
                            });
                        }
                    })
                    .catch((error) => {

                        console.error(
                            "Record service view failed:",
                            error
                        );
                    });
            }

                // Load provider.

                if (data?.providerId) {
                    try {
                        const profile =
                            await getPublicProviderProfile(
                                data.providerId
                            );

                        if (!active) return;

                        setProvider(profile);

                    } catch (providerError) {
                        console.error(
                            "Load provider failed:",
                            providerError
                        );
                    }
                }
            } catch (err) {
                console.error(
                    "Load service detail failed:",
                    err
                );

                if (active) {
                    setError(
                        "Không thể tải thông tin dịch vụ."
                    );
                }
            } finally {
                if (active) {
                    setLoading(false);
                }
            }
        };

        if (id) {
            fetchService();
        }

        return () => {
            active = false;
        };

    }, [id, user?.authId, token, queryClient]);


    // ========================================================
    // LOAD KHU VỰC PHỤC VỤ THỰC TẾ TỪ PROVIDER-SERVICE
    // ========================================================

    const serviceProviderId = Number(serviceDetail?.providerId);
    const hasServiceProvider =
        Number.isInteger(serviceProviderId) && serviceProviderId > 0;
    const areaProviderKey = hasServiceProvider ? serviceProviderId : null;
    const [previousAreaProviderKey, setPreviousAreaProviderKey] =
        useState(areaProviderKey);

    if (previousAreaProviderKey !== areaProviderKey) {
        setPreviousAreaProviderKey(areaProviderKey);
        setShowAllServiceAreas(false);
        setProviderServiceAreas({
            providerId: areaProviderKey,
            loading: hasServiceProvider,
            loaded: false,
            areas: [],
            error: "",
        });
    }

    useEffect(() => {
        if (!hasServiceProvider) return;

        const controller = new AbortController();
        let disposed = false;

        getProviderServiceAreas(
            serviceProviderId,
            controller.signal
        )
            .then((areas) => {
                if (disposed) return;

                if (!Array.isArray(areas)) {
                    throw new Error(
                        "Danh sách khu vực không hợp lệ"
                    );
                }

                setProviderServiceAreas({
                    providerId: serviceProviderId,
                    loading: false,
                    loaded: true,
                    areas: areas.filter(
                        (area) => area?.isActive === true
                    ),
                    error: "",
                });
            })
            .catch((error) => {
                if (
                    disposed ||
                    error?.code === "ERR_CANCELED"
                ) {
                    return;
                }

                console.error(
                    "Load provider service areas failed:",
                    error
                );

                setProviderServiceAreas({
                    providerId: serviceProviderId,
                    loading: false,
                    loaded: false,
                    areas: [],
                    error: "Không thể tải khu vực phục vụ.",
                });
            });

        return () => {
            disposed = true;
            controller.abort();
        };
    }, [serviceProviderId, hasServiceProvider]);

    // ========================================================
    // CHUẨN HÓA DỮ LIỆU ĐỂ HIỂN THỊ
    // ========================================================

    const serviceAreas = useMemo(() => {
        if (
            !providerServiceAreas.loaded ||
            providerServiceAreas.providerId !== serviceProviderId
        ) {
            return [];
        }

        const uniqueAreas = new Map();

        providerServiceAreas.areas.forEach((area) => {
            if (
                !area?.provinceCode ||
                !area?.communeCode
            ) {
                return;
            }

            const provinceCode = String(area.provinceCode);
            const communeCode = String(area.communeCode);

            const key = `${provinceCode}-${communeCode}`;

            if (uniqueAreas.has(key)) return;

            uniqueAreas.set(key, {
                key,
                provinceCode,
                communeCode,
                provinceName:
                    area.provinceName ||
                    "Tỉnh/thành chưa xác định",
                communeName:
                    area.communeName ||
                    "Phường/xã chưa xác định",
            });
        });

        return Array.from(uniqueAreas.values()).sort(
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
    }, [providerServiceAreas, serviceProviderId]);

    // Mặc định hiển thị tối đa 6 khu vực.
    const SERVICE_AREA_PREVIEW_LIMIT = 6;

    const visibleServiceAreas = showAllServiceAreas
        ? serviceAreas
        : serviceAreas.slice(
            0,
            SERVICE_AREA_PREVIEW_LIMIT
        );

    const remainingServiceAreas = Math.max(
        0,
        serviceAreas.length - SERVICE_AREA_PREVIEW_LIMIT
    );

    // ========================================================
    // PROVIDER CURRENT OPEN
    // ========================================================

    const organizationUserId =
        provider?.providerType === "ORGANIZATION"
            ? provider?.userId || null
            : null;
    const [previousOrganizationUserId, setPreviousOrganizationUserId] =
        useState(organizationUserId);

    if (previousOrganizationUserId !== organizationUserId) {
        setPreviousOrganizationUserId(organizationUserId);
        setProviderCurrentOpen(null);
    }

    useEffect(() => {
        if (!organizationUserId) return;

        let active = true;

        const refresh = async () => {
            try {
                const data =
                    await getProviderCurrentOpenStatus(
                        organizationUserId
                    );

                if (active) {
                    setProviderCurrentOpen(
                        data === true ||
                        data === "true"
                    );
                }
            } catch (err) {
                console.error(
                    "Provider current open failed:",
                    err
                );

                if (active) {
                    setProviderCurrentOpen(null);
                }
            }
        };

        refresh();

        const timer = window.setInterval(
            refresh,
            30000
        );

        return () => {
            active = false;
            window.clearInterval(timer);
        };
    }, [organizationUserId]);

    // ========================================================
    // FAVORITE STATUS
    // ========================================================

    useEffect(() => {
        let active = true;

        const loadFavorite = async () => {
            try {
                const data = await getFavoriteServices();

                if (!active) return;

                setIsLiked(
                    Array.isArray(data) &&
                    data.some(
                        (item) =>
                            Number(item.serviceId) ===
                            Number(id)
                    )
                );
            } catch (err) {
                console.error(
                    "Load favorite failed:",
                    err
                );
            }
        };

        if (id) {
            loadFavorite();
        }

        return () => {
            active = false;
        };
    }, [id]);

    // ========================================================
    // LOAD REVIEWS
    // ========================================================

    useEffect(() => {
        let active = true;
        const requests = helpfulRequestsRef.current;

        if (id) {
            getReviewsByServiceId(reviewToken, id, reviewUserId)
                .then((data) => {
                    if (!active) return;
                    setReviewState((previous) =>
                        previous.key === reviewKey
                            ? { ...previous, items: Array.isArray(data) ? data : [] }
                            : previous
                    );
                })
                .catch((err) => {
                    if (!active) return;
                    console.error("Load reviews failed:", err);
                    setReviewState((previous) =>
                        previous.key === reviewKey
                            ? { ...previous, items: [] }
                            : previous
                    );
                });
        }

        return () => {
            active = false;
            requests.clear();
        };
    }, [id, reviewToken, reviewUserId, reviewKey]);

    // ========================================================
    // SELECTED PACKAGE
    // ========================================================

    const selectedPackage = useMemo(
        () =>
            packages.find(
                (pkg) =>
                    Number(pkg.packageId) ===
                    Number(selectedOpt)
            ),
        [packages, selectedOpt]
    );

    const selectedInstantDuration = Number(
        selectedPackage?.durationMinutes
    );

    const selectedPriceInfo = getPackagePriceInfo(
        selectedPackage,
        currentTime
    );

    const {
        originalPrice,
        finalPrice,
        hasDiscount,
        discountEndAt,
    } = selectedPriceInfo;

    const ratingAvg = Number(
        serviceDetail?.ratingAvg ?? 0
    );

    const ratingCount = Number(
        serviceDetail?.ratingCount ?? 0
    );

    const bookingCount = Number(
        serviceDetail?.bookingCount ?? 0
    );

    // ========================================================
    // INSTANT AVAILABILITY
    // ========================================================

    const isIndividualProvider =
        String(
            provider?.providerType || ""
        ).toUpperCase() === "INDIVIDUAL";

    const instantProviderId = serviceDetail?.providerId;
    const canCheckInstantAvailability =
        Boolean(instantProviderId) &&
        isIndividualProvider &&
        Number.isInteger(selectedInstantDuration) &&
        selectedInstantDuration > 0;
    const instantAvailabilityKey = canCheckInstantAvailability
        ? JSON.stringify([instantProviderId, selectedInstantDuration])
        : null;
    const [previousInstantAvailabilityKey, setPreviousInstantAvailabilityKey] =
        useState(instantAvailabilityKey);

    if (previousInstantAvailabilityKey !== instantAvailabilityKey) {
        setPreviousInstantAvailabilityKey(instantAvailabilityKey);
        setInstantAvailability(null);
        setInstantAvailabilityLoading(canCheckInstantAvailability);
    }

    useEffect(() => {
        if (!canCheckInstantAvailability) return;

        let active = true;
        let requestVersion = 0;

        const refreshAvailability = async () => {
            const requestId = ++requestVersion;

            try {
                const response =
                    await getInstantAvailability(
                        instantProviderId,
                        selectedInstantDuration
                    );

                if (
                    !active ||
                    requestId !== requestVersion
                ) {
                    return;
                }

                setInstantAvailability({
                    ...response,
                    available:
                        response?.available === true,
                    durationMinutes:
                        selectedInstantDuration,
                });
            } catch (err) {
                if (
                    !active ||
                    requestId !== requestVersion
                ) {
                    return;
                }

                console.error(
                    "Instant availability error:",
                    err
                );

                setInstantAvailability({
                    available: false,
                    durationMinutes:
                        selectedInstantDuration,
                    reason:
                        "Không thể kiểm tra khả dụng. Vui lòng thử lại.",
                });
            } finally {
                if (
                    active &&
                    requestId === requestVersion
                ) {
                    setInstantAvailabilityLoading(
                        false
                    );
                }
            }
        };

        refreshAvailability();

        const timer = window.setInterval(
            refreshAvailability,
            15000
        );

        window.addEventListener(
            "focus",
            refreshAvailability
        );

        return () => {
            active = false;
            requestVersion++;

            window.clearInterval(timer);

            window.removeEventListener(
                "focus",
                refreshAvailability
            );
        };
    }, [
        instantProviderId,
        canCheckInstantAvailability,
        selectedInstantDuration,
    ]);

    // ========================================================
    // PROVIDER STATUS
    // ========================================================

    const isProviderSuspended =
        String(
            provider?.status || ""
        ).toUpperCase() === "SUSPENDED";

    const isProviderClosed =
        provider?.providerType === "ORGANIZATION"
            ? providerCurrentOpen === false
            : provider?.isOpen === false;

    const isInstantAvailabilityBlocked =
        isIndividualProvider &&
        (
            instantAvailabilityLoading ||
            !Number.isInteger(
                selectedInstantDuration
            ) ||
            selectedInstantDuration <= 0 ||
            instantAvailability?.available !== true ||
            instantAvailability?.durationMinutes !==
            selectedInstantDuration
        );

    const isInstantBookingDisabled =
        isProviderSuspended ||
        !serviceDetail?.serviceId ||
        !selectedPackage?.packageId ||
        (
            Boolean(serviceDetail?.providerId) &&
            !provider
        ) ||
        isInstantAvailabilityBlocked ||
        instantBookingSubmitting;

    // ========================================================
    // BOOKING DATA - GIỮ NGUYÊN DỮ LIỆU ĐIỀU HƯỚNG
    // ========================================================

    const bookingData = {
        serviceId: serviceDetail?.serviceId,
        serviceName: serviceDetail?.name,
        serviceImage: activeImg,

        providerId: serviceDetail?.providerId,
        providerName: provider?.shopName,
        providerType: provider?.providerType,
        providerUserId: provider?.userId,

        providerStatus: provider?.status,
        isOpen: provider?.isOpen,

        packageId: selectedPackage?.packageId,
        packageName: selectedPackage?.name,
        packageDescription:
            selectedPackage?.description,

        packagePrice: originalPrice,
        finalPrice,

        hasDiscount,

        discountScope: hasDiscount
            ? selectedPackage?.discountScope ?? null
            : null,

        discountType: hasDiscount
            ? selectedPackage?.discountType ?? null
            : null,

        discountValue: hasDiscount
            ? Number(
                selectedPackage?.discountValue ?? 0
            )
            : 0,

        discountAmount: hasDiscount
            ? Number(
                selectedPackage?.discountAmount ??
                originalPrice - finalPrice
            )
            : 0,

        serviceCategoryName:
            serviceDetail?.categoryName ??
            serviceDetail?.name ??
            "Dịch vụ",

        durationMinutes:
            selectedPackage?.durationMinutes,
    };

    // ========================================================
    // HANDLE BOOKING
    // ========================================================

    const handleBookInstant = async () => {
        if (isInstantBookingDisabled) return;

        try {
            setInstantBookingSubmitting(true);

            // Provider cá nhân kiểm tra lại lịch bận.

            if (isIndividualProvider) {
                const latest =
                    await getInstantAvailability(
                        serviceDetail.providerId,
                        selectedInstantDuration
                    );

                if (latest?.available !== true) {
                    setInstantAvailability({
                        available: false,
                        durationMinutes:
                            selectedInstantDuration,
                        reason:
                            latest?.reason ||
                            "Nhà cung cấp hiện không thể nhận đơn Đặt ngay.",
                    });

                    return;
                }

                setInstantAvailability({
                    ...latest,
                    durationMinutes:
                        selectedInstantDuration,
                });
            }

            // Provider tổ chức ngoài giờ chuyển sang
            // hình thức Đặt lịch trước trên BookingPage.

            navigate(
                `/user/booking/${serviceDetail.serviceId}`,
                {
                    state: {
                        ...bookingData,
                        initialBookingType:
                            isProviderClosed
                                ? "SCHEDULED"
                                : "INSTANT",
                    },
                }
            );
        } catch (err) {
            console.error(
                "Booking availability error:",
                err
            );

            if (isIndividualProvider) {
                setInstantAvailability({
                    available: false,
                    durationMinutes:
                        selectedInstantDuration,
                    reason:
                        "Không thể kiểm tra trạng thái nhà cung cấp.",
                });
            }
        } finally {
            setInstantBookingSubmitting(false);
        }
    };

    // ========================================================
    // HANDLE FAVORITE
    // ========================================================


    const handleToggleFavorite = async () => {

        if (favoriteSubmitting) return;

        try {

            setFavoriteSubmitting(true);

            // Thêm hoặc bỏ yêu thích dịch vụ.
            if (isLiked) {

                await removeFavoriteService(id);

                setIsLiked(false);

            } else {

                await addFavoriteService(id);

                setIsLiked(true);
            }

            // Lấy ID khách hàng hiện tại.
            const currentUserId = Number(
                user?.authId ??
                localStorage.getItem("authId")
            );

            // Làm mới dữ liệu đề xuất cá nhân hóa.
            if (
                token &&
                Number.isSafeInteger(currentUserId) &&
                currentUserId > 0
            ) {

                void queryClient.invalidateQueries({

                    queryKey: [
                        "personalized-recommendations",
                        currentUserId,
                    ],
                });
            }

        } catch (err) {

            console.error(
                "Toggle favorite failed:",
                err
            );

        } finally {

            setFavoriteSubmitting(false);
        }
    };


    // ========================================================
    // HANDLE CHAT
    // ========================================================

    const handleChatNow = async () => {
        if (!user?.authId || !token) {
            navigate("/login");
            return;
        }

        if (!serviceDetail?.providerId) {
            alert("Không tìm thấy nhà cung cấp.");
            return;
        }

        try {
            const response =
                await createStoreCustomerRoom(
                    token,
                    {
                        providerId:
                            serviceDetail.providerId,
                        customerId: user.authId,
                    }
                );

            navigate("/user/chat", {
                state: {
                    openedRoomId:
                        response.data.roomId,
                },
            });
        } catch (err) {
            console.error(
                "Open chat failed:",
                err
            );

            alert(
                "Không thể mở cuộc trò chuyện."
            );
        }
    };

    // ========================================================
    // HANDLE REVIEW HELPFUL
    // ========================================================

    const handleToggleReviewHelpful = async (review) => {
        const requests = helpfulRequestsRef.current;
        const requestKey = JSON.stringify([reviewKey, review.reviewId]);
        if (requests.has(requestKey)) return;

        const request = {};
        requests.set(requestKey, request);
        setReviewState((previous) => previous.key === reviewKey
            ? { ...previous, pending: [...previous.pending, review.reviewId] }
            : previous);

        try {
            const updated = review.helpfulByCurrentUser
                ? await unmarkReviewHelpful(reviewToken, review.reviewId, reviewUserId)
                : await markReviewHelpful(reviewToken, review.reviewId, reviewUserId);

            if (requests.get(requestKey) !== request) return;

            setReviewState((previous) => previous.key === reviewKey
                ? {
                    ...previous,
                    items: previous.items.map((item) =>
                        item.reviewId === updated.reviewId ? updated : item
                    ),
                }
                : previous);
        } catch (err) {
            if (requests.get(requestKey) !== request) return;
            console.error("Toggle review helpful failed:", err);
            alert(err?.response?.data?.message || "Không thể thao tác đánh giá này.");
        } finally {
            if (requests.get(requestKey) === request) {
                requests.delete(requestKey);
                setReviewState((previous) => previous.key === reviewKey
                    ? { ...previous, pending: previous.pending.filter((value) => value !== review.reviewId) }
                    : previous);
            }
        }
    };

    // ========================================================
    // REVIEW FILTER
    // ========================================================

    const {
        reviewRatingCounts,
        reviewsWithImageCount,
        reviewsWithContentCount,
    } = useMemo(() => {
        const counts = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
        let images = 0;
        let content = 0;

        for (const review of reviews) {
            const star = Number(review.rating);
            if (counts[star] !== undefined) counts[star]++;
            if (Array.isArray(review.imageUrls) && review.imageUrls.length > 0) images++;
            if (typeof review.comment === "string" && review.comment.trim().length > 0) content++;
        }

        return {
            reviewRatingCounts: counts,
            reviewsWithImageCount: images,
            reviewsWithContentCount: content,
        };
    }, [reviews]);

    const filteredReviews = useMemo(() => {
        if (activeFilter.endsWith("star")) {
            const star = Number(activeFilter.replace("star", ""));
            return reviews.filter((review) => Number(review.rating) === star);
        }
        if (activeFilter === "hasImage") {
            return reviews.filter((review) => Array.isArray(review.imageUrls) && review.imageUrls.length > 0);
        }
        if (activeFilter === "hasContent") {
            return reviews.filter((review) => Boolean(review.comment?.trim()));
        }
        return reviews;
    }, [reviews, activeFilter]);

    const reviewsPerPage = 3;
    const totalPages = Math.max(1, Math.ceil(filteredReviews.length / reviewsPerPage));
    if (currentPage > totalPages) {
        setCurrentPage(totalPages);
    }
    const currentReviews = useMemo(() =>
        filteredReviews.slice((currentPage - 1) * reviewsPerPage, currentPage * reviewsPerPage),
        [filteredReviews, currentPage]
    );

    const handleFilterChange = (
        filter
    ) => {
        setActiveFilter(filter);
        setCurrentPage(1);
    };

    // ========================================================
    // PROVIDER STATISTICS
    // ========================================================

    const providerRating =
        Number(provider?.ratingAvg ?? 0);

    const providerBookingCount =
        Number(provider?.bookingCount ?? 0);

    const providerJoinedDate =
        provider?.createdAt ??
        provider?.joinedAt ??
        null;

    const providerMonths = useMemo(() => {
        if (!providerJoinedDate) return null;

        const joined = getBusinessDateParts(providerJoinedDate);
        if (!joined) return null;
        const now = getBusinessDateParts();
        const months = (Number(now.year) - Number(joined.year)) * 12 + Number(now.month) - Number(joined.month);
        return Math.max(0, months);
    }, [providerJoinedDate]);

    const providerDurationText =
        providerMonths == null
            ? "—"
            : providerMonths >= 12
                ? `${Math.floor(
                    providerMonths / 12
                )} năm`
                : `${providerMonths} tháng`;

    // ========================================================
    // SERVICE IMAGES
    // ========================================================

    const imageList = [
        serviceDetail?.imageUrl,
        ...(serviceDetail?.images || []).map(
            (item) => item.imageUrl
        ),
    ]
        .filter(Boolean)
        .map((url) =>
            resolveApiUrl(url)
        )
        .filter(
            (url, index, array) =>
                array.indexOf(url) === index
        );

    // ========================================================
    // LOADING
    // ========================================================

    if (loading) {
        return (
            <div className="flex min-h-screen items-center justify-center bg-[#F5F8FC] font-sans text-[13px] text-[#71829E]">
                Đang tải thông tin dịch vụ...
            </div>
        );
    }

    if (
        error ||
        !serviceDetail
    ) {
        return (
            <div className="flex min-h-screen flex-col items-center justify-center gap-3 bg-[#F5F8FC] font-sans">
                <p className="text-[14px] text-rose-600">
                    {error ||
                        "Không tìm thấy dịch vụ."}
                </p>

                <button
                    type="button"
                    onClick={() =>
                        navigate(-1)
                    }
                    className={BUTTON_PRIMARY}
                >
                    Quay lại
                </button>
            </div>
        );
    }

    // ========================================================
    // RENDER
    // ========================================================

    return (
        <div className="service-detail-page min-h-screen bg-[#F5F8FC] pb-[160px] font-sans text-[#2F416D]">

            {/* ===============================================
                HEADER - GIỐNG BOOKING PAGE
            =============================================== */}

            <div className="mx-auto flex max-w-[1300px] items-center gap-3 px-3 py-3 sm:px-4">

                <button
                    type="button"
                    onClick={() =>
                        navigate(-1)
                    }
                    aria-label="Quay lại"
                    className="
                        flex h-9 w-9 shrink-0
                        items-center justify-center
                        rounded-xl
                        border border-[#E0E8F3]
                        bg-white
                        text-[#2F416D]
                        shadow-sm
                        transition
                        hover:bg-[#EDF3FB]
                    "
                >
                    <ArrowLeft
                        size={17}
                    />
                </button>

                <h1 className="text-[18px] font-bold tracking-tight text-[#203257]">
                    Chi tiết dịch vụ
                </h1>

            </div>

            <main className="mx-auto max-w-[1300px] space-y-2 px-3 sm:px-4">

                {/* ===========================================
                    KHỐI 1 - THÔNG TIN DỊCH VỤ
                =========================================== */}

                <section className={`${CARD} p-3.5 sm:p-4`}>

                    <div className="grid grid-cols-1 gap-5 lg:grid-cols-[380px_minmax(0,1fr)] xl:grid-cols-[420px_minmax(0,1fr)]">

                        {/* HÌNH ẢNH DỊCH VỤ */}

                        <div className="min-w-0">

                            <div className="aspect-[5/4] w-full overflow-hidden rounded-xl border border-[#E4EAF2] bg-[#F1F5F9]">

                                {activeImg ? (
                                    <img
                                        src={activeImg}
                                        alt={
                                            serviceDetail.name
                                        }
                                        className="h-full w-full object-cover"
                                    />
                                ) : (
                                    <div className="flex h-full items-center justify-center">
                                        <ImageOff
                                            size={28}
                                            className="text-[#94A3B8]"
                                        />
                                    </div>
                                )}

                            </div>

                            {/* DANH SÁCH ẢNH PHỤ */}

                            {imageList.length > 1 && (
                                <div className="mt-2.5 flex gap-2 overflow-x-auto pb-1">

                                    {imageList.map(
                                        (
                                            imageUrl,
                                            index
                                        ) => (
                                            <button
                                                key={`${imageUrl}-${index}`}
                                                type="button"
                                                onClick={() =>
                                                    setActiveImg(
                                                        imageUrl
                                                    )
                                                }
                                                className={`
                                                    h-[74px] w-[74px]
                                                    shrink-0
                                                    overflow-hidden
                                                    rounded-lg border-2
                                                    transition
                                                    ${activeImg === imageUrl
                                                        ? "border-[#587C8D]"
                                                        : "border-transparent hover:border-[#CBD9E6]"
                                                    }
                                                `}
                                            >
                                                <img
                                                    src={
                                                        imageUrl
                                                    }
                                                    alt={`Ảnh dịch vụ ${index +
                                                        1
                                                        }`}
                                                    className="h-full w-full object-cover"
                                                />
                                            </button>
                                        )
                                    )}

                                </div>
                            )}

                        </div>

                        {/* THÔNG TIN BÊN PHẢI */}

                        <div className="flex min-w-0 flex-col">

                            {/* TÊN DỊCH VỤ */}

                            <h2 className="text-[21px] font-bold leading-[29px] tracking-tight text-[#203257]">
                                {serviceDetail.name}
                            </h2>

                            {/* ĐÁNH GIÁ VÀ LƯỢT ĐẶT */}

                            <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[12px]">

                                <span className="flex items-center gap-1.5">

                                    <Star
                                        size={13}
                                        fill="#FBBF24"
                                        className="text-amber-400"
                                    />

                                    <span className="font-semibold">
                                        {ratingAvg.toFixed(1)}
                                    </span>

                                    <span className="text-[#71829E]">
                                        ({formatCount(
                                            ratingCount
                                        )} đánh giá)
                                    </span>

                                </span>

                                <span className="text-[#CBD5E1]">
                                    |
                                </span>

                                <span className="text-[#71829E]">

                                    <strong className="font-semibold text-[#203257]">
                                        {formatCount(
                                            bookingCount
                                        )}
                                    </strong>

                                    {" "}lượt đã đặt

                                </span>

                            </div>

                            {/* GIÁ */}

                            <div className="mt-3 flex flex-wrap items-center gap-2.5">

                                <span className="text-[24px] font-bold tracking-tight text-[#EF3340]">
                                    {formatVND(
                                        finalPrice
                                    )}
                                </span>

                                {hasDiscount && (
                                    <>
                                        <span className="text-[13px] text-[#94A3B8] line-through">
                                            {formatVND(
                                                originalPrice
                                            )}
                                        </span>

                                        <span className="rounded-md bg-rose-50 px-2 py-1 text-[12px] font-bold text-rose-600">
                                            {selectedPackage?.discountType ===
                                                "PERCENT"
                                                ? `-${selectedPackage.discountValue}%`
                                                : `-${formatVND(
                                                    selectedPackage?.discountAmount ??
                                                    originalPrice -
                                                    finalPrice
                                                )}`}
                                        </span>
                                    </>
                                )}

                            </div>

                            {/* =====================================================
                                KHU VỰC HỖ TRỢ - DỮ LIỆU THẬT
                            ===================================================== */}

                            <div className="mt-3 min-w-0">
                                <div className="mb-2 flex items-center gap-1.5">
                                    <MapPin
                                        size={14}
                                        className="shrink-0 text-[#587C8D]"
                                    />

                                    <span className="text-[12px] font-medium text-[#71829E]">
                                        Khu vực hỗ trợ:
                                    </span>

                                    {providerServiceAreas.loaded &&
                                        providerServiceAreas.providerId === serviceProviderId &&
                                        serviceAreas.length > 0 && (
                                            <span className="text-[11px] text-[#94A3B8]">
                                                ({serviceAreas.length} xã/phường)
                                            </span>
                                        )}
                                </div>

                                {providerServiceAreas.loading ? (
                                    <p className="pl-5 text-[12px] text-[#8292AB]">
                                        Đang tải khu vực hỗ trợ...
                                    </p>
                                ) : providerServiceAreas.error ? (
                                    <p className="pl-5 text-[12px] text-rose-600">
                                        {providerServiceAreas.error}
                                    </p>
                                ) : serviceAreas.length === 0 ? (
                                    <p className="pl-5 text-[12px] text-[#8292AB]">
                                        Chưa có thông tin khu vực phục vụ.
                                    </p>
                                ) : (
                                    <div className="pl-5">
                                        <div className="flex flex-wrap gap-1.5">
                                            {visibleServiceAreas.map((area) => (
                                                <span
                                                    key={area.key}
                                                    title={`${area.communeName}, ${area.provinceName}`}
                                                    className="
                                                        inline-flex max-w-full items-center
                                                        rounded-md border border-[#DCE5F1]
                                                        bg-[#F5F9FD] px-2.5 py-1
                                                        text-[11px] font-medium
                                                        leading-[18px] text-[#2F416D]
                                                    "
                                                >
                                                    {area.communeName}, {area.provinceName}
                                                </span>
                                            ))}
                                        </div>

                                        {serviceAreas.length > SERVICE_AREA_PREVIEW_LIMIT && (
                                            <button
                                                type="button"
                                                onClick={() =>
                                                    setShowAllServiceAreas(
                                                        (previous) => !previous
                                                    )
                                                }
                                                aria-expanded={showAllServiceAreas}
                                                className="
                                                    mt-2 inline-flex items-center gap-1
                                                    text-[12px] font-semibold
                                                    text-[#587C8D] transition-colors
                                                    hover:text-[#2F416D]
                                                "
                                            >
                                                {showAllServiceAreas
                                                    ? "Thu gọn"
                                                    : `Xem thêm ${remainingServiceAreas} khu vực`}

                                                <ChevronRight
                                                    size={14}
                                                    className={`transition-transform ${showAllServiceAreas
                                                        ? "-rotate-90"
                                                        : "rotate-90"
                                                        }`}
                                                />
                                            </button>
                                        )}
                                    </div>
                                )}
                            </div>


                            {/* ĐẾM NGƯỢC ƯU ĐÃI */}

                            {hasDiscount &&
                                discountEndAt && (
                                    <div className="mt-3 flex flex-wrap items-center gap-2 rounded-lg bg-rose-50 px-3 py-2 text-[12px] text-rose-700">

                                        <Clock3
                                            size={14}
                                        />

                                        <span>
                                            Ưu đãi còn:
                                        </span>

                                        <strong className="font-bold tabular-nums">
                                            {getCountdown(
                                                discountEndAt,
                                                currentTime
                                            )}
                                        </strong>

                                    </div>
                                )}

                            <div className="my-3 border-t border-[#EDF1F6]" />

                            {/* ===================================
                                CHỌN GÓI DỊCH VỤ
                            =================================== */}

                            <div>

                                <h3 className="mb-2.5 text-[14px] font-semibold leading-[21px] text-[#203257]">
                                    Chọn gói dịch vụ
                                </h3>

                                <div className="space-y-1.5">

                                    {packages.map(
                                        (pkg) => {
                                            const selected =
                                                Number(
                                                    selectedOpt
                                                ) ===
                                                Number(
                                                    pkg.packageId
                                                );

                                            const pkgPrice =
                                                getPackagePriceInfo(
                                                    pkg,
                                                    currentTime
                                                );

                                            return (
                                                <button
                                                    key={
                                                        pkg.packageId
                                                    }
                                                    type="button"
                                                    aria-pressed={
                                                        selected
                                                    }
                                                    onClick={() =>
                                                        setSelectedOpt(
                                                            pkg.packageId
                                                        )
                                                    }
                                                    className={`
                                                        flex w-full min-w-0
                                                        items-center gap-3
                                                        rounded-xl border
                                                        px-3 py-3
                                                        text-left transition
                                                        ${selected
                                                            ? "border-[#587C8D] bg-[#EDF5F9]"
                                                            : "border-[#DCE5F1] bg-white hover:border-[#A7B9CD]"
                                                        }
                                                    `}
                                                >

                                                    {/* RADIO */}

                                                    <span
                                                        className={`
                                                            flex h-5 w-5 shrink-0
                                                            items-center justify-center
                                                            rounded-full border
                                                            ${selected
                                                                ? "border-[#587C8D] bg-[#587C8D] text-white"
                                                                : "border-[#CBD5E1] bg-white"
                                                            }
                                                        `}
                                                    >
                                                        {selected && (
                                                            <Check
                                                                size={12}
                                                                strokeWidth={
                                                                    3
                                                                }
                                                            />
                                                        )}
                                                    </span>

                                                    {/* THÔNG TIN GÓI */}

                                                    <div className="min-w-0 flex-1">

                                                        <p className="text-[14px] font-semibold leading-[21px] text-[#203257]">
                                                            {pkg.name}
                                                        </p>

                                                        {pkg.description && (
                                                            <p className="mt-0.5 text-[12px] font-normal leading-[19px] text-[#71829E]">
                                                                {
                                                                    pkg.description
                                                                }
                                                            </p>
                                                        )}

                                                        <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] leading-[17px] text-[#71829E]">

                                                            <span className="flex items-center gap-1">

                                                                <Star
                                                                    size={11}
                                                                    fill="#FBBF24"
                                                                    className="text-amber-400"
                                                                />

                                                                {Number(
                                                                    pkg.ratingAvg ??
                                                                    0
                                                                ).toFixed(
                                                                    1
                                                                )}

                                                            </span>

                                                            <span>
                                                                {formatCount(
                                                                    pkg.ratingCount
                                                                )}{" "}
                                                                đánh giá
                                                            </span>

                                                            <span>
                                                                {formatCount(
                                                                    pkg.bookingCount
                                                                )}{" "}
                                                                lượt đặt
                                                            </span>

                                                        </div>

                                                    </div>

                                                    {/* THỜI LƯỢNG */}

                                                    <div className="hidden shrink-0 items-center gap-1 border-l border-[#DCE5F1] pl-3 text-[12px] text-[#71829E] sm:flex">

                                                        <Clock3
                                                            size={13}
                                                        />

                                                        <span>
                                                            {pkg.durationMinutes}{" "}
                                                            phút
                                                        </span>

                                                    </div>

                                                    {/* GIÁ GÓI */}

                                                    <div className="shrink-0 pl-1 text-right">

                                                        {pkgPrice.hasDiscount && (
                                                            <p className="text-[12px] text-[#94A3B8] line-through">
                                                                {formatVND(
                                                                    pkgPrice.originalPrice
                                                                )}
                                                            </p>
                                                        )}

                                                        <p className="whitespace-nowrap text-[15px] font-bold tabular-nums text-[#EF3340]">
                                                            {formatVND(
                                                                pkgPrice.finalPrice
                                                            )}
                                                        </p>

                                                    </div>

                                                </button>
                                            );
                                        }
                                    )}

                                    {packages.length === 0 && (
                                        <div className="rounded-xl border border-dashed border-[#DCE5F1] px-3 py-5 text-center text-[13px] text-[#8292AB]">
                                            Dịch vụ chưa có gói khả dụng.
                                        </div>
                                    )}

                                </div>

                            </div>

                            {/* ===================================
                                THANH TOÁN VÀ NÚT
                            =================================== */}

                            <div className="mt-3 flex flex-col gap-3 border-t border-[#EDF1F6] pt-3 sm:flex-row sm:items-center sm:justify-between">

                                {/* TỔNG TIỀN */}

                                <div className="flex shrink-0 items-center gap-2.5">

                                    <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#EDF3FB]">

                                        <WalletCards
                                            size={18}
                                            className="text-[#587C8D]"
                                        />

                                    </div>

                                    <div>

                                        <p className="text-[12px] font-medium text-[#71829E]">
                                            Tổng thanh toán
                                        </p>

                                        <p className="text-[18px] font-bold leading-6 text-[#EF3340]">
                                            {formatVND(
                                                finalPrice
                                            )}
                                        </p>

                                    </div>

                                </div>

                                {/* NÚT THAO TÁC */}

                                <div className="flex flex-wrap items-center gap-2">

                                    <button
                                        type="button"
                                        onClick={
                                            handleToggleFavorite
                                        }
                                        disabled={
                                            favoriteSubmitting
                                        }
                                        className={`${BUTTON_OUTLINE} flex-1 sm:flex-none`}
                                    >

                                        <Heart
                                            size={15}
                                            fill={
                                                isLiked
                                                    ? "#EF4444"
                                                    : "none"
                                            }
                                            className={
                                                isLiked
                                                    ? "text-rose-500"
                                                    : "text-[#587C8D]"
                                            }
                                        />

                                        {isLiked
                                            ? "Đã yêu thích"
                                            : "Thêm yêu thích"}

                                    </button>

                                    <button
                                        type="button"
                                        onClick={
                                            handleBookInstant
                                        }
                                        disabled={
                                            isInstantBookingDisabled
                                        }
                                        className={`${BUTTON_PRIMARY} flex-1 sm:min-w-[155px] sm:flex-none`}
                                    >

                                        <CalendarDays
                                            size={15}
                                        />

                                        {isProviderSuspended
                                            ? "Tạm ngừng hoạt động"
                                            : instantBookingSubmitting ||
                                                (
                                                    isIndividualProvider &&
                                                    instantAvailabilityLoading
                                                )
                                                ? "Đang kiểm tra..."
                                                : "Đặt lịch ngay"}

                                    </button>

                                </div>

                            </div>

                            {/* LÝ DO KHÔNG KHẢ DỤNG */}

                            {isIndividualProvider &&
                                instantAvailability?.available ===
                                false &&
                                !isProviderSuspended && (
                                    <p
                                        role="status"
                                        className="mt-2 text-right text-[12px] leading-[18px] text-amber-700"
                                    >
                                        {instantAvailability.reason ||
                                            "Nhà cung cấp hiện đang bận."}
                                    </p>
                                )}

                        </div>

                    </div>

                </section>

                {/* ===========================================
                    KHỐI 2 - MÔ TẢ / ĐÁNH GIÁ / PROVIDER
                =========================================== */}

                <div className="grid grid-cols-1 items-start gap-2 lg:grid-cols-[minmax(0,1.65fr)_minmax(0,1fr)]">

                    {/* CỘT TRÁI */}

                    <div className="min-w-0 space-y-2">

                        {/* ===================================
                            MÔ TẢ DỊCH VỤ
                        =================================== */}

                        <section className={`${CARD} p-3.5 sm:p-4`}>

                            <SectionTitle
                                icon={FileText}
                            >
                                Mô tả chi tiết dịch vụ
                            </SectionTitle>

                            <div className="mt-3 space-y-3">

                                {/* MÔ TẢ CHÍNH */}

                                {serviceDetail.description && (
                                    <p className="whitespace-pre-line text-[13px] font-normal leading-[20px] text-[#42526C]">
                                        {
                                            serviceDetail.description
                                        }
                                    </p>
                                )}

                                {/* ============================================
                                    QUY TRÌNH THỰC HIỆN
                                ============================================ */}

                                {serviceDetail.steps && (
                                    <div className="min-w-0">
                                        <SubTitle icon={ListOrdered}>
                                            Quy trình thực hiện
                                        </SubTitle>

                                        <TextLines
                                            value={serviceDetail.steps}
                                            numbered
                                        />
                                    </div>
                                )}

                                {/* ============================================
                                    CHÍNH SÁCH BẢO HÀNH DỊCH VỤ
                                ============================================ */}

                                {serviceDetail.policy && (
                                    <div className="min-w-0">
                                        <SubTitle icon={ShieldCheck}>
                                            Chính sách bảo hành dịch vụ
                                        </SubTitle>

                                        <TextLines
                                            value={serviceDetail.policy}
                                        />
                                    </div>
                                )}

                                {/* ============================================
                                    ĐIỀU KIỆN ÁP DỤNG
                                ============================================ */}

                                {serviceDetail.condition && (
                                    <div className="min-w-0">
                                        <SubTitle icon={CalendarDays}>
                                            Điều kiện áp dụng
                                        </SubTitle>

                                        <TextLines
                                            value={serviceDetail.condition}
                                        />
                                    </div>
                                )}

                                {/* ============================================
                                    LƯU Ý KHI SỬ DỤNG DỊCH VỤ
                                ============================================ */}
                                {serviceDetail.notes && (
                                    <div className="rounded-xl bg-[#FFF8F2] px-3.5 py-3">
                                        <div className="mb-2 flex items-center gap-2">
                                            <span className="flex h-6 w-6 items-center justify-center rounded-md bg-[#FFEDD9]">
                                                <FileText
                                                    size={14}
                                                    className="text-[#D97706]"
                                                />
                                            </span>

                                            <h3 className="text-[13px] font-semibold leading-[20px] text-[#C65D22]">
                                                Lưu ý khi sử dụng dịch vụ
                                            </h3>
                                        </div>

                                        <TextLines value={serviceDetail.notes} />
                                    </div>
                                )}

                            </div>

                        </section>

                        {/* ===================================
                            ĐÁNH GIÁ KHÁCH HÀNG
                        =================================== */}

                        <section className={`${CARD} p-3.5 sm:p-4`}>

                            <SectionTitle
                                icon={Star}
                            >
                                Đánh giá của khách hàng (
                                {formatCount(
                                    ratingCount
                                )})
                            </SectionTitle>

                            {/* THỐNG KÊ ĐÁNH GIÁ */}

                            <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-[150px_minmax(0,1fr)_175px] sm:items-center">

                                {/* TỔNG ĐIỂM */}

                                <div className="flex flex-col items-center justify-center text-center sm:border-r sm:border-[#EDF1F6]">

                                    <p className="text-[24px] font-bold leading-8 text-amber-500">

                                        {ratingAvg.toFixed(1)}

                                        <span className="ml-1 text-[13px] font-medium text-[#203257]">
                                            / 5
                                        </span>

                                    </p>

                                    <div className="mt-1">
                                        <RatingStars
                                            rating={
                                                ratingAvg
                                            }
                                            size={14}
                                        />
                                    </div>

                                    <p className="mt-1.5 text-[12px] text-[#71829E]">
                                        {formatCount(
                                            ratingCount
                                        )}{" "}
                                        đánh giá
                                    </p>

                                </div>

                                {/* PHÂN BỐ ĐÁNH GIÁ */}

                                <div className="space-y-1.5">

                                    {[5, 4, 3, 2, 1].map(
                                        (star) => {
                                            const count =
                                                reviewRatingCounts[
                                                star
                                                ] || 0;

                                            const percent =
                                                reviews.length >
                                                    0
                                                    ? Math.round(
                                                        (count /
                                                            reviews.length) *
                                                        100
                                                    )
                                                    : 0;

                                            return (
                                                <div
                                                    key={
                                                        star
                                                    }
                                                    className="flex items-center gap-2"
                                                >

                                                    <span className="w-8 shrink-0 text-[12px] text-[#71829E]">
                                                        {
                                                            star
                                                        }{" "}
                                                        sao
                                                    </span>

                                                    <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-[#E8EDF2]">

                                                        <div
                                                            className="h-full rounded-full bg-amber-400"
                                                            style={{
                                                                width: `${percent}%`,
                                                            }}
                                                        />

                                                    </div>

                                                    <span className="w-8 shrink-0 text-right text-[12px] text-[#71829E]">
                                                        {
                                                            percent
                                                        }
                                                        %
                                                    </span>

                                                </div>
                                            );
                                        }
                                    )}

                                </div>

                                {/* THÔNG BÁO THỐNG KÊ */}

                                <div className="flex min-h-[85px] flex-col items-center justify-center rounded-xl bg-[#F7F9FC] px-3 py-2 text-center">

                                    <MessageSquare
                                        size={22}
                                        className="text-[#8AA4B8]"
                                    />

                                    <p className="mt-2 text-[12px] font-normal leading-[19px] text-[#71829E]">

                                        {reviews.length > 0
                                            ? "Đánh giá từ khách hàng đã sử dụng dịch vụ"
                                            : "Chưa có dữ liệu đánh giá"}

                                    </p>

                                </div>

                            </div>

                            {/* ===================================
                                BỘ LỌC ĐÁNH GIÁ
                            =================================== */}

                            <div className="mt-3 flex flex-wrap gap-1.5 border-b border-[#EDF1F6] pb-3">

                                {[
                                    {
                                        value: "all",
                                        label: `Tất cả (${reviews.length})`,
                                    },
                                    ...[
                                        5,
                                        4,
                                        3,
                                        2,
                                        1,
                                    ].map(
                                        (star) => ({
                                            value: `${star}star`,
                                            label: `${star} sao (${reviewRatingCounts[star]})`,
                                        })
                                    ),
                                    {
                                        value:
                                            "hasImage",
                                        label: `Có hình ảnh (${reviewsWithImageCount})`,
                                    },
                                    {
                                        value:
                                            "hasContent",
                                        label: `Có bình luận (${reviewsWithContentCount})`,
                                    },
                                ].map(
                                    (filter) => (
                                        <button
                                            key={
                                                filter.value
                                            }
                                            type="button"
                                            onClick={() =>
                                                handleFilterChange(
                                                    filter.value
                                                )
                                            }
                                            className={`
                                                rounded-full border
                                                px-3 py-1.5
                                                text-[11px]
                                                font-semibold
                                                transition
                                                ${activeFilter ===
                                                    filter.value
                                                    ? "border-[#587C8D] bg-[#587C8D] text-white"
                                                    : "border-[#DCE5F1] bg-white text-[#71829E] hover:bg-[#F7F9FC]"
                                                }
                                            `}
                                        >
                                            {
                                                filter.label
                                            }
                                        </button>
                                    )
                                )}

                            </div>

                            {/* ===================================
                                DANH SÁCH ĐÁNH GIÁ
                            =================================== */}

                            <div className="divide-y divide-[#EDF1F6]">

                                {currentReviews.length ===
                                    0 ? (
                                    <div className="py-7 text-center">

                                        <MessageCircle
                                            size={24}
                                            className="mx-auto text-[#A9B8CA]"
                                        />

                                        <p className="mt-2 text-[13px] text-[#8292AB]">
                                            Chưa có đánh giá phù hợp.
                                        </p>

                                    </div>
                                ) : (
                                    currentReviews.map(
                                        (review) => {
                                            const reviewImages =
                                                review.imageUrls ||
                                                review.images ||
                                                [];

                                            return (
                                                <div
                                                    key={
                                                        review.reviewId
                                                    }
                                                    className="py-3"
                                                >

                                                    <div className="flex items-start gap-2.5">

                                                        {/* AVATAR */}

                                                        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#EDF3FB] text-[#587C8D]">

                                                            <UserRound
                                                                size={17}
                                                            />

                                                        </div>

                                                        {/* NỘI DUNG */}

                                                        <div className="min-w-0 flex-1">

                                                            <div className="flex flex-wrap items-center justify-between gap-2">

                                                                <p className="text-[13px] font-bold text-[#203257]">
                                                                    {review.displayName ||
                                                                        "Khách hàng ẩn danh"}
                                                                </p>

                                                                <span className="text-[12px] text-[#8292AB]">
                                                                    {formatReviewDate(
                                                                        review.createdAt
                                                                    )}
                                                                </span>

                                                            </div>

                                                            <div className="mt-1 flex items-center gap-2">

                                                                <RatingStars
                                                                    rating={
                                                                        review.rating
                                                                    }
                                                                    size={
                                                                        12
                                                                    }
                                                                />

                                                                <span className="text-[12px] font-semibold text-[#203257]">
                                                                    {Number(
                                                                        review.rating ||
                                                                        0
                                                                    ).toFixed(
                                                                        1
                                                                    )}
                                                                </span>

                                                            </div>

                                                            {review.variant && (
                                                                <p className="mt-1 text-[11px] text-[#8292AB]">
                                                                    Phân
                                                                    loại:{" "}
                                                                    {
                                                                        review.variant
                                                                    }
                                                                </p>
                                                            )}

                                                            {review.comment && (
                                                                <p className="mt-1.5 whitespace-pre-line text-[13px] font-normal leading-[20px] text-[#42526C]">
                                                                    {
                                                                        review.comment
                                                                    }
                                                                </p>
                                                            )}

                                                            {/* ẢNH ĐÁNH GIÁ */}

                                                            {reviewImages.length >
                                                                0 && (
                                                                    <div className="mt-2 flex flex-wrap gap-2">

                                                                        {reviewImages.map(
                                                                            (
                                                                                image,
                                                                                index
                                                                            ) => {
                                                                                const src =
                                                                                    resolveApiUrl(
                                                                                        image
                                                                                    );

                                                                                return (
                                                                                    <button
                                                                                        key={
                                                                                            index
                                                                                        }
                                                                                        type="button"
                                                                                        onClick={() =>
                                                                                            setPreviewImage(
                                                                                                src
                                                                                            )
                                                                                        }
                                                                                        className="h-[58px] w-[58px] overflow-hidden rounded-lg border border-[#DCE5F1]"
                                                                                    >
                                                                                        <img
                                                                                            src={
                                                                                                src
                                                                                            }
                                                                                            alt={`Ảnh đánh giá ${index +
                                                                                                1
                                                                                                }`}
                                                                                            loading="lazy"
                                                                                            decoding="async"
                                                                                            className="h-full w-full object-cover"
                                                                                        />
                                                                                    </button>
                                                                                );
                                                                            }
                                                                        )}

                                                                    </div>
                                                                )}

                                                            {/* HỮU ÍCH */}

                                                            <button
                                                                type="button"
                                                                onClick={() =>
                                                                    handleToggleReviewHelpful(
                                                                        review
                                                                    )
                                                                }
                                                                disabled={
                                                                    pendingHelpful.includes(review.reviewId) ||
                                                                    Number(
                                                                        review.userId
                                                                    ) ===
                                                                    Number(
                                                                        user?.authId ||
                                                                        localStorage.getItem(
                                                                            "authId"
                                                                        )
                                                                    )
                                                                }
                                                                className={`
                                                                    mt-2 flex items-center gap-1.5
                                                                    text-[12px]
                                                                    transition
                                                                    disabled:cursor-not-allowed
                                                                    disabled:opacity-40
                                                                    ${review.helpfulByCurrentUser
                                                                        ? "font-semibold text-[#203257]"
                                                                        : "text-[#8292AB] hover:text-[#203257]"
                                                                    }
                                                                `}
                                                            >

                                                                <ThumbsUp
                                                                    size={13}
                                                                />

                                                                Hữu ích (
                                                                {review.helpfulCount ||
                                                                    0}
                                                                )

                                                            </button>

                                                            {/* PHẢN HỒI NHÀ CUNG CẤP */}

                                                            {review.reply && (
                                                                <div className="mt-2 rounded-lg bg-[#F7F9FC] p-3">

                                                                    <p className="text-[12px] font-bold text-[#203257]">
                                                                        Phản
                                                                        hồi
                                                                        từ
                                                                        nhà
                                                                        cung
                                                                        cấp
                                                                    </p>

                                                                    <p className="mt-1 whitespace-pre-line text-[12px] leading-[17px] text-[#71829E]">
                                                                        {
                                                                            review.reply
                                                                        }
                                                                    </p>

                                                                </div>
                                                            )}

                                                        </div>

                                                    </div>

                                                </div>
                                            );
                                        }
                                    )
                                )}

                            </div>

                            {/* PHÂN TRANG */}

                            {totalPages > 1 && (
                                <div className="mt-2 flex items-center justify-end gap-2 border-t border-[#EDF1F6] pt-3">

                                    <button
                                        type="button"
                                        onClick={() =>
                                            setCurrentPage(
                                                (page) =>
                                                    Math.max(
                                                        1,
                                                        page -
                                                        1
                                                    )
                                            )
                                        }
                                        disabled={
                                            currentPage ===
                                            1
                                        }
                                        className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#DCE5F1] disabled:opacity-40"
                                    >
                                        <ChevronLeft
                                            size={15}
                                        />
                                    </button>

                                    <span className="text-[13px] font-semibold text-[#203257]">
                                        {
                                            currentPage
                                        }{" "}
                                        / {totalPages}
                                    </span>

                                    <button
                                        type="button"
                                        onClick={() =>
                                            setCurrentPage(
                                                (page) =>
                                                    Math.min(
                                                        totalPages,
                                                        page +
                                                        1
                                                    )
                                            )
                                        }
                                        disabled={
                                            currentPage ===
                                            totalPages
                                        }
                                        className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#DCE5F1] disabled:opacity-40"
                                    >
                                        <ChevronRight
                                            size={15}
                                        />
                                    </button>

                                </div>
                            )}

                        </section>

                    </div>


                    {/* =======================================
                        CỘT PHẢI - THÔNG TIN NHÀ CUNG CẤP
                        Sticky theo chiều cao cột trái
                    ======================================= */}

                    <aside className="min-w-0 self-stretch">

                        {/* Card trượt theo khi cuộn trang */}
                        <div className="lg:sticky lg:top-[80px]">

                            <section
                                className={`
                                    ${CARD}
                                    p-3.5 sm:p-4
                                    !bg-[#FBFDFF]
                                    border-[#CBD9E6]
                                    shadow-[0_6px_22px_rgba(47,65,109,0.08)]
                                `}
                            >
                                <SectionTitle icon={Store}>
                                    Thông tin nhà cung cấp
                                </SectionTitle>

                                {/* THÔNG TIN NHẬN DIỆN */}

                                <div className="mt-3 flex items-center gap-3 rounded-xl bg-[#EDF4F8] px-3 py-3">

                                    <div className="h-14 w-14 shrink-0 overflow-hidden rounded-full border border-[#DCE5F1] bg-[#EDF3FB]">

                                        {provider?.avatarUrl ? (
                                            <img
                                                src={resolveApiUrl(provider.avatarUrl)}
                                                alt={provider.shopName}
                                                className="h-full w-full object-cover"
                                            />
                                        ) : (
                                            <div className="flex h-full w-full items-center justify-center text-[18px] font-bold text-[#587C8D]">
                                                {provider?.shopName
                                                    ?.charAt(0)
                                                    ?.toUpperCase() || "N"}
                                            </div>
                                        )}

                                    </div>

                                    <div className="min-w-0 flex-1">

                                        <p className="truncate text-[14px] font-semibold leading-[21px] text-[#203257]">
                                            {provider?.shopName || "Nhà cung cấp"}
                                        </p>

                                        <p className="mt-1 line-clamp-2 text-[12px] font-normal leading-[19px] text-[#71829E]">
                                            {provider?.description ||
                                                "Nhà cung cấp dịch vụ trên Ocean"}
                                        </p>

                                    </div>

                                </div>

                                {/* ===================================
                                    THỐNG KÊ NHÀ CUNG CẤP
                                =================================== */}

                                <div className="mt-3 grid grid-cols-3 divide-x divide-[#D4E1EB] rounded-xl border border-[#DFEAF2] bg-[#EDF4F8] py-3">

                                    {/* ĐÁNH GIÁ */}

                                    <div className="flex flex-col items-center text-center">

                                        <Star
                                            size={16}
                                            className="text-amber-400"
                                        />

                                        <p className="mt-1 text-[14px] font-bold text-[#203257]">
                                            {provider?.ratingAvg != null
                                                ? providerRating.toFixed(1)
                                                : "—"}
                                        </p>

                                        <p className="text-[11px] text-[#71829E]">
                                            Đánh giá
                                        </p>

                                    </div>

                                    {/* LƯỢT ĐẶT */}

                                    <div className="flex flex-col items-center text-center">

                                        <CalendarDays
                                            size={16}
                                            className="text-[#587C8D]"
                                        />

                                        <p className="mt-1 text-[14px] font-bold text-[#203257]">
                                            {provider?.bookingCount != null
                                                ? formatCount(providerBookingCount)
                                                : "—"}
                                        </p>

                                        <p className="text-[11px] text-[#71829E]">
                                            Lượt đã đặt
                                        </p>

                                    </div>

                                    {/* THỜI GIAN HOẠT ĐỘNG */}

                                    <div className="flex flex-col items-center text-center">

                                        <Clock3
                                            size={16}
                                            className="text-[#587C8D]"
                                        />

                                        <p className="mt-1 text-[14px] font-bold text-[#203257]">
                                            {providerDurationText}
                                        </p>

                                        <p className="text-[11px] text-[#71829E]">
                                            Hoạt động
                                        </p>

                                    </div>

                                </div>

                                {/* ===================================
                                    NÚT THAO TÁC
                                =================================== */}

                                <div className="mt-3 grid grid-cols-2 gap-2">

                                    {/* CHAT NGAY */}

                                    <button
                                        type="button"
                                        onClick={handleChatNow}
                                        className={BUTTON_OUTLINE}
                                    >
                                        <MessageCircle size={15} />
                                        Chat ngay
                                    </button>

                                    {/* XEM CỬA HÀNG */}

                                    <button
                                        type="button"
                                        onClick={() =>
                                            navigate(
                                                `/user/provider-store/${serviceDetail.providerId}`
                                            )
                                        }
                                        className={BUTTON_PRIMARY}
                                    >
                                        <Store size={15} />
                                        Xem cửa hàng
                                    </button>

                                </div>

                            </section>

                        </div>

                    </aside>


                </div>

                {/* ===========================================
                    KHỐI 3 - DỊCH VỤ TƯƠNG TỰ
                    GIỮ NGUYÊN COMPONENT VÀ LOGIC API
                =========================================== */}

                <div className="min-w-0">
                    <SimilarServices
                        serviceId={
                            serviceDetail.serviceId
                        }
                    />
                </div>

            </main>

            {/* ===============================================
                LIGHTBOX - ẢNH ĐÁNH GIÁ
            =============================================== */}

            {previewImage && (
                <div
                    role="dialog"
                    aria-modal="true"
                    aria-label="Xem ảnh đánh giá"
                    className="fixed inset-0 z-[100] flex items-center justify-center bg-black/80 p-4"
                    onClick={() =>
                        setPreviewImage(null)
                    }
                >

                    <button
                        type="button"
                        onClick={() =>
                            setPreviewImage(null)
                        }
                        aria-label="Đóng ảnh"
                        className="absolute right-5 top-5 flex h-9 w-9 items-center justify-center rounded-full bg-white text-[#203257]"
                    >

                        <X
                            size={18}
                        />

                    </button>

                    <img
                        src={
                            previewImage
                        }
                        alt="Ảnh đánh giá phóng to"
                        className="max-h-[85vh] max-w-full rounded-xl object-contain"
                        onClick={(event) =>
                            event.stopPropagation()
                        }
                    />

                </div>
            )}

        </div>
    );
}
