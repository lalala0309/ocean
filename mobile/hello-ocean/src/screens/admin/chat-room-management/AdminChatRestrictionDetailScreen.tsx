import type { RouteProp } from "@react-navigation/native";
import type {
    LucideIcon,
} from "lucide-react-native";

import {
    AlertTriangle,
    Ban,
    CalendarClock,
    CheckCircle2,
    ChevronRight,
    Clock3,
    Flag,
    RotateCcw,
    ShieldAlert,
    Store,
    UserRound
} from "lucide-react-native";

import {
    Pressable,
    Text,
    View,
} from "react-native";

import {
    useNavigation,
    useRoute,
} from "@react-navigation/native";

import type { NativeStackNavigationProp } from "@react-navigation/native-stack";

import AdminScreenContainer from "../../../components/admin/AdminScreenContainer";
import AdminSection from "../../../components/admin/AdminSection";
import AdminPageHeader from "../../../components/admin/common/AdminPageHeader";
import AdminLayout from "../../../layouts/AdminLayout";

import type {
    AdminStackParamList,
} from "../../../navigation/types";

type AdminNavigationProp =
    NativeStackNavigationProp<
        AdminStackParamList
    >;

type AdminChatRestrictionDetailRouteProp =
    RouteProp<
        AdminStackParamList,
        "AdminChatRestrictionDetail"
    >;

type RestrictionType =
    | "TEMPORARY_CHAT_BAN"
    | "PERMANENT_CHAT_BAN"
    | "FILE_BLOCK"
    | "LINK_BLOCK";

type TargetType =
    | "USER"
    | "PROVIDER";

type MockRestrictionDetail = {
    id: string;

    targetId: number;

    targetType: TargetType;

    targetName: string;

    restrictionType:
    RestrictionType;

    status:
    | "ACTIVE"
    | "EXPIRED"
    | "REMOVED";

    reason: string;

    startedAt: string;

    expiresAt?: string;

    createdBy: string;

    reportId?: string;

    roomId?: string;

    bookingId?: number;

    bookingCode?: string;

    blockedChat: boolean;

    blockedFile: boolean;

    blockedImage: boolean;

    blockedLink: boolean;
};

/* =========================
   MOCK DATA
========================= */

const MOCK_RESTRICTIONS: Record<
    string,
    MockRestrictionDetail
> = {
    "RST-0041": {
        id: "RST-0041",

        targetId: 201,

        targetType:
            "PROVIDER",

        targetName:
            "Minh Anh Home Care",

        restrictionType:
            "TEMPORARY_CHAT_BAN",

        status:
            "ACTIVE",

        reason:
            "Yêu cầu khách hàng liên hệ và giao dịch trực tiếp ngoài Ocean.",

        startedAt:
            "08/08/2026 · 11:02",

        expiresAt:
            "15/08/2026 · 11:02",

        createdBy:
            "Admin Ocean",

        reportId:
            "RP-0082",

        roomId:
            "CR-0241",

        bookingId:
            501,

        bookingCode:
            "BK-20260806-0501",

        blockedChat:
            true,

        blockedFile:
            true,

        blockedImage:
            true,

        blockedLink:
            true,
    },

    "RST-0039": {
        id: "RST-0039",

        targetId: 12,

        targetType:
            "USER",

        targetName:
            "Lê Văn Nam",

        restrictionType:
            "PERMANENT_CHAT_BAN",

        status:
            "ACTIVE",

        reason:
            "Spam và gửi nội dung vi phạm nhiều lần sau khi đã được cảnh cáo.",

        startedAt:
            "08/08/2026 · 09:30",

        createdBy:
            "Admin Ocean",

        reportId:
            "RP-0079",

        roomId:
            "CR-0229",

        blockedChat:
            true,

        blockedFile:
            true,

        blockedImage:
            true,

        blockedLink:
            true,
    },

    "RST-0037": {
        id: "RST-0037",

        targetId: 205,

        targetType:
            "PROVIDER",

        targetName:
            "Fast Repair",

        restrictionType:
            "FILE_BLOCK",

        status:
            "ACTIVE",

        reason:
            "Nhiều tệp và hình ảnh bị hệ thống phát hiện chứa thông tin liên hệ.",

        startedAt:
            "07/08/2026 · 16:15",

        expiresAt:
            "10/08/2026 · 16:15",

        createdBy:
            "Admin Ocean",

        roomId:
            "CR-0227",

        blockedChat:
            false,

        blockedFile:
            true,

        blockedImage:
            true,

        blockedLink:
            false,
    },

    "RST-0035": {
        id: "RST-0035",

        targetId: 18,

        targetType:
            "USER",

        targetName:
            "Trần Quốc Huy",

        restrictionType:
            "LINK_BLOCK",

        status:
            "ACTIVE",

        reason:
            "Gửi đường dẫn ngoài nền tảng nhiều lần trong phòng chat.",

        startedAt:
            "07/08/2026 · 14:10",

        expiresAt:
            "09/08/2026 · 14:10",

        createdBy:
            "Admin Ocean",

        roomId:
            "CR-0238",

        blockedChat:
            false,

        blockedFile:
            false,

        blockedImage:
            false,

        blockedLink:
            true,
    },
};

