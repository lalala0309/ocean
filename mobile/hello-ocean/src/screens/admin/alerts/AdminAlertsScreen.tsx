import type {
    LucideIcon,
} from "lucide-react-native";
import {
    AlertTriangle,
    CheckCircle2,
    ChevronRight,
    CircleAlert,
    Clock3,
    Database,
    MessageSquareWarning,
    RefreshCcw,
    Search,
    ServerCrash,
    ShieldAlert
} from "lucide-react-native";
import {
    useState,
} from "react";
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

import type {
    AdminStackParamList,
} from "../../../navigation/types";

type NavigationProp =
    NativeStackNavigationProp<
        AdminStackParamList
    >;

import AdminHeader from "../../../components/admin/AdminHeader";
import AdminScreenContainer from "../../../components/admin/AdminScreenContainer";
import AdminSection from "../../../components/admin/AdminSection";
import AdminLayout from "../../../layouts/AdminLayout";

type AlertFilter =
    | "ALL"
    | "SYSTEM"
    | "SECURITY"
    | "BUSINESS";

type AlertLevel =
    | "CRITICAL"
    | "WARNING"
    | "INFO";

const filters: {
    key: AlertFilter;
    label: string;
}[] = [
        {
            key: "ALL",
            label: "Tất cả",
        },
        {
            key: "SYSTEM",
            label: "Hệ thống",
        },
        {
            key: "SECURITY",
            label: "Bảo mật",
        },
        {
            key: "BUSINESS",
            label: "Nghiệp vụ",
        },
    ];

