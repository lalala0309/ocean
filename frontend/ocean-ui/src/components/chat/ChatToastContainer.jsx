import { MessageCircleMore, UsersRound, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { resolveApiUrl } from "../../api/apiClient";
import { useAuth } from "../../context/AuthContext";
import { getChatPathByRole, isChatPath } from "../../utils/chatPaths";

function buildToast(data) {
    const isGroupRoom = data.roomType === "INTERNAL_STORE";
    const isProviderSender = ["SERVICE_PROVIDER_INDIVIDUAL", "SERVICE_PROVIDER_ORGANIZATION", "OWNER", "PROVIDER", "STORE_OWNER"].includes(data.senderRole) ||
        (data.senderId != null && [data.providerUserId, data.ownerUserId].some(id => id != null && String(id) === String(data.senderId)));
    const providerName = data.providerName || data.shopName || data.providerShopName || "Nhà cung cấp";
    const providerAvatar = data.providerAvatarUrl || data.roomAvatar || data.avatarUrl;
    const senderName = isProviderSender ? providerName : data.senderName || data.targetDisplayName || data.roomName || "Người dùng";
    const internalName = data.providerName || data.shopName || data.providerShopName || data.roomName || "Nhà cung cấp";
    return {
        roomId: data.roomId,
        roomType: data.roomType,
        title: isGroupRoom ? (internalName.includes("Nội bộ") ? internalName : `${internalName} - Nội bộ`) : senderName,
        subTitle: isGroupRoom ? data.senderName || "Người dùng" : "",
        avatarUrl: isGroupRoom ? null : isProviderSender ? providerAvatar : data.senderAvatar || data.targetAvatarUrl || data.roomAvatar || data.avatarUrl,
        preview: data.messageType === "IMAGE" ? "[Hình ảnh]" : data.lastMessage || "Bạn có tin nhắn mới",
    };
}

function ToastAvatar({ toast }) {
    const [failed, setFailed] = useState(false);
    const url = toast.avatarUrl ? resolveApiUrl(toast.avatarUrl) : "";
    return <div className="w-11 h-11 rounded-full bg-teal text-white flex items-center justify-center font-bold shrink-0 overflow-hidden">
        {toast.roomType === "INTERNAL_STORE" ? <UsersRound size={21} /> : url && !failed ?
            <img src={url} alt={toast.title} className="w-full h-full object-cover" decoding="async" onError={() => setFailed(true)} /> : <MessageCircleMore size={20} />}
    </div>;
}

export default function ChatToastContainer() {
    const navigate = useNavigate();
    const location = useLocation();
    const { user } = useAuth();
    const [toast, setToast] = useState(null);
    const timerRef = useRef(null);
    const lastEventRef = useRef(null);

    function dismiss() {
        clearTimeout(timerRef.current);
        timerRef.current = null;
        setToast(null);
    }

    // Chỉ có một timer, một toast, và một listener cho mỗi layout.
    useEffect(() => {
        const handleChatToast = (event) => {
            const data = event.detail;
            if (!data?.roomId || isChatPath(location.pathname)) return;
            if (data.senderId != null && user?.authId != null && String(data.senderId) === String(user.authId)) return;
            // Chỉ chống trùng khi backend cung cấp định danh message thật.
            const eventId = data.messageId != null ? `${data.roomId}:${data.messageId}` : null;
            if (eventId && eventId === lastEventRef.current) return;
            lastEventRef.current = eventId;
            clearTimeout(timerRef.current);
            setToast(buildToast(data));
            timerRef.current = setTimeout(() => {
                timerRef.current = null;
                setToast(null);
            }, 5500);
        };
        window.addEventListener("ocean-chat-toast", handleChatToast);
        return () => {
            window.removeEventListener("ocean-chat-toast", handleChatToast);
            clearTimeout(timerRef.current);
            timerRef.current = null;
        };
    }, [location.pathname, user?.authId]);

    // Không giữ thông báo của trang/tài khoản trước khi chuyển route.
    useEffect(() => { setToast(null); lastEventRef.current = null; }, [location.pathname, user?.authId]);

    if (!toast || isChatPath(location.pathname)) return null;
    return (
        <div role="status" className="fixed right-4 bottom-5 z-[9999] w-[320px] max-w-[calc(100vw-32px)]">
            <div className="group relative bg-white border border-sky/40 shadow-2xl rounded-2xl transition hover:scale-[1.02]">
                <button type="button" onClick={() => {
                    const roomId = toast.roomId;
                    dismiss();
                    navigate(getChatPathByRole(), { state: { openedRoomId: roomId } });
                }} className="flex w-full gap-3 p-3 pr-9 text-left rounded-2xl" aria-label={`Mở đoạn chat ${toast.title}`}>
                    <ToastAvatar key={`${toast.roomId}:${toast.avatarUrl || ""}`} toast={toast} />
                    <div className="flex-1 min-w-0">
                        <p className="text-sm font-bold text-navy truncate">{toast.title}</p>
                        {toast.subTitle && <p className="text-[11px] text-teal font-semibold truncate">{toast.subTitle}</p>}
                        <p className="mt-1 text-xs text-slate-600 line-clamp-2 break-words">{toast.preview}</p>
                    </div>
                </button>
                <button type="button" onClick={dismiss} className="absolute right-2 top-2 rounded-md p-1 text-slate-400 hover:text-red-500 focus-visible:outline" aria-label="Đóng thông báo"><X size={15} /></button>
            </div>
        </div>
    );
}
