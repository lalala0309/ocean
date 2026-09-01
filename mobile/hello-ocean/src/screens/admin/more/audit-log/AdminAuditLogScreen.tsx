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

import {
    Search,
} from "lucide-react-native";

import {
    TextInput,
    View,
} from "react-native";

import AdminLayout from "../../../../layouts/AdminLayout";

import AdminScreenContainer from "../../../../components/admin/AdminScreenContainer";
import AdminSection from "../../../../components/admin/AdminSection";
import AdminPageHeader from "../../../../components/admin/common/AdminPageHeader";

import AdminAuditLogItem, {
    type AdminAuditLogData,
} from "../../../../components/admin/more/audit-log/AdminAuditLogItem";

import AdminAuditFilterBar, {
    type AdminAuditFilter,
} from "../../../../components/admin/more/audit-log/AdminAuditFilterBar";

import type {
    AdminStackParamList,
} from "../../../../navigation/types";

type NavigationProp =
    NativeStackNavigationProp<
        AdminStackParamList
    >;

const AUDIT_LOGS: AdminAuditLogData[] = [
    {
        id: "audit-001",

        action:
            "START_MAINTENANCE",

        actionLabel:
            "Bắt đầu bảo trì Payment Service",

        actionType:
            "ACTION",

        category:
            "MAINTENANCE",

        actorName:
            "Administrator",

        actorId:
            "admin-01",

        targetLabel:
            "PAYMENT-SERVICE",

        time:
            "5 phút trước",

        ip:
            "172.20.10.2",
    },

    {
        id: "audit-002",

        action:
            "SEND_NOTIFICATION",

        actionLabel:
            "Gửi thông báo hệ thống",

        actionType:
            "CREATE",

        category:
            "NOTIFICATION",

        actorName:
            "Administrator",

        actorId:
            "admin-01",

        targetLabel:
            "Bảo trì hệ thống Ocean",

        time:
            "18 phút trước",

        ip:
            "172.20.10.2",
    },

    {
        id: "audit-003",

        action:
            "BLOCK_IP",

        actionLabel:
            "Chặn IP tạm thời",

        actionType:
            "SECURITY",

        category:
            "SECURITY",

        actorName:
            "Administrator",

        actorId:
            "admin-01",

        targetLabel:
            "172.20.10.77",

        time:
            "32 phút trước",

        ip:
            "172.20.10.2",
    },

    {
        id: "audit-004",

        action:
            "RESOLVE_ALERT",

        actionLabel:
            "Đánh dấu cảnh báo đã xử lý",

        actionType:
            "UPDATE",

        category:
            "ALERT",

        actorName:
            "Administrator",

        actorId:
            "admin-01",

        targetLabel:
            "alert-payment-latency",

        time:
            "1 giờ trước",

        ip:
            "172.20.10.2",
    },

    {
        id: "audit-005",

        action:
            "UPDATE_CONFIG",

        actionLabel:
            "Cập nhật cấu hình thanh toán",

        actionType:
            "UPDATE",

        category:
            "CONFIG",

        actorName:
            "Administrator",

        actorId:
            "admin-01",

        targetLabel:
            "Payment Configuration",

        time:
            "2 giờ trước",

        ip:
            "172.20.10.2",
    },
];

export default function AdminAuditLogScreen() {
    const navigation =
        useNavigation<NavigationProp>();

    const [
        filter,
        setFilter,
    ] =
        useState<AdminAuditFilter>(
            "ALL",
        );

    const [
        keyword,
        setKeyword,
    ] = useState("");

    const filtered =
        useMemo(() => {
            return AUDIT_LOGS.filter(
                (item) => {
                    const matchesCategory =
                        filter ===
                        "ALL" ||
                        item.category ===
                        filter;

                    const query =
                        keyword
                            .trim()
                            .toLowerCase();

                    const matchesKeyword =
                        !query ||
                        item.actionLabel
                            .toLowerCase()
                            .includes(
                                query,
                            ) ||
                        item.actorName
                            .toLowerCase()
                            .includes(
                                query,
                            ) ||
                        item.targetLabel
                            .toLowerCase()
                            .includes(
                                query,
                            );

                    return (
                        matchesCategory &&
                        matchesKeyword
                    );
                },
            );
        }, [
            filter,
            keyword,
        ]);

    return (
        <AdminLayout>
            <AdminPageHeader
                title="Audit Log"
                subtitle="Lịch sử thao tác quản trị"
                onBack={() => {
                    navigation.goBack();
                }}
            />

            <AdminScreenContainer>
                <AdminSection
                    title="Tìm kiếm"
                    description="Tìm theo hành động, Admin hoặc đối tượng"
                >
                    <View className="flex-row items-center rounded-xl border border-border bg-white px-3">
                        <Search
                            size={17}
                            color="#64748B"
                        />

                        <TextInput
                            value={
                                keyword
                            }
                            onChangeText={
                                setKeyword
                            }
                            placeholder="Tìm trong Audit Log..."
                            placeholderTextColor="#94A3B8"
                            className="h-11 flex-1 px-3 text-sm text-text"
                        />
                    </View>
                </AdminSection>

                <AdminSection
                    title="Bộ lọc"
                >
                    <AdminAuditFilterBar
                        value={
                            filter
                        }
                        onChange={
                            setFilter
                        }
                    />
                </AdminSection>

                <AdminSection
                    title="Hoạt động"
                    description={`${filtered.length} bản ghi`}
                >
                    <View className="overflow-hidden rounded-2xl border border-border bg-white">
                        {filtered.map(
                            (
                                item,
                                index,
                            ) => (
                                <AdminAuditLogItem
                                    key={
                                        item.id
                                    }
                                    item={
                                        item
                                    }
                                    showDivider={
                                        index !==
                                        filtered.length -
                                        1
                                    }
                                    onPress={() => {
                                        navigation.navigate(
                                            "AdminAuditLogDetail",
                                            {
                                                auditId:
                                                    item.id,
                                            },
                                        );
                                    }}
                                />
                            ),
                        )}
                    </View>
                </AdminSection>
            </AdminScreenContainer>
        </AdminLayout>
    );
}
