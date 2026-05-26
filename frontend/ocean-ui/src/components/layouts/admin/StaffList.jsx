import React from "react";
import { Calendar } from "lucide-react";

const StaffList = ({ provider, renderStaffStatusBadge, onBack }) => {
  if (!provider) return null;

  return (
    <div className="w-full border border-sky/40 rounded-xl bg-white overflow-hidden shadow-2xs">
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse table-fixed">
          <thead>
            <tr className="border-b border-sky/30 bg-beige/30 text-teal font-semibold text-[11px] tracking-wider select-none">
              <th className="py-2.5 px-4 w-14 text-center">STT</th>
              <th className="py-2.5 px-3 w-[35%]">Nhân sự thực thi</th>
              <th className="py-2.5 px-3">Chuyên môn / Nghiệp vụ</th>
              <th className="py-2.5 px-3 w-36">Thời gian tham gia</th>
              <th className="py-2.5 px-4 text-center w-32">Trạng thái</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-sky/10 text-xs text-navy/90">
            {provider.staffs.map((staff, idx) => (
              <tr key={idx} className="hover:bg-sky/5 transition-colors">
                <td className="py-2.5 px-4 text-center font-mono text-teal/50 font-bold">{idx + 1}</td>
                <td className="py-2.5 px-3">
                  <div className="flex items-center gap-2">
                    <img 
                      src={staff.avatar} 
                      alt={staff.name} 
                      className="w-6 h-6 rounded-lg object-cover border border-sky/20 bg-white flex-shrink-0" 
                    />
                    <div>
                      <div className="font-bold text-navy text-[12px]">{staff.name}</div>
                      <div className="text-[10px] text-teal/50 font-mono mt-0.5">{staff.phone}</div>
                    </div>
                  </div>
                </td>
                <td className="py-2.5 px-3 text-teal/90 font-medium">{staff.spec}</td>
                <td className="py-2.5 px-3 text-navy/70 font-medium font-mono">
                  <div className="flex items-center gap-1.5">
                    <Calendar size={11} className="text-teal/40" /> {staff.joinDate}
                  </div>
                </td>
                <td className="py-2.5 px-4 text-center">{renderStaffStatusBadge(staff.status)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="p-3 border-t border-sky/15">
        <button 
          onClick={onBack} 
          className="px-3 py-1.5 rounded-md border border-sky/30 bg-white text-teal/80 text-[11px] font-semibold hover:bg-sky/10 hover:text-navy transition-all cursor-pointer"
        >
          Quay lại
        </button>
      </div>
    </div>
  );
};

export default StaffList;