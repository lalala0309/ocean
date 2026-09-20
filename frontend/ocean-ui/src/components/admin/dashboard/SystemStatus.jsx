
import {
    ChevronRight,
    Server,
} from "lucide-react";

const SystemStatus = ({
    onViewDetails,
}) => {
    return (
        <section className="h-full rounded-lg border border-slate-200 bg-white p-5">

            {/* HEADER */}
            <div className="flex items-start justify-between gap-3">
                <div>
                    <h2 className="text-sm font-semibold text-slate-900">
                        Trạng thái hệ thống
                    </h2>

                    <p className="mt-0.5 text-xs text-slate-400">
                        Giám sát các service chính
                    </p>
                </div>

                <button
                    type="button"
                    onClick={onViewDetails}
                    className="
                        inline-flex
                        items-center
                        gap-1
                        text-xs
                        font-medium
                        text-[#587C8D]
                        transition-colors
                        hover:text-[#2F416D]
                    "
                >
                    Chi tiết

                    <ChevronRight
                        size={14}
                    />
                </button>
            </div>

            {/* SUMMARY */}
            <div className="mt-5 flex items-center gap-3 border-b border-slate-100 pb-4">
                <div
                    className="
                        flex
                        h-10
                        w-10
                        shrink-0
                        items-center
                        justify-center
                        rounded-md
                        border
                        border-slate-200
                        text-[#587C8D]
                    "
                >
                    <Server
                        size={18}
                        strokeWidth={1.7}
                    />
                </div>

                <div className="min-w-0">
                    <div className="flex items-center gap-2">
                        <span className="text-sm font-semibold text-slate-800">
                            Hệ thống ổn định
                        </span>

                        <span className="h-2 w-2 rounded-full bg-emerald-500" />
                    </div>

                    <p className="mt-1 text-xs text-slate-400">
                        11/12 service đang hoạt động
                    </p>
                </div>
            </div>

            {/* METRICS */}
            <div className="mt-4 grid grid-cols-4 divide-x divide-slate-200">
                <StatusValue
                    label="UP"
                    value="11"
                    className="text-emerald-600"
                />

                <StatusValue
                    label="DEGRADED"
                    value="1"
                    className="text-amber-600"
                />

                <StatusValue
                    label="DOWN"
                    value="0"
                    className="text-rose-600"
                />

                <StatusValue
                    label="P95"
                    value="420ms"
                    className="text-slate-800"
                />
            </div>
        </section>
    );
};

const StatusValue = ({
    label,
    value,
    className,
}) => (
    <div className="px-2 text-center first:pl-0 last:pr-0">
        <p className="text-[11px] font-medium uppercase tracking-wide text-slate-400">
            {label}
        </p>

        <p
            className={`
                mt-1.5
                text-base
                font-semibold
                ${className}
            `}
        >
            {value}
        </p>
    </div>
);

export default SystemStatus;
