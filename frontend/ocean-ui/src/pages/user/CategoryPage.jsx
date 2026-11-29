
import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import {
    ArrowLeft,
    ChevronDown,
    ChevronRight,
    House,
    LayoutGrid,
    LoaderCircle,
    RefreshCw,
} from "lucide-react";

import ServiceCard from "../../components/card/ServiceCard";
import AiChatWidget from "../../components/ai/AiChatWidget";

import {
    getAdminCategories,
    searchServicesFull,
} from "../../api/SearchApi";

import { resolveApiUrl } from "../../utils/apiUrl";

// =====================================================
// CẤU HÌNH
// =====================================================

const PAGE_SIZE = 20;

const SORT_OPTIONS = [
    { value: "POPULAR", label: "Phổ biến nhất" },
    { value: "RELEVANCE", label: "Liên quan nhất" },
    { value: "PRICE_ASC", label: "Giá thấp đến cao" },
    { value: "PRICE_DESC", label: "Giá cao đến thấp" },
];

// =====================================================
// HELPERS
// =====================================================

const getArray = (response) => {
    if (Array.isArray(response)) return response;

    if (Array.isArray(response?.content)) {
        return response.content;
    }

    if (Array.isArray(response?.data)) {
        return response.data;
    }

    if (Array.isArray(response?.data?.content)) {
        return response.data.content;
    }

    return [];
};

const getPageData = (response) => {
    if (Array.isArray(response)) {
        return { content: response };
    }

    if (Array.isArray(response?.content)) {
        return response;
    }

    if (Array.isArray(response?.data)) {
        return {
            ...response,
            content: response.data,
        };
    }

    if (Array.isArray(response?.data?.content)) {
        return response.data;
    }

    return { content: [] };
};

const uniqueServices = (services) => {
    const seen = new Set();

    return services.filter((service) => {
        const id = service?.serviceId ?? service?.id;

        if (id == null || seen.has(String(id))) {
            return false;
        }

        seen.add(String(id));

        return true;
    });
};

const formatCurrency = (value) => {
    if (value == null || value === "") {
        return "Liên hệ";
    }

    const number = Number(value);

    if (!Number.isFinite(number)) {
        return "Liên hệ";
    }

    return `${number.toLocaleString("vi-VN")}đ`;
};

// =====================================================
// CHUẨN HÓA DỮ LIỆU CHO SERVICE CARD
// Đồng bộ với dữ liệu hiển thị trên Home.jsx
// =====================================================

const normalizeService = (service) => {
    const serviceId =
        service?.serviceId ??
        service?.id;

    const hasDiscount =
        service?.hasDiscount === true;

    const originalPrice =
        service?.originalMinPrice ??
        service?.minPrice ??
        null;

    const finalPrice = hasDiscount
        ? service?.discountedMinPrice ??
          service?.minPrice
        : service?.minPrice;

    return {
        ...service,

        id: serviceId,
        serviceId,

        title:
            service?.serviceName ??
            service?.name ??
            service?.title ??
            "Dịch vụ",

        image:
            resolveApiUrl(
                service?.thumbnail ??
                service?.imageUrl ??
                service?.image
            ) || "",

        isDiscount: hasDiscount,
        hasDiscount,

        discountType: service?.discountType,
        discountValue: service?.discountValue,
        discountEndAt:
            service?.discountEndAt ?? null,

        discountPercent:
            service?.discountType === "PERCENT"
                ? Number(
                      service?.discountValue ?? 0
                  )
                : null,

        oldPrice:
            hasDiscount && originalPrice != null
                ? formatCurrency(originalPrice)
                : null,

        price:
            finalPrice != null
                ? `Từ ${formatCurrency(finalPrice)}`
                : "Liên hệ",

        rating: Number(
            service?.ratingAvg ?? 0
        ),

        reviewCount: Number(
            service?.ratingCount ?? 0
        ),

        bookingCount: Number(
            service?.bookingCount ?? 0
        ),

        providerAccountStatus:
            service?.providerAccountStatus,

        currentOpen:
            service?.currentOpen,

        provider: {
            ...(service?.provider || {}),

            profileId:
                service?.providerId ??
                service?.provider?.profileId,

            name:
                service?.providerName ??
                service?.provider?.name ??
                "",

            avatar:
                resolveApiUrl(
                    service?.providerAvatar ??
                    service?.providerAvatarUrl ??
                    service?.provider?.avatar
                ) || "",
        },
    };
};

// =====================================================
// KIỂM TRA CÒN TRANG DỊCH VỤ HAY KHÔNG
// =====================================================

