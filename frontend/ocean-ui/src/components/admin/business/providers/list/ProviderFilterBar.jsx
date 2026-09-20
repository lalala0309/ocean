import {
    RotateCcw,
    Search,
} from "lucide-react";

const ProviderFilterBar = ({
    keyword = "",
    selectedStatus,
    selectedType,
    statusOptions = [],
    typeOptions = [],
    resultCount = 0,
    onKeywordChange,
    onStatusChange,
    onTypeChange,
    onReset,
}) => {
    return (
        <section className="rounded-lg border border-slate-200 bg-white p-3">
            <div className="flex flex-col gap-3">
                <div className="flex flex-col gap-2 lg:flex-row lg:items-center lg:justify-between">
                    <div className="relative w-full lg:max-w-[420px]">
                        <Search
                            size={16}
                            className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                        />

                        <input
                            type="text"
                            value={
                                keyword
                            }
                            onChange={(
                                event
                            ) =>
                                onKeywordChange?.(
                                    event.target
                                        .value
                                )
                            }
                            placeholder="Tìm mã, tên nhà cung cấp, email, số điện thoại..."
                            className="h-9 w-full rounded-md border border-slate-200 bg-white pl-9 pr-3 text-sm text-slate-700 outline-none transition placeholder:text-slate-400 focus:border-[#587C8D] focus:ring-2 focus:ring-[#CBD9E6]/50"
                        />
                    </div>

                    <div className="flex items-center gap-2">
                        <span className="text-xs text-slate-400">
                            {
                                resultCount
                            }{" "}
                            kết quả
                        </span>

                        <button
                            type="button"
                            onClick={
                                onReset
                            }
                            title="Đặt lại bộ lọc"
                            aria-label="Đặt lại bộ lọc"
                            className="flex h-9 w-9 items-center justify-center rounded-md border border-slate-200 bg-white text-slate-400 transition hover:bg-slate-50 hover:text-slate-600"
                        >
                            <RotateCcw
                                size={14}
                            />
                        </button>
                    </div>
                </div>

                <div className="flex flex-col gap-3 border-t border-slate-100 pt-3 xl:flex-row xl:items-center xl:justify-between">
                    <FilterGroup
                        label="Trạng thái"
                        options={
                            statusOptions
                        }
                        selected={
                            selectedStatus
                        }
                        onChange={
                            onStatusChange
                        }
                    />

                    <FilterGroup
                        label="Mô hình"
                        options={
                            typeOptions
                        }
                        selected={
                            selectedType
                        }
                        onChange={
                            onTypeChange
                        }
                        dark
                    />
                </div>
            </div>
        </section>
    );
};

const FilterGroup = ({
    label,
    options,
    selected,
    onChange,
    dark = false,
}) => {
    return (
        <div className="flex flex-wrap items-center gap-1.5">
            <span className="mr-1 text-xs font-medium text-slate-500">
                {label}:
            </span>

            {options.map(
                (option) => {
                    const active =
                        option.value ===
                        selected;

                    return (
                        <button
                            key={
                                option.value
                            }
                            type="button"
                            onClick={() =>
                                onChange?.(
                                    option.value
                                )
                            }
                            className={`
                                h-8
                                rounded-md
                                border
                                px-3
                                text-xs
                                font-medium
                                transition-colors

                                ${active
                                    ? dark
                                        ? "border-[#2F416D] bg-[#2F416D] text-white"
                                        : "border-[#587C8D] bg-[#587C8D] text-white"
                                    : "border-slate-200 bg-white text-slate-500 hover:bg-slate-50 hover:text-slate-700"
                                }
                            `}
                        >
                            {
                                option.label
                            }{" "}
                            <span className="opacity-80">
                                (
                                {
                                    option.count
                                }
                                )
                            </span>
                        </button>
                    );
                }
            )}
        </div>
    );
};

export default ProviderFilterBar;
