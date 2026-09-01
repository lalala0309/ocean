import {
    AlertTriangle,
    GitBranch,
    ShieldCheck,
    Workflow,
} from "lucide-react-native";

import {
    Text,
    View,
} from "react-native";

import {
    useMemo,
    useState,
} from "react";

import {
    useNavigation,
} from "@react-navigation/native";

import type {
    NativeStackNavigationProp,
} from "@react-navigation/native-stack";

import AdminLayout from "../../../../layouts/AdminLayout";

import AdminScreenContainer from "../../../../components/admin/AdminScreenContainer";
import AdminSection from "../../../../components/admin/AdminSection";
import AdminPageHeader from "../../../../components/admin/common/AdminPageHeader";

import AdminDependencyMetricCard from "../../../../components/admin/monitoring/dependency/AdminDependencyMetricCard";

import AdminDependencyFilterBar, {
    type DependencyDirection,
    type DependencySourceFilter,
    type DependencyStatusFilter,
} from "../../../../components/admin/monitoring/dependency/AdminDependencyFilterBar";

import AdminDependencyItem, {
    type AdminDependencyItemData,
} from "../../../../components/admin/monitoring/dependency/AdminDependencyItem";

import AdminDependencyImpactItem, {
    type AdminDependencyImpactData,
} from "../../../../components/admin/monitoring/dependency/AdminDependencyImpactItem";

import type {
    AdminStackParamList,
} from "../../../../navigation/types";

type NavigationProp =
    NativeStackNavigationProp<
        AdminStackParamList
    >;

const DEPENDENCIES: AdminDependencyItemData[] = [
    {
        id: "dep-payment-mysql",
        ownerService: "PAYMENT-SERVICE",
        dependencyName: "MySQL payment_db",

        direction: "DOWNSTREAM",
        status: "DEGRADED",
        source: "DECLARED",

        required: true,
        hasFallback: false,

        circuitBreaker: "NONE",
        retryEnabled: true,

        requestRate: "148 op/s",
        errorRate: "0,8%",
        latency: "210 ms",

        affectedFunctionCount: 3,
    },

    {
        id: "dep-payment-redis",
        ownerService: "PAYMENT-SERVICE",
        dependencyName: "Redis",

        direction: "DOWNSTREAM",
        status: "UP",
        source: "TRACE",

        required: false,
        hasFallback: true,

        circuitBreaker: "CLOSED",
        retryEnabled: true,

        requestRate: "486 op/s",
        errorRate: "0,1%",
        latency: "26 ms",

        affectedFunctionCount: 1,
    },

    {
        id: "dep-booking-payment",
        ownerService: "BOOKING-SERVICE",
        dependencyName: "PAYMENT-SERVICE",

        direction: "DOWNSTREAM",
        status: "DEGRADED",
        source: "TRACE",

        required: true,
        hasFallback: true,

        circuitBreaker: "HALF_OPEN",
        retryEnabled: true,

        requestRate: "162 req/s",
        errorRate: "2,8%",
        latency: "420 ms",

        affectedFunctionCount: 2,
    },

    {
        id: "dep-payment-booking",
        ownerService: "PAYMENT-SERVICE",
        dependencyName: "BOOKING-SERVICE",

        direction: "UPSTREAM",
        status: "UP",
        source: "TRACE",

        required: true,
        hasFallback: false,

        circuitBreaker: "NONE",
        retryEnabled: false,

        requestRate: "162 req/s",
        errorRate: "0,9%",
        latency: "214 ms",

        affectedFunctionCount: 2,
    },
];

const BUSINESS_IMPACTS: AdminDependencyImpactData[] = [
    {
        id: "impact-payment-transfer",
        functionName: "Thanh toán chuyển khoản",
        module: "Payment",

        impact: "CRITICAL",

        description:
            "Không thể xác nhận giao dịch mới nếu PAYMENT-SERVICE hoặc payment_db mất khả dụng.",

        available: false,
        maintenanceNotice: true,
    },

    {
        id: "impact-booking-confirm",
        functionName: "Xác nhận Booking",
        module: "Booking",

        impact: "HIGH",

        description:
            "Một số luồng xác nhận booking phụ thuộc trạng thái thanh toán.",

        available: true,
        maintenanceNotice: true,
    },

    {
        id: "impact-chat",
        functionName: "Chat",
        module: "Chat",

        impact: "NONE",

        description:
            "Chat không phụ thuộc trực tiếp PAYMENT-SERVICE nên vẫn hoạt động bình thường.",

        available: true,
        maintenanceNotice: false,
    },

    {
        id: "impact-login",
        functionName: "Đăng nhập",
        module: "Authentication",

        impact: "NONE",

        description:
            "AUTH-SERVICE hoạt động độc lập với dependency thanh toán.",

        available: true,
        maintenanceNotice: false,
    },
];

