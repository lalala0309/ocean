import React from "react";

const DashboardStatCard = ({
  label,
  value,
  note,
  trend,
  trendType = "positive",
  accent = "default",
}) => {
  const accentClasses = {
    default: "border-slate-200",
    success: "border-emerald-200",
    warning: "border-amber-200",
    danger: "border-rose-200",
  };

  return (
    <div
      className={`rounded-xl border bg-white p-4 shadow-sm ${accentClasses[accent] || accentClasses.default}`}
    >
      <div className="flex items-start justify-between gap-3">
        <p className="text-xs font-medium text-slate-500">{label}</p>

        {trend ? (
          <span
            className={`rounded-md px-1.5 py-1 text-[10px] font-medium ${
              trendType === "negative"
                ? "bg-rose-50 text-rose-600"
                : "bg-emerald-50 text-emerald-600"
            }`}
          >
            {trend}
          </span>
        ) : null}
      </div>

      <div className="mt-3">
        <p className="text-2xl font-semibold tracking-tight text-slate-900">
          {value}
        </p>
        <p className="mt-1 text-[11px] text-slate-400">{note}</p>
      </div>
    </div>
  );
};

export default DashboardStatCard;
