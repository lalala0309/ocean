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
    fullWidth?: boolean;
    primary?: boolean;
    showUnavailable?: boolean;
};

type AccessResult = BookingCallAccess | { participant: false };

export default function BookingCallButton({
    bookingId,
    bookingStatus,
    disabled = false,
    focused = true,
    fullWidth = false,
    showUnavailable = false,
}: Props) {
    const call = useCall();
    const [access, setAccess] = useState<AccessResult | null>(null);
    const [loading, setLoading] = useState(true);
    const [calling, setCalling] = useState(false);
    const callLock = useRef(false);

    // Giữ nguyên cơ chế kiểm tra quyền gọi của bản đã kiểm thử.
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

    const canCreateCall =
        access?.participant === true &&
        "canCreateCall" in access &&
        access.canCreateCall === true;

    // Chỉ giữ chỗ cho nút bị vô hiệu hóa khi màn hình yêu cầu.
    if (!showUnavailable && (
        access?.participant === false ||
        (!loading && access && !canCreateCall)
    )) {
        return null;
    }

    const blocked =
        disabled ||
        !focused ||
        loading ||
        calling ||
        !call?.connected ||
        Boolean(call?.current) ||
        Boolean(call?.busy) ||
        !canCreateCall;

    useEffect(() => {
        console.log("[BOOKING CALL ACCESS]", {
            bookingId,
            bookingStatus,
            disabled,
            focused,
            loading,
            calling,
            connected: call?.connected,
            currentCall: call?.current?.callSessionId,
            busy: call?.busy,
            access,
            canCreateCall,
            blocked,
        });
    }, [
        bookingId,
        bookingStatus,
        disabled,
        focused,
        loading,
        calling,
        call?.connected,
        call?.current,
        call?.busy,
        access,
        canCreateCall,
        blocked,
    ]);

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

    // Đồng bộ chiều cao, màu sắc và khoảng cách với nút nhắn tin.
    const color = blocked ? "#9CA3AF" : "#059669";

    return (
        <Pressable
            disabled={blocked}
            onPress={() => void handleCall()}
            accessibilityRole="button"
            accessibilityLabel="Gọi điện theo đơn đặt"
            accessibilityState={{ disabled: blocked, busy: loading || calling }}
            className="flex-row items-center justify-center gap-1.5 rounded-lg border px-2"
            style={{
                height: 40,
                minHeight: 40,
                maxHeight: 40,
                paddingVertical: 0,
                width: fullWidth ? "100%" : undefined,
                borderColor: "#A7F3D0",
                backgroundColor: blocked ? "#F3F4F6" : "#FFFFFF",
                opacity: blocked ? 0.45 : 1,
            }}
        >
            {loading || calling ? (
                <ActivityIndicator size="small" color={color} />
            ) : (
                <Phone size={15} color={color} />
            )}
            <Text className="text-[11px] font-bold" style={{ color }}>
                {calling ? "Đang gọi" : "Gọi điện"}
            </Text>
        </Pressable>
    );
}
