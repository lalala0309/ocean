
const DashboardStatCard = ({
    label,
    value,
    note,
    trend,
    trendType = "positive",
    accent = "default",
}) => {
    const accentClasses = {
        default: "bg-slate-400",
        success: "bg-emerald-500",
        warning: "bg-amber-500",
        danger: "bg-rose-500",
    };

    return (
        <div
            className="
                rounded-lg
                border
                border-slate-200
                bg-white
                p-4
                transition-colors
                hover:border-slate-300
            "
        >
            <div className="flex items-start justify-between gap-4">
                <div className="flex items-center gap-2">
                    <span
                        className={`
                            h-2
                            w-2
                            rounded-full
                            ${accentClasses[accent] || accentClasses.default}
                        `}
                    />

                    <p className="text-sm font-medium text-slate-500">
                        {label}
                    </p>
                </div>

                {trend ? (
                    <span
                        className={`
                            rounded-md
                            px-2
                            py-0.5
                            text-xs
                            font-semibold
                            ${trendType === "negative"
                                ? "bg-rose-50 text-rose-600"
                                : "bg-emerald-50 text-emerald-600"
                            }
                        `}
                    >
                        {trend}
                    </span>
                ) : null}
            </div>

            <p className="mt-3 text-[25px] font-semibold leading-none tracking-[-0.02em] text-slate-900">
                {value}
            </p>

            <p className="mt-2 text-xs leading-4 text-slate-400">
                {note}
            </p>
        </div>
    );
};

export default DashboardStatCard;
