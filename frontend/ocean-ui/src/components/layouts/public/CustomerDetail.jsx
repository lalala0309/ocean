import React from "react";

const CustomerDetail = ({ customer, renderStatusBadge, onBack }) => {
  if (!customer) return null;

  return (
    <div className="w-full border border-sky/40 rounded-xl bg-white overflow-hidden shadow-2xs">
      <div className="bg-beige/20 border-b border-sky/20 p-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="text-[11px] bg-navy text-white font-mono font-bold px-1.5 py-0.5 rounded">
            ID: {customer.id}
          </span>
          <span className="text-[11px] font-medium text-navy/80">
            Ngày gia nhập: <strong className="font-mono text-navy">{customer.joinDate}</strong>
          </span>
        </div>
        {renderStatusBadge(customer.status)}
      </div>

      <div className="p-3.5 space-y-3.5">
        <div className="flex items-center gap-3 pb-3.5 border-b border-sky/10">
          <img 
            src={customer.avatar} 
            alt={customer.name} 
            className="w-10 h-10 rounded-full object-cover border border-sky/20 flex-shrink-0" 
          />
          <div>
            <h2 className="text-sm font-bold text-navy">{customer.name}</h2>
            <p className="text-[10px] font-mono text-teal/60 mt-0.5">Mã tài khoản: {customer.id}</p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-y-2 gap-x-12">
          <div className="flex justify-between items-center py-1 border-b border-sky/5 text-xs">
            <span className="text-teal/60 font-medium">Số điện thoại:</span>
            <span className="font-mono font-bold text-navy">{customer.phone}</span>
          </div>
          <div className="flex justify-between items-center py-1 border-b border-sky/5 text-xs">
            <span className="text-teal/60 font-medium">Đơn hoàn thành:</span>
            <span className="font-bold text-teal">{customer.completedOrders} đơn</span>
          </div>
          <div className="flex justify-between items-center py-1 border-b border-sky/5 text-xs">
            <span className="text-teal/60 font-medium">Địa chỉ Email:</span>
            <span className="font-medium text-navy">{customer.email}</span>
          </div>
          <div className="flex justify-between items-center py-1 border-b border-sky/5 text-xs">
            <span className="text-teal/60 font-medium">Doanh thu tích lũy:</span>
            <span className="font-bold text-emerald-600">{customer.totalSpent}</span>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-start gap-1 text-xs">
          <span className="text-teal/60 font-medium sm:w-44 flex-shrink-0">Địa chỉ giao hàng:</span>
          <span className="font-semibold text-navy">{customer.address}</span>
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

export default CustomerDetail;