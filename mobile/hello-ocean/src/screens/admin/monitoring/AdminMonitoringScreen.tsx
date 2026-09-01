import type {
    LucideIcon,
} from "lucide-react-native";
import {
    Activity,
    Bot,
    Boxes,
    ChevronRight,
    Container,
    Database,
    Gauge,
    GitBranch,
    Network,
    Radar,
    Server,
    ShieldCheck,
    Workflow,
    Zap,
} from "lucide-react-native";
import {
    Pressable,
    Text,
    View,
} from "react-native";

import AdminHeader from "../../../components/admin/AdminHeader";
import AdminScreenContainer from "../../../components/admin/AdminScreenContainer";
import AdminSection from "../../../components/admin/AdminSection";
import AdminLayout from "../../../layouts/AdminLayout";

export default function AdminMonitoringScreen() {
    return (
        <AdminLayout>
            <AdminHeader
                title="Ocean Admin"
                onPressSearch={() => {
                    console.log(
                        "Mở tìm kiếm giám sát",
                    );
                }}
            />

            <AdminScreenContainer>
                <View className="mb-6">
                    <Text className="text-2xl font-black text-text">
                        Giám sát
                    </Text>

                    <Text className="mt-2 text-sm leading-5 text-text-secondary">
                        Theo dõi trạng thái service,
                        lưu lượng, hạ tầng và bảo mật
                        của hệ thống Ocean.
                    </Text>
                </View>

                {/* Tổng quan sức khỏe */}
                <AdminSection
                    title="Sức khỏe hệ thống"
                    description="Trạng thái vận hành hiện tại"
                    actionLabel="Làm mới"
                    onPressAction={() => {
                        console.log(
                            "Làm mới dữ liệu giám sát",
                        );
                    }}
                >
                    <View className="rounded-2xl border border-border bg-white p-4">
                        <View className="flex-row items-center gap-3">
                            <View className="h-12 w-12 items-center justify-center rounded-xl bg-sky">
                                <Server
                                    size={23}
                                    color="#2F416D"
                                />
                            </View>

                            <View className="flex-1">
                                <Text className="text-base font-bold text-text">
                                    Hệ thống đang hoạt động
                                </Text>

                                <Text className="mt-1 text-sm text-text-secondary">
                                    11 trên 12 service đang UP
                                </Text>
                            </View>

                            <View className="h-3 w-3 rounded-full bg-success" />
                        </View>

                        <View className="mt-4 flex-row border-t border-border pt-4">
                            <HealthMetric
                                label="UP"
                                value="11"
                                valueClassName="text-success"
                            />

                            <HealthMetric
                                label="DEGRADED"
                                value="1"
                                valueClassName="text-primary"
                            />

                            <HealthMetric
                                label="DOWN"
                                value="0"
                                valueClassName="text-danger"
                            />

                            <HealthMetric
                                label="p95"
                                value="420ms"
                                valueClassName="text-text"
                                showDivider={false}
                            />
                        </View>
                    </View>
                </AdminSection>

                {/* Hiệu năng nhanh */}
                <AdminSection
                    title="Hiệu năng"
                    description="Các chỉ số quan trọng gần nhất"
                >
                    <View className="overflow-hidden rounded-2xl border border-border bg-white">
                        <View className="flex-row border-b border-border">
                            <PerformanceMetric
                                title="Request/phút"
                                value="8.420"
                                note="+8,2%"
                                icon={Activity}
                            />

                            <PerformanceMetric
                                title="Tỷ lệ lỗi"
                                value="1,8%"
                                note="Trong ngưỡng"
                                icon={Zap}
                                showRightDivider={false}
                            />
                        </View>

                        <View className="flex-row">
                            <PerformanceMetric
                                title="CPU"
                                value="42%"
                                note="Trung bình"
                                icon={Gauge}
                            />

                            <PerformanceMetric
                                title="RAM"
                                value="68%"
                                note="Toàn hệ thống"
                                icon={Boxes}
                                showRightDivider={false}
                            />
                        </View>
                    </View>
                </AdminSection>

                {/* Lưu lượng và service */}
                <AdminSection
                    title="Lưu lượng và service"
                    description="Giám sát request và hành trình xử lý"
                >
                    <View className="overflow-hidden rounded-2xl border border-border bg-white">
                        <MonitoringMenuItem
                            title="Microservice"
                            description="Health, instance, uptime và tài nguyên"
                            icon={Server}
                            value="11/12"
                        />

                        <MonitoringMenuItem
                            title="API Gateway"
                            description="Route, timeout, retry và rate limit"
                            icon={Zap}
                        />

                        <MonitoringMenuItem
                            title="API Traffic Analytics"
                            description="Request, latency, p95, p99 và lỗi API"
                            icon={Activity}
                        />

                        <MonitoringMenuItem
                            title="Distributed Tracing"
                            description="Theo dõi request xuyên microservice"
                            icon={Radar}
                            showDivider={false}
                        />
                    </View>
                </AdminSection>

                {/* Kiến trúc và mạng */}
                <AdminSection
                    title="Kiến trúc và mạng"
                    description="Quan hệ service và kết nối hệ thống"
                >
                    <View className="overflow-hidden rounded-2xl border border-border bg-white">
                        <MonitoringMenuItem
                            title="Topology"
                            description="Sơ đồ giao tiếp giữa các thành phần"
                            icon={Workflow}
                        />

                        <MonitoringMenuItem
                            title="Service Dependency"
                            description="Phụ thuộc upstream, downstream và ảnh hưởng"
                            icon={GitBranch}
                        />

                        <MonitoringMenuItem
                            title="Network Monitoring"
                            description="Bandwidth, socket, timeout và TCP reset"
                            icon={Network}
                            showDivider={false}
                        />
                    </View>
                </AdminSection>

                {/* Hạ tầng và dữ liệu */}
                <AdminSection
                    title="Hạ tầng và dữ liệu"
                    description="Theo dõi tầng lưu trữ và runtime"
                >
                    <View className="overflow-hidden rounded-2xl border border-border bg-white">
                        <MonitoringMenuItem
                            title="Redis Dashboard"
                            description="Memory, key, cache hit và slow command"
                            icon={Boxes}
                        />

                        <MonitoringMenuItem
                            title="Database Performance"
                            description="Connection pool, slow query và deadlock"
                            icon={Database}
                        />

                        <MonitoringMenuItem
                            title="Container Monitoring"
                            description="CPU, RAM, restart và trạng thái container"
                            icon={Container}
                            showDivider={false}
                        />
                    </View>
                </AdminSection>

                {/* Bảo mật và AI */}
                <AdminSection
                    title="Bảo mật và AI"
                    description="Phát hiện bất thường và chất lượng mô hình"
                >
                    <View className="overflow-hidden rounded-2xl border border-border bg-white">
                        <MonitoringMenuItem
                            title="Gateway Security"
                            description="JWT, rate limit, IP và request bất thường"
                            icon={ShieldCheck}
                        />

                        <MonitoringMenuItem
                            title="Security Center"
                            description="Đăng nhập thất bại, session và sự kiện bảo mật"
                            icon={ShieldCheck}
                        />

                        <MonitoringMenuItem
                            title="AI Monitoring"
                            description="Latency, lỗi, phiên bản và chất lượng mô hình"
                            icon={Bot}
                            showDivider={false}
                        />
                    </View>
                </AdminSection>
            </AdminScreenContainer>
        </AdminLayout>
    );
}

