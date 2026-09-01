import React from "react";
import { CalendarDays, RefreshCw } from "lucide-react";

const DashboardHeader = ({ lastUpdated = "Vừa xong", onRefresh }) => {
  return (
    <div className="flex flex-col gap-4 border-b border-slate-200 pb-5 lg:flex-row lg:items-end lg:justify-between">
      <div>
        <div className="mb-1 flex items-center gap-2 text-[11px] font-medium text-slate-500">
          <span>Admin</span>
          <span className="text-slate-300">/</span>
          <span>Dashboard</span>
        </div>

        <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
          Tổng quan hệ thống
        </h1>

        <p className="mt-1 text-sm text-slate-500">
          Theo dõi hoạt động, doanh thu và các vấn đề cần xử lý của Ocean.
        </p>
      </div>

      <div className="flex items-center gap-2">
        <div className="hidden items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-500 sm:flex">
          <CalendarDays size={15} />
          <span>Hôm nay, 21/08/2026</span>
        </div>

        <button
          type="button"
          onClick={onRefresh}
          className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 transition hover:border-slate-300 hover:bg-slate-50"
        >
          <RefreshCw size={14} />
          <span>Làm mới</span>
        </button>

        <div className="flex items-center gap-2 rounded-lg border border-emerald-100 bg-emerald-50 px-3 py-2 text-xs font-medium text-emerald-700">
          <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
          Hệ thống hoạt động
        </div>
      </div>

      <div className="text-[11px] text-slate-400 lg:hidden">
        Cập nhật {lastUpdated}
      </div>
    </div>
  );
};

export default DashboardHeader;
