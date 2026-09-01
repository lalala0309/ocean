import {
    CheckCircle2,
    Clock3,
    Flag,
    Search,
    ShieldAlert,
    SlidersHorizontal,
    XCircle,
} from "lucide-react-native";

import {
    Pressable,
    ScrollView,
    Text,
    View,
} from "react-native";

import {
    useNavigation,
} from "@react-navigation/native";

import type {
    NativeStackNavigationProp,
} from "@react-navigation/native-stack";

import AdminScreenContainer from "../../../components/admin/AdminScreenContainer";
import AdminPageHeader from "../../../components/admin/common/AdminPageHeader";

import AdminChatReportListItem, {
    type AdminChatReportListItemData,
} from "../../../components/admin/chat-room-management/reports/AdminChatReportListItem";

import AdminLayout from "../../../layouts/AdminLayout";

import type {
    AdminStackParamList,
} from "../../../navigation/types";

type AdminNavigationProp =
    NativeStackNavigationProp<AdminStackParamList>;

type ReportFilter =
    | "ALL"
    | "PENDING"
    | "REVIEWING"
    | "RESOLVED"
    | "REJECTED";

const SUMMARY_STATS = [
    {
        label: "Chờ xử lý",
        value: "7",
        icon: Clock3,
    },
    {
        label: "Đang xem",
        value: "4",
        icon: ShieldAlert,
    },
    {
        label: "Đã xử lý",
        value: "28",
        icon: CheckCircle2,
    },
    {
        label: "Từ chối",
        value: "6",
        icon: XCircle,
    },
];

const REPORT_FILTERS: {
    label: string;
    value: ReportFilter;
}[] = [
        {
            label: "Tất cả",
            value: "ALL",
        },
        {
            label: "Chờ xử lý",
            value: "PENDING",
        },
        {
            label: "Đang xem",
            value: "REVIEWING",
        },
        {
            label: "Đã xử lý",
            value: "RESOLVED",
        },
        {
            label: "Từ chối",
            value: "REJECTED",
        },
    ];

const MOCK_REPORTS: AdminChatReportListItemData[] =
    [
        {
            id: "RP-0082",
            status: "PENDING",
            targetType: "MESSAGE",
            reporterName:
                "Nguyễn Minh Thư",
            accusedName:
                "Minh Anh Home Care",
            roomId: "CR-0241",
            reason:
                "Nhà cung cấp yêu cầu liên hệ và thanh toán trực tiếp ngoài Ocean.",
            createdAt:
                "08/08/2026 · 10:45",
        },
        {
            id: "RP-0081",
            status: "REVIEWING",
            targetType: "ROOM",
            reporterName:
                "Trần Quốc Huy",
            accusedName:
                "HomeFix",
            roomId: "CR-0238",
            reason:
                "Phòng chat có nhiều nội dung nghi ngờ giao dịch ngoài nền tảng.",
            createdAt:
                "08/08/2026 · 10:18",
        },
        {
            id: "RP-0079",
            status: "RESOLVED",
            targetType: "USER",
            reporterName:
                "Ocean Cleaning",
            accusedName:
                "Lê Văn Nam",
            roomId: "CR-0229",
            reason:
                "Người dùng gửi nội dung spam nhiều lần.",
            createdAt:
                "08/08/2026 · 09:12",
        },
        {
            id: "RP-0078",
            status: "REJECTED",
            targetType: "MESSAGE",
            reporterName:
                "Nguyễn An",
            accusedName:
                "Fast Repair",
            roomId: "CR-0227",
            reason:
                "Báo cáo nội dung nhưng không đủ bằng chứng xác nhận vi phạm.",
            createdAt:
                "07/08/2026 · 18:20",
        },
    ];

