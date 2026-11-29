import { useEffect, useRef, useState } from "react";
import {
    ActivityIndicator,
    Alert,
    Pressable,
    Text,
} from "react-native";
import { Phone } from "lucide-react-native";

import {
    getBookingCallAccess,
    type BookingCallAccess,
} from "../../api/BookingApi";
import { useCall } from "../../contexts/CallContext";

type Props = {
    bookingId: number;
    bookingStatus: string;
    disabled?: boolean;
    focused?: boolean;
};

type AccessResult = BookingCallAccess | { participant: false };

export default function BookingCallButton({
    bookingId,
    bookingStatus,
    disabled = false,
    focused = true,
}: Props) {
    const call = useCall();
    const [access, setAccess] = useState<AccessResult | null>(null);
    const [loading, setLoading] = useState(true);
    const [calling, setCalling] = useState(false);
    const callLock = useRef(false);

    useEffect(() => {
        if (!focused) return;

        let active = true;
        let running = false;
        setAccess(null);
        setLoading(true);

        const loadAccess = async () => {
            if (!active || running) return;
            running = true;

            try {
                const data = await getBookingCallAccess(bookingId);

                if (!active) return;

                if (
                    Number(data?.bookingId) !== bookingId ||
                    typeof data.participant !== "boolean" ||
                    typeof data.canCreateCall !== "boolean"
                ) {
                    throw new Error("Dữ liệu quyền gọi không hợp lệ.");
                }

                setAccess(data);
            } catch (error: any) {
                if (active) {
                    setAccess(
                        error?.response?.status === 403
                            ? { participant: false }
                            : null,
                    );
                }
            } finally {
                running = false;
                if (active) setLoading(false);
            }
        };

        void loadAccess();
        const timer = setInterval(loadAccess, 15000);

        return () => {
            active = false;
            clearInterval(timer);
        };
    }, [bookingId, bookingStatus, focused]);

    if (access?.participant === false) return null;

    const canCreateCall =
        access?.participant === true &&
        "canCreateCall" in access &&
        access.canCreateCall === true;

    if (!loading && access && !canCreateCall) return null;

    const blocked =
        disabled ||
        !focused ||
        loading ||
        calling ||
        !call?.connected ||
        Boolean(call?.current) ||
        Boolean(call?.busy) ||
        !canCreateCall;

    const handleCall = async () => {
        if (!call || blocked || callLock.current) return;
        callLock.current = true;
        setCalling(true);

        try {
            await call.startCall(bookingId);
        } catch (error: any) {
            Alert.alert(
                "Không thể gọi",
                error?.response?.data?.message ||
                    error?.message ||
                    "Vui lòng thử lại.",
            );
        } finally {
            callLock.current = false;
            setCalling(false);
        }
    };

    return (
        <Pressable
            disabled={blocked}
            onPress={() => void handleCall()}
            accessibilityRole="button"
            accessibilityLabel="Gọi điện theo đơn đặt"
            className={`flex-row items-center gap-1 rounded-md border border-[#CBD9E6] px-3 py-2 ${
                blocked ? "opacity-40" : ""
            }`}
        >
            {loading || calling ? (
                <ActivityIndicator size="small" color="#15803D" />
            ) : (
                <Phone size={15} color="#15803D" />
            )}
            <Text className="text-[12px] text-emerald-700">Gọi</Text>
        </Pressable>
    );
}
