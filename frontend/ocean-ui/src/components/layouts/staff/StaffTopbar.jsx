import { Bell, ChevronDown, MessageCircle, UserRound } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";

import { getMyChatRooms } from "../../../api/ChatApi";
import { API_BASE_URL } from "../../../api/apiClient";
import { createChatClient } from "../../../websocket/chatSocket";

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

export default function StaffTopbar() {
    const navigate = useNavigate();

    const [unreadChatCount, setUnreadChatCount] = useState(0);

    const chatClientRef = useRef(null);

    const [user, setUser] = useState({
        fullName: "Nhân viên",
        roleDisplay: "Nhân viên",
        avatarUrl: "",
    });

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

    const loadUnreadChatCount = async () => {
        try {
            const token = localStorage.getItem("token");
            const authId = localStorage.getItem("authId");

            if (!token || !authId) {
                return [];
            }

            const res = await getMyChatRooms(
                token,
                authId
            );

            const rooms = res.data || [];

            const totalUnread = rooms.reduce(
                (sum, room) =>
                    sum + (room.unreadCount || 0),
                0
            );

            setUnreadChatCount(totalUnread);

            return rooms;
        } catch (error) {
            console.error(
                "LOAD UNREAD CHAT COUNT ERROR:",
                error
            );

            return [];
        }
    };

    useEffect(() => {
        const authId =
            localStorage.getItem("authId");

        if (!authId) return;

        loadUnreadChatCount();

        const client =
            createChatClient(authId);

        client.onConnect = () => {
            client.subscribe(
                `/topic/chat/users/${authId}/rooms`,
                async (frame) => {
                    const event =
                        JSON.parse(frame.body);

                    if (
                        String(event.senderId) ===
                        String(authId)
                    ) {
                        await loadUnreadChatCount();
                        return;
                    }

                    const rooms =
                        await loadUnreadChatCount();

                    const room = rooms.find(
                        (r) =>
                            String(r.roomId) ===
                            String(event.roomId)
                    );

                    window.dispatchEvent(
                        new CustomEvent(
                            "ocean-chat-toast",
                            {
                                detail: {
                                    ...room,
                                    ...event,

                                    roomId:
                                        event.roomId ||
                                        room?.roomId,

                                    roomType:
                                        room?.roomType,

                                    lastMessage:
                                        event.lastMessage ||
                                        room?.lastMessage,

                                    lastMessageAt:
                                        event.lastMessageAt ||
                                        room?.lastMessageAt,

                                    senderId:
                                        event.senderId,

                                    senderRole:
                                        event.senderRole,

                                    senderName:
                                        event.senderName ||
                                        event.senderDisplayName ||
                                        room?.lastSenderName ||
                                        getToastSenderName(
                                            room,
                                            event
                                        ),

                                    senderAvatar:
                                        event.senderAvatar ||
                                        event.senderAvatarUrl ||
                                        getToastSenderAvatar(
                                            room,
                                            event
                                        ),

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
                                },
                            }
                        )
                    );
                }
            );
        };

        client.activate();

        chatClientRef.current = client;

        return () => {
            chatClientRef.current?.deactivate();
        };
    }, []);

    useEffect(() => {
        const loadUser = () => {
            setUser({
                fullName:
                    localStorage.getItem(
                        "fullName"
                    ) ||
                    localStorage.getItem(
                        "userName"
                    ) ||
                    "Nhân viên",

                roleDisplay:
                    localStorage.getItem(
                        "roleDisplay"
                    ) ||
                    "Nhân viên",

                avatarUrl:
                    localStorage.getItem(
                        "avatarUrl"
                    ) ||
                    localStorage.getItem(
                        "userAvatar"
                    ) ||
                    "",
            });
        };

        loadUser();

        window.addEventListener(
            "storage",
            loadUser
        );

        return () =>
            window.removeEventListener(
                "storage",
                loadUser
            );
    }, []);

    useEffect(() => {
        const handleChatRead = () => {
            loadUnreadChatCount();
        };

        window.addEventListener(
            "ocean-chat-read",
            handleChatRead
        );

        return () => {
            window.removeEventListener(
                "ocean-chat-read",
                handleChatRead
            );
        };
    }, []);

    return (
        <header className="h-16 px-8 bg-[#F5EFEB]/90 border-b border-[#C8D9E6] sticky top-0 z-30 backdrop-blur flex items-center justify-between">
            <div>
                <p className="text-[12px] font-semibold text-[#567C8D]"></p>
            </div>

            <div className="flex items-center gap-1">
                <button
                    type="button"
                    onClick={() =>
                        navigate(
                            "/staff/messages"
                        )
                    }
                    className="relative w-10 h-10 rounded-xl hover:bg-white/60 flex items-center justify-center transition cursor-pointer"
                >
                    <MessageCircle
                        size={20}
                        className="text-[#2F4156]"
                    />

                    {unreadChatCount > 0 && (
                        <span className="absolute top-[6px] right-[6px] min-w-[16px] h-[16px] px-1 rounded-full bg-blue-500 text-white text-[9px] flex items-center justify-center">
                            {unreadChatCount >
                                99
                                ? "99+"
                                : unreadChatCount}
                        </span>
                    )}
                </button>

                <button
                    type="button"
                    className="relative w-10 h-10 rounded-xl hover:bg-white/60 flex items-center justify-center transition"
                >
                    <Bell
                        size={20}
                        className="text-[#2F4156]"
                    />

                    <span className="absolute top-[8px] right-[8px] w-[8px] h-[8px] rounded-full bg-red-500" />
                </button>

                <button
                    type="button"
                    onClick={() =>
                        navigate(
                            "/staff/profile"
                        )
                    }
                    className="flex items-center gap-3 px-3 py-2 rounded-xl hover:bg-white/60 transition"
                >
                    <div className="w-10 h-10 rounded-full bg-[#C8D9E6] flex items-center justify-center overflow-hidden">
                        {user.avatarUrl ? (
                            <img
                                src={getImageUrl(
                                    user.avatarUrl
                                )}
                                alt={
                                    user.fullName
                                }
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