const DEFAULT_RESTRICTION =
    MOCK_RESTRICTIONS[
    "RST-0041"
    ];

/* =========================
   SCREEN
========================= */

export default function AdminChatRestrictionDetailScreen() {
    const navigation =
        useNavigation<AdminNavigationProp>();

    const route =
        useRoute<AdminChatRestrictionDetailRouteProp>();

    const restrictionId =
        route.params
            ?.restrictionId ??
        "RST-0041";

    const restriction =
        MOCK_RESTRICTIONS[
        restrictionId
        ] ??
        DEFAULT_RESTRICTION;

    return (
        <AdminLayout>
            <AdminPageHeader
                title="Chi tiết hạn chế"
                subtitle={
                    restriction.id
                }
                onBack={() => {
                    navigation.goBack();
                }}
            />

            <AdminScreenContainer>
                {/* Summary */}
                <View className="mb-6 rounded-2xl border border-border bg-white p-4">
                    <View className="flex-row items-start gap-3">
                        <View className="h-12 w-12 items-center justify-center rounded-2xl bg-red-50">
                            <Ban
                                size={23}
                                color="#DC2626"
                                strokeWidth={2}
                            />
                        </View>

                        <View className="flex-1">
                            <View className="flex-row items-start justify-between gap-3">
                                <View className="flex-1">
                                    <Text className="text-lg font-black text-text">
                                        {
                                            restriction.id
                                        }
                                    </Text>

                                    <Text className="mt-1 text-xs font-bold text-danger">
                                        {getRestrictionLabel(
                                            restriction.restrictionType,
                                        )}
                                    </Text>
                                </View>

                                <RestrictionStatusBadge
                                    status={
                                        restriction.status
                                    }
                                />
                            </View>

                            <Pressable
                                onPress={() => {
                                    if (
                                        restriction.targetType ===
                                        "PROVIDER"
                                    ) {
                                        navigation.navigate(
                                            "AdminProviderDetail",
                                            {
                                                providerId:
                                                    restriction.targetId,
                                            },
                                        );

                                        return;
                                    }

                                    navigation.navigate(
                                        "AdminUserDetail",
                                        {
                                            userId:
                                                restriction.targetId,
                                        },
                                    );
                                }}
                                className="mt-4 flex-row items-center gap-2"
                            >
                                {restriction.targetType ===
                                    "PROVIDER" ? (
                                    <Store
                                        size={15}
                                        color="#2F416D"
                                    />
                                ) : (
                                    <UserRound
                                        size={15}
                                        color="#2F416D"
                                    />
                                )}

                                <Text className="flex-1 text-sm font-bold text-primary">
                                    {
                                        restriction.targetName
                                    }
                                </Text>

                                <ChevronRight
                                    size={16}
                                    color="#64748B"
                                />
                            </Pressable>
                        </View>
                    </View>
                </View>

                {/* Restriction info */}
                <AdminSection
                    title="Thông tin hạn chế"
                    description="Chi tiết biện pháp đang được áp dụng"
                >
                    <View className="overflow-hidden rounded-2xl border border-border bg-white">
                        <InfoRow
                            label="Loại hạn chế"
                            value={getRestrictionLabel(
                                restriction.restrictionType,
                            )}
                        />

                        <InfoRow
                            label="Trạng thái"
                            value={getStatusLabel(
                                restriction.status,
                            )}
                        />

                        <InfoRow
                            label="Bắt đầu"
                            value={
                                restriction.startedAt
                            }
                        />

                        <InfoRow
                            label="Hết hạn"
                            value={
                                restriction.expiresAt ??
                                "Không thời hạn"
                            }
                        />

                        <InfoRow
                            label="Người áp dụng"
                            value={
                                restriction.createdBy
                            }
                            showDivider={
                                false
                            }
                        />
                    </View>
                </AdminSection>

                {/* Reason */}
                <AdminSection
                    title="Lý do"
                    description="Nguyên nhân áp dụng hạn chế"
                >
                    <View className="rounded-2xl border border-border bg-white p-4">
                        <View className="flex-row items-start gap-3">
                            <AlertTriangle
                                size={19}
                                color="#D97706"
                            />

                            <Text className="flex-1 text-sm leading-6 text-text">
                                {
                                    restriction.reason
                                }
                            </Text>
                        </View>
                    </View>
                </AdminSection>

                {/* Permission state */}
                <AdminSection
                    title="Quyền trò chuyện"
                    description="Các quyền hiện tại của tài khoản"
                >
                    <View className="overflow-hidden rounded-2xl border border-border bg-white">
                        <PermissionRow
                            label="Gửi tin nhắn"
                            blocked={
                                restriction.blockedChat
                            }
                        />

                        <PermissionRow
                            label="Gửi tệp"
                            blocked={
                                restriction.blockedFile
                            }
                        />

                        <PermissionRow
                            label="Gửi hình ảnh"
                            blocked={
                                restriction.blockedImage
                            }
                        />

                        <PermissionRow
                            label="Gửi đường dẫn"
                            blocked={
                                restriction.blockedLink
                            }
                            showDivider={
                                false
                            }
                        />
                    </View>
                </AdminSection>

                {/* Related */}
                <AdminSection
                    title="Thông tin liên quan"
                    description="Nhấn để mở chi tiết tương ứng"
                >
                    <View className="overflow-hidden rounded-2xl border border-border bg-white">
                        <RelatedEntityItem
                            icon={
                                restriction.targetType ===
                                    "PROVIDER"
                                    ? Store
                                    : UserRound
                            }
                            label={
                                restriction.targetType ===
                                    "PROVIDER"
                                    ? "Nhà cung cấp"
                                    : "Người dùng"
                            }
                            value={
                                restriction.targetName
                            }
                            tag={
                                restriction.targetType ===
                                    "PROVIDER"
                                    ? "NHÀ CUNG CẤP"
                                    : "NGƯỜI DÙNG"
                            }
                            onPress={() => {
                                if (
                                    restriction.targetType ===
                                    "PROVIDER"
                                ) {
                                    navigation.navigate(
                                        "AdminProviderDetail",
                                        {
                                            providerId:
                                                restriction.targetId,
                                        },
                                    );

                                    return;
                                }

                                navigation.navigate(
                                    "AdminUserDetail",
                                    {
                                        userId:
                                            restriction.targetId,
                                    },
                                );
                            }}
                        />

                        {restriction.reportId && (
                            <RelatedEntityItem
                                icon={Flag}
                                label="Báo cáo"
                                value={
                                    restriction.reportId
                                }
                                tag="BÁO CÁO"
                                onPress={() => {
                                    navigation.navigate(
                                        "AdminChatReportDetail",
                                        {
                                            reportId:
                                                restriction.reportId!,
                                        },
                                    );
                                }}
                            />
                        )}

                        {restriction.roomId && (
                            <RelatedEntityItem
                                icon={
                                    ShieldAlert
                                }
                                label="Phòng chat"
                                value={
                                    restriction.roomId
                                }
                                tag="PHÒNG CHAT"
                                onPress={() => {
                                    navigation.navigate(
                                        "AdminChatRoomDetail",
                                        {
                                            roomId:
                                                restriction.roomId!,
                                        },
                                    );
                                }}
                            />
                        )}

                        {restriction.bookingId &&
                            restriction.bookingCode && (
                                <RelatedEntityItem
                                    icon={
                                        CalendarClock
                                    }
                                    label="Booking"
                                    value={
                                        restriction.bookingCode
                                    }
                                    tag="BOOKING"
                                    showDivider={
                                        false
                                    }
                                    onPress={() => {
                                        navigation.navigate(
                                            "AdminBookingDetail",
                                            {
                                                bookingId:
                                                    restriction.bookingId!,
                                            },
                                        );
                                    }}
                                />
                            )}
                    </View>
                </AdminSection>

                {/* History */}
                <AdminSection
                    title="Lịch sử xử lý"
                    description="Các thay đổi của hạn chế này"
                >
                    <View className="overflow-hidden rounded-2xl border border-border bg-white">
                        <HistoryItem
                            icon={
                                Flag
                            }
                            title="Báo cáo được xác nhận"
                            description="Quản trị viên xác nhận có hành vi vi phạm."
                            time="10:58"
                        />

                        <HistoryItem
                            icon={
                                Ban
                            }
                            title="Áp dụng hạn chế"
                            description={getRestrictionLabel(
                                restriction.restrictionType,
                            )}
                            time="11:02"
                        />

                        <HistoryItem
                            icon={
                                Clock3
                            }
                            title="Thiết lập thời hạn"
                            description={
                                restriction.expiresAt
                                    ? `Hạn chế có hiệu lực đến ${restriction.expiresAt}.`
                                    : "Hạn chế không có thời hạn."
                            }
                            time="11:02"
                            showDivider={
                                false
                            }
                        />
                    </View>
                </AdminSection>

                {/* Actions */}
                <AdminSection
                    title="Quản lý hạn chế"
                    description="Điều chỉnh biện pháp đang áp dụng"
                >
                    <View className="gap-3">
                        <Pressable
                            onPress={() => {
                                console.log(
                                    "Gia hạn hạn chế",
                                );
                            }}
                            className="flex-row items-center justify-center gap-2 rounded-xl border border-primary bg-white px-4 py-3.5 active:bg-cream"
                        >
                            <CalendarClock
                                size={18}
                                color="#2F416D"
                            />

                            <Text className="text-sm font-bold text-primary">
                                Gia hạn
                            </Text>
                        </Pressable>

                        <Pressable
                            onPress={() => {
                                console.log(
                                    "Thay đổi hạn chế",
                                );
                            }}
                            className="flex-row items-center justify-center gap-2 rounded-xl border border-border bg-white px-4 py-3.5 active:bg-cream"
                        >
                            <ShieldAlert
                                size={18}
                                color="#64748B"
                            />

                            <Text className="text-sm font-bold text-text">
                                Thay đổi hạn chế
                            </Text>
                        </Pressable>

                        <Pressable
                            onPress={() => {
                                console.log(
                                    "Gỡ hạn chế",
                                );
                            }}
                            className="flex-row items-center justify-center gap-2 rounded-xl bg-success px-4 py-3.5 active:opacity-90"
                        >
                            <RotateCcw
                                size={18}
                                color="#FFFFFF"
                            />

                            <Text className="text-sm font-black text-white">
                                Gỡ hạn chế
                            </Text>
                        </Pressable>
                    </View>
                </AdminSection>

                {/* Notice */}
                <View className="mb-5 flex-row items-start gap-3 rounded-2xl border border-sky bg-sky/40 p-4">
                    <ShieldAlert
                        size={19}
                        color="#2F416D"
                    />

                    <Text className="flex-1 text-xs leading-5 text-text-secondary">
                        Mọi thay đổi đối với
                        hạn chế trò chuyện
                        cần được lưu vào lịch
                        sử quản trị để phục
                        vụ kiểm tra và xử lý
                        tranh chấp.
                    </Text>
                </View>
            </AdminScreenContainer>
        </AdminLayout>
    );
}

