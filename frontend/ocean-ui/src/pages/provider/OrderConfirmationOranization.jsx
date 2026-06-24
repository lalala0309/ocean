import {
    CalendarDays,
    Check,
    Clock,
    ExternalLink,
    ImageOff,
    Map,
    MapPin,
    MessageSquare,
    Navigation,
    Package,
    Phone,
    RefreshCcw,
    Search,
    Tag,
    Timer,
    UserCheck,
    UserRound,
    X,
    XCircle,
    ZoomIn
} from "lucide-react";
import { useEffect, useState } from "react";
import {
    assignStaffToBooking,
    getProviderBookings,
    rejectBooking
} from "../../api/BookingApi";
import {
    getProviderEmployees,
    getProviderProfile
} from "../../api/ProviderApi";
import { useAuth } from "../../context/AuthContext";

// Các trạng thái thuộc nhóm "Đang thực hiện"
const IN_PROGRESS_STATUSES = [
  "CONFIRMED",
  "ASSIGNED",
  "ON_THE_WAY",
  "ARRIVAL_CONFIRMING",
  "ARRIVED",
  "START_WORK_CONFIRMING",
  "IN_PROGRESS",
  "COMPLETION_CONFIRMING",
];

// Các trạng thái thuộc nhóm "Đã từ chối / Huỷ"
const REJECTED_STATUSES = ["REJECTED", "CANCELLED"];

const STATUS_MAP = {
  PENDING: {
    label: "Chờ xác nhận",
    style: "bg-orange-50 text-orange-500 border border-orange-100",
  },
  // Nhóm đang thực hiện — hiển thị cùng badge
  CONFIRMED: {
    label: "Đang thực hiện",
    style: "bg-blue-50 text-blue-600 border border-blue-100",
  },
  ASSIGNED: {
    label: "Đang thực hiện",
    style: "bg-blue-50 text-blue-600 border border-blue-100",
  },
  ON_THE_WAY: {
    label: "Đang thực hiện",
    style: "bg-blue-50 text-blue-600 border border-blue-100",
  },
  ARRIVAL_CONFIRMING: {
    label: "Đang thực hiện",
    style: "bg-blue-50 text-blue-600 border border-blue-100",
  },
  ARRIVED: {
    label: "Đang thực hiện",
    style: "bg-blue-50 text-blue-600 border border-blue-100",
  },
  START_WORK_CONFIRMING: {
    label: "Đang thực hiện",
    style: "bg-blue-50 text-blue-600 border border-blue-100",
  },
  IN_PROGRESS: {
    label: "Đang thực hiện",
    style: "bg-blue-50 text-blue-600 border border-blue-100",
  },
  COMPLETION_CONFIRMING: {
    label: "Đang thực hiện",
    style: "bg-blue-50 text-blue-600 border border-blue-100",
  },
  // Hoàn thành
  COMPLETED: {
    label: "Hoàn thành",
    style: "bg-green-50 text-green-600 border border-green-100",
  },
  // Từ chối / Huỷ
  REJECTED: {
    label: "Đã từ chối",
    style: "bg-red-50 text-red-500 border border-red-100",
  },
  CANCELLED: {
    label: "Đã huỷ",
    style: "bg-red-50 text-red-500 border border-red-100",
  },
};

const TAB_LABELS = [
  { key: "ALL", label: "Tất cả" },
  { key: "PENDING", label: "Chờ xác nhận" },
  { key: "IN_PROGRESS_GROUP", label: "Đang thực hiện" },
  { key: "COMPLETED", label: "Hoàn thành" },
  { key: "REJECTED_GROUP", label: "Đã từ chối" },
];

const IMAGE_BASE_URL = "http://localhost:8080";

const resolveImageUrl = (path) => {
  if (!path) return "";
  if (path.startsWith("http://") || path.startsWith("https://")) return path;
  return `${IMAGE_BASE_URL}${path.startsWith("/") ? "" : "/"}${path}`;
};

const formatMoney = (value) => {
  if (value === null || value === undefined) return "0đ";
  return Number(value).toLocaleString("vi-VN") + "đ";
};

