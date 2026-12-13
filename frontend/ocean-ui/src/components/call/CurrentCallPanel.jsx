import { parseApiTimestamp } from "../../utils/dateTime";

import {
    useEffect,
    useMemo,
    useState,
} from "react";

import {
    Mic,
    MicOff,
    Phone,
    PhoneOff,
    UserRound,
    Volume2,
} from "lucide-react";

import { API_BASE_URL } from "../../api/apiClient";

const resolveAvatarUrl = (
    avatarUrl
) => {
    if (!avatarUrl) {
        return null;
    }

    if (
        avatarUrl.startsWith("http://")
        || avatarUrl.startsWith("https://")
        || avatarUrl.startsWith("data:")
        || avatarUrl.startsWith("blob:")
    ) {
        return avatarUrl;
    }

    const normalizedPath =
        avatarUrl.startsWith("/")
            ? avatarUrl
            : `/${avatarUrl}`;

    return `${API_BASE_URL}${normalizedPath}`;
};

const CurrentCallPanel = ({
    outgoingCall,
    activeCall,

    remoteUser,
    remoteUserLoading,

    cancelCall,
    endCall,
    toggleMute,
    playRemoteAudio,

    callError,
    callActionLoading,
    isMuted,
    connectionState,
    audioBlocked,
}) => {
    const call =
        activeCall
        || outgoingCall;

    const callStatus =
        String(
            call?.status
            || (
                activeCall
                    ? "ACCEPTED"
                    : outgoingCall
                        ? "RINGING"
                        : ""
            )
        ).toUpperCase();

    const isRinging =
        callStatus === "RINGING";

    const isAccepted =
        callStatus === "ACCEPTED";
    const [
        duration,
        setDuration,
    ] = useState(0);

    const [
        ringRemaining,
        setRingRemaining,
    ] = useState(30);

    const [
        ending,
        setEnding,
    ] = useState(false);

    useEffect(() => {
        if (
            !activeCall
                ?.acceptedAt
        ) {
            setDuration(0);

            return undefined;
        }

        const updateDuration =
            () => {
                const acceptedAt =
                    parseApiTimestamp(
                        activeCall.acceptedAt
                    );

                // Không tính thời lượng khi timestamp không hợp lệ.
                if (!Number.isFinite(acceptedAt)) {
                    setDuration(0);
                    return;
                }

                const seconds =
                    Math.floor(
                        (
                            Date.now()
                            - acceptedAt
                        ) / 1000
                    );

                setDuration(
                    Math.max(
                        seconds,
                        0
                    )
                );
            };

        updateDuration();

        const intervalId =
            window.setInterval(
                updateDuration,
                1000
            );

        return () => {
            window.clearInterval(
                intervalId
            );
        };
    }, [
        activeCall,
    ]);

    useEffect(() => {
        if (
            !outgoingCall
                ?.ringExpiresAt
        ) {
            setRingRemaining(30);

            return undefined;
        }

        const updateRemaining =
            () => {
                const expiresAt =
                    parseApiTimestamp(
                        outgoingCall.ringExpiresAt
                    );

                // Không hiển thị NaN khi thời hạn từ API không hợp lệ.
                if (!Number.isFinite(expiresAt)) {
                    setRingRemaining(0);
                    return;
                }

                const remaining =
                    Math.ceil(
                        (
                            expiresAt
                            - Date.now()
                        ) / 1000
                    );

                setRingRemaining(
                    Math.max(
                        remaining,
                        0
                    )
                );
            };

        updateRemaining();

        const intervalId =
            window.setInterval(
                updateRemaining,
                1000
            );

        return () => {
            window.clearInterval(
                intervalId
            );
        };
    }, [
        outgoingCall,
    ]);

    const remoteUserId =
        useMemo(
            () => {
                if (!call) {
                    return null;
                }

                const currentUserId =
                    Number(
                        localStorage.getItem(
                            "authId"
                        )
                    );

                return Number(
                    call.callerId
                ) === currentUserId
                    ? call.receiverId
                    : call.callerId;
            },
            [
                call,
            ]
        );

    const displayName =
        useMemo(
            () => {
                return (
                    remoteUser?.fullName
                    || remoteUser?.name
                    || remoteUser?.displayName
                    || (
                        remoteUserId
                            ? `Người dùng #${remoteUserId}`
                            : "Người dùng"
                    )
                );
            },
            [
                remoteUser,
                remoteUserId,
            ]
        );

    const initials =
        useMemo(
            () => {
                return displayName
                    .trim()
                    .split(/\s+/)
                    .filter(Boolean)
                    .slice(-2)
                    .map(
                        (part) =>
                            part
                                .charAt(0)
                                .toUpperCase()
                    )
                    .join("");
            },
            [
                displayName,
            ]
        );

    const avatarUrl =
        resolveAvatarUrl(
            remoteUser?.avatarUrl
        );

    if (!call) {
        return null;
    }

    const minutes =
        String(
            Math.floor(
                duration / 60
            )
        ).padStart(
            2,
            "0"
        );

    const seconds =
        String(
            duration % 60
        ).padStart(
            2,
            "0"
        );

    const connectionText = {
        IDLE:
            "Đang thiết lập âm thanh",

        PREPARING:
            "Đang chuẩn bị microphone",

        CONNECTING:
            "Đang kết nối âm thanh",

        NEW:
            "Đang kết nối âm thanh",

        CHECKING:
            "Đang kiểm tra kết nối",

        CONNECTED:
            "Âm thanh đã kết nối",

        DISCONNECTED:
            "Âm thanh bị gián đoạn",

        FAILED:
            "Kết nối âm thanh thất bại",

        CLOSED:
            "Kết nối âm thanh đã đóng",
    }[connectionState]
        || "Đang thiết lập âm thanh";

    const handleEnd =
        async () => {
            if (
                ending
                || callActionLoading
            ) {
                return;
            }

            if (!call?.callSessionId) {
                console.error(
                    "[CALL PANEL] Thiếu callSessionId:",
                    call
                );

                return;
            }

            try {
                setEnding(true);

                console.log(
                    "[CALL PANEL] Thao tác tắt:",
                    {
                        callSessionId:
                            call.callSessionId,

                        status:
                            callStatus,

                        hasOutgoingCall:
                            Boolean(
                                outgoingCall
                            ),

                        hasActiveCall:
                            Boolean(
                                activeCall
                            ),
                    }
                );

                if (isRinging) {
                    await Promise.resolve(
                        cancelCall()
                    );

                    return;
                }

                if (isAccepted) {
                    await Promise.resolve(
                        endCall()
                    );

                    return;
                }

                throw new Error(
                    `Không thể tắt cuộc gọi ở trạng thái ${callStatus
                    || "không xác định"
                    }`
                );
            } catch (error) {
                console.error(
                    "[CALL PANEL] Tắt cuộc gọi thất bại:",
                    error
                );
            } finally {
                setEnding(false);
            }
        };

    return (
        <div
            style={{ backgroundColor: "#CBD9E6" }}
            className="
                fixed bottom-5 right-5
                z-[9998] w-80
                rounded-3xl
                p-5 text-[#1A252C]
                shadow-2xl border border-[#A2B7CA]
            "
        >
            <div className="
                flex items-center
                gap-3
            ">
                {avatarUrl ? (
                    <img
                        src={avatarUrl}
                        alt={displayName}
                        style={{ borderColor: "#2C3E46" }}
                        className="
                            h-12 w-12
                            shrink-0 rounded-full
                            border-2
                            object-cover
                        "
                    />
                ) : (
                    <div
                        style={{ backgroundColor: "#2C3E46" }}
                        className="
                            flex h-12 w-12
                            shrink-0
                            items-center justify-center
                            rounded-full
                            text-sm font-bold text-white
                        "
                    >
                        {initials || (
                            <UserRound
                                size={21}
                            />
                        )}
                    </div>
                )}

                <div className="
                    min-w-0 flex-1
                ">
                    <p className="
                        truncate text-sm
                        font-bold text-[#1A252C]
                    ">
                        {remoteUserLoading
                            ? "Đang tải thông tin..."
                            : displayName}
                    </p>

                    <p className="
                        mt-0.5 text-xs
                        text-[#2C3E46]/80
                    ">
                        Đơn #{call.bookingId}
                    </p>
                </div>

                <div
                    style={{ backgroundColor: "#2C3E46" }}
                    className="
                        flex h-9 w-9
                        shrink-0
                        items-center justify-center
                        rounded-full
                        text-white
                    "
                >
                    <Phone size={17} />
                </div>
            </div>

            {activeCall ? (
                <>
                    <p className="
                        mt-5 text-center
                        font-mono text-2xl font-bold
                        text-[#1A252C]
                    ">
                        {minutes}:{seconds}
                    </p>

                    <p className="
                        mt-1 text-center
                        text-[11px]
                        text-[#2C3E46]/80
                    ">
                        {connectionText}
                    </p>
                </>
            ) : (
                <>
                    <p className="
                        mt-5 text-center
                        text-sm font-semibold
                        text-[#1A252C]
                    ">
                        Đang gọi...
                    </p>

                    <p className="
                        mt-1 text-center
                        text-xs text-[#2C3E46]/70
                    ">
                        Còn {ringRemaining} giây
                    </p>
                </>
            )}

            {callError && (
                <p className="
                    mt-3 rounded-xl
                    bg-red-500/20
                    px-3 py-2
                    text-center text-xs
                    text-red-900 font-medium
                ">
                    {callError}
                </p>
            )}

            {audioBlocked
                && activeCall
                && (
                    <button
                        type="button"
                        onClick={
                            playRemoteAudio
                        }
                        style={{ backgroundColor: "#2C3E46" }}
                        className="
                        mt-4 flex w-full
                        items-center justify-center
                        gap-2 rounded-xl
                        py-2.5
                        text-sm font-bold text-white
                        transition
                        hover:opacity-90
                    "
                    >
                        <Volume2 size={17} />

                        Bật âm thanh
                    </button>
                )}

            {activeCall && (
                <div className="
                    mt-4 grid
                    grid-cols-2 gap-3
                ">
                    <button
                        type="button"
                        onClick={
                            toggleMute
                        }
                        disabled={
                            ending
                            || callActionLoading
                        }
                        style={!isMuted ? { backgroundColor: "#2C3E46" } : undefined}
                        className={`
                            flex items-center
                            justify-center gap-2
                            rounded-xl py-2.5
                            text-sm font-bold
                            transition
                            ${isMuted
                                ? "bg-amber-600 hover:bg-amber-700 text-white"
                                : "text-white hover:opacity-90"
                            }
                        `}
                    >
                        {isMuted ? (
                            <MicOff
                                size={17}
                            />
                        ) : (
                            <Mic
                                size={17}
                            />
                        )}

                        {isMuted
                            ? "Bật mic"
                            : "Tắt mic"}
                    </button>

                    <button
                        type="button"
                        onClick={
                            handleEnd
                        }
                        disabled={
                            ending
                            || callActionLoading
                        }
                        className="
                            flex items-center
                            justify-center gap-2
                            rounded-xl
                            bg-red-600 py-2.5
                            text-sm font-bold text-white
                            transition
                            hover:bg-red-700
                            disabled:cursor-not-allowed
                            disabled:opacity-50
                        "
                    >
                        <PhoneOff
                            size={17}
                        />

                        {ending || callActionLoading
                            ? "Đang kết thúc..."
                            : "Kết thúc"}
                    </button>
                </div>
            )}

            {outgoingCall && (
                <button
                    type="button"
                    onClick={
                        handleEnd
                    }
                    disabled={
                        ending
                        || callActionLoading
                    }
                    className="
                        mt-4 flex w-full
                        items-center justify-center
                        gap-2 rounded-xl
                        bg-red-600 py-2.5
                        text-sm font-bold text-white
                        transition
                        hover:bg-red-700
                        disabled:cursor-not-allowed
                        disabled:opacity-50
                    "
                >
                    <PhoneOff size={17} />

                    {ending || callActionLoading
                        ? "Đang hủy..."
                        : "Hủy cuộc gọi"}
                </button>
            )}
        </div>
    );
};

export default CurrentCallPanel;
