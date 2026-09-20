
import {
    AlertCircle,
    ChevronRight,
    FileCheck2,
    WalletCards,
} from "lucide-react";

const PendingActions = () => {
    const items = [
        {
            title: "Đăng ký kinh doanh",
            description: "Hồ sơ chờ duyệt",
            count: 3,
            icon: FileCheck2,
            tone: "amber",
        },
        {
            title: "Yêu cầu hoàn tiền",
            description: "Cần kiểm tra",
            count: 5,
            icon: WalletCards,
            tone: "rose",
        },
        {
            title: "Khiếu nại",
            description: "Case chưa xử lý",
            count: 2,
            icon: AlertCircle,
            tone: "slate",
        },
    ];

    const tones = {
        amber: {
            icon: "bg-amber-50 text-amber-600",
            badge: "bg-amber-50 text-amber-700",
        },

        rose: {
            icon: "bg-rose-50 text-rose-600",
            badge: "bg-rose-50 text-rose-700",
        },

        slate: {
            icon: "bg-slate-100 text-slate-600",
            badge: "bg-slate-100 text-slate-600",
        },
    };

    return (
        <section className="h-full overflow-hidden rounded-lg border border-slate-200 bg-white">

            {/* HEADER */}
            <div className="border-b border-slate-100 px-5 py-4">
                <h2 className="text-sm font-semibold text-slate-900">
                    Cần xử lý
                </h2>

                <p className="mt-0.5 text-xs text-slate-400">
                    Các tác vụ đang chờ quản trị viên
                </p>
            </div>

            {/* LIST */}
            <div className="divide-y divide-slate-100">
                {items.map((item) => {
                    const Icon =
                        item.icon;

                    const tone =
                        tones[item.tone];

                    return (
                        <button
                            key={item.title}
                            type="button"
                            className="
                                group
                                flex
                                w-full
                                items-center
                                gap-3
                                px-5
                                py-3.5
                                text-left
                                transition-colors
                                hover:bg-slate-50/60
                            "
                        >
                            <div
                                className={`
                                    flex
                                    h-9
                                    w-9
                                    shrink-0
                                    items-center
                                    justify-center
                                    rounded-md
                                    ${tone.icon}
                                `}
                            >
                                <Icon
                                    size={16}
                                    strokeWidth={1.8}
                                />
                            </div>

                            <div className="min-w-0 flex-1">
                                <p className="truncate text-sm font-medium text-slate-800">
                                    {item.title}
                                </p>

                                <p className="mt-0.5 text-xs text-slate-400">
                                    {item.description}
                                </p>
                            </div>

                            <span
                                className={`
                                    min-w-[28px]
                                    rounded-full
                                    px-2
                                    py-1
                                    text-center
                                    text-xs
                                    font-semibold
                                    ${tone.badge}
                                `}
                            >
                                {item.count}
                            </span>

                            <ChevronRight
                                size={15}
                                className="text-slate-300 transition group-hover:translate-x-0.5 group-hover:text-slate-500"
                            />
                        </button>
                    );
                })}
            </div>
        </section>
    );
};

export default PendingActions;
