import {
    Plus,
    RefreshCcw,
    Search,
} from "lucide-react";

import AutoHideScrollArea
    from "./AutoHideScrollArea";

import ServiceCategoryListItem
    from "./ServiceCategoryListItem";

const ServiceCategoryListPanel = ({
    categories = [],
    selectedCategoryId = null,
    keyword = "",
    loading = false,
    error = false,
    creating = false,
    onKeywordChange,
    onSelect,
    onCreate,
    onRetry,
}) => {
    return (
        <section
            className="
                flex
                h-full
                min-w-0
                flex-col
                bg-[#F8FAFC]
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
                    bg-[#F4F7FA]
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
                    Loại hình kinh doanh
                </span>

                <button
                    type="button"
                    onClick={onCreate}
                    className={`
                        inline-flex
                        h-8
                        shrink-0
                        items-center
                        gap-1.5
                        rounded-lg
                        px-3
                        text-[12px]
                        font-medium
                        text-white

                        transition-all
                        duration-150

                        active:scale-[0.98]

                        ${
                            creating
                                ? "bg-[#25355C]"
                                : "bg-[#2F416D] hover:bg-[#27385F]"
                        }
                    `}
                >
                    <Plus size={14} />
                    Thêm
                </button>
            </div>

            <div
                className="
                    shrink-0
                    border-b
                    border-[#D7E0E8]
                    bg-[#F8FAFC]
                    p-3
                "
            >
                <div className="relative">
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
                        placeholder="Tìm mã hoặc tên..."
                        className="
                            h-9
                            w-full
                            rounded-lg
                            border
                            border-[#CBD9E6]
                            bg-white
                            pl-9
                            pr-3
                            text-[13px]
                            text-[#172033]
                            outline-none

                            transition-all
                            duration-150

                            placeholder:text-[#8A9CA8]

                            focus:border-[#587C8D]
                            focus:ring-2
                            focus:ring-[#587C8D]/10
                        "
                    />
                </div>
            </div>

            <AutoHideScrollArea
                className="flex-1"
            >
                {loading ? (
                    <div className="divide-y divide-[#E2E8F0]">
                        {[1, 2, 3, 4, 5, 6].map(
                            (item) => (
                                <div
                                    key={item}
                                    className="px-4 py-3"
                                >
                                    <div className="h-3 w-16 animate-pulse rounded bg-[#E6EDF3]" />
                                    <div className="mt-2 h-3.5 w-36 animate-pulse rounded bg-[#E6EDF3]" />
                                    <div className="mt-2 h-3 w-24 animate-pulse rounded bg-[#EDF2F6]" />
                                </div>
                            )
                        )}
                    </div>
                ) : error ? (
                    <div className="flex min-h-[300px] items-center justify-center px-5 text-center">
                        <div>
                            <p className="text-[13px] text-[#64748B]">
                                Không thể tải danh sách loại hình.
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
                                    transition
                                    hover:bg-[#F5EFEB]
                                "
                            >
                                <RefreshCcw size={13} />
                                Thử lại
                            </button>
                        </div>
                    </div>
                ) : categories.length ===
                  0 ? (
                    <div className="flex min-h-[300px] items-center justify-center px-5 text-center text-[13px] text-[#64748B]">
                        Không tìm thấy loại hình phù hợp.
                    </div>
                ) : (
                    <div>
                        {categories.map(
                            (category) => (
                                <ServiceCategoryListItem
                                    key={
                                        category.categoryId
                                    }
                                    category={
                                        category
                                    }
                                    selected={
                                        selectedCategoryId ===
                                        category.categoryId
                                    }
                                    onSelect={
                                        onSelect
                                    }
                                />
                            )
                        )}
                    </div>
                )}
            </AutoHideScrollArea>

            <div
                className="
                    flex
                    min-h-9
                    shrink-0
                    items-center
                    border-t
                    border-[#D7E0E8]
                    bg-[#F4F7FA]
                    px-4
                    text-[12px]
                    text-[#64748B]
                "
            >
                {categories.length} loại hình
            </div>
        </section>
    );
};

export default ServiceCategoryListPanel;
