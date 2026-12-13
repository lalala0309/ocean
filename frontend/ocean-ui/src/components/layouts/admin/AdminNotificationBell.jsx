import {
    formatApiDateTime,
} from "../../../utils/dateTime";

import { Bell, Clock, Store } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { getPendingProviderRequests } from "../../../api/ProviderApi";

export default function AdminNotificationBell() {
    const [open, setOpen] = useState(false);
    const [notifications, setNotifications] = useState([]);
    const dropdownRef = useRef(null);
    const navigate = useNavigate();

    const READ_KEY = "readProviderNotifications";

    const getReadIds = () => {
        return JSON.parse(localStorage.getItem(READ_KEY) || "[]");
    };

    const saveReadId = (id) => {
        const readIds = getReadIds();

        if (!readIds.includes(id)) {
            localStorage.setItem(READ_KEY, JSON.stringify([...readIds, id]));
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
            if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
                setOpen(false);
            }
        };

        document.addEventListener("mousedown", handleClickOutside);
        return () => document.removeEventListener("mousedown", handleClickOutside);
    }, []);

    // Hiển thị timestamp hệ thống theo giờ Việt Nam.
    const formatTime = (value) => {
        const formatted = formatApiDateTime(value);
        return formatted === "—" ? "Không rõ thời gian" : formatted;
    };

    const unreadCount = notifications.filter((item) => !item.isRead).length;

    const handleClickNotification = (id) => {
        saveReadId(id);

        setNotifications((prev) =>
            prev.map((item) =>
                item.id === id ? { ...item, isRead: true } : item
            )
        );

        setOpen(false);
        navigate(`/admin/approvals?requestId=${id}`);
    };

    const goToApprovalPage = () => {
        setOpen(false);
        navigate("/admin/approvals");
    };

    return (
        <div className="relative" ref={dropdownRef}>
            <button
                onClick={() => setOpen(!open)}
                className="relative p-2.5 rounded-xl text-navy hover:bg-sky/20 transition-all"
            >
                <Bell size={20} />

                {unreadCount > 0 && (
                    <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-red-500 text-white text-[10px] font-bold flex items-center justify-center">
                        {unreadCount}
                    </span>
                )}
            </button>

            {open && (
                <div className="absolute right-0 mt-3 w-[360px] bg-white border border-sky/30 rounded-2xl shadow-xl z-50 overflow-hidden">
                    <div className="px-4 py-3 border-b border-sky/20 bg-beige/30">
                        <h3 className="text-sm font-bold text-navy">Thông báo</h3>
                        <p className="text-xs text-teal mt-0.5">
                            {unreadCount > 0
                                ? `Có ${unreadCount} hồ sơ mới chưa xem`
                                : "Không có thông báo mới"}
                        </p>
                    </div>

                    <div className="max-h-[320px] overflow-y-auto">
                        {notifications.length === 0 ? (
                            <div className="py-8 text-center text-sm text-teal/70">
                                Chưa có hồ sơ mới
                            </div>
                        ) : (
                            notifications.map((item) => (
                                <button
                                    key={item.id}
                                    onClick={() => handleClickNotification(item.id)}
                                    className={`w-full text-left px-4 py-3 border-b border-sky/10 transition-all ${item.isRead
                                        ? "bg-white hover:bg-sky/5 opacity-70"
                                        : "bg-rose-50 hover:bg-rose-100"
                                        }`}
                                >
                                    <div className="flex gap-3">
                                        <div
                                            className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${item.isRead
                                                ? "bg-slate-100 text-slate-400"
                                                : "bg-rose-100 text-rose-600"
                                                }`}
                                        >
                                            <Store size={17} />
                                        </div>

                                        <div className="flex-1">
                                            <div className="flex items-center justify-between gap-2">
                                                <p
                                                    className={`text-sm font-bold ${item.isRead ? "text-slate-500" : "text-navy"
                                                        }`}
                                                >
                                                    {item.title}
                                                </p>

                                                {!item.isRead && (
                                                    <span className="w-2 h-2 rounded-full bg-red-500" />
                                                )}
                                            </div>

                                            <p
                                                className={`text-xs mt-0.5 ${item.isRead ? "text-slate-400" : "text-teal"
                                                    }`}
                                            >
                                                {item.message}
                                            </p>

                                            <div className="flex items-center gap-1 mt-1.5 text-[11px] text-teal/70">
                                                <Clock size={12} />
                                                <span>{formatTime(item.time)}</span>
                                            </div>
                                        </div>
                                    </div>
                                </button>
                            ))
                        )}
                    </div>

                    {notifications.length > 0 && (
                        <button
                            onClick={goToApprovalPage}
                            className="w-full py-2.5 text-xs font-bold text-white bg-[#4A677A] hover:bg-[#3B5466] transition-all"
                        >
                            Xem tất cả hồ sơ chờ duyệt
                        </button>
                    )}
                </div>
            )}
        </div>
    );
}