export default function AdminChatReportsScreen() {
    const navigation =
        useNavigation<AdminNavigationProp>();

    const selectedFilter: ReportFilter =
        "ALL";

    return (
        <AdminLayout>
            <AdminPageHeader
                title="Báo cáo vi phạm"
                subtitle="Tiếp nhận và xử lý báo cáo Chat"
                onBack={() => {
                    navigation.goBack();
                }}
            />

            <AdminScreenContainer>
                <View className="mb-6">
                    <Text className="text-2xl font-black text-text">
                        Báo cáo vi phạm
                    </Text>

                    <Text className="mt-2 text-sm leading-5 text-text-secondary">
                        Theo dõi các báo cáo
                        liên quan đến tin nhắn,
                        phòng chat và tài khoản.
                    </Text>
                </View>

                {/* Summary */}
                <View className="mb-6 overflow-hidden rounded-2xl border border-border bg-white">
                    <View className="flex-row border-b border-border">
                        <SummaryItem
                            {...SUMMARY_STATS[0]}
                            showRightDivider
                        />

                        <SummaryItem
                            {...SUMMARY_STATS[1]}
                        />
                    </View>

                    <View className="flex-row">
                        <SummaryItem
                            {...SUMMARY_STATS[2]}
                            showRightDivider
                        />

                        <SummaryItem
                            {...SUMMARY_STATS[3]}
                        />
                    </View>
                </View>

                {/* Search */}
                <View className="mb-4 flex-row gap-2">
                    <Pressable
                        onPress={() => {
                            console.log(
                                "Tìm báo cáo",
                            );
                        }}
                        className="flex-1 flex-row items-center gap-3 rounded-xl border border-border bg-white px-4 py-3 active:bg-cream"
                    >
                        <Search
                            size={19}
                            color="#64748B"
                        />

                        <Text
                            numberOfLines={1}
                            className="flex-1 text-sm text-text-secondary"
                        >
                            Tìm Report ID,
                            Room ID, người dùng...
                        </Text>
                    </Pressable>

                    <Pressable
                        onPress={() => {
                            console.log(
                                "Mở bộ lọc báo cáo",
                            );
                        }}
                        className="h-12 w-12 items-center justify-center rounded-xl border border-border bg-white active:bg-cream"
                    >
                        <SlidersHorizontal
                            size={20}
                            color="#2F416D"
                        />
                    </Pressable>
                </View>

                {/* Filter */}
                <ScrollView
                    horizontal
                    showsHorizontalScrollIndicator={
                        false
                    }
                    className="mb-5"
                    contentContainerStyle={{
                        gap: 8,
                    }}
                >
                    {REPORT_FILTERS.map(
                        (filter) => {
                            const active =
                                selectedFilter ===
                                filter.value;

                            return (
                                <Pressable
                                    key={
                                        filter.value
                                    }
                                    onPress={() => {
                                        console.log(
                                            "Lọc:",
                                            filter.value,
                                        );
                                    }}
                                    className={`rounded-xl border px-4 py-2 ${active
                                        ? "border-primary bg-primary"
                                        : "border-border bg-white"
                                        }`}
                                >
                                    <Text
                                        className={`text-xs font-bold ${active
                                            ? "text-white"
                                            : "text-text-secondary"
                                            }`}
                                    >
                                        {
                                            filter.label
                                        }
                                    </Text>
                                </Pressable>
                            );
                        },
                    )}
                </ScrollView>

                <View className="mb-4 flex-row items-center justify-between">
                    <Text className="text-sm font-black text-text">
                        45 báo cáo
                    </Text>

                    <Text className="text-xs text-text-secondary">
                        Mới nhất trước
                    </Text>
                </View>

                {/* Reports */}
                {MOCK_REPORTS.map(
                    (report) => (
                        <AdminChatReportListItem
                            key={
                                report.id
                            }
                            report={
                                report
                            }
                            onPress={() => {
                                navigation.navigate(
                                    "AdminChatReportDetail",
                                    {
                                        reportId:
                                            report.id,
                                    },
                                );
                            }}
                        />
                    ),
                )}

                <Pressable
                    onPress={() => {
                        console.log(
                            "Tải thêm báo cáo",
                        );
                    }}
                    className="mb-5 mt-1 items-center justify-center rounded-xl border border-border bg-white px-4 py-3 active:bg-cream"
                >
                    <Text className="text-sm font-bold text-primary">
                        Xem thêm báo cáo
                    </Text>
                </Pressable>
            </AdminScreenContainer>
        </AdminLayout>
    );
}

function SummaryItem({
    label,
    value,
    icon: Icon,
    showRightDivider = false,
}: {
    label: string;
    value: string;
    icon: typeof Flag;
    showRightDivider?: boolean;
}) {
    return (
        <View
            className={`flex-1 px-4 py-5 ${showRightDivider
                ? "border-r border-border"
                : ""
                }`}
        >
            <View className="mb-3 h-9 w-9 items-center justify-center rounded-xl bg-sky">
                <Icon
                    size={18}
                    color="#2F416D"
                    strokeWidth={2}
                />
            </View>

            <Text className="text-2xl font-black text-text">
                {value}
            </Text>

            <Text className="mt-1 text-[13px] font-bold text-text">
                {label}
            </Text>
        </View>
    );
}
