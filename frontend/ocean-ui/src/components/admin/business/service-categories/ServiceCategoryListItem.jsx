const formatCode = (id) =>
    `DV${String(id).padStart(
        2,
        "0"
    )}`;

const ServiceCategoryListItem = ({
    category,
    selected,
    onSelect,
}) => {
    return (
        <button
            type="button"
            aria-pressed={selected}
            onClick={() =>
                onSelect(category)
            }
            className={`
                relative
                flex
                w-full
                items-center
                border-b
                border-[#E2E8F0]
                px-4
                py-2.5
                text-left

                transition-colors
                duration-150

                ${
                    selected
                        ? "bg-[#EDF3F8]"
                        : "bg-white hover:bg-[#F8FAFC]"
                }
            `}
        >
            <span
                className={`
                    absolute
                    bottom-2
                    left-0
                    top-2
                    w-[3px]
                    rounded-r-full

                    transition-all
                    duration-150

                    ${
                        selected
                            ? "bg-[#2F416D] opacity-100"
                            : "bg-transparent opacity-0"
                    }
                `}
            />

            <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                    <span
                        className="
                            shrink-0
                            font-mono
                            text-[11px]
                            font-medium
                            text-[#587C8D]
                        "
                    >
                        {formatCode(
                            category.categoryId
                        )}
                    </span>

                    <span
                        className={`
                            truncate
                            text-[13px]

                            ${
                                selected
                                    ? "font-semibold text-[#2F416D]"
                                    : "font-medium text-[#172033]"
                            }
                        `}
                    >
                        {category.name}
                    </span>
                </div>

                <p
                    className="
                        mt-1
                        pl-[44px]
                        text-[12px]
                        text-[#64748B]
                    "
                >
                    {Number(
                        category.partnerCount ??
                            0
                    )}{" "}
                    nhà cung cấp
                </p>
            </div>
        </button>
    );
};

export default ServiceCategoryListItem;
