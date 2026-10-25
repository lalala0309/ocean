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
    FileCheck2,
    Gavel,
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

import AdminComplaintEvidenceGroup, {
    type ComplaintEvidenceData,
} from "../../../components/admin/complaints/AdminComplaintEvidenceGroup";

import AdminLayout from "../../../layouts/AdminLayout";

import type {
    AdminStackParamList,
} from "../../../navigation/types";

type AdminNavigationProp =
    NativeStackNavigationProp<
        AdminStackParamList
    >;

type DetailRoute =
    RouteProp<
        AdminStackParamList,
        "AdminComplaintDetail"
    >;

type ComplaintStatus =
    | "NEW"
    | "UNDER_REVIEW"
    | "RESOLVED"
    | "REJECTED";

type ComplaintDecision =
    | "APPROVED_COMPLAINT"
    | "REJECTED_COMPLAINT";

type ComplaintDetail = {
    complaintId: number;

    code: string;

    title: string;

    description: string;

    status:
    ComplaintStatus;

    priority:
    "LOW"
    | "MEDIUM"
    | "HIGH"
    | "URGENT";

    createdAt: string;

    customerId: number;
    customerName: string;

    providerId: number;
    providerName: string;

    bookingId: number;
    bookingCode: string;

    staffId?: number;
    staffName?: string;

    serviceId: number;
    serviceName: string;

    evidences:
    ComplaintEvidenceData[];

    decision?:
    ComplaintDecision;

    decisionNote?: string;

    penaltyType?:
    | "WARNING"
    | "TEMPORARY_SUSPENSION"
    | "PERMANENT_BAN";

    resolvedAt?: string;
};

const MOCK_DETAIL: ComplaintDetail = {
    complaintId: 81,

    code: "KN81",

    title:
        "Nhà cung cấp không thực hiện đúng nội dung dịch vụ",

    description:
        "Khách hàng phản ánh chất lượng thực tế không đúng với nội dung dịch vụ đã đặt và yêu cầu Ocean thẩm định lại toàn bộ Booking.",

    status:
        "UNDER_REVIEW",

    priority:
        "HIGH",

    createdAt:
        "08/08/2026 · 21:20",

    customerId: 7,

    customerName:
        "Nguyễn Minh Thư",

    providerId: 201,

    providerName:
        "Minh Anh Home Care",

    bookingId: 501,

    bookingCode:
        "BK-20260806-0501",

    staffId: 301,

    staffName:
        "Trần Văn B",

    serviceId: 101,

    serviceName:
        "Vệ sinh nhà ở",

    evidences: [
        {
            party:
                "CUSTOMER",

            name:
                "Nguyễn Minh Thư",

            submittedAt:
                "08/08 · 21:20",

            statement:
                "Dịch vụ thực hiện thiếu nhiều hạng mục đã thỏa thuận. Tôi đã chụp lại tình trạng sau khi nhân viên rời đi.",

            images: [
                "https://images.unsplash.com/photo-1581578731548-c64695cc6952?w=900",
                "https://images.unsplash.com/photo-1527515637462-cff94eecc1ac?w=900",
            ],

            files: [
                {
                    id:
                        "EV-C01",

                    name:
                        "hoa-don-va-noi-dung-booking.pdf",
                },
            ],
        },

        {
            party:
                "PROVIDER",

            name:
                "Minh Anh Home Care",

            submittedAt:
                "08/08 · 22:05",

            statement:
                "Nhà cung cấp xác nhận nhân viên đã thực hiện đầy đủ phạm vi công việc và cung cấp hình ảnh tại thời điểm hoàn thành.",

            images: [
                "https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=900",
            ],
        },

        {
            party:
                "STAFF",

            name:
                "Trần Văn B",

            submittedAt:
                "08/08 · 22:18",

            statement:
                "Tôi là nhân viên trực tiếp thực hiện Booking. Tôi đã hoàn thành các hạng mục được giao và gửi ảnh trước khi rời địa điểm.",

            images: [
                "https://images.unsplash.com/photo-1585421514738-01798e348b17?w=900",
            ],
        },
    ],
};

