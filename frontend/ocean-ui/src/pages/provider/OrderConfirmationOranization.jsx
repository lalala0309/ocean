import {
    AlertCircle,
    CalendarDays,
    Check,
    Clock,
    ExternalLink,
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
    XCircle
} from "lucide-react";
import { useEffect, useState } from "react";

// Danh sách nhân viên chi tiết hơn với trạng thái thực tế
const STAFF_LIST = [
  {
    id: "ST01",
    name: "Trần Văn Hoàng",
    phone: "0911 222 333",
    avatar: "H",
    isAvailable: true,
    currentTask: null,
    completedToday: 3,
    distanceStr: "1.5 km"
  },
  {
    id: "ST02",
    name: "Nguyễn Thị Mai",
    phone: "0944 555 666",
    avatar: "M",
    isAvailable: false,
    currentTask: "Đang dọn dẹp tại BK009",
    completedToday: 1,
    distanceStr: "4.2 km"
  },
  {
    id: "ST03",
    name: "Lê Văn Tiến",
    phone: "0977 888 999",
    avatar: "T",
    isAvailable: true,
    currentTask: null,
    completedToday: 0,
    distanceStr: "0.8 km"
  },
  {
    id: "ST04",
    name: "Phạm Minh Tuấn",
    phone: "0988 111 222",
    avatar: "T",
    isAvailable: false,
    currentTask: "Sửa điện tại đường 30/4",
    completedToday: 4,
    distanceStr: "6.0 km"
  },
];

const initialOrders = [
  {
    booking_id: "BK001",
    customer_name: "Nguyễn Văn A",
    customer_phone: "0901 234 567",
    scheduled_at: "20/05/2025 - 14:00",
    booked_at: "19/05/2025 - 10:23",
    status: "PENDING",
    assigned_staff: null,
    customer_note: "Vui lòng mang theo đồ bảo hộ, nhà có trẻ nhỏ.",
    total_price: "350.000đ",
    service: {
      name: "Vệ sinh căn hộ",
      category: "Chăm sóc nhà cửa",
      image_url: "https://images.unsplash.com/photo-1581578731548-c64695cc6952?w=150&auto=format&fit=crop&q=60",
    },
    package: {
      name: "Gói cơ bản",
      base_price: "350.000đ",
      duration_minutes: 90,
      unit: "lượt",
    },
  },
  {
    booking_id: "BK002",
    customer_name: "Trần Thị Bích",
    customer_phone: "0932 345 678",
    scheduled_at: "20/05/2025 - 15:30",
    booked_at: "18/05/2025 - 08:45",
    status: "PENDING",
    assigned_staff: null,
    customer_note: "",
    total_price: "850.000đ",
    service: {
      name: "Tổng vệ sinh sau xây dựng",
      category: "Chăm sóc nhà cửa",
      image_url: "https://images.unsplash.com/photo-1628177142898-93e36e4e3a50?w=150&auto=format&fit=crop&q=60",
    },
    package: {
      name: "Gói nâng cao",
      base_price: "850.000đ",
      duration_minutes: 180,
      unit: "lượt",
    },
  },
  {
    booking_id: "BK003",
    customer_name: "Lê Minh Cường",
    customer_phone: "0987 654 321",
    scheduled_at: "20/05/2025 - 16:00",
    booked_at: "19/05/2025 - 14:10",
    status: "CONFIRMED",
    assigned_staff: { name: "Trần Văn Hoàng", phone: "0911 222 333" },
    customer_note: "Hỏng ổ cắm điện phòng bếp và van nước bồn rửa.",
    total_price: "250.000đ",
    service: {
      name: "Sửa điện nước tại nhà",
      category: "Sửa chữa gia đình",
      image_url: "https://images.unsplash.com/photo-1621905251189-08b45d6a269e?w=150&auto=format&fit=crop&q=60",
    },
    package: {
      name: "Gói tiêu chuẩn",
      base_price: "250.000đ",
      duration_minutes: 60,
      unit: "lượt",
    },
  },
];

const STATUS_MAP = {
  PENDING: { label: "Chờ xác nhận", style: "bg-orange-50 text-orange-500 border border-orange-100" },
  CONFIRMED: { label: "Đã xác nhận", style: "bg-green-50 text-green-600 border border-green-100" },
  REJECTED: { label: "Đã từ chối", style: "bg-red-50 text-red-500 border border-red-100" },
  ARRIVED: { label: "Đã tới nơi", style: "bg-blue-50 text-blue-600 border border-blue-100" },
};

