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
    Flag,
    LockKeyhole,
    MessageCircleMore,
    MessageSquareText,
    ShieldAlert,
    Store,
    UserRound,
    Users,
    XCircle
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
    NativeStackNavigationProp<AdminStackParamList>;

type AdminChatReportDetailRouteProp =
    RouteProp<
        AdminStackParamList,
        "AdminChatReportDetail"
    >;

type ReportStatus =
    | "PENDING"
    | "REVIEWING"
    | "RESOLVED"
    | "REJECTED";

type EvidenceType =
    | "MESSAGE"
    | "IMAGE"
    | "FILE"
    | "LINK";

type ReportEvidence = {
    id: string;

    type: EvidenceType;

    title: string;

    description: string;
};

type MockReportDetail = {
    reportId: string;

    status: ReportStatus;

    createdAt: string;

    reason: string;

    description: string;

    reporterId: number;

    reporterName: string;

    reporterRole: string;

    accusedId: number;

    accusedName: string;

    accusedRole:
    | "USER"
    | "PROVIDER";

    roomId: string;

    bookingId?: number;

    bookingCode?: string;

    providerId?: number;

    providerName?: string;

    userId?: number;

    userName?: string;

    staffId?: number;

    staffName?: string;

    evidences: ReportEvidence[];
};

/* =========================
   MOCK DATA
========================= */

const MOCK_REPORT_DETAILS: Record<
    string,
    MockReportDetail
> = {
    "RP-0082": {
        reportId: "RP-0082",

        status: "PENDING",

        createdAt:
            "08/08/2026 · 10:45",

        reason:
            "Giao dịch ngoài nền tảng",

        description:
            "Khách hàng báo cáo nhà cung cấp yêu cầu liên hệ và thanh toán trực tiếp ngoài Ocean.",

        reporterId: 7,

        reporterName:
            "Nguyễn Minh Thư",

        reporterRole:
            "Khách hàng",

        accusedId: 201,

        accusedName:
            "Minh Anh Home Care",

        accusedRole:
            "PROVIDER",

        roomId:
            "CR-0241",

        bookingId:
            501,

        bookingCode:
            "BK-20260806-0501",

        providerId:
            201,

        providerName:
            "Minh Anh Home Care",

        userId:
            7,

        userName:
            "Nguyễn Minh Thư",

        staffId:
            301,

        staffName:
            "Trần Văn B",

        evidences: [
            {
                id: "MSG-1452",

                type:
                    "MESSAGE",

                title:
                    "Tin nhắn chia sẻ số điện thoại",

                description:
                    "Nội dung có dấu hiệu chuyển trao đổi ra ngoài Ocean.",
            },
            {
                id: "MSG-1448",

                type:
                    "MESSAGE",

                title:
                    "Tin nhắn đề nghị thanh toán trực tiếp",

                description:
                    "Nhà cung cấp đề cập mức giá khác nếu thanh toán ngoài nền tảng.",
            },
            {
                id: "IMG-0328",

                type:
                    "IMAGE",

                title:
                    "Hình ảnh được đính kèm",

                description:
                    "Bằng chứng hình ảnh liên quan đến nội dung báo cáo.",
            },
        ],
    },
};

const DEFAULT_REPORT =
    MOCK_REPORT_DETAILS["RP-0082"];

/* =========================
   SCREEN
========================= */

