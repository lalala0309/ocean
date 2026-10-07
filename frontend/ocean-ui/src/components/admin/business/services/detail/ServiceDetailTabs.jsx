const TABS = [
    {
        key: "INFORMATION",
        label: "Thông tin",
    },
    {
        key: "PACKAGES",
        label: "Gói dịch vụ",
    },
    {
        key: "REVIEWS",
        label: "Đánh giá",
    },
];


export default function ServiceDetailTabs({
    activeTab,
    onChange,
    packageCount = 0,
    reviewCount = 0,
}) {
    return (
        <div
            className="
                flex
                border-b
                border-slate-200
            "
        >
            {TABS.map(
                (tab) => {
                    const active =
                        activeTab ===
                        tab.key;

                    let count =
                        null;

                    if (
                        tab.key ===
                        "PACKAGES"
                    ) {
                        count =
                            packageCount;
                    }

                    if (
                        tab.key ===
                        "REVIEWS"
                    ) {
                        count =
                            reviewCount;
                    }

                    return (
                        <button
                            key={
                                tab.key
                            }
                            type="button"
                            onClick={() =>
                                onChange(
                                    tab.key
                                )
                            }
                            className={`
                                border-b-2
                                px-4 py-3
                                text-sm
                                font-medium
                                transition
                                ${active
                                    ? "border-[#2F416D] text-[#2F416D]"
                                    : "border-transparent text-slate-500 hover:text-slate-700"
                                }
                            `}
                        >
                            {tab.label}

                            {count !==
                                null && (
                                    <span
                                        className="
                                        ml-1.5
                                        text-xs
                                        text-slate-400
                                    "
                                    >
                                        ({count})
                                    </span>
                                )}
                        </button>
                    );
                }
            )}
        </div>
    );
}
