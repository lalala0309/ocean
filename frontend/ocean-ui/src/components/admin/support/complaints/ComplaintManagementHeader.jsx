import { RefreshCcw } from "lucide-react";

export default function ComplaintManagementHeader({
    total,
    pending,
    reviewing,
    resolved,
    rejected,
    loading,
    onRefresh,
}) {
    return (
        <div className="flex min-h-[42px] shrink-0 items-center justify-between gap-3">
            <div className="min-w-0">
                <h1 className="text-[15px] font-bold text-navy">
                    Quản lý khiếu nại
                </h1>

                <p className="mt-0.5 text-[12px] text-teal">
                    Tiếp nhận, kiểm tra và xử lý khiếu nại từ khách hàng
                </p>
            </div>

            <div className="flex shrink-0 items-center gap-4">
                <div className="hidden items-center gap-3 text-[11px] md:flex">
                    <span className="text-teal">
                        Tổng <b className="text-navy">{total}</b>
                    </span>

                    <span className="text-teal">
                        Chờ <b className="text-amber-600">{pending}</b>
                    </span>

                    <span className="text-teal">
                        Xử lý <b className="text-blue-600">{reviewing}</b>
                    </span>

                    <span className="text-teal">
                        Xong <b className="text-emerald-600">{resolved}</b>
                    </span>

                    <span className="text-teal">
                        Từ chối <b className="text-rose-600">{rejected}</b>
                    </span>
                </div>

                <button
                    type="button"
                    onClick={onRefresh}
                    disabled={loading}
                    className="flex h-8 items-center gap-1.5 rounded-md border border-sky bg-white px-3 text-[11px] font-semibold text-navy transition hover:bg-beige disabled:opacity-50"
                >
                    <RefreshCcw size={13} className={loading ? "animate-spin" : ""} />
                    Làm mới
                </button>
            </div>
        </div>
    );
}
