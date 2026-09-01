import {
    useEffect,
} from "react";

import {
    Text,
    View,
} from "react-native";

const FINISHED_LABELS:
    Record<
        string,
        string
    > = {
    REJECTED:
        "Người nhận đã từ chối cuộc gọi",

    MISSED:
        "Cuộc gọi nhỡ",

    CANCELLED:
        "Người gọi đã hủy cuộc gọi",

    ENDED:
        "Cuộc gọi đã kết thúc",
};

type Props = {
    finishedCall:
        | {
              status?: string;
          }
        | null;
};

export default function FinishedCallToast({
    finishedCall,
}: Props) {
    if (
        !finishedCall
    ) {
        return null;
    }

    const status =
        String(
            finishedCall.status ??
                "",
        ).toUpperCase();

    const label =
        FINISHED_LABELS[
            status
        ] ||
        "Cuộc gọi đã đóng";

    return (
        <View
            pointerEvents="none"
            className="absolute bottom-24 left-5 right-5 z-50 items-center"
        >
            <View className="rounded-2xl bg-[#172033] px-5 py-3 shadow-xl">
                <Text className="text-center text-xs font-bold text-white">
                    {label}
                </Text>
            </View>
        </View>
    );
}