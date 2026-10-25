import type { RouteProp } from "@react-navigation/native";
import type {
    LucideIcon,
} from "lucide-react-native";

import {
    AlertTriangle,
    Ban,
    CalendarCheck2,
    CheckCircle2,
    ChevronRight,
    Clock3,
    EyeOff,
    Flag,
    MessageCircleMore,
    MessageSquareText,
    RotateCcw,
    ShieldAlert,
    Store,
    Trash2,
    UserRound,
    Users,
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

import AdminChatViolationInfoRow from "../../../components/admin/chat-room-management/messages/AdminChatViolationInfoRow";

import AdminLayout from "../../../layouts/AdminLayout";

import type {
    AdminStackParamList,
} from "../../../navigation/types";

type AdminNavigationProp =
    NativeStackNavigationProp<AdminStackParamList>;

type AdminChatMessageDetailRouteProp =
    RouteProp<
        AdminStackParamList,
        "AdminChatMessageDetail"
    >;

type ChatRoomType =
    | "BOOKING"
    | "PROVIDER_INTERNAL"
    | "STAFF_PROVIDER"
    | "PROVIDER_CUSTOMER";

type MockContentDetail = {
    contentId: string;

    contentType:
    | "MESSAGE"
    | "IMAGE"
    | "FILE"
    | "LINK";

    contentTypeLabel: string;

    roomId: string;

    roomType: ChatRoomType;

    roomTypeLabel: string;

    senderName: string;

    senderRole: string;

    createdAt: string;

    content: string;

    detectionType: string;

    violationGroup: string;

    severity: string;

    confidence: string;

    source: string;

    warningTitle: string;

    warningDescription: string;

    bookingId?: number;
    bookingCode?: string;
    bookingStatus?: string;

    userId?: number;
    userName?: string;

    providerId?: number;
    providerName?: string;

    staffId?: number;
    staffName?: string;
};

/* =========================
   MOCK DATA
========================= */

const MOCK_CONTENT_DETAILS: Record<
    string,
    MockContentDetail
> = {
    "MSG-1452": {
        contentId: "MSG-1452",

        contentType:
            "MESSAGE",

        contentTypeLabel:
            "Tin nhắn",

        roomId:
            "CR-0241",

        roomType:
            "BOOKING",

        roomTypeLabel:
            "Phòng theo Booking",

        senderName:
            "Nguyễn Minh Thư",

        senderRole:
            "Khách hàng",

        createdAt:
            "08/08/2026 · 10:42",

        content:
            "Bạn gọi cho mình theo số 09xx xxx xxx để trao đổi nhanh hơn nhé.",

        detectionType:
            "PHONE",

        violationGroup:
            "Chia sẻ thông tin liên hệ",

        severity:
            "Trung bình",

        confidence:
            "94%",

        source:
            "Hệ thống kiểm duyệt",

        warningTitle:
            "Có dấu hiệu trao đổi ngoài nền tảng",

        warningDescription:
            "Nội dung có chứa thông tin liên hệ có thể được sử dụng để chuyển cuộc trao đổi ra ngoài Ocean.",

        bookingId:
            501,

        bookingCode:
            "BK-20260806-0501",

        bookingStatus:
            "IN_PROGRESS",

        userId:
            7,

        userName:
            "Nguyễn Minh Thư",

        providerId:
            201,

        providerName:
            "Minh Anh Home Care",

        staffId:
            301,

        staffName:
            "Trần Văn B",
    },

    "MSG-1448": {
        contentId:
            "MSG-1448",

        contentType:
            "MESSAGE",

        contentTypeLabel:
            "Tin nhắn",

        roomId:
            "CR-0242",

        roomType:
            "PROVIDER_CUSTOMER",

        roomTypeLabel:
            "Nhà cung cấp ↔ Khách hàng",

        senderName:
            "Ocean Cleaning",

        senderRole:
            "Nhà cung cấp",

        createdAt:
            "08/08/2026 · 10:31",

        content:
            "Nếu thanh toán trực tiếp thì bên mình có thể hỗ trợ giá khác.",

        detectionType:
            "OFF_PLATFORM",

        violationGroup:
            "Giao dịch ngoài nền tảng",

        severity:
            "Cao",

        confidence:
            "91%",

        source:
            "Hệ thống kiểm duyệt",

        warningTitle:
            "Nghi giao dịch ngoài Ocean",

        warningDescription:
            "Nội dung có dấu hiệu hướng người dùng thanh toán hoặc giao dịch trực tiếp ngoài nền tảng.",

        userId:
            7,

        userName:
            "Nguyễn Minh Thư",

        providerId:
            201,

        providerName:
            "Ocean Cleaning",
    },
};

const DEFAULT_CONTENT =
    MOCK_CONTENT_DETAILS[
    "MSG-1452"
    ];

/* =========================
   SCREEN
========================= */

export default function AdminChatMessageDetailScreen() {
    const navigation =
        useNavigation<AdminNavigationProp>();

    const route =
        useRoute<AdminChatMessageDetailRouteProp>();

    const contentId =
        route.params
            ?.contentId ??
        "MSG-1452";

    const detail =
        MOCK_CONTENT_DETAILS[
        contentId
        ] ??
        DEFAULT_CONTENT;

    return (
        <AdminLayout>
            <AdminPageHeader
                title="Chi tiết nội dung"
                subtitle={
                    contentId
                }
                onBack={() => {
                    navigation.goBack();
                }}
            />

            <AdminScreenContainer>
                {/* Summary */}
                <View className="mb-6 rounded-2xl border border-border bg-white p-4">
                    <View className="flex-row items-start gap-3">
                        <View className="h-12 w-12 items-center justify-center rounded-2xl bg-sky">
                            <MessageSquareText
                                size={
                                    22
                                }
                                color="#2F416D"
                                strokeWidth={
                                    2
                                }
                            />
                        </View>

                        <View className="flex-1">
                            <View className="flex-row items-start justify-between gap-3">
                                <View className="flex-1">
                                    <Text className="text-lg font-black text-text">
                                        {
                                            detail.contentId
                                        }
                                    </Text>

                                    <Text className="mt-1 text-xs font-bold text-primary">
                                        {
                                            detail.contentTypeLabel
                                        }
                                    </Text>
                                </View>

                                <View className="rounded-lg bg-amber-50 px-2.5 py-1">
                                    <Text className="text-[10px] font-black text-amber-700">
                                        GẮN
                                        CỜ
                                    </Text>
                                </View>
                            </View>

                            <View className="mt-4 flex-row items-center gap-2">
                                <MessageCircleMore
                                    size={
                                        15
                                    }
                                    color="#64748B"
                                />

                                <Text className="text-xs text-text-secondary">
                                    Phòng{" "}
                                    {
                                        detail.roomId
                                    }
                                </Text>
                            </View>

                            <View className="mt-2 flex-row items-center gap-2">
                                <UserRound
                                    size={
                                        15
                                    }
                                    color="#64748B"
                                />

                                <Text className="text-xs text-text-secondary">
                                    {
                                        detail.senderName
                                    }
                                </Text>
                            </View>

                            <View className="mt-2 flex-row items-center gap-2">
                                <Clock3
                                    size={
                                        15
                                    }
                                    color="#64748B"
                                />

                                <Text className="text-xs text-text-secondary">
                                    {
                                        detail.createdAt
                                    }
                                </Text>
                            </View>
                        </View>
                    </View>
                </View>

                {/* Nội dung */}
                <AdminSection
                    title="Nội dung"
                    description="Nội dung đang được yêu cầu kiểm tra"
                >
                    <View className="rounded-2xl border border-border bg-white p-4">
                        <Text className="text-[11px] font-bold uppercase tracking-wide text-text-secondary">
                            {
                                detail.contentTypeLabel
                            }
                        </Text>

                        <Text className="mt-3 text-sm leading-6 text-text">
                            {
                                detail.content
                            }
                        </Text>
                    </View>
                </AdminSection>

                {/* Phân tích */}
                <AdminSection
                    title="Phân tích vi phạm"
                    description="Kết quả phát hiện từ hệ thống"
                >
                    <View className="overflow-hidden rounded-2xl border border-border bg-white">
                        <AdminChatViolationInfoRow
                            label="Loại phát hiện"
                            value={
                                detail.detectionType
                            }
                        />

                        <AdminChatViolationInfoRow
                            label="Nhóm vi phạm"
                            value={
                                detail.violationGroup
                            }
                        />

                        <AdminChatViolationInfoRow
                            label="Mức độ"
                            value={
                                detail.severity
                            }
                        />

                        <AdminChatViolationInfoRow
                            label="Confidence"
                            value={
                                detail.confidence
                            }
                        />

                        <AdminChatViolationInfoRow
                            label="Nguồn phát hiện"
                            value={
                                detail.source
                            }
                            showDivider={
                                false
                            }
                        />
                    </View>
                </AdminSection>

                {/* Warning */}
                <View className="mb-6 flex-row items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-4">
                    <AlertTriangle
                        size={
                            20
                        }
                        color="#D97706"
                    />

                    <View className="flex-1">
                        <Text className="text-sm font-black text-amber-800">
                            {
                                detail.warningTitle
                            }
                        </Text>

                        <Text className="mt-1 text-xs leading-5 text-amber-700">
                            {
                                detail.warningDescription
                            }
                        </Text>
                    </View>
                </View>

                {/* Room context */}
                <AdminSection
                    title="Thông tin liên quan"
                    description="Nhấn vào đối tượng để xem chi tiết"
                >
                    <View className="overflow-hidden rounded-2xl border border-border bg-white">
                        {/* Room Type */}
                        <RoomTypeInfo
                            value={
                                detail.roomTypeLabel
                            }
                        />

                        {/* BOOKING ROOM */}
                        {detail.roomType ===
                            "BOOKING" && (
                                <>
                                    {detail.bookingId &&
                                        detail.bookingCode && (
                                            <RelatedEntityItem
                                                icon={
                                                    CalendarCheck2
                                                }
                                                label="Booking"
                                                value={
                                                    detail.bookingCode
                                                }
                                                tag="BOOKING"
                                                secondaryValue={
                                                    detail.bookingStatus
                                                }
                                                onPress={() => {
                                                    navigation.navigate(
                                                        "AdminBookingDetail",
                                                        {
                                                            bookingId:
                                                                detail.bookingId!,
                                                        },
                                                    );
                                                }}
                                            />
                                        )}

                                    {detail.userId &&
                                        detail.userName && (
                                            <RelatedEntityItem
                                                icon={
                                                    UserRound
                                                }
                                                label="Khách hàng"
                                                value={
                                                    detail.userName
                                                }
                                                tag="NGƯỜI DÙNG"
                                                onPress={() => {
                                                    navigation.navigate(
                                                        "AdminUserDetail",
                                                        {
                                                            userId:
                                                                detail.userId!,
                                                        },
                                                    );
                                                }}
                                            />
                                        )}

                                    {detail.providerId &&
                                        detail.providerName && (
                                            <RelatedEntityItem
                                                icon={
                                                    Store
                                                }
                                                label="Nhà cung cấp"
                                                value={
                                                    detail.providerName
                                                }
                                                tag="NHÀ CUNG CẤP"
                                                onPress={() => {
                                                    navigation.navigate(
                                                        "AdminProviderDetail",
                                                        {
                                                            providerId:
                                                                detail.providerId!,
                                                        },
                                                    );
                                                }}
                                            />
                                        )}

                                    {detail.staffId &&
                                        detail.staffName && (
                                            <RelatedEntityItem
                                                icon={
                                                    Users
                                                }
                                                label="Nhân viên phụ trách"
                                                value={
                                                    detail.staffName
                                                }
                                                tag="NHÂN VIÊN"
                                                showDivider={
                                                    false
                                                }
                                                onPress={() => {
                                                    console.log(
                                                        "Mở nhân viên:",
                                                        detail.staffId,
                                                    );
                                                }}
                                            />
                                        )}
                                </>
                            )}

                        {/* PROVIDER ↔ CUSTOMER */}
                        {detail.roomType ===
                            "PROVIDER_CUSTOMER" && (
                                <>
                                    {detail.userId &&
                                        detail.userName && (
                                            <RelatedEntityItem
                                                icon={
                                                    UserRound
                                                }
                                                label="Khách hàng"
                                                value={
                                                    detail.userName
                                                }
                                                tag="NGƯỜI DÙNG"
                                                onPress={() => {
                                                    navigation.navigate(
                                                        "AdminUserDetail",
                                                        {
                                                            userId:
                                                                detail.userId!,
                                                        },
                                                    );
                                                }}
                                            />
                                        )}

                                    {detail.providerId &&
                                        detail.providerName && (
                                            <RelatedEntityItem
                                                icon={
                                                    Store
                                                }
                                                label="Nhà cung cấp"
                                                value={
                                                    detail.providerName
                                                }
                                                tag="NHÀ CUNG CẤP"
                                                showDivider={
                                                    false
                                                }
                                                onPress={() => {
                                                    navigation.navigate(
                                                        "AdminProviderDetail",
                                                        {
                                                            providerId:
                                                                detail.providerId!,
                                                        },
                                                    );
                                                }}
                                            />
                                        )}
                                </>
                            )}

                        {/* PROVIDER INTERNAL */}
                        {detail.roomType ===
                            "PROVIDER_INTERNAL" && (
                                <>
                                    {detail.providerId &&
                                        detail.providerName && (
                                            <RelatedEntityItem
                                                icon={
                                                    Store
                                                }
                                                label="Nhà cung cấp"
                                                value={
                                                    detail.providerName
                                                }
                                                tag="NHÀ CUNG CẤP"
                                                showDivider={
                                                    false
                                                }
                                                onPress={() => {
                                                    navigation.navigate(
                                                        "AdminProviderDetail",
                                                        {
                                                            providerId:
                                                                detail.providerId!,
                                                        },
                                                    );
                                                }}
                                            />
                                        )}
                                </>
                            )}

                        {/* STAFF ↔ PROVIDER */}
                        {detail.roomType ===
                            "STAFF_PROVIDER" && (
                                <>
                                    {detail.providerId &&
                                        detail.providerName && (
                                            <RelatedEntityItem
                                                icon={
                                                    Store
                                                }
                                                label="Nhà cung cấp"
                                                value={
                                                    detail.providerName
                                                }
                                                tag="NHÀ CUNG CẤP"
                                                onPress={() => {
                                                    navigation.navigate(
                                                        "AdminProviderDetail",
                                                        {
                                                            providerId:
                                                                detail.providerId!,
                                                        },
                                                    );
                                                }}
                                            />
                                        )}

                                    {detail.staffId &&
                                        detail.staffName && (
                                            <RelatedEntityItem
                                                icon={
                                                    Users
                                                }
                                                label="Nhân viên"
                                                value={
                                                    detail.staffName
                                                }
                                                tag="NHÂN VIÊN"
                                                showDivider={
                                                    false
                                                }
                                                onPress={() => {
                                                    console.log(
                                                        "Mở nhân viên:",
                                                        detail.staffId,
                                                    );
                                                }}
                                            />
                                        )}
                                </>
                            )}
                    </View>
                </AdminSection>

                {/* History */}
                <AdminSection
                    title="Lịch sử xử lý"
                    description="Các thay đổi liên quan đến nội dung"
                >
                    <View className="overflow-hidden rounded-2xl border border-border bg-white">
                        <HistoryItem
                            icon={
                                ShieldAlert
                            }
                            title="Nội dung bị gắn cờ"
                            description="Hệ thống phát hiện dấu hiệu vi phạm."
                            time="10:42"
                        />

                        <HistoryItem
                            icon={
                                Flag
                            }
                            title="Đưa vào hàng chờ kiểm duyệt"
                            description="Nội dung đang chờ quản trị viên xem xét."
                            time="10:42"
                            showDivider={
                                false
                            }
                        />
                    </View>
                </AdminSection>

                {/* Actions */}
                <AdminSection
                    title="Xử lý nội dung"
                    description="Chọn biện pháp quản trị phù hợp"
                >
                    <View className="gap-3">
                        <Pressable
                            onPress={() => {
                                console.log(
                                    "Không vi phạm",
                                );
                            }}
                            className="flex-row items-center justify-center gap-2 rounded-xl border border-border bg-white px-4 py-3.5 active:bg-cream"
                        >
                            <CheckCircle2
                                size={
                                    18
                                }
                                color="#059669"
                            />

                            <Text className="text-sm font-bold text-success">
                                Không vi phạm
                            </Text>
                        </Pressable>

                        <Pressable
                            onPress={() => {
                                console.log(
                                    "Ẩn nội dung",
                                );
                            }}
                            className="flex-row items-center justify-center gap-2 rounded-xl border border-primary bg-white px-4 py-3.5 active:bg-cream"
                        >
                            <EyeOff
                                size={
                                    18
                                }
                                color="#2F416D"
                            />

                            <Text className="text-sm font-bold text-primary">
                                Ẩn nội dung
                            </Text>
                        </Pressable>

                        <Pressable
                            onPress={() => {
                                console.log(
                                    "Khôi phục",
                                );
                            }}
                            className="flex-row items-center justify-center gap-2 rounded-xl border border-border bg-white px-4 py-3.5 active:bg-cream"
                        >
                            <RotateCcw
                                size={
                                    18
                                }
                                color="#64748B"
                            />

                            <Text className="text-sm font-bold text-text">
                                Khôi phục
                            </Text>
                        </Pressable>

                        <Pressable
                            onPress={() => {
                                console.log(
                                    "Xóa mềm",
                                );
                            }}
                            className="flex-row items-center justify-center gap-2 rounded-xl bg-danger px-4 py-3.5 active:opacity-90"
                        >
                            <Trash2
                                size={
                                    18
                                }
                                color="#FFFFFF"
                            />

                            <Text className="text-sm font-black text-white">
                                Xóa mềm
                            </Text>
                        </Pressable>
                    </View>
                </AdminSection>

                <View className="mb-5 flex-row items-start gap-3 rounded-2xl border border-sky bg-sky/40 p-4">
                    <Ban
                        size={
                            19
                        }
                        color="#2F416D"
                    />

                    <Text className="flex-1 text-xs leading-5 text-text-secondary">
                        Quản trị viên
                        chỉ được sử
                        dụng nội dung
                        cho mục đích
                        quản trị, xử
                        lý vi phạm,
                        báo cáo hoặc
                        tranh chấp.
                    </Text>
                </View>
            </AdminScreenContainer>
        </AdminLayout>
    );
}

/* =========================
   ROOM TYPE
========================= */

function RoomTypeInfo({
    value,
}: {
    value: string;
}) {
    return (
        <View className="border-b border-border px-4 py-4">
            <Text className="text-xs font-semibold text-text-secondary">
                Loại phòng
            </Text>

            <Text className="mt-1 text-sm font-bold text-text">
                {value}
            </Text>
        </View>
    );
}

/* =========================
   RELATED ENTITY
========================= */

type RelatedEntityItemProps = {
    icon: LucideIcon;

    label: string;

    value: string;

    tag: string;

    secondaryValue?: string;

    showDivider?: boolean;

    onPress?: () => void;
};

function RelatedEntityItem({
    icon: Icon,
    label,
    value,
    tag,
    secondaryValue,
    showDivider = true,
    onPress,
}: RelatedEntityItemProps) {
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
                    size={
                        18
                    }
                    color="#2F416D"
                    strokeWidth={
                        2
                    }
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
                    numberOfLines={
                        1
                    }
                    className="mt-1 text-sm font-bold text-text"
                >
                    {value}
                </Text>

                {secondaryValue && (
                    <Text className="mt-1 text-[11px] font-semibold text-text-secondary">
                        {
                            secondaryValue
                        }
                    </Text>
                )}
            </View>

            <ChevronRight
                size={
                    18
                }
                color="#64748B"
            />
        </Pressable>
    );
}

/* =========================
   HISTORY
========================= */

type HistoryItemProps = {
    icon: LucideIcon;

    title: string;

    description: string;

    time: string;

    showDivider?: boolean;
};

function HistoryItem({
    icon: Icon,
    title,
    description,
    time,
    showDivider = true,
}: HistoryItemProps) {
    return (
        <View
            className={`flex-row items-start gap-3 px-4 py-4 ${showDivider
                ? "border-b border-border"
                : ""
                }`}
        >
            <View className="h-10 w-10 items-center justify-center rounded-xl bg-sky">
                <Icon
                    size={
                        18
                    }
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
                    {
                        description
                    }
                </Text>
            </View>
        </View>
    );
}
