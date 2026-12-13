import { parseApiDateTime, DISPLAY_TIME_ZONE } from "../../../utils/dateTime";
import { useEffect, useRef, useState } from "react";
import { Bell, Search, Store, Clock } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { getPendingProviderRequests } from "../../../api/ProviderApi";

const TopbarAdmin = () => {
  const navigate = useNavigate();

  const [openNotification, setOpenNotification] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const notificationRef = useRef(null);

  const getReadIds = () => {
    return JSON.parse(localStorage.getItem("readProviderNotifications") || "[]");
  };

  const saveReadId = (id) => {
    const readIds = getReadIds();

    if (!readIds.includes(id)) {
      localStorage.setItem(
        "readProviderNotifications",
        JSON.stringify([...readIds, id])
      );
    }
  };

  const loadNotifications = async () => {
    try {
      const data = await getPendingProviderRequests();
      const readIds = getReadIds();

      const mapped = data.map((item) => ({
        id: item.requestId,
        title: "Hồ sơ nhà cung cấp mới",
        message: `${item.shopName} đang chờ xét duyệt`,
        time: item.createdAt,
        isRead: readIds.includes(item.requestId),
      }));

      setNotifications(mapped);
    } catch (error) {
      console.error("Load admin notifications error:", error);
    }
  };

  useEffect(() => {
    loadNotifications();

    const interval = setInterval(() => {
      loadNotifications();
    }, 30000);

    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (
        notificationRef.current &&
        !notificationRef.current.contains(event.target)
      ) {
        setOpenNotification(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);

    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, []);

  const formatTime = (value) => {
    if (!value) return "Không rõ thời gian";

    const date = (parseApiDateTime(value) ?? new Date(NaN));

    return date.toLocaleString("vi-VN", { timeZone: DISPLAY_TIME_ZONE, 
      hour: "2-digit",
      minute: "2-digit",
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
    });
  };

  const unreadCount = notifications.filter((item) => !item.isRead).length;

  const handleClickNotification = (id) => {
    saveReadId(id);

    setNotifications((prev) =>
      prev.map((item) =>
        item.id === id ? { ...item, isRead: true } : item
      )
    );

    setOpenNotification(false);

    navigate(`/admin/approvals?requestId=${id}`);
  };

  return (
    <header className="h-16 bg-white border-b border-slate-200 px-6 flex items-center justify-between z-10 shadow-sm shadow-slate-100/50">
      <div className="flex items-center gap-3 w-96 bg-slate-50 border border-slate-200 rounded-xl px-3 py-1.5 focus-within:border-teal-500/50 focus-within:bg-white transition-all">
        <Search size={18} className="text-slate-400" />
        <input
          type="text"
          placeholder="Tìm kiếm nhanh hệ thống..."
          className="bg-transparent text-sm w-full outline-none text-slate-700 placeholder-slate-400"
        />
      </div>

      <div className="flex items-center gap-4">
        <div className="relative" ref={notificationRef}>
          <button
            onClick={() => setOpenNotification(!openNotification)}
            className="p-2 text-slate-500 hover:bg-slate-100 rounded-xl relative transition-colors"
          >
            <Bell size={20} />

            {unreadCount > 0 && (
              <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 bg-rose-500 text-white text-[10px] font-bold rounded-full flex items-center justify-center">
                {unreadCount}
              </span>
            )}
          </button>

          {openNotification && (
            <div className="absolute right-0 mt-3 w-[370px] bg-white border border-slate-200 rounded-2xl shadow-xl z-50 overflow-hidden">
              <div className="px-4 py-3 border-b border-slate-100 bg-slate-50">
                <p className="text-sm font-bold text-slate-800">Thông báo</p>
                <p className="text-xs text-slate-500 mt-0.5">
                  {unreadCount > 0
                    ? `Có ${unreadCount} hồ sơ mới chưa xem`
                    : "Không có thông báo mới"}
                </p>
              </div>

              <div className="max-h-[320px] overflow-y-auto">
                {notifications.length === 0 ? (
                  <div className="py-8 text-center">
                    <Bell size={28} className="mx-auto text-slate-300 mb-2" />
                    <p className="text-sm font-medium text-slate-500">
                      Chưa có hồ sơ chờ xét duyệt
                    </p>
                  </div>
                ) : (
                  notifications.map((item) => (
                    <button
                      key={item.id}
                      onClick={() => handleClickNotification(item.id)}
                      className={`w-full text-left px-4 py-3 border-b border-slate-100 transition-all ${
                        item.isRead
                          ? "bg-white hover:bg-slate-50 opacity-70"
                          : "bg-amber-50/60 hover:bg-amber-50"
                      }`}
                    >
                      <div className="flex gap-3">
                        <div
                          className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                            item.isRead
                              ? "bg-slate-100 text-slate-400"
                              : "bg-amber-100 text-amber-600"
                          }`}
                        >
                          <Store size={17} />
                        </div>

                        <div className="flex-1">
                          <div className="flex items-center justify-between gap-2">
                            <p className="text-sm font-bold text-slate-800">
                              {item.title}
                            </p>

                            {!item.isRead && (
                              <span className="w-2 h-2 rounded-full bg-rose-500" />
                            )}
                          </div>

                          <p className="text-xs text-slate-500 mt-0.5">
                            {item.message}
                          </p>

                          <div className="flex items-center gap-1 mt-1.5 text-[11px] text-slate-400">
                            <Clock size={12} />
                            <span>{formatTime(item.time)}</span>
                          </div>
                        </div>
                      </div>
                    </button>
                  ))
                )}
              </div>
            </div>
          )}
        </div>

        <div className="h-8 w-[1px] bg-slate-200 mx-1" />

        <div className="flex items-center gap-3 group">
          <div className="w-9 h-9 rounded-full bg-teal-500/10 border border-teal-500/20 flex items-center justify-center font-bold text-teal-600 text-sm">
            AD
          </div>
          <div className="text-left hidden md:block">
            <p className="text-sm font-bold leading-tight text-slate-800">
              Quản trị viên
            </p>
            <p className="text-xs text-slate-400 font-medium">
              admin@ocean.com
            </p>
          </div>
        </div>
      </div>
    </header>
  );
};

export default TopbarAdmin;