export default function AdminComplaintDetailScreen() {
    const navigation =
        useNavigation<AdminNavigationProp>();

    const route =
        useRoute<DetailRoute>();

    const complaint =
        MOCK_DETAIL;

    return (
        <AdminLayout>
            <AdminPageHeader
                title="Chi tiết tranh chấp"
                subtitle={
                    complaint.code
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
                            <Gavel
                                size={22}
                                color="#2F416D"
                            />
                        </View>

                        <View className="flex-1">
                            <View className="flex-row items-start justify-between gap-3">
                                <View className="flex-1">
                                    <Text className="text-lg font-black text-text">
                                        {
                                            complaint.code
                                        }
                                    </Text>

                                    <Text
                                        numberOfLines={
                                            2
                                        }
                                        className="mt-1 text-sm font-bold text-text"
                                    >
                                        {
                                            complaint.title
                                        }
                                    </Text>
                                </View>

                                <View className="rounded-lg bg-sky px-2.5 py-1">
                                    <Text className="text-[9px] font-black text-primary">
                                        ĐANG XỬ LÝ
                                    </Text>
                                </View>
                            </View>

                            <View className="mt-3 flex-row items-center gap-2">
                                <Clock3
                                    size={14}
                                    color="#64748B"
                                />

                                <Text className="text-xs text-text-secondary">
                                    {
                                        complaint.createdAt
                                    }
                                </Text>
                            </View>
                        </View>
                    </View>
                </View>

                {/* Complaint */}
                <AdminSection
                    title="Nội dung khiếu nại"
                    description="Thông tin do bên khiếu nại cung cấp"
                >
                    <View className="rounded-2xl border border-border bg-white p-4">
                        <Text className="text-sm leading-6 text-text">
                            {
                                complaint.description
                            }
                        </Text>
                    </View>
                </AdminSection>

                {/* Related */}
                <AdminSection
                    title="Thông tin liên quan"
                    description="Nhấn để mở hồ sơ tương ứng"
                >
                    <View className="overflow-hidden rounded-2xl border border-border bg-white">
                        <RelatedItem
                            icon={
                                UserRound
                            }
                            label="Khách hàng"
                            value={
                                complaint.customerName
                            }
                            tag="NGƯỜI DÙNG"
                            onPress={() => {
                                navigation.navigate(
                                    "AdminUserDetail",
                                    {
                                        userId:
                                            complaint.customerId,
                                    },
                                );
                            }}
                        />

                        <RelatedItem
                            icon={Store}
                            label="Nhà cung cấp"
                            value={
                                complaint.providerName
                            }
                            tag="NHÀ CUNG CẤP"
                            onPress={() => {
                                navigation.navigate(
                                    "AdminProviderDetail",
                                    {
                                        providerId:
                                            complaint.providerId,
                                    },
                                );
                            }}
                        />

                        <RelatedItem
                            icon={
                                CalendarCheck2
                            }
                            label="Booking"
                            value={
                                complaint.bookingCode
                            }
                            tag="BOOKING"
                            onPress={() => {
                                navigation.navigate(
                                    "AdminBookingDetail",
                                    {
                                        bookingId:
                                            complaint.bookingId,
                                    },
                                );
                            }}
                        />

                        <RelatedItem
                            icon={
                                FileCheck2
                            }
                            label="Dịch vụ"
                            value={
                                complaint.serviceName
                            }
                            tag="DỊCH VỤ"
                            onPress={() => {
                                navigation.navigate(
                                    "AdminProviderServiceDetail",
                                    {
                                        providerId:
                                            complaint.providerId,

                                        serviceId:
                                            complaint.serviceId,
                                    },
                                );
                            }}
                        />

                        {complaint.staffId &&
                            complaint.staffName && (
                                <RelatedItem
                                    icon={
                                        Users
                                    }
                                    label="Nhân viên thực hiện"
                                    value={
                                        complaint.staffName
                                    }
                                    tag="NHÂN VIÊN"
                                    showDivider={
                                        false
                                    }
                                    onPress={() => {
                                        console.log(
                                            "Chi tiết nhân viên",
                                            complaint.staffId,
                                        );
                                    }}
                                />
                            )}
                    </View>
                </AdminSection>

                {/* Evidence */}
                <AdminSection
                    title="Bằng chứng tranh chấp"
                    description="Đối chiếu thông tin từ các bên liên quan"
                >
                    {complaint.evidences.map(
                        (
                            evidence,
                        ) => (
                            <AdminComplaintEvidenceGroup
                                key={
                                    evidence.party
                                }
                                evidence={
                                    evidence
                                }
                            />
                        ),
                    )}
                </AdminSection>

                {/* Evaluation */}
                <AdminSection
                    title="Thẩm định"
                    description="Tổng hợp thông tin phục vụ quyết định"
                >
                    <View className="overflow-hidden rounded-2xl border border-border bg-white">
                        <InfoRow
                            label="Mức độ"
                            value="Cao"
                        />

                        <InfoRow
                            label="Số bên cung cấp bằng chứng"
                            value={`${complaint.evidences.length} bên`}
                        />

                        <InfoRow
                            label="Trạng thái"
                            value="Đang xử lý"
                            showDivider={
                                false
                            }
                        />
                    </View>
                </AdminSection>

                {/* Warning */}
                <View className="mb-6 flex-row items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4">
                    <AlertTriangle
                        size={20}
                        color="#D97706"
                    />

                    <Text className="flex-1 text-xs leading-5 text-amber-800">
                        Cần đối chiếu nội dung
                        Booking và toàn bộ bằng
                        chứng từ các bên trước
                        khi đưa ra quyết định.
                    </Text>
                </View>

                {/* Decision */}
                <AdminSection
                    title="Quyết định xử lý"
                    description="Kết luận hồ sơ khiếu nại"
                >
                    <View className="gap-3">
                        <Pressable
                            onPress={() => {
                                console.log(
                                    "Chấp nhận khiếu nại",
                                );
                            }}
                            className="flex-row items-center justify-center gap-2 rounded-xl bg-success px-4 py-3.5"
                        >
                            <CheckCircle2
                                size={18}
                                color="#FFFFFF"
                            />

                            <Text className="text-sm font-black text-white">
                                Chấp nhận khiếu nại
                            </Text>
                        </Pressable>

                        <Pressable
                            onPress={() => {
                                console.log(
                                    "Từ chối khiếu nại",
                                );
                            }}
                            className="flex-row items-center justify-center gap-2 rounded-xl border border-danger bg-white px-4 py-3.5"
                        >
                            <XCircle
                                size={18}
                                color="#DC2626"
                            />

                            <Text className="text-sm font-bold text-danger">
                                Từ chối khiếu nại
                            </Text>
                        </Pressable>
                    </View>
                </AdminSection>

                {/* Penalty */}
                <AdminSection
                    title="Biện pháp xử lý"
                    description="Áp dụng khi khiếu nại được xác nhận"
                >
                    <View className="gap-3">
                        <ActionButton
                            icon={
                                ShieldAlert
                            }
                            title="Ghi nhận vi phạm"
                            onPress={() => {
                                console.log(
                                    "WARNING",
                                );
                            }}
                        />

                        <ActionButton
                            icon={Ban}
                            title="Tạm khóa nhà cung cấp"
                            onPress={() => {
                                console.log(
                                    "TEMPORARY_SUSPENSION",
                                );
                            }}
                        />

                        <ActionButton
                            icon={Ban}
                            title="Khóa vĩnh viễn"
                            danger
                            onPress={() => {
                                console.log(
                                    "PERMANENT_BAN",
                                );
                            }}
                        />
                    </View>
                </AdminSection>
            </AdminScreenContainer>
        </AdminLayout>
    );
}

/* ========================= */

function RelatedItem({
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
                />
            </View>

            <View className="flex-1">
                <View className="flex-row items-center gap-2">
                    <Text className="text-xs text-text-secondary">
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
            className={`flex-row justify-between gap-4 px-4 py-4 ${showDivider
                ? "border-b border-border"
                : ""
                }`}
        >
            <Text className="text-xs text-text-secondary">
                {label}
            </Text>

            <Text className="text-sm font-bold text-text">
                {value}
            </Text>
        </View>
    );
}

function ActionButton({
    icon: Icon,
    title,
    danger = false,
    onPress,
}: {
    icon: LucideIcon;
    title: string;
    danger?: boolean;
    onPress?: () => void;
}) {
    return (
        <Pressable
            onPress={onPress}
            className={`flex-row items-center justify-center gap-2 rounded-xl px-4 py-3.5 ${danger
                ? "bg-danger"
                : "border border-border bg-white"
                }`}
        >
            <Icon
                size={18}
                color={
                    danger
                        ? "#FFFFFF"
                        : "#2F416D"
                }
            />

            <Text
                className={`text-sm font-bold ${danger
                    ? "text-white"
                    : "text-primary"
                    }`}
            >
                {title}
            </Text>
        </Pressable>
    );
}
