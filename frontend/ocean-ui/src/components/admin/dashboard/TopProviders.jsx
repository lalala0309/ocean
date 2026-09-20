
import {
    Star,
} from "lucide-react";

const TopProviders = () => {
    const providers = [
        {
            name: "Thẩm Mỹ Viện HouseSpa",
            orders: 142,
            revenue: "86,4M đ",
            rating: "4.9",
        },
        {
            name: "CleanPro Việt Nam",
            orders: 98,
            revenue: "42,0M đ",
            rating: "4.8",
        },
        {
            name: "Chuyên Viên Makeup Tô An",
            orders: 19,
            revenue: "9,5M đ",
            rating: "4.5",
        },
    ];

    return (
        <section className="h-full overflow-hidden rounded-lg border border-slate-200 bg-white">

            {/* HEADER */}
            <div className="border-b border-slate-100 px-5 py-4">
                <h2 className="text-sm font-semibold text-slate-900">
                    Đối tác tiêu biểu
                </h2>

                <p className="mt-0.5 text-xs text-slate-400">
                    Xếp theo doanh thu tuần
                </p>
            </div>

            {/* LIST */}
            <div className="divide-y divide-slate-100">
                {providers.map(
                    (
                        provider,
                        index,
                    ) => (
                        <div
                            key={provider.name}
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
                            <span
                                className={`
                                    w-5
                                    shrink-0
                                    text-sm
                                    font-semibold
                                    ${index === 0
                                        ? "text-[#2F416D]"
                                        : "text-slate-400"
                                    }
                                `}
                            >
                                {index + 1}
                            </span>

                            <div className="min-w-0 flex-1">
                                <p className="truncate text-sm font-medium text-slate-800">
                                    {provider.name}
                                </p>

                                <p className="mt-0.5 text-xs text-slate-400">
                                    {provider.orders} đơn thành công
                                </p>
                            </div>

                            <div className="shrink-0 text-right">
                                <p className="text-sm font-semibold text-slate-800">
                                    {provider.revenue}
                                </p>

                                <div className="mt-0.5 flex items-center justify-end gap-1 text-xs text-slate-500">
                                    <Star
                                        size={12}
                                        fill="currentColor"
                                        className="text-amber-400"
                                    />

                                    <span>
                                        {provider.rating}
                                    </span>
                                </div>
                            </div>
                        </div>
                    ),
                )}
            </div>
        </section>
    );
};

export default TopProviders;
