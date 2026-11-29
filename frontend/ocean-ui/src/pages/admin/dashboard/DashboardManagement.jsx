import { useEffect, useState } from "react";

import {
    getBookingStatistics,
    getServiceOverview,
} from "../../../api/admin/AdminStatisticsApi";

import DashboardHeader from "../../../components/admin/dashboard/DashboardHeader";

import DashboardStats from "../../../components/admin/dashboard/DashboardStats";

import PendingActions from "../../../components/admin/dashboard/PendingActions";

import RevenueChart from "../../../components/admin/dashboard/RevenueChart";

import BookingChart from "../../../components/admin/dashboard/BookingChart";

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

                {/* REVENUE + BOOKING */}
                <div className="grid grid-cols-1 gap-2 xl:grid-cols-3">
                    <div className="xl:col-span-2">
                        <RevenueChart />
                    </div>

                    <BookingChart />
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
    const [booking, setBooking] = useState(null);
    const [overview, setOverview] = useState(null);

    useEffect(() => {
        let ignore = false;

        const load = async () => {
            // Gọi song song; một API lỗi không làm hỏng các chỉ số còn lại.
            const [bookingResult, overviewResult] =
                await Promise.allSettled([
                    // Đơn hoàn tất và tỷ lệ hủy tính trong tháng này.
                    getBookingStatistics("MONTH"),
                    getServiceOverview(),
                ]);

            if (ignore) return;

            if (bookingResult.status === "fulfilled") {
                setBooking(bookingResult.value);
            }

            if (overviewResult.status === "fulfilled") {
                setOverview(overviewResult.value);
            }

            [bookingResult, overviewResult].forEach((result) => {
                if (result.status === "rejected") {
                    console.error(
                        "Không tải được tóm tắt hoạt động:",
                        result.reason,
                    );
                }
            });
        };

        load();

        return () => {
            ignore = true;
        };
    }, []);

    const completed = booking ? String(booking.completed) : "—";

    const cancelRate = booking
        ? `${Number(booking.cancelRate).toLocaleString("vi-VN", {
            maximumFractionDigits: 1,
        })}%`
        : "—";

    const serviceCount = overview
        ? Number(overview.serviceCount).toLocaleString("vi-VN")
        : "—";

    // Chưa có lượt đánh giá nào thì hiện "—" thay vì 0.
    const ratingAvg =
        overview && Number(overview.ratingCount) > 0
            ? Number(overview.ratingAvg).toLocaleString("vi-VN", {
                minimumFractionDigits: 1,
                maximumFractionDigits: 1,
            })
            : "—";

    return (
        <section className="rounded-lg border border-slate-200 bg-white p-5">
            <div>
                <h2 className="text-sm font-semibold text-slate-900">
                    Tóm tắt hoạt động
                </h2>

                <p className="mt-0.5 text-xs text-slate-400">
                    Đơn hoàn tất và tỷ lệ hủy tính trong tháng này
                </p>
            </div>

            <div className="mt-5 grid grid-cols-2 divide-x divide-slate-200 sm:grid-cols-4 lg:grid-cols-2 xl:grid-cols-4">
                <MiniMetric
                    label="Dịch vụ"
                    value={serviceCount}
                />

                <MiniMetric
                    label="Đơn hoàn tất"
                    value={completed}
                />

                <MiniMetric
                    label="Tỷ lệ hủy"
                    value={cancelRate}
                />

                <MiniMetric
                    label="Đánh giá TB"
                    value={ratingAvg}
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