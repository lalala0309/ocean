import {
    CheckCircle2,
    ChevronDown,
    ChevronUp,
    Clock,
    Compass,
    History,
    ImageOff,
    Info,
    Phone,
    Play,
    User,
    X,
    ZoomIn
} from "lucide-react";
import { useEffect, useState } from "react";
import {
    confirmArrival,
    getStaffBookings,
    requestCompleteBooking
} from "../../api/BookingApi";
import { useAuth } from "../../context/AuthContext";
// ─── Dữ liệu mẫu ───────────────────────────────────────────────────────────
const initialOrders = [
  {
    id: "SO-101",
    status: "assigned",
    customerName: "Nguyễn Thị Lan",
    customerPhone: "0901 234 567",
    serviceName: "Dọn nhà căn hộ",
    serviceImage: "https://images.unsplash.com/photo-1581578731548-c64695cc6952?w=200&q=80",
    packageName: "Gói Tiêu Chuẩn – 2 phòng ngủ",
    packagePrice: 280000,
    totalPrice: 308000,
    durationMinutes: 120,
    providerName: "Ocean HomeCare",
    scheduledAt: "2025-06-23T14:20",
    completedAt: null,
    address: "123 Lê Lợi, Quận 1, TP.HCM",
    notes: "Nhà có nuôi mèo, vui lòng mang theo dụng cụ hút lông.",
    proofImages: [],
  },
  {
    id: "SO-104",
    status: "arrived",
    customerName: "Trần Văn Minh",
    customerPhone: "0912 345 678",
    serviceName: "Sửa chữa đường ống nước",
    serviceImage: "https://images.unsplash.com/photo-1504328345606-18bbc8c9d7d1?w=200&q=80",
    packageName: "Gói Sửa Nhanh – Ống bồn rửa",
    packagePrice: 350000,
    totalPrice: 385000,
    durationMinutes: 60,
    providerName: "Sửa Nhanh 247",
    scheduledAt: "2025-06-23T15:10",
    completedAt: null,
    address: "45 Nguyễn Du, Quận 3, TP.HCM",
    notes: "Ống nước bồn rửa chén bị rò rỉ mạnh.",
    proofImages: [],
  },
  {
    id: "SO-099",
    status: "completed",
    customerName: "Phạm Minh Hoàng",
    customerPhone: "0987 654 321",
    serviceName: "Vệ sinh máy lạnh",
    serviceImage: "https://images.unsplash.com/photo-1585771724684-38269d6639fd?w=200&q=80",
    packageName: "Gói Inverter – 1 cục nóng 1 cục lạnh",
    packagePrice: 220000,
    totalPrice: 242000,
    durationMinutes: 90,
    providerName: "Điện Lạnh Xanh",
    scheduledAt: "2025-06-23T09:00",
    completedAt: "2025-06-23T10:35",
    address: "789 Điện Biên Phủ, Bình Thạnh, TP.HCM",
    notes: "Đã hoàn thành xuất sắc, khách hàng đánh giá 5 sao.",
    proofImages: [
      "https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=400&q=80",
      "https://images.unsplash.com/photo-1585771724684-38269d6639fd?w=400&q=80",
    ],
  },
  {
    id: "SO-096",
    status: "completed",
    customerName: "Lê Thị Thu Hà",
    customerPhone: "0903 111 222",
    serviceName: "Dọn nhà tổng",
    serviceImage: "https://images.unsplash.com/photo-1527515637462-cff94eecc1ac?w=200&q=80",
    packageName: "Gói Toàn Diện – 3 phòng",
    packagePrice: 550000,
    totalPrice: 605000,
    durationMinutes: 180,
    providerName: "Ocean HomeCare",
    scheduledAt: "2025-06-22T08:00",
    completedAt: "2025-06-22T11:15",
    address: "12 Bùi Thị Xuân, Quận Tân Bình, TP.HCM",
    notes: "Khách yêu cầu lau kỹ cửa sổ và ban công.",
    proofImages: [
      "https://images.unsplash.com/photo-1527515637462-cff94eecc1ac?w=400&q=80",
      "https://images.unsplash.com/photo-1581578731548-c64695cc6952?w=400&q=80",
      "https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=400&q=80",
    ],
  },
];

const IMAGE_BASE_URL = "http://localhost:8080";

const resolveImageUrl = (path) => {
  if (!path) return "";
  if (path.startsWith("http://") || path.startsWith("https://")) return path;
  return `${IMAGE_BASE_URL}${path.startsWith("/") ? "" : "/"}${path}`;
};

