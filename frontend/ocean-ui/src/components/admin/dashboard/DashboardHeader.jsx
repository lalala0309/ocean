
import {
    CalendarDays,
    RefreshCw,
} from "lucide-react";

const formatToday = () => {
    const now = new Date();
    const dd = String(now.getDate()).padStart(2, "0");
    const mm = String(now.getMonth() + 1).padStart(2, "0");

    return `Hôm nay, ${dd}/${mm}/${now.getFullYear()}`;
};

const DashboardHeader = ({
    lastUpdated = "Vừa xong",
    onRefresh,
}) => {
    return (
        <div className="border-b border-slate-200 pb-4">
            <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">

                {/* LEFT */}
                <div className="min-w-0">
                    <div className="mb-1.5 flex items-center gap-2 text-xs font-medium text-slate-400">
                        <span>Admin</span>

                        <span className="text-slate-300">
                            /
                        </span>

                        <span className="text-slate-600">
                            Dashboard
                        </span>
                    </div>

                    <h1 className="text-[26px] font-semibold leading-tight tracking-[-0.02em] text-slate-900">
                        Tổng quan hệ thống
                    </h1>

                    <p className="mt-1.5 text-sm leading-5 text-slate-500">
                        Theo dõi hoạt động, doanh thu và các vấn đề cần xử lý của Ocean.
                    </p>
                </div>

                {/* RIGHT */}
                <div className="flex flex-wrap items-center gap-2">
                    <div
                        className="
                            hidden
                            h-9
                            items-center
                            gap-2
                            rounded-md
                            border
                            border-slate-200
                            bg-white
                            px-3
                            text-xs
                            text-slate-500
                            sm:flex
                        "
                    >
                        <CalendarDays
                            size={15}
                            strokeWidth={1.8}
                            className="text-slate-400"
                        />

                        <span>
                            {formatToday()}
                        </span>
                    </div>

                    <button
                        type="button"
                        onClick={onRefresh}
                        className="
                            inline-flex
                            h-9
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
                            hover:border-slate-300
                            hover:bg-slate-50
                            hover:text-slate-900
                        "
                    >
                        <RefreshCw
                            size={14}
                            strokeWidth={1.8}
                        />

                        <span>
                            Làm mới
                        </span>
                    </button>

                    <div
                        className="
                            flex
                            h-9
                            items-center
                            gap-2
                            rounded-md
                            border
                            border-emerald-200
                            bg-white
                            px-3
                            text-xs
                            font-medium
                            text-emerald-700
                        "
                    >
                        <span className="h-2 w-2 rounded-full bg-emerald-500" />

                        Hệ thống hoạt động
                    </div>
                </div>
            </div>

            <p className="mt-2 text-xs text-slate-400 lg:hidden">
                Cập nhật {lastUpdated}
            </p>
        </div>
    );
};

export default DashboardHeader;
