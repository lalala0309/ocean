import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";

import {
    Bell,
    CalendarClock,
    ChevronDown,
    MessageCircle,
    UserRound,
} from "lucide-react";

import { API_BASE_URL } from "../../../api/apiClient";
import { getMyChatRooms } from "../../../api/ChatApi";
import { getProviderProfile } from "../../../api/ProviderApi";
import { useAuth } from "../../../context/AuthContext";
import { createChatClient } from "../../../websocket/chatSocket";
import NotificationBell from "../../notification/NotificationBell";

export default function ProviderTopbar() {
    const navigate = useNavigate();
    const { user } = useAuth();

    const [unreadChatCount, setUnreadChatCount] = useState(0);

    const [userName, setUserName] = useState(
        localStorage.getItem("fullName") || "Nhà cung cấp"
    );

    const [avatarUrl, setAvatarUrl] = useState(null);

    // Loại provider: INDIVIDUAL / ORGANIZATION
    const [providerType, setProviderType] = useState(null);

    // Dropdown tài khoản
    const [accountMenuOpen, setAccountMenuOpen] = useState(false);

    const chatClientRef = useRef(null);
    const accountMenuRef = useRef(null);

    const getImageUrl = (url) => {
        if (!url) return null;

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

    // =========================
    // LOAD PROVIDER PROFILE
    // =========================
    useEffect(() => {
        if (!user?.authId) return;

        const loadProfile = async () => {
            try {
                const data = await getProviderProfile(user.authId);

                setUserName(
                    data.ownerFullName ||
                    data.shopName ||
                    "Nhà cung cấp"
                );

                setAvatarUrl(getImageUrl(data.avatarUrl));

                setProviderType(data.providerType);
            } catch (error) {
                console.error(
                    "Lỗi tải thông tin topbar:",
                    error
                );
            }
        };

        loadProfile();
    }, [user]);

    // =========================
    // CLICK NGOÀI DROPDOWN
    // =========================
    useEffect(() => {
        const handleClickOutside = (event) => {
            if (
                accountMenuRef.current &&
                !accountMenuRef.current.contains(event.target)
            ) {
                setAccountMenuOpen(false);
            }
        };

        const handleEscape = (event) => {
            if (event.key === "Escape") {
                setAccountMenuOpen(false);
            }
        };

        document.addEventListener(
            "mousedown",
            handleClickOutside
        );

        document.addEventListener(
            "keydown",
            handleEscape
        );

        return () => {
            document.removeEventListener(
                "mousedown",
                handleClickOutside
            );

            document.removeEventListener(
                "keydown",
                handleEscape
            );
        };
    }, []);

    // =========================
    // CHAT WEBSOCKET
    // =========================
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

                    const room =
                        rooms.find(
                            (r) =>
                                String(
                                    r.roomId
                                ) ===
                                String(
                                    event.roomId
                                )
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

                                    senderName:
                                        event.senderName ||
                                        room?.targetDisplayName ||
                                        room?.providerName ||
                                        room?.roomName,

                                    senderAvatar:
                                        event.senderAvatar ||
                                        room?.targetAvatarUrl ||
                                        room?.providerAvatarUrl ||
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

    const handleOpenMessages = () => {
        if (
            user?.role ===
            "SERVICE_PROVIDER_INDIVIDUAL"
        ) {
            navigate(
                "/provider/messages-individual"
            );
            return;
        }

        navigate("/provider/messages");
    };

    const loadUnreadChatCount = async () => {
        try {
            const token =
                localStorage.getItem("token");

            const authId =
                localStorage.getItem("authId");

            if (!token || !authId) {
                return [];
            }

            const res =
                await getMyChatRooms(
                    token,
                    authId
                );

            const rooms =
                res.data || [];

            const totalUnread =
                rooms.reduce(
                    (sum, room) =>
                        sum +
                        (room.unreadCount || 0),
                    0
                );

            setUnreadChatCount(
                totalUnread
            );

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

    const handleNavigateAccount = (path) => {
        setAccountMenuOpen(false);
        navigate(path);
    };

    return (
        <header className="h-16 px-8 bg-[#F5EFEB]/90 border-b border-[#C8D9E6] sticky top-0 z-30 backdrop-blur flex items-center justify-between">
            <div>
                <p className="text-[12px] font-semibold text-[#567C8D]">
                    Provider Center
                </p>
            </div>

            <div className="flex items-center gap-1">
                {/* CHAT */}
                <button
                    type="button"
                    onClick={
                        handleOpenMessages
                    }
                    className="relative w-10 h-10 rounded-xl hover:bg-white/60 flex items-center justify-center transition"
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

                {/* NOTIFICATION */}
                <NotificationBell
                    ordersPath={
                        user?.role === "SERVICE_PROVIDER_INDIVIDUAL"
                            ? "/provider/order-individual"
                            : "/provider/order-organization"
                    }
                    leavePath="/provider/leave-requests"
                    complaintPath="/provider/complaints"
                    walletPath="/provider/wallet"
                />

                {/* ACCOUNT */}
                <div
                    ref={
                        accountMenuRef
                    }
                    className="relative ml-1"
                >
                    <button
                        type="button"
                        onClick={() =>
                            setAccountMenuOpen(
                                (prev) =>
                                    !prev
                            )
                        }
                        aria-expanded={
                            accountMenuOpen
                        }
                        className={`
                            flex items-center gap-3 px-3 py-2 rounded-xl
                            transition-all cursor-pointer
                            ${accountMenuOpen
                                ? "bg-white shadow-sm"
                                : "hover:bg-white hover:shadow-sm"
                            }
                        `}
                    >
                        <div className="w-10 h-10 rounded-full bg-[#C8D9E6] flex items-center justify-center shrink-0 overflow-hidden">
                            {avatarUrl ? (
                                <img
                                    src={
                                        avatarUrl
                                    }
                                    alt="Avatar"
                                    className="w-full h-full object-cover"
                                />
                            ) : (
                                <UserRound
                                    size={
                                        20
                                    }
                                    className="text-[#2F4156]"
                                />
                            )}
                        </div>

                        <div className="text-left hidden sm:block min-w-[115px]">
                            <div className="text-[14px] font-bold text-[#2F4156] truncate">
                                {
                                    userName
                                }
                            </div>

                            <div className="text-[11px] text-[#567C8D]">
                                Nhà cung cấp
                            </div>
                        </div>

                        <ChevronDown
                            size={15}
                            className={`
                                text-[#567C8D] hidden sm:block
                                transition-transform duration-200
                                ${accountMenuOpen
                                    ? "rotate-180"
                                    : ""
                                }
                            `}
                        />
                    </button>

                    {/* DROPDOWN */}
                    {accountMenuOpen && (
                        <div className="absolute right-0 top-[calc(100%+6px)] w-full bg-[#FBFDFE] rounded-xl border border-[#D7E4EA] shadow-[0_10px_24px_rgba(47,65,86,0.14)] p-1.5 z-50">
                            {/* HỒ SƠ */}
                            <button
                                type="button"
                                onClick={() =>
                                    handleNavigateAccount(
                                        "/provider/profile"
                                    )
                                }
                                className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-left hover:bg-[#EEF5F7] transition"
                            >
                                <div className="w-7 h-7 rounded-lg bg-[#E6F0F4] flex items-center justify-center shrink-0">
                                    <UserRound
                                        size={
                                            15
                                        }
                                        className="text-[#4F7A8C]"
                                    />
                                </div>

                                <span className="text-[12px] font-semibold text-[#2F4156]">
                                    Hồ sơ
                                </span>
                            </button>

                            {providerType ===
                                "ORGANIZATION" && (
                                    <>
                                        <div className="h-px bg-[#E8EFF2] mx-2" />

                                        {/* LỊCH HOẠT ĐỘNG */}
                                        <button
                                            type="button"
                                            onClick={() =>
                                                handleNavigateAccount(
                                                    "/provider/working-hours"
                                                )
                                            }
                                            className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-left hover:bg-[#EEF5F7] transition"
                                        >
                                            <div className="w-7 h-7 rounded-lg bg-[#E6F0F4] flex items-center justify-center shrink-0">
                                                <CalendarClock
                                                    size={
                                                        15
                                                    }
                                                    className="text-[#4F7A8C]"
                                                />
                                            </div>

                                            <span className="text-[12px] font-semibold text-[#2F4156]">
                                                Lịch hoạt động
                                            </span>
                                        </button>
                                    </>
                                )}
                        </div>
                    )}
                </div>
            </div>
        </header>
    );
}
