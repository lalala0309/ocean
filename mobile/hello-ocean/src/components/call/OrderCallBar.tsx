import { useEffect, useState } from "react";
import { Pressable, Text, View } from "react-native";
import { History } from "lucide-react-native";
import { useIsFocused } from "@react-navigation/native";

import { getBookingCallAccess } from "../../api/BookingApi";

import BookingCallButton from "./BookingCallButton";
import BookingCallHistoryModal from "./BookingCallHistoryModal";

type Props = {
    bookingId: number;
    bookingStatus: string;
    disabled?: boolean;
};

export default function OrderCallBar({
    bookingId,
    bookingStatus,
    disabled = false,
}: Props) {
    const focused = useIsFocused();

    // null: chưa biết / lỗi mạng; true: thuộc đơn; false: không thuộc đơn
    const [allowed, setAllowed] = useState<boolean | null>(null);
    const [historyOpen, setHistoryOpen] = useState(false);

    useEffect(() => {
        if (!focused) return;

        let active = true;

        getBookingCallAccess(bookingId)
            .then((data) => {
                if (active) setAllowed(data?.participant === true);
            })
            .catch((error: any) => {
                if (!active) return;
                setAllowed(error?.response?.status === 403 ? false : null);
            });

        return () => {
            active = false;
        };
    }, [bookingId, bookingStatus, focused]);

    // 403 (ví dụ tổ chức đã giao đơn cho nhân viên): ẩn cả thanh
    if (allowed === false) return null;

    return (
        <>
            <View className="mt-3 flex-row items-center gap-2 border-t border-[#DDE5EC] pt-3">
                <BookingCallButton
                    bookingId={bookingId}
                    bookingStatus={bookingStatus}
                    disabled={disabled}
                    focused={focused && !historyOpen}
                />

                <Pressable
                    onPress={() => setHistoryOpen(true)}
                    accessibilityRole="button"
                    accessibilityLabel="Xem lịch sử cuộc gọi"
                    className="flex-1 flex-row items-center justify-center gap-1.5 rounded-md border border-[#CBD9E6] px-3 py-2 active:opacity-70"
                >
                    <History size={15} color="#2F416D" />
                    <Text className="text-[12px] font-semibold text-[#2F416D]">
                        Lịch sử cuộc gọi
                    </Text>
                </Pressable>
            </View>

            <BookingCallHistoryModal
                visible={historyOpen}
                bookingId={bookingId}
                onClose={() => setHistoryOpen(false)}
            />
        </>
    );
}