/* =========================
   INFO ROW
========================= */

function InfoRow({
    label,
    value,
    showDivider = true,
}: {
    label: string;

    value: string;

    showDivider?: boolean;
}) {
    return (
        <View
            className={`flex-row items-center justify-between gap-4 px-4 py-4 ${showDivider
                ? "border-b border-border"
                : ""
                }`}
        >
            <Text className="text-xs font-semibold text-text-secondary">
                {label}
            </Text>

            <Text
                numberOfLines={2}
                className="max-w-[62%] text-right text-sm font-bold text-text"
            >
                {value}
            </Text>
        </View>
    );
}

/* =========================
   PERMISSION
========================= */

function PermissionRow({
    label,
    blocked,
    showDivider = true,
}: {
    label: string;

    blocked: boolean;

    showDivider?: boolean;
}) {
    return (
        <View
            className={`flex-row items-center gap-3 px-4 py-4 ${showDivider
                ? "border-b border-border"
                : ""
                }`}
        >
            <View
                className={`h-9 w-9 items-center justify-center rounded-xl ${blocked
                    ? "bg-red-50"
                    : "bg-emerald-50"
                    }`}
            >
                {blocked ? (
                    <Ban
                        size={17}
                        color="#DC2626"
                    />
                ) : (
                    <CheckCircle2
                        size={17}
                        color="#059669"
                    />
                )}
            </View>

            <Text className="flex-1 text-sm font-bold text-text">
                {label}
            </Text>

            <Text
                className={`text-xs font-black ${blocked
                    ? "text-danger"
                    : "text-success"
                    }`}
            >
                {blocked
                    ? "BỊ KHÓA"
                    : "CHO PHÉP"}
            </Text>
        </View>
    );
}

