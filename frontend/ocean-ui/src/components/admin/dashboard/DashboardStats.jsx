
import DashboardStatCard from "./DashboardStatCard";

const DashboardStats = () => {
    return (
        <section>
            <div className="mb-3">
                <h2 className="text-sm font-semibold text-slate-900">
                    Chỉ số chính
                </h2>

                <p className="mt-0.5 text-xs text-slate-400">
                    Các số liệu quan trọng trong ngày
                </p>
            </div>

            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 xl:grid-cols-4">
                <DashboardStatCard
                    label="Doanh thu sàn"
                    value="4,85 triệu đ"
                    note="Hôm nay"
                    trend="+12,5%"
                    accent="success"
                />

                <DashboardStatCard
                    label="Booking mới"
                    value="32"
                    note="Tăng 4 đơn so với hôm qua"
                    trend="+4"
                />

                <DashboardStatCard
                    label="Khách hàng"
                    value="1.240"
                    note="Tổng tài khoản đang hoạt động"
                />

                <DashboardStatCard
                    label="Nhà cung cấp"
                    value="86"
                    note="Đối tác đang hoạt động"
                />
            </div>
        </section>
    );
};

export default DashboardStats;
