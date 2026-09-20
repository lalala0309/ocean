const ProviderDetailTabs = ({
    activeTab = "information",
    onChange,
    isOrganization = false,
}) => {
    const tabs = [
        {
            key: "information",
            label: "Thông tin",
        },
        {
            key: "categories",
            label: "Danh mục",
        },
        {
            key: "services",
            label: "Dịch vụ",
        },
        ...(isOrganization
            ? [
                {
                    key: "staff",
                    label: "Nhân sự",
                },
            ]
            : []),
    ];

    return (
        <div className="flex flex-wrap gap-1 border-b border-slate-200">
            {tabs.map(
                (tab) => {
                    const active =
                        activeTab ===
                        tab.key;

                    return (
                        <button
                            key={
                                tab.key
                            }
                            type="button"
                            onClick={() =>
                                onChange?.(
                                    tab.key
                                )
                            }
                            className={`
                                border-b-2
                                px-4
                                py-2.5
                                text-sm
                                font-medium
                                transition-colors

                                ${active
                                    ? "border-[#2F416D] text-[#2F416D]"
                                    : "border-transparent text-slate-400 hover:text-slate-600"
                                }
                            `}
                        >
                            {
                                tab.label
                            }
                        </button>
                    );
                }
            )}
        </div>
    );
};

export default ProviderDetailTabs;