const TAB_LABELS = [
  { key: "ALL", label: "Tất cả" },
  { key: "PENDING", label: "Chờ xác nhận" },
  { key: "CONFIRMED", label: "Đã xác nhận" },
  { key: "REJECTED", label: "Đã từ chối" },
];

export default function OrderConfirmation() {
  const [orders, setOrders] = useState(initialOrders);
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [routeOrder, setRouteOrder] = useState(null);
  const [assigningOrder, setAssigningOrder] = useState(null);
  const [activeTab, setActiveTab] = useState("ALL");

  const filteredOrders = orders.filter((o) =>
    activeTab === "ALL" ? true : o.status === activeTab
  );

  useEffect(() => {
    if (selectedOrder) {
      const still = filteredOrders.find((o) => o.booking_id === selectedOrder.booking_id);
      setSelectedOrder(still || null);
    }
  }, [activeTab, orders]);

  const updateStatus = (id, status) =>
    setOrders((prev) =>
      prev.map((o) => (o.booking_id === id ? { ...o, status } : o))
    );

  const handleAssignStaff = (id, staff) => {
    setOrders((prev) =>
      prev.map((o) => (o.booking_id === id ? { ...o, status: "CONFIRMED", assigned_staff: staff } : o))
    );
    setAssigningOrder(null);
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
          onClick={() => { setOrders(initialOrders); setSelectedOrder(null); }}
          className="flex items-center gap-1.5 px-3 h-7 rounded-lg border border-sky bg-white text-navy text-[11px] font-semibold hover:bg-beige transition shadow-sm"
        >
          <RefreshCcw size={12} /> Làm mới
        </button>
      </div>

      {/* Tabs */}
      <section className="bg-white border border-sky rounded-lg flex shadow-sm overflow-hidden shrink-0 mb-3">
        {TAB_LABELS.map(({ key, label }) => {
          const isActive = activeTab === key;
          const count = key === "ALL" ? orders.length : orders.filter((o) => o.status === key).length;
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
                  <div className={`px-3 py-1.5 border-b flex items-center justify-between text-[10px] ${
                    isSelected ? "bg-sky/10 border-sky/20" : "bg-slate-50/80 border-sky/40"
                  }`}>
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

                  <div className={`px-3 py-1.5 border-t flex items-center justify-between text-[11px] ${
                    isSelected ? "border-sky/20" : "bg-slate-50/10 border-sky/20"
                  }`}>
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
              onConfirmClick={() => setAssigningOrder(selectedOrder)}
              onReject={() => updateStatus(selectedOrder.booking_id, "REJECTED")}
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
            updateStatus(routeOrder.booking_id, "ARRIVED");
            setRouteOrder(null);
          }}
        />
      )}

      {/* Staff Assignment Modal - UPGRADED */}
      {assigningOrder && (
        <AssignStaffModal
          order={assigningOrder}
          onClose={() => setAssigningOrder(null)}
          onSelectStaff={(staff) => handleAssignStaff(assigningOrder.booking_id, staff)}
        />
      )}
    </div>
  );
}

function OrderDetailPane({ order, onConfirmClick, onReject, onOpenRoute, getInitials }) {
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
        <div className="relative h-14 w-full rounded-lg overflow-hidden border border-sky/50 shadow-xs shrink-0">
          <img src={order.service.image_url} alt={order.service.name} className="w-full h-full object-cover" />
          <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/40 to-transparent flex items-center p-2.5">
            <div>
              <p className="text-white/80 text-[9px] mb-0.5">{order.service.category}</p>
              <h3 className="text-white font-bold text-xs truncate drop-shadow-xs">
                {order.service.name}
              </h3>
            </div>
          </div>
        </div>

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
                  <p className="font-bold text-teal text-[11px] truncate">{order.assigned_staff.name}</p>
                </div>
                <InfoLine icon={Phone} label="SĐT NV" value={order.assigned_staff.phone} />
              </div>
            ) : (
              <div className="space-y-1">
                <InfoLine icon={CalendarDays} label="Hẹn lúc" value={order.scheduled_at} />
                <InfoLine icon={Timer} label="Thời lượng" value={`${order.package.duration_minutes} phút`} />
              </div>
            )}
          </InfoCard>
        </div>

        <InfoCard title="Thông tin gói dịch vụ">
          <div className="grid grid-cols-2 gap-x-3 gap-y-0.5">
            <InfoLine icon={Package} label="Tên gói" value={order.package.name} />
            <InfoLine icon={Tag} label="Danh mục" value={order.service.category} />
            <InfoLine icon={Timer} label="Thời lượng" value={`${order.package.duration_minutes}m / ${order.package.unit}`} />
            <InfoLine icon={Tag} label="Giá gói" value={order.package.base_price} />
          </div>
        </InfoCard>

        <InfoCard title="Ghi chú của khách">
          <div className="flex items-center gap-1.5">
            <MessageSquare size={11} className="text-teal shrink-0" />
            <p className="text-[11px] text-navy truncate flex-1">
              {order.customer_note?.trim()
                ? order.customer_note
                : <span className="text-teal/40 italic">Không có ghi chú.</span>}
            </p>
          </div>
        </InfoCard>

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

      <div className="p-2 border-t border-sky bg-slate-50/50 shrink-0">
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
        {order.status === "CONFIRMED" && (
          <button
            onClick={onOpenRoute}
            className="w-full h-7 rounded-lg bg-navy text-white font-semibold hover:bg-teal transition flex items-center justify-center gap-1 text-xs"
          >
            <Map size={12} /> Định vị đường đi
          </button>
        )}
        {order.status === "REJECTED" && (
          <div className="h-7 rounded-lg bg-red-50/50 text-red-400 font-medium flex items-center justify-center text-[10px] border border-red-100">
            Đơn này đã bị từ chối.
          </div>
        )}
        {order.status === "ARRIVED" && (
          <div className="h-7 rounded-lg bg-green-50 text-green-600 font-semibold flex items-center justify-center text-[10px] border border-green-100">
            Đã báo cáo có mặt tại điểm hẹn.
          </div>
        )}
      </div>
    </div>
  );
}

