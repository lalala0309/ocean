import type {
    LucideIcon,
} from "lucide-react-native";
import {
    AlertTriangle,
    Ban,
    CheckCircle2,
    ClockAlert,
    MapPin,
    MessageSquareWarning,
    PhoneCall,
    UserRound,
} from "lucide-react-native";
import {
    Pressable,
    Text,
    View,
} from "react-native";

import type {
    AdminBookingIncidentStatus,
    AdminBookingIncidentType,
    AdminBookingIncident as BookingIncident,
} from "../../../../types/admin/bookingDetail";

type Props = {
    incidents: BookingIncident[];

    onPressIncident?: (
        incident: BookingIncident,
    ) => void;
};

export default function AdminBookingIncident({
    incidents,
    onPressIncident,
}: Props) {
    if (incidents.length === 0) {
        return (
            <View className="items-center rounded-xl border border-border bg-white px-4 py-8">
                <View className="h-12 w-12 items-center justify-center rounded-full bg-success/10">
                    <CheckCircle2
                        size={24}
                        color="#059669"
                    />
                </View>

                <Text className="mt-3 text-base font-semibold text-text">
                    Không có sự cố
                </Text>

                <Text className="mt-1 text-center text-sm leading-5 text-text-secondary">
                    Booking này chưa ghi nhận hủy, BOOM hoặc khiếu nại.
                </Text>
            </View>
        );
    }

    return (
        <View className="gap-2">
            {incidents.map(
                (incident) => (
                    <IncidentCard
                        key={
                            incident.incidentId
                        }
                        incident={
                            incident
                        }
                        onPress={() => {
                            onPressIncident?.(
                                incident,
                            );
                        }}
                    />
                ),
            )}
        </View>
    );
}

type IncidentCardProps = {
    incident: BookingIncident;
    onPress?: () => void;
};

function IncidentCard({
    incident,
    onPress,
}: IncidentCardProps) {
    const config =
        getIncidentConfig(
            incident.type,
        );

    const status =
        getIncidentStatus(
            incident,
        );

    return (
        <Pressable
            onPress={onPress}
            disabled={!onPress}
            className="overflow-hidden rounded-xl border border-border bg-white active:bg-background"
        >
            <View className="px-3 py-3">
                <View className="flex-row items-start gap-2">
                    <View
                        className={`h-9 w-9 items-center justify-center rounded-xl ${config.backgroundClass}`}
                    >
                        <config.icon
                            size={18}
                            color={
                                config.iconColor
                            }
                        />
                    </View>

                    <View className="flex-1">
                        <View className="flex-row items-start gap-2">
                            <View className="flex-1">
                                <Text className="text-sm font-semibold text-text">
                                    {
                                        incident.title
                                    }
                                </Text>

                                <Text className="mt-0.5 text-[11px] text-text-secondary">
                                    {
                                        config.label
                                    }
                                </Text>
                            </View>

                            <IncidentStatus
                                status={
                                    status
                                }
                            />
                        </View>

                        {!!incident.incidentCode && (
                            <Text className="mt-2 text-[10px] font-medium text-primary">
                                {
                                    incident.incidentCode
                                }
                            </Text>
                        )}

                        <Text className="mt-2 text-sm leading-5 text-text-secondary">
                            {
                                incident.description
                            }
                        </Text>

                        <Text className="mt-2 text-[10px] text-text-secondary">
                            {formatDateTime(
                                incident.createdAt,
                            )}
                        </Text>
                    </View>
                </View>
            </View>

            {!!incident.reporterName && (
                <View className="border-t border-border px-3 py-3">
                    <View className="flex-row items-center gap-2">
                        <UserRound
                            size={15}
                            color="#64748B"
                        />

                        <Text className="text-xs text-text-secondary">
                            Người gửi:
                        </Text>

                        <Text className="flex-1 text-right text-xs font-medium text-text">
                            {
                                incident.reporterName
                            }
                            {getReporterRoleLabel(
                                incident.reporterRole,
                            )}
                        </Text>
                    </View>
                </View>
            )}
        </Pressable>
    );
}

