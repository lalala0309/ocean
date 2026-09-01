import type {
    LucideIcon,
} from "lucide-react-native";
import {
    FileText,
    Image as ImageIcon,
    MapPin,
    MessageCircle,
    PhoneCall,
    PlaySquare,
} from "lucide-react-native";
import {
    Image,
    Pressable,
    ScrollView,
    Text,
    View,
} from "react-native";

import type {
    AdminBookingEvidence,
    AdminBookingEvidenceType,
} from "../../../../types/admin/bookingDetail";

type Props = {
    evidences:
    | AdminBookingEvidence[]
    | undefined;

    onPressEvidence?: (
        evidence: AdminBookingEvidence,
    ) => void;
};

export default function AdminBookingDisputeEvidence({
    evidences = [],
    onPressEvidence,
}: Props) {
    if (evidences.length === 0) {
        return (
            <View className="items-center rounded-xl border border-border bg-white px-4 py-7">
                <FileText
                    size={24}
                    color="#64748B"
                />

                <Text className="mt-2 text-sm font-semibold text-text">
                    Chưa có bằng chứng
                </Text>

                <Text className="mt-1 text-center text-xs leading-5 text-text-secondary">
                    Hồ sơ này chưa được bổ sung hình ảnh, video hoặc dữ liệu liên quan.
                </Text>
            </View>
        );
    }

    return (
        <ScrollView
            horizontal
            showsHorizontalScrollIndicator={
                false
            }
            contentContainerStyle={{
                gap: 8,
            }}
        >
            {evidences.map(
                (evidence) => (
                    <EvidenceCard
                        key={
                            evidence.evidenceId
                        }
                        evidence={
                            evidence
                        }
                        onPress={() => {
                            onPressEvidence?.(
                                evidence,
                            );
                        }}
                    />
                ),
            )}
        </ScrollView>
    );
}

function EvidenceCard({
    evidence,
    onPress,
}: {
    evidence: AdminBookingEvidence;
    onPress?: () => void;
}) {
    const config =
        getEvidenceConfig(
            evidence.type,
        );

    const imageUrl =
        evidence.thumbnailUrl ??
        evidence.fileUrl;

    const showImage =
        evidence.type === "IMAGE" &&
        !!imageUrl;

    return (
        <Pressable
            onPress={onPress}
            disabled={!onPress}
            className="w-36 overflow-hidden rounded-xl border border-border bg-white active:opacity-80"
        >
            {showImage ? (
                <Image
                    source={{
                        uri: imageUrl,
                    }}
                    className="h-20 w-full bg-background"
                    resizeMode="cover"
                />
            ) : (
                <View
                    className={`h-20 items-center justify-center ${config.backgroundClass}`}
                >
                    <config.icon
                        size={24}
                        color={
                            config.iconColor
                        }
                    />
                </View>
            )}

            <View className="p-2">
                <Text
                    numberOfLines={1}
                    className="text-xs font-medium text-text"
                >
                    {evidence.title}
                </Text>

                <Text
                    numberOfLines={2}
                    className="mt-0.5 text-[10px] leading-4 text-text-secondary"
                >
                    {evidence.description ??
                        config.label}
                </Text>

                <Text className="mt-1 text-[9px] text-text-secondary">
                    {formatDateTime(
                        evidence.createdAt,
                    )}
                </Text>
            </View>
        </Pressable>
    );
}

function getEvidenceConfig(
    type: AdminBookingEvidenceType,
): {
    label: string;
    icon: LucideIcon;
    backgroundClass: string;
    iconColor: string;
} {
    switch (type) {
        case "IMAGE":
            return {
                label: "Hình ảnh",
                icon: ImageIcon,
                backgroundClass:
                    "bg-sky",
                iconColor: "#2F416D",
            };

        case "VIDEO":
            return {
                label: "Video",
                icon: PlaySquare,
                backgroundClass:
                    "bg-primary/10",
                iconColor: "#2F416D",
            };

        case "CALL":
            return {
                label: "Cuộc gọi",
                icon: PhoneCall,
                backgroundClass:
                    "bg-success/10",
                iconColor: "#059669",
            };

        case "LOCATION":
            return {
                label: "Vị trí",
                icon: MapPin,
                backgroundClass:
                    "bg-sky",
                iconColor: "#2F416D",
            };

        case "MESSAGE":
            return {
                label: "Tin nhắn",
                icon: MessageCircle,
                backgroundClass:
                    "bg-warning/10",
                iconColor: "#D97706",
            };

        case "DOCUMENT":
            return {
                label: "Tài liệu",
                icon: FileText,
                backgroundClass:
                    "bg-background",
                iconColor: "#64748B",
            };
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
        hour: "2-digit",
        minute: "2-digit",
    });
}
