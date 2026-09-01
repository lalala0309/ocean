import React from "react";
import { Star } from "lucide-react";

const TopProviders = () => {
  const providers = [
    {
      name: "Thẩm Mỹ Viện HouseSpa",
      orders: 142,
      revenue: "86,4M đ",
      rating: "4.9",
    },
    {
      name: "CleanPro Việt Nam",
      orders: 98,
      revenue: "42,0M đ",
      rating: "4.8",
    },
    {
      name: "Chuyên Viên Makeup Tô An",
      orders: 19,
      revenue: "9,5M đ",
      rating: "4.5",
    },
  ];

  return (
    <section className="rounded-xl border border-slate-200 bg-white shadow-sm">
      <div className="flex items-start justify-between border-b border-slate-100 px-5 py-4">
        <div>
          <h2 className="text-sm font-semibold text-slate-900">
            Đối tác tiêu biểu
          </h2>
          <p className="mt-1 text-[11px] text-slate-400">
            Xếp theo doanh thu tuần
          </p>
        </div>
      </div>

      <div className="divide-y divide-slate-100">
        {providers.map((provider, index) => (
          <div
            key={provider.name}
            className="flex items-center gap-3 px-5 py-3.5"
          >
            <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-slate-50 text-[11px] font-medium text-slate-500">
              {index + 1}
            </div>

            <div className="min-w-0 flex-1">
              <p className="truncate text-xs font-medium text-slate-800">
                {provider.name}
              </p>
              <p className="mt-0.5 text-[10px] text-slate-400">
                {provider.orders} đơn thành công
              </p>
            </div>

            <div className="text-right">
              <p className="text-xs font-medium text-slate-800">
                {provider.revenue}
              </p>
              <p className="mt-0.5 flex items-center justify-end gap-1 text-[10px] text-slate-400">
                <Star size={10} fill="currentColor" />
                {provider.rating}
              </p>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
};

export default TopProviders;
