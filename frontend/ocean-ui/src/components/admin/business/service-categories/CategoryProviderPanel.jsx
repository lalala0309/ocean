import {
    RefreshCcw,
    Search,
} from "lucide-react";

import AutoHideScrollArea
    from "./AutoHideScrollArea";

import CategoryProviderItem
    from "./CategoryProviderItem";

import ProviderTypeFilter
    from "./ProviderTypeFilter";

const CategoryProviderPanel = ({
    category,
    providers = [],
    keyword = "",
    providerType = "ALL",
    loading = false,
    error = false,
    onKeywordChange,
    onProviderTypeChange,
    onProviderClick,
    onRetry,
    page = 0,
    totalPages = 1,
    totalElements = 0,
    totalAll = 0,
    onPageChange,
}) => {
    // Server đã lọc theo từ khóa và hình thức
    const filteredProviders = providers;

    return (
        <section
            className="
                flex
                h-full
                min-h-0
                min-w-0
                flex-col
                overflow-hidden
                bg-white
            "
        >
            <div
                className="
                    flex
                    min-h-[50px]
                    shrink-0
                    items-center
                    justify-between
                    gap-3
                    border-b
                    border-[#D7E0E8]
                    bg-[#F8FAFC]
                    px-4
                "
            >
                <span
                    className="
                        truncate
                        text-[13px]
                        font-semibold
                        text-[#2F416D]
                    "
                >
                    Nhà cung cấp
                </span>

                <span
                    className="
                        shrink-0
                        text-[12px]
                        text-[#64748B]
                    "
                >
                    {loading
                        ? "Đang tải..."
                        : `${totalElements}/${totalAll}`}
                </span>
            </div>

            <div
                className="
                    flex
                    shrink-0
                    flex-wrap
                    items-center
                    gap-2
                    border-b
                    border-[#D7E0E8]
                    bg-white
                    p-3
                "
            >
                <div
                    className="
                        relative
                        min-w-[150px]
                        flex-1
                    "
                >
                    <Search
                        size={15}
                        className="
                            absolute
                            left-3
                            top-1/2
                            -translate-y-1/2
                            text-[#587C8D]
                        "
                    />

                    <input
                        value={keyword}
                        onChange={(event) =>
                            onKeywordChange(
                                event.target.value
                            )
                        }
                        placeholder="Tìm nhà cung cấp..."
                        className="
                            h-9
                            w-full
                            min-w-0
                            rounded-lg
                            border
                            border-[#CBD9E6]
                            bg-white
                            pl-9
                            pr-3
                            text-[13px]
                            text-[#172033]
                            outline-none

                            placeholder:text-[#8A9CA8]

                            focus:border-[#587C8D]
                            focus:ring-2
                            focus:ring-[#587C8D]/10
                        "
                    />
                </div>

                <ProviderTypeFilter
                    value={
                        providerType
                    }
                    onChange={
                        onProviderTypeChange
                    }
                />
            </div>

            <div
                className="
                    shrink-0
                    border-b
                    border-[#E2E8F0]
                    bg-[#F5EFEB]/30
                    px-4
                    py-2
                    text-[12px]
                    text-[#64748B]
                "
            >
                Thuộc{" "}
                <span
                    className="
                        font-medium
                        text-[#2F416D]
                    "
                >
                    {category?.name ?? ""}
                </span>
            </div>

            <div
                className="
                    grid
                    shrink-0
                    min-w-0
                    grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)_92px_32px]
                    border-b
                    border-[#CBD9E6]
                    bg-[#EEF3F7]
                    text-[11px]
                    font-medium
                    text-[#587C8D]
                "
            >
                <div
                    className="
                        min-w-0
                        truncate
                        border-r
                        border-[#D7E0E8]
                        px-2.5
                        py-2
                    "
                >
                    Nhà cung cấp
                </div>

                <div
                    className="
                        min-w-0
                        truncate
                        border-r
                        border-[#D7E0E8]
                        px-2.5
                        py-2
                    "
                >
                    Chủ sở hữu
                </div>

                <div
                    className="
                        truncate
                        border-r
                        border-[#D7E0E8]
                        px-2
                        py-2
                    "
                >
                    Hình thức
                </div>

                <div />
            </div>

            <AutoHideScrollArea
                className="
                    min-h-0
                    flex-1
                "
            >
                {loading ? (
                    <div
                        className="
                            divide-y
                            divide-[#E2E8F0]
                        "
                    >
                        {[1, 2, 3, 4, 5, 6].map(
                            (item) => (
                                <div
                                    key={item}
                                    className="
                                        grid
                                        min-w-0
                                        grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)_92px_32px]
                                    "
                                >
                                    <div className="flex min-w-0 items-center gap-2 border-r border-[#E2E8F0] px-2.5 py-2">
                                        <div className="h-8 w-8 shrink-0 animate-pulse rounded-full bg-[#E6EDF3]" />
                                        <div className="h-3 w-full max-w-24 animate-pulse rounded bg-[#E6EDF3]" />
                                    </div>

                                    <div className="flex min-w-0 items-center border-r border-[#E2E8F0] px-2.5">
                                        <div className="h-3 w-full max-w-20 animate-pulse rounded bg-[#EDF2F6]" />
                                    </div>

                                    <div className="flex items-center border-r border-[#E2E8F0] px-2">
                                        <div className="h-3 w-12 animate-pulse rounded bg-[#EDF2F6]" />
                                    </div>

                                    <div />
                                </div>
                            )
                        )}
                    </div>
                ) : error ? (
                    <div
                        className="
                            flex
                            min-h-[260px]
                            items-center
                            justify-center
                            px-5
                            text-center
                        "
                    >
                        <div>
                            <p
                                className="
                                    text-[13px]
                                    text-[#64748B]
                                "
                            >
                                Không thể tải danh sách nhà cung cấp.
                            </p>

                            <button
                                type="button"
                                onClick={onRetry}
                                className="
                                    mt-3
                                    inline-flex
                                    items-center
                                    gap-1.5
                                    rounded-lg
                                    border
                                    border-[#CBD9E6]
                                    bg-white
                                    px-3
                                    py-2
                                    text-[12px]
                                    font-medium
                                    text-[#2F416D]
                                    hover:bg-[#F5EFEB]
                                "
                            >
                                <RefreshCcw
                                    size={13}
                                />
                                Thử lại
                            </button>
                        </div>
                    </div>
                ) : filteredProviders.length ===
                  0 ? (
                    <div
                        className="
                            flex
                            min-h-[260px]
                            items-center
                            justify-center
                            px-5
                            text-center
                            text-[13px]
                            text-[#64748B]
                        "
                    >
                        {keyword ||
                        providerType !==
                            "ALL"
                            ? "Không có nhà cung cấp phù hợp với tìm kiếm hoặc bộ lọc."
                            : "Chưa có nhà cung cấp thuộc loại hình này."}
                    </div>
                ) : (
                    <div>
                        {filteredProviders.map(
                            (
                                provider,
                                index
                            ) => (
                                <CategoryProviderItem
                                    key={
                                        provider.profileId ??
                                        provider.authId ??
                                        `${provider.shopName}-${index}`
                                    }
                                    provider={
                                        provider
                                    }
                                    onClick={
                                        onProviderClick
                                    }
                                />
                            )
                        )}
                    </div>
                )}
            </AutoHideScrollArea>

            {!error && providers.length > 0 && (
                <div className="flex h-11 shrink-0 items-center justify-between border-t border-[#D7E0E8] px-3">
                    <button
                        type="button"
                        onClick={() => onPageChange(page - 1)}
                        disabled={loading || page <= 0}
                        className="h-8 rounded-lg border border-[#CBD9E6] bg-white px-3 text-[12px] font-medium text-[#2F416D] hover:bg-[#F5EFEB] disabled:opacity-40"
                    >
                        ‹ Trước
                    </button>

                    <span className="text-[12px] font-medium text-[#587C8D]">
                        Trang {page + 1}/{totalPages}
                    </span>

                    <button
                        type="button"
                        onClick={() => onPageChange(page + 1)}
                        disabled={loading || page + 1 >= totalPages}
                        className="h-8 rounded-lg border border-[#CBD9E6] bg-white px-3 text-[12px] font-medium text-[#2F416D] hover:bg-[#F5EFEB] disabled:opacity-40"
                    >
                        Sau ›
                    </button>
                </div>
            )}
        </section>
    );
};

export default CategoryProviderPanel;