const FILTERS = [
    {
        key: "ALL",
        label: "Tất cả",
    },
    {
        key: "ORGANIZATION",
        label: "Tập thể",
    },
    {
        key: "INDIVIDUAL",
        label: "Cá nhân",
    },
];

const ProviderTypeFilter = ({
    value = "ALL",
    onChange,
}) => {
    return (
        <div className="inline-flex h-9 shrink-0 items-center rounded-lg border border-[#CBD9E6] bg-[#F4F7FA] p-1">
            {FILTERS.map(
                (filter) => {
                    const active =
                        filter.key ===
                        value;

                    return (
                        <button
                            key={
                                filter.key
                            }
                            type="button"
                            onClick={() =>
                                onChange(
                                    filter.key
                                )
                            }
                            className={`
                                h-7
                                rounded-md
                                px-3
                                text-[12px]
                                font-medium
                                transition-all
                                duration-150

                                ${
                                    active
                                        ? "bg-[#2F416D] text-white"
                                        : "text-[#587C8D] hover:bg-white hover:text-[#2F416D]"
                                }
                            `}
                        >
                            {
                                filter.label
                            }
                        </button>
                    );
                }
            )}
        </div>
    );
};

export default ProviderTypeFilter;
