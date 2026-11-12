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
    className = "",
}) => {
    const {
        registerOutgoingCall,
        activeCall,
        outgoingCall,
    } = useCall();

    const [
        callAccess,
        setCallAccess,
    ] = useState(null);

    const [
        loading,
        setLoading,
    ] = useState(true);

    const [
        calling,
        setCalling,
    ] = useState(false);

    const [
        error,
        setError,
    ] = useState("");

    const loadCallAccess =
        useCallback(async () => {
            try {
                setLoading(true);
                setError("");

                const data =
                    await getBookingCallAccess(
                        bookingId
                    );

                setCallAccess(data);
            } catch (
                requestError
            ) {
                if (
                    requestError
                        ?.response
                        ?.status === 403
                ) {
                    setCallAccess({
                        participant: false,
                        canCreateCall: false,
                    });

                    return;
                }

                setError(
                    requestError
                        ?.response
                        ?.data
                        ?.message
                    || "Không thể kiểm tra quyền gọi"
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

    if ( !loading && callAccess && !callAccess.participant) {
        return null;
    }

    const handleCall =
        async () => {
            try {
                setCalling(true);
                setError("");

                await connectCallSocket();

                const session =
                    await createCallSession(
                        bookingId,
                        "AUDIO"
                    );

                registerOutgoingCall(
                    session
                );
            } catch (
                requestError
            ) {
                setError(
                    requestError
                        ?.response
                        ?.data
                        ?.message
                    || requestError
                        ?.message
                    || "Không thể gọi"
                );
            } finally {
                setCalling(false);
            }
        };

    const hasAnotherCall =
        Boolean(
            activeCall
            || outgoingCall
        );

    const disabled = loading || calling || hasAnotherCall || !callAccess ?.canCreateCall;

    return (
        <div className={className}>
           <button
                type="button"
                onClick={handleCall}
                disabled={disabled}
                className={`inline-flex items-center justify-center gap-1.5
                    rounded-lg font-bold transition-colors
                    ${
                        compact
                            ? "h-7 px-2.5 text-[10px]"
                            : "h-9 px-4 text-xs"
                    }
                    ${
                        disabled
                            ? "cursor-not-allowed bg-gray-100 text-gray-400"
                            : "bg-white text-emerald-600 hover:bg-emerald-50"
                    }
                `}
            >
                {loading || calling ? (
                    <LoaderCircle
                        size={14}
                        className="animate-spin"
                    />
                ) : (
                    <Phone size={14} />
                )}

                {calling ? "Đang gọi" : "Gọi"}
            </button>

            {error && (
                <p className="mt-1 text-[10px] text-red-600">
                    {error}
                </p>
            )}
        </div>
    );
};

export default BookingCallButton;