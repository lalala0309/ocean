
import {
    ChevronDown,
} from "lucide-react";

const revenueChartData = [
    {
        day: "T2",
        value: 3.2,
    },
    {
        day: "T3",
        value: 4.1,
    },
    {
        day: "T4",
        value: 3.8,
    },
    {
        day: "T5",
        value: 5.5,
    },
    {
        day: "T6",
        value: 6.8,
    },
    {
        day: "T7",
        value: 7.2,
    },
    {
        day: "CN",
        value: 4.8,
    },
];

const RevenueChart = () => {
    const max = Math.max(
        ...revenueChartData.map(
            (item) => item.value,
        ),
    );

    return (
        <section className="h-full rounded-lg border border-slate-200 bg-white p-5">

            {/* HEADER */}
            <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <div>
                    <h2 className="text-sm font-semibold text-slate-900">
                        Doanh thu theo ngày
                    </h2>

                    <div className="mt-2 flex items-center gap-2.5">
                        <span className="text-[22px] font-semibold tracking-tight text-slate-900">
                            35,4 triệu đ
                        </span>

                        <span className="text-xs font-semibold text-emerald-600">
                            +12,5%
                        </span>
                    </div>
                </div>

                <button
                    type="button"
                    className="
                        flex
                        h-8
                        items-center
                        gap-2
                        rounded-md
                        border
                        border-slate-200
                        bg-white
                        px-3
                        text-xs
                        font-medium
                        text-slate-600
                        transition-colors
                        hover:bg-slate-50
                    "
                >
                    Tuần này

                    <ChevronDown
                        size={14}
                        strokeWidth={1.7}
                    />
                </button>
            </div>

            {/* CHART */}
            <div className="mt-5">
                <div className="relative h-[210px] border-b border-slate-200">

                    {/* GRID */}
                    <div className="pointer-events-none absolute inset-0 flex flex-col justify-between">
                        {[0, 1, 2, 3].map(
                            (line) => (
                                <div
                                    key={line}
                                    className="border-t border-dashed border-slate-100"
                                />
                            ),
                        )}
                    </div>

                    {/* BARS */}
                    <div className="relative z-10 flex h-full items-end gap-4 px-4">
                        {revenueChartData.map(
                            (item, index) => {
                                const isLast =
                                    index ===
                                    revenueChartData.length - 1;

                                return (
                                    <div
                                        key={item.day}
                                        className="group flex h-full flex-1 items-end justify-center"
                                    >
                                        <div className="relative w-full max-w-[38px]">
                                            <div
                                                className={`
                                                    w-full
                                                    rounded-t-[3px]
                                                    transition-colors
                                                    duration-150
                                                    ${isLast
                                                        ? "bg-[#587C8D]"
                                                        : "bg-[#CBD9E6] group-hover:bg-[#587C8D]"
                                                    }
                                                `}
                                                style={{
                                                    height: `${Math.max(
                                                        (item.value / max) * 178,
                                                        16,
                                                    )}px`,
                                                }}
                                            />

                                            <div
                                                className="
                                                    pointer-events-none
                                                    absolute
                                                    -top-8
                                                    left-1/2
                                                    -translate-x-1/2
                                                    whitespace-nowrap
                                                    rounded-md
                                                    bg-slate-900
                                                    px-2
                                                    py-1
                                                    text-xs
                                                    font-medium
                                                    text-white
                                                    opacity-0
                                                    transition-opacity
                                                    group-hover:opacity-100
                                                "
                                            >
                                                {item.value}M
                                            </div>
                                        </div>
                                    </div>
                                );
                            },
                        )}
                    </div>
                </div>

                <div className="mt-2 flex gap-4 px-4">
                    {revenueChartData.map(
                        (item) => (
                            <span
                                key={item.day}
                                className="flex-1 text-center text-xs font-medium text-slate-400"
                            >
                                {item.day}
                            </span>
                        ),
                    )}
                </div>
            </div>
        </section>
    );
};

export default RevenueChart;
