import React from "react";
import { ArrowUpRight, Search } from "lucide-react";

const TrendingServices = () => {
  const items = [
    {
      keyword: "Dọn dẹp nhà theo giờ",
      category: "Vệ sinh",
      searches: "1.450",
      growth: "+24%",
    },
    {
      keyword: "Trang điểm cô dâu",
      category: "Làm đẹp",
      searches: "980",
      growth: "+15%",
    },
    {
      keyword: "Sửa bo mạch điều hòa",
      category: "Điện lạnh",
      searches: "820",
      growth: "+38%",
    },
  ];

  return (
    <section className="rounded-xl border border-slate-200 bg-white shadow-sm">
      <div className="flex items-start justify-between border-b border-slate-100 px-5 py-4">
        <div>
          <h2 className="text-sm font-semibold text-slate-900">
            Dịch vụ được tìm kiếm nhiều
          </h2>
          <p className="mt-1 text-[11px] text-slate-400">
            Xu hướng tìm kiếm trong tuần
          </p>
        </div>
        <Search size={16} className="text-slate-400" />
      </div>

      <div className="divide-y divide-slate-100">
        {items.map((item, index) => (
          <div
            key={item.keyword}
            className="flex items-center gap-3 px-5 py-3.5"
          >
            <span className="w-5 text-xs font-medium text-slate-400">
              {String(index + 1).padStart(2, "0")}
            </span>

            <div className="min-w-0 flex-1">
              <p className="truncate text-xs font-medium text-slate-800">
                {item.keyword}
              </p>
              <p className="mt-0.5 text-[10px] text-slate-400">
                {item.category}
              </p>
            </div>

            <div className="text-right">
              <p className="text-xs font-medium text-slate-700">
                {item.searches}
              </p>
              <p className="mt-0.5 flex items-center justify-end gap-0.5 text-[10px] font-medium text-emerald-600">
                <ArrowUpRight size={11} />
                {item.growth}
              </p>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
};

export default TrendingServices;
