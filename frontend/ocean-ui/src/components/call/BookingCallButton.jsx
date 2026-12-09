import {
    useCallback,
    useEffect,
    useState,
} from "react";

import {
    LoaderCircle,
    Phone,
} from "lucide-react";

import {
    createCallSession,
} from "../../api/CallApi";

import {
    getBookingCallAccess,
} from "../../api/BookingApi";

import {
    connectCallSocket,
} from "../../api/CallSocket";

import {
    useCall,
} from "../../context/CallContext";

const BookingCallButton = ({
    bookingId,
    bookingStatus,
    compact = false,
    fullWidth = false,
    className = "",
}) => {
    const {
        registerOutgoingCall,
        activeCall,
        outgoingCall,
    } = useCall();

    const [callAccess, setCallAccess] = useState(null);
    const [loading, setLoading] = useState(true);
    const [calling, setCalling] = useState(false);
    const [error, setError] = useState("");

    const loadCallAccess = useCallback(async () => {
        try {
            setLoading(true);
            setError("");

            const data = await getBookingCallAccess(
                bookingId
            );

            setCallAccess(data);

        } catch (requestError) {
            if (requestError?.response?.status === 403) {
                setCallAccess({
                    participant: false,
                    canCreateCall: false,
                });

                return;
            }

            setCallAccess(null);

            setError(
                requestError?.response?.data?.message ||
                "Không thể kiểm tra quyền gọi"
            );

        } finally {
            setLoading(false);
        }
    }, [bookingId]);

    useEffect(() => {
        if (bookingId) {
            loadCallAccess();
        }
    }, [
        bookingId,
        bookingStatus,
        loadCallAccess,
    ]);

    if (
        !loading &&
        callAccess &&
        !callAccess.participant
    ) {
        return null;
    }

    const hasAnotherCall = Boolean(
        activeCall || outgoingCall
    );

    const disabled =
        loading ||
        calling ||
        hasAnotherCall ||
        !callAccess?.canCreateCall;

    const handleCall = async () => {
        if (disabled) return;

        try {
            setCalling(true);
            setError("");

            await connectCallSocket();

            const session = await createCallSession(
                bookingId,
                "AUDIO"
            );

            registerOutgoingCall(session);

        } catch (requestError) {
            setError(
                requestError?.response?.data?.message ||
                requestError?.message ||
                "Không thể gọi"
            );

        } finally {
            setCalling(false);
        }
    };

    return (
        <div
            className={`
                ${fullWidth ? "relative w-full min-w-0" : ""}
                ${className}
            `}
        >
            <button
                type="button"
                onClick={handleCall}
                disabled={disabled}
                title={error || undefined}
                className={`
                    inline-flex items-center
                    justify-center gap-1.5
                    rounded-lg font-bold
                    transition-colors

                    ${fullWidth
                        ? "h-10 min-h-10 max-h-10 w-full border border-emerald-200 px-3 text-[11px]"
                        : compact
                            ? "h-7 px-2.5 text-[10px]"
                            : "h-9 px-4 text-xs"
                    }

                    ${disabled
                        ? "cursor-not-allowed bg-gray-100 text-gray-400"
                        : "bg-white text-emerald-600 hover:bg-emerald-50"
                    }
                `}
            >
                {loading || calling ? (
                    <LoaderCircle
                        size={15}
                        className="shrink-0 animate-spin"
                    />
                ) : (
                    <Phone
                        size={15}
                        className="shrink-0"
                    />
                )}

                <span className="whitespace-nowrap">
                    {calling ? "Đang gọi..." : "Gọi"}
                </span>
            </button>

            {error && (
                <p
                    role="alert"
                    className={`
                        text-[10px] text-red-600
                        ${fullWidth
                            ? "absolute bottom-full left-0 z-20 mb-1 w-full rounded-md border border-red-100 bg-white p-2 shadow-sm"
                            : "mt-1"
                        }
                    `}
                >
                    {error}
                </p>
            )}
        </div>
    );
};

export default BookingCallButton;