type HealthMetricProps = {
    label: string;
    value: string;
    valueClassName: string;
    showDivider?: boolean;
};

function HealthMetric({
    label,
    value,
    valueClassName,
    showDivider = true,
}: HealthMetricProps) {
    return (
        <View
            className={`flex-1 items-center ${showDivider
                ? "border-r border-border"
                : ""
                }`}
        >
            <Text className="text-[10px] font-semibold text-text-secondary">
                {label}
            </Text>

            <Text
                numberOfLines={1}
                adjustsFontSizeToFit
                className={`mt-1 text-base font-black ${valueClassName}`}
            >
                {value}
            </Text>
        </View>
    );
}

type MetricCardProps = {
    title: string;
    value: string;
    note: string;
    icon: LucideIcon;
};

type PerformanceMetricProps = {
    title: string;
    value: string;
    note: string;
    icon: LucideIcon;
    showRightDivider?: boolean;
};

function PerformanceMetric({
    title,
    value,
    note,
    icon: Icon,
    showRightDivider = true,
}: PerformanceMetricProps) {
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
                        size={20}
                        color="#2F416D"
                    />
                </View>

                <View className="flex-1">
                    <Text className="text-xs font-medium text-text-secondary">
                        {title}
                    </Text>

                    <Text className="mt-1 text-xl font-black text-text">
                        {value}
                    </Text>
                </View>
            </View>

            <Text className="mt-3 text-xs font-semibold text-success">
                {note}
            </Text>
        </View>
    );
}

type MonitoringMenuItemProps = {
    title: string;
    description: string;
    icon: LucideIcon;
    value?: string;
    showDivider?: boolean;
    onPress?: () => void;
};

function MonitoringMenuItem({
    title,
    description,
    icon: Icon,
    value,
    showDivider = true,
    onPress,
}: MonitoringMenuItemProps) {
    return (
        <Pressable
            onPress={onPress}
            className={`flex-row items-center gap-3 px-4 py-4 active:bg-cream ${showDivider
                ? "border-b border-border"
                : ""
                }`}
        >
            <View className="h-11 w-11 items-center justify-center rounded-xl bg-sky">
                <Icon
                    size={21}
                    color="#2F416D"
                />
            </View>

            <View className="flex-1">
                <Text className="text-[15px] font-bold text-text">
                    {title}
                </Text>

                <Text
                    numberOfLines={2}
                    className="mt-1 text-xs leading-5 text-text-secondary"
                >
                    {description}
                </Text>
            </View>

            {value && (
                <Text className="mr-1 text-sm font-black text-primary">
                    {value}
                </Text>
            )}

            <ChevronRight
                size={18}
                color="#64748B"
            />
        </Pressable>
    );
}
