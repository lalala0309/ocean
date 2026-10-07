import { Search, X } from "lucide-react";

export default function ChatToolbar({
    keyword,
    onKeywordChange,
    filters = [],
    onReset,
}) {
    const hasFilter =
        Boolean(keyword) ||
        filters.some((filter) => filter.value !== filter.defaultValue);

    return (
        <div className="flex flex-col gap-2 border-b border-[#E2E8F0] bg-white px-3 py-3 xl:flex-row xl:items-center">
            <div className="relative min-w-0 flex-1">
                <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                    value={keyword}
                    onChange={(event) => onKeywordChange(event.target.value)}
                    placeholder="Tìm kiếm..."
                    className="h-9 w-full rounded-md border border-[#DDE3EA] bg-white pl-9 pr-9 text-sm text-[#172033] outline-none placeholder:text-slate-400 focus:border-[#94A3B8] focus:ring-1 focus:ring-slate-200"
                />

                {keyword ? (
                    <button
                        type="button"
                        onClick={() => onKeywordChange("")}
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                        aria-label="Xóa từ khóa"
                    >
                        <X className="h-4 w-4" />
                    </button>
                ) : null}
            </div>

            <div className="flex flex-wrap items-center gap-2">
                {filters.map((filter) => (
                    <select
                        key={filter.key}
                        value={filter.value}
                        onChange={(event) => filter.onChange(event.target.value)}
                        className="h-9 rounded-md border border-[#DDE3EA] bg-white px-2.5 text-sm text-[#475569] outline-none focus:border-[#94A3B8]"
                    >
                        {filter.options.map((option) => (
                            <option key={option.value} value={option.value}>
                                {option.label}
                            </option>
                        ))}
                    </select>
                ))}

                {hasFilter ? (
                    <button
                        type="button"
                        onClick={onReset}
                        className="h-9 px-2 text-sm font-medium text-[#587C8D] hover:text-[#2F416D]"
                    >
                        Đặt lại
                    </button>
                ) : null}
            </div>
        </div>
    );
}
