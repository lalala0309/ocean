import DashboardHeader from "../../../components/admin/dashboard/DashboardHeader";

import DashboardStats from "../../../components/admin/dashboard/DashboardStats";

import PendingActions from "../../../components/admin/dashboard/PendingActions";

import RevenueChart from "../../../components/admin/dashboard/RevenueChart";

import SystemStatus from "../../../components/admin/dashboard/SystemStatus";

import TopProviders from "../../../components/admin/dashboard/TopProviders";

import TrendingServices from "../../../components/admin/dashboard/TrendingServices";

const DashboardManagement = () => {
    return (
        <div className="min-h-full w-full px-3 text-slate-900 md:px-4 xl:px-5">
            <div className="mx-auto max-w-[1600px] space-y-2">

                {/* HEADER */}
                <DashboardHeader
                    onRefresh={() => {
                        console.log(
                            "Refresh dashboard",
                        );
                    }}
                />

                {/* KPI */}
                <DashboardStats />

                {/* REVENUE + SYSTEM */}
                <div className="grid grid-cols-1 gap-2 xl:grid-cols-3">
                    <div className="xl:col-span-2">
                        <RevenueChart />
                    </div>

                    <SystemStatus
                        onViewDetails={() => {
                            console.log(
                                "Open system monitoring",
                            );
                        }}
                    />
                </div>

                {/* TRENDING + PENDING */}
                <div className="grid grid-cols-1 gap-2 lg:grid-cols-3">
                    <div className="lg:col-span-2">
                        <TrendingServices />
                    </div>

                    <PendingActions />
                </div>

                {/* PROVIDERS + SUMMARY */}
                <div className="grid grid-cols-1 gap-2 lg:grid-cols-2">
                    <TopProviders />

                    <ActivitySummary />
                </div>
            </div>
        </div>
    );
};

const ActivitySummary = () => {
    return (
        <section className="rounded-lg border border-slate-200 bg-white p-5">
            <div>
                <h2 className="text-sm font-semibold text-slate-900">
                    Tóm tắt hoạt động
                </h2>

                <p className="mt-0.5 text-xs text-slate-400">
                    Một vài chỉ số vận hành đáng chú ý
                </p>
            </div>

            <div className="mt-5 grid grid-cols-2 divide-x divide-slate-200 sm:grid-cols-4 lg:grid-cols-2 xl:grid-cols-4">
                <MiniMetric
                    label="Dịch vụ"
                    value="12"
                />

                <MiniMetric
                    label="Đơn hoàn tất"
                    value="128"
                />

                <MiniMetric
                    label="Tỷ lệ hủy"
                    value="3,2%"
                />

                <MiniMetric
                    label="Đánh giá TB"
                    value="4,7"
                />
            </div>
        </section>
    );
};

const MiniMetric = ({
    label,
    value,
}) => {
    return (
        <div className="px-4 first:pl-0 last:pr-0">
            <p className="text-xs text-slate-400">
                {label}
            </p>

            <p className="mt-1 text-xl font-semibold tracking-tight text-slate-800">
                {value}
            </p>
        </div>
    );
};

export default DashboardManagement;