function IncidentStatus({
    status,
}: {
    status: AdminBookingIncidentStatus;
}) {
    const config =
        getStatusConfig(status);

    return (
        <View
            className={`rounded-full px-2 py-1 ${config.backgroundClass}`}
        >
            <Text
                className={`text-[9px] font-medium ${config.textClass}`}
            >
                {config.label}
            </Text>
        </View>
    );
}

function getIncidentStatus(
    incident: BookingIncident,
): AdminBookingIncidentStatus {
    if (incident.status) {
        return incident.status;
    }

    return incident.resolved
        ? "RESOLVED"
        : "PENDING";
}

function getIncidentConfig(
    type: AdminBookingIncidentType,
): {
    label: string;
    icon: LucideIcon;
    backgroundClass: string;
    iconColor: string;
} {
    switch (type) {
        case "CANCELLATION":
            return {
                label: "Hủy Booking",
                icon: Ban,
                backgroundClass:
                    "bg-danger/10",
                iconColor: "#DC2626",
            };

        case "BOOM":
            return {
                label:
                    "Khách hàng không xuất hiện",
                icon: AlertTriangle,
                backgroundClass:
                    "bg-danger/10",
                iconColor: "#DC2626",
            };

        case "LATE_ARRIVAL":
            return {
                label: "Đến trễ",
                icon: ClockAlert,
                backgroundClass:
                    "bg-warning/10",
                iconColor: "#D97706",
            };

        case "COMPLAINT":
            return {
                label:
                    "Khiếu nại dịch vụ",
                icon: MessageSquareWarning,
                backgroundClass:
                    "bg-warning/10",
                iconColor: "#D97706",
            };

        case "CALL_EVIDENCE":
            return {
                label:
                    "Bằng chứng cuộc gọi",
                icon: PhoneCall,
                backgroundClass:
                    "bg-sky",
                iconColor: "#2F416D",
            };

        case "LOCATION_EVIDENCE":
            return {
                label:
                    "Bằng chứng vị trí",
                icon: MapPin,
                backgroundClass:
                    "bg-sky",
                iconColor: "#2F416D",
            };
    }
}

function getStatusConfig(
    status: AdminBookingIncidentStatus,
) {
    switch (status) {
        case "PENDING":
            return {
                label: "Chờ xử lý",
                backgroundClass:
                    "bg-warning/10",
                textClass:
                    "text-warning",
            };

        case "VERIFYING":
            return {
                label: "Đang xác minh",
                backgroundClass:
                    "bg-primary/10",
                textClass:
                    "text-primary",
            };

        case "WAITING_CUSTOMER":
            return {
                label:
                    "Chờ khách hàng",
                backgroundClass:
                    "bg-warning/10",
                textClass:
                    "text-warning",
            };

        case "WAITING_PROVIDER":
            return {
                label: "Chờ NCC",
                backgroundClass:
                    "bg-warning/10",
                textClass:
                    "text-warning",
            };

        case "RESOLVED":
            return {
                label: "Đã xử lý",
                backgroundClass:
                    "bg-success/10",
                textClass:
                    "text-success",
            };

        case "REJECTED":
            return {
                label: "Đã từ chối",
                backgroundClass:
                    "bg-danger/10",
                textClass:
                    "text-danger",
            };
    }
}

function getReporterRoleLabel(
    role: BookingIncident["reporterRole"],
) {
    switch (role) {
        case "CUSTOMER":
            return " · Khách hàng";

        case "PROVIDER":
            return " · Nhà cung cấp";

        case "STAFF":
            return " · Nhân viên";

        case "SYSTEM":
            return " · Hệ thống";

        case "ADMIN":
            return " · Quản trị viên";

        default:
            return "";
    }
}

function formatDateTime(
    value: string,
) {
    return new Date(
        value,
    ).toLocaleString("vi-VN", {
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
    });
}
