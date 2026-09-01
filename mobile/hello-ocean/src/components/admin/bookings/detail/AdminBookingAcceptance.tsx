import {
    Camera,
    CheckCircle2,
    Clock3,
    UserRound,
} from "lucide-react-native";
import {
    Image,
    ScrollView,
    Text,
    View,
} from "react-native";

import type {
    AdminBookingAcceptanceImage,
    AdminBookingAcceptance as BookingAcceptance,
} from "../../../../types/admin/bookingDetail";

type Props = {
    acceptance?: BookingAcceptance | null;
};

export default function AdminBookingAcceptance({
    acceptance,
}: Props) {
    if (!acceptance) {
        return (
            <View className="items-center rounded-2xl border border-border bg-white px-4 py-8">
                <View className="h-14 w-14 items-center justify-center rounded-full bg-sky">
                    <Camera
                        size={27}
                        color="#2F416D"
                    />
                </View>

                <Text className="mt-3 text-base font-black text-text">
                    Chưa có nghiệm thu
                </Text>

                <Text className="mt-1 text-center text-sm leading-5 text-text-secondary">
                    Booking chưa hoàn thành hoặc chưa có ảnh xác nhận kết quả.
                </Text>
            </View>
        );
    }

    const beforeImages =
        acceptance.images.filter(
            (image) =>
                image.type === "BEFORE",
        );

    const afterImages =
        acceptance.images.filter(
            (image) =>
                image.type === "AFTER",
        );

    return (
        <View className="gap-2">
            <View className="overflow-hidden rounded-2xl border border-border bg-white">
                <InfoRow
                    icon={CheckCircle2}
                    label="Hoàn thành lúc"
                    value={formatDateTime(
                        acceptance.completedAt,
                    )}
                />

                {!!acceptance.confirmedAt && (
                    <InfoRow
                        icon={Clock3}
                        label="Nghiệm thu lúc"
                        value={formatDateTime(
                            acceptance.confirmedAt,
                        )}
                    />
                )}

                {!!acceptance.confirmedByName && (
                    <InfoRow
                        icon={UserRound}
                        label="Người xác nhận"
                        value={`${acceptance.confirmedByName}${getRoleLabel(
                            acceptance.confirmedByRole,
                        )}`}
                        showDivider={
                            !acceptance.completionNote
                        }
                    />
                )}

                {!!acceptance.completionNote && (
                    <View className="px-4 py-3">
                        <Text className="text-[11px] font-semibold text-text-secondary">
                            Ghi chú hoàn thành
                        </Text>

                        <Text className="mt-1 text-sm leading-5 text-text">
                            {
                                acceptance.completionNote
                            }
                        </Text>
                    </View>
                )}
            </View>

            <AcceptanceImageSection
                title="Ảnh trước khi thực hiện"
                images={beforeImages}
            />

            <AcceptanceImageSection
                title="Ảnh sau khi thực hiện"
                images={afterImages}
            />
        </View>
    );
}

type InfoRowProps = {
    icon: typeof CheckCircle2;
    label: string;
    value: string;
    showDivider?: boolean;
};

function InfoRow({
    icon: Icon,
    label,
    value,
    showDivider = true,
}: InfoRowProps) {
    return (
        <View
            className={`flex-row items-start gap-2 px-4 py-3 ${showDivider
                ? "border-b border-border"
                : ""
                }`}
        >
            <View className="h-9 w-9 items-center justify-center rounded-xl bg-sky">
                <Icon
                    size={17}
                    color="#2F416D"
                />
            </View>

            <View className="flex-1">
                <Text className="text-[11px] text-text-secondary">
                    {label}
                </Text>

                <Text className="mt-1 text-sm font-bold text-text">
                    {value}
                </Text>
            </View>
        </View>
    );
}

type AcceptanceImageSectionProps = {
    title: string;
    images: AdminBookingAcceptanceImage[];
};

function AcceptanceImageSection({
    title,
    images,
}: AcceptanceImageSectionProps) {
    return (
        <View className="rounded-2xl border border-border bg-white p-3">
            <View className="mb-2 flex-row items-center gap-2">
                <Camera
                    size={16}
                    color="#2F416D"
                />

                <Text className="font-black text-text">
                    {title}
                </Text>
            </View>

            {images.length === 0 ? (
                <Text className="py-4 text-center text-sm text-text-secondary">
                    Chưa có hình ảnh.
                </Text>
            ) : (
                <ScrollView
                    horizontal
                    showsHorizontalScrollIndicator={
                        false
                    }
                    contentContainerStyle={{
                        gap: 8,
                    }}
                >
                    {images.map(
                        (image) => (
                            <Image
                                key={
                                    image.imageId
                                }
                                source={{
                                    uri: image.imageUrl,
                                }}
                                className="h-28 w-28 rounded-xl bg-background"
                                resizeMode="cover"
                            />
                        ),
                    )}
                </ScrollView>
            )}
        </View>
    );
}

function getRoleLabel(
    role:
        | "CUSTOMER"
        | "PROVIDER"
        | "STAFF"
        | "ADMIN"
        | null
        | undefined,
) {
    const labels = {
        CUSTOMER: " · Khách hàng",
        PROVIDER:
            " · Nhà cung cấp",
        STAFF: " · Nhân viên",
        ADMIN: " · Quản trị viên",
    };

    return role
        ? labels[role]
        : "";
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
