import React from "react";
import { ChevronDown } from "lucide-react";

const revenueChartData = [
  { day: "T2", value: 3.2 },
  { day: "T3", value: 4.1 },
  { day: "T4", value: 3.8 },
  { day: "T5", value: 5.5 },
  { day: "T6", value: 6.8 },
  { day: "T7", value: 7.2 },
  { day: "CN", value: 4.8 },
];

const RevenueChart = () => {
  const max = Math.max(...revenueChartData.map((item) => item.value));

  return (
    <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h2 className="text-sm font-semibold text-slate-900">
            Doanh thu theo ngày
          </h2>
          <div className="mt-1 flex items-baseline gap-2">
            <span className="text-xl font-semibold text-slate-900">
              35,4 triệu đ
            </span>
            <span className="text-[11px] font-medium text-emerald-600">
              +12,5%
            </span>
          </div>
        </div>

        <button
          type="button"
          className="flex w-fit items-center gap-2 rounded-lg border border-slate-200 px-2.5 py-1.5 text-[11px] font-medium text-slate-600 hover:bg-slate-50"
        >
          Tuần này
          <ChevronDown size={13} />
        </button>
      </div>

      <div className="mt-6">
        <div className="relative h-52 border-b border-slate-200">
          <div className="pointer-events-none absolute inset-0 flex flex-col justify-between">
            {[0, 1, 2, 3].map((line) => (
              <div key={line} className="border-t border-dashed border-slate-100" />
            ))}
          </div>

          <div className="relative z-10 flex h-full items-end justify-between gap-3 px-2">
            {revenueChartData.map((item) => (
              <div
                key={item.day}
                className="group flex h-full flex-1 flex-col items-center justify-end"
              >
                <div className="relative w-full max-w-9">
                  <div
                    className="w-full rounded-t-md bg-slate-300 transition group-hover:bg-slate-700"
                    style={{
                      height: `${Math.max((item.value / max) * 175, 14)}px`,
                    }}
                  />

                  <div className="absolute -top-7 left-1/2 -translate-x-1/2 whitespace-nowrap rounded bg-slate-900 px-1.5 py-1 text-[9px] font-medium text-white opacity-0 shadow-sm transition group-hover:opacity-100">
                    {item.value}M
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="mt-2 flex justify-between gap-3 px-2">
          {revenueChartData.map((item) => (
            <span
              key={item.day}
              className="flex-1 text-center text-[10px] text-slate-400"
            >
              {item.day}
            </span>
          ))}
        </div>
      </div>
    </section>
  );
};

export default RevenueChart;
