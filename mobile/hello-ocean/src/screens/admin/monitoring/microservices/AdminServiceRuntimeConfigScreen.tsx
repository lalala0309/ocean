import type { RouteProp } from "@react-navigation/native";
import {
    CheckCircle2,
    RefreshCw,
    ShieldAlert,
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

import AdminScreenContainer from "../../../../components/admin/AdminScreenContainer";
import AdminPageHeader from "../../../../components/admin/common/AdminPageHeader";

import AdminRuntimeConfigGroup from "../../../../components/admin/monitoring/microservices/runtime/AdminRuntimeConfigGroup";

import AdminRuntimeConfigItem from "../../../../components/admin/monitoring/microservices/runtime/AdminRuntimeConfigItem";

import AdminLayout from "../../../../layouts/AdminLayout";

import type {
    AdminStackParamList,
} from "../../../../navigation/types";

type AdminNavigationProp =
    NativeStackNavigationProp<
        AdminStackParamList
    >;

type RuntimeRoute =
    RouteProp<
        AdminStackParamList,
        "AdminServiceRuntimeConfig"
    >;

type RuntimeConfig = {
    serviceName: string;

    profile: string;

    server: {
        port: string;
        contextPath: string;
    };

    eureka: {
        enabled: string;
        serviceUrl: string;
        instancePreferIp: string;
    };

    database: {
        url: string;
        username: string;
        password: string;
        poolMaxSize: string;
        poolMinIdle: string;
    };

    redis?: {
        host: string;
        port: string;
        password: string;
        timeout: string;
    };

    feign: {
        connectTimeout: string;
        readTimeout: string;
        retryEnabled: string;
    };

    actuator: {
        basePath: string;
        exposedEndpoints: string;
        healthDetails: string;
    };

    runtime: {
        javaVersion: string;
        timezone: string;
        maxHeap: string;
        activeThreads: string;
    };
};

const MOCK_CONFIGS: Record<
    string,
    RuntimeConfig
> = {
    "PAYMENT-SERVICE": {
        serviceName:
            "PAYMENT-SERVICE",

        profile:
            "prod",

        server: {
            port:
                "8083",

            contextPath:
                "/",
        },

        eureka: {
            enabled:
                "true",

            serviceUrl:
                "http://discovery-server:8761/eureka/",

            instancePreferIp:
                "true",
        },

        database: {
            url:
                "jdbc:mysql://mysql:3306/payment_db",

            username:
                "payment_user",

            password:
                "hidden",

            poolMaxSize:
                "20",

            poolMinIdle:
                "5",
        },

        redis: {
            host:
                "redis",

            port:
                "6379",

            password:
                "hidden",

            timeout:
                "2000 ms",
        },

        feign: {
            connectTimeout:
                "3000 ms",

            readTimeout:
                "5000 ms",

            retryEnabled:
                "false",
        },

        actuator: {
            basePath:
                "/actuator",

            exposedEndpoints:
                "health, info, metrics, prometheus",

            healthDetails:
                "when-authorized",
        },

        runtime: {
            javaVersion:
                "21",

            timezone:
                "Asia/Ho_Chi_Minh",

            maxHeap:
                "512 MB",

            activeThreads:
                "47",
        },
    },

    "AUTH-SERVICE": {
        serviceName:
            "AUTH-SERVICE",

        profile:
            "prod",

        server: {
            port:
                "8081",

            contextPath:
                "/",
        },

        eureka: {
            enabled:
                "true",

            serviceUrl:
                "http://discovery-server:8761/eureka/",

            instancePreferIp:
                "true",
        },

        database: {
            url:
                "jdbc:mysql://mysql:3306/auth_db",

            username:
                "auth_user",

            password:
                "hidden",

            poolMaxSize:
                "20",

            poolMinIdle:
                "5",
        },

        redis: {
            host:
                "redis",

            port:
                "6379",

            password:
                "hidden",

            timeout:
                "2000 ms",
        },

        feign: {
            connectTimeout:
                "3000 ms",

            readTimeout:
                "5000 ms",

            retryEnabled:
                "false",
        },

        actuator: {
            basePath:
                "/actuator",

            exposedEndpoints:
                "health, info, metrics",

            healthDetails:
                "when-authorized",
        },

        runtime: {
            javaVersion:
                "21",

            timezone:
                "Asia/Ho_Chi_Minh",

            maxHeap:
                "512 MB",

            activeThreads:
                "38",
        },
    },
};

const DEFAULT_CONFIG =
    MOCK_CONFIGS[
    "PAYMENT-SERVICE"
    ];

export default function AdminServiceRuntimeConfigScreen() {
    const navigation =
        useNavigation<AdminNavigationProp>();

    const route =
        useRoute<RuntimeRoute>();

    const serviceName =
        route.params
            ?.serviceName ??
        "PAYMENT-SERVICE";

    const config =
        MOCK_CONFIGS[
        serviceName
        ] ??
        DEFAULT_CONFIG;

    return (
        <AdminLayout>
            <AdminPageHeader
                title="Cấu hình đang chạy"
                subtitle={
                    config.serviceName
                }
                onBack={() => {
                    navigation.goBack();
                }}
            />

            <AdminScreenContainer>
                <View className="mb-5">
                    <Text className="text-xl font-bold text-text">
                        Runtime configuration
                    </Text>

                    <Text className="mt-2 text-sm leading-5 text-text-secondary">
                        Xem các cấu hình
                        đang có hiệu lực
                        trên instance hiện
                        tại.
                    </Text>
                </View>

                <View className="mb-5 flex-row items-center rounded-xl border border-border bg-white p-4">
                    <View className="h-9 w-9 items-center justify-center rounded-lg bg-emerald-50">
                        <CheckCircle2
                            size={17}
                            color="#059669"
                        />
                    </View>

                    <View className="ml-3 flex-1">
                        <Text className="text-sm font-semibold text-text">
                            Profile đang hoạt động
                        </Text>

                        <Text className="mt-1 text-xs text-text-secondary">
                            {config.profile}
                        </Text>
                    </View>

                    <Pressable
                        onPress={() => {
                            console.log(
                                "Refresh runtime config",
                                config.serviceName,
                            );
                        }}
                        className="h-9 w-9 items-center justify-center rounded-lg bg-background"
                    >
                        <RefreshCw
                            size={16}
                            color="#587C8D"
                        />
                    </Pressable>
                </View>

                <AdminRuntimeConfigGroup
                    title="Server"
                    description="Thông tin runtime của HTTP server"
                >
                    <AdminRuntimeConfigItem
                        label="server.port"
                        value={
                            config.server.port
                        }
                    />

                    <AdminRuntimeConfigItem
                        label="server.servlet.context-path"
                        value={
                            config.server.contextPath
                        }
                        showDivider={
                            false
                        }
                    />
                </AdminRuntimeConfigGroup>

                <AdminRuntimeConfigGroup
                    title="Eureka"
                    description="Cấu hình đăng ký và discovery service"
                >
                    <AdminRuntimeConfigItem
                        label="eureka.client.enabled"
                        value={
                            config.eureka.enabled
                        }
                    />

                    <AdminRuntimeConfigItem
                        label="eureka.client.service-url.defaultZone"
                        value={
                            config.eureka.serviceUrl
                        }
                    />

                    <AdminRuntimeConfigItem
                        label="eureka.instance.prefer-ip-address"
                        value={
                            config.eureka.instancePreferIp
                        }
                        showDivider={
                            false
                        }
                    />
                </AdminRuntimeConfigGroup>

                <AdminRuntimeConfigGroup
                    title="Database"
                    description="DataSource và connection pool"
                >
                    <AdminRuntimeConfigItem
                        label="spring.datasource.url"
                        value={
                            config.database.url
                        }
                    />

                    <AdminRuntimeConfigItem
                        label="spring.datasource.username"
                        value={
                            config.database.username
                        }
                    />

                    <AdminRuntimeConfigItem
                        label="spring.datasource.password"
                        value={
                            config.database.password
                        }
                        sensitive
                    />

                    <AdminRuntimeConfigItem
                        label="hikari.maximum-pool-size"
                        value={
                            config.database.poolMaxSize
                        }
                    />

                    <AdminRuntimeConfigItem
                        label="hikari.minimum-idle"
                        value={
                            config.database.poolMinIdle
                        }
                        showDivider={
                            false
                        }
                    />
                </AdminRuntimeConfigGroup>

                {config.redis && (
                    <AdminRuntimeConfigGroup
                        title="Redis"
                        description="Thông tin kết nối cache"
                    >
                        <AdminRuntimeConfigItem
                            label="redis.host"
                            value={
                                config.redis.host
                            }
                        />

                        <AdminRuntimeConfigItem
                            label="redis.port"
                            value={
                                config.redis.port
                            }
                        />

                        <AdminRuntimeConfigItem
                            label="redis.password"
                            value={
                                config.redis.password
                            }
                            sensitive
                        />

                        <AdminRuntimeConfigItem
                            label="redis.timeout"
                            value={
                                config.redis.timeout
                            }
                            showDivider={
                                false
                            }
                        />
                    </AdminRuntimeConfigGroup>
                )}

                <AdminRuntimeConfigGroup
                    title="Feign & timeout"
                    description="Thiết lập giao tiếp giữa các service"
                >
                    <AdminRuntimeConfigItem
                        label="connect-timeout"
                        value={
                            config.feign.connectTimeout
                        }
                    />

                    <AdminRuntimeConfigItem
                        label="read-timeout"
                        value={
                            config.feign.readTimeout
                        }
                    />

                    <AdminRuntimeConfigItem
                        label="retry.enabled"
                        value={
                            config.feign.retryEnabled
                        }
                        showDivider={
                            false
                        }
                    />
                </AdminRuntimeConfigGroup>

                <AdminRuntimeConfigGroup
                    title="Actuator"
                    description="Management endpoint đang được cấu hình"
                >
                    <AdminRuntimeConfigItem
                        label="management.endpoints.web.base-path"
                        value={
                            config.actuator.basePath
                        }
                    />

                    <AdminRuntimeConfigItem
                        label="exposure.include"
                        value={
                            config.actuator.exposedEndpoints
                        }
                    />

                    <AdminRuntimeConfigItem
                        label="health.show-details"
                        value={
                            config.actuator.healthDetails
                        }
                        showDivider={
                            false
                        }
                    />
                </AdminRuntimeConfigGroup>

                <AdminRuntimeConfigGroup
                    title="Runtime"
                    description="Thông tin JVM của instance"
                >
                    <AdminRuntimeConfigItem
                        label="Java"
                        value={
                            config.runtime.javaVersion
                        }
                    />

                    <AdminRuntimeConfigItem
                        label="Timezone"
                        value={
                            config.runtime.timezone
                        }
                    />

                    <AdminRuntimeConfigItem
                        label="Max heap"
                        value={
                            config.runtime.maxHeap
                        }
                    />

                    <AdminRuntimeConfigItem
                        label="Active threads"
                        value={
                            config.runtime.activeThreads
                        }
                        showDivider={
                            false
                        }
                    />
                </AdminRuntimeConfigGroup>

                <View className="mb-6 flex-row items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4">
                    <ShieldAlert
                        size={18}
                        color="#D97706"
                    />

                    <Text className="flex-1 text-xs leading-5 text-amber-800">
                        Password, secret,
                        token, API key và
                        credential khác luôn
                        được che. Admin
                        không được xem giá
                        trị plaintext từ màn
                        hình này.
                    </Text>
                </View>
            </AdminScreenContainer>
        </AdminLayout>
    );
}
