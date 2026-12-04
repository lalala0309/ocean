import {
    ChevronDown,
    MessageCircle,
    UserRound,
} from "lucide-react";
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { API_BASE_URL } from "../../../api/apiClient";
import useChatTopbar from "../../../hooks/useChatTopbar";
import NotificationBell from "../../notification/NotificationBell";

// ============================================================
// URL ẢNH: SỬ DỤNG API BASE URL TỪ CẤU HÌNH CHUNG
// ============================================================
const getImageUrl = (url) => {
    if (!url) return "";

    if (
        url.startsWith("http://") ||
        url.startsWith("https://") ||
        url.startsWith("blob:") ||
        url.startsWith("data:")
    ) {
        return url;
    }

    return `${API_BASE_URL}${url}`;
};

// ============================================================
// CHAT TOAST: XÁC ĐỊNH NGƯỜI GỬI THEO LOẠI PHÒNG
// ============================================================
const getToastSenderName = (room, event) => {
    if (room?.roomType === "OWNER_STAFF") {
        return (
            room?.providerName ||
            room?.shopName ||
            room?.roomName ||
            "Nhà cung cấp"
        );
    }

    if (room?.roomType === "INTERNAL_STORE") {
        return (
            event.senderName ||
            room?.roomName ||
            "Kênh chat chung"
        );
    }

    return (
        event.senderName ||
        room?.targetDisplayName ||
        room?.roomName ||
        "Người dùng"
    );
};

// Lấy avatar phù hợp với từng loại phòng chat.
const getToastSenderAvatar = (room, event) => {
    if (room?.roomType === "OWNER_STAFF") {
        return (
            room?.providerAvatarUrl ||
            room?.roomAvatar ||
            room?.avatarUrl ||
            null
        );
    }

    if (room?.roomType === "INTERNAL_STORE") {
        return null;
    }

    return (
        event.senderAvatar ||
        room?.targetAvatarUrl ||
        room?.avatarUrl ||
        room?.roomAvatar ||
        null
    );
};

// ============================================================
// STAFF TOPBAR
// ============================================================
export default function StaffTopbar() {
    const navigate = useNavigate();

    // Thông tin tài khoản hiển thị trên thanh điều hướng.
    const [user, setUser] = useState({
        fullName: "Nhân viên",
        roleDisplay: "Nhân viên",
        avatarUrl: "",
    });

    // ========================================================
    // CHAT: GIỮ CACHE, BADGE VÀ TOAST TỪ MAIN
    // Không tạo thêm kết nối WebSocket riêng trong Topbar.
    // ========================================================
    const unreadChatCount = useChatTopbar((room, event) => ({
        ...room,
        ...event,
        roomId: event.roomId || room?.roomId,
        roomType: room?.roomType,
        lastMessage: event.lastMessage || room?.lastMessage,
        lastMessageAt: event.lastMessageAt || room?.lastMessageAt,
        senderId: event.senderId,
        senderRole: event.senderRole,
        senderName:
            event.senderName ||
            event.senderDisplayName ||
            room?.lastSenderName ||
            getToastSenderName(room, event),
        senderAvatar:
            event.senderAvatar ||
            event.senderAvatarUrl ||
            getToastSenderAvatar(room, event),
        providerName:
            room?.providerName ||
            room?.shopName ||
            room?.providerShopName ||
            room?.storeName ||
            room?.businessName ||
            room?.roomName,
        providerAvatarUrl:
            room?.providerAvatarUrl ||
            room?.providerAvatar ||
            room?.shopAvatarUrl ||
            room?.storeAvatarUrl ||
            room?.roomAvatar ||
            room?.avatarUrl,
    }));

    // ========================================================
    // TẢI HỒ SƠ VÀ ĐỒNG BỘ THÔNG TIN TÀI KHOẢN
    // Dọn listener khi component unmount.
    // ========================================================
    useEffect(() => {
        const loadUser = () => {
            setUser({
                fullName:
                    localStorage.getItem("fullName") ||
                    localStorage.getItem("userName") ||
                    "Nhân viên",
                roleDisplay:
                    localStorage.getItem("roleDisplay") ||
                    "Nhân viên",
                avatarUrl:
                    localStorage.getItem("avatarUrl") ||
                    localStorage.getItem("userAvatar") ||
                    "",
            });
        };

        loadUser();
        window.addEventListener("storage", loadUser);

        return () => {
            window.removeEventListener("storage", loadUser);
        };
    }, []);

    // Điều hướng sang trang tin nhắn của nhân viên.
    const handleOpenMessages = () => {
        navigate("/staff/messages");
    };

    // Điều hướng sang hồ sơ cá nhân.
    const handleOpenProfile = () => {
        navigate("/staff/profile");
    };

    return (
        <header className="h-16 shrink-0 min-w-0 px-3 sm:px-8 bg-[#F5EFEB]/90 border-b border-[#C8D9E6] sticky top-0 z-30 backdrop-blur flex items-center justify-between">
            <div>
                <p className="text-[12px] font-semibold text-[#567C8D]"></p>
            </div>

            <div className="flex items-center gap-1">
                {/* CHAT: BADGE TIN NHẮN CHƯA ĐỌC */}
                <button
                    type="button"
                    onClick={handleOpenMessages}
                    className="relative w-10 h-10 rounded-xl hover:bg-white/60 flex items-center justify-center transition cursor-pointer"
                >
                    <MessageCircle
                        size={20}
                        className="text-[#2F4156]"
                    />

                    {unreadChatCount > 0 && (
                        <span className="absolute top-[6px] right-[6px] min-w-[16px] h-[16px] px-1 rounded-full bg-blue-500 text-white text-[9px] flex items-center justify-center">
                            {unreadChatCount > 99
                                ? "99+"
                                : unreadChatCount}
                        </span>
                    )}
                </button>

                {/* THÔNG BÁO: TÍCH HỢP COMPONENT TỪ HOANGTRAM */}
                <NotificationBell
                    ordersPath="/staff/orders"
                    leavePath="/staff/leave-requests"
                    complaintPath="/staff/complaints"
                    reviewPath="/staff/reviews"
                    payrollPath="/staff/payroll"
                />

                {/* HỒ SƠ NHÂN VIÊN */}
                <button
                    type="button"
                    onClick={handleOpenProfile}
                    className="flex items-center gap-3 px-3 py-2 rounded-xl hover:bg-white/60 transition"
                >
                    <div className="w-10 h-10 rounded-full bg-[#C8D9E6] flex items-center justify-center overflow-hidden">
                        {user.avatarUrl ? (
                            <img
                                src={getImageUrl(user.avatarUrl)}
                                alt={user.fullName}
                                className="w-full h-full object-cover"
                            />
                        ) : (
                            <UserRound
                                size={20}
                                className="text-[#2F4156]"
                            />
                        )}
                    </div>

                    <div className="text-left">
                        <div className="text-[14px] font-bold text-[#2F4156]">
                            {user.fullName}
                        </div>
                        <div className="text-[11px] text-[#567C8D]">
                            Nhân viên
                        </div>
                    </div>

                    <ChevronDown
                        size={15}
                        className="text-[#567C8D]"
                    />
                </button>
            </div>
        </header>
    );
}
