import React from "react";
import { AlertCircle, ChevronRight, FileCheck2, WalletCards } from "lucide-react";

const PendingActions = () => {
  const items = [
    {
      title: "Đăng ký kinh doanh",
      description: "Hồ sơ chờ duyệt",
      count: 3,
      icon: FileCheck2,
      tone: "amber",
    },
    {
      title: "Yêu cầu hoàn tiền",
      description: "Cần kiểm tra",
      count: 5,
      icon: WalletCards,
      tone: "rose",
    },
    {
      title: "Khiếu nại",
      description: "Case chưa xử lý",
      count: 2,
      icon: AlertCircle,
      tone: "slate",
    },
  ];

  const tones = {
    amber: "bg-amber-50 text-amber-600",
    rose: "bg-rose-50 text-rose-600",
    slate: "bg-slate-100 text-slate-600",
  };

  return (
    <section className="rounded-xl border border-slate-200 bg-white shadow-sm">
      <div className="border-b border-slate-100 px-5 py-4">
        <h2 className="text-sm font-semibold text-slate-900">Cần xử lý</h2>
        <p className="mt-1 text-[11px] text-slate-400">
          Các tác vụ đang chờ quản trị viên
        </p>
      </div>

      <div className="divide-y divide-slate-100">
        {items.map((item) => {
          const Icon = item.icon;

          return (
            <button
              key={item.title}
              type="button"
              className="flex w-full items-center gap-3 px-5 py-3.5 text-left transition hover:bg-slate-50"
            >
              <div
                className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${tones[item.tone]}`}
              >
                <Icon size={15} />
              </div>

              <div className="min-w-0 flex-1">
                <p className="text-xs font-medium text-slate-800">
                  {item.title}
                </p>
                <p className="mt-0.5 text-[10px] text-slate-400">
                  {item.description}
                </p>
              </div>

              <span className="rounded-full bg-slate-100 px-2 py-1 text-[10px] font-medium text-slate-600">
                {item.count}
              </span>

              <ChevronRight size={14} className="text-slate-300" />
            </button>
          );
        })}
      </div>
    </section>
  );
};

export default PendingActions;
