import { MessageCircleMore, UsersRound, X } from "lucide-react";
import { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { API_BASE_URL } from "../../api/apiClient";

const getImageUrl = (url) => {
    if (!url) return null;
    if (url.startsWith("http")) return url;
    return `${API_BASE_URL}${url.startsWith("/") ? "" : "/"}${url}`;
};

const getChatPathByRole = () => {
    const role = localStorage.getItem("role");

    if (role === "STAFF") return "/staff/messages";

    if (role === "SERVICE_PROVIDER_INDIVIDUAL") {
        return "/provider/messages-individual";
    }

    if (role === "SERVICE_PROVIDER_ORGANIZATION") {
        return "/provider/messages";
    }

    return "/user/chat";
};

const isCurrentChatPage = (pathname) => {
    return (
        pathname === "/user/chat" ||
        pathname === "/staff/messages" ||
        pathname === "/provider/messages" ||
        pathname === "/provider/messages-individual"
    );
};

export default function ChatToastContainer() {
    const navigate = useNavigate();
    const location = useLocation();
    const [toasts, setToasts] = useState([]);

    useEffect(() => {
        const handleChatToast = (event) => {
            const data = event.detail;
            console.log("TOAST DATA:", data);
            if (!data?.roomId) return;

            if (isCurrentChatPage(location.pathname)) return;

            const isGroupRoom = data.roomType === "INTERNAL_STORE";

            const id = `${data.roomId}-${Date.now()}`;

            const isProviderSender =
                data.senderRole === "SERVICE_PROVIDER_INDIVIDUAL" ||
                data.senderRole === "SERVICE_PROVIDER_ORGANIZATION" ||
                data.senderRole === "OWNER" ||
                data.senderRole === "PROVIDER" ||
                data.senderRole === "STORE_OWNER" ||
                String(data.senderId) === String(data.providerUserId) ||
                String(data.senderId) === String(data.ownerUserId);

            const providerName =
                data.providerName ||
                data.shopName ||
                data.providerShopName ||
                "Nhà cung cấp";

            const providerAvatar =
                data.providerAvatarUrl ||
                data.roomAvatar ||
                data.avatarUrl;

            const normalSenderName = isProviderSender
                ? providerName
                : data.senderName ||
                data.targetDisplayName ||
                data.roomName ||
                "Người dùng";

            const internalRoomName = (() => {
                const name = providerName || data.roomName || "Nhà cung cấp";
                return name.includes("Nội bộ") ? name : `${name} - Nội bộ`;
            })();

            const toastTitle = isGroupRoom
                ? internalRoomName
                : normalSenderName;

            const toastSubTitle = isGroupRoom
                ? data.senderName || "Người dùng"
                : "";

            const toastAvatar = isGroupRoom
                ? null
                : isProviderSender
                    ? providerAvatar
                    : data.senderAvatar ||
                    data.targetAvatarUrl ||
                    data.roomAvatar ||
                    data.avatarUrl;

            const toastPreview =
                data.messageType === "IMAGE"
                    ? "[Hình ảnh]"
                    : data.lastMessage || "Bạn có tin nhắn mới";

            setToasts([
                {
                    id,
                    roomId: data.roomId,
                    roomType: data.roomType,
                    title: toastTitle,
                    subTitle: toastSubTitle,
                    avatarUrl: toastAvatar,
                    preview: toastPreview,
                },
            ]);

            setTimeout(() => {
                setToasts((prev) => prev.filter((toast) => toast.id !== id));
            }, 5500);
        };

        window.addEventListener("ocean-chat-toast", handleChatToast);
        return () => window.removeEventListener("ocean-chat-toast", handleChatToast);
    }, [location.pathname]);

    if (toasts.length === 0) return null;

    return (
        <div className="fixed right-4 bottom-5 z-[9999] flex flex-col gap-3 w-[320px] max-w-[calc(100vw-32px)]">
            {toasts.map((toast) => (
                <div
                    key={toast.id}
                    onClick={() =>
                        navigate(getChatPathByRole(), {
                            state: { openedRoomId: toast.roomId },
                        })
                    }
                    className="group bg-white border border-sky/40 shadow-2xl rounded-2xl p-3 flex gap-3 cursor-pointer animate-[slideInToast_0.25s_ease-out] hover:scale-[1.02] transition"
                >
                    <div className="w-11 h-11 rounded-full bg-teal text-white flex items-center justify-center font-bold shrink-0 overflow-hidden">
                        {toast.roomType === "INTERNAL_STORE" ? (
                            <UsersRound size={21} />
                        ) : getImageUrl(toast.avatarUrl) ? (
                            <img
                                src={getImageUrl(toast.avatarUrl)}
                                alt={toast.title}
                                className="w-full h-full object-cover"
                            />
                        ) : (
                            <MessageCircleMore size={20} />
                        )}
                    </div>

                    <div className="flex-1 min-w-0">
                        <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                                <p className="text-sm font-bold text-navy truncate">
                                    {toast.title}
                                </p>

                                {toast.subTitle && (
                                    <p className="text-[11px] text-teal font-semibold truncate">
                                        {toast.subTitle}
                                    </p>
                                )}
                            </div>

                            <button
                                onClick={(e) => {
                                    e.stopPropagation();
                                    setToasts((prev) =>
                                        prev.filter((item) => item.id !== toast.id)
                                    );
                                }}
                                className="opacity-0 group-hover:opacity-100 text-slate-400 hover:text-red-500 transition"
                            >
                                <X size={15} />
                            </button>
                        </div>

                        <p className="mt-1 text-xs text-slate-600 line-clamp-2">
                            {toast.preview}
                        </p>
                    </div>
                </div>
            ))}

            <style>{`
                @keyframes slideInToast {
                    from {
                        opacity: 0;
                        transform: translateX(120%) scale(0.98);
                    }
                    to {
                        opacity: 1;
                        transform: translateX(0) scale(1);
                    }
                }
            `}</style>
        </div>
    );
}
