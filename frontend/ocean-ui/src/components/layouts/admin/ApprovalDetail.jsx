import React from "react";
import {
  ArrowLeft,
  Check,
  X,
  User,
  Store,
  Calendar,
  CheckCircle2,
  XCircle,
  Clock,
} from "lucide-react";

export default function ApprovalDetail({
  request,
  onBack,
  onApprove,
  onReject,
  renderStatusBadge,
}) {
  const formatDateTime = (value) => {
    if (!value) return "—";

    return new Date(value).toLocaleString("vi-VN", {
      hour: "2-digit",
      minute: "2-digit",
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
    });
  };

  const isApproved = request.status === "Đã phê duyệt";
  const isRejected = request.status === "Đã từ chối";
  const isPending = request.status === "Chờ xét duyệt";

  return (
    <div className="space-y-5 animate-in fade-in duration-200">
      {/* Nút quay lại & Trạng thái */}
      <div className="flex items-center justify-between bg-beige/10 border border-sky/20 p-3 rounded-xl">
        <button
          onClick={onBack}
          className="flex items-center gap-1.5 text-xs font-bold text-teal hover:text-navy cursor-pointer transition-colors"
        >
          <ArrowLeft size={13} strokeWidth={2.5} /> Quay lại danh sách
        </button>

        {renderStatusBadge(request.status)}
      </div>

      {/* THỜI GIAN HỒ SƠ */}
      <div className="border border-sky/30 rounded-xl bg-white p-4 space-y-3 shadow-2xs">
        <div className="border-b border-sky/20 pb-2 flex items-center gap-2 text-teal">
          <Calendar size={15} />
          <h3 className="text-xs font-bold uppercase tracking-wide text-navy">
            Thời gian xử lý hồ sơ
          </h3>
        </div>

        <div className="space-y-2.5 text-xs">
          <div className="grid grid-cols-3 border-b border-sky/5 pb-2">
            <span className="text-teal/70 font-medium">Thời gian gửi:</span>
            <span className="col-span-2 font-semibold text-navy/80">
              {formatDateTime(request.createdAt || request.date)}
            </span>
          </div>

          {isApproved && (
            <div className="grid grid-cols-3">
              <span className="text-teal/70 font-medium">Thời gian duyệt:</span>
              <span className="col-span-2 font-semibold text-emerald-700">
                {formatDateTime(request.reviewedAt)}
              </span>
            </div>
          )}

          {isRejected && (
            <div className="grid grid-cols-3">
              <span className="text-teal/70 font-medium">Thời gian từ chối:</span>
              <span className="col-span-2 font-semibold text-rose-700">
                {formatDateTime(request.reviewedAt)}
              </span>
            </div>
          )}

          {isPending && (
            <div className="grid grid-cols-3">
              <span className="text-teal/70 font-medium">Xét duyệt:</span>
              <span className="col-span-2 font-semibold text-amber-700">
                Chưa được xét duyệt
              </span>
            </div>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {/* PHẦN 1: THÔNG TIN CHỦ SỞ HỮU */}
        <div className="border border-sky/30 rounded-xl bg-white p-4 space-y-4 shadow-2xs">
          <div className="border-b border-sky/20 pb-2 flex items-center gap-2 text-teal">
            <User size={15} />
            <h3 className="text-xs font-bold uppercase tracking-wide text-navy">
              Thông tin chủ sở hữu
            </h3>
          </div>

          <div className="space-y-2.5 text-xs">
            <div className="grid grid-cols-3 border-b border-sky/5 pb-2">
              <span className="text-teal/70 font-medium">Họ và tên:</span>
              <span className="col-span-2 font-bold text-navy">
                {request.fullName || "Chưa có thông tin"}
              </span>
            </div>

            <div className="grid grid-cols-3 border-b border-sky/5 pb-2">
              <span className="text-teal/70 font-medium">Email liên hệ:</span>
              <span className="col-span-2 font-medium text-navy/80 font-mono">
                {request.email || "Chưa có thông tin"}
              </span>
            </div>

            <div className="grid grid-cols-3 border-b border-sky/5 pb-2">
              <span className="text-teal/70 font-medium">SĐT cá nhân:</span>
              <span className="col-span-2 font-semibold text-navy/80">
                {request.phone || "Chưa có thông tin"}
              </span>
            </div>

            <div className="grid grid-cols-3 border-b border-sky/5 pb-2">
              <span className="text-teal/70 font-medium">Ngày sinh:</span>
              <span className="col-span-2 font-medium text-navy/80">
                {request.dateOfBirth || "Chưa có thông tin"}
              </span>
            </div>

            <div className="grid grid-cols-3">
              <span className="text-teal/70 font-medium">Giới tính:</span>
              <span className="col-span-2 font-medium text-navy/80">
                {request.gender || "Chưa có thông tin"}
              </span>
            </div>
          </div>
        </div>

        {/* PHẦN 2: THÔNG TIN ĐỐI TÁC / CỬA HÀNG */}
        <div className="border border-sky/30 rounded-xl bg-white p-4 space-y-4 shadow-2xs">
          <div className="border-b border-sky/20 pb-2 flex items-center gap-2 text-teal">
            <Store size={15} />
            <h3 className="text-xs font-bold uppercase tracking-wide text-navy">
              Thông tin nhà cung cấp
            </h3>
          </div>

          <div className="space-y-2.5 text-xs">
            <div className="grid grid-cols-3 border-b border-sky/5 pb-2">
              <span className="text-teal/70 font-medium">Tên thương hiệu:</span>
              <span className="col-span-2 font-bold text-teal">
                {request.providerName || "Chưa có thông tin"}
              </span>
            </div>

            <div className="grid grid-cols-3 border-b border-sky/5 pb-2">
              <span className="text-teal/70 font-medium">Hotline cơ sở:</span>
              <span className="col-span-2 font-semibold text-navy/80">
                {request.shopPhone || "Chưa có thông tin"}
              </span>
            </div>

            <div className="grid grid-cols-3 border-b border-sky/5 pb-2">
              <span className="text-teal/70 font-medium">
                Hình thức vận hành:
              </span>
              <span className="col-span-2 font-medium text-navy/80">
                {request.providerType === "individual"
                  ? "Hộ kinh doanh cá thể / Cá nhân tự do"
                  : "Công ty / Doanh nghiệp / Tổ chức"}
              </span>
            </div>

            <div className="grid grid-cols-3">
              <span className="text-teal/70 font-medium">Lĩnh vực chính:</span>
              <span className="col-span-2">
                <span className="bg-sky/20 text-navy font-semibold px-2 py-0.5 rounded text-[10px]">
                  {request.serviceCategoryName || "Chưa có thông tin"}
                </span>
              </span>
            </div>
          </div>
        </div>
      </div>

      {isRejected && request.rejectReason && (
        <div className="p-3 rounded-xl border border-rose-200 bg-rose-50/50">
          <p className="text-xs font-bold text-rose-700 mb-1">
            Lý do từ chối
          </p>
          <p className="text-xs text-rose-800">{request.rejectReason}</p>
        </div>
      )}

      {/* THANH HÀNH ĐỘNG DUYỆT */}
      {isPending && (
        <div className="pt-4 border-t border-sky/20 flex justify-end gap-2.5">
          <button
            onClick={() => onReject(request.id)}
            className="inline-flex items-center gap-1.5 text-[11px] font-bold px-4 py-2 rounded-lg border border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100 transition-all cursor-pointer"
          >
            <X size={13} strokeWidth={2.5} /> Từ chối hồ sơ
          </button>

          <button
            onClick={() => onApprove(request.id)}
            className="inline-flex items-center gap-1.5 text-[11px] font-bold px-4 py-2 rounded-lg bg-[#4A677A] text-white hover:bg-[#3B5466] shadow-xs transition-all cursor-pointer"
          >
            <Check size={13} strokeWidth={2.5} /> Phê duyệt hồ sơ
          </button>
        </div>
      )}
    </div>
  );
}