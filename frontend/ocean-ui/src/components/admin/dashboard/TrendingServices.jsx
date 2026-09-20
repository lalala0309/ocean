
import {
    ArrowUpRight,
    Search,
} from "lucide-react";

const TrendingServices = () => {
    const items = [
        {
            keyword: "Dọn dẹp nhà theo giờ",
            category: "Vệ sinh",
            searches: "1.450",
            growth: "+24%",
        },
        {
            keyword: "Trang điểm cô dâu",
            category: "Làm đẹp",
            searches: "980",
            growth: "+15%",
        },
        {
            keyword: "Sửa bo mạch điều hòa",
            category: "Điện lạnh",
            searches: "820",
            growth: "+38%",
        },
    ];

    return (
        <section className="h-full overflow-hidden rounded-lg border border-slate-200 bg-white">

            {/* HEADER */}
            <div className="flex items-start justify-between border-b border-slate-100 px-5 py-4">
                <div>
                    <h2 className="text-sm font-semibold text-slate-900">
                        Dịch vụ được tìm kiếm nhiều
                    </h2>

                    <p className="mt-0.5 text-xs text-slate-400">
                        Xu hướng tìm kiếm trong tuần
                    </p>
                </div>

                <Search
                    size={17}
                    strokeWidth={1.7}
                    className="text-slate-400"
                />
            </div>

            {/* LIST */}
            <div className="divide-y divide-slate-100">
                {items.map(
                    (
                        item,
                        index,
                    ) => (
                        <div
                            key={item.keyword}
                            className="
                                flex
                                items-center
                                gap-4
                                px-5
                                py-3.5
                                transition-colors
                                hover:bg-slate-50/60
                            "
                        >
                            <span className="w-7 shrink-0 text-sm font-medium text-slate-400">
                                {String(
                                    index + 1,
                                ).padStart(
                                    2,
                                    "0",
                                )}
                            </span>

                            <div className="min-w-0 flex-1">
                                <p className="truncate text-sm font-medium text-slate-800">
                                    {item.keyword}
                                </p>

                                <p className="mt-0.5 text-xs text-slate-400">
                                    {item.category}
                                </p>
                            </div>

                            <div className="shrink-0 text-right">
                                <p className="text-sm font-medium text-slate-700">
                                    {item.searches}
                                </p>

                                <p className="mt-0.5 flex items-center justify-end gap-0.5 text-xs font-medium text-emerald-600">
                                    <ArrowUpRight
                                        size={12}
                                    />

                                    {item.growth}
                                </p>
                            </div>
                        </div>
                    ),
                )}
            </div>
        </section>
    );
};

export default TrendingServices;
