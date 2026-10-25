import type { RouteProp } from "@react-navigation/native";
import {
    Alert,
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

import AdminConfigHistoryStatusBadge, {
    type ConfigHistoryStatus,
} from "../../../../components/admin/more/config-history/AdminConfigHistoryStatusBadge";

import AdminConfigHistoryInfoRow from "../../../../components/admin/more/config-history/AdminConfigHistoryInfoRow";

import AdminConfigHistoryChangeItem from "../../../../components/admin/more/config-history/AdminConfigHistoryChangeItem";

import AdminConfigHistoryRestorePanel from "../../../../components/admin/more/config-history/AdminConfigHistoryRestorePanel";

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
        "AdminConfigHistoryDetail"
    >;

type ConfigChange = {
    field: string;

    before?: string;

    after?: string;
};

type ConfigHistoryDetail = {
    id: string;

    version: number;

    status:
    ConfigHistoryStatus;

    module: string;

    title: string;

    description: string;

    changedBy: string;

    adminId: string;

    changedAt: string;

    reason?: string;

    auditId?: string;

    changes:
    ConfigChange[];
};

const DETAILS: Record<
    string,
    ConfigHistoryDetail
> = {
    "config-history-001": {
        id:
            "config-history-001",

        version:
            7,

        status:
            "CURRENT",

        module:
            "Thanh toán",

        title:
            "Cập nhật điều kiện COD",

        description:
            "Điều chỉnh điều kiện sử dụng COD dựa trên điểm uy tín.",

        changedBy:
            "Administrator",

        adminId:
            "admin-01",

        changedAt:
            "18/08/2026 00:52:18",

        reason:
            "Điều chỉnh chính sách COD.",

        auditId:
            "audit-007",

        changes: [
            {
                field:
                    "codReputationThreshold",

                before:
                    "60",

                after:
                    "70",
            },
        ],
    },

    "config-history-002": {
        id:
            "config-history-002",

        version:
            6,

        status:
            "SUPERSEDED",

        module:
            "Thanh toán",

        title:
            "Cập nhật Payment Timeout",

        description:
            "Điều chỉnh thời gian chờ hoàn tất payment.",

        changedBy:
            "Administrator",

        adminId:
            "admin-01",

        changedAt:
            "17/08/2026 18:42:04",

        auditId:
            "audit-006",

        changes: [
            {
                field:
                    "paymentTimeout",

                before:
                    "10 phút",

                after:
                    "15 phút",
            },
        ],
    },

    "config-history-003": {
        id:
            "config-history-003",

        version:
            5,

        status:
            "SUPERSEDED",

        module:
            "Uy tín",

        title:
            "Cập nhật luật Provider no-show",

        description:
            "Điều chỉnh mức trừ điểm cho Provider không xuất hiện.",

        changedBy:
            "Administrator",

        adminId:
            "admin-01",

        changedAt:
            "17/08/2026 17:22:10",

        reason:
            "Tăng mức xử phạt.",

        auditId:
            "audit-005",

        changes: [
            {
                field:
                    "PROVIDER_NO_SHOW.penalty",

                before:
                    "10",

                after:
                    "15",
            },
        ],
    },
};

export default function AdminConfigHistoryDetailScreen() {
    const navigation =
        useNavigation<NavigationProp>();

    const route =
        useRoute<DetailRoute>();

    const {
        historyId,
    } = route.params;

    const item =
        DETAILS[
        historyId
        ];

    if (!item) {
        return (
            <AdminLayout>
                <AdminPageHeader
                    title="Chi tiết cấu hình"
                    onBack={() => {
                        navigation.goBack();
                    }}
                />

                <AdminScreenContainer>
                    <View className="rounded-2xl border border-border bg-white p-4">
                        <Text className="text-sm font-medium text-text">
                            Không tìm thấy phiên bản cấu hình.
                        </Text>
                    </View>
                </AdminScreenContainer>
            </AdminLayout>
        );
    }

    const canRestore =
        item.status !==
        "CURRENT";

    const handleRestore =
        () => {
            Alert.alert(
                "Khôi phục cấu hình",
                `Khôi phục cấu hình từ phiên bản v${item.version}? Hệ thống sẽ tạo một phiên bản mới.`,
                [
                    {
                        text:
                            "Hủy",

                        style:
                            "cancel",
                    },

                    {
                        text:
                            "Khôi phục",

                        onPress:
                            () => {
                                console.log(
                                    "RESTORE CONFIG VERSION:",
                                    item.id,
                                );

                                navigation.goBack();
                            },
                    },
                ],
            );
        };

    return (
        <AdminLayout>
            <AdminPageHeader
                title="Chi tiết cấu hình"
                subtitle={`Version ${item.version}`}
                onBack={() => {
                    navigation.goBack();
                }}
            />

            <AdminScreenContainer>
                <View className="mb-5 rounded-2xl border border-border bg-white p-4">
                    <View className="flex-row items-start justify-between gap-3">
                        <View className="flex-1">
                            <Text className="text-base font-semibold text-text">
                                {item.title}
                            </Text>

                            <Text className="mt-1 text-[10px] text-text-secondary">
                                {item.module}
                            </Text>
                        </View>

                        <AdminConfigHistoryStatusBadge
                            status={
                                item.status
                            }
                        />
                    </View>

                    <Text className="mt-3 text-[11px] leading-5 text-text-secondary">
                        {item.description}
                    </Text>
                </View>

                <AdminSection
                    title="Phiên bản"
                >
                    <View className="overflow-hidden rounded-2xl border border-border bg-white">
                        <AdminConfigHistoryInfoRow
                            label="Version"
                            value={`v${item.version}`}
                        />

                        <AdminConfigHistoryInfoRow
                            label="Module"
                            value={
                                item.module
                            }
                        />

                        <AdminConfigHistoryInfoRow
                            label="Thời gian"
                            value={
                                item.changedAt
                            }
                        />

                        <AdminConfigHistoryInfoRow
                            label="Người thay đổi"
                            value={
                                item.changedBy
                            }
                        />

                        <AdminConfigHistoryInfoRow
                            label="Admin ID"
                            value={
                                item.adminId
                            }
                            selectable
                            showDivider={
                                false
                            }
                        />
                    </View>
                </AdminSection>

                {item.reason ? (
                    <AdminSection title="Lý do">
                        <View className="rounded-2xl border border-border bg-white p-4">
                            <Text className="text-[11px] leading-5 text-text-secondary">
                                {item.reason}
                            </Text>
                        </View>
                    </AdminSection>
                ) : null}

                <AdminSection
                    title="Thay đổi"
                    description="So sánh giá trị trước và sau"
                >
                    <View className="overflow-hidden rounded-2xl border border-border bg-white">
                        {item.changes.map(
                            (
                                change,
                                index,
                            ) => (
                                <AdminConfigHistoryChangeItem
                                    key={
                                        change.field
                                    }
                                    field={
                                        change.field
                                    }
                                    before={
                                        change.before
                                    }
                                    after={
                                        change.after
                                    }
                                    showDivider={
                                        index !==
                                        item.changes.length -
                                        1
                                    }
                                />
                            ),
                        )}
                    </View>
                </AdminSection>

                {item.auditId ? (
                    <AdminSection
                        title="Audit liên quan"
                    >
                        <View className="overflow-hidden rounded-2xl border border-border bg-white">
                            <AdminConfigHistoryInfoRow
                                label="Audit ID"
                                value={
                                    item.auditId
                                }
                                selectable
                                showDivider={
                                    false
                                }
                            />
                        </View>
                    </AdminSection>
                ) : null}

                {canRestore ? (
                    <AdminSection
                        title="Khôi phục"
                    >
                        <AdminConfigHistoryRestorePanel
                            onRestore={
                                handleRestore
                            }
                        />
                    </AdminSection>
                ) : null}
            </AdminScreenContainer>
        </AdminLayout>
    );
}