// ─── Utils ──────────────────────────────────────────────────────────────────
const fmt = (n) =>
  n?.toLocaleString("vi-VN", { style: "currency", currency: "VND" }) ?? "—";

const fmtDate = (iso) => {
  if (!iso) return "—";
  const d = new Date(iso);
  return d.toLocaleString("vi-VN", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
};

// ─── MapModal ───────────────────────────────────────────────────────────────
function MapModal({ order, onClose, onArrive }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-3 backdrop-blur-sm">
      <div className="w-full max-w-md rounded-2xl bg-white overflow-hidden shadow-2xl border border-[#CBD9E6]">
        {/* Modal Header */}
        <div className="flex items-center justify-between px-4 py-3 bg-[#2F416D] text-white">
          <div>
            <p className="text-[9px] uppercase tracking-widest font-bold opacity-70">Chỉ đường GPS</p>
            <h3 className="text-sm font-extrabold">{order.serviceName}</h3>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-white/20 transition"
          >
            <X size={16} />
          </button>
        </div>

        {/* Info Strip */}
        <div className="px-4 py-2.5 bg-[#F5EFEB] border-b border-[#CBD9E6] grid grid-cols-3 gap-2 text-[10px]">
          <div>
            <p className="text-[#587C8D] font-medium">Đơn hàng</p>
            <p className="font-extrabold text-[#2F416D]">{order.id}</p>
          </div>
          <div>
            <p className="text-[#587C8D] font-medium">Khách hàng</p>
            <p className="font-extrabold text-[#2F416D]">{order.customerName}</p>
          </div>
          <div>
            <p className="text-[#587C8D] font-medium">Điện thoại</p>
            <p className="font-extrabold text-[#2F416D]">{order.customerPhone}</p>
          </div>
        </div>

        {/* SVG Map */}
        <div className="relative bg-[#E8EFF5] h-60 overflow-hidden">
          <svg width="100%" height="100%" viewBox="0 0 300 240" xmlns="http://www.w3.org/2000/svg">
            {/* Grid roads */}
            <rect width="300" height="240" fill="#EEF3F8" />
            <line x1="0" y1="80" x2="300" y2="80" stroke="#CBD9E6" strokeWidth="8" />
            <line x1="0" y1="160" x2="300" y2="160" stroke="#CBD9E6" strokeWidth="12" />
            <line x1="60" y1="0" x2="60" y2="240" stroke="#CBD9E6" strokeWidth="6" />
            <line x1="180" y1="0" x2="180" y2="240" stroke="#CBD9E6" strokeWidth="10" />
            {/* Blocks */}
            <rect x="70" y="90" width="100" height="60" rx="4" fill="#DAE4EE" />
            <rect x="190" y="90" width="100" height="60" rx="4" fill="#DAE4EE" />
            <rect x="70" y="10" width="100" height="60" rx="4" fill="#DAE4EE" />
            {/* Route */}
            <path
              d="M 60,160 L 180,160"
              stroke="#2F416D"
              strokeWidth="3"
              strokeLinecap="round"
              strokeDasharray="8,5"
            />
            <circle cx="60" cy="160" r="5" fill="#587C8D" />
            <circle cx="60" cy="160" r="12" fill="#587C8D" fillOpacity="0.15" />
            <circle cx="180" cy="160" r="7" fill="#2F416D" />
            <circle cx="180" cy="160" r="16" fill="#2F416D" fillOpacity="0.12" />
          </svg>
          {/* Labels */}
          <div className="absolute bottom-[56px] left-[30px] bg-[#587C8D] text-white text-[8px] px-1.5 py-0.5 rounded font-semibold shadow">
            Vị trí bạn
          </div>
          <div className="absolute bottom-[56px] right-[80px] bg-[#2F416D] text-white text-[8px] px-1.5 py-0.5 rounded font-semibold shadow">
            {order.id}
          </div>
          {/* Footer overlay */}
          <div className="absolute bottom-0 left-0 right-0 bg-white/95 backdrop-blur-sm px-3 py-1.5 flex items-center justify-between border-t border-[#CBD9E6]">
            <p className="text-[10px] text-[#587C8D] truncate max-w-[200px]">
              📍 {order.address}
            </p>
            <a
              href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(order.address)}`}
              target="_blank"
              rel="noreferrer"
              className="text-[9px] font-bold text-[#2F416D] underline underline-offset-2 whitespace-nowrap"
            >
              Mở Maps ↗
            </a>
          </div>
        </div>

        {/* Actions */}
        <div className="px-4 py-3 flex gap-2 justify-end border-t border-[#CBD9E6]">
          <button
            onClick={onClose}
            className="px-3 py-1.5 rounded-lg border border-[#CBD9E6] text-xs font-bold text-[#587C8D] hover:bg-[#F5EFEB] transition"
          >
            Đóng
          </button>
          {order.status === "assigned" && (
            <button
              onClick={() => { onArrive(order.id); onClose(); }}
              className="px-3 py-1.5 rounded-lg bg-[#2F416D] text-white text-xs font-bold hover:bg-[#2F416D]/90 transition shadow-sm"
            >
              Xác nhận đến nơi
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

// ─── ImagePreviewModal ───────────────────────────────────────────────────────
function ImagePreviewModal({ src, onClose }) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4"
      onClick={onClose}
    >
      <div className="relative max-w-2xl w-full" onClick={(e) => e.stopPropagation()}>
        <button
          onClick={onClose}
          className="absolute -top-3 -right-3 bg-white rounded-full p-1.5 shadow-lg text-[#2F416D] hover:bg-[#F5EFEB] transition z-10"
        >
          <X size={16} />
        </button>
      <img
  src={src}
  alt="Ảnh nghiệm thu"
  className="max-h-[85vh] w-auto max-w-full rounded-xl object-contain shadow-2xl mx-auto"
/>      </div>
    </div>
  );
}

// ─── ActiveOrderCard ─────────────────────────────────────────────────────────
function ActiveOrderCard({ order, isActive, onArrive, onComplete, onViewRoute }) {
const [previewSrc, setPreviewSrc] = useState(null);
    const statusLabel = {
  assigned: "Đã phân công",
  arrived: "Đã đến nơi",
  completion_confirming: "Chờ khách xác nhận",
}[order.status];

    return (
      <>
  {previewSrc && (
    <ImagePreviewModal
      src={previewSrc}
      onClose={() => setPreviewSrc(null)}
    />
  )}
    <div
      className={`rounded border transition-all duration-300 bg-white overflow-hidden ${
        isActive
          ? "border-[#587C8D] shadow-md ring-1 ring-[#CBD9E6]/70"
          : "border-[#CBD9E6] opacity-60"
      }`}
    >
      {/* Card Header */}
      <div className="flex items-center justify-between px-4 py-2.5 bg-[#F5EFEB] border-b border-[#CBD9E6]">
        <div className="flex items-center gap-2">
          <span className="text-[9px] font-extrabold uppercase tracking-wider text-[#2F416D] bg-white px-2 py-0.5 rounded-full border border-[#CBD9E6]">
            {order.id}
          </span>
          <span
            className={`text-[8px] font-bold px-2 py-0.5 rounded-full border ${
              isActive
                ? "bg-[#2F416D] text-white border-[#2F416D]"
                : "bg-white text-[#587C8D] border-[#CBD9E6]"
            }`}
          >
            {isActive ? "Đang thực hiện" : "Đang chờ"}
          </span>
          <span className="text-[8px] font-medium text-[#587C8D] bg-white px-2 py-0.5 rounded-full border border-[#CBD9E6]">
            {statusLabel}
          </span>
        </div>
        <div className="flex items-center gap-1 text-[10px] text-[#587C8D] font-medium">
          <Clock size={11} />
          {fmtDate(order.scheduledAt)}
        </div>
      </div>

      {/* Two-column body */}
      <div className="p-3.5 grid sm:grid-cols-2 gap-3">

        {/* Left: Thông tin đơn */}
        <div className="rounded border border-[#CBD9E6]/70 bg-[#F5EFEB]/50 p-3 space-y-2.5">
          <p className="text-[10px] uppercase font-extrabold text-[#587C8D]">Thông tin đơn</p>

          <InfoRow icon={<User size={11} />} label="Người đặt" value={order.customerName} />
          <InfoRow icon={<Phone size={11} />} label="Điện thoại" value={order.customerPhone} />
          <InfoRow icon={<Clock size={11} />} label="Giờ hẹn" value={fmtDate(order.scheduledAt)} />

          {order.notes && (
            <div className="text-[10px] bg-white p-2 rounded-lg border border-[#CBD9E6]/60 border-l-2 border-l-[#2F416D]">
              <span className="font-bold text-[#2F416D]">Ghi chú: </span>
              <span className="text-[#587C8D]">{order.notes}</span>
            </div>
          )}

          <div className="pt-0.5">
            <span
              className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[9px] font-bold border ${
                order.status === "assigned"
                  ? "bg-white text-[#2F416D] border-[#CBD9E6]"
                  : "bg-[#2F416D]/10 text-[#2F416D] border-[#2F416D]/30"
              }`}
            >
              <span className={`w-1.5 h-1.5 rounded-full ${order.status === "assigned" ? "bg-[#587C8D]" : "bg-[#2F416D]"}`} />
              {statusLabel}
            </span>
          </div>
        </div>

        {/* Right: Thông tin dịch vụ */}
        <div className="rounded border border-[#CBD9E6]/70 bg-[#F5EFEB]/50 p-3 space-y-2.5">
          <p className="text-[10px] uppercase font-extrabold text-[#587C8D]">Thông tin dịch vụ</p>

          <div className="flex gap-2.5 items-start">
            <img
              src={order.serviceImage}
              alt={order.serviceName}
              className="w-12 h-12 rounded-lg object-cover border border-[#CBD9E6] shrink-0"
            />
            <div>
              <p className="text-xs font-extrabold text-[#2F416D]">{order.serviceName}</p>
              <p className="text-[10px] text-[#587C8D] mt-0.5">{order.packageName}</p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-1.5 text-[10px]">
            <MiniStat label="Giá gói" value={fmt(order.packagePrice)} />
            <MiniStat label="Tổng tiền" value={fmt(order.totalPrice)} highlight />
            <MiniStat label="Thời lượng" value={`${order.durationMinutes} phút`} />
            <MiniStat label="Nhà cung cấp" value={order.providerName} />
          </div>
        </div>
      </div>

          {/* Action Bar */}
          {/* Ảnh nghiệm thu khi chờ khách xác nhận */}
{order.status === "completion_confirming" && (
  <div className="px-3.5 pb-3">
    <div className="rounded border border-[#CBD9E6]/70 bg-[#F5EFEB]/50 p-2.5">
      <div className="flex items-center justify-between mb-2">
        <p className="text-[10px] uppercase font-extrabold text-[#587C8D]">
          Ảnh nghiệm thu
        </p>

        <span className="text-[8px] font-bold text-[#2F416D] bg-white border border-[#CBD9E6] rounded-full px-2 py-0.5">
          Chờ khách xác nhận
        </span>
      </div>

      {order.proofImages?.length > 0 ? (
        <div className="flex flex-wrap gap-2">
          {order.proofImages.map((src, index) => (
            <button
              key={index}
              type="button"
              onClick={() => setPreviewSrc(src)}
              className="relative h-14 w-14 overflow-hidden rounded-md border border-[#CBD9E6] bg-white group"
              title={`Xem ảnh nghiệm thu ${index + 1}`}
            >
              <img
                src={src}
                alt={`Ảnh nghiệm thu ${index + 1}`}
                className="h-full w-full object-cover"
              />

              <div className="absolute inset-0 bg-[#2F416D]/30 opacity-0 group-hover:opacity-100 transition flex items-center justify-center">
                <ZoomIn size={14} className="text-white" />
              </div>

              <span className="absolute left-0.5 top-0.5 rounded bg-[#2F416D] px-1 py-0.5 text-[7px] font-bold text-white">
                {index + 1}
              </span>
            </button>
          ))}
        </div>
      ) : (
        <div className="flex items-center gap-2 text-[10px] text-[#587C8D] bg-white rounded-lg p-2 border border-dashed border-[#CBD9E6]">
          <ImageOff size={13} />
          Chưa có ảnh nghiệm thu.
        </div>
      )}
    </div>
  </div>
)}
      {isActive && (
        <div className="px-3.5 pb-3.5 flex flex-wrap gap-2 justify-end border-t border-[#CBD9E6]/50 pt-3">
          <button
            onClick={() => onViewRoute(order)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#CBD9E6] bg-white px-3 py-1.5 text-xs font-bold text-[#2F416D] hover:bg-[#F5EFEB] transition"
          >
            <Compass size={12} className="text-[#587C8D]" /> Chỉ đường
          </button>

          <button
            onClick={() => onArrive(order.id)}
            disabled={order.status !== "assigned"}
            className="rounded-lg bg-[#2F416D] hover:bg-[#2F416D]/90 px-3 py-1.5 text-xs font-bold text-white transition disabled:opacity-35 disabled:cursor-not-allowed shadow-sm"
          >
            Xác nhận đến nơi
          </button>

          <button
            onClick={() => onComplete(order.id)}
            disabled={order.status !== "arrived"}
            className="rounded-lg border border-[#2F416D] px-3 py-1.5 text-xs font-bold text-[#2F416D] hover:bg-[#2F416D]/5 transition disabled:opacity-30 disabled:cursor-not-allowed"
          >
            Xác nhận hoàn thành
          </button>
        </div>
      )}
            </div>
            </>
  );
}

// ─── CompletedOrderCard ───────────────────────────────────────────────────────
function CompletedOrderCard({ order }) {
  const [expanded, setExpanded] = useState(false);
  const [previewSrc, setPreviewSrc] = useState(null);

  return (
    <>
      {previewSrc && (
        <ImagePreviewModal src={previewSrc} onClose={() => setPreviewSrc(null)} />
      )}
      <div
        className={`rounded border bg-white transition-all duration-200 overflow-hidden ${
          expanded ? "border-[#2F416D] shadow-sm" : "border-[#CBD9E6] hover:border-[#587C8D]"
        }`}
      >
        {/* Summary row */}
        <div
          className="flex items-center justify-between px-3.5 py-2.5 cursor-pointer select-none"
          onClick={() => setExpanded((p) => !p)}
        >
          <div className="flex items-center gap-2">
            <span className="text-[8px] font-extrabold uppercase tracking-wider text-[#2F416D] bg-[#CBD9E6]/30 px-1.5 py-0.5 rounded border border-[#CBD9E6]/60">
              {order.id}
            </span>
            <div>
              <p className="text-xs font-extrabold text-[#2F416D]">{order.serviceName}</p>
              <p className="text-[10px] text-[#587C8D]">{order.customerName} · {order.customerPhone}</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1 text-[9px] text-emerald-700 font-bold bg-emerald-50 border border-emerald-100 px-1.5 py-0.5 rounded-full">
              <CheckCircle2 size={10} /> Hoàn thành
            </span>
            {expanded ? <ChevronUp size={14} className="text-[#587C8D]" /> : <ChevronDown size={14} className="text-[#587C8D]" />}
          </div>
        </div>

        {/* Expanded detail */}
        {expanded && (
          <div className="px-3.5 pb-3.5 border-t border-[#CBD9E6]/50 space-y-3 pt-3">
            <div className="grid sm:grid-cols-2 gap-3">
              {/* Left */}
              <div className="rounded border border-[#CBD9E6]/70 bg-[#F5EFEB]/50 p-3 space-y-2">
                <p className="text-[9px] uppercase font-extrabold text-[#587C8D]">Thông tin khách</p>
                <InfoRow icon={<User size={11} />} label="Người đặt" value={order.customerName} />
                <InfoRow icon={<Phone size={11} />} label="Điện thoại" value={order.customerPhone} />
                <InfoRow icon={<Clock size={11} />} label="Giờ hẹn" value={fmtDate(order.scheduledAt)} />
                <InfoRow icon={<CheckCircle2 size={11} />} label="Hoàn thành" value={fmtDate(order.completedAt)} />
                {order.notes && (
                  <div className="text-[10px] bg-white p-2 rounded-lg border border-[#CBD9E6]/60 border-l-2 border-l-[#2F416D]">
                    <span className="font-bold text-[#2F416D]">Ghi chú: </span>
                    <span className="text-[#587C8D]">{order.notes}</span>
                  </div>
                )}
              </div>

              {/* Right */}
              <div className="rounded-xl border border-[#CBD9E6]/70 bg-[#F5EFEB]/50 p-3 space-y-2.5">
                <p className="text-[9px] uppercase font-bold text-[#587C8D]">Thông tin dịch vụ</p>
                <div className="flex gap-2.5 items-start">
                  <img
                    src={order.serviceImage}
                    alt={order.serviceName}
                    className="w-12 h-12 rounded-lg object-cover border border-[#CBD9E6] shrink-0"
                  />
                  <div>
                    <p className="text-xs font-extrabold text-[#2F416D]">{order.serviceName}</p>
                    <p className="text-[10px] text-[#587C8D] mt-0.5">{order.packageName}</p>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-1.5 text-[10px]">
                  <MiniStat label="Tổng tiền" value={fmt(order.totalPrice)} highlight />
                  <MiniStat label="Thời lượng" value={`${order.durationMinutes} phút`} />
                  <MiniStat label="Nhà cung cấp" value={order.providerName} />
                </div>
              </div>
            </div>

            {/* Proof images */}
            <div>
              <p className="text-[10px] uppercase font-bold text-[#587C8D] mb-2">Ảnh nghiệm thu</p>
              {order.proofImages?.length > 0 ? (
                <div className="grid grid-cols-3 gap-1.5">
                  {order.proofImages.map((src, i) => (
                    <div
                      key={i}
                      className="relative rounded-lg overflow-hidden aspect-square cursor-pointer group border border-[#CBD9E6]"
                      onClick={() => setPreviewSrc(src)}
                    >
                      <img src={src} alt={`Nghiệm thu ${i + 1}`} className="w-full h-full object-cover" />
                      <div className="absolute inset-0 bg-[#2F416D]/30 opacity-0 group-hover:opacity-100 transition flex items-center justify-center">
                        <ZoomIn size={18} className="text-white" />
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="flex items-center gap-2 text-[10px] text-[#587C8D] bg-[#F5EFEB] rounded-lg p-2.5 border border-[#CBD9E6]/60">
                  <ImageOff size={14} className="text-[#CBD9E6]" />
                  Chưa có ảnh nghiệm thu.
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </>
  );
}

// ─── Shared small components ─────────────────────────────────────────────────
function InfoRow({ icon, label, value }) {
  return (
    <div className="flex items-start gap-1.5 text-[10px]">
      <span className="text-[#587C8D] mt-0.5 shrink-0">{icon}</span>
      <div>
        <span className="text-[#587C8D]">{label}: </span>
        <span className="font-bold text-[#2F416D]">{value}</span>
      </div>
    </div>
  );
}

function MiniStat({ label, value, highlight }) {
  return (
    <div className={`rounded-md p-1.5 border ${highlight ? "bg-[#2F416D]/5 border-[#2F416D]/20" : "bg-white border-[#CBD9E6]/60"}`}>
      <p className="text-[8px] text-[#587C8D] font-medium">{label}</p>
      <p className={`font-extrabold mt-0.5 ${highlight ? "text-[#2F416D]" : "text-[#2F416D]"} text-[11px]`}>{value}</p>
    </div>
  );
}

// ─── Main Component ──────────────────────────────────────────────────────────
export default function StaffOrders() {
const [orders, setOrders] = useState([]);
const { user } = useAuth();
  const [activeTab, setActiveTab] = useState("current");
    const [mapOrder, setMapOrder] = useState(null);
    const [completionOrder, setCompletionOrder] = useState(null);
const [completionFiles, setCompletionFiles] = useState([]);
const [completionPreviews, setCompletionPreviews] = useState([]);

 const activeOrders = orders.filter(
  (o) =>
    o.status === "assigned" ||
    o.status === "arrived" ||
    o.status === "completion_confirming"
    );
    const completedOrders = orders.filter((o) => o.status === "completed");

const handleArrive = async (id) => {
  try {
    const order = orders.find((o) => o.id === id);
    if (!order?.bookingId) return;

    await confirmArrival(order.bookingId);

    setOrders((prev) =>
      prev.map((o) =>
        o.id === id ? { ...o, status: "arrived" } : o
      )
    );
  } catch (error) {
    console.error("CONFIRM ARRIVAL ERROR", error);
    alert("Xác nhận đến nơi thất bại");
  }
};

const handleComplete = (id) => {
  const order = orders.find((o) => o.id === id);
  if (!order) return;

  setCompletionOrder(order);
  setCompletionFiles([]);
  setCompletionPreviews([]);
    };

    const handleSubmitCompletion = async () => {
  try {
    if (!completionOrder?.bookingId) return;

    if (completionFiles.length === 0) {
      alert("Vui lòng tải ít nhất 1 ảnh nghiệm thu");
      return;
    }

    const staffId = user?.authId || localStorage.getItem("authId");

    await requestCompleteBooking(
      completionOrder.bookingId,
      staffId,
      completionFiles
    );

    setOrders((prev) =>
      prev.map((o) =>
        o.bookingId === completionOrder.bookingId
          ? {
              ...o,
              status: "completion_confirming",
              proofImages: completionPreviews,
            }
          : o
      )
    );

    setCompletionOrder(null);
    setCompletionFiles([]);
    setCompletionPreviews([]);

    alert("Đã gửi nghiệm thu, đang chờ khách hàng xác nhận");
  } catch (error) {
    console.error("REQUEST COMPLETE BOOKING ERROR", error);
    alert("Gửi nghiệm thu thất bại");
  }
};

    const handleSelectProofImages = (e) => {
  const files = Array.from(e.target.files || []);
  setCompletionFiles(files);
  setCompletionPreviews(files.map((file) => URL.createObjectURL(file)));
};

    const handleViewRoute = (order) => setMapOrder(order);

    const loadStaffBookings = async () => {
  try {
    const authId = user?.authId || localStorage.getItem("authId");
    if (!authId) return;


const data = await getStaffBookings(authId);
    const mapped = data.map((booking) => ({
      id: `SO-${booking.bookingId}`,
      bookingId: booking.bookingId,
      status: mapStatus(booking.status),

      customerName: booking.customerName || "Chưa có tên khách",
      customerPhone: booking.customerPhone || "Chưa có SĐT",

      serviceName: booking.serviceName,
      serviceImage: resolveImageUrl(booking.serviceImage),
      packageName: booking.packageName,
      packagePrice: booking.basePrice,
      totalPrice: booking.totalPrice,
      durationMinutes: booking.durationMinutes,

      providerName: booking.providerName,
      scheduledAt: booking.scheduledTime,
      completedAt: booking.status === "COMPLETED" ? booking.updatedAt : null,

      notes: booking.note,
     proofImages: booking.proofImageUrls?.length > 0
  ? booking.proofImageUrls.map(resolveImageUrl)
  : [],
    }));

    setOrders(mapped);
  } catch (error) {
    console.error("LOAD STAFF BOOKINGS ERROR", error);
  }
    };

    const mapStatus = (status = "") => {
  switch (status.toUpperCase()) {
    case "ON_THE_WAY":
    case "ASSIGNED":
    case "CONFIRMED":
          return "assigned";

    case "ARRIVAL_CONFIRMING":
    case "ARRIVED":
    case "START_WORK_CONFIRMING":
    case "IN_PROGRESS":
          return "arrived";

          case "COMPLETION_CONFIRMING":
  return "completion_confirming";

    case "COMPLETED":
      return "completed";

    default:
      return "assigned";
  }
    };

    useEffect(() => {
    if (user?.authId) {
        loadStaffBookings();
    }
    }, [user?.authId]);

  return (
    <>
      {/* Map Modal */}
      {mapOrder && (
        <MapModal
          order={mapOrder}
          onClose={() => setMapOrder(null)}
          onArrive={handleArrive}
        />
          )}
          {completionOrder && (
  <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-3 backdrop-blur-sm">
    <div className="w-full max-w-lg rounded-2xl bg-white border border-[#CBD9E6] shadow-2xl overflow-hidden">
      <div className="flex items-center justify-between px-4 py-3 bg-[#2F416D] text-white">
        <div>
          <p className="text-[9px] uppercase tracking-widest font-bold opacity-70">
            Nghiệm thu hoàn thành
          </p>
          <h3 className="text-sm font-extrabold">
            {completionOrder.serviceName}
          </h3>
        </div>

        <button
          onClick={() => setCompletionOrder(null)}
          className="p-1.5 rounded-lg hover:bg-white/20 transition"
        >
          <X size={16} />
        </button>
      </div>

      <div className="p-4 space-y-3">
        <div className="rounded-lg border border-[#CBD9E6] bg-[#F5EFEB]/50 p-3 text-[11px]">
          <p>
            <b>Đơn:</b> {completionOrder.id}
          </p>
          <p>
            <b>Khách:</b> {completionOrder.customerName} ·{" "}
            {completionOrder.customerPhone}
          </p>
          <p>
            <b>Gói:</b> {completionOrder.packageName}
          </p>
        </div>

        <label className="block">
          <span className="text-[11px] font-bold text-[#2F416D]">
            Tải ảnh nghiệm thu
          </span>

          <input
            type="file"
            accept="image/*"
            multiple
            onChange={handleSelectProofImages}
            className="mt-1 block w-full text-xs text-[#587C8D]
              file:mr-3 file:rounded-lg file:border-0
              file:bg-[#2F416D] file:px-3 file:py-1.5
              file:text-xs file:font-bold file:text-white"
          />
        </label>

        {completionPreviews.length > 0 ? (
          <div className="grid grid-cols-3 gap-2">
            {completionPreviews.map((src, index) => (
              <div
                key={index}
                className="relative aspect-square overflow-hidden rounded-lg border border-[#CBD9E6]"
              >
                <img
                  src={src}
                  alt={`Ảnh nghiệm thu ${index + 1}`}
                  className="h-full w-full object-cover"
                />
                <span className="absolute left-1 top-1 rounded bg-[#2F416D] px-1.5 py-0.5 text-[8px] font-bold text-white">
                  {completionOrder.bookingId}_{user?.authId || localStorage.getItem("authId")}_{index + 1}
                </span>
              </div>
            ))}
          </div>
        ) : (
          <div className="flex items-center gap-2 rounded-lg border border-dashed border-[#CBD9E6] bg-[#F5EFEB] p-4 text-[11px] text-[#587C8D]">
            <ImageOff size={16} />
            Chưa chọn ảnh nghiệm thu.
          </div>
        )}
      </div>

      <div className="flex justify-end gap-2 border-t border-[#CBD9E6] px-4 py-3">
        <button
          onClick={() => setCompletionOrder(null)}
          className="rounded-lg border border-[#CBD9E6] px-3 py-1.5 text-xs font-bold text-[#587C8D] hover:bg-[#F5EFEB]"
        >
          Hủy
        </button>

        <button
          onClick={handleSubmitCompletion}
          className="rounded-lg bg-[#2F416D] px-3 py-1.5 text-xs font-bold text-white hover:bg-[#2F416D]/90"
        >
          Xác nhận gửi nghiệm thu
        </button>
      </div>
    </div>
  </div>
)}

      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800;900&display=swap');
        .fi-root { font-family: 'Inter', sans-serif; }
      `}</style>

      <div className="fi-root min-h-screen bg-[#F5EFEB] p-2 sm:p-2 text-[#2F416D]">
        <div className="max-w-7xl mx-auto space-y-2">

          {/* Header */}
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between pb-3 border-b border-[#CBD9E6]">
            <div>
              <h1 className="text-sm font-extrabold text-[#2F416D] tracking-tight uppercase">Quản lý đơn</h1>
              <p className="text-[10px] text-[#587C8D] mt-0.5">Theo dõi và cập nhật trạng thái đơn dịch vụ</p>
            </div>

            {/* Tabs */}
            <div className="flex bg-white p-0.5 rounded-xl border border-[#CBD9E6] self-start sm:self-auto shadow-sm">
              <button
                onClick={() => setActiveTab("current")}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[11px] font-bold transition-all duration-200 ${
                  activeTab === "current" ? "bg-[#2F416D] text-white shadow-sm" : "text-[#587C8D] hover:text-[#2F416D]"
                }`}
              >
                <Play size={11} />
                Đang thực hiện
                {activeOrders.length > 0 && (
                  <span className={`text-[9px] px-1.5 py-0.5 rounded-full font-extrabold ${activeTab === "current" ? "bg-white text-[#2F416D]" : "bg-[#2F416D] text-white"}`}>
                    {activeOrders.length}
                  </span>
                )}
              </button>
              <button
                onClick={() => setActiveTab("history")}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[11px] font-bold transition-all duration-200 ${
                  activeTab === "history" ? "bg-[#2F416D] text-white shadow-sm" : "text-[#587C8D] hover:text-[#2F416D]"
                }`}
              >
                <History size={11} />
                Lịch sử ({completedOrders.length})
              </button>
            </div>
          </div>

          {/* Content */}
          {activeTab === "current" ? (
            activeOrders.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-[#CBD9E6] bg-white p-10 text-center flex flex-col items-center justify-center">
                <CheckCircle2 size={36} className="text-[#CBD9E6] mb-2" />
                <h3 className="text-sm font-extrabold text-[#2F416D]">Không có đơn tồn đọng</h3>
                <p className="text-[11px] text-[#587C8D] mt-1 max-w-xs">Tất cả đơn đã hoàn thành. Bạn có thể xem lại trong mục Lịch sử.</p>
              </div>
            ) : (
              <div className="space-y-3">
                {/* Guide */}
                <div className="rounded-md border border-[#CBD9E6] bg-white px-3 py-2.5 flex flex-wrap items-center gap-x-4 gap-y-1">
                  <Info size={12} className="text-[#587C8D] shrink-0" />
                  {[
                    "Bấm Chỉ đường để xem bản đồ.",
                    "Xác nhận đến nơi khi có mặt tại địa chỉ.",
                    "Xác nhận hoàn thành sau khi kết thúc dịch vụ.",
                  ].map((t, i) => (
                    <span key={i} className="text-[10px] text-[#587C8D]">
                      <strong className="text-[#2F416D]">{i + 1}.</strong> {t}
                    </span>
                  ))}
                </div>

                {activeOrders.map((order, idx) => (
                  <ActiveOrderCard
                    key={order.id}
                    order={order}
                    isActive={idx === 0}
                    onArrive={handleArrive}
                    onComplete={handleComplete}
                    onViewRoute={handleViewRoute}
                  />
                ))}
              </div>
            )
          ) : (
            completedOrders.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-[#CBD9E6] bg-white p-10 text-center flex flex-col items-center justify-center">
                <History size={36} className="text-[#CBD9E6] mb-2" />
                <h3 className="text-sm font-extrabold text-[#2F416D]">Lịch sử trống</h3>
                <p className="text-[11px] text-[#587C8D] mt-1">Chưa có đơn nào hoàn thành trong ca hôm nay.</p>
              </div>
            ) : (
              <div className="space-y-2">
                <p className="text-[11px] font-bold text-[#587C8D] px-1">Đơn đã hoàn thành – bấm để xem chi tiết</p>
                {completedOrders.map((order) => (
                  <CompletedOrderCard key={order.id} order={order} />
                ))}
              </div>
            )
          )}
        </div>
      </div>
    </>
  );
}