export default function AdminAlertsScreen() {
    const [
        activeFilter,
        setActiveFilter,
    ] = useState<AlertFilter>("ALL");

    const navigation = useNavigation<NavigationProp>();

    return (
        <AdminLayout>
            <AdminHeader
                title="Ocean Admin"
                onPressSearch={() => {
                    console.log(
                        "Mở tìm kiếm cảnh báo",
                    );
                }}
            />

            <AdminScreenContainer>
                <View className="mb-6">
                    <Text className="text-2xl font-black text-text">
                        Cảnh báo
                    </Text>

                    <Text className="mt-2 text-sm leading-5 text-text-secondary">
                        Theo dõi sự cố hệ thống,
                        bảo mật và nghiệp vụ cần
                        được kiểm tra.
                    </Text>
                </View>

                {/* Tổng quan cảnh báo */}
                <AdminSection
                    title="Tổng quan"
                    description="Trạng thái xử lý cảnh báo hiện tại"
                >
                    <View className="overflow-hidden rounded-2xl border border-border bg-white">
                        <View className="flex-row border-b border-border">
                            <AlertSummaryItem
                                title="Đang mở"
                                value="8"
                                icon={CircleAlert}
                                valueClassName="text-danger"
                            />

                            <AlertSummaryItem
                                title="Đã xác nhận"
                                value="5"
                                icon={Clock3}
                                valueClassName="text-primary"
                                showRightDivider={false}
                            />
                        </View>

                        <View className="flex-row">
                            <AlertSummaryItem
                                title="Đang điều tra"
                                value="4"
                                icon={RefreshCcw}
                                valueClassName="text-primary"
                            />

                            <AlertSummaryItem
                                title="Đã xử lý"
                                value="18"
                                icon={CheckCircle2}
                                valueClassName="text-success"
                                showRightDivider={false}
                            />
                        </View>
                    </View>
                </AdminSection>

                {/* Tìm kiếm */}
                <Pressable
                    onPress={() => {
                        console.log(
                            "Tìm kiếm cảnh báo",
                        );
                    }}
                    className="mb-4 flex-row items-center gap-3 rounded-xl border border-border bg-white px-4 py-3 active:bg-cream"
                >
                    <Search
                        size={19}
                        color="#64748B"
                    />

                    <Text className="flex-1 text-sm text-text-secondary">
                        Tìm theo service, mã hoặc nội dung...
                    </Text>
                </Pressable>

                {/* Bộ lọc */}
                <ScrollView
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    className="mb-6"
                    contentContainerStyle={{
                        gap: 8,
                    }}
                >
                    {filters.map((item) => {
                        const isActive =
                            activeFilter ===
                            item.key;

                        return (
                            <Pressable
                                key={item.key}
                                onPress={() => {
                                    setActiveFilter(
                                        item.key,
                                    );
                                }}
                                className={`rounded-xl border px-4 py-2 ${isActive
                                    ? "border-primary bg-primary"
                                    : "border-border bg-white"
                                    }`}
                            >
                                <Text
                                    className={`text-sm font-bold ${isActive
                                        ? "text-white"
                                        : "text-text-secondary"
                                        }`}
                                >
                                    {item.label}
                                </Text>
                            </Pressable>
                        );
                    })}
                </ScrollView>

                {/* Cảnh báo nghiêm trọng */}
                <AdminSection
                    title="Nghiêm trọng"
                    description="Các cảnh báo cần ưu tiên xử lý"
                    actionLabel="Xem tất cả"
                >
                    <View className="overflow-hidden rounded-2xl border border-border bg-white">
                        <AlertItem
                            title="Payment Service phản hồi chậm"
                            description="p95 vượt 2.000 ms trong 10 phút"
                            category="Hệ thống"
                            time="5 phút trước"
                            icon={ServerCrash}
                            level="CRITICAL"
                            onPress={() => {
                                navigation.navigate(
                                    "AdminAlertDetail",
                                    {
                                        alertId:
                                            "alert-payment-latency",
                                    },
                                );
                            }}
                        />

                        <AlertItem
                            title="Đăng nhập bất thường"
                            description="12 lần đăng nhập thất bại từ cùng một IP"
                            category="Bảo mật"
                            time="12 phút trước"
                            icon={ShieldAlert}
                            level="CRITICAL"
                            showDivider={false}
                            onPress={() => {
                                navigation.navigate(
                                    "AdminAlertDetail",
                                    {
                                        alertId:
                                            "alert-login-anomaly",
                                    },
                                );
                            }}
                        />
                    </View>
                </AdminSection>

                {/* Cảnh báo hệ thống */}
                <AdminSection
                    title="Hệ thống"
                    description="Service, database và tài nguyên"
                >
                    <View className="overflow-hidden rounded-2xl border border-border bg-white">
                        <AlertItem
                            title="Database connection pool cao"
                            description="Mức sử dụng hiện tại đạt 86%"
                            category="Database"
                            time="20 phút trước"
                            icon={Database}
                            level="WARNING"
                            onPress={() => {
                                navigation.navigate(
                                    "AdminAlertDetail",
                                    {
                                        alertId:
                                            "alert-db-pool",
                                    },
                                );
                            }}
                        />

                        <AlertItem
                            title="Redis cache miss tăng"
                            description="Miss ratio vượt ngưỡng cấu hình"
                            category="Redis"
                            time="35 phút trước"
                            icon={AlertTriangle}
                            level="WARNING"
                            showDivider={false}
                            onPress={() => {
                                navigation.navigate(
                                    "AdminAlertDetail",
                                    {
                                        alertId:
                                            "alert-redis-cache",
                                    },
                                );
                            }}
                        />
                    </View>
                </AdminSection>

                {/* Cảnh báo nghiệp vụ */}
                <AdminSection
                    title="Nghiệp vụ"
                    description="Thanh toán, hoàn tiền và nội dung"
                >
                    <View className="overflow-hidden rounded-2xl border border-border bg-white">
                        <AlertItem
                            title="Redis cache miss tăng"
                            description="Miss ratio vượt ngưỡng cấu hình"
                            category="Redis"
                            time="35 phút trước"
                            icon={AlertTriangle}
                            level="WARNING"
                            showDivider={false}
                            onPress={() => {
                                navigation.navigate(
                                    "AdminAlertDetail",
                                    {
                                        alertId:
                                            "alert-redis-cache",
                                    },
                                );
                            }}
                        />

                        <AlertItem
                            title="Hoàn tiền xử lý thất bại"
                            description="Refund #RF102 cần xử lý lại"
                            category="Hoàn tiền"
                            time="1 giờ trước"
                            icon={RefreshCcw}
                            level="WARNING"
                            onPress={() => {
                                navigation.navigate(
                                    "AdminAlertDetail",
                                    {
                                        alertId:
                                            "alert-refund",
                                    },
                                );
                            }}
                        />

                        <AlertItem
                            title="Tin nhắn bị báo cáo"
                            description="Có 4 báo cáo mới chưa được xem"
                            category="Kiểm duyệt"
                            time="1 giờ trước"
                            icon={MessageSquareWarning}
                            level="INFO"
                            showDivider={false}
                            onPress={() => {
                                navigation.navigate(
                                    "AdminAlertDetail",
                                    {
                                        alertId:
                                            "alert-chat-report",
                                    },
                                );
                            }}
                        />
                    </View>
                </AdminSection>
            </AdminScreenContainer>
        </AdminLayout>
    );
}