/* =========================
   RELATED ENTITY
========================= */

function RelatedEntityItem({
    icon: Icon,
    label,
    value,
    tag,
    showDivider = true,
    onPress,
}: {
    icon: LucideIcon;

    label: string;

    value: string;

    tag: string;

    showDivider?: boolean;

    onPress?: () => void;
}) {
    return (
        <Pressable
            onPress={onPress}
            className={`flex-row items-center gap-3 px-4 py-4 active:bg-cream ${showDivider
                ? "border-b border-border"
                : ""
                }`}
        >
            <View className="h-10 w-10 items-center justify-center rounded-xl bg-sky">
                <Icon
                    size={18}
                    color="#2F416D"
                    strokeWidth={2}
                />
            </View>

            <View className="flex-1">
                <View className="flex-row flex-wrap items-center gap-2">
                    <Text className="text-xs font-semibold text-text-secondary">
                        {label}
                    </Text>

                    <View className="rounded-md bg-sky px-2 py-0.5">
                        <Text className="text-[9px] font-black text-primary">
                            {tag}
                        </Text>
                    </View>
                </View>

                <Text
                    numberOfLines={1}
                    className="mt-1 text-sm font-bold text-text"
                >
                    {value}
                </Text>
            </View>

            <ChevronRight
                size={18}
                color="#64748B"
            />
        </Pressable>
    );
}