export default function AdminServiceDependencyAnalysisScreen() {
    const navigation =
        useNavigation<NavigationProp>();

    const [
        direction,
        setDirection,
    ] =
        useState<DependencyDirection>(
            "ALL",
        );

    const [
        status,
        setStatus,
    ] =
        useState<DependencyStatusFilter>(
            "ALL",
        );

    const [
        source,
        setSource,
    ] =
        useState<DependencySourceFilter>(
            "ALL",
        );

    const filteredDependencies =
        useMemo(
            () =>
                DEPENDENCIES.filter(
                    (item) => {
                        const matchDirection =
                            direction ===
                            "ALL" ||
                            item.direction ===
                            direction;

                        const matchStatus =
                            status ===
                            "ALL" ||
                            item.status ===
                            status;

                        const matchSource =
                            source ===
                            "ALL" ||
                            item.source ===
                            source;

                        return (
                            matchDirection &&
                            matchStatus &&
                            matchSource
                        );
                    },
                ),
            [
                direction,
                status,
                source,
            ],
        );

    const degradedCount =
        DEPENDENCIES.filter(
            (item) =>
                item.status ===
                "DEGRADED",
        ).length;

    const requiredCount =
        DEPENDENCIES.filter(
            (item) =>
                item.required,
        ).length;

    const fallbackCount =
        DEPENDENCIES.filter(
            (item) =>
                item.hasFallback,
        ).length;

    return (
        <AdminLayout>
            <AdminPageHeader
                title="Service Dependency"
                subtitle="Quan hệ phụ thuộc và phân tích ảnh hưởng nghiệp vụ"
                onBack={() => {
                    navigation.goBack();
                }}
            />

            <AdminScreenContainer>
                <View className="mb-5">
                    <Text className="text-xl font-semibold text-text">
                        Dependency Analysis
                    </Text>

                    <Text className="mt-2 text-sm leading-5 text-text-secondary">
                        Theo dõi dependency logic,
                        khả năng fallback và phạm vi
                        ảnh hưởng khi service hoặc
                        dependency gặp sự cố.
                    </Text>
                </View>

                <AdminSection
                    title="Tổng quan"
                    description="Trạng thái dependency hiện tại"
                >
                    <View className="gap-1">
                        <View className="flex-row gap-1">
                            <AdminDependencyMetricCard
                                title="Dependency"
                                value={String(
                                    DEPENDENCIES.length,
                                )}
                                note="Đang theo dõi"
                                icon={
                                    GitBranch
                                }
                            />

                            <AdminDependencyMetricCard
                                title="Bắt buộc"
                                value={String(
                                    requiredCount,
                                )}
                                note="Critical path"
                                icon={
                                    Workflow
                                }
                            />
                        </View>

                        <View className="flex-row gap-1">
                            <AdminDependencyMetricCard
                                title="Degraded"
                                value={String(
                                    degradedCount,
                                )}
                                note="Cần theo dõi"
                                icon={
                                    AlertTriangle
                                }
                                valueClassName="text-amber-700"
                            />

                            <AdminDependencyMetricCard
                                title="Có fallback"
                                value={String(
                                    fallbackCount,
                                )}
                                note="Giảm impact"
                                icon={
                                    ShieldCheck
                                }
                                valueClassName="text-success"
                            />
                        </View>
                    </View>
                </AdminSection>

                <AdminSection
                    title="Bộ lọc"
                    description="Lọc theo quan hệ, trạng thái và nguồn dependency"
                >
                    <AdminDependencyFilterBar
                        direction={
                            direction
                        }
                        onDirectionChange={
                            setDirection
                        }
                        status={
                            status
                        }
                        onStatusChange={
                            setStatus
                        }
                        source={
                            source
                        }
                        onSourceChange={
                            setSource
                        }
                    />
                </AdminSection>

                <AdminSection
                    title="Dependency"
                    description={`${filteredDependencies.length} dependency phù hợp`}
                >
                    <View className="overflow-hidden rounded-lg border border-border bg-white">
                        {filteredDependencies.length >
                            0 ? (
                            filteredDependencies.map(
                                (
                                    item,
                                    index,
                                ) => (
                                    <AdminDependencyItem
                                        key={
                                            item.id
                                        }
                                        item={
                                            item
                                        }
                                        showDivider={
                                            index !==
                                            filteredDependencies.length -
                                            1
                                        }
                                        onPress={() => {
                                            navigation.navigate(
                                                "AdminServiceDependencyAnalysisDetail",
                                                {
                                                    dependencyId:
                                                        item.id,
                                                },
                                            );
                                        }}
                                    />
                                ),
                            )
                        ) : (
                            <View className="px-4 py-8">
                                <Text className="text-center text-xs text-text-secondary">
                                    Không có dependency
                                    phù hợp với bộ lọc.
                                </Text>
                            </View>
                        )}
                    </View>
                </AdminSection>

                <AdminSection
                    title="Ảnh hưởng nghiệp vụ"
                    description="Các chức năng bị tác động với trạng thái dependency hiện tại"
                >
                    <View className="overflow-hidden rounded-lg border border-border bg-white">
                        {BUSINESS_IMPACTS.map(
                            (
                                item,
                                index,
                            ) => (
                                <AdminDependencyImpactItem
                                    key={
                                        item.id
                                    }
                                    item={
                                        item
                                    }
                                    showDivider={
                                        index !==
                                        BUSINESS_IMPACTS.length -
                                        1
                                    }
                                    onPress={() => {
                                        navigation.navigate(
                                            "AdminDependencyBusinessImpactDetail",
                                            {
                                                impactId:
                                                    item.id,
                                            },
                                        );
                                    }}
                                />
                            ),
                        )}
                    </View>
                </AdminSection>

                <AdminSection
                    title="Khuyến nghị bảo trì"
                    description="Chức năng nên được thông báo khi sự cố tiếp diễn"
                >
                    <View className="rounded-lg border border-amber-200 bg-amber-50 p-4">
                        <Text className="text-xs font-medium text-amber-800">
                            Payment và một phần Booking
                        </Text>

                        <Text className="mt-2 text-[10px] leading-4 text-amber-700">
                            PAYMENT-SERVICE và MySQL
                            payment_db đang degraded.
                            Nên chuẩn bị thông báo bảo
                            trì cho luồng thanh toán nếu
                            tình trạng vượt ngưỡng.
                        </Text>
                    </View>
                </AdminSection>
            </AdminScreenContainer>
        </AdminLayout>
    );
}
