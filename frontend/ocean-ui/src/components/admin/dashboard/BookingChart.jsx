import { useEffect, useState } from "react";

import {
    Bar,
    BarChart,
    CartesianGrid,
    ResponsiveContainer,
    Tooltip,
    XAxis,
    YAxis,
} from "recharts";

import { getBookingStatistics } from "../../../api/admin/AdminStatisticsApi";

const PERIODS = [
    { value: "WEEK", label: "Tuần" },
    { value: "MONTH", label: "Tháng" },
    { value: "YEAR", label: "Năm" },
];

const PERIOD_TEXT = {
    WEEK: "tuần này",
    MONTH: "tháng này",
    YEAR: "năm nay",
};

const COLORS = {
    completed: "#587C8D",
    remaining: "#CBD9E6",
    cancelled: "#F43F5E",
};

const BookingChart = () => {
    const [period, setPeriod] = useState("WEEK");
    const [stats, setStats] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(false);

    useEffect(() => {
        let ignore = false;

        const load = async () => {
            setLoading(true);
            setError(false);

            try {
                const data = await getBookingStatistics(period);

                if (!ignore) {
                    setStats(data);
                }
            } catch (err) {
                console.error("Không tải được thống kê booking:", err);

                if (!ignore) {
                    setError(true);
                }
            } finally {
                if (!ignore) {
                    setLoading(false);
                }
            }
        };

        load();

        return () => {
            ignore = true;
        };
    }, [period]);

    // "Còn lại" = tổng - hoàn thành - đã hủy.
    const chartData = (stats?.points ?? []).map((point) => ({
        label: point.label,
        completed: point.completed,
        remaining: Math.max(
            point.total - point.completed - point.cancelled,
            0,
        ),
        cancelled: point.cancelled,
    }));

    return (
        <section className="h-full rounded-lg border border-slate-200 bg-white p-5">

            {/* HEADER */}
            <div className="flex items-start justify-between gap-3">
                <div>
                    <h2 className="text-sm font-semibold text-slate-900">
                        Số lượng booking
                    </h2>

                    <div className="mt-2 flex items-baseline gap-1.5">
                        <span className="text-[22px] font-semibold tracking-tight text-slate-900">
                            {stats ? stats.total : "—"}
                        </span>

                        <span className="text-xs text-slate-400">
                            booking {PERIOD_TEXT[period]}
                        </span>
                    </div>
                </div>

                <div className="flex shrink-0 rounded-md border border-slate-200 p-0.5">
                    {PERIODS.map((item) => (
                        <button
                            key={item.value}
                            type="button"
                            onClick={() => setPeriod(item.value)}
                            className={`
                                rounded px-2.5 py-1 text-xs font-medium transition-colors
                                ${period === item.value
                                    ? "bg-[#587C8D] text-white"
                                    : "text-slate-500 hover:bg-slate-50"
                                }
                            `}
                        >
                            {item.label}
                        </button>
                    ))}
                </div>
            </div>

            {/* LEGEND */}
            <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1">
                <LegendItem color={COLORS.completed} text="Hoàn thành" />
                <LegendItem color={COLORS.remaining} text="Còn lại" />
                <LegendItem color={COLORS.cancelled} text="Đã hủy" />
            </div>

            {/* CHART */}
            <div className="mt-3 h-[190px]">
                {loading && !stats ? (
                    <div className="flex h-full items-end gap-2 px-2">
                        {[40, 70, 55, 90, 65, 80, 50].map((h, i) => (
                            <div
                                key={i}
                                className="flex-1 animate-pulse rounded-t bg-slate-100"
                                style={{ height: `${h}%` }}
                            />
                        ))}
                    </div>
                ) : error ? (
                    <div className="flex h-full items-center justify-center text-xs text-slate-400">
                        Không tải được dữ liệu biểu đồ
                    </div>
                ) : (
                    <ResponsiveContainer width="100%" height="100%">
                        <BarChart
                            accessibilityLayer={false}
                            data={chartData}
                            margin={{ top: 8, right: 4, left: -20, bottom: 0 }}
                        >
                            <CartesianGrid
                                vertical={false}
                                strokeDasharray="3 3"
                                stroke="#F1F5F9"
                            />

                            <XAxis
                                dataKey="label"
                                tickLine={false}
                                axisLine={{ stroke: "#E2E8F0" }}
                                interval={period === "MONTH" ? 4 : 0}
                                tick={{ fontSize: 11, fill: "#94A3B8" }}
                            />

                            <YAxis
                                allowDecimals={false}
                                tickLine={false}
                                axisLine={false}
                                domain={[0, (max) => Math.max(max, 4)]}
                                tick={{ fontSize: 11, fill: "#94A3B8" }}
                            />

                            <Tooltip
                                cursor={{ fill: "#F8FAFC" }}
                                labelFormatter={(label) =>
                                    period === "MONTH" ? `Ngày ${label}` : label
                                }
                                contentStyle={{
                                    fontSize: 12,
                                    borderRadius: 6,
                                    border: "1px solid #E2E8F0",
                                    boxShadow: "none",
                                }}
                            />

                            <Bar
                                dataKey="completed"
                                name="Hoàn thành"
                                stackId="booking"
                                fill={COLORS.completed}
                                maxBarSize={28}
                            />

                            <Bar
                                dataKey="remaining"
                                name="Còn lại"
                                stackId="booking"
                                fill={COLORS.remaining}
                                maxBarSize={28}
                            />

                            <Bar
                                dataKey="cancelled"
                                name="Đã hủy"
                                stackId="booking"
                                fill={COLORS.cancelled}
                                maxBarSize={28}
                                radius={[3, 3, 0, 0]}
                            />
                        </BarChart>
                    </ResponsiveContainer>
                )}
            </div>
        </section>
    );
};

const LegendItem = ({ color, text }) => (
    <span className="inline-flex items-center gap-1.5 text-xs text-slate-500">
        <span
            className="h-2 w-2 rounded-full"
            style={{ backgroundColor: color }}
        />
        {text}
    </span>
);

export default BookingChart;