/* =========================
   HISTORY
========================= */

function HistoryItem({
    icon: Icon,
    title,
    description,
    time,
    showDivider = true,
}: {
    icon: LucideIcon;

    title: string;

    description: string;

    time: string;

    showDivider?: boolean;
}) {
    return (
        <View
            className={`flex-row items-start gap-3 px-4 py-4 ${showDivider
                ? "border-b border-border"
                : ""
                }`}
        >
            <View className="h-10 w-10 items-center justify-center rounded-xl bg-sky">
                <Icon
                    size={18}
                    color="#2F416D"
                />
            </View>

            <View className="flex-1">
                <View className="flex-row items-center justify-between gap-3">
                    <Text className="flex-1 text-sm font-bold text-text">
                        {title}
                    </Text>

                    <Text className="text-[10px] text-text-secondary">
                        {time}
                    </Text>
                </View>

                <Text className="mt-1 text-xs leading-5 text-text-secondary">
                    {description}
                </Text>
            </View>
        </View>
    );
}

/* =========================
   LABELS
========================= */

function getRestrictionLabel(
    type: RestrictionType,
) {
    switch (type) {
        case "TEMPORARY_CHAT_BAN":
            return "Cấm chat tạm thời";

        case "PERMANENT_CHAT_BAN":
            return "Cấm chat vĩnh viễn";

        case "FILE_BLOCK":
            return "Khóa gửi tệp / hình ảnh";

        case "LINK_BLOCK":
            return "Khóa gửi đường dẫn";

        default:
            return "Hạn chế trò chuyện";
    }
}

function getStatusLabel(
    status:
        MockRestrictionDetail["status"],
) {
    switch (status) {
        case "ACTIVE":
            return "Đang áp dụng";

        case "EXPIRED":
            return "Đã hết hạn";

        case "REMOVED":
            return "Đã gỡ";

        default:
            return status;
    }
}

function RestrictionStatusBadge({
    status,
}: {
    status:
    MockRestrictionDetail["status"];
}) {
    if (status === "ACTIVE") {
        return (
            <View className="rounded-lg bg-red-50 px-2.5 py-1">
                <Text className="text-[10px] font-black text-danger">
                    ĐANG ÁP DỤNG
                </Text>
            </View>
        );
    }

    if (status === "EXPIRED") {
        return (
            <View className="rounded-lg bg-amber-50 px-2.5 py-1">
                <Text className="text-[10px] font-black text-amber-700">
                    HẾT HẠN
                </Text>
            </View>
        );
    }

    return (
        <View className="rounded-lg bg-emerald-50 px-2.5 py-1">
            <Text className="text-[10px] font-black text-success">
                ĐÃ GỠ
            </Text>
        </View>
    );
}