function InfoCard({ title, children }) {
  return (
    <div className="border border-sky rounded-lg p-1.5 px-2 bg-white shadow-xs">
      <h4 className="text-[10px] font-bold text-navy mb-1 pb-0.5 border-b border-slate-100">{title}</h4>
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
  const s = STATUS_MAP[status] || { label: status, style: "bg-slate-100 text-slate-500" };
  return (
    <span className={`inline-flex items-center justify-center px-1.5 py-0.5 rounded-md text-[9px] font-bold whitespace-nowrap ${s.style}`}>
      {s.label}
    </span>
  );
}

// MODAL PHÂN CÔNG CHI TIẾT ĐÃ ĐƯỢC NÂNG CẤP
function AssignStaffModal({ order, onClose, onSelectStaff }) {
  const [searchTerm, setSearchTerm] = useState("");
  const [staffFilter, setStaffFilter] = useState("ALL"); // ALL, AVAILABLE, BUSY

  const filteredStaff = STAFF_LIST.filter((staff) => {
    const matchSearch = staff.name.toLowerCase().includes(searchTerm.toLowerCase()) || staff.phone.includes(searchTerm);
    if (staffFilter === "ALL") return matchSearch;
    if (staffFilter === "AVAILABLE") return matchSearch && staff.isAvailable;
    if (staffFilter === "BUSY") return matchSearch && !staff.isAvailable;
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
            <p className="text-[10px] text-teal">Kiểm tra trạng thái biểu đồ tải công việc trước khi giao việc</p>
          </div>
          <button onClick={onClose} className="text-navy opacity-60 hover:opacity-100 transition">
            <XCircle size={15} />
          </button>
        </div>

        {/* Search and Mini Filters */}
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

          {/* Sub tabs filtering staff status */}
          <div className="flex gap-1.5 bg-slate-200/60 p-0.5 rounded-md text-[10px]">
            {[
              { key: "ALL", label: "Tất cả" },
              { key: "AVAILABLE", label: "Sẵn sàng (Rảnh)" },
              { key: "BUSY", label: "Đang bận làm" }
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

        {/* Detailed Staff List */}
        <div className="flex-1 overflow-y-auto p-3 space-y-2.5 bg-white">
          {filteredStaff.length === 0 ? (
            <p className="text-center text-[11px] text-teal/60 py-6">Không tìm thấy nhân viên phù hợp.</p>
          ) : (
            filteredStaff.map((staff) => (
              <div
                key={staff.id}
                onClick={() => onSelectStaff({ name: staff.name, phone: staff.phone })}
                className={`group flex flex-col p-2.5 rounded-lg border transition-all cursor-pointer ${
                  staff.isAvailable
                    ? "border-slate-200 hover:border-green-400 hover:bg-green-50/30"
                    : "border-slate-100 bg-slate-50/50 hover:border-orange-300"
                }`}
              >
                {/* Main section */}
                <div className="flex items-center justify-between min-w-0">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className={`w-8 h-8 rounded-full text-white text-xs font-bold flex items-center justify-center shrink-0 shadow-xs relative ${
                      staff.isAvailable ? "bg-navy" : "bg-slate-400"
                    }`}>
                      {staff.avatar}
                      <span className={`absolute bottom-0 right-0 w-2.5 h-2.5 rounded-full border-2 border-white ${
                        staff.isAvailable ? "bg-green-500" : "bg-red-500"
                      }`} />
                    </div>

                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <p className="font-bold text-navy text-xs group-hover:text-blue-600 transition truncate">{staff.name}</p>
                        <span className="text-[9px] text-teal bg-slate-100 px-1 rounded-xs shrink-0">ID: {staff.id}</span>
                      </div>
                      <p className="text-[10px] text-teal/80 flex items-center gap-1 mt-0.5">
                        <Phone size={9} /> {staff.phone}
                      </p>
                    </div>
                  </div>

                  {/* Right Action / Status tags */}
                  <div className="text-right shrink-0 flex flex-col items-end gap-1">
                    {staff.isAvailable ? (
                      <span className="text-[9px] px-1.5 py-0.5 bg-green-50 text-green-600 border border-green-200 font-bold rounded-sm">
                        Sẵn sàng nhận việc
                      </span>
                    ) : (
                      <span className="text-[9px] px-1.5 py-0.5 bg-red-50 text-red-500 border border-red-100 font-bold rounded-sm">
                        Đang làm việc
                      </span>
                    )}
                    <span className="text-[9px] text-teal/70">Cách điểm hẹn: <strong className="text-navy">{staff.distanceStr}</strong></span>
                  </div>
                </div>

                {/* Sub row detailing current workload */}
                <div className="mt-2 pt-1.5 border-t border-dashed border-slate-100 flex justify-between items-center text-[10px]">
                  <div className="text-teal/80 truncate max-w-[70%]">
                    {!staff.isAvailable && staff.currentTask ? (
                      <span className="flex items-center gap-1 text-orange-600">
                        <AlertCircle size={10} className="shrink-0" /> {staff.currentTask}
                      </span>
                    ) : (
                      <span className="text-slate-400 italic">Hiện không có lịch trùng</span>
                    )}
                  </div>
                  <div className="text-teal text-[9px] shrink-0">
                    Hôm nay: <span className="font-bold text-navy">{staff.completedToday} đơn</span>
                  </div>
                </div>

              </div>
            ))
          )}
        </div>

        {/* Modal Footer */}
        <div className="px-3 py-2 bg-slate-50 border-t border-slate-100 flex justify-between items-center shrink-0">
          <p className="text-[9px] text-teal/70 italic">* Bạn vẫn có thể ép lịch cho nhân viên đang bận nếu khẩn cấp.</p>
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

function RouteModal({ order, onClose, onArrived }) {
  return (
    <div className="fixed inset-0 bg-black/30 z-50 flex items-center justify-center px-4">
      <div className="w-full max-w-[760px] bg-white rounded-2xl shadow-lg border border-sky overflow-hidden">
        <div className="px-5 py-3 border-b border-sky bg-[#EEF5FB] flex items-center justify-between">
          <div>
            <h2 className="text-base font-bold text-navy">Chỉ đường tới khách hàng</h2>
            <p className="text-xs text-teal">Đơn #{order.booking_id} • {order.customer_name}</p>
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
                <RouteInfo icon={Navigation} label="Vị trí của bạn" value="Đường 3/2, Cần Thơ" color="text-green-600" />
                <RouteInfo icon={MapPin} label="Khách hàng" value={order.customer_name} color="text-red-500" />
              </div>
            </div>
          </div>
          <div className="lg:col-span-8">
            <div className="h-[240px] rounded-xl border border-sky overflow-hidden bg-[#EEF5FB] relative">
              <svg className="absolute inset-0 w-full h-full" viewBox="0 0 600 330" fill="none">
                <path d="M110 250 C180 220, 200 160, 290 175 C390 190, 420 110, 500 85" stroke="#4F8EF7" strokeWidth="4" strokeLinecap="round" strokeDasharray="14 12" />
              </svg>
            </div>
            <div className="grid grid-cols-2 gap-2 mt-3">
              <button className="h-9 rounded-lg border border-sky text-xs font-semibold text-navy hover:bg-beige transition flex items-center justify-center gap-1">
                <ExternalLink size={13} /> Bản đồ lớn
              </button>
              <button onClick={onArrived} className="h-9 rounded-lg bg-navy text-xs font-semibold text-white hover:bg-teal transition">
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
      <div className={`w-7 h-7 rounded-lg bg-[#EEF5FB] flex items-center justify-center shrink-0 ${color}`}>
        <Icon size={14} />
      </div>
      <div>
        <p className="text-[10px] text-teal">{label}</p>
        <p className="font-semibold text-navy leading-tight mt-0.5">{value}</p>
      </div>
    </div>
  );
}
