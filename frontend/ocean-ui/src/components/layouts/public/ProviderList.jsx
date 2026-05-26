import React from "react";
import { Shield, User } from "lucide-react";

const ProviderList = ({ providers }) => {
  if (providers.length === 0) {
    return (
      <div className="py-8 text-center text-[11px] text-teal/50 font-medium bg-white">
        Danh mục này hiện chưa có nhà cung cấp nào liên kết.
      </div>
    );
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full text-left border-collapse table-fixed">
        <thead>
          <tr className="border-b border-sky/30 bg-beige/30 text-teal font-semibold text-[11px] tracking-wider select-none">
            <th className="py-2.5 px-4 w-16 text-center">STT</th>
            <th className="py-2.5 px-3 w-2/5">Nhà cung cấp</th>
            <th className="py-2.5 px-3 w-2/5">Chủ sở hữu</th>
            <th className="py-2.5 px-4 text-right w-36">Loại hình</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-sky/10 text-xs text-navy/90">
          {providers.map((provider, index) => (
            <tr key={index} className="hover:bg-sky/5 transition-colors">
              <td className="py-2.5 px-4 text-center font-mono text-teal/60">{index + 1}</td>
              <td className="py-2.5 px-3">
                <div className="flex items-center gap-2">
                  <img
                    src={provider.avatar}
                    alt={provider.name}
                    className="w-6 h-6 rounded-md object-cover border border-sky/20 bg-white flex-shrink-0"
                  />
                  <span className="font-bold text-navy text-[12px]">{provider.name}</span>
                </div>
              </td>
              <td className="py-2.5 px-3 text-teal/90 font-medium">{provider.owner}</td>
              <td className="py-2.5 px-4 text-right">
                <span className={`inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded ${
                  provider.isGroup ? "bg-teal/10 text-teal" : "bg-sky/30 text-navy/70"
                }`}>
                  {provider.isGroup ? <Shield size={9} /> : <User size={9} />}
                  {provider.isGroup ? "Tập thể" : "Cá nhân"}
                </span>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};

export default ProviderList;