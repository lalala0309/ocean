import React from "react";
import { ChevronRight, Server } from "lucide-react";

const SystemStatus = ({ onViewDetails }) => {
  return (
    <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex items-start justify-between">
        <div>
          <h2 className="text-sm font-semibold text-slate-900">
            Trạng thái hệ thống
          </h2>
          <p className="mt-1 text-[11px] text-slate-400">
            Giám sát các service chính
          </p>
        </div>

        <button
          type="button"
          onClick={onViewDetails}
          className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-600 hover:text-slate-900"
        >
          Chi tiết
          <ChevronRight size={13} />
        </button>
      </div>

      <div className="mt-5 flex items-center gap-3 rounded-lg bg-slate-50 p-3">
        <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-white">
          <Server size={17} className="text-slate-600" />
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <span className="text-xs font-medium text-slate-800">
              Hệ thống ổn định
            </span>
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
          </div>
          <p className="mt-0.5 text-[10px] text-slate-400">
            11/12 service đang hoạt động
          </p>
        </div>
      </div>

      <div className="mt-5 grid grid-cols-4 divide-x divide-slate-200">
        <StatusValue label="UP" value="11" className="text-emerald-600" />
        <StatusValue label="DEGRADED" value="1" className="text-amber-600" />
        <StatusValue label="DOWN" value="0" className="text-rose-600" />
        <StatusValue label="P95" value="420ms" className="text-slate-800" />
      </div>
    </section>
  );
};

const StatusValue = ({ label, value, className }) => (
  <div className="px-2 text-center first:pl-0 last:pr-0">
    <p className="text-[9px] font-medium uppercase tracking-wide text-slate-400">
      {label}
    </p>
    <p className={`mt-1 text-sm font-semibold ${className}`}>{value}</p>
  </div>
);

export default SystemStatus;