const formatDateTime = (value) => {
  if (!value) return "Chưa có lịch";
  return new Date(value).toLocaleString("vi-VN", {
    hour: "2-digit",
    minute: "2-digit",
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
};

const mapBookingToOrder = (booking) => ({
  booking_id: booking.bookingId,
  customer_name: booking.customerName || "Chưa có tên khách",
  customer_phone: booking.customerPhone || "Chưa có SĐT",
  scheduled_at: formatDateTime(booking.scheduledTime),
  booked_at: formatDateTime(booking.createdAt),
    status: booking.status,
  proofImages: booking.proofImageUrls?.length > 0
  ? booking.proofImageUrls.map(resolveImageUrl)
  : [],
  assigned_staff: booking.staffName
    ? {
        name: booking.staffName,
        phone: booking.staffPhone || "Chưa có SĐT",
      }
    : null,
  customer_note: booking.note || "",
  total_price: formatMoney(booking.totalPrice),
  paymentMethod: booking.paymentMethod,
  service: {
    name: booking.serviceName || "Dịch vụ",
    category: booking.serviceCategoryName || "Dịch vụ",
    image_url: resolveImageUrl(booking.serviceImage),
  },
  package: {
    name: booking.packageName || "Gói dịch vụ",
    base_price: formatMoney(booking.basePrice),
    duration_minutes: booking.durationMinutes || "--",
    unit: "lần",
  },
});

export default function OrderConfirmation() {
  const { user } = useAuth();
  const [orders, setOrders] = useState([]);
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [routeOrder, setRouteOrder] = useState(null);
  const [assigningOrder, setAssigningOrder] = useState(null);
  const [employees, setEmployees] = useState([]);
  const [loadingEmployees, setLoadingEmployees] = useState(false);
  const [activeTab, setActiveTab] = useState("ALL");

  // Lọc đơn theo tab
  const filteredOrders = orders.filter((o) => {
    if (activeTab === "ALL") return true;
    if (activeTab === "IN_PROGRESS_GROUP") return IN_PROGRESS_STATUSES.includes(o.status);
    if (activeTab === "REJECTED_GROUP") return REJECTED_STATUSES.includes(o.status);
    return o.status === activeTab;
  });

  // Đếm số đơn theo tab
  const getCount = (key) => {
    if (key === "ALL") return orders.length;
    if (key === "IN_PROGRESS_GROUP") return orders.filter((o) => IN_PROGRESS_STATUSES.includes(o.status)).length;
    if (key === "REJECTED_GROUP") return orders.filter((o) => REJECTED_STATUSES.includes(o.status)).length;
    return orders.filter((o) => o.status === key).length;
  };

  useEffect(() => {
    loadBookings();
  }, []);

  const loadBookings = async () => {
    try {
      const authId = user?.authId || localStorage.getItem("authId");
      if (!authId) return;

      const profile = await getProviderProfile(authId);
      const providerId = profile.profileId;

      const data = await getProviderBookings(providerId);
      const mappedOrders = data.map(mapBookingToOrder);
      setOrders(mappedOrders);
      setSelectedOrder(mappedOrders[0] || null);
    } catch (error) {
      console.error("LOAD BOOKING ERROR", error);
    }
  };

  const loadEmployees = async () => {
    try {
      setLoadingEmployees(true);
      const authId = user?.authId || localStorage.getItem("authId");
      if (!authId) return;

      const data = await getProviderEmployees(authId);
      setEmployees(data || []);
    } catch (error) {
      console.error("LOAD EMPLOYEES ERROR", error);
      setEmployees([]);
    } finally {
      setLoadingEmployees(false);
    }
  };

  useEffect(() => {
    if (selectedOrder) {
      const still = filteredOrders.find((o) => o.booking_id === selectedOrder.booking_id);
      setSelectedOrder(still || null);
    }
  }, [activeTab, orders]);

  const handleAssignStaff = async (bookingId, staff) => {
    try {
      await assignStaffToBooking(bookingId, {
        employeeId: staff.employeeId,
        staffUserId: staff.userId,
        staffName: staff.name,
        staffPhone: staff.phone,
      });
      setAssigningOrder(null);
      await loadBookings();
      alert("Phân công nhân viên thành công");
    } catch (error) {
      console.error("ASSIGN STAFF ERROR", error);
      alert("Không thể phân công nhân viên");
    }
  };

  const getInitials = (name) =>
    name ? name.split(" ").pop().charAt(0).toUpperCase() : "?";

  return (
    <div className="mx-auto p-5 bg-slate-50 h-[640px] flex flex-col overflow-hidden border border-sky/40 shadow-sm relative">
      {/* Header */}
      <div className="flex items-center justify-between pb-2 shrink-0">
        <div>
          <h1 className="text-md font-extrabold text-navy uppercase">Quản lý đơn</h1>
          <p className="text-[11px] text-teal">
            Xem và xử lý nhanh các yêu cầu dịch vụ từ khách hàng.
          </p>
        </div>
        <button
          onClick={loadBookings}
          className="flex items-center gap-1.5 px-3 h-7 rounded-lg border border-sky bg-white text-navy text-[11px] font-semibold hover:bg-beige transition shadow-sm"
        >
          <RefreshCcw size={12} /> Làm mới
        </button>
      </div>

      {/* Tabs */}
      <section className="bg-white border border-sky rounded-lg flex shadow-sm overflow-hidden shrink-0 mb-3">
        {TAB_LABELS.map(({ key, label }) => {
          const isActive = activeTab === key;
          const count = getCount(key);
          return (
            <button
              key={key}
              onClick={() => setActiveTab(key)}
              className={`flex-1 text-center py-2 text-xs font-semibold transition-all border-b-2 ${
                isActive
                  ? "text-navy border-navy bg-slate-50/50"
                  : "text-teal border-transparent bg-white hover:text-navy"
              }`}
            >
              {label} <span className="text-[10px] opacity-60">({count})</span>
            </button>
          );
        })}
      </section>

      {/* 2-column layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 flex-1 min-h-0 overflow-hidden">
        {/* Left: order list */}
        <section className="lg:col-span-5 space-y-2 overflow-y-auto h-full pr-1 scrollbar-thin">
          {filteredOrders.length === 0 ? (
            <div className="bg-white border border-sky rounded-xl p-8 text-center text-teal text-xs">
              Không tìm thấy đơn hàng nào.
            </div>
          ) : (
            filteredOrders.map((order) => {
              const isSelected = selectedOrder?.booking_id === order.booking_id;
              return (
                <div
                  key={order.booking_id}
                  onClick={() => setSelectedOrder(order)}
                  className={`border rounded shadow-xs overflow-hidden flex flex-col cursor-pointer transition-all duration-150 ${
                    isSelected
                      ? "bg-sky/20 border-sky/30 translate-x-0.5"
                      : "bg-white border-sky/70 hover:border-teal/50"
                  }`}
                >
                  <div
                    className={`px-3 py-1.5 border-b flex items-center justify-between text-[10px] ${
                      isSelected
                        ? "bg-sky/10 border-sky/20"
                        : "bg-slate-50/80 border-sky/40"
                    }`}
                  >
                    <span className="font-bold text-navy">#{order.booking_id}</span>
                    <StatusBadge status={order.status} />
                  </div>

                  <div className="p-2.5 flex gap-2.5 items-center">
                    <img
                      src={order.service.image_url}
                      alt={order.service.name}
                      className="w-11 h-11 rounded object-cover border border-sky/40 bg-slate-100 shrink-0"
                    />
                    <div className="flex-1 min-w-0 space-y-0.5">
                      <h4 className="font-bold text-navy text-xs truncate leading-tight">
                        {order.service.name}
                      </h4>
                      <p className="text-[10px] text-teal/80 truncate flex items-center gap-1">
                        <Package size={10} /> {order.package.name}
                      </p>
                      <div className="flex items-center gap-1 text-[11px] text-teal">
                        <div className="w-3.5 h-3.5 rounded-full bg-slate-200 text-slate-700 font-bold flex items-center justify-center text-[8px] shrink-0">
                          {getInitials(order.customer_name)}
                        </div>
                        <span className="truncate">{order.customer_name}</span>
                      </div>
                      <p className="text-[10px] text-teal/60 truncate flex items-center gap-1">
                        <Clock size={10} /> {order.scheduled_at}
                      </p>
                    </div>
                  </div>

                  <div
                    className={`px-3 py-1.5 border-t flex items-center justify-between text-[11px] ${
                      isSelected ? "border-sky/20" : "bg-slate-50/10 border-sky/20"
                    }`}
                  >
                    <span className="text-teal/70 text-[12px]">Tổng thu:</span>
                    <span className="font-bold text-base text-red-500">{order.total_price}</span>
                  </div>
                </div>
              );
            })
          )}
        </section>

        {/* Right: detail pane */}
        <section className="lg:col-span-7 bg-white border border-sky rounded shadow-sm h-full overflow-hidden flex flex-col">
          {selectedOrder ? (
            <OrderDetailPane
              order={selectedOrder}
              onConfirmClick={async () => {
                await loadEmployees();
                setAssigningOrder(selectedOrder);
              }}
              onReject={async () => {
                try {
                  await rejectBooking(selectedOrder.booking_id);
                  await loadBookings();
                  setSelectedOrder(null);
                  alert("Đã từ chối đơn thành công");
                } catch (error) {
                  console.error("REJECT BOOKING ERROR", error);
                  alert("Không thể từ chối đơn");
                }
              }}
              onOpenRoute={() => setRouteOrder(selectedOrder)}
              getInitials={getInitials}
            />
          ) : (
            <div className="m-auto flex flex-col items-center justify-center text-center p-8 max-w-sm">
              <div className="w-14 h-14 rounded-full bg-slate-50 border border-sky/60 flex items-center justify-center text-teal shadow-xs mb-3">
                <UserRound size={24} className="opacity-60 text-navy" />
              </div>
              <h3 className="text-xs font-bold text-navy mb-1">Chưa chọn đơn hàng</h3>
              <p className="text-[11px] text-teal/70 leading-normal">
                Nhấp chọn một đơn hàng bên trái để xem chi tiết thông tin đặt lịch và dịch vụ.
              </p>
            </div>
          )}
        </section>
      </div>

      {routeOrder && (
        <RouteModal
          order={routeOrder}
          onClose={() => setRouteOrder(null)}
          onArrived={() => {
            setRouteOrder(null);
          }}
        />
      )}

      {assigningOrder && (
        <AssignStaffModal
          order={assigningOrder}
          employees={employees}
          loadingEmployees={loadingEmployees}
          onClose={() => setAssigningOrder(null)}
          onSelectStaff={(staff) =>
            handleAssignStaff(assigningOrder.booking_id, staff)
          }
        />
      )}
    </div>
  );
}

// ─── Order Detail Pane ────────────────────────────────────────────────────────

function OrderDetailPane({ order, onConfirmClick, onReject, onOpenRoute, getInitials }) {
  const isInProgress = IN_PROGRESS_STATUSES.includes(order.status);
  const isRejected = REJECTED_STATUSES.includes(order.status);
  const [previewImage, setPreviewImage] = useState(null);

  return (
    <div className="flex flex-col h-full text-xs overflow-hidden">
      <div className="px-4 py-2 border-b border-sky bg-[#EEF5FB] shrink-0 flex justify-between items-center">
        <div>
          <h2 className="text-xs font-bold text-navy">Chi tiết đơn #{order.booking_id}</h2>
          <p className="text-[10px] text-teal">Đặt lúc: {order.booked_at}</p>
        </div>
        <StatusBadge status={order.status} />
      </div>

      <div className="p-3 flex-1 flex flex-col justify-between overflow-hidden gap-2">
        {/* Service banner */}
        <div className="relative h-14 w-full rounded-lg overflow-hidden border border-sky/50 shadow-xs shrink-0">
          <img
            src={order.service.image_url}
            alt={order.service.name}
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/40 to-transparent flex items-center p-2.5">
            <div>
              <p className="text-white/80 text-[9px] mb-0.5">{order.service.category}</p>
              <h3 className="text-white font-bold text-xs truncate drop-shadow-xs">
                {order.service.name}
              </h3>
            </div>
          </div>
        </div>

        {/* Customer + Staff/Schedule cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 shrink-0">
          <InfoCard title="Khách hàng">
            <div className="flex items-center gap-2 mb-1">
              <div className="w-5 h-5 rounded-full bg-navy text-white font-bold flex items-center justify-center text-[9px] shrink-0">
                {getInitials(order.customer_name)}
              </div>
              <p className="font-bold text-navy text-[11px] truncate">{order.customer_name}</p>
            </div>
            <InfoLine icon={Phone} label="SĐT" value={order.customer_phone} />
          </InfoCard>

          <InfoCard title={order.assigned_staff ? "Nhân viên phụ trách" : "Lịch thực hiện"}>
            {order.assigned_staff ? (
              <div className="space-y-1">
                <div className="flex items-center gap-2 mb-1">
                  <div className="w-5 h-5 rounded-full bg-teal text-white font-bold flex items-center justify-center text-[9px] shrink-0">
                    {getInitials(order.assigned_staff.name)}
                  </div>
                  <p className="font-bold text-teal text-[11px] truncate">
                    {order.assigned_staff.name}
                  </p>
                </div>
                <InfoLine icon={Phone} label="SĐT NV" value={order.assigned_staff.phone} />
              </div>
            ) : (
              <div className="space-y-1">
                <InfoLine icon={CalendarDays} label="Hẹn lúc" value={order.scheduled_at} />
                <InfoLine
                  icon={Timer}
                  label="Thời lượng"
                  value={`${order.package.duration_minutes} phút`}
                />
              </div>
            )}
          </InfoCard>
        </div>

        {/* Package info */}
        <InfoCard title="Thông tin gói dịch vụ">
          <div className="grid grid-cols-2 gap-x-3 gap-y-0.5">
            <InfoLine icon={Package} label="Tên gói" value={order.package.name} />
            <InfoLine icon={Tag} label="Danh mục" value={order.service.category} />
            <InfoLine
              icon={Timer}
              label="Thời lượng"
              value={`${order.package.duration_minutes}m / ${order.package.unit}`}
            />
            <InfoLine icon={Tag} label="Giá gói" value={order.package.base_price} />
          </div>
        </InfoCard>

        {/* Customer note */}
        <InfoCard title="Ghi chú của khách">
          <div className="flex items-center gap-1.5">
            <MessageSquare size={11} className="text-teal shrink-0" />
            <p className="text-[11px] text-navy truncate flex-1">
              {order.customer_note?.trim() ? (
                order.customer_note
              ) : (
                <span className="text-teal/40 italic">Không có ghi chú.</span>
              )}
            </p>
          </div>
              </InfoCard>
{order.proofImages?.length > 0 && (
  <InfoCard title="Ảnh nghiệm thu">
    {order.proofImages?.length > 0 ? (
      <div className="flex flex-wrap gap-1.5">
        {order.proofImages.map((src, index) => (
          <button
            key={index}
            type="button"
            onClick={() => setPreviewImage(src)}
            className="relative w-12 h-12 rounded overflow-hidden border border-sky bg-slate-50 group"
          >
            <img
              src={src}
              alt={`Ảnh nghiệm thu ${index + 1}`}
              className="w-full h-full object-cover"
            />

            <div className="absolute inset-0 bg-black/30 opacity-0 group-hover:opacity-100 transition flex items-center justify-center">
              <ZoomIn size={13} className="text-white" />
            </div>

            <span className="absolute top-0.5 left-0.5 text-[7px] font-bold bg-navy text-white rounded-sm px-1">
              {index + 1}
            </span>
          </button>
        ))}
      </div>
    ) : (
      <div className="flex items-center gap-1.5 text-[10px] text-teal/70">
        <ImageOff size={12} />
        Chưa có ảnh nghiệm thu.
      </div>
    )}
  </InfoCard>
)}


        {/* Payment row */}
        <div className="border border-sky rounded-lg p-2 bg-slate-50 flex items-center justify-between shrink-0">
          <div className="flex flex-row gap-1 text-[11px]">
            <span className="text-teal">Thanh toán:</span>
            <span className="font-semibold text-navy">Tiền mặt tại nhà</span>
          </div>
          <div className="flex items-center gap-1">
            <span className="text-[12px] text-teal">Thành tiền:</span>
            <span className="text-sm font-bold text-red-500">{order.total_price}</span>
          </div>
        </div>
      </div>

      {/* Action buttons */}
      <div className="p-2 border-t border-sky bg-slate-50/50 shrink-0">
        {/* PENDING: từ chối hoặc nhận & phân công */}
        {order.status === "PENDING" && (
          <div className="grid grid-cols-2 gap-2">
            <button
              onClick={onReject}
              className="h-7 rounded-lg border border-red-200 text-red-500 font-semibold hover:bg-red-50 transition flex items-center justify-center gap-1 text-xs bg-white"
            >
              <X size={12} /> Từ chối
            </button>
            <button
              onClick={onConfirmClick}
              className="h-7 rounded-lg bg-navy text-white font-semibold hover:bg-teal transition flex items-center justify-center gap-1 text-xs"
            >
              <Check size={12} /> Nhận & Phân công
            </button>
          </div>
        )}

        {/* Đang thực hiện: định vị đường đi */}
        {isInProgress && (
          <button
            onClick={onOpenRoute}
            className="w-full h-7 rounded-lg bg-navy text-white font-semibold hover:bg-teal transition flex items-center justify-center gap-1 text-xs"
          >
            <Map size={12} /> Định vị đường đi
          </button>
        )}

        {/* Hoàn thành */}
        {order.status === "COMPLETED" && (
          <div className="h-7 rounded-lg bg-green-50 text-green-600 font-semibold flex items-center justify-center text-[10px] border border-green-100">
            Đơn đã hoàn thành thành công.
          </div>
        )}

        {/* Từ chối / Huỷ */}
        {isRejected && (
          <div className="h-7 rounded-lg bg-red-50/50 text-red-400 font-medium flex items-center justify-center text-[10px] border border-red-100">
            {order.status === "CANCELLED" ? "Đơn này đã bị huỷ." : "Đơn này đã bị từ chối."}
          </div>
        )}
          </div>
          {previewImage && (
  <div
    className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4"
    onClick={() => setPreviewImage(null)}
  >
    <div
      className="relative max-w-3xl w-full"
      onClick={(e) => e.stopPropagation()}
    >
      <button
        onClick={() => setPreviewImage(null)}
        className="absolute -top-3 -right-3 bg-white rounded-full p-1.5 shadow-lg text-navy"
      >
        <X size={16} />
      </button>

      <img
        src={previewImage}
        alt="Ảnh nghiệm thu"
        className="max-h-[85vh] w-auto max-w-full rounded-xl object-contain shadow-2xl mx-auto"
      />
    </div>
  </div>
)}
    </div>
  );
}

// ─── Shared small components ──────────────────────────────────────────────────

function InfoCard({ title, children }) {
  return (
    <div className="border border-sky rounded-lg p-1.5 px-2 bg-white shadow-xs">
      <h4 className="text-[10px] font-bold text-navy mb-1 pb-0.5 border-b border-slate-100">
        {title}
      </h4>
      <div className="min-w-0">{children}</div>
    </div>
  );
}

function InfoLine({ icon: Icon, label, value }) {
  return (
    <div className="flex items-center gap-1 text-[11px] min-w-0 whitespace-nowrap">
      <Icon size={11} className="text-teal shrink-0" />
      <span className="text-[10px] text-teal/70 shrink-0">{label}:</span>
      <span className="font-semibold text-navy truncate flex-1">{value}</span>
    </div>
  );
}

function StatusBadge({ status }) {
  const s = STATUS_MAP[status] || {
    label: status,
    style: "bg-slate-100 text-slate-500",
  };
  return (
    <span
      className={`inline-flex items-center justify-center px-1.5 py-0.5 rounded-md text-[9px] font-bold whitespace-nowrap ${s.style}`}
    >
      {s.label}
    </span>
  );
}

// ─── Assign Staff Modal ───────────────────────────────────────────────────────

function AssignStaffModal({ order, employees = [], loadingEmployees = false, onClose, onSelectStaff }) {
  const [searchTerm, setSearchTerm] = useState("");
  const [staffFilter, setStaffFilter] = useState("ALL");

  const filteredStaff = employees.filter((staff) => {
    const name = staff.fullName || staff.displayName || "";
    const phone = staff.phone || "";
    const matchSearch =
      name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      phone.includes(searchTerm);

    if (staffFilter === "ALL") return matchSearch;
    if (staffFilter === "AVAILABLE") return matchSearch && staff.workStatus === "AVAILABLE";
    if (staffFilter === "BUSY") return matchSearch && staff.workStatus !== "AVAILABLE";
    return matchSearch;
  });

  return (
    <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center px-4 backdrop-blur-xs">
      <div className="w-full max-w-md bg-white rounded-xl shadow-xl border border-sky/40 overflow-hidden animate-in fade-in zoom-in-95 duration-150 flex flex-col max-h-[520px]">
        {/* Modal Header */}
        <div className="px-4 py-2.5 border-b border-sky bg-[#EEF5FB] flex items-center justify-between shrink-0">
          <div>
            <h2 className="text-xs font-bold text-navy flex items-center gap-1.5">
              <UserCheck size={14} className="text-navy" /> Phân công đơn #{order.booking_id}
            </h2>
            <p className="text-[10px] text-teal">
              Kiểm tra trạng thái biểu đồ tải công việc trước khi giao việc
            </p>
          </div>
          <button onClick={onClose} className="text-navy opacity-60 hover:opacity-100 transition">
            <XCircle size={15} />
          </button>
        </div>

        {/* Search and filters */}
        <div className="p-3 bg-slate-50 border-b border-slate-100 space-y-2 shrink-0">
          <div className="relative flex items-center">
            <Search size={12} className="absolute left-2.5 text-teal/60" />
            <input
              type="text"
              placeholder="Tìm theo tên hoặc SĐT nhân viên..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-8 pr-3 py-1 bg-white border border-sky/60 rounded-md text-[11px] focus:outline-hidden focus:border-navy"
            />
          </div>

          <div className="flex gap-1.5 bg-slate-200/60 p-0.5 rounded-md text-[10px]">
            {[
              { key: "ALL", label: "Tất cả" },
              { key: "AVAILABLE", label: "Sẵn sàng (Rảnh)" },
              { key: "BUSY", label: "Đang bận làm" },
            ].map((tab) => (
              <button
                key={tab.key}
                onClick={() => setStaffFilter(tab.key)}
                className={`flex-1 py-1 rounded-sm font-medium transition-all ${
                  staffFilter === tab.key
                    ? "bg-white text-navy shadow-xs font-bold"
                    : "text-teal hover:text-navy"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {/* Staff list */}
        <div className="flex-1 overflow-y-auto p-3 space-y-2.5 bg-white">
          {loadingEmployees ? (
            <p className="text-center text-[11px] text-teal/60 py-6">
              Đang tải danh sách nhân viên...
            </p>
          ) : filteredStaff.length === 0 ? (
            <p className="text-center text-[11px] text-teal/60 py-6">
              Không tìm thấy nhân viên phù hợp.
            </p>
          ) : (
            filteredStaff.map((staff) => {
              const staffName = staff.fullName || staff.displayName || "Nhân viên";
              const staffPhone = staff.phone || "Chưa có SĐT";
              const avatarUrl = resolveImageUrl(staff.avatarUrl);
              const isAvailable =
                staff.isActive !== false && staff.workStatus === "AVAILABLE";

              return (
                <div
                  key={staff.employeeId}
                  onClick={() => {
                    if (!isAvailable) {
                      alert("Nhân viên này đang bận");
                      return;
                    }
                    onSelectStaff({
                      employeeId: staff.employeeId,
                      userId: staff.userId,
                      name: staffName,
                      phone: staffPhone,
                      avatarUrl: staff.avatarUrl,
                    });
                  }}
                  className={`group flex items-center justify-between p-2.5 rounded-lg border transition-all ${
                    isAvailable
                      ? "border-slate-200 hover:border-teal hover:bg-teal/5 cursor-pointer"
                      : "border-red-100 bg-red-50/30 opacity-70 cursor-not-allowed"
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    {avatarUrl ? (
                      <img
                        src={avatarUrl}
                        alt={staffName}
                        className="w-9 h-9 rounded-full object-cover border border-sky/40 shrink-0"
                      />
                    ) : (
                      <div className="w-9 h-9 rounded-full bg-navy text-white text-xs font-bold flex items-center justify-center shrink-0">
                        {staffName.split(" ").pop()?.charAt(0)?.toUpperCase() || "?"}
                      </div>
                    )}
                    <div className="min-w-0">
                      <p className="font-bold text-navy text-xs truncate">{staffName}</p>
                      <p className="text-[10px] text-teal/80 flex items-center gap-1 mt-0.5">
                        <Phone size={9} /> {staffPhone}
                      </p>
                      <p className="text-[10px] text-slate-400 truncate">
                        {staff.email || "Chưa có email"}
                      </p>
                    </div>
                  </div>

                  <span
                    className={`text-[9px] px-1.5 py-0.5 border font-bold rounded-sm shrink-0 ${
                      isAvailable
                        ? "bg-green-50 text-green-600 border-green-200"
                        : "bg-red-50 text-red-500 border-red-100"
                    }`}
                  >
                    {isAvailable ? "Sẵn sàng" : "Đang bận"}
                  </span>
                </div>
              );
            })
          )}
        </div>

        {/* Modal Footer */}
        <div className="px-3 py-2 bg-slate-50 border-t border-slate-100 flex justify-between items-center shrink-0">
          <p className="text-[9px] text-teal/70 italic">
            * Bạn vẫn có thể ép lịch cho nhân viên đang bận nếu khẩn cấp.
          </p>
          <button
            onClick={onClose}
            className="px-3 h-6 border border-slate-200 rounded text-[11px] font-semibold text-navy hover:bg-white bg-slate-100 transition"
          >
            Hủy bỏ
          </button>
        </div>
      </div>
    </div>
  );
}

// ─── Route Modal ──────────────────────────────────────────────────────────────

function RouteModal({ order, onClose, onArrived }) {
  return (
    <div className="fixed inset-0 bg-black/30 z-50 flex items-center justify-center px-4">
      <div className="w-full max-w-[760px] bg-white rounded-2xl shadow-lg border border-sky overflow-hidden">
        <div className="px-5 py-3 border-b border-sky bg-[#EEF5FB] flex items-center justify-between">
          <div>
            <h2 className="text-base font-bold text-navy">Chỉ đường tới khách hàng</h2>
            <p className="text-xs text-teal">
              Đơn #{order.booking_id} • {order.customer_name}
            </p>
          </div>
          <button onClick={onClose} className="text-navy opacity-70 hover:opacity-100">
            <XCircle size={16} />
          </button>
        </div>
        <div className="p-4 grid grid-cols-1 lg:grid-cols-12 gap-4">
          <div className="lg:col-span-4 space-y-3">
            <div className="border border-sky rounded-xl p-4 bg-white text-xs">
              <h3 className="font-bold text-navy mb-2">Lộ trình</h3>
              <div className="space-y-3">
                <RouteInfo
                  icon={Navigation}
                  label="Vị trí của bạn"
                  value="Đường 3/2, Cần Thơ"
                  color="text-green-600"
                />
                <RouteInfo
                  icon={MapPin}
                  label="Khách hàng"
                  value={order.customer_name}
                  color="text-red-500"
                />
              </div>
            </div>
          </div>
          <div className="lg:col-span-8">
            <div className="h-[240px] rounded-xl border border-sky overflow-hidden bg-[#EEF5FB] relative">
              <svg
                className="absolute inset-0 w-full h-full"
                viewBox="0 0 600 330"
                fill="none"
              >
                <path
                  d="M110 250 C180 220, 200 160, 290 175 C390 190, 420 110, 500 85"
                  stroke="#4F8EF7"
                  strokeWidth="4"
                  strokeLinecap="round"
                  strokeDasharray="14 12"
                />
              </svg>
            </div>
            <div className="grid grid-cols-2 gap-2 mt-3">
              <button className="h-9 rounded-lg border border-sky text-xs font-semibold text-navy hover:bg-beige transition flex items-center justify-center gap-1">
                <ExternalLink size={13} /> Bản đồ lớn
              </button>
              <button
                onClick={onArrived}
                className="h-9 rounded-lg bg-navy text-xs font-semibold text-white hover:bg-teal transition"
              >
                Đã tới nơi
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function RouteInfo({ icon: Icon, label, value, color }) {
  return (
    <div className="flex items-start gap-2 text-[11px]">
      <div
        className={`w-7 h-7 rounded-lg bg-[#EEF5FB] flex items-center justify-center shrink-0 ${color}`}
      >
        <Icon size={14} />
      </div>
      <div>
        <p className="text-[10px] text-teal">{label}</p>
        <p className="font-semibold text-navy leading-tight mt-0.5">{value}</p>
      </div>
    </div>
  );
}
