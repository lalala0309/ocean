import {
    RefreshCw,
    Store,
} from "lucide-react";

const ProviderPageHeader = ({
    totalProviders = 0,
    activeProviders = 0,
    loading = false,
    onRefresh,
}) => {
    return (
        <header className="flex flex-col gap-3 border-b border-slate-200 pb-3 lg:flex-row lg:items-end lg:justify-between">
            <div>
                <p className="text-xs font-medium text-[#587C8D]">
                    Admin / Nghiệp vụ / Nhà cung cấp
                </p>

                <h1 className="mt-1 text-[26px] font-semibold tracking-tight text-[#172033]">
                    Quản lý nhà cung cấp
                </h1>

                <p className="mt-1 text-sm text-slate-500">
                    Theo dõi và quản lý tài khoản nhà cung cấp trên hệ thống.
                </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
                <div className="flex h-9 items-center gap-2 rounded-md border border-slate-200 bg-white px-3">
                    <Store
                        size={14}
                        strokeWidth={
                            1.8
                        }
                        className="text-[#587C8D]"
                    />

                    <span className="text-xs text-slate-500">
                        Tổng
                    </span>

                    <span className="text-sm font-semibold text-[#172033]">
                        {
                            totalProviders
                        }
                    </span>
                </div>

                <div className="flex h-9 items-center gap-2 rounded-md border border-emerald-200 bg-white px-3">
                    <span className="h-2 w-2 rounded-full bg-emerald-500" />

                    <span className="text-xs text-slate-500">
                        Hoạt động
                    </span>

                    <span className="text-sm font-semibold text-[#172033]">
                        {
                            activeProviders
                        }
                    </span>
                </div>

                <button
                    type="button"
                    onClick={
                        onRefresh
                    }
                    disabled={
                        loading
                    }
                    className="flex h-9 items-center gap-2 rounded-md border border-slate-200 bg-white px-3 text-xs font-medium text-slate-600 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
                >
                    <RefreshCw
                        size={14}
                        className={
                            loading
                                ? "animate-spin"
                                : ""
                        }
                    />

                    Làm mới
                </button>
            </div>
        </header>
    );
};

export default ProviderPageHeader;
