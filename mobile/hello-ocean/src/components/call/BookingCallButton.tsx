import {
    LoaderCircle,
    Phone,
} from "lucide-react-native";

import {
    useCallback,
    useEffect,
    useState,
} from "react";

import {
    ActivityIndicator,
    Pressable,
    Text,
    View,
} from "react-native";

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
} from "../../contexts/CallContext";

type Props = {
    bookingId: number;

    bookingStatus?: string;

    compact?: boolean;

    className?: string;
};

type CallAccess = {
    participant?: boolean;

    canCreateCall?: boolean;
};

export default function BookingCallButton({
    bookingId,
    bookingStatus,
    compact = false,
    className = "",
}: Props) {
    const {
        registerOutgoingCall,
        activeCall,
        outgoingCall,
    } = useCall();

    const [
        callAccess,
        setCallAccess,
    ] =
        useState<
            CallAccess | null
        >(null);

    const [
        loading,
        setLoading,
    ] =
        useState(true);

    const [
        calling,
        setCalling,
    ] =
        useState(false);

    const [
        error,
        setError,
    ] =
        useState("");

    const loadCallAccess =
        useCallback(
            async () => {
                try {
                    setLoading(
                        true,
                    );

                    setError(
                        "",
                    );

                    const data =
                        await getBookingCallAccess(
                            bookingId,
                        );

                    setCallAccess(
                        data,
                    );
                } catch (
                    requestError:
                        any
                ) {
                    if (
                        requestError
                            ?.response
                            ?.status ===
                        403
                    ) {
                        setCallAccess(
                            {
                                participant:
                                    false,

                                canCreateCall:
                                    false,
                            },
                        );

                        return;
                    }

                    setError(
                        requestError
                            ?.response
                            ?.data
                            ?.message ||
                            "Không thể kiểm tra quyền gọi",
                    );
                } finally {
                    setLoading(
                        false,
                    );
                }
            },
            [
                bookingId,
            ],
        );

    useEffect(() => {
        if (
            bookingId
        ) {
            void loadCallAccess();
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

    const handleCall =
        async () => {
            try {
                setCalling(
                    true,
                );

                setError(
                    "",
                );

                await connectCallSocket();

                const session =
                    await createCallSession(
                        bookingId,
                        "AUDIO",
                    );

                registerOutgoingCall(
                    session,
                );
            } catch (
                requestError:
                    any
            ) {
                console.error(
                    "CREATE CALL ERROR:",
                    requestError,
                );

                setError(
                    requestError
                        ?.response
                        ?.data
                        ?.message ||
                        requestError
                            ?.message ||
                        "Không thể gọi",
                );
            } finally {
                setCalling(
                    false,
                );
            }
        };

    const hasAnotherCall =
        Boolean(
            activeCall ||
            outgoingCall,
        );

    const disabled =
        loading ||
        calling ||
        hasAnotherCall ||
        !callAccess
            ?.canCreateCall;

    return (
        <View
            className={
                className
            }
        >
            <Pressable
                onPress={() =>
                    void handleCall()
                }
                disabled={
                    disabled
                }
                className={`flex-row items-center justify-center rounded-xl ${
                    compact
                        ? "h-9 px-3"
                        : "h-11 px-4"
                } ${
                    disabled
                        ? "bg-slate-200"
                        : "bg-[#2F416D]"
                }`}
            >
                {loading ||
                calling ? (
                    <ActivityIndicator
                        size="small"
                        color={
                            disabled
                                ? "#64748B"
                                : "#FFFFFF"
                        }
                    />
                ) : (
                    <Phone
                        size={
                            compact
                                ? 14
                                : 16
                        }
                        color={
                            disabled
                                ? "#64748B"
                                : "#FFFFFF"
                        }
                    />
                )}

                <Text
                    className={`ml-1.5 font-bold ${
                        compact
                            ? "text-[10px]"
                            : "text-xs"
                    } ${
                        disabled
                            ? "text-slate-500"
                            : "text-white"
                    }`}
                >
                    {calling
                        ? "Đang gọi"
                        : "Gọi"}
                </Text>
            </Pressable>

            {!!error && (
                <Text className="mt-1 text-[9px] text-red-600">
                    {error}
                </Text>
            )}
        </View>
    );
}