import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import {
  AlertCircle,
  ArrowUpRight,
  CalendarDays,
  Clock3,
  ChevronDown,
  ClipboardList,
  ExternalLink,
  FileText,
  Headset,
  Image as ImageIcon,
  ChevronLeft,
  ChevronRight,
  Minus,
  Plus,
  RotateCcw,
  Paperclip,
  ImageOff,
  MessageSquareText,
  RefreshCw,
  Search,
  ShieldCheck,
  Store,
  X,
} from "lucide-react";
import { getCustomerBookings } from "../../api/BookingApi";
import { API_BASE_URL } from "../../api/apiClient";
import { resolveApiUrl } from "../../utils/apiUrl";
const ComplaintDetailModal = lazy(() => import("../complaint/ComplaintDetailModal"));
// Component dùng React + Tailwind CSS v4, KHÔNG cần file CSS riêng.
// Không sửa logic gửi khiếu nại trong BookingDetailPage.
const FILTERS = [
  { value: "all", label: "Tất cả" },
  { value: "pending", label: "Chờ xử lý" },
  { value: "review", label: "Đang xem xét" },
  { value: "finished", label: "Đã kết thúc" },
];
const STATUS = {
  PENDING: { label: "Chờ xử lý", tone: "pending" },
  UNDER_REVIEW: { label: "Đang xem xét", tone: "review" },
  RESOLVED: { label: "Đã giải quyết", tone: "success" },
  REJECTED: { label: "Đã từ chối", tone: "danger" },
  CANCELLED: { label: "Đã hủy", tone: "neutral" },
  CLOSED: { label: "Đã đóng", tone: "neutral" },
};
// Màu sắc cố định theo thiết kế sáng Ocean; không hỗ trợ chuyển theme riêng.
const extractList = (value) => {
  if (Array.isArray(value)) return value;
  if (Array.isArray(value?.content)) return value.content;
  if (Array.isArray(value?.data)) return value.data;
  if (Array.isArray(value?.data?.content)) return value.data.content;
  return [];
};
const dateValue = (value) => {
  if (!value) return 0;
  const result = new Date(String(value).replace(" ", "T")).getTime();
  return Number.isFinite(result) ? result : 0;
};
const formatDate = (value) => {
  const ms = dateValue(value);
  return ms ? new Date(ms).toLocaleDateString("vi-VN") : "Chưa có ngày";
};
const formatDateTime = (value) => {
  const ms = dateValue(value);
  return ms
    ? new Date(ms).toLocaleString("vi-VN", {
        day: "2-digit", month: "2-digit", year: "numeric",
        hour: "2-digit", minute: "2-digit", hour12: false,
      })
    : "Chưa có thời gian";
};
const matchesStatus = (status, filter) => {
  const key = String(status || "").toUpperCase();
  if (filter === "all") return true;
  if (filter === "pending") return key === "PENDING";
  if (filter === "review") return key === "UNDER_REVIEW";
  return ["RESOLVED", "REJECTED", "CANCELLED", "CLOSED"].includes(key);
};
const responderLabel = (role) => {
  const key = String(role || "").toUpperCase();
  if (key.includes("CUSTOMER")) return "Bạn";
  if (key.includes("PROVIDER")) return "Nhà cung cấp";
  if (key.includes("STAFF")) return "Nhân viên hỗ trợ";
  if (key.includes("ADMIN")) return "Bộ phận hỗ trợ Ocean";
  return "Chưa xác định";
};
const statusClass = (tone) => {
  const styles = {
    pending: "bg-[#FFF3D8] text-[#93610D]",
    review: "bg-[#E6F1FC] text-[#245B88]",
    success: "bg-[#E6F7EC] text-[#206D42]",
    danger: "bg-[#FFF0F0] text-[#AF3E49]",
    neutral: "bg-[#F4F7FA] text-[#647B8E]",
  };
  return styles[tone] || styles.neutral;
};
async function fetchMyComplaints(token, signal) {
  if (!token) throw new Error("Bạn cần đăng nhập để xem khiếu nại.");
  const base = String(API_BASE_URL || "").replace(/\/$/, "");
  const response = await fetch(`${base}/api/complaints/my`, {
    method: "GET",
    signal,
    headers: { Authorization: `Bearer ${token}`, Accept: "application/json" },
  });
  if (!response.ok) {
    throw new Error(
      response.status === 401
        ? "Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại."
        : "Không thể tải danh sách khiếu nại."
    );
  }
  return extractList(await response.json());
}
// =========================================================
// Request cache (trong RAM, không lưu thông tin khiếu nại vào localStorage)
// - Một khách + một phiên đăng nhập dùng chung một cache.
// - Tự làm mới sau 60 giây; đổi tab/quay lại không phải tải từ đầu.
// - Giữ request đang chạy khi rời trang để lần vào sau có thể dùng lại.
// =========================================================
const COMPLAINT_CACHE_MS = 60_000;
const BOOKING_CACHE_MS = 120_000;
const complaintCache = new Map();
const complaintRequests = new Map();
const bookingCache = new Map();
const bookingRequests = new Map();
const cacheGet = (map, key) => map.get(key) ?? null;
const cacheFresh = (entry, maxAge) =>
  Boolean(entry && Date.now() - entry.savedAt < maxAge);
