import {
    Banknote,
    Check,
    Filter,
    MapPin,
    RotateCcw,
    Search,
    Star,
    X,
} from "lucide-react";

import {
    useEffect,
    useMemo,
    useRef,
    useState,
} from "react";

import SearchableFilterSelect from "./SearchableFilterSelect";

const formatPrice = (value) => {
    if (!value) {
        return "";
    }

    const number = Number(value);

    if (!Number.isFinite(number)) {
        return "";
    }

    return number.toLocaleString("vi-VN");
};

const parsePriceInput = (value) =>
    String(value ?? "").replace(/[^\d]/g, "");

const AdminServiceFilterBar = ({
    keyword,
    filters,
    appliedFilters,
    businessCategories = [],
    provinces = [],
    communes = [],
    loadingProvinces = false,
    loadingCommunes = false,
    onKeywordChange,
    onFilterChange,
    onProvinceChange,
    onSearch,
    onApplyFilters,
    onCancelFilters,
    onReset,
    onRemoveAppliedFilter,
}) => {
    const wrapperRef = useRef(null);

    const [
        open,
        setOpen,
    ] = useState(false);

    const businessOptions = useMemo(
        () =>
            businessCategories.map((item) => ({
                value: item.categoryId,
                label: item.name,
            })),
        [businessCategories]
    );

    const provinceOptions = useMemo(
        () =>
            provinces.map((item) => ({
                value: item.code,
                label: item.name,
            })),
        [provinces]
    );

    const communeOptions = useMemo(
        () =>
            communes.map((item) => ({
                value: item.code,
                label: item.name,
            })),
        [communes]
    );

    const appliedChips = useMemo(() => {
        const chips = [];

        if (
            appliedFilters.parentCategoryId
        ) {
            chips.push({
                key: "business",
                label:
                    appliedFilters.parentCategoryName ||
                    "Loại hình",
            });
        }

        if (
            appliedFilters.minRating
        ) {
            chips.push({
                key: "rating",
                label:
                    `${appliedFilters.minRating} sao trở lên`,
            });
        }

        if (
            appliedFilters.minPrice ||
            appliedFilters.maxPrice
        ) {
            const min =
                appliedFilters.minPrice
                    ? `${formatPrice(
                        appliedFilters.minPrice
                    )} ₫`
                    : "0 ₫";

            const max =
                appliedFilters.maxPrice
                    ? `${formatPrice(
                        appliedFilters.maxPrice
                    )} ₫`
                    : "Không giới hạn";

            chips.push({
                key: "price",
                label: `${min} - ${max}`,
            });
        }

        if (
            appliedFilters.provinceCode
        ) {
            chips.push({
                key: "location",
                label:
                    appliedFilters.communeName
                        ? `${appliedFilters.provinceName} · ${appliedFilters.communeName}`
                        : appliedFilters.provinceName ||
                        "Khu vực",
            });
        }

        return chips;
    }, [
        appliedFilters,
    ]);

    useEffect(() => {
        if (!open) {
            return undefined;
        }

        const handleMouseDown = (
            event
        ) => {
            if (
                wrapperRef.current &&
                !wrapperRef.current.contains(
                    event.target
                )
            ) {
                onCancelFilters();
                setOpen(false);
            }
        };

        const handleKeyDown = (
            event
        ) => {
            if (
                event.key === "Escape"
            ) {
                onCancelFilters();
                setOpen(false);
            }
        };

        document.addEventListener(
            "mousedown",
            handleMouseDown
        );

        document.addEventListener(
            "keydown",
            handleKeyDown
        );

        return () => {
            document.removeEventListener(
                "mousedown",
                handleMouseDown
            );

            document.removeEventListener(
                "keydown",
                handleKeyDown
            );
        };
    }, [
        open,
        onCancelFilters,
    ]);

    const handleSearchSubmit = (
        event
    ) => {
        event.preventDefault();
        onSearch();
    };

    const handleApply = () => {
        onApplyFilters();
        setOpen(false);
    };

    const handleCancel = () => {
        onCancelFilters();
        setOpen(false);
    };

    const handleResetDraft = () => {
        onReset(false);
    };

    return (
        <div
            ref={wrapperRef}
            className="
                relative
                z-40
                min-w-0
            "
        >
            {/* ==============================
                SEARCH + FILTER BUTTON
            ============================== */}

            <div
                className="
                    flex
                    items-center
                    justify-end
                    gap-2
                "
            >
                <form
                    onSubmit={
                        handleSearchSubmit
                    }
                    className="
                        flex
                        h-9
                        w-[520px]
                        max-w-[55vw]
                        items-center
                        overflow-hidden
                        rounded-lg
                        border
                        border-[#CBD9E6]
                        bg-white

                        transition
                        duration-150

                        xl:w-[600px]
                        2xl:w-[680px]

                        focus-within:border-[#587C8D]
                        focus-within:ring-2
                        focus-within:ring-[#587C8D]/10
                    "
                >
                    <Search
                        size={14}
                        className="
                            ml-3
                            shrink-0
                            text-[#587C8D]
                        "
                    />

                    <input
                        value={keyword}
                        onChange={(
                            event
                        ) =>
                            onKeywordChange(
                                event.target.value
                            )
                        }
                        placeholder="Tìm tên hoặc mã dịch vụ..."
                        className="
                            min-w-0
                            flex-1
                            bg-transparent
                            px-2.5
                            text-[12px]
                            text-[#172033]
                            outline-none

                            placeholder:text-[#94A3B8]
                        "
                    />

                    {keyword && (
                        <button
                            type="button"
                            aria-label="Xóa từ khóa"
                            onClick={() =>
                                onKeywordChange("")
                            }
                            className="
                                flex
                                h-6
                                w-6
                                shrink-0
                                items-center
                                justify-center
                                rounded
                                text-[#94A3B8]

                                transition

                                hover:bg-[#F1F5F9]
                                hover:text-[#2F416D]
                            "
                        >
                            <X size={12} />
                        </button>
                    )}

                    <button
                        type="submit"
                        aria-label="Tìm kiếm"
                        title="Tìm kiếm"
                        className="
                            mr-1
                            flex
                            h-7
                            w-8
                            shrink-0
                            items-center
                            justify-center
                            rounded-md
                            bg-[#2F416D]
                            text-white

                            transition
                            duration-150

                            hover:bg-[#27385F]
                            active:scale-[0.96]
                        "
                    >
                        <Search size={14} />
                    </button>
                </form>

                <button
                    type="button"
                    onClick={() =>
                        setOpen(
                            (current) =>
                                !current
                        )
                    }
                    className={`
                        inline-flex
                        h-9
                        shrink-0
                        items-center
                        gap-1.5
                        rounded-lg
                        border
                        px-3
                        text-[12px]
                        font-medium

                        transition
                        duration-150

                        ${open
                            ? `
                                    border-[#587C8D]
                                    bg-[#E8F0F5]
                                    text-[#2F416D]
                                `
                            : `
                                    border-[#CBD9E6]
                                    bg-white
                                    text-[#587C8D]

                                    hover:bg-[#F8FAFC]
                                `
                        }
                    `}
                >
                    <Filter
                        size={13}
                    />

                    Bộ lọc

                    {appliedChips.length >
                        0 && (
                            <span
                                className="
                                flex
                                h-[18px]
                                min-w-[18px]
                                items-center
                                justify-center
                                rounded-full
                                bg-[#2F416D]
                                px-1
                                text-[9px]
                                font-semibold
                                text-white
                            "
                            >
                                {
                                    appliedChips.length
                                }
                            </span>
                        )}
                </button>
            </div>

            {/* ==============================
                APPLIED FILTERS
            ============================== */}

            {appliedChips.length >
                0 && (
                    <div
                        className="
                        mt-2
                        flex
                        max-w-[720px]
                        flex-wrap
                        items-center
                        justify-end
                        gap-1.5
                    "
                    >
                        {appliedChips.map(
                            (chip) => (
                                <button
                                    key={
                                        chip.key
                                    }
                                    type="button"
                                    onClick={() =>
                                        onRemoveAppliedFilter(
                                            chip.key
                                        )
                                    }
                                    className="
                                    inline-flex
                                    h-7
                                    max-w-[220px]
                                    items-center
                                    gap-1.5
                                    rounded-full
                                    border
                                    border-[#CBD9E6]
                                    bg-white/85
                                    px-2.5
                                    text-[11px]
                                    font-medium
                                    text-[#475569]

                                    transition

                                    hover:border-[#9FB6C5]
                                    hover:bg-white
                                    hover:text-[#2F416D]
                                "
                                >
                                    <span
                                        className="
                                        truncate
                                    "
                                    >
                                        {
                                            chip.label
                                        }
                                    </span>

                                    <X
                                        size={10}
                                        className="
                                        shrink-0
                                    "
                                    />
                                </button>
                            )
                        )}

                        <button
                            type="button"
                            onClick={() =>
                                onReset(true)
                            }
                            className="
                            h-7
                            px-1.5
                            text-[11px]
                            font-medium
                            text-[#94A3B8]

                            hover:text-[#2F416D]
                        "
                        >
                            Xóa tất cả
                        </button>
                    </div>
                )}

            {/* ==============================
                FILTER PANEL
            ============================== */}

            {open && (
                <div
                    className="
                        absolute
                        right-0
                        top-[calc(100%+8px)]
                        z-50
                        w-[700px]
                        max-w-[calc(100vw-32px)]
                        overflow-visible
                        rounded-xl
                        border
                        border-[#CBD9E6]
                        bg-white

                        shadow-[0_18px_45px_rgba(15,23,42,0.15)]
                    "
                >
                    {/* PANEL HEADER */}

                    <div
                        className="
                            flex
                            items-center
                            justify-between
                            gap-3
                            border-b
                            border-[#E2E8F0]
                            px-5
                            py-3.5
                        "
                    >
                        <div>
                            <h3
                                className="
                                    text-[15px]
                                    font-semibold
                                    text-[#172033]
                                "
                            >
                                Bộ lọc dịch vụ
                            </h3>

                            <p
                                className="
                                    mt-0.5
                                    text-[12px]
                                    text-[#94A3B8]
                                "
                            >
                                Điều kiện chỉ được áp
                                dụng sau khi bấm
                                “Áp dụng”.
                            </p>
                        </div>

                        <button
                            type="button"
                            onClick={
                                handleResetDraft
                            }
                            className="
                                inline-flex
                                h-8
                                items-center
                                gap-1.5
                                rounded-lg
                                px-2.5
                                text-[12px]
                                font-medium
                                text-[#64748B]

                                transition

                                hover:bg-[#F8FAFC]
                                hover:text-[#2F416D]
                            "
                        >
                            <RotateCcw
                                size={12}
                            />

                            Đặt lại
                        </button>
                    </div>

                    {/* PANEL CONTENT
                        Không scroll panel nữa.
                    */}

                    <div
                        className="
                            overflow-visible
                            px-5
                            py-4
                        "
                    >
                        {/* ==============================
                            BUSINESS + RATING
                        ============================== */}

                        <div
                            className="
                                grid
                                grid-cols-1
                                gap-5

                                md:grid-cols-[minmax(0,1fr)_280px]
                            "
                        >
                            <SearchableFilterSelect
                                label="Loại hình kinh doanh"
                                value={
                                    filters.parentCategoryId
                                }
                                options={
                                    businessOptions
                                }
                                placeholder="Tất cả loại hình"
                                searchPlaceholder="Tìm loại hình..."
                                onChange={(
                                    value
                                ) =>
                                    onFilterChange({
                                        parentCategoryId:
                                            value,
                                    })
                                }
                            />

                            <div>
                                <label
                                    className="
                                        mb-2
                                        flex
                                        items-center
                                        gap-1.5
                                        text-[13px]
                                        font-medium
                                        text-[#475569]
                                    "
                                >
                                    <Star
                                        size={13}
                                        className="
                                            fill-amber-400
                                            text-amber-400
                                        "
                                    />

                                    Đánh giá từ
                                </label>

                                <div
                                    className="
                                        grid
                                        grid-cols-5
                                        gap-1.5
                                    "
                                >
                                    {[
                                        "1",
                                        "2",
                                        "3",
                                        "4",
                                        "5",
                                    ].map(
                                        (
                                            rating
                                        ) => {
                                            const active =
                                                String(
                                                    filters.minRating
                                                ) ===
                                                rating;

                                            return (
                                                <button
                                                    key={
                                                        rating
                                                    }
                                                    type="button"
                                                    onClick={() =>
                                                        onFilterChange({
                                                            minRating:
                                                                active
                                                                    ? ""
                                                                    : rating,
                                                        })
                                                    }
                                                    className={`
                                                        flex
                                                        h-10
                                                        items-center
                                                        justify-center
                                                        gap-1
                                                        rounded-lg
                                                        border
                                                        text-[12px]
                                                        font-semibold

                                                        transition
                                                        duration-150

                                                        ${active
                                                            ? `
                                                                    border-[#2F416D]
                                                                    bg-[#2F416D]
                                                                    text-white
                                                                    shadow-sm
                                                                `
                                                            : `
                                                                    border-[#CBD9E6]
                                                                    bg-white
                                                                    text-[#475569]

                                                                    hover:border-[#587C8D]
                                                                    hover:bg-[#F8FAFC]
                                                                `
                                                        }
                                                    `}
                                                >
                                                    <Star
                                                        size={
                                                            11
                                                        }
                                                        className={
                                                            active
                                                                ? "fill-amber-300 text-amber-300"
                                                                : "fill-amber-400 text-amber-400"
                                                        }
                                                    />

                                                    {
                                                        rating
                                                    }
                                                </button>
                                            );
                                        }
                                    )}
                                </div>
                            </div>
                        </div>

                        {/* ==============================
                            LOCATION
                        ============================== */}

                        <div
                            className="
                                mt-4
                                border-t
                                border-[#E9EEF3]
                                pt-4
                            "
                        >
                            <div
                                className="
                                    mb-3
                                    flex
                                    items-center
                                    gap-2
                                "
                            >
                                <MapPin
                                    size={15}
                                    className="
                                        text-[#587C8D]
                                    "
                                />

                                <div>
                                    <p
                                        className="
                                            text-[13px]
                                            font-semibold
                                            text-[#334155]
                                        "
                                    >
                                        Khu vực
                                    </p>

                                    <p
                                        className="
                                            mt-0.5
                                            text-[11px]
                                            text-[#94A3B8]
                                        "
                                    >
                                        Chọn tỉnh /
                                        thành phố trước,
                                        sau đó chọn xã /
                                        phường.
                                    </p>
                                </div>
                            </div>

                            <div
                                className="
                                    grid
                                    grid-cols-1
                                    gap-2

                                    md:grid-cols-[minmax(0,1fr)_30px_minmax(0,1fr)]
                                    md:items-end
                                "
                            >
                                <SearchableFilterSelect
                                    label="Tỉnh / Thành phố"
                                    value={
                                        filters.provinceCode
                                    }
                                    options={
                                        provinceOptions
                                    }
                                    placeholder={
                                        loadingProvinces
                                            ? "Đang tải..."
                                            : "Chọn tỉnh / thành phố"
                                    }
                                    searchPlaceholder="Nhập tên tỉnh / thành phố..."
                                    disabled={
                                        loadingProvinces
                                    }
                                    onChange={
                                        onProvinceChange
                                    }
                                />

                                <div
                                    className="
                                        hidden
                                        h-10
                                        items-center
                                        justify-center
                                        text-[16px]
                                        text-[#94A3B8]

                                        md:flex
                                    "
                                >
                                    →
                                </div>

                                <SearchableFilterSelect
                                    label="Xã / Phường"
                                    value={
                                        filters.communeCode
                                    }
                                    options={
                                        communeOptions
                                    }
                                    placeholder={
                                        !filters.provinceCode
                                            ? "Chọn tỉnh trước"
                                            : loadingCommunes
                                                ? "Đang tải..."
                                                : "Chọn xã / phường"
                                    }
                                    searchPlaceholder="Nhập tên xã / phường..."
                                    disabled={
                                        !filters.provinceCode ||
                                        loadingCommunes
                                    }
                                    onChange={(
                                        value
                                    ) =>
                                        onFilterChange({
                                            communeCode:
                                                value,
                                        })
                                    }
                                />
                            </div>
                        </div>

                        {/* ==============================
                            PRICE
                        ============================== */}

                        <div
                            className="
                                mt-4
                                border-t
                                border-[#E9EEF3]
                                pt-4
                            "
                        >
                            <div
                                className="
                                    mb-3
                                    flex
                                    items-center
                                    gap-2
                                "
                            >
                                <Banknote
                                    size={15}
                                    className="
                                        text-[#587C8D]
                                    "
                                />

                                <div>
                                    <p
                                        className="
                                            text-[13px]
                                            font-semibold
                                            text-[#334155]
                                        "
                                    >
                                        Khoảng giá
                                    </p>

                                    <p
                                        className="
                                            mt-0.5
                                            text-[11px]
                                            text-[#94A3B8]
                                        "
                                    >
                                        Nhập khoảng giá
                                        muốn lọc.
                                    </p>
                                </div>
                            </div>

                            <div
                                className="
                                    grid
                                    grid-cols-[1fr_auto_1fr]
                                    items-center
                                    gap-3
                                "
                            >
                                <div
                                    className="
                                        flex
                                        h-10
                                        items-center
                                        rounded-lg
                                        border
                                        border-[#CBD9E6]
                                        bg-white
                                        px-3

                                        transition

                                        focus-within:border-[#587C8D]
                                        focus-within:ring-2
                                        focus-within:ring-[#587C8D]/10
                                    "
                                >
                                    <input
                                        inputMode="numeric"
                                        value={
                                            formatPrice(
                                                filters.minPrice
                                            )
                                        }
                                        onChange={(
                                            event
                                        ) =>
                                            onFilterChange({
                                                minPrice:
                                                    parsePriceInput(
                                                        event
                                                            .target
                                                            .value
                                                    ),
                                            })
                                        }
                                        placeholder="Giá từ"
                                        className="
                                            min-w-0
                                            flex-1
                                            bg-transparent
                                            text-[13px]
                                            text-[#172033]
                                            outline-none

                                            placeholder:text-[#94A3B8]
                                        "
                                    />

                                    <span
                                        className="
                                            ml-1.5
                                            shrink-0
                                            text-[12px]
                                            text-[#94A3B8]
                                        "
                                    >
                                        ₫
                                    </span>
                                </div>

                                <span
                                    className="
                                        text-[13px]
                                        text-[#94A3B8]
                                    "
                                >
                                    —
                                </span>

                                <div
                                    className="
                                        flex
                                        h-10
                                        items-center
                                        rounded-lg
                                        border
                                        border-[#CBD9E6]
                                        bg-white
                                        px-3

                                        transition

                                        focus-within:border-[#587C8D]
                                        focus-within:ring-2
                                        focus-within:ring-[#587C8D]/10
                                    "
                                >
                                    <input
                                        inputMode="numeric"
                                        value={
                                            formatPrice(
                                                filters.maxPrice
                                            )
                                        }
                                        onChange={(
                                            event
                                        ) =>
                                            onFilterChange({
                                                maxPrice:
                                                    parsePriceInput(
                                                        event
                                                            .target
                                                            .value
                                                    ),
                                            })
                                        }
                                        placeholder="Giá đến"
                                        className="
                                            min-w-0
                                            flex-1
                                            bg-transparent
                                            text-[13px]
                                            text-[#172033]
                                            outline-none

                                            placeholder:text-[#94A3B8]
                                        "
                                    />

                                    <span
                                        className="
                                            ml-1.5
                                            shrink-0
                                            text-[12px]
                                            text-[#94A3B8]
                                        "
                                    >
                                        ₫
                                    </span>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* ==============================
                        FOOTER
                    ============================== */}

                    <div
                        className="
                            flex
                            items-center
                            justify-end
                            gap-2
                            border-t
                            border-[#E2E8F0]
                            bg-[#F8FAFC]
                            px-5
                            py-3
                        "
                    >
                        <button
                            type="button"
                            onClick={
                                handleCancel
                            }
                            className="
                                h-9
                                rounded-lg
                                border
                                border-[#CBD9E6]
                                bg-white
                                px-4
                                text-[12px]
                                font-medium
                                text-[#64748B]

                                transition

                                hover:bg-[#F1F5F9]
                                hover:text-[#2F416D]
                            "
                        >
                            Hủy
                        </button>

                        <button
                            type="button"
                            onClick={
                                handleApply
                            }
                            className="
                                inline-flex
                                h-9
                                items-center
                                gap-1.5
                                rounded-lg
                                bg-[#2F416D]
                                px-4
                                text-[12px]
                                font-medium
                                text-white

                                transition
                                duration-150

                                hover:bg-[#27385F]
                                active:scale-[0.98]
                            "
                        >
                            <Check
                                size={13}
                            />

                            Áp dụng
                        </button>
                    </div>
                </div>
            )}
        </div>
    );
};

export default AdminServiceFilterBar;