type AlertSummaryItemProps = {
    title: string;
    value: string;
    icon: LucideIcon;
    valueClassName: string;
    showRightDivider?: boolean;
};

function AlertSummaryItem({
    title,
    value,
    icon: Icon,
    valueClassName,
    showRightDivider = true,
}: AlertSummaryItemProps) {
    return (
        <View
            className={`flex-1 px-4 py-4 ${showRightDivider
                ? "border-r border-border"
                : ""
                }`}
        >
            <View className="flex-row items-center gap-3">
                <View className="h-10 w-10 items-center justify-center rounded-xl bg-sky">
                    <Icon
                        size={19}
                        color="#2F416D"
                    />
                </View>

                <View className="flex-1">
                    <Text className="text-xs font-medium text-text-secondary">
                        {title}
                    </Text>

                    <Text
                        className={`mt-1 text-xl font-black ${valueClassName}`}
                    >
                        {value}
                    </Text>
                </View>
            </View>
        </View>
    );
}

type AlertItemProps = {
    title: string;
    description: string;
    category: string;
    time: string;
    icon: LucideIcon;
    level: AlertLevel;
    showDivider?: boolean;
    onPress?: () => void;
};

function AlertItem({
    title,
    description,
    category,
    time,
    icon: Icon,
    level,
    showDivider = true,
    onPress,
}: AlertItemProps) {
    const iconBackground =
        level === "CRITICAL"
            ? "bg-danger/10"
            : level === "WARNING"
                ? "bg-cream"
                : "bg-sky";

    const iconColor =
        level === "CRITICAL"
            ? "#DC2626"
            : "#2F416D";

    const levelLabel =
        level === "CRITICAL"
            ? "Nghiêm trọng"
            : level === "WARNING"
                ? "Cảnh báo"
                : "Thông tin";

    return (
        <Pressable
            onPress={onPress}
            className={`flex-row items-start gap-3 px-4 py-4 active:bg-cream ${showDivider
                ? "border-b border-border"
                : ""
                }`}
        >
            <View
                className={`h-11 w-11 items-center justify-center rounded-xl ${iconBackground}`}
            >
                <Icon
                    size={21}
                    color={iconColor}
                />
            </View>

            <View className="flex-1">
                <View className="flex-row items-start gap-2">
                    <Text
                        numberOfLines={2}
                        className="flex-1 text-sm font-bold text-text"
                    >
                        {title}
                    </Text>

                    <View
                        className={`rounded-lg px-2 py-1 ${level ===
                            "CRITICAL"
                            ? "bg-danger/10"
                            : "bg-background"
                            }`}
                    >
                        <Text
                            className={`text-[9px] font-bold ${level ===
                                "CRITICAL"
                                ? "text-danger"
                                : "text-text-secondary"
                                }`}
                        >
                            {levelLabel}
                        </Text>
                    </View>
                </View>

                <Text className="mt-1 text-xs leading-5 text-text-secondary">
                    {description}
                </Text>

                <View className="mt-2 flex-row items-center gap-2">
                    <Text className="text-[11px] font-semibold text-primary">
                        {category}
                    </Text>

                    <Text className="text-[11px] text-text-secondary">
                        •
                    </Text>

                    <Text className="text-[11px] text-text-secondary">
                        {time}
                    </Text>
                </View>
            </View>

            <ChevronRight
                size={18}
                color="#64748B"
            />
        </Pressable>
    );
}
