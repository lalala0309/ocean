import type { RouteProp } from "@react-navigation/native";
import type {
    LucideIcon,
} from "lucide-react-native";

import {
    Activity,
    ArrowUpRight,
    BellRing,
    FileText,
    GitBranch,
    Network,
    Radar,
    Server,
    ShieldCheck,
    TriangleAlert,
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

import AdminLayout from "../../../../layouts/AdminLayout";

import AdminScreenContainer from "../../../../components/admin/AdminScreenContainer";
import AdminSection from "../../../../components/admin/AdminSection";
import AdminPageHeader from "../../../../components/admin/common/AdminPageHeader";

import AdminDependencyMetricCard from "../../../../components/admin/monitoring/dependency/AdminDependencyMetricCard";

import type {
    AdminStackParamList,
} from "../../../../navigation/types";

type NavigationProp =
    NativeStackNavigationProp<
        AdminStackParamList
    >;

type DetailRoute =
    RouteProp<
        AdminStackParamList,
        "AdminDependencyBusinessImpactDetail"
    >;

type ImpactLevel =
    | "NONE"
    | "LOW"
    | "MEDIUM"
    | "HIGH"
    | "CRITICAL";

type DependencyStatus =
    | "UP"
    | "DEGRADED"
    | "DOWN";

type ImpactDependency = {
    dependencyId: string;

    name: string;

    ownerService: string;

    status:
    DependencyStatus;

    required: boolean;

    hasFallback: boolean;
};

type BusinessImpactDetail = {
    id: string;

    functionName: string;

    module: string;

    impact:
    ImpactLevel;

    available: boolean;

    maintenanceNotice: boolean;

    description: string;

    reason: string;

    primaryDependency:
    ImpactDependency;

    relatedDependencies:
    ImpactDependency[];

    affectedServices: string[];

    recommendation: string;

    topologyNodeId?: string;

    topologyConnectionId?: string;

    traceId?: string;
};

const BUSINESS_IMPACT_DETAILS: Record<
    string,
    BusinessImpactDetail
> = {
    "impact-payment-transfer": {
        id:
            "impact-payment-transfer",

        functionName:
            "Thanh toán chuyển khoản",

        module:
            "Payment",

        impact:
            "CRITICAL",

        available:
            false,

        maintenanceNotice:
            true,

        description:
            "Không thể xác nhận giao dịch mới nếu PAYMENT-SERVICE hoặc payment_db mất khả dụng.",

        reason:
            "Luồng thanh toán cần PAYMENT-SERVICE xử lý giao dịch và ghi trạng thái vào MySQL payment_db. payment_db hiện DEGRADED nên khả năng xác nhận giao dịch bị ảnh hưởng.",

        primaryDependency: {
            dependencyId:
                "dep-payment-mysql",

            name:
                "MySQL payment_db",

            ownerService:
                "PAYMENT-SERVICE",

            status:
                "DEGRADED",

            required:
                true,

            hasFallback:
                false,
        },

        relatedDependencies: [
            {
                dependencyId:
                    "dep-booking-payment",

                name:
                    "PAYMENT-SERVICE",

                ownerService:
                    "BOOKING-SERVICE",

                status:
                    "DEGRADED",

                required:
                    true,

                hasFallback:
                    true,
            },

            {
                dependencyId:
                    "dep-payment-redis",

                name:
                    "Redis",

                ownerService:
                    "PAYMENT-SERVICE",

                status:
                    "UP",

                required:
                    false,

                hasFallback:
                    true,
            },
        ],

        affectedServices: [
            "PAYMENT-SERVICE",
            "BOOKING-SERVICE",
        ],

        recommendation:
            "Nên thông báo bảo trì đối với chức năng thanh toán nếu trạng thái DEGRADED tiếp tục kéo dài hoặc error rate vượt ngưỡng.",

        topologyNodeId:
            "payment-mysql",

        topologyConnectionId:
            "conn-payment-mysql",

        traceId:
            "9cd842a101",
    },

    "impact-booking-confirm": {
        id:
            "impact-booking-confirm",

        functionName:
            "Xác nhận Booking",

        module:
            "Booking",

        impact:
            "HIGH",

        available:
            true,

        maintenanceNotice:
            true,

        description:
            "Một số luồng xác nhận booking phụ thuộc trạng thái thanh toán.",

        reason:
            "BOOKING-SERVICE vẫn hoạt động nhưng phụ thuộc PAYMENT-SERVICE để xác nhận trạng thái thanh toán trong các booking cần thanh toán online.",

        primaryDependency: {
            dependencyId:
                "dep-booking-payment",

            name:
                "PAYMENT-SERVICE",

            ownerService:
                "BOOKING-SERVICE",

            status:
                "DEGRADED",

            required:
                true,

            hasFallback:
                true,
        },

        relatedDependencies: [
            {
                dependencyId:
                    "dep-payment-mysql",

                name:
                    "MySQL payment_db",

                ownerService:
                    "PAYMENT-SERVICE",

                status:
                    "DEGRADED",

                required:
                    true,

                hasFallback:
                    false,
            },
        ],

        affectedServices: [
            "BOOKING-SERVICE",
            "PAYMENT-SERVICE",
        ],

        recommendation:
            "Chưa cần dừng toàn bộ Booking, nhưng nên cảnh báo khả năng xác nhận thanh toán và hoàn tất Booking bị chậm.",

        topologyNodeId:
            "payment-service",

        topologyConnectionId:
            "conn-booking-payment",

        traceId:
            "61ab9042df",
    },

    "impact-chat": {
        id:
            "impact-chat",

        functionName:
            "Chat",

        module:
            "Chat",

        impact:
            "NONE",

        available:
            true,

        maintenanceNotice:
            false,

        description:
            "Chat không phụ thuộc trực tiếp PAYMENT-SERVICE nên vẫn hoạt động bình thường.",

        reason:
            "Luồng Chat không nằm trên dependency path của PAYMENT-SERVICE hoặc payment_db.",

        primaryDependency: {
            dependencyId:
                "dep-payment-mysql",

            name:
                "MySQL payment_db",

            ownerService:
                "PAYMENT-SERVICE",

            status:
                "DEGRADED",

            required:
                false,

            hasFallback:
                false,
        },

        relatedDependencies:
            [],

        affectedServices:
            [],

        recommendation:
            "Không cần thông báo bảo trì cho chức năng Chat.",

        topologyNodeId:
            "payment-mysql",
    },

    "impact-login": {
        id:
            "impact-login",

        functionName:
            "Đăng nhập",

        module:
            "Authentication",

        impact:
            "NONE",

        available:
            true,

        maintenanceNotice:
            false,

        description:
            "AUTH-SERVICE hoạt động độc lập với dependency thanh toán.",

        reason:
            "Đăng nhập sử dụng AUTH-SERVICE và auth_db, không phụ thuộc trực tiếp PAYMENT-SERVICE.",

        primaryDependency: {
            dependencyId:
                "dep-payment-mysql",

            name:
                "MySQL payment_db",

            ownerService:
                "PAYMENT-SERVICE",

            status:
                "DEGRADED",

            required:
                false,

            hasFallback:
                false,
        },

        relatedDependencies:
            [],

        affectedServices:
            [],

        recommendation:
            "Không cần thông báo bảo trì cho chức năng đăng nhập.",
    },
};

export default function AdminDependencyBusinessImpactDetailScreen() {
    const navigation =
        useNavigation<NavigationProp>();

    const route =
        useRoute<DetailRoute>();

    const {
        impactId,
    } = route.params;

    const impact =
        BUSINESS_IMPACT_DETAILS[
        impactId
        ];

    if (!impact) {
        return (
            <AdminLayout>
                <AdminPageHeader
                    title="Chi tiết ảnh hưởng"
                    subtitle={
                        impactId
                    }
                    onBack={() => {
                        navigation.goBack();
                    }}
                />

                <AdminScreenContainer>
                    <View className="rounded-lg border border-border bg-white p-4">
                        <Text className="text-sm font-medium text-text">
                            Không tìm thấy dữ liệu ảnh hưởng.
                        </Text>
                    </View>
                </AdminScreenContainer>
            </AdminLayout>
        );
    }

    const impactConfig =
        getImpactConfig(
            impact.impact,
        );

    return (
        <AdminLayout>
            <AdminPageHeader
                title="Ảnh hưởng nghiệp vụ"
                subtitle={
                    impact.functionName
                }
                onBack={() => {
                    navigation.goBack();
                }}
            />

            <AdminScreenContainer>
                {/* Summary */}
                <View className="mb-5 rounded-lg border border-border bg-white p-4">
                    <View className="flex-row items-start gap-3">
                        <View
                            className={`h-10 w-10 items-center justify-center rounded-lg ${impactConfig.iconContainer}`}
                        >
                            <TriangleAlert
                                size={18}
                                color={
                                    impactConfig.iconColor
                                }
                            />
                        </View>

                        <View className="flex-1">
                            <View className="flex-row items-start gap-3">
                                <View className="flex-1">
                                    <Text className="text-sm font-medium text-text">
                                        {
                                            impact.functionName
                                        }
                                    </Text>

                                    <Text className="mt-1 text-[10px] text-text-secondary">
                                        Module ·{" "}
                                        {
                                            impact.module
                                        }
                                    </Text>
                                </View>

                                <View
                                    className={`rounded-md px-2 py-1 ${impactConfig.container}`}
                                >
                                    <Text
                                        className={`text-[8px] font-medium ${impactConfig.text}`}
                                    >
                                        {
                                            impact.impact
                                        }
                                    </Text>
                                </View>
                            </View>

                            <Text className="mt-3 text-xs leading-5 text-text-secondary">
                                {
                                    impact.description
                                }
                            </Text>
                        </View>
                    </View>
                </View>

                {/* Overview */}
                <AdminSection
                    title="Tổng quan ảnh hưởng"
                    description="Mức độ tác động lên chức năng nghiệp vụ"
                >
                    <View className="gap-1">
                        <View className="flex-row gap-1">
                            <AdminDependencyMetricCard
                                title="Mức ảnh hưởng"
                                value={
                                    impact.impact
                                }
                                icon={
                                    TriangleAlert
                                }
                                valueClassName={
                                    impactConfig.metricText
                                }
                            />

                            <AdminDependencyMetricCard
                                title="Trạng thái"
                                value={
                                    impact.available
                                        ? "Hoạt động"
                                        : "Gián đoạn"
                                }
                                icon={
                                    Activity
                                }
                                valueClassName={
                                    impact.available
                                        ? "text-success"
                                        : "text-danger"
                                }
                            />
                        </View>

                        <View className="flex-row gap-1">
                            <AdminDependencyMetricCard
                                title="Service ảnh hưởng"
                                value={String(
                                    impact
                                        .affectedServices
                                        .length,
                                )}
                                note="Trực tiếp"
                                icon={
                                    Server
                                }
                            />

                            <AdminDependencyMetricCard
                                title="Thông báo"
                                value={
                                    impact.maintenanceNotice
                                        ? "Cần"
                                        : "Không"
                                }
                                icon={
                                    BellRing
                                }
                                valueClassName={
                                    impact.maintenanceNotice
                                        ? "text-amber-700"
                                        : "text-success"
                                }
                            />
                        </View>
                    </View>
                </AdminSection>

                {/* Reason */}
                <AdminSection
                    title="Nguyên nhân ảnh hưởng"
                    description="Dependency khiến chức năng này bị tác động"
                >
                    <View className="rounded-lg border border-border bg-white p-4">
                        <Text className="text-xs leading-5 text-text-secondary">
                            {
                                impact.reason
                            }
                        </Text>
                    </View>
                </AdminSection>

                {/* Primary dependency */}
                <AdminSection
                    title="Dependency chính"
                    description="Dependency có tác động trực tiếp đến chức năng"
                >
                    <DependencyRow
                        dependency={
                            impact.primaryDependency
                        }
                        onPress={() => {
                            navigation.navigate(
                                "AdminServiceDependencyAnalysisDetail",
                                {
                                    dependencyId:
                                        impact
                                            .primaryDependency
                                            .dependencyId,
                                },
                            );
                        }}
                    />
                </AdminSection>

                {/* Related dependencies */}
                {impact.relatedDependencies.length >
                    0 && (
                        <AdminSection
                            title="Dependency liên quan"
                            description="Các dependency khác nằm trong cùng luồng xử lý"
                        >
                            <View className="overflow-hidden rounded-lg border border-border bg-white">
                                {impact.relatedDependencies.map(
                                    (
                                        dependency,
                                        index,
                                    ) => (
                                        <DependencyRow
                                            key={
                                                dependency.dependencyId
                                            }
                                            dependency={
                                                dependency
                                            }
                                            embedded
                                            showDivider={
                                                index !==
                                                impact
                                                    .relatedDependencies
                                                    .length -
                                                1
                                            }
                                            onPress={() => {
                                                navigation.navigate(
                                                    "AdminServiceDependencyAnalysisDetail",
                                                    {
                                                        dependencyId:
                                                            dependency.dependencyId,
                                                    },
                                                );
                                            }}
                                        />
                                    ),
                                )}
                            </View>
                        </AdminSection>
                    )}

                {/* Services */}
                <AdminSection
                    title="Service liên quan"
                    description="Service trực tiếp nằm trong phạm vi ảnh hưởng"
                >
                    <View className="overflow-hidden rounded-lg border border-border bg-white">
                        {impact.affectedServices.length >
                            0 ? (
                            impact.affectedServices.map(
                                (
                                    service,
                                    index,
                                ) => (
                                    <ServiceRow
                                        key={
                                            service
                                        }
                                        serviceName={
                                            service
                                        }
                                        showDivider={
                                            index !==
                                            impact
                                                .affectedServices
                                                .length -
                                            1
                                        }
                                        onPress={() => {
                                            navigation.navigate(
                                                "AdminServiceHealth",
                                                {
                                                    serviceName:
                                                        service,
                                                },
                                            );
                                        }}
                                    />
                                ),
                            )
                        ) : (
                            <View className="px-4 py-6">
                                <Text className="text-center text-xs text-text-secondary">
                                    Không có service bị
                                    ảnh hưởng trực tiếp.
                                </Text>
                            </View>
                        )}
                    </View>
                </AdminSection>

                {/* Maintenance */}
                <AdminSection
                    title="Khuyến nghị"
                    description="Đề xuất thông báo và xử lý"
                >
                    <View
                        className={`rounded-lg border p-4 ${impact.maintenanceNotice
                            ? "border-amber-200 bg-amber-50"
                            : "border-emerald-200 bg-emerald-50"
                            }`}
                    >
                        <View className="flex-row items-start gap-3">
                            {impact.maintenanceNotice ? (
                                <BellRing
                                    size={16}
                                    color="#D97706"
                                />
                            ) : (
                                <ShieldCheck
                                    size={16}
                                    color="#059669"
                                />
                            )}

                            <Text
                                className={`flex-1 text-xs leading-5 ${impact.maintenanceNotice
                                    ? "text-amber-800"
                                    : "text-emerald-800"
                                    }`}
                            >
                                {
                                    impact.recommendation
                                }
                            </Text>
                        </View>
                    </View>
                </AdminSection>

                {/* Related monitoring */}
                <AdminSection
                    title="Phân tích liên quan"
                    description="Đối chiếu với các module giám sát khác"
                >
                    <View className="overflow-hidden rounded-lg border border-border bg-white">
                        {impact.topologyNodeId && (
                            <RelatedRow
                                icon={
                                    Network
                                }
                                title="Topology Node"
                                description="Mở thành phần liên quan trên Service Topology"
                                onPress={() => {
                                    navigation.navigate(
                                        "AdminTopologyNodeDetail",
                                        {
                                            nodeId:
                                                impact.topologyNodeId!,
                                        },
                                    );
                                }}
                            />
                        )}

                        {impact.topologyConnectionId && (
                            <RelatedRow
                                icon={
                                    GitBranch
                                }
                                title="Topology Connection"
                                description="Xem connection liên quan"
                                onPress={() => {
                                    navigation.navigate(
                                        "AdminTopologyConnectionDetail",
                                        {
                                            connectionId:
                                                impact.topologyConnectionId!,
                                        },
                                    );
                                }}
                            />
                        )}

                        {impact.traceId && (
                            <RelatedRow
                                icon={
                                    Radar
                                }
                                title="Distributed Trace"
                                description={
                                    impact.traceId
                                }
                                onPress={() => {
                                    navigation.navigate(
                                        "AdminTraceDetail",
                                        {
                                            traceId:
                                                impact.traceId!,
                                        },
                                    );
                                }}
                            />
                        )}

                        <RelatedRow
                            icon={
                                FileText
                            }
                            title="Application Logs"
                            description="Đối chiếu log của dependency liên quan"
                            showDivider={
                                false
                            }
                            onPress={() => {
                                navigation.navigate(
                                    "AdminServiceLogs",
                                    {
                                        serviceName:
                                            impact
                                                .primaryDependency
                                                .ownerService,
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

function DependencyRow({
    dependency,
    embedded = false,
    showDivider = false,
    onPress,
}: {
    dependency:
    ImpactDependency;

    embedded?: boolean;

    showDivider?: boolean;

    onPress: () => void;
}) {
    const config =
        getDependencyStatusConfig(
            dependency.status,
        );

    const content = (
        <Pressable
            onPress={
                onPress
            }
            className={`flex-row items-center gap-3 px-4 py-4 active:bg-cream ${showDivider
                ? "border-b border-border"
                : ""
                }`}
        >
            <View className="h-9 w-9 items-center justify-center rounded-md bg-sky">
                <GitBranch
                    size={16}
                    color="#587C8D"
                />
            </View>

            <View className="flex-1">
                <View className="flex-row items-start gap-3">
                    <Text className="flex-1 text-xs font-medium text-text">
                        {
                            dependency.name
                        }
                    </Text>

                    <View
                        className={`rounded-md px-2 py-1 ${config.container}`}
                    >
                        <Text
                            className={`text-[8px] font-medium ${config.text}`}
                        >
                            {
                                dependency.status
                            }
                        </Text>
                    </View>
                </View>

                <Text className="mt-1 text-[9px] text-text-secondary">
                    {
                        dependency.ownerService
                    }
                </Text>

                <View className="mt-2 flex-row flex-wrap gap-2">
                    <SmallTag
                        text={
                            dependency.required
                                ? "Bắt buộc"
                                : "Tùy chọn"
                        }
                    />

                    {dependency.hasFallback && (
                        <SmallTag
                            text="Có fallback"
                            success
                        />
                    )}
                </View>
            </View>

            <ArrowUpRight
                size={15}
                color="#64748B"
            />
        </Pressable>
    );

    if (
        embedded
    ) {
        return content;
    }

    return (
        <View className="overflow-hidden rounded-lg border border-border bg-white">
            {content}
        </View>
    );
}

function ServiceRow({
    serviceName,
    showDivider,
    onPress,
}: {
    serviceName: string;

    showDivider: boolean;

    onPress: () => void;
}) {
    return (
        <Pressable
            onPress={
                onPress
            }
            className={`flex-row items-center gap-3 px-4 py-4 active:bg-cream ${showDivider
                ? "border-b border-border"
                : ""
                }`}
        >
            <View className="h-9 w-9 items-center justify-center rounded-md bg-sky">
                <Server
                    size={16}
                    color="#2F416D"
                />
            </View>

            <Text className="flex-1 text-xs font-medium text-text">
                {
                    serviceName
                }
            </Text>

            <ArrowUpRight
                size={15}
                color="#64748B"
            />
        </Pressable>
    );
}

function RelatedRow({
    icon: Icon,
    title,
    description,
    showDivider = true,
    onPress,
}: {
    icon:
    LucideIcon;

    title: string;

    description: string;

    showDivider?: boolean;

    onPress: () => void;
}) {
    return (
        <Pressable
            onPress={
                onPress
            }
            className={`flex-row items-center gap-3 px-4 py-4 active:bg-cream ${showDivider
                ? "border-b border-border"
                : ""
                }`}
        >
            <View className="h-9 w-9 items-center justify-center rounded-md bg-sky">
                <Icon
                    size={16}
                    color="#2F416D"
                />
            </View>

            <View className="flex-1">
                <Text className="text-sm font-medium text-text">
                    {
                        title
                    }
                </Text>

                <Text
                    numberOfLines={1}
                    className="mt-1 text-[10px] text-text-secondary"
                >
                    {
                        description
                    }
                </Text>
            </View>

            <ArrowUpRight
                size={15}
                color="#64748B"
            />
        </Pressable>
    );
}

function SmallTag({
    text,
    success = false,
}: {
    text: string;

    success?: boolean;
}) {
    return (
        <View
            className={`rounded px-2 py-1 ${success
                ? "bg-emerald-50"
                : "bg-background"
                }`}
        >
            <Text
                className={`text-[8px] font-medium ${success
                    ? "text-success"
                    : "text-text-secondary"
                    }`}
            >
                {
                    text
                }
            </Text>
        </View>
    );
}

function getImpactConfig(
    impact:
        ImpactLevel,
) {
    switch (impact) {
        case "CRITICAL":
            return {
                container:
                    "bg-red-50",

                text:
                    "text-danger",

                metricText:
                    "text-danger",

                iconContainer:
                    "bg-red-50",

                iconColor:
                    "#DC2626",
            };

        case "HIGH":
            return {
                container:
                    "bg-orange-50",

                text:
                    "text-orange-700",

                metricText:
                    "text-orange-700",

                iconContainer:
                    "bg-orange-50",

                iconColor:
                    "#C2410C",
            };

        case "MEDIUM":
            return {
                container:
                    "bg-amber-50",

                text:
                    "text-amber-700",

                metricText:
                    "text-amber-700",

                iconContainer:
                    "bg-amber-50",

                iconColor:
                    "#D97706",
            };

        case "LOW":
            return {
                container:
                    "bg-sky",

                text:
                    "text-[#587C8D]",

                metricText:
                    "text-[#587C8D]",

                iconContainer:
                    "bg-sky",

                iconColor:
                    "#587C8D",
            };

        default:
            return {
                container:
                    "bg-slate-100",

                text:
                    "text-slate-600",

                metricText:
                    "text-text",

                iconContainer:
                    "bg-slate-100",

                iconColor:
                    "#64748B",
            };
    }
}

function getDependencyStatusConfig(
    status:
        DependencyStatus,
) {
    if (
        status ===
        "UP"
    ) {
        return {
            container:
                "bg-emerald-50",

            text:
                "text-success",
        };
    }

    if (
        status ===
        "DEGRADED"
    ) {
        return {
            container:
                "bg-amber-50",

            text:
                "text-amber-700",
        };
    }

    return {
        container:
            "bg-red-50",

        text:
            "text-danger",
    };
}
