import React from "react";
import { Users } from "lucide-react";

const ProviderDetail = ({ provider, renderStatusBadge, onBack, onViewStaff }) => {
  if (!provider) return null;

  return (
    <div className="w-full border border-sky/40 rounded-xl bg-white overflow-hidden shadow-2xs">
      <div className="bg-beige/20 border-b border-sky/20 p-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="text-[11px] bg-navy text-white font-mono font-bold px-1.5 py-0.5 rounded">
            ID: {provider.id}
          </span>
          <span className="text-[11px] font-medium text-navy/80">
            Kích hoạt: <strong className="font-mono text-navy">{provider.joinDate}</strong>
          </span>
        </div>
        {renderStatusBadge(provider.status)}
      </div>

      <div className="p-3.5 space-y-3.5">
        <div className="flex items-center justify-between flex-wrap gap-3 pb-3.5 border-b border-sky/10">
          <div className="flex items-center gap-3">
            <img 
              src={provider.avatar} 
              alt={provider.brandName} 
              className="w-10 h-10 rounded-lg object-cover border border-sky/20 flex-shrink-0" 
            />
            <div>
              <h2 className="text-sm font-bold text-navy">{provider.brandName}</h2>
              <p className="text-[10px] font-mono text-teal/60 mt-0.5">
                Mã NCC: {provider.id} • {provider.type}
              </p>
            </div>
          </div>
          {provider.type === "Tập thể" && (
            <button 
              onClick={() => onViewStaff(provider.id)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded border border-sky/60 bg-white text-teal text-[11px] font-bold hover:bg-sky/10 transition-all cursor-pointer shadow-2xs"
            >
              <Users size={12} /> Quản lý {provider.staffs.length} nhân viên
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-y-2 gap-x-12">
          <div className="flex justify-between items-center py-1 border-b border-sky/5 text-xs">
            <span className="text-teal/60 font-medium">Người đại diện pháp lý:</span>
            <span className="font-bold text-navy">{provider.owner}</span>
          </div>
          <div className="flex justify-between items-center py-1 border-b border-sky/5 text-xs">
            <span className="text-teal/60 font-medium">Tổng số đơn phục vụ:</span>
            <span className="font-bold text-teal">{provider.completedOrders} đơn</span>
          </div>
          <div className="flex justify-between items-center py-1 border-b border-sky/5 text-xs">
            <span className="text-teal/60 font-medium">Điện thoại / Hotline:</span>
            <span className="font-mono font-bold text-navy">{provider.phone}</span>
          </div>
          <div className="flex justify-between items-center py-1 border-b border-sky/5 text-xs">
            <span className="text-teal/60 font-medium">Tổng doanh thu hệ thống:</span>
            <span className="font-bold text-emerald-600">{provider.totalRevenue}</span>
          </div>
          <div className="flex justify-between items-center py-1 border-b border-sky/5 text-xs">
            <span className="text-teal/60 font-medium">Hộp thư điện tử (Email):</span>
            <span className="font-medium text-navy">{provider.email}</span>
          </div>
          <div className="flex justify-between items-center py-1 border-b border-sky/5 text-xs">
            <span className="text-teal/60 font-medium">Mô hình phân loại:</span>
            <span className="font-bold text-navy uppercase tracking-wider text-[11px]">{provider.type}</span>
          </div>
        </div>

        <div className="space-y-2 text-xs">
          <div className="flex flex-col sm:flex-row sm:items-start gap-1">
            <span className="text-teal/60 font-medium sm:w-44 flex-shrink-0">Danh mục đăng ký:</span>
            <div className="flex flex-wrap gap-1">
              {provider.services.map((s, i) => (
                <span key={i} className="bg-sky/10 text-teal px-2 py-0.5 rounded text-[11px] font-semibold border border-sky/20">
                  {s}
                </span>
              ))}
            </div>
          </div>
          <div className="flex flex-col sm:flex-row sm:items-start gap-1">
            <span className="text-teal/60 font-medium sm:w-44 flex-shrink-0">Địa chỉ kinh doanh:</span>
            <span className="font-semibold text-navy">{provider.address}</span>
          </div>
        </div>

        <div className="flex items-center justify-between pt-2.5 border-t border-sky/15">
          <button 
            onClick={onBack} 
            className="px-3 py-1.5 rounded-md border border-sky/30 bg-white text-teal/80 text-[11px] font-semibold hover:bg-sky/10 hover:text-navy transition-all cursor-pointer"
          >
            Quay lại danh sách
          </button>
        </div>
      </div>
    </div>
  );
};

export default ProviderDetail;