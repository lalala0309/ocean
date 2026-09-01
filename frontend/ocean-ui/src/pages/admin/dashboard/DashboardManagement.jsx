
import DashboardHeader from "../../../components/admin/dashboard/DashboardHeader";
import DashboardStats from "../../../components/admin/dashboard/DashboardStats";
import PendingActions from "../../../components/admin/dashboard/PendingActions";
import RevenueChart from "../../../components/admin/dashboard/RevenueChart";
import SystemStatus from "../../../components/admin/dashboard/SystemStatus";
import TopProviders from "../../../components/admin/dashboard/TopProviders";
import TrendingServices from "../../../components/admin/dashboard/TrendingServices";

const DashboardManagement = () => {
    return (
        <div className="min-h-full w-full bg-slate-50 p-5 text-slate-900 xl:p-6">
            <div className="mx-auto max-w-[1600px] space-y-5">
                <DashboardHeader
                    onRefresh={() => {
                        console.log("Refresh dashboard");
                    }}
                />

                <DashboardStats />

                <div className="grid grid-cols-1 gap-5 xl:grid-cols-3">
                    <div className="xl:col-span-2">
                        <RevenueChart />
                    </div>

                    <SystemStatus
                        onViewDetails={() => {
                            console.log("Open system monitoring");
                        }}
                    />
                </div>

                <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
                    <div className="lg:col-span-2">
                        <TrendingServices />
                    </div>

                    <PendingActions />
                </div>

                <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
                    <TopProviders />

                    <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
                        <div className="flex items-start justify-between">
                            <div>
                                <h2 className="text-sm font-semibold text-slate-900">
                                    Tóm tắt hoạt động
                                </h2>
                                <p className="mt-1 text-[11px] text-slate-400">
                                    Một vài chỉ số vận hành đáng chú ý
                                </p>
                            </div>
                        </div>

                        <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-2 xl:grid-cols-4">
                            <MiniMetric label="Dịch vụ" value="12" />
                            <MiniMetric label="Đơn hoàn tất" value="128" />
                            <MiniMetric label="Tỷ lệ hủy" value="3,2%" />
                            <MiniMetric label="Đánh giá TB" value="4,7" />
                        </div>
                    </section>
                </div>
            </div>
        </div>
    );
};

const MiniMetric = ({ label, value }) => (
    <div className="rounded-lg bg-slate-50 p-3">
        <p className="text-[10px] text-slate-400">{label}</p>
        <p className="mt-1 text-lg font-semibold text-slate-800">{value}</p>
    </div>
);

export default DashboardManagement;
