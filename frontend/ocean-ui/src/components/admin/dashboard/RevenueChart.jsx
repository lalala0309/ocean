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

import { getRevenueStatistics } from "../../../api/admin/AdminStatisticsApi";

const PERIOD_OPTIONS = [
    { value: "WEEK", label: "Tuần" },
    { value: "MONTH", label: "Tháng" },
    { value: "YEAR", label: "Năm" },
];

const PERIOD_TEXT = {
    WEEK: "tuần này",
    MONTH: "tháng này",
    YEAR: "năm nay",
};

const PREVIOUS_TEXT = {
    WEEK: "so với tuần trước",
    MONTH: "so với tháng trước",
    YEAR: "so với năm trước",
};

const COLORS = {
    fee: "#587C8D",
    rest: "#CBD9E6",
};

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

// Nhãn ngắn cho trục tung: 1500000 -> "1,5tr", 200000 -> "200k".
const formatAxis = (value) => {
    if (value === 0) return "0";

    if (value >= 1_000_000) {
        return `${(value / 1_000_000).toLocaleString("vi-VN", {
            maximumFractionDigits: 1,
        })}tr`;
    }

    return `${(value / 1_000).toLocaleString("vi-VN", {
        maximumFractionDigits: 0,
    })}k`;
};

// Tiêu đề tooltip: "Ngày 26/11" hoặc "Tháng 11".
const buildTitle = (stats, index) => {
    if (stats.period === "YEAR") {
        return `Tháng ${index + 1}`;
    }

    const date = new Date(`${stats.from}T00:00:00`);
    date.setDate(date.getDate() + index);

    const dd = String(date.getDate()).padStart(2, "0");
    const mm = String(date.getMonth() + 1).padStart(2, "0");

    return `Ngày ${dd}/${mm}`;
};

const ChartTooltip = ({ active, payload }) => {
    if (!active || !payload?.length) return null;

    const row = payload[0].payload;

    return (
        <div className="rounded-md border border-slate-200 bg-white px-3 py-2 text-xs shadow-sm">
            <p className="font-semibold text-slate-700">{row.title}</p>

            <p className="mt-1 text-slate-500">
                Tổng đơn:{" "}
                <span className="font-medium text-slate-800">
                    {formatMoney(row.gross)}
                </span>
            </p>

            <p className="text-slate-500">
                Phí sàn:{" "}
                <span className="font-medium text-slate-800">
                    {formatMoney(row.fee)}
                </span>
            </p>
        </div>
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

const RevenueChart = () => {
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
                const data = await getRevenueStatistics(period);

                if (!ignore) {
                    setStats(data);
                }
            } catch (err) {
                console.error("Không tải được thống kê doanh thu:", err);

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

    // Mỗi cột chồng 2 lớp: phí sàn (đậm) + phần còn lại (nhạt).
    const chartData = stats
        ? stats.points.map((point, index) => {
            const gross = Number(point.gross) || 0;
            const fee = Number(point.platformFee) || 0;

            return {
                label: point.label,
                title: buildTitle(stats, index),
                gross,
                fee,
                rest: Math.max(gross - fee, 0),
            };
        })
        : [];

    const total = Number(stats?.totalGross) || 0;
    const totalFee = Number(stats?.totalPlatformFee) || 0;
    const previous = Number(stats?.previousGross) || 0;
    const percent = previous > 0 ? ((total - previous) / previous) * 100 : null;

    return (
        <section className="h-full rounded-lg border border-slate-200 bg-white p-5">

            {/* HEADER */}
            <div className="flex items-start justify-between gap-3">
                <div>
                    <h2 className="text-sm font-semibold text-slate-900">
                        Doanh thu
                    </h2>

                    <div className="mt-2 flex flex-wrap items-baseline gap-x-2 gap-y-1">
                        <span className="text-[22px] font-semibold tracking-tight text-slate-900">
                            {stats ? formatMoney(total) : "—"}
                        </span>

                        <span className="text-xs text-slate-400">
                            {PERIOD_TEXT[period]}
                        </span>

                        {stats && percent !== null && (
                            <>
                                <span
                                    className={`text-xs font-semibold ${percent >= 0
                                        ? "text-emerald-600"
                                        : "text-rose-600"
                                        }`}
                                >
                                    {percent >= 0 ? "+" : ""}
                                    {percent.toLocaleString("vi-VN", {
                                        maximumFractionDigits: 1,
                                    })}
                                    %
                                </span>

                                <span className="text-xs text-slate-400">
                                    {PREVIOUS_TEXT[period]}
                                </span>
                            </>
                        )}
                    </div>
                </div>

                <div className="flex shrink-0 rounded-md border border-slate-200 p-0.5">
                    {PERIOD_OPTIONS.map((option) => (
                        <button
                            key={option.value}
                            type="button"
                            onClick={() => setPeriod(option.value)}
                            className={`
                                rounded px-2.5 py-1 text-xs font-medium transition-colors
                                ${period === option.value
                                    ? "bg-[#587C8D] text-white"
                                    : "text-slate-500 hover:bg-slate-50"
                                }
                            `}
                        >
                            {option.label}
                        </button>
                    ))}
                </div>
            </div>

            {/* LEGEND */}
            <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-1">
                <LegendItem
                    color={COLORS.fee}
                    text={`Phí sàn${stats ? ` · ${formatMoney(totalFee)}` : ""}`}
                />

                <LegendItem
                    color={COLORS.rest}
                    text={`Nhà cung cấp nhận${stats ? ` · ${formatMoney(total - totalFee)}` : ""}`}
                />
            </div>

            {/* CHART */}
            <div className="relative mt-4 h-[230px]">
                {error ? (
                    <div className="flex h-full items-center justify-center text-xs text-slate-400">
                        Không tải được dữ liệu doanh thu
                    </div>
                ) : loading && !stats ? (
                    <div className="flex h-full items-end gap-4 px-4">
                        {[40, 60, 50, 80, 70, 90, 55].map((h, i) => (
                            <div
                                key={i}
                                className="flex-1 animate-pulse rounded-t bg-slate-100"
                                style={{ height: `${h}%` }}
                            />
                        ))}
                    </div>
                ) : (
                    <>
                        <ResponsiveContainer width="100%" height="100%">
                            <BarChart
                                accessibilityLayer={false}
                                data={chartData}
                                margin={{ top: 8, right: 4, left: 0, bottom: 0 }}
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
                                    width={44}
                                    tickLine={false}
                                    axisLine={false}
                                    tickFormatter={formatAxis}
                                    domain={[
                                        0,
                                        (max) => Math.max(max, 500_000),
                                    ]}
                                    tick={{ fontSize: 11, fill: "#94A3B8" }}
                                />

                                <Tooltip
                                    cursor={{ fill: "#F8FAFC" }}
                                    content={<ChartTooltip />}
                                />

                                <Bar
                                    dataKey="fee"
                                    stackId="revenue"
                                    fill={COLORS.fee}
                                    maxBarSize={36}
                                />

                                <Bar
                                    dataKey="rest"
                                    stackId="revenue"
                                    fill={COLORS.rest}
                                    maxBarSize={36}
                                    radius={[3, 3, 0, 0]}
                                />
                            </BarChart>
                        </ResponsiveContainer>

                        {stats && total === 0 && (
                            <div className="pointer-events-none absolute inset-0 flex items-center justify-center text-xs text-slate-400">
                                Chưa có doanh thu {PERIOD_TEXT[period]}
                            </div>
                        )}
                    </>
                )}
            </div>
        </section>
    );
};

export default RevenueChart;