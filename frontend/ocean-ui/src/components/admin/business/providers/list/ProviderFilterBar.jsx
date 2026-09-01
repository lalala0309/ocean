const FILTERS = [
    { key: "ALL", label: "Tất cả" },
    { key: "INDIVIDUAL", label: "Cá nhân" },
    { key: "ORGANIZATION", label: "Tổ chức" },
    { key: "ACTIVE", label: "Hoạt động" },
    { key: "LOCKED", label: "Đã khóa" },
    { key: "SUSPENDED", label: "Tạm ngưng" },
];

export default function ProviderFilterBar({
    activeFilter,
    onChange,
    getFilterCount,
}) {
    return (
        <div className="flex items-center gap-1 border-b border-border">
            {FILTERS.map((filter) => {
                const active =
                    activeFilter === filter.key;

                return (
                    <button
                        key={filter.key}
                        type="button"
                        onClick={() =>
                            onChange(filter.key)
                        }
                        className={`border-b-2 px-3 py-2.5 text-sm transition ${active
                            ? "border-primary font-medium text-primary"
                            : "border-transparent text-text-secondary hover:text-text"
                            }`}
                    >
                        {filter.label}

                        <span
                            className={`ml-1.5 text-xs ${active
                                ? "text-primary"
                                : "text-text-secondary"
                                }`}
                        >
                            {getFilterCount(filter.key)}
                        </span>
                    </button>
                );
            })}
        </div>
    );
}