export default function AdminChatReportDetailScreen() {
    const navigation =
        useNavigation<AdminNavigationProp>();

    const route =
        useRoute<AdminChatReportDetailRouteProp>();

    const reportId =
        route.params
            ?.reportId ??
        "RP-0082";

    const report =
        MOCK_REPORT_DETAILS[
        reportId
        ] ??
        DEFAULT_REPORT;

    return (
        <AdminLayout>
            <AdminPageHeader
                title="Chi tiết báo cáo"
                subtitle={
                    report.reportId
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
                            <Flag
                                size={22}
                                color="#2F416D"
                                strokeWidth={2}
                            />
                        </View>

                        <View className="flex-1">
                            <View className="flex-row items-start justify-between gap-3">
                                <View className="flex-1">
                                    <Text className="text-lg font-black text-text">
                                        {
                                            report.reportId
                                        }
                                    </Text>

                                    <Text className="mt-1 text-xs font-bold text-primary">
                                        Báo cáo vi phạm
                                    </Text>
                                </View>

                                <ReportStatusBadge
                                    status={
                                        report.status
                                    }
                                />
                            </View>

                            <View className="mt-4 flex-row items-center gap-2">
                                <Clock3
                                    size={15}
                                    color="#64748B"
                                />

                                <Text className="text-xs text-text-secondary">
                                    {
                                        report.createdAt
                                    }
                                </Text>
                            </View>
                        </View>
                    </View>
                </View>

                {/* Nội dung báo cáo */}
                <AdminSection
                    title="Nội dung báo cáo"
                    description="Lý do và mô tả từ người báo cáo"
                >
                    <View className="rounded-2xl border border-border bg-white p-4">
                        <Text className="text-xs font-semibold text-text-secondary">
                            Lý do
                        </Text>

                        <Text className="mt-1 text-sm font-black text-text">
                            {
                                report.reason
                            }
                        </Text>

                        <View className="my-4 h-px bg-border" />

                        <Text className="text-xs font-semibold text-text-secondary">
                            Mô tả
                        </Text>

                        <Text className="mt-2 text-sm leading-6 text-text">
                            {
                                report.description
                            }
                        </Text>
                    </View>
                </AdminSection>

                {/* Người liên quan */}
                <AdminSection
                    title="Các bên liên quan"
                    description="Nhấn vào để xem hồ sơ tương ứng"
                >
                    <View className="overflow-hidden rounded-2xl border border-border bg-white">
                        <RelatedEntityItem
                            icon={UserRound}
                            label="Người báo cáo"
                            value={
                                report.reporterName
                            }
                            tag={
                                report.reporterRole
                            }
                            onPress={() => {
                                navigation.navigate(
                                    "AdminUserDetail",
                                    {
                                        userId:
                                            report.reporterId,
                                    },
                                );
                            }}
                        />

                        <RelatedEntityItem
                            icon={
                                report.accusedRole ===
                                    "PROVIDER"
                                    ? Store
                                    : UserRound
                            }
                            label="Người bị báo cáo"
                            value={
                                report.accusedName
                            }
                            tag={
                                report.accusedRole ===
                                    "PROVIDER"
                                    ? "NHÀ CUNG CẤP"
                                    : "NGƯỜI DÙNG"
                            }
                            showDivider={
                                false
                            }
                            onPress={() => {
                                if (
                                    report.accusedRole ===
                                    "PROVIDER"
                                ) {
                                    navigation.navigate(
                                        "AdminProviderDetail",
                                        {
                                            providerId:
                                                report.accusedId,
                                        },
                                    );

                                    return;
                                }

                                navigation.navigate(
                                    "AdminUserDetail",
                                    {
                                        userId:
                                            report.accusedId,
                                    },
                                );
                            }}
                        />
                    </View>
                </AdminSection>

                {/* Thông tin liên quan */}
                <AdminSection
                    title="Thông tin liên quan"
                    description="Phòng chat, Booking và các đối tượng liên quan"
                >
                    <View className="overflow-hidden rounded-2xl border border-border bg-white">
                        <RelatedEntityItem
                            icon={
                                MessageCircleMore
                            }
                            label="Phòng chat"
                            value={
                                report.roomId
                            }
                            tag="PHÒNG CHAT"
                            onPress={() => {
                                navigation.navigate(
                                    "AdminChatRoomDetail",
                                    {
                                        roomId:
                                            report.roomId,
                                    },
                                );
                            }}
                        />

                        {report.bookingId &&
                            report.bookingCode && (
                                <RelatedEntityItem
                                    icon={
                                        CalendarCheck2
                                    }
                                    label="Booking"
                                    value={
                                        report.bookingCode
                                    }
                                    tag="BOOKING"
                                    onPress={() => {
                                        navigation.navigate(
                                            "AdminBookingDetail",
                                            {
                                                bookingId:
                                                    report.bookingId!,
                                            },
                                        );
                                    }}
                                />
                            )}

                        {report.providerId &&
                            report.providerName && (
                                <RelatedEntityItem
                                    icon={
                                        Store
                                    }
                                    label="Nhà cung cấp"
                                    value={
                                        report.providerName
                                    }
                                    tag="NHÀ CUNG CẤP"
                                    onPress={() => {
                                        navigation.navigate(
                                            "AdminProviderDetail",
                                            {
                                                providerId:
                                                    report.providerId!,
                                            },
                                        );
                                    }}
                                />
                            )}

                        {report.userId &&
                            report.userName && (
                                <RelatedEntityItem
                                    icon={
                                        UserRound
                                    }
                                    label="Khách hàng"
                                    value={
                                        report.userName
                                    }
                                    tag="NGƯỜI DÙNG"
                                    onPress={() => {
                                        navigation.navigate(
                                            "AdminUserDetail",
                                            {
                                                userId:
                                                    report.userId!,
                                            },
                                        );
                                    }}
                                />
                            )}

                        {report.staffId &&
                            report.staffName && (
                                <RelatedEntityItem
                                    icon={
                                        Users
                                    }
                                    label="Nhân viên phụ trách"
                                    value={
                                        report.staffName
                                    }
                                    tag="NHÂN VIÊN"
                                    showDivider={
                                        false
                                    }
                                    onPress={() => {
                                        console.log(
                                            "Mở nhân viên:",
                                            report.staffId,
                                        );
                                    }}
                                />
                            )}
                    </View>
                </AdminSection>

                {/* Bằng chứng */}
                <AdminSection
                    title="Bằng chứng"
                    description="Nội dung được liên kết với báo cáo"
                >
                    <View className="overflow-hidden rounded-2xl border border-border bg-white">
                        {report.evidences.map(
                            (
                                evidence,
                                index,
                            ) => (
                                <EvidenceItem
                                    key={
                                        evidence.id
                                    }
                                    evidence={
                                        evidence
                                    }
                                    showDivider={
                                        index !==
                                        report.evidences.length -
                                        1
                                    }
                                    onPress={() => {
                                        navigation.navigate(
                                            "AdminChatMessageDetail",
                                            {
                                                contentId:
                                                    evidence.id,
                                            },
                                        );
                                    }}
                                />
                            ),
                        )}
                    </View>
                </AdminSection>

                {/* Cảnh báo */}
                <View className="mb-6 flex-row items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4">
                    <AlertTriangle
                        size={20}
                        color="#D97706"
                    />

                    <View className="flex-1">
                        <Text className="text-sm font-black text-amber-800">
                            Báo cáo cần xác minh
                        </Text>

                        <Text className="mt-1 text-xs leading-5 text-amber-700">
                            Cần kiểm tra bằng
                            chứng và ngữ cảnh
                            trước khi áp dụng
                            biện pháp hạn chế
                            đối với tài khoản
                            hoặc phòng chat.
                        </Text>
                    </View>
                </View>

                {/* Lịch sử */}
                <AdminSection
                    title="Lịch sử xử lý"
                    description="Tiến trình xử lý báo cáo"
                >
                    <View className="overflow-hidden rounded-2xl border border-border bg-white">
                        <HistoryItem
                            icon={Flag}
                            title="Báo cáo được tạo"
                            description="Người dùng gửi báo cáo vi phạm."
                            time="10:45"
                        />

                        <HistoryItem
                            icon={
                                ShieldAlert
                            }
                            title="Đưa vào hàng chờ"
                            description="Báo cáo đang chờ quản trị viên tiếp nhận."
                            time="10:45"
                            showDivider={
                                false
                            }
                        />
                    </View>
                </AdminSection>

                {/* Quyết định */}
                <AdminSection
                    title="Xử lý báo cáo"
                    description="Cập nhật trạng thái và quyết định quản trị"
                >
                    <View className="gap-3">
                        <Pressable
                            onPress={() => {
                                console.log(
                                    "Chuyển REVIEWING",
                                );
                            }}
                            className="flex-row items-center justify-center gap-2 rounded-xl border border-primary bg-white px-4 py-3.5 active:bg-cream"
                        >
                            <ShieldAlert
                                size={18}
                                color="#2F416D"
                            />

                            <Text className="text-sm font-bold text-primary">
                                Bắt đầu xem xét
                            </Text>
                        </Pressable>

                        <Pressable
                            onPress={() => {
                                console.log(
                                    "Xác nhận vi phạm",
                                );
                            }}
                            className="flex-row items-center justify-center gap-2 rounded-xl bg-primary px-4 py-3.5 active:opacity-90"
                        >
                            <CheckCircle2
                                size={18}
                                color="#FFFFFF"
                            />

                            <Text className="text-sm font-black text-white">
                                Xác nhận vi phạm
                            </Text>
                        </Pressable>

                        <Pressable
                            onPress={() => {
                                console.log(
                                    "Từ chối báo cáo",
                                );
                            }}
                            className="flex-row items-center justify-center gap-2 rounded-xl border border-border bg-white px-4 py-3.5 active:bg-cream"
                        >
                            <XCircle
                                size={18}
                                color="#64748B"
                            />

                            <Text className="text-sm font-bold text-text">
                                Từ chối báo cáo
                            </Text>
                        </Pressable>
                    </View>
                </AdminSection>

                {/* Biện pháp */}
                <AdminSection
                    title="Biện pháp quản trị"
                    description="Áp dụng khi đã xác nhận có vi phạm"
                >
                    <View className="gap-3">
                        <Pressable
                            onPress={() => {
                                console.log(
                                    "Cảnh cáo",
                                );
                            }}
                            className="flex-row items-center justify-center gap-2 rounded-xl border border-border bg-white px-4 py-3.5 active:bg-cream"
                        >
                            <AlertTriangle
                                size={18}
                                color="#D97706"
                            />

                            <Text className="text-sm font-bold text-text">
                                Cảnh cáo tài khoản
                            </Text>
                        </Pressable>

                        <Pressable
                            onPress={() => {
                                console.log(
                                    "Khóa phòng",
                                );
                            }}
                            className="flex-row items-center justify-center gap-2 rounded-xl border border-danger bg-white px-4 py-3.5 active:bg-red-50"
                        >
                            <LockKeyhole
                                size={18}
                                color="#DC2626"
                            />

                            <Text className="text-sm font-bold text-danger">
                                Khóa phòng chat
                            </Text>
                        </Pressable>

                        <Pressable
                            onPress={() => {
                                console.log(
                                    "Cấm chat",
                                );
                            }}
                            className="flex-row items-center justify-center gap-2 rounded-xl bg-danger px-4 py-3.5 active:opacity-90"
                        >
                            <Ban
                                size={18}
                                color="#FFFFFF"
                            />

                            <Text className="text-sm font-black text-white">
                                Hạn chế trò chuyện
                            </Text>
                        </Pressable>
                    </View>
                </AdminSection>
            </AdminScreenContainer>
        </AdminLayout>
    );
}

/* =========================
   STATUS
========================= */

function ReportStatusBadge({
    status,
}: {
    status: ReportStatus;
}) {
    if (status === "PENDING") {
        return (
            <View className="rounded-lg bg-amber-50 px-2.5 py-1">
                <Text className="text-[10px] font-black text-amber-700">
                    CHỜ XỬ LÝ
                </Text>
            </View>
        );
    }

    if (status === "REVIEWING") {
        return (
            <View className="rounded-lg bg-sky px-2.5 py-1">
                <Text className="text-[10px] font-black text-primary">
                    ĐANG XEM
                </Text>
            </View>
        );
    }

    if (status === "RESOLVED") {
        return (
            <View className="rounded-lg bg-emerald-50 px-2.5 py-1">
                <Text className="text-[10px] font-black text-success">
                    ĐÃ XỬ LÝ
                </Text>
            </View>
        );
    }

    return (
        <View className="rounded-lg bg-slate-100 px-2.5 py-1">
            <Text className="text-[10px] font-black text-slate-600">
                TỪ CHỐI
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

    showDivider?: boolean;

    onPress?: () => void;
};

function RelatedEntityItem({
    icon: Icon,
    label,
    value,
    tag,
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
   EVIDENCE
========================= */

function EvidenceItem({
    evidence,
    showDivider = true,
    onPress,
}: {
    evidence: ReportEvidence;

    showDivider?: boolean;

    onPress?: () => void;
}) {
    return (
        <Pressable
            onPress={onPress}
            className={`flex-row items-start gap-3 px-4 py-4 active:bg-cream ${showDivider
                ? "border-b border-border"
                : ""
                }`}
        >
            <View className="h-10 w-10 items-center justify-center rounded-xl bg-sky">
                <MessageSquareText
                    size={18}
                    color="#2F416D"
                />
            </View>

            <View className="flex-1">
                <View className="flex-row items-center gap-2">
                    <Text className="text-[11px] font-black text-primary">
                        {evidence.id}
                    </Text>

                    <View className="rounded-md bg-background px-2 py-0.5">
                        <Text className="text-[9px] font-bold text-text-secondary">
                            {evidence.type}
                        </Text>
                    </View>
                </View>

                <Text className="mt-2 text-sm font-bold text-text">
                    {evidence.title}
                </Text>

                <Text
                    numberOfLines={2}
                    className="mt-1 text-xs leading-5 text-text-secondary"
                >
                    {evidence.description}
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
