import {
    RefreshCw,
    Users,
} from "lucide-react";

const UserPageHeader = ({
    totalUsers = 0,
    activeUsers = 0,
    loading = false,
    onRefresh,
}) => {
    return (
        <div className="border-b border-slate-200 pb-4">
            <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">

                <div>
                    <div className="mb-1.5 flex items-center gap-2 text-xs font-medium text-slate-400">
                        <span>
                            Admin
                        </span>

                        <span className="text-slate-300">
                            /
                        </span>

                        <span>
                            Nghiệp vụ
                        </span>

                        <span className="text-slate-300">
                            /
                        </span>

                        <span className="text-slate-600">
                            Người dùng
                        </span>
                    </div>

                    <h1 className="text-[26px] font-semibold leading-tight tracking-[-0.02em] text-slate-900">
                        Quản lý người dùng
                    </h1>

                    <p className="mt-1.5 text-sm text-slate-500">
                        Theo dõi tài khoản khách hàng và trạng thái hoạt động trên Ocean.
                    </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                    <div className="flex h-9 items-center gap-2 rounded-md border border-slate-200 bg-white px-3 text-xs text-slate-500">
                        <Users
                            size={15}
                            strokeWidth={1.8}
                            className="text-[#587C8D]"
                        />

                        <span>
                            Tổng
                        </span>

                        <span className="font-semibold text-slate-800">
                            {totalUsers}
                        </span>

                        <span className="text-slate-300">
                            /
                        </span>

                        <span>
                            Hoạt động
                        </span>

                        <span className="font-semibold text-emerald-600">
                            {activeUsers}
                        </span>
                    </div>

                    <button
                        type="button"
                        onClick={onRefresh}
                        disabled={loading}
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
                            hover:bg-slate-50
                            disabled:cursor-not-allowed
                            disabled:opacity-50
                        "
                    >
                        <RefreshCw
                            size={14}
                            strokeWidth={1.8}
                            className={
                                loading
                                    ? "animate-spin"
                                    : ""
                            }
                        />

                        Làm mới
                    </button>
                </div>
            </div>
        </div>
    );
};

export default UserPageHeader;