function cacheSet(map, key, items) {
  // Giới hạn số phiên trong RAM; không ghi dữ liệu nhạy cảm ra storage.
  map.delete(key);
  map.set(key, { items, savedAt: Date.now() });
  while (map.size > 4) map.delete(map.keys().next().value);
}
function getComplaintsFast(token, customerId, force = false) {
  const key = `${customerId}:${token}`;
  const cached = cacheGet(complaintCache, key);
  if (!force && cacheFresh(cached, COMPLAINT_CACHE_MS)) {
    return Promise.resolve(cached.items);
  }
  if (complaintRequests.has(key)) {
    return complaintRequests.get(key);
  }
  const request = fetchMyComplaints(token).then((items) => {
    const sorted = [...items]
      .filter((item) => item?.complaintId != null)
      .sort((a, b) => dateValue(b.createdAt) - dateValue(a.createdAt));
    if (complaintRequests.get(key) === request) {
      cacheSet(complaintCache, key, sorted);
    }
    return sorted;
  }).finally(() => {
    if (complaintRequests.get(key) === request) complaintRequests.delete(key);
  });
  complaintRequests.set(key, request);
  return request;
}
// Tải trước khi người dùng còn ở Trang Tôi; dùng chung cache/request với danh sách.
// Chỉ đọc khiếu nại của chính người đang đăng nhập, không gọi API mới.
export function prefetchCustomerComplaints(token, customerId) {
  if (!token || customerId == null || customerId === "") return Promise.resolve([]);
  return getComplaintsFast(token, customerId);
}
function getBookingsFast(customerId, token, force = false) {
  const key = `${customerId}:${token}`;
  const cached = cacheGet(bookingCache, key);
  if (!force && cacheFresh(cached, BOOKING_CACHE_MS)) {
    return Promise.resolve(cached.items);
  }
  if (bookingRequests.has(key)) {
    return bookingRequests.get(key);
  }
  const request = getCustomerBookings(customerId).then((value) => {
    const items = extractList(value);
    if (bookingRequests.get(key) === request) {
      cacheSet(bookingCache, key, items);
    }
    return items;
  }).finally(() => {
    if (bookingRequests.get(key) === request) bookingRequests.delete(key);
  });
  bookingRequests.set(key, request);
  return request;
}
// Dùng lại 1 request Booking API cho Trang Tôi, thống kê và Khiếu nại.
// Có cache RAM 120 giây, không lưu thông tin đơn hàng vào localStorage.
export function prefetchCustomerBookings(token, customerId) {
  if (!token || customerId == null || customerId === "") return Promise.resolve([]);
  return getBookingsFast(customerId, token);
}
const readLocalToken = () => {
  try { return localStorage.getItem("token") || ""; }
  catch { return ""; }
};
function ServiceImage({ src, alt, eager = false }) {
  const [failed, setFailed] = useState(false);
  useEffect(() => setFailed(false), [src]);
  const resolvedSrc = resolveApiUrl(src);
  return (
    <div className="flex h-[86px] w-[86px] shrink-0 items-center justify-center overflow-hidden rounded-xl border border-[#DCE5EE] bg-[#F4F7FA] text-[#647B8E] sm:h-[90px] sm:w-[90px]">
      {resolvedSrc && !failed ? (
        <img
          src={resolvedSrc}
          alt={alt || "Ảnh dịch vụ"}
          loading={eager ? "eager" : "lazy"}
          decoding="async"
          onError={() => setFailed(true)}
          className="h-full w-full object-cover transition-transform duration-300 group-hover/service:scale-[1.04]"
        />
      ) : (
        <ImageOff size={23} strokeWidth={1.7} aria-label="Chưa có ảnh dịch vụ" />
      )}
    </div>
  );
}
function ProviderAvatar({ src, name, eager = false }) {
  const [failed, setFailed] = useState(false);
  useEffect(() => setFailed(false), [src]);
  const resolvedSrc = resolveApiUrl(src);
  return (
    <span className="flex h-5 w-5 shrink-0 items-center justify-center overflow-hidden rounded-full border border-[#DCE5EE] bg-[#F4F7FA] text-[9px] font-extrabold text-[#2F416D] shadow-sm transition-transform duration-200 group-hover/provider:scale-110 group-hover/provider:border-[#587C8D]">
      {resolvedSrc && !failed ? (
        <img
          src={resolvedSrc}
          alt={`Ảnh đại diện ${name || "nhà cung cấp"}`}
          loading={eager ? "eager" : "lazy"}
          decoding="async"
          onError={() => setFailed(true)}
          className="h-full w-full object-cover"
        />
      ) : name ? (
        name.trim().charAt(0).toLocaleUpperCase("vi-VN")
      ) : (
        <Store size={13} strokeWidth={1.8} />
      )}
    </span>
  );
}
// Skeleton giống đúng bố cục card thật, không dùng loader quay ở giữa trang.
function SkeletonLine({ className = "" }) {
  return <span className={`block rounded-md bg-[#DCE5EE] motion-safe:animate-pulse ${className}`} />;
}
function ComplaintCardSkeleton() {
  return (
    <div
      aria-hidden="true"
      className="min-w-0 overflow-hidden rounded-2xl border border-[#DCE5EE] bg-white"
    >
      <div className="flex gap-2 px-2.5 py-1.5 sm:gap-2.5 sm:px-3">
        <div className="h-[86px] w-[86px] shrink-0 rounded-xl bg-[#F4F7FA] motion-safe:animate-pulse sm:h-[90px] sm:w-[90px]" />
        <div className="min-w-0 flex-1 space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <SkeletonLine className="h-4 w-[46%]" />
            <SkeletonLine className="h-5 w-20 rounded-full" />
          </div>
          <SkeletonLine className="h-3 w-[68%] max-w-[260px]" />
          <div className="flex items-center gap-2 pt-0.5">
            <SkeletonLine className="h-5 w-5 rounded-full" />
            <SkeletonLine className="h-3 w-28" />
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
            <SkeletonLine className="h-3 w-32" />
            <SkeletonLine className="h-7 w-32 rounded-lg" />
          </div>
        </div>
      </div>
      <div className="flex h-[38px] items-center gap-2 border-t border-[#DCE5EE] bg-[#F4F7FA] px-2.5">
        <SkeletonLine className="h-5 w-5 rounded-md" />
        <SkeletonLine className="h-3 w-24" />
        <SkeletonLine className="h-3 w-[30%]" />
      </div>
    </div>
  );
}
// =========================================================
// NỘI DUNG KHIẾU NẠI / PHẢN HỒI
// - Mỗi card ghi rõ loại nội dung, người gửi, thời gian.
// - Nội dung văn bản và hình ảnh/tệp được tách thành mục riêng.
// - Giữ nguyên dữ liệu gốc từ API, không tạo hội thoại giả.
// =========================================================
function Attachments({ items, label, onPreviewImages }) {
  if (!Array.isArray(items) || items.length === 0) return null;
  const attachments = items.map((item, index) => {
    const url = resolveApiUrl(item?.fileUrl || item?.url || item?.imageUrl);
    if (!url) return null;
    const type = String(
      item?.evidenceType || item?.type || item?.contentType || ""
    ).toUpperCase();
    const isImage =
      type.includes("IMAGE") ||
      type.includes("PHOTO") ||
      /\.(jpe?g|png|webp|gif)(?:\?|$)/i.test(url);
    return {
      id: item?.evidenceId || item?.replyEvidenceId || item?.id || `${url}-${index}`,
      url,
      isImage,
      index,
    };
  }).filter(Boolean);
  const images = attachments.filter((item) => item.isImage);
  const files = attachments.filter((item) => !item.isImage);
  if (!attachments.length) return null;
  return (
    <div className="mt-3 space-y-3 border-t border-[#DCE5EE] pt-3" aria-label={label}>
      {images.length > 0 && (
        <div>
          <div className="mb-2 flex items-center gap-1.5 text-[11px] font-semibold text-[#2F416D]">
            <ImageIcon size={14} className="shrink-0 text-[#587C8D]" />
            Hình ảnh minh chứng
            <span className="font-normal text-[#75869B]">({images.length})</span>
          </div>
          <div className="flex flex-wrap gap-2">
            {images.map((item, imageIndex) => (
              <button
                key={item.id}
                type="button"
                onClick={() => onPreviewImages(images.map((image) => image.url), imageIndex)}
                aria-label={`Xem hình ảnh minh chứng ${imageIndex + 1} trong cửa sổ xem ảnh`}
                title="Xem ảnh, phóng to và thu nhỏ ngay tại trang"
                className="group/image relative flex h-[76px] w-[76px] shrink-0 items-center justify-center overflow-hidden rounded-lg border border-[#DCE5EE] bg-white transition-all duration-200 hover:-translate-y-0.5 hover:border-[#9DB4C8] hover:shadow-md focus-visible:outline-2 focus-visible:outline-[#587C8D]"
              >
                <img
                  src={item.url}
                  alt={`Ảnh minh chứng ${imageIndex + 1}`}
                  loading="lazy"
                  decoding="async"
                  className="h-full w-full object-cover transition-transform duration-200 group-hover/image:scale-105"
                />
                <span className="pointer-events-none absolute bottom-1 right-1 rounded-md bg-[#1D2939]/80 px-1.5 py-0.5 text-[9px] font-medium text-white opacity-0 transition-opacity group-hover/image:opacity-100">
                  Xem ảnh
                </span>
              </button>
            ))}
          </div>
        </div>
      )}
      {files.length > 0 && (
        <div>
          <div className="mb-2 flex items-center gap-1.5 text-[11px] font-semibold text-[#2F416D]">
            <Paperclip size={14} className="shrink-0 text-[#587C8D]" />
            Tệp minh chứng
            <span className="font-normal text-[#75869B]">({files.length})</span>
          </div>
          <div className="flex flex-wrap gap-2">
            {files.map((item, index) => (
              <a
                key={item.id}
                href={item.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-9 items-center gap-2 rounded-lg border border-[#DCE5EE] bg-white px-3 text-[11px] font-medium text-[#2F416D] transition-colors hover:border-[#9DB4C8] hover:bg-[#F4F7FA]"
              >
                <FileText size={15} className="text-[#587C8D]" />
                Tệp đính kèm {index + 1}
                <ExternalLink size={12} className="text-[#75869B]" />
              </a>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
// =========================================================
// MODAL XEM ẢNH MINH CHỨNG - xem ngay trong trang
// Có +/- , đặt lại, chuột cuộn, kéo ảnh khi phóng to,
// Escape để đóng, mũi tên để chuyển ảnh trong cùng nhóm.
// =========================================================
const clampZoom = (value) => Math.min(4, Math.max(1, Math.round(value * 100) / 100));
function EvidenceImageModal({ preview, onClose, onNavigate }) {
  const stageRef = useRef(null);
  const closeButtonRef = useRef(null);
  const dragRef = useRef(null);
  const [zoom, setZoom] = useState(1);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [dragging, setDragging] = useState(false);
  const images = preview.images;
  const index = preview.index;
  const src = images[index];
  const changeZoom = useCallback((delta) => {
    setZoom((previous) => clampZoom(previous + delta));
  }, []);
  useEffect(() => {
    setZoom(1);
    setOffset({ x: 0, y: 0 });
    setDragging(false);
    dragRef.current = null;
  }, [src]);
  useEffect(() => {
    if (zoom === 1) setOffset({ x: 0, y: 0 });
  }, [zoom]);
  useEffect(() => {
    const previouslyFocused = document.activeElement;
    closeButtonRef.current?.focus();
    return () => previouslyFocused?.focus?.();
  }, []);
  useEffect(() => {
    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const handleKeys = (event) => {
      if (event.key === "Escape") {
        event.preventDefault();
        onClose();
      } else if (event.key === "ArrowLeft" && images.length > 1) {
        event.preventDefault();
        onNavigate(-1);
      } else if (event.key === "ArrowRight" && images.length > 1) {
        event.preventDefault();
        onNavigate(1);
      } else if (event.key === "+" || event.key === "=") {
        event.preventDefault();
        changeZoom(0.25);
      } else if (event.key === "-" || event.key === "_") {
        event.preventDefault();
        changeZoom(-0.25);
      } else if (event.key === "0") {
        event.preventDefault();
        setZoom(1);
        setOffset({ x: 0, y: 0 });
      }
    };
    document.addEventListener("keydown", handleKeys);
    return () => {
      document.body.style.overflow = originalOverflow;
      document.removeEventListener("keydown", handleKeys);
    };
  }, [images.length, onClose, onNavigate, changeZoom]);
  // Listener không passive để cuộn bánh xe phóng to mà không cuộn cả trang.
  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return undefined;
    const handleWheel = (event) => {
      event.preventDefault();
      changeZoom(event.deltaY < 0 ? 0.25 : -0.25);
    };
    stage.addEventListener("wheel", handleWheel, { passive: false });
    return () => stage.removeEventListener("wheel", handleWheel);
  }, [changeZoom]);
  const handlePointerDown = (event) => {
    if (zoom <= 1 || event.button !== 0) return;
    const stage = stageRef.current;
    dragRef.current = {
      id: event.pointerId, x: event.clientX, y: event.clientY,
      offsetX: offset.x, offsetY: offset.y,
    };
    stage?.setPointerCapture(event.pointerId);
    setDragging(true);
  };
  const handlePointerMove = (event) => {
    const drag = dragRef.current;
    const stage = stageRef.current;
    if (!drag || drag.id !== event.pointerId || !stage) return;
    const limitX = (stage.clientWidth * (zoom - 1)) / 2;
    const limitY = (stage.clientHeight * (zoom - 1)) / 2;
    const bound = (number, limit) => Math.max(-limit, Math.min(limit, number));
    setOffset({
      x: bound(drag.offsetX + event.clientX - drag.x, limitX),
      y: bound(drag.offsetY + event.clientY - drag.y, limitY),
    });
  };
  const stopDragging = () => {
    dragRef.current = null;
    setDragging(false);
  };
  const resetZoom = () => {
    setZoom(1);
    setOffset({ x: 0, y: 0 });
  };
  const controlClass = "inline-flex h-9 w-9 items-center justify-center rounded-lg border border-white/15 bg-white/10 text-white transition hover:bg-white/20 disabled:cursor-not-allowed disabled:opacity-35";
  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Xem hình ảnh minh chứng"
      className="fixed inset-0 z-[99999] flex flex-col bg-[#0B1220]/95 text-white"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <header className="relative z-10 flex shrink-0 items-center justify-between gap-3 border-b border-white/10 px-3 py-3 sm:px-5">
        <div className="min-w-0">
          <h2 className="text-[13px] font-semibold text-white">Hình ảnh minh chứng</h2>
          <p className="mt-0.5 text-[11px] text-slate-300">
            {images.length > 1 ? `Ảnh ${index + 1}/${images.length} · ` : ""}Cuộn chuột để thu/phóng, kéo ảnh khi đã phóng to
          </p>
        </div>
        <button ref={closeButtonRef} type="button" onClick={onClose} aria-label="Đóng xem ảnh" title="Đóng (Esc)" className={controlClass}>
          <X size={19} />
        </button>
      </header>
      <div className="relative flex min-h-0 flex-1 items-center justify-center overflow-hidden px-3 py-4 sm:px-14">
        <div
          ref={stageRef}
          className={`flex h-full w-full items-center justify-center overflow-hidden rounded-lg select-none ${zoom > 1 ? (dragging ? "cursor-grabbing" : "cursor-grab") : "cursor-default"}`}
          style={{ touchAction: zoom > 1 ? "none" : "auto" }}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={stopDragging}
          onPointerCancel={stopDragging}
          onLostPointerCapture={stopDragging}
          onDoubleClick={() => zoom === 1 ? changeZoom(1) : resetZoom()}
          onClick={(event) => {
            if (zoom === 1 && event.target === event.currentTarget) onClose();
          }}
        >
          <img
            key={src}
            src={src}
            alt={`Ảnh minh chứng ${index + 1}`}
            draggable={false}
            className={`max-h-full max-w-full select-none object-contain ${dragging ? "" : "transition-transform duration-150"}`}
            style={{ transform: `translate(${offset.x}px, ${offset.y}px) scale(${zoom})` }}
          />
        </div>
        {images.length > 1 && (
          <>
            <button type="button" onClick={() => onNavigate(-1)} aria-label="Ảnh trước" className="absolute left-2 top-1/2 z-10 -translate-y-1/2 rounded-full bg-white/15 p-2.5 text-white transition hover:bg-white/30 sm:left-5">
              <ChevronLeft size={20} />
            </button>
            <button type="button" onClick={() => onNavigate(1)} aria-label="Ảnh tiếp" className="absolute right-2 top-1/2 z-10 -translate-y-1/2 rounded-full bg-white/15 p-2.5 text-white transition hover:bg-white/30 sm:right-5">
              <ChevronRight size={20} />
            </button>
          </>
        )}
      </div>
      <footer className="relative z-10 flex shrink-0 flex-wrap items-center justify-center gap-2 border-t border-white/10 bg-[#111A2A]/95 px-3 py-3">
        <button type="button" onClick={() => changeZoom(-0.25)} disabled={zoom <= 1} aria-label="Thu nhỏ ảnh" title="Thu nhỏ" className={controlClass}>
          <Minus size={17} />
        </button>
        <span className="min-w-[64px] text-center text-[12px] font-semibold tabular-nums text-white">{Math.round(zoom * 100)}%</span>
        <button type="button" onClick={() => changeZoom(0.25)} disabled={zoom >= 4} aria-label="Phóng to ảnh" title="Phóng to" className={controlClass}>
          <Plus size={17} />
        </button>
        <div className="mx-1 h-6 w-px bg-white/15" />
        <button type="button" onClick={resetZoom} title="Đặt lại 100%" className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-white/15 bg-white/10 px-3 text-[11px] font-medium text-white transition hover:bg-white/20">
          <RotateCcw size={15} /> Đặt lại
        </button>
      </footer>
    </div>,
    document.body
  );
}
function getReplyHeading(role, original) {
  if (original) return "Khiếu nại ban đầu";
  if (role === "Bạn") return "Phản hồi bổ sung từ bạn";
  if (role === "Nhà cung cấp") return "Phản hồi từ nhà cung cấp";
  if (role === "Nhân viên hỗ trợ") return "Phản hồi từ nhân viên hỗ trợ";
  if (role === "Bộ phận hỗ trợ Ocean") return "Phản hồi từ bộ phận hỗ trợ Ocean";
  return "Phản hồi xử lý";
}
function Reply({ role, message, date, evidences, onPreviewImages, fromCustomer = false, original = false }) {
  const heading = getReplyHeading(role, original);
  const isMine = original || fromCustomer;
  const Icon = original ? MessageSquareText :
    role === "Nhà cung cấp" ? Store :
    role === "Nhân viên hỗ trợ" ? Headset :
    role === "Bộ phận hỗ trợ Ocean" ? ShieldCheck :
    MessageSquareText;
  // Tin của khách hàng nằm bên phải; phản hồi của các bên khác nằm bên trái.
  // Giữ khoảng trống ở phía đối diện kể cả trên màn hình nhỏ.
  return (
    <div className={`flex w-full ${isMine ? "justify-end" : "justify-start"}`}>
      <section
        className={`min-w-0 w-[94%] rounded-xl border px-3 py-3 sm:w-[85%] sm:px-4 ${
          isMine
            ? original
              ? "border-[#D3E0EB] border-r-[3px] border-r-[#2F416D] bg-[#EDF3F8]"
              : "border-[#DCE5EE] border-r-[3px] border-r-[#68899C] bg-[#F0F5FA]"
            : "border-[#DCE5EE] border-l-[3px] border-l-[#587C8D] bg-white"
        }`}
        aria-label={heading}
      >
        <div className="flex flex-wrap items-start justify-between gap-x-3 gap-y-2">
          <div className="flex min-w-0 items-center gap-2.5">
            <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${
              isMine ? "bg-[#DDE8F2] text-[#2F416D]" : "bg-[#EAF1F6] text-[#587C8D]"
            }`}>
              <Icon size={16} strokeWidth={1.9} />
            </span>
            <div className="min-w-0">
              <h4 className="text-[12px] font-semibold leading-5 text-[#2F416D]">
                {heading}
              </h4>
              <p className="text-[10px] leading-4 text-[#75869B]">
                {original ? "Người gửi: Bạn (khách hàng)" : `Người phản hồi: ${role}`}
              </p>
            </div>
          </div>
          <span className="inline-flex items-center gap-1 text-[10px] text-[#75869B]">
            <Clock3 size={12} className="shrink-0" />
            {formatDateTime(date)}
          </span>
        </div>
        <div className={`mt-3 rounded-lg border px-3 py-2.5 ${
          isMine ? "border-[#D8E4EF] bg-white" : "border-[#E6ECF2] bg-[#F8FAFC]"
        }`}>
          <p className="mb-1 text-[10px] font-semibold uppercase tracking-wide text-[#587C8D]">
            {original ? "Nội dung khiếu nại" : isMine ? "Nội dung phản hồi của bạn" : "Nội dung phản hồi"}
          </p>
          <p className="whitespace-pre-wrap break-words text-[11.5px] leading-[1.7] text-[#2F416D]">
            {message || "Không có nội dung."}
          </p>
        </div>
        <Attachments items={evidences} label={`Hình ảnh và tệp minh chứng của ${role}`} onPreviewImages={onPreviewImages} />
      </section>
    </div>
  );
}
function ComplaintCard({
  complaint,
  booking,
  bookingLoading = false,
  expanded,
  onToggle,
  onViewDetail,
  onViewBooking,
  onViewProvider,
  onPreviewImages,
  eagerImage = false,
}) {
  const status = STATUS[String(complaint.status || "").toUpperCase()] || {
    label: complaint.status || "Chưa xác định",
    tone: "neutral",
  };
  const responses = Array.isArray(complaint.responses) ? complaint.responses : [];
  const sortedResponses = [...responses].sort((a, b) => dateValue(a.createdAt) - dateValue(b.createdAt));
  const bookingId = complaint.bookingId;
  const detailId = `complaint-inline-${complaint.complaintId}`;
  const providerId = booking?.providerId ?? booking?.providerProfileId ?? booking?.provider?.profileId ?? complaint.providerId;
  const providerName = booking?.providerName ?? booking?.provider?.name ?? complaint.providerName ?? "Nhà cung cấp";
  const providerAvatar = booking?.providerAvatar ?? booking?.providerAvatarUrl ?? booking?.provider?.avatar ?? booking?.provider?.avatarUrl ?? complaint.providerAvatar;
  const serviceName = booking?.serviceName ?? complaint.serviceName ?? "Dịch vụ đã đặt";
  const packageName = booking?.packageName ?? complaint.packageName ?? "Chưa có thông tin gói";
  const serviceImage = booking?.serviceImage ?? booking?.serviceImageUrl ?? booking?.serviceThumbnail ?? complaint.serviceImage;
  const showBookingSkeleton = bookingLoading && !booking;
  return (
    <article className={`min-w-0 overflow-hidden rounded-2xl border bg-white shadow-[0_2px_10px_rgba(24,41,60,0.035)] transition-all duration-200 hover:shadow-[0_10px_28px_rgba(20,36,52,0.10)] ${
      expanded ? "border-[#587C8D]" : "border-[#DCE5EE]"
    }`}>
      {/* Vùng dịch vụ là một vùng có thể nhấn, riêng nút nhà cung cấp mở Provider Store. */}
      <div className="group/service relative isolate min-w-0">
        <button
          type="button"
          onClick={() => onViewBooking(bookingId)}
          aria-label={`Xem chi tiết đơn #${bookingId}`}
          title="Nhấn để xem chi tiết đơn"
          className="absolute inset-0 z-0 w-full cursor-pointer rounded-t-2xl transition-colors duration-200 hover:bg-[#F4F7FA] focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-[#587C8D]"
        />
        <div className="pointer-events-none relative z-10 flex min-w-0 gap-2 px-2.5 py-1.5 sm:gap-2.5 sm:px-3">
          {showBookingSkeleton ? (
            <div className="h-[86px] w-[86px] shrink-0 rounded-xl bg-[#F4F7FA] motion-safe:animate-pulse sm:h-[90px] sm:w-[90px]" />
          ) : (
            <ServiceImage src={serviceImage} alt={serviceName} eager={eagerImage} />
          )}
          <div className="flex min-w-0 flex-1 flex-col gap-0.5">
            <div className="flex min-w-0 flex-wrap items-start justify-between gap-x-2 gap-y-1">
              {showBookingSkeleton ? (
                <SkeletonLine className="mt-1 h-4 w-36 max-w-[60%]" />
              ) : (
                <h3 className="min-w-0 flex-1 text-[12px] font-semibold leading-4 text-[#2F416D] transition-colors group-hover/service:text-[#587C8D] sm:text-[12.5px]">
                  {serviceName}
                </h3>
              )}
              <span className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold ${statusClass(status.tone)}`}>
                {status.label}
              </span>
            </div>
            {showBookingSkeleton ? (
              <SkeletonLine className="mt-2 h-3 w-48 max-w-full" />
            ) : (
              <p className="flex min-w-0 items-center gap-1.5 text-[11px] font-normal leading-3.5 text-[#647B8E]">
                <FileText size={12} className="shrink-0 opacity-75" />
                <span className="min-w-0 truncate font-normal">{packageName}</span>
              </p>
            )}
            {showBookingSkeleton ? (
              <div className="mt-2 flex items-center gap-2">
                <SkeletonLine className="h-5 w-5 rounded-full" />
                <SkeletonLine className="h-3 w-28" />
              </div>
            ) : providerId != null ? (
              <button
                type="button"
                onClick={() => onViewProvider(providerId)}
                title={`Xem cửa hàng ${providerName}`}
                aria-label={`Xem cửa hàng ${providerName}`}
                className="group/provider pointer-events-auto inline-flex max-w-full items-center gap-1.5 rounded-full pr-2 text-left text-[10px] font-medium text-[#647B8E] transition-all duration-200 hover:bg-[#EAF1F6] hover:text-[#587C8D] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#587C8D]"
              >
                <ProviderAvatar src={providerAvatar} name={providerName} eager={eagerImage} />
                <span className="min-w-0 truncate group-hover/provider:underline group-hover/provider:underline-offset-2">{providerName}</span>
                <ArrowUpRight size={13} className="shrink-0 opacity-0 transition-all duration-200 group-hover/provider:-translate-y-0.5 group-hover/provider:translate-x-0.5 group-hover/provider:opacity-100 group-focus-visible/provider:opacity-100" />
              </button>
            ) : (
              <span className="inline-flex items-center gap-1.5 text-[10px] font-medium text-[#647B8E]">
                <ProviderAvatar src={providerAvatar} name={providerName} eager={eagerImage} /> {providerName}
              </span>
            )}
            <div className="flex min-w-0 flex-wrap items-center justify-between gap-x-2 gap-y-1">
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[10.5px] text-[#647B8E]">
                <span>Mã đơn <strong className="font-bold text-[#2F416D]">#{bookingId}</strong></span>
                {showBookingSkeleton ? (
                  <SkeletonLine className="h-3 w-16" />
                ) : (
                  <span className="inline-flex items-center gap-1">
                    <CalendarDays size={12} /> {booking?.createdAt ? formatDate(booking.createdAt) : "Chưa rõ ngày đặt"}
                  </span>
                )}
              </div>
              <button
                type="button"
                onClick={() => onViewBooking(bookingId)}
                className="pointer-events-auto inline-flex min-h-7 shrink-0 items-center justify-center gap-1 rounded-lg bg-[#2F416D] px-2.5 text-[10.5px] font-bold text-white shadow-[0_3px_10px_rgba(26,43,64,0.10)] transition-all duration-200 hover:-translate-y-0.5 hover:opacity-90 hover:shadow-[0_5px_14px_rgba(26,43,64,0.18)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#587C8D]"
              >
                Xem chi tiết đơn <ArrowUpRight size={15} />
              </button>
            </div>
          </div>
        </div>
      </div>
      <button
        type="button"
        aria-expanded={expanded}
        aria-controls={detailId}
        onClick={onToggle}
        className="flex w-full items-center gap-2 border-t border-[#DCE5EE] bg-[#F4F7FA] px-2.5 py-1.5 text-left text-[#2F416D] transition-colors hover:bg-[#EAF1F6] focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[#587C8D]"
      >
        <MessageSquareText size={17} className="shrink-0 text-[#587C8D]" />
        <span className="flex min-w-0 flex-1 flex-col gap-0.5 sm:flex-row sm:items-baseline sm:gap-2">
          <strong className="shrink-0 text-[11px] font-bold">Tin khiếu nại</strong>
          <span className="truncate text-[11px] text-[#647B8E]">
            {complaint.title || "Khiếu nại dịch vụ"}
          </span>
        </span>
        <span className="hidden shrink-0 text-[10px] text-[#647B8E] sm:block">
          {formatDate(complaint.createdAt)}
        </span>
        <ChevronDown size={16} className={`shrink-0 transition-transform ${expanded ? "rotate-180" : ""}`} />
      </button>
      {expanded && (
        <div id={detailId} className="space-y-3 border-t border-[#DCE5EE] px-3 py-3 sm:px-4">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-0.5">
            <div className="flex items-center gap-2 text-[#2F416D]">
              <MessageSquareText size={16} className="text-[#587C8D]" />
              <h4 className="text-[12px] font-semibold">Lịch sử khiếu nại và phản hồi</h4>
            </div>
            <span className="rounded-full bg-[#F1F5F9] px-2.5 py-1 text-[10px] font-medium text-[#647B8E]">
              {sortedResponses.length} phản hồi
            </span>
          </div>
          <Reply
            role="Bạn"
            date={complaint.createdAt}
            message={complaint.description || "Không có nội dung."}
            evidences={complaint.evidences}
            fromCustomer
            original
            onPreviewImages={onPreviewImages}
          />
          {sortedResponses.length ? (
            sortedResponses.map((reply, index) => {
              const fromCustomer = String(reply.responderRole || "").toUpperCase().includes("CUSTOMER");
              return (
                <Reply
                  key={reply.responseId ?? index}
                  role={responderLabel(reply.responderRole)}
                  date={reply.createdAt}
                  message={reply.message}
                  evidences={reply.evidences}
                  fromCustomer={fromCustomer}
                  onPreviewImages={onPreviewImages}
                />
              );
            })
          ) : (
            <div className="rounded-lg border border-dashed border-[#DCE5EE] bg-[#F8FAFC] px-3 py-3">
              <p className="text-[11px] font-semibold text-[#2F416D]">Chưa có phản hồi</p>
              <p className="mt-1 text-[11px] leading-5 text-[#647B8E]">
                Phản hồi của nhà cung cấp hoặc bộ phận hỗ trợ sẽ xuất hiện tại đây khi được cập nhật.
              </p>
            </div>
          )}
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#DCE5EE] pt-2.5">
            <span className="text-[10px] text-[#647B8E]">
              Khiếu nại #{complaint.complaintId}
            </span>
            <button
              type="button"
              onClick={() => onViewDetail(complaint.complaintId)}
              className="inline-flex min-h-8 items-center gap-1.5 rounded-lg border border-[#DCE5EE] px-2.5 text-[10.5px] font-bold text-[#2F416D] transition-colors hover:bg-[#EAF1F6]"
            >
              Xem đầy đủ khiếu nại <ExternalLink size={13} />
            </button>
          </div>
        </div>
      )}
    </article>
  );
}
// Dùng trực tiếp trong UserProfile.jsx:
// <ComplaintSection customerId={customerId} bookings={complaintBookings} />
// bookings là dữ liệu getCustomerBookings đang tải sẵn ở UserProfile.
// Nếu không truyền bookings, component tự lấy nhưng không chặn danh sách khiếu nại.
export default function ComplaintSection(props) {
  const { customerId, bookings } = props;
  const hasParentBookings = Object.prototype.hasOwnProperty.call(props, "bookings");
  const navigate = useNavigate();
  const { user, token: contextToken } = useAuth();
  // Không đợi API getProfile của UserProfile nếu AuthContext đã có authId.
  const activeCustomerId = customerId ?? user?.authId ?? null;
  const token = contextToken || readLocalToken();
  const cacheKey = activeCustomerId != null && token
    ? `${activeCustomerId}:${token}`
    : "";
  const [result, setResult] = useState({
    key: "", items: [], loading: true, refreshing: false, error: "", refreshError: "",
  });
  const [ownBookings, setOwnBookings] = useState({
    key: "", items: null, error: false,
  });
  const [version, setVersion] = useState(0);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("all");
  const [expandedId, setExpandedId] = useState(null);
  const [detailId, setDetailId] = useState(null);
  const [imagePreview, setImagePreview] = useState(null);
  const [visibleCount, setVisibleCount] = useState(10);
  const reload = useCallback(() => setVersion((v) => v + 1), []);
  const openImagePreview = useCallback((images, index) => {
    if (!images?.length) return;
    setImagePreview({ images, index });
  }, []);
  const closeImagePreview = useCallback(() => setImagePreview(null), []);
  const navigatePreviewImage = useCallback((direction) => {
    setImagePreview((previous) => previous && previous.images.length
      ? { ...previous, index: (previous.index + direction + previous.images.length) % previous.images.length }
      : previous);
  }, []);
  useEffect(() => {
    if (!cacheKey) {
      setResult({
        key: "", items: [], loading: false, refreshing: false,
        error: activeCustomerId == null ? "" : "Bạn cần đăng nhập để xem khiếu nại.",
        refreshError: "",
      });
      return;
    }
    let mounted = true;
    const cached = cacheGet(complaintCache, cacheKey);
    const cachedItems = cached?.items ?? [];
    const hasCache = Boolean(cached);
    // Cache còn mới: hiện tức thì và không gọi lại API.
    if (version === 0 && cacheFresh(cached, COMPLAINT_CACHE_MS)) {
      setResult({ key: cacheKey, items: cachedItems, loading: false,
        refreshing: false, error: "", refreshError: "" });
      return;
    }
    // Cache cũ: vẫn hiện dữ liệu ngay, đồng thời cập nhật ngầm.
    setResult({
      key: cacheKey, items: cachedItems,
      loading: !hasCache, refreshing: hasCache,
      error: "", refreshError: "",
    });
    getComplaintsFast(token, activeCustomerId, version > 0)
      .then((items) => {
        if (!mounted) return;
        const sorted = [...items]
          .filter((item) => item?.complaintId != null)
          .sort((a, b) => dateValue(b.createdAt) - dateValue(a.createdAt));
        setResult({ key: cacheKey, items: sorted, loading: false,
          refreshing: false, error: "", refreshError: "" });
      })
      .catch((err) => {
        if (!mounted) return;
        const message = err?.message || "Không thể tải danh sách khiếu nại.";
        setResult({ key: cacheKey, items: cachedItems, loading: false,
          refreshing: false, error: hasCache ? "" : message,
          refreshError: hasCache ? `Chưa cập nhật được danh sách: ${message}` : "",
        });
      });
    return () => { mounted = false; };
  }, [cacheKey, token, activeCustomerId, version]);
  const cached = cacheKey ? cacheGet(complaintCache, cacheKey) : null;
  const scopedResult = result.key === cacheKey
    ? result
    : { key: cacheKey, items: cached?.items ?? [], loading: Boolean(cacheKey && !cached),
        refreshing: false, error: "", refreshError: "" };
  const complaints = scopedResult.items;
  const loading = scopedResult.loading;
  const refreshing = scopedResult.refreshing;
  const error = scopedResult.error;
  const refreshError = scopedResult.refreshError;
  // Nếu UserProfile đã tải booking cho phần thống kê: dùng lại luôn.
  // Nếu component dùng riêng: chỉ lấy booking SAU KHI đã có complaint,
  // tuyệt đối không bắt cả trang đợi getCustomerBookings.
  useEffect(() => {
    if (hasParentBookings || !cacheKey || complaints.length === 0) return;
    const bookingKey = cacheKey;
    const cachedBooking = cacheGet(bookingCache, cacheKey);
    if (version === 0 && cacheFresh(cachedBooking, BOOKING_CACHE_MS)) {
      setOwnBookings({ key: bookingKey, items: cachedBooking.items, error: false });
      return;
    }
    let mounted = true;
    if (cachedBooking) {
      setOwnBookings({ key: bookingKey, items: cachedBooking.items, error: false });
    }
    getBookingsFast(activeCustomerId, token, version > 0)
      .then((items) => {
        if (mounted) setOwnBookings({ key: bookingKey, items, error: false });
      })
      .catch(() => {
        if (mounted) setOwnBookings({
          key: bookingKey, items: cachedBooking?.items ?? null, error: true,
        });
      });
    return () => { mounted = false; };
  }, [hasParentBookings, cacheKey, activeCustomerId, token, complaints.length, version]);
  // Khi Trang Tôi đang lấy booking, tận dụng dữ liệu RAM đã có ngay,
  // thay vì hiện skeleton lại dù request đã được tải ở lần truy cập trước.
  const cachedBookingItems = cacheKey
    ? cacheGet(bookingCache, cacheKey)?.items
    : undefined;
  const bookingList = hasParentBookings
    ? (bookings === undefined ? cachedBookingItems : bookings)
    : (ownBookings.key === cacheKey
        ? (ownBookings.items ?? cachedBookingItems)
        : cachedBookingItems);
  const bookingWarning = !loading && complaints.length > 0 && (
    hasParentBookings ? bookings === null : ownBookings.key === cacheKey && ownBookings.error
  );
  // API khiếu nại hiển thị trước; chỉ skeleton phần thông tin đơn đang đợi booking.
  const bookingDataLoading = bookingList === undefined;
  const bookingMap = useMemo(() => {
    const byId = {};
    extractList(bookingList).forEach((booking) => {
      if (booking?.bookingId != null) byId[String(booking.bookingId)] = booking;
    });
    return byId;
  }, [bookingList]);
  const counts = useMemo(() => Object.fromEntries(
    FILTERS.map((item) => [item.value, complaints.filter((c) => matchesStatus(c.status, item.value)).length])
  ), [complaints]);
  const filtered = useMemo(() => {
    const query = search.trim().toLocaleLowerCase("vi-VN");
    return complaints.filter((complaint) => {
      if (!matchesStatus(complaint.status, filter)) return false;
      if (!query) return true;
      const booking = bookingMap[String(complaint.bookingId)] || {};
      return [
        complaint.bookingId, complaint.complaintId, complaint.title,
        complaint.description, booking.serviceName, booking.packageName,
        booking.providerName,
      ].some((value) => String(value ?? "").toLocaleLowerCase("vi-VN").includes(query));
    });
  }, [complaints, bookingMap, search, filter]);
  // Tránh render hàng trăm card một lúc trên máy yếu.
  const visibleItems = filtered.slice(0, visibleCount);
  return (
    <section
      aria-label="Danh sách khiếu nại"
      className="min-w-0 space-y-3 text-[#2F416D]"
    >
      <div className="flex items-center justify-between gap-3">
        <p className="text-[11px] leading-5 text-[#647B8E] sm:text-[12px]">
          Danh sách khiếu nại của bạn theo từng đơn đặt dịch vụ.
        </p>
        <button
          type="button"
          onClick={reload}
          disabled={loading || refreshing}
          className="inline-flex min-h-8 shrink-0 items-center gap-1.5 rounded-lg border border-[#DCE5EE] bg-white px-2.5 text-[11px] font-semibold text-[#647B8E] transition-colors hover:bg-[#EAF1F6] disabled:opacity-50"
        >
          <RefreshCw size={14} className={loading || refreshing ? "animate-spin" : ""} /> {refreshing ? "Đang cập nhật" : "Làm mới"}
        </button>
      </div>
      {/* TÌM KIẾM + BỘ LỌC TRÊN CÙNG MỘT HÀNG */}
      <div className="flex min-w-0 flex-col gap-3 lg:flex-row lg:items-center">
        {/* Bộ lọc trạng thái */}
        <div
          className="
            flex min-w-0 shrink-0 items-center
            gap-1 overflow-x-auto
            whitespace-nowrap
            lg:max-w-[60%]
          "
          role="group"
          aria-label="Lọc trạng thái khiếu nại"
        >
          {FILTERS.map((item) => (
            <button
              key={item.value}
              type="button"
              aria-pressed={filter === item.value}
              onClick={() => {
                setFilter(item.value);
                setExpandedId(null);
                setVisibleCount(10);
              }}
              className={`
                shrink-0 rounded-lg border
                px-2.5 py-2 text-[11px]
                font-semibold transition-colors
                ${
                  filter === item.value
                    ? "border-[#DCE5EE] bg-[#F4F7FA] text-[#2F416D]"
                    : "border-transparent bg-transparent text-[#647B8E] hover:bg-[#EAF1F6]"
                }
              `}
            >
              {item.label}
              <span className="ml-1 font-normal opacity-80">
                ({counts[item.value] ?? 0})
              </span>
            </button>
          ))}
        </div>
        {/* Thanh tìm kiếm */}
        <div className="
          flex h-9 min-w-0 w-full items-center gap-2
          lg:ml-auto lg:w-[320px] lg:flex-none
          rounded-xl border border-[#DCE5EE]
          bg-white px-3
          focus-within:border-[#587C8D]
          transition-colors
        ">
          <Search
            size={16}
            className="shrink-0 text-[#647B8E]"
          />
          <input
            type="search"
            value={search}
            onChange={(event) => {
              setSearch(event.target.value);
              setVisibleCount(10);
            }}
            aria-label="Tìm khiếu nại"
            placeholder="Tìm mã đơn, dịch vụ, nhà cung cấp..."
            className="
              min-w-0 flex-1 bg-transparent
              text-[12px] text-[#2F416D]
              outline-none placeholder:text-[#647B8E]
            "
          />
          {search && (
            <button
              type="button"
              onClick={() => setSearch("")}
              aria-label="Xóa từ khóa"
              className="text-[#647B8E] hover:text-[#2F416D]"
            >
              <X size={15} />
            </button>
          )}
        </div>
      </div>
      {refreshError && (
        <div role="status" className="text-[11px] leading-5 text-amber-600">{refreshError}</div>
      )}
      {bookingWarning && !loading && !error && (
        <div className="flex items-start gap-2 text-[11px] leading-5 text-amber-600" role="status">
          <AlertCircle size={15} className="mt-0.5 shrink-0" />
          Chưa tải được thông tin dịch vụ. Bạn vẫn có thể xem khiếu nại và mở chi tiết đơn.
        </div>
      )}
      {loading ? (
        <div role="status" aria-label="Đang tải danh sách khiếu nại" className="grid gap-3">
          {Array.from({ length: 3 }, (_, index) => (
            <ComplaintCardSkeleton key={index} />
          ))}
          <span className="sr-only">Đang tải danh sách khiếu nại...</span>
        </div>
      ) : error ? (
        <div className="flex flex-col items-center gap-2 rounded-xl border border-dashed border-[#DCE5EE] px-4 py-9 text-center" role="alert">
          <AlertCircle size={24} className="text-rose-500" />
          <p className="text-[12px] font-semibold text-rose-500">{error}</p>
          <button onClick={reload} type="button" className="rounded-lg border border-[#DCE5EE] px-3 py-1.5 text-[11px] font-semibold text-[#2F416D]">
            Thử lại
          </button>
        </div>
      ) : filtered.length === 0 ? (
        <div className="flex flex-col items-center gap-2 rounded-xl border border-dashed border-[#DCE5EE] px-4 py-9 text-center">
          <ClipboardList size={27} className="text-[#647B8E]" />
          <strong className="text-[12px] text-[#2F416D]">
            {complaints.length ? "Không tìm thấy khiếu nại phù hợp" : "Bạn chưa gửi khiếu nại nào"}
          </strong>
          <p className="max-w-[380px] text-[11px] leading-5 text-[#647B8E]">
            {complaints.length
              ? "Thử thay đổi từ khóa hoặc bộ lọc."
              : "Bạn có thể gửi khiếu nại từ Chi tiết đơn đã hoàn thành trong thời hạn quy định."}
          </p>
        </div>
      ) : (
        <>
          <p className="text-[11px] text-[#647B8E]">{filtered.length} đơn hàng có khiếu nại</p>
          <div
            className="
              grid content-start gap-3
              lg:max-h-[650px]
              lg:overflow-y-auto
              lg:pr-2
              overscroll-contain
            "
          >
            {visibleItems.map((complaint, index) => (
              <ComplaintCard
                key={complaint.complaintId}
                complaint={complaint}
                booking={bookingMap[String(complaint.bookingId)]}
                bookingLoading={bookingDataLoading}
                eagerImage={index < 2}
                expanded={expandedId === complaint.complaintId}
                onToggle={() => setExpandedId((previous) => previous === complaint.complaintId ? null : complaint.complaintId)}
                onViewDetail={setDetailId}
                onViewBooking={(id) => navigate(`/user/booking-detail/${encodeURIComponent(id)}`)}
                onViewProvider={(id) => navigate(`/user/provider-store/${encodeURIComponent(id)}`)}
                onPreviewImages={openImagePreview}
              />
            ))}
          </div>
          {filtered.length > visibleCount && (
            <button type="button" onClick={() => setVisibleCount((n) => n + 10)}
              className="mx-auto block rounded-lg border border-[#DCE5EE] px-4 py-2 text-[11px] font-bold text-[#2F416D] hover:bg-[#EAF1F6]">
              Xem thêm {Math.min(10, filtered.length - visibleCount)} khiếu nại
            </button>
          )}
        </>
      )}
      {imagePreview && (
        <EvidenceImageModal
          preview={imagePreview}
          onClose={closeImagePreview}
          onNavigate={navigatePreviewImage}
        />
      )}
      {detailId != null && (
        <Suspense fallback={
          <div role="status" className="rounded-xl border border-[#DCE5EE] p-4 text-[11px] text-[#647B8E]">
            Đang mở chi tiết khiếu nại...
          </div>
        }>
          <ComplaintDetailModal
            complaintId={detailId}
            onClose={() => { setDetailId(null); reload(); }}
          />
        </Suspense>
      )}
    </section>
  );
}
