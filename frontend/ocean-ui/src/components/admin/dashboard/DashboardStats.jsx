import { useEffect, useState } from "react";

import {
    getActiveCustomerCount,
    getActiveProviderCount,
    getBookingStatistics,
    getRevenueStatistics,
} from "../../../api/admin/AdminStatisticsApi";

import DashboardStatCard from "./DashboardStatCard";

// 121400 -> "121,4 nghìn VNĐ", 1570000 -> "1,57 triệu VNĐ"
const formatMoney = (value) => {
    const amount = Number(value) || 0;

    const format = (number) =>
        number.toLocaleString("vi-VN", { maximumFractionDigits: 2 });

    if (amount >= 1_000_000_000) {
        return `${format(amount / 1_000_000_000)} tỷ VNĐ`;
    }

    if (amount >= 1_000_000) {
        return `${format(amount / 1_000_000)} triệu VNĐ`;
    }

    if (amount >= 1_000) {
        return `${format(amount / 1_000)} nghìn VNĐ`;
    }

    return `${format(amount)} VNĐ`;
};

// 1240 -> "1.240"
const formatCount = (data) =>
    data ? Number(data.count || 0).toLocaleString("vi-VN") : "—";

const DashboardStats = () => {
    const [revenue, setRevenue] = useState(null);
    const [booking, setBooking] = useState(null);
    const [customers, setCustomers] = useState(null);
    const [providers, setProviders] = useState(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        let ignore = false;

        const load = async () => {
            // Gọi song song; một API lỗi không làm hỏng các thẻ còn lại.
            const [
                revenueResult,
                bookingResult,
                customerResult,
                providerResult,
            ] = await Promise.allSettled([
                getRevenueStatistics("WEEK"),
                getBookingStatistics("WEEK"),
                getActiveCustomerCount(),
                getActiveProviderCount(),
            ]);

            if (ignore) return;

            if (revenueResult.status === "fulfilled") {
                setRevenue(revenueResult.value);
            }

            if (bookingResult.status === "fulfilled") {
                setBooking(bookingResult.value);
            }

            if (customerResult.status === "fulfilled") {
                setCustomers(customerResult.value);
            }

            if (providerResult.status === "fulfilled") {
                setProviders(providerResult.value);
            }

            [
                revenueResult,
                bookingResult,
                customerResult,
                providerResult,
            ].forEach((result) => {
                if (result.status === "rejected") {
                    console.error(
                        "Không tải được chỉ số dashboard:",
                        result.reason,
                    );
                }
            });

            setLoading(false);
        };

        load();

        return () => {
            ignore = true;
        };
    }, []);

    // ===== Doanh thu sàn: hôm nay so với hôm qua =====
    let revenueValue = "—";
    let revenueNote = loading ? "Đang tải..." : "Không tải được dữ liệu";
    let revenueTrend;
    let revenueTrendType = "positive";

    if (revenue) {
        const today = Number(revenue.todayPlatformFee) || 0;
        const yesterday = Number(revenue.yesterdayPlatformFee) || 0;

        revenueValue = formatMoney(today);
        revenueNote = `Hôm qua ${formatMoney(yesterday)}`;

        if (yesterday > 0) {
            const percent = ((today - yesterday) / yesterday) * 100;

            revenueTrend = `${percent >= 0 ? "+" : ""}${percent.toLocaleString(
                "vi-VN",
                { maximumFractionDigits: 1 },
            )}%`;

            revenueTrendType = percent >= 0 ? "positive" : "negative";
        }
    }

    // ===== Booking mới: hôm nay so với hôm qua =====
    let bookingValue = "—";
    let bookingNote = loading ? "Đang tải..." : "Không tải được dữ liệu";
    let bookingTrend;
    let bookingTrendType = "positive";

    if (booking) {
        const today = Number(booking.todayCount) || 0;
        const yesterday = Number(booking.yesterdayCount) || 0;
        const diff = today - yesterday;

        bookingValue = String(today);

        if (diff > 0) {
            bookingNote = `Tăng ${diff} đơn so với hôm qua`;
            bookingTrend = `+${diff}`;
        } else if (diff < 0) {
            bookingNote = `Giảm ${Math.abs(diff)} đơn so với hôm qua`;
            bookingTrend = String(diff);
            bookingTrendType = "negative";
        } else {
            bookingNote = "Bằng hôm qua";
        }
    }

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
                    value={
                        <>
                            {revenueValue}

                            {revenue && (
                                <span className="ml-2 text-xs font-normal tracking-normal text-slate-400">
                                    Hôm nay
                                </span>
                            )}
                        </>
                    }
                    note={revenueNote}
                    trend={revenueTrend}
                    trendType={revenueTrendType}
                    accent="success"
                />

                <DashboardStatCard
                    label="Booking mới"
                    value={bookingValue}
                    note={bookingNote}
                    trend={bookingTrend}
                    trendType={bookingTrendType}
                />

                <DashboardStatCard
                    label="Khách hàng"
                    value={formatCount(customers)}
                    note="Tổng tài khoản đang hoạt động"
                />

                <DashboardStatCard
                    label="Nhà cung cấp"
                    value={formatCount(providers)}
                    note="Đối tác đang hoạt động"
                />
            </div>
        </section>
    );
};

export default DashboardStats;