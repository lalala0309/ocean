import { parseApiTimestamp } from "../../utils/dateTime";

import {
    useEffect,
    useMemo,
    useState,
} from "react";

import {
    Phone,
    PhoneOff,
    UserRound,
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

const IncomingCallModal = ({
    incomingCall,
    remoteUser,
    remoteUserLoading,
    acceptCall,
    rejectCall,
    callError,
    connectionState,
}) => {
    const [
        accepting,
        setAccepting,
    ] = useState(false);

    const [
        rejecting,
        setRejecting,
    ] = useState(false);

    const [
        remainingSeconds,
        setRemainingSeconds,
    ] = useState(30);

    useEffect(() => {
        if (
            !incomingCall
                ?.ringExpiresAt
        ) {
            setRemainingSeconds(30);

            return undefined;
        }

        const updateRemaining =
            () => {
                const expiresAt =
                    parseApiTimestamp(
                        incomingCall.ringExpiresAt
                    );

                // Không hiển thị NaN khi thời hạn từ API không hợp lệ.
                if (!Number.isFinite(expiresAt)) {
                    setRemainingSeconds(0);
                    return;
                }

                const remaining =
                    Math.ceil(
                        (
                            expiresAt
                            - Date.now()
                        ) / 1000
                    );

                setRemainingSeconds(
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
        incomingCall,
    ]);

    const displayName =
        useMemo(
            () => {
                return (
                    remoteUser?.fullName
                    || remoteUser?.name
                    || remoteUser?.displayName
                    || (
                        incomingCall?.callerId
                            ? `Người dùng #${incomingCall.callerId}`
                            : "Người gọi"
                    )
                );
            },
            [
                remoteUser,
                incomingCall,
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

    if (!incomingCall) {
        return null;
    }

    const handleAccept =
        async () => {
            if (
                accepting
                || rejecting
            ) {
                return;
            }

            try {
                setAccepting(true);

                await acceptCall();
            } finally {
                setAccepting(false);
            }
        };

    const handleReject =
        async () => {
            if (
                accepting
                || rejecting
            ) {
                return;
            }

            try {
                setRejecting(true);

                await rejectCall();
            } finally {
                setRejecting(false);
            }
        };

    return (
        <div className="
            fixed inset-0 z-[9999]
            flex items-center justify-center
            bg-black/60 p-4
            backdrop-blur-sm
        ">
            <div className="
                w-full max-w-sm
                rounded-3xl bg-white
                p-6 text-center
                shadow-2xl
            ">
                {avatarUrl ? (
                    <img
                        src={avatarUrl}
                        alt={displayName}
                        className="
                            mx-auto h-24 w-24
                            rounded-full
                            border-4 border-green-100
                            object-cover shadow-md
                        "
                    />
                ) : (
                    <div className="
                        mx-auto flex
                        h-24 w-24
                        animate-pulse
                        items-center justify-center
                        rounded-full
                        border-4 border-green-100
                        bg-green-50
                        text-2xl font-bold
                        text-green-700
                    ">
                        {initials || (
                            <UserRound
                                size={34}
                            />
                        )}
                    </div>
                )}

                <p className="
                    mt-4 text-xs
                    font-bold uppercase
                    tracking-[0.16em]
                    text-green-600
                ">
                    Cuộc gọi đến
                </p>

                <h2 className="
                    mt-1 text-xl
                    font-bold text-slate-900
                ">
                    {remoteUserLoading
                        ? "Đang tải thông tin..."
                        : displayName}
                </h2>

                <p className="
                    mt-1 text-sm
                    text-slate-500
                ">
                    Đơn #{incomingCall.bookingId}
                </p>

                <p className="
                    mt-2 text-xs
                    text-slate-400
                ">
                    Còn {remainingSeconds} giây
                </p>

                {connectionState
                    === "PREPARING"
                    && (
                        <p className="
                        mt-3 rounded-lg
                        bg-blue-50
                        px-3 py-2
                        text-xs font-medium
                        text-blue-600
                    ">
                            Đang chuẩn bị microphone...
                        </p>
                    )}

                {callError && (
                    <p className="
                        mt-3 rounded-xl
                        bg-red-50
                        px-3 py-2
                        text-xs text-red-600
                    ">
                        {callError}
                    </p>
                )}

                <div className="
                    mt-7 flex
                    items-start justify-center
                    gap-12
                ">
                    <div className="
                        flex flex-col
                        items-center
                    ">
                        <button
                            type="button"
                            onClick={
                                handleReject
                            }
                            disabled={
                                accepting
                                || rejecting
                            }
                            className="
                                flex h-16 w-16
                                items-center justify-center
                                rounded-full
                                bg-red-600
                                text-white
                                shadow-lg
                                transition
                                hover:bg-red-700
                                disabled:cursor-not-allowed
                                disabled:opacity-50
                            "
                            title="Từ chối"
                        >
                            <PhoneOff
                                size={25}
                            />
                        </button>

                        <span className="
                            mt-2 text-xs
                            font-semibold
                            text-slate-500
                        ">
                            {rejecting
                                ? "Đang từ chối"
                                : "Từ chối"}
                        </span>
                    </div>

                    <div className="
                        flex flex-col
                        items-center
                    ">
                        <button
                            type="button"
                            onClick={
                                handleAccept
                            }
                            disabled={
                                accepting
                                || rejecting
                            }
                            className="
                                flex h-16 w-16
                                items-center justify-center
                                rounded-full
                                bg-green-600
                                text-white
                                shadow-lg
                                transition
                                hover:bg-green-700
                                disabled:cursor-not-allowed
                                disabled:opacity-50
                            "
                            title="Nhận cuộc gọi"
                        >
                            <Phone
                                size={25}
                            />
                        </button>

                        <span className="
                            mt-2 text-xs
                            font-semibold
                            text-slate-500
                        ">
                            {accepting
                                ? "Đang nhận"
                                : "Nhận"}
                        </span>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default IncomingCallModal;
