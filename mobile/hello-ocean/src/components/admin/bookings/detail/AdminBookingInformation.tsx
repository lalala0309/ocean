import type {
    LucideIcon,
} from "lucide-react-native";
import {
    CalendarClock,
    ChevronRight,
    Clock3,
    MapPin,
    Package,
    Store,
    UserRound,
} from "lucide-react-native";
import {
    Image,
    Pressable,
    Text,
    View,
} from "react-native";

import type {
    AdminBookingDetail,
} from "../../../../types/admin/bookingDetail";

type Props = {
    booking: AdminBookingDetail;

    onPressCustomer?: () => void;
    onPressProvider?: () => void;
};

export default function AdminBookingInformation({
    booking,
    onPressCustomer,
    onPressProvider,
}: Props) {
    const isIndividualProvider =
        booking.providerType ===
        "INDIVIDUAL";

    const hasAssignedStaff =
        !!booking.staffName;

    return (
        <View className="gap-2">
            <View className="overflow-hidden rounded-xl border border-border bg-white">
                <PersonRow
                    label="Khách hàng"
                    name={
                        booking.customerName
                    }
                    description={
                        booking.customerPhone
                    }
                    imageUrl={
                        booking.customerAvatarUrl
                    }
                    icon={UserRound}
                    onPress={
                        onPressCustomer
                    }
                />

                <PersonRow
                    label={
                        isIndividualProvider
                            ? "Nhà cung cấp cá nhân"
                            : "Nhà cung cấp tổ chức"
                    }
                    name={
                        booking.providerName
                    }
                    description={
                        isIndividualProvider
                            ? `${booking.providerPhone} · Trực tiếp thực hiện`
                            : booking.providerPhone
                    }
                    imageUrl={
                        booking.providerAvatarUrl
                    }
                    icon={Store}
                    onPress={
                        onPressProvider
                    }
                    showDivider={
                        hasAssignedStaff
                    }
                />

                {hasAssignedStaff && (
                    <PersonRow
                        label="Nhân viên thực hiện"
                        name={
                            booking.staffName ??
                            "Chưa cập nhật"
                        }
                        description={
                            booking.staffPhone ??
                            "Chưa cập nhật số điện thoại"
                        }
                        imageUrl={
                            booking.staffAvatarUrl
                        }
                        icon={UserRound}
                        showDivider={
                            false
                        }
                    />
                )}
            </View>

            <View className="overflow-hidden rounded-xl border border-border bg-white">
                <InformationRow
                    icon={Package}
                    label="Dịch vụ"
                    value={
                        booking.serviceName
                    }
                />

                <InformationRow
                    icon={Package}
                    label="Gói dịch vụ"
                    value={
                        booking.packageName
                    }
                />

                {!!booking.packageDescription && (
                    <InformationRow
                        icon={Package}
                        label="Nội dung gói"
                        value={
                            booking.packageDescription
                        }
                    />
                )}

                {!!booking.durationMinutes && (
                    <InformationRow
                        icon={Clock3}
                        label="Thời lượng dự kiến"
                        value={`${booking.durationMinutes} phút`}
                    />
                )}

                {!!booking.scheduledTime && (
                    <InformationRow
                        icon={
                            CalendarClock
                        }
                        label="Thời gian thực hiện"
                        value={formatDateTime(
                            booking.scheduledTime,
                        )}
                    />
                )}

                <InformationRow
                    icon={MapPin}
                    label="Địa chỉ thực hiện"
                    value={
                        booking.address
                    }
                    showDivider={
                        false
                    }
                />
            </View>

            {!!booking.note && (
                <View className="rounded-xl border border-warning/30 bg-warning/5 px-3 py-3">
                    <Text className="text-[11px] font-black text-warning">
                        Ghi chú của khách hàng
                    </Text>

                    <Text className="mt-1 text-sm leading-5 text-text">
                        {booking.note}
                    </Text>
                </View>
            )}
        </View>
    );
}

type PersonRowProps = {
    label: string;
    name: string;
    description: string;

    imageUrl?: string | null;

    icon: LucideIcon;

    onPress?: () => void;

    showDivider?: boolean;
};

function PersonRow({
    label,
    name,
    description,
    imageUrl,
    icon: Icon,
    onPress,
    showDivider = true,
}: PersonRowProps) {
    return (
        <Pressable
            onPress={onPress}
            disabled={!onPress}
            className={`flex-row items-center gap-2 px-3 py-3 active:bg-cream ${showDivider
                ? "border-b border-border"
                : ""
                }`}
        >
            <View className="h-11 w-11 items-center justify-center overflow-hidden rounded-full bg-sky">
                {imageUrl ? (
                    <Image
                        source={{
                            uri: imageUrl,
                        }}
                        className="h-full w-full"
                        resizeMode="cover"
                    />
                ) : (
                    <Icon
                        size={20}
                        color="#2F416D"
                    />
                )}
            </View>

            <View className="flex-1">
                <Text className="text-[10px] text-text-secondary">
                    {label}
                </Text>

                <Text
                    numberOfLines={1}
                    ellipsizeMode="tail"
                    className="mt-0.5 text-sm font-black text-text"
                >
                    {name}
                </Text>

                <Text
                    numberOfLines={1}
                    ellipsizeMode="tail"
                    className="mt-0.5 text-[11px] text-text-secondary"
                >
                    {description}
                </Text>
            </View>

            {!!onPress && (
                <ChevronRight
                    size={17}
                    color="#64748B"
                />
            )}
        </Pressable>
    );
}

type InformationRowProps = {
    icon: LucideIcon;

    label: string;
    value: string;

    showDivider?: boolean;
};

function InformationRow({
    icon: Icon,
    label,
    value,
    showDivider = true,
}: InformationRowProps) {
    return (
        <View
            className={`flex-row items-start gap-2 px-3 py-3 ${showDivider
                ? "border-b border-border"
                : ""
                }`}
        >
            <View className="h-8 w-8 items-center justify-center rounded-lg bg-sky">
                <Icon
                    size={15}
                    color="#2F416D"
                />
            </View>

            <View className="flex-1">
                <Text className="text-[10px] text-text-secondary">
                    {label}
                </Text>

                <Text className="mt-0.5 text-sm font-bold leading-5 text-text">
                    {value}
                </Text>
            </View>
        </View>
    );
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
