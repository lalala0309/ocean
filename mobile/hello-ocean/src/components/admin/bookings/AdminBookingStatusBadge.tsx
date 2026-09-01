import {
    Text,
    View,
} from "react-native";

import type {
    AdminBookingStatus,
} from "../../../types/admin/booking";

type Props = {
    status: AdminBookingStatus;
};

export default function AdminBookingStatusBadge({
    status,
}: Props) {
    const config =
        getBookingStatusConfig(status);

    return (
        <View
            className={`self-start rounded-full px-2.5 py-1 ${config.backgroundClass}`}
        >
            <Text
                className={`text-[10px] font-black ${config.textClass}`}
            >
                {config.label}
            </Text>
        </View>
    );
}

function getBookingStatusConfig(
    status: AdminBookingStatus,
) {
    switch (status) {
        case "PENDING_PROVIDER":
            return {
                label:
                    "Chờ nhà cung cấp",
                backgroundClass:
                    "bg-warning/10",
                textClass:
                    "text-warning",
            };

        case "ACCEPTED":
            return {
                label: "Đã nhận",
                backgroundClass:
                    "bg-primary/10",
                textClass:
                    "text-primary",
            };

        case "MOVING":
            return {
                label: "Đang di chuyển",
                backgroundClass:
                    "bg-sky",
                textClass:
                    "text-primary",
            };

        case "ARRIVED":
            return {
                label: "Đã đến",
                backgroundClass:
                    "bg-success/10",
                textClass:
                    "text-success",
            };

        case "IN_PROGRESS":
            return {
                label: "Đang thực hiện",
                backgroundClass:
                    "bg-primary/10",
                textClass:
                    "text-primary",
            };

        case "COMPLETED":
            return {
                label: "Hoàn thành",
                backgroundClass:
                    "bg-success/10",
                textClass:
                    "text-success",
            };

        case "CANCELLED":
            return {
                label: "Đã hủy",
                backgroundClass:
                    "bg-danger/10",
                textClass:
                    "text-danger",
            };

        case "BOOM":
            return {
                label: "BOOM",
                backgroundClass:
                    "bg-danger",
                textClass:
                    "text-white",
            };

        case "DISPUTED":
            return {
                label: "Đang tranh chấp",
                backgroundClass:
                    "bg-warning/10",
                textClass:
                    "text-warning",
            };
    }
}
