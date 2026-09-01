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

import AdminRefundActions from "../../../components/admin/payments/refund/AdminRefundActions";
import AdminRefundInformation from "../../../components/admin/payments/refund/AdminRefundInformation";
import AdminRefundSummary from "../../../components/admin/payments/refund/AdminRefundSummary";

import AdminLayout from "../../../layouts/AdminLayout";

import type {
    AdminStackParamList,
} from "../../../navigation/types";

import type {
    AdminRefund,
} from "../../../types/admin/refund";

type Props =
    NativeStackScreenProps<
        AdminStackParamList,
        "AdminRefundDetail"
    >;

const mockRefunds: AdminRefund[] = [
    {
        refundId: 7001,
        refundCode:
            "RF-20260807-7001",

        paymentId: 9005,
        paymentCode:
            "OCEAN-BK0505",

        bookingId: 505,
        bookingCode:
            "BK-20260804-0505",

        customerId: 31,
        customerName:
            "Đỗ Tuấn Kiệt",

        amount: 440000,

        reason:
            "DISPUTE_ACCEPTED",

        reasonDetail:
            "Khiếu nại của khách hàng được chấp nhận.",

        status:
            "WAITING_BANK_INFO",

        createdAt:
            "2026-08-07T08:30:00",

        updatedAt:
            "2026-08-07T08:30:00",
    },

    {
        refundId: 7002,
        refundCode:
            "RF-20260807-7002",

        paymentId: 9006,
        paymentCode:
            "OCEAN-BK0506",

        bookingId: 506,
        bookingCode:
            "BK-20260806-0506",

        customerId: 42,
        customerName:
            "Nguyễn Thanh Hằng",

        amount: 210000,

        reason:
            "BOOKING_CANCELLED",

        reasonDetail:
            "Booking được hủy trước khi dịch vụ bắt đầu.",

        status: "PENDING",

        bankName:
            "Vietcombank",
        bankAccountNumber:
            "0123456789",
        bankAccountName:
            "NGUYEN THANH HANG",

        adminNote:
            "Đã nhận đầy đủ thông tin ngân hàng.",

        createdAt:
            "2026-08-07T09:10:00",

        updatedAt:
            "2026-08-07T09:20:00",
    },

    {
        refundId: 7003,
        refundCode:
            "RF-20260806-7003",

        paymentId: 9010,
        paymentCode:
            "OCEAN-BK0510",

        bookingId: 510,
        bookingCode:
            "BK-20260806-0510",

        customerId: 51,
        customerName:
            "Trần Quốc Khánh",

        amount: 350000,

        reason:
            "SERVICE_FAILED",

        reasonDetail:
            "Dịch vụ không thể tiếp tục thực hiện.",

        status: "PROCESSING",

        bankName:
            "MB Bank",
        bankAccountNumber:
            "0987654321",
        bankAccountName:
            "TRAN QUOC KHANH",

        adminNote:
            "Đang thực hiện chuyển khoản thủ công.",

        createdAt:
            "2026-08-06T14:30:00",

        updatedAt:
            "2026-08-07T10:00:00",

        processingAt:
            "2026-08-07T10:00:00",
    },
];

export default function AdminRefundDetailScreen({
    navigation,
    route,
}: Props) {
    const refund =
        useMemo(() => {
            return (
                mockRefunds.find(
                    (item) =>
                        item.refundId ===
                        route.params.refundId,
                ) ?? null
            );
        }, [
            route.params.refundId,
        ]);

    if (!refund) {
        return (
            <AdminLayout>
                <AdminPageHeader
                    title="Chi tiết hoàn tiền"
                    onBack={() => {
                        navigation.goBack();
                    }}
                />

                <View className="flex-1 items-center justify-center bg-background px-5">
                    <Text className="text-base font-semibold text-text">
                        Không tìm thấy yêu cầu hoàn tiền
                    </Text>
                </View>
            </AdminLayout>
        );
    }

    return (
        <AdminLayout>
            <AdminPageHeader
                title="Chi tiết hoàn tiền"
                subtitle={
                    refund.refundCode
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
                <AdminRefundSummary
                    refund={refund}
                />

                <View className="mt-2">
                    <AdminRefundInformation
                        refund={refund}
                    />
                </View>

                {/* Liên kết */}
                <View className="mt-2 rounded-xl border border-border bg-white p-3">
                    <Text className="text-sm font-semibold text-text">
                        Dữ liệu liên quan
                    </Text>

                    <Pressable
                        onPress={() => {
                            navigation.navigate(
                                "AdminPaymentDetail",
                                {
                                    paymentId:
                                        refund.paymentId,
                                },
                            );
                        }}
                        className="mt-2 flex-row items-center gap-2 rounded-xl bg-background px-3 py-3 active:bg-cream"
                    >
                        <View className="flex-1">
                            <Text className="text-[10px] text-text-secondary">
                                Thanh toán
                            </Text>

                            <Text className="mt-0.5 text-sm font-medium text-primary">
                                {
                                    refund.paymentCode
                                }
                            </Text>
                        </View>

                        <ArrowUpRight
                            size={18}
                            color="#2F416D"
                        />
                    </Pressable>

                    <Pressable
                        onPress={() => {
                            navigation.navigate(
                                "AdminBookingDetail",
                                {
                                    bookingId:
                                        refund.bookingId,
                                },
                            );
                        }}
                        className="mt-2 flex-row items-center gap-2 rounded-xl bg-background px-3 py-3 active:bg-cream"
                    >
                        <View className="flex-1">
                            <Text className="text-[10px] text-text-secondary">
                                Booking
                            </Text>

                            <Text className="mt-0.5 text-sm font-medium text-primary">
                                {
                                    refund.bookingCode
                                }
                            </Text>
                        </View>

                        <ArrowUpRight
                            size={18}
                            color="#2F416D"
                        />
                    </Pressable>
                </View>

                <View className="mt-2">
                    <AdminRefundActions
                        refund={refund}
                        onStartProcessing={() => {
                            console.log(
                                "Bắt đầu xử lý:",
                                refund.refundId,
                            );
                        }}
                        onComplete={() => {
                            console.log(
                                "Hoàn tiền thành công:",
                                refund.refundId,
                            );
                        }}
                        onFail={() => {
                            console.log(
                                "Hoàn tiền thất bại:",
                                refund.refundId,
                            );
                        }}
                        onRetry={() => {
                            console.log(
                                "Xử lý lại:",
                                refund.refundId,
                            );
                        }}
                    />
                </View>
            </ScrollView>
        </AdminLayout>
    );
}