const hasNextPage = (
    result,
    currentPage,
    loadedCount,
    receivedCount
) => {
    if (typeof result?.last === "boolean") {
        return !result.last && receivedCount > 0;
    }

    if (result?.totalPages != null) {
        return (
            currentPage + 1 <
                Number(result.totalPages) &&
            receivedCount > 0
        );
    }

    if (result?.totalElements != null) {
        return (
            loadedCount <
                Number(result.totalElements) &&
            receivedCount > 0
        );
    }

    // Không suy đoán trang tiếp nếu API
    // không cung cấp metadata phân trang.
    return false;
};

// =====================================================
// TRANG DANH MỤC DỊCH VỤ
// =====================================================

export default function CategoryPage() {
    const navigate = useNavigate();
    const { categoryId } = useParams();

    // -------------------------------------------------
    // STATE DANH MỤC
    // -------------------------------------------------

    const [categories, setCategories] = useState([]);
    const [loadingCategory, setLoadingCategory] =
        useState(true);

    const [categoryError, setCategoryError] =
        useState("");

    // -------------------------------------------------
    // STATE DỊCH VỤ
    // -------------------------------------------------

    const [services, setServices] = useState([]);
    const [loading, setLoading] = useState(true);
    const [loadingMore, setLoadingMore] =
        useState(false);

    const [servicesError, setServicesError] =
        useState("");

    const [sortBy, setSortBy] =
        useState("POPULAR");

    const [page, setPage] = useState(0);
    const [hasMore, setHasMore] = useState(false);

    const [retryKey, setRetryKey] = useState(0);

    // Dùng để bỏ qua kết quả cũ nếu người dùng
    // chuyển danh mục hoặc sắp xếp trong lúc tải.
    const requestVersionRef = useRef(0);

    // -------------------------------------------------
    // KIỂM TRA CATEGORY ID
    // -------------------------------------------------

    const parsedCategoryId = Number(categoryId);

    const validCategoryId =
        Number.isSafeInteger(parsedCategoryId) &&
        parsedCategoryId > 0 &&
        String(parsedCategoryId) ===
            String(categoryId);

    // -------------------------------------------------
    // TÊN DANH MỤC THẬT TỪ API
    // -------------------------------------------------

    const currentCategory = useMemo(() => {
        if (!validCategoryId) {
            return null;
        }

        return (
            categories.find((category) => {
                const id =
                    category?.categoryId ??
                    category?.adminCategoryId ??
                    category?.id;

                return (
                    String(id) ===
                    String(categoryId)
                );
            }) ?? null
        );
    }, [
        categories,
        categoryId,
        validCategoryId,
    ]);

    const categoryName =
        currentCategory?.name ??
        currentCategory?.categoryName ??
        "";

    // -------------------------------------------------
    // TẢI DANH MỤC TỪ API ADMIN
    // -------------------------------------------------

    useEffect(() => {
        let active = true;

        const loadCategories = async () => {
            try {
                setLoadingCategory(true);
                setCategoryError("");

                const response =
                    await getAdminCategories();

                if (!active) return;

                setCategories(getArray(response));
            } catch (error) {
                console.error(
                    "LOAD CATEGORY ERROR:",
                    error
                );

                if (active) {
                    setCategoryError(
                        "Không thể tải thông tin danh mục."
                    );

                    setCategories([]);
                }
            } finally {
                if (active) {
                    setLoadingCategory(false);
                }
            }
        };

        void loadCategories();

        return () => {
            active = false;
        };
    }, [retryKey]);

    // -------------------------------------------------
    // TẢI DỊCH VỤ THUỘC DANH MỤC
    // -------------------------------------------------

    useEffect(() => {
        let active = true;

        // Mỗi lần đổi danh mục hoặc sort,
        // tăng phiên bản để bỏ qua response cũ.
        const version = ++requestVersionRef.current;

        const loadServices = async () => {
            setServices([]);
            setPage(0);
            setHasMore(false);
            setServicesError("");
            setLoadingMore(false);

            if (!validCategoryId) {
                setLoading(false);
                return;
            }

            try {
                setLoading(true);

                const response =
                    await searchServicesFull({
                        keyword: "",

                        adminCategoryId:
                            parsedCategoryId,

                        providerIds: [],

                        provinceCode: null,
                        communeCode: null,

                        minPrice: null,
                        maxPrice: null,

                        hasDiscount: false,
                        sortBy,

                        page: 0,
                        size: PAGE_SIZE,
                    });

                if (
                    !active ||
                    version !==
                        requestVersionRef.current
                ) {
                    return;
                }

                const result =
                    getPageData(response);

                const rawServices =
                    getArray(result);

                const normalized =
                    uniqueServices(
                        rawServices
                            .map(normalizeService)
                            .filter(
                                (item) =>
                                    item.serviceId != null
                            )
                    );

                setServices(normalized);
                setPage(0);

                setHasMore(
                    hasNextPage(
                        result,
                        0,
                        normalized.length,
                        rawServices.length
                    )
                );
            } catch (error) {
                console.error(
                    "LOAD CATEGORY SERVICES ERROR:",
                    error
                );

                if (
                    active &&
                    version ===
                        requestVersionRef.current
                ) {
                    setServices([]);

                    setServicesError(
                        "Không thể tải dịch vụ. Vui lòng thử lại."
                    );
                }
            } finally {
                if (
                    active &&
                    version ===
                        requestVersionRef.current
                ) {
                    setLoading(false);
                }
            }
        };

        void loadServices();

        return () => {
            active = false;
            requestVersionRef.current += 1;
        };
    }, [
        categoryId,
        sortBy,
        retryKey,
        validCategoryId,
    ]);

    // -------------------------------------------------
    // XEM THÊM DỊCH VỤ
    // -------------------------------------------------

    const handleLoadMore = async () => {
        if (
            loading ||
            loadingMore ||
            !hasMore ||
            !validCategoryId
        ) {
            return;
        }

        const version =
            requestVersionRef.current;

        const nextPage = page + 1;

        try {
            setLoadingMore(true);
            setServicesError("");

            const response =
                await searchServicesFull({
                    keyword: "",

                    adminCategoryId:
                        parsedCategoryId,

                    providerIds: [],

                    provinceCode: null,
                    communeCode: null,

                    minPrice: null,
                    maxPrice: null,

                    hasDiscount: false,
                    sortBy,

                    page: nextPage,
                    size: PAGE_SIZE,
                });

            // Người dùng đã chuyển sang
            // danh mục hoặc sort khác.
            if (
                version !==
                requestVersionRef.current
            ) {
                return;
            }

            const result =
                getPageData(response);

            const rawServices =
                getArray(result);

            const nextServices =
                rawServices
                    .map(normalizeService)
                    .filter(
                        (item) =>
                            item.serviceId != null
                    );

            const merged =
                uniqueServices([
                    ...services,
                    ...nextServices,
                ]);

            setServices(merged);
            setPage(nextPage);

            setHasMore(
                hasNextPage(
                    result,
                    nextPage,
                    merged.length,
                    rawServices.length
                )
            );
        } catch (error) {
            console.error(
                "LOAD MORE CATEGORY SERVICES ERROR:",
                error
            );

            if (
                version ===
                requestVersionRef.current
            ) {
                setServicesError(
                    "Không thể tải thêm dịch vụ. Vui lòng thử lại."
                );
            }
        } finally {
            if (
                version ===
                requestVersionRef.current
            ) {
                setLoadingMore(false);
            }
        }
    };

    // -------------------------------------------------
    // THỬ LẠI
    // -------------------------------------------------

    const handleRetry = () => {
        setRetryKey((value) => value + 1);
    };

    // -------------------------------------------------
    // GIAO DIỆN
    // -------------------------------------------------

    return (
        <>
            <div
                className="
                    min-h-screen
                    bg-[#F5EFEB]/50
                    pb-14 text-[#2F416D]
                "
            >
                <main
                    className="
                        mx-auto w-full
                        max-w-[1500px]
                        px-4 pb-8 pt-7
                        sm:px-6
                        xl:px-16
                    "
                >
                    {/* ==============================
                        BREADCRUMB
                    ============================== */}

                    <nav
                        aria-label="Đường dẫn danh mục"
                        className="
                            mb-7 flex flex-wrap
                            items-center gap-2
                            text-[12px]
                            text-[#718096]
                        "
                    >
                        <button
                            type="button"
                            onClick={() =>
                                navigate("/user")
                            }
                            className="
                                inline-flex items-center
                                gap-1.5 transition-colors
                                hover:text-[#2F416D]
                            "
                        >
                            <House size={14} />

                            Trang chủ
                        </button>

                        <ChevronRight size={14} />

                        <span
                            className="
                                font-semibold
                                text-[#2F416D]
                            "
                        >
                            {categoryName ||
                                "Danh mục dịch vụ"}
                        </span>
                    </nav>

                    {/* ==============================
                        TIÊU ĐỀ DANH MỤC
                        ĐỒNG BỘ VỚI HOME
                    ============================== */}

                    <div className="mb-8 pt-2">
                        <div
                            className="
                                flex items-center
                                justify-center gap-4
                            "
                        >
                            <div
                                className="
                                    hidden h-px w-16
                                    bg-[#CBD9E6]
                                    sm:block
                                "
                            />

                            <h1
                                className="
                                    text-center
                                    text-[22px] font-bold
                                    tracking-tight
                                    text-[#2F416D]
                                    sm:text-[26px]
                                "
                            >
                                {loadingCategory
                                    ? "Đang tải danh mục..."
                                    : categoryName ||
                                      "Danh mục dịch vụ"}
                            </h1>

                            <div
                                className="
                                    hidden h-px w-16
                                    bg-[#CBD9E6]
                                    sm:block
                                "
                            />
                        </div>
                    </div>

                    {/* ==============================
                        TRẠNG THÁI DANH MỤC
                    ============================== */}

                    {!validCategoryId ? (
                        <div
                            className="
                                rounded-xl border
                                border-[#DDE5EC]
                                bg-white px-5 py-12
                                text-center
                            "
                        >
                            <p
                                className="
                                    text-[13px]
                                    text-[#718096]
                                "
                            >
                                Đường dẫn danh mục
                                không hợp lệ.
                            </p>
                        </div>
                    ) : categoryError ? (
                        <div
                            className="
                                rounded-xl border
                                border-[#DDE5EC]
                                bg-white px-5 py-10
                                text-center
                            "
                        >
                            <p
                                className="
                                    text-[13px]
                                    text-red-500
                                "
                            >
                                {categoryError}
                            </p>

                            <button
                                type="button"
                                onClick={handleRetry}
                                className="
                                    mt-4 inline-flex
                                    items-center gap-2
                                    rounded-lg
                                    bg-[#2F416D]
                                    px-4 py-2
                                    text-[12px]
                                    font-semibold text-white
                                    transition
                                    hover:bg-[#26375E]
                                "
                            >
                                <RefreshCw size={14} />

                                Thử lại
                            </button>
                        </div>
                    ) : !loadingCategory &&
                      !currentCategory ? (
                        <div
                            className="
                                rounded-xl border
                                border-[#DDE5EC]
                                bg-white px-5 py-12
                                text-center
                            "
                        >
                            <p
                                className="
                                    text-[13px]
                                    text-[#718096]
                                "
                            >
                                Không tìm thấy danh mục này.
                            </p>
                        </div>
                    ) : (
                        <section className="mt-5">
                            {/* ==========================
                                SỐ LƯỢNG + SẮP XẾP
                            ========================== */}

                            <div
                                className="
                                    mb-5 flex flex-wrap
                                    items-center
                                    justify-between
                                    gap-3
                                "
                            >
                                {/* SỐ LƯỢNG DỊCH VỤ */}

                                <p
                                    className="
                                        text-[12px]
                                        text-[#718096]
                                    "
                                >
                                    {loading ||
                                    loadingCategory
                                        ? "Đang tải dịch vụ..."
                                        : `${services.length} dịch vụ`}
                                </p>

                                {/* BỘ SẮP XẾP */}

                                <div
                                    className="
                                        flex items-center
                                        gap-2
                                    "
                                >
                                    <span
                                        className="
                                            text-[12px]
                                            text-[#718096]
                                        "
                                    >
                                        Sắp xếp
                                    </span>

                                    <div className="relative">
                                        <select
                                            value={sortBy}
                                            onChange={(
                                                event
                                            ) =>
                                                setSortBy(
                                                    event.target.value
                                                )
                                            }
                                            aria-label="Sắp xếp dịch vụ"
                                            className="
                                                h-[36px]
                                                min-w-[160px]
                                                appearance-none
                                                rounded-lg
                                                border
                                                border-[#DDE5EC]
                                                bg-white
                                                pl-3 pr-9
                                                text-[12px]
                                                font-semibold
                                                text-[#2F416D]
                                                outline-none
                                                focus:border-[#587C8D]
                                            "
                                        >
                                            {SORT_OPTIONS.map(
                                                (option) => (
                                                    <option
                                                        key={
                                                            option.value
                                                        }
                                                        value={
                                                            option.value
                                                        }
                                                    >
                                                        {
                                                            option.label
                                                        }
                                                    </option>
                                                )
                                            )}
                                        </select>

                                        <ChevronDown
                                            size={15}
                                            className="
                                                pointer-events-none
                                                absolute
                                                right-3 top-1/2
                                                -translate-y-1/2
                                                text-[#587C8D]
                                            "
                                        />
                                    </div>
                                </div>
                            </div>

                            {/* ==========================
                                DANH SÁCH DỊCH VỤ
                            ========================== */}

                            {loading ||
                            loadingCategory ? (
                                <div
                                    className="
                                        grid grid-cols-2
                                        gap-3
                                        sm:grid-cols-3
                                        lg:grid-cols-4
                                        xl:grid-cols-5
                                    "
                                >
                                    {Array.from(
                                        { length: 10 },
                                        (_, index) => (
                                            <div
                                                key={index}
                                                className="
                                                    h-[290px]
                                                    animate-pulse
                                                    rounded-xl
                                                    bg-[#E8EFF4]
                                                "
                                            />
                                        )
                                    )}
                                </div>
                            ) : services.length === 0 ? (
                                <div
                                    className="
                                        rounded-xl
                                        border border-dashed
                                        border-[#CBD9E6]
                                        bg-white px-4
                                        py-12 text-center
                                    "
                                >
                                    <LayoutGrid
                                        size={27}
                                        className="
                                            mx-auto mb-3
                                            text-[#CBD9E6]
                                        "
                                    />

                                    <p
                                        className="
                                            text-[13px]
                                            text-[#718096]
                                        "
                                    >
                                        {servicesError ||
                                            "Danh mục này chưa có dịch vụ để hiển thị."}
                                    </p>

                                    {servicesError && (
                                        <button
                                            type="button"
                                            onClick={handleRetry}
                                            className="
                                                mt-4
                                                inline-flex
                                                items-center gap-2
                                                rounded-lg
                                                bg-[#2F416D]
                                                px-4 py-2
                                                text-[12px]
                                                font-semibold
                                                text-white
                                                hover:bg-[#26375E]
                                            "
                                        >
                                            <RefreshCw
                                                size={14}
                                            />

                                            Thử lại
                                        </button>
                                    )}
                                </div>
                            ) : (
                                <div
                                    className="
                                        grid grid-cols-2
                                        gap-3
                                        sm:grid-cols-3
                                        lg:grid-cols-4
                                        xl:grid-cols-5
                                    "
                                >
                                    {services.map(
                                        (service) => (
                                            <ServiceCard
                                                key={
                                                    service.serviceId
                                                }
                                                item={
                                                    service
                                                }
                                            />
                                        )
                                    )}
                                </div>
                            )}

                            {/* ==========================
                                THÔNG BÁO LỖI
                            ========================== */}

                            {services.length > 0 &&
                                servicesError && (
                                    <p
                                        className="
                                            mt-4 text-center
                                            text-[12px]
                                            text-red-500
                                        "
                                    >
                                        {servicesError}
                                    </p>
                                )}

                            {/* ==========================
                                XEM THÊM
                            ========================== */}

                            {hasMore &&
                                !loading && (
                                    <div
                                        className="
                                            mt-8 flex
                                            justify-center
                                        "
                                    >
                                        <button
                                            type="button"
                                            onClick={
                                                handleLoadMore
                                            }
                                            disabled={
                                                loadingMore
                                            }
                                            className="
                                                inline-flex
                                                h-[39px]
                                                items-center
                                                justify-center
                                                gap-2
                                                rounded-lg
                                                border
                                                border-[#CBD9E6]
                                                bg-white
                                                px-6
                                                text-[12px]
                                                font-semibold
                                                text-[#2F416D]
                                                transition-colors
                                                hover:border-[#587C8D]
                                                hover:bg-[#E8F0F5]
                                                disabled:opacity-50
                                            "
                                        >
                                            {loadingMore ? (
                                                <>
                                                    <LoaderCircle
                                                        size={15}
                                                        className="animate-spin"
                                                    />

                                                    Đang tải...
                                                </>
                                            ) : (
                                                <>
                                                    Xem thêm dịch vụ

                                                    <ChevronRight
                                                        size={16}
                                                    />
                                                </>
                                            )}
                                        </button>
                                    </div>
                                )}
                        </section>
                    )}

                    {/* ==============================
                        QUAY VỀ TRANG CHỦ
                    ============================== */}

                    <div className="mt-9">
                        <button
                            type="button"
                            onClick={() =>
                                navigate("/user")
                            }
                            className="
                                inline-flex items-center
                                gap-2
                                text-[12px]
                                font-semibold
                                text-[#587C8D]
                                transition-colors
                                hover:text-[#2F416D]
                            "
                        >
                            <ArrowLeft size={16} />

                            Quay về trang chủ
                        </button>
                    </div>
                </main>
            </div>

            <AiChatWidget mode="customer" />
        </>
    );
}
