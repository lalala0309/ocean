import type {
    NativeStackScreenProps,
} from "@react-navigation/native-stack";
import {
    ArrowUpRight,
} from "lucide-react-native";
import {
    useMemo,
} from "react";
import {
    Pressable,
    ScrollView,
    Text,
    View,
} from "react-native";

import AdminPageHeader from "../../../components/admin/common/AdminPageHeader";

import AdminReconciliationInformation from "../../../components/admin/payments/reconciliation/AdminReconciliationInformation";
import AdminReconciliationSummary from "../../../components/admin/payments/reconciliation/AdminReconciliationSummary";

import AdminLayout from "../../../layouts/AdminLayout";

import type {
    AdminStackParamList,
} from "../../../navigation/types";

import type {
    AdminReconciliation,
} from "../../../types/admin/reconciliation";

type Props =
    NativeStackScreenProps<
        AdminStackParamList,
        "AdminReconciliationDetail"
    >;

const mockReconciliations: AdminReconciliation[] =
    [
        {
            reconciliationId: 8001,

            reconciliationCode:
                "RC-20260807-8001",

            status: "MATCHED",

            paymentId: 9001,
            paymentCode:
                "OCEAN-BK0501",

            bookingId: 501,
            bookingCode:
                "BK-20260806-0501",

            webhookEventId: 10001,

            bankTransactionId:
                "SEPAY-20260806-984512",

            systemAmount: 180000,
            bankAmount: 180000,

            differenceAmount: 0,

            description:
                "Payment và giao dịch ngân hàng khớp hoàn toàn.",

            createdAt:
                "2026-08-07T08:00:00",

            checkedAt:
                "2026-08-07T08:01:00",
        },

        {
            reconciliationId: 8002,

            reconciliationCode:
                "RC-20260807-8002",

            status:
                "AMOUNT_MISMATCH",

            paymentId: 9003,
            paymentCode:
                "OCEAN-BK0503",

            bookingId: 503,
            bookingCode:
                "BK-20260805-0503",

            webhookEventId: 10006,

            bankTransactionId:
                "SEPAY-20260807-220011",

            systemAmount: 320000,
            bankAmount: 300000,

            differenceAmount:
                -20000,

            description:
                "Khách hàng chuyển thiếu 20.000đ.",

            createdAt:
                "2026-08-07T09:00:00",

            checkedAt:
                "2026-08-07T09:02:00",
        },
    ];

export default function AdminReconciliationDetailScreen({
    navigation,
    route,
}: Props) {
    const item =
        useMemo(() => {
            return (
                mockReconciliations.find(
                    (entry) =>
                        entry.reconciliationId ===
                        route.params
                            .reconciliationId,
                ) ?? null
            );
        }, [
            route.params
                .reconciliationId,
        ]);

    if (!item) {
        return (
            <AdminLayout>
                <AdminPageHeader
                    title="Chi tiết đối soát"
                    onBack={() => {
                        navigation.goBack();
                    }}
                />

                <View className="flex-1 items-center justify-center bg-background px-5">
                    <Text className="text-base font-semibold text-text">
                        Không tìm thấy bản ghi đối soát
                    </Text>
                </View>
            </AdminLayout>
        );
    }

    return (
        <AdminLayout>
            <AdminPageHeader
                title="Chi tiết đối soát"
                subtitle={
                    item.reconciliationCode
                }
                onBack={() => {
                    navigation.goBack();
                }}
            />

            <ScrollView
                className="flex-1 bg-background"
                contentContainerClassName="px-3 pb-10 pt-3"
                showsVerticalScrollIndicator={
                    false
                }
            >
                <AdminReconciliationSummary
                    item={item}
                />

                <View className="mt-2">
                    <AdminReconciliationInformation
                        item={item}
                    />
                </View>

                <View className="mt-2 rounded-xl border border-border bg-white p-3">
                    <Text className="text-sm font-semibold text-text">
                        Dữ liệu liên quan
                    </Text>

                    {!!item.paymentId && (
                        <LinkRow
                            label="Thanh toán"
                            value={
                                item.paymentCode ??
                                `#${item.paymentId}`
                            }
                            onPress={() => {
                                navigation.navigate(
                                    "AdminPaymentDetail",
                                    {
                                        paymentId:
                                            item.paymentId!,
                                    },
                                );
                            }}
                        />
                    )}

                    {!!item.webhookEventId && (
                        <LinkRow
                            label="Webhook"
                            value={`Event #${item.webhookEventId}`}
                            onPress={() => {
                                navigation.navigate(
                                    "AdminPaymentWebhookDetail",
                                    {
                                        webhookEventId:
                                            item.webhookEventId!,
                                    },
                                );
                            }}
                        />
                    )}

                    {!!item.bookingId && (
                        <LinkRow
                            label="Booking"
                            value={
                                item.bookingCode ??
                                `#${item.bookingId}`
                            }
                            onPress={() => {
                                navigation.navigate(
                                    "AdminBookingDetail",
                                    {
                                        bookingId:
                                            item.bookingId!,
                                    },
                                );
                            }}
                            showDivider={
                                false
                            }
                        />
                    )}
                </View>
            </ScrollView>
        </AdminLayout>
    );
}

function LinkRow({
    label,
    value,
    onPress,
    showDivider = true,
}: {
    label: string;
    value: string;
    onPress: () => void;
    showDivider?: boolean;
}) {
    return (
        <Pressable
            onPress={onPress}
            className={`flex-row items-center gap-2 py-3 active:bg-background ${showDivider
                ? "border-b border-border"
                : ""
                }`}
        >
            <View className="flex-1">
                <Text className="text-[10px] text-text-secondary">
                    {label}
                </Text>

                <Text className="mt-0.5 text-sm font-medium text-primary">
                    {value}
                </Text>
            </View>

            <ArrowUpRight
                size={18}
                color="#2F416D"
            />
        </Pressable>
    );
}
