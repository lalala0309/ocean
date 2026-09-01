import type {
    NativeStackScreenProps,
} from "@react-navigation/native-stack";
import {
    ArrowUpRight,
    Banknote,
    CalendarClock,
    CircleDollarSign,
    CreditCard,
    ReceiptText,
    UserRound,
    WalletCards,
} from "lucide-react-native";
import {
    useMemo,
} from "react";
import {
    Image,
    Pressable,
    ScrollView,
    Text,
    View,
} from "react-native";

import AdminPageHeader from "../../../components/admin/common/AdminPageHeader";
import AdminLayout from "../../../layouts/AdminLayout";
import type {
    AdminStackParamList,
} from "../../../navigation/types";
import type {
    AdminPayment,
} from "../../../types/admin/payment";

type Props =
    NativeStackScreenProps<
        AdminStackParamList,
        "AdminPaymentDetail"
    >;

const mockPayments: AdminPayment[] = [
    {
        paymentId: 9001,
        paymentCode: "OCEAN-BK0501",

        bookingId: 501,
        bookingCode: "BK-20260806-0501",

        customerId: 7,
        customerName: "Nguyễn Minh Thư",
        customerAvatarUrl:
            "https://picsum.photos/seed/payment-customer-9001/300/300",

        paymentMethod: "ONLINE",
        paymentStatus: "PAID",

        amount: 180000,

        bankTransactionId:
            "SEPAY-20260806-984512",

        createdAt:
            "2026-08-06T08:30:00",
        paidAt:
            "2026-08-06T08:35:00",
        updatedAt:
            "2026-08-06T08:35:00",
    },
    {
        paymentId: 9002,
        paymentCode: "OCEAN-BK0502",

        bookingId: 502,
        bookingCode: "BK-20260806-0502",

        customerId: 12,
        customerName: "Trần Hoàng Nam",
        customerAvatarUrl: null,

        paymentMethod: "COD",
        paymentStatus: "UNPAID",

        amount: 120000,

        bankTransactionId: null,

        createdAt:
            "2026-08-06T10:20:00",
        paidAt: null,
        updatedAt:
            "2026-08-06T10:20:00",
    },
    {
        paymentId: 9003,
        paymentCode: "OCEAN-BK0503",

        bookingId: 503,
        bookingCode: "BK-20260805-0503",

        customerId: 19,
        customerName: "Lê Thu Trang",
        customerAvatarUrl:
            "https://picsum.photos/seed/payment-customer-9003/300/300",

        paymentMethod: "ONLINE",
        paymentStatus: "PAID",

        amount: 320000,

        bankTransactionId:
            "SEPAY-20260805-503861",

        createdAt:
            "2026-08-05T13:10:00",
        paidAt:
            "2026-08-05T13:15:00",
        updatedAt:
            "2026-08-05T13:15:00",
    },
    {
        paymentId: 9004,
        paymentCode: "OCEAN-BK0504",

        bookingId: 504,
        bookingCode: "BK-20260805-0504",

        customerId: 25,
        customerName: "Phạm Quốc Huy",
        customerAvatarUrl: null,

        paymentMethod: "COD",
        paymentStatus: "FAILED",

        amount: 430000,

        bankTransactionId: null,

        createdAt:
            "2026-08-05T07:45:00",
        paidAt: null,
        updatedAt:
            "2026-08-05T09:20:00",
    },
    {
        paymentId: 9005,
        paymentCode: "OCEAN-BK0505",

        bookingId: 505,
        bookingCode: "BK-20260804-0505",

        customerId: 31,
        customerName: "Đỗ Tuấn Kiệt",
        customerAvatarUrl:
            "https://picsum.photos/seed/payment-customer-9005/300/300",

        paymentMethod: "ONLINE",
        paymentStatus: "REFUNDING",

        amount: 440000,

        bankTransactionId:
            "SEPAY-20260804-505221",

        createdAt:
            "2026-08-04T14:15:00",
        paidAt:
            "2026-08-04T14:20:00",
        updatedAt:
            "2026-08-06T11:00:00",
    },
];

export default function AdminPaymentDetailScreen({
    navigation,
    route,
}: Props) {
    const payment =
        useMemo(() => {
            return (
                mockPayments.find(
                    (item) =>
                        item.paymentId ===
                        route.params.paymentId,
                ) ?? null
            );
        }, [
            route.params.paymentId,
        ]);

    if (!payment) {
        return (
            <AdminLayout>
                <AdminPageHeader
                    title="Chi tiết thanh toán"
                    onBack={() => {
                        navigation.goBack();
                    }}
                />

                <View className="flex-1 items-center justify-center bg-background px-5">
                    <ReceiptText
                        size={28}
                        color="#64748B"
                    />

                    <Text className="mt-3 text-base font-semibold text-text">
                        Không tìm thấy giao dịch
                    </Text>

                    <Text className="mt-1 text-sm text-text-secondary">
                        Payment ID:{" "}
                        {
                            route.params
                                .paymentId
                        }
                    </Text>
                </View>
            </AdminLayout>
        );
    }

    const status =
        getPaymentStatusConfig(
            payment.paymentStatus,
        );

    return (
        <AdminLayout>
            <AdminPageHeader
                title="Chi tiết thanh toán"
                subtitle={
                    payment.paymentCode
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
                {/* Tổng quan */}
                <View className="rounded-xl border border-border bg-white p-3">
                    <View className="flex-row items-center gap-2">
                        <View className="h-11 w-11 items-center justify-center rounded-xl bg-sky">
                            <CircleDollarSign
                                size={21}
                                color="#2F416D"
                            />
                        </View>

                        <View className="flex-1">
                            <Text className="text-[11px] text-text-secondary">
                                Số tiền giao dịch
                            </Text>

                            <Text className="mt-0.5 text-xl font-semibold text-text">
                                {formatCurrency(
                                    payment.amount,
                                )}
                            </Text>
                        </View>

                        <View
                            className={`rounded-full px-2.5 py-1 ${status.backgroundClass}`}
                        >
                            <Text
                                className={`text-[10px] font-medium ${status.textClass}`}
                            >
                                {status.label}
                            </Text>
                        </View>
                    </View>
                </View>

                {/* Thông tin giao dịch */}
                <View className="mt-2 overflow-hidden rounded-xl border border-border bg-white">
                    <DetailRow
                        label="Mã thanh toán"
                        value={
                            payment.paymentCode
                        }
                        icon={WalletCards}
                    />

                    <DetailRow
                        label="Phương thức"
                        value={
                            payment.paymentMethod ===
                                "ONLINE"
                                ? "Thanh toán Online"
                                : "Thanh toán COD"
                        }
                        icon={
                            payment.paymentMethod ===
                                "ONLINE"
                                ? CreditCard
                                : Banknote
                        }
                    />

                    <DetailRow
                        label="Trạng thái"
                        value={
                            status.label
                        }
                        icon={ReceiptText}
                    />

                    {!!payment.bankTransactionId && (
                        <DetailRow
                            label="Mã giao dịch ngân hàng"
                            value={
                                payment.bankTransactionId
                            }
                            icon={ReceiptText}
                        />
                    )}

                    <DetailRow
                        label="Thời gian tạo"
                        value={formatDateTime(
                            payment.createdAt,
                        )}
                        icon={
                            CalendarClock
                        }
                    />

                    {!!payment.paidAt && (
                        <DetailRow
                            label="Thời gian thanh toán"
                            value={formatDateTime(
                                payment.paidAt,
                            )}
                            icon={
                                CalendarClock
                            }
                        />
                    )}

                    <DetailRow
                        label="Cập nhật cuối"
                        value={formatDateTime(
                            payment.updatedAt,
                        )}
                        icon={
                            CalendarClock
                        }
                        showDivider={
                            false
                        }
                    />
                </View>

                {/* Khách hàng */}
                <View className="mt-2 rounded-xl border border-border bg-white p-3">
                    <Text className="text-sm font-semibold text-text">
                        Khách hàng
                    </Text>

                    <View className="mt-2 flex-row items-center gap-2">
                        <View className="h-10 w-10 items-center justify-center overflow-hidden rounded-full bg-sky">
                            {payment.customerAvatarUrl ? (
                                <Image
                                    source={{
                                        uri:
                                            payment.customerAvatarUrl,
                                    }}
                                    className="h-full w-full"
                                    resizeMode="cover"
                                />
                            ) : (
                                <UserRound
                                    size={19}
                                    color="#2F416D"
                                />
                            )}
                        </View>

                        <View className="flex-1">
                            <Text className="text-sm font-medium text-text">
                                {
                                    payment.customerName
                                }
                            </Text>

                            <Text className="mt-0.5 text-[11px] text-text-secondary">
                                User ID:{" "}
                                {
                                    payment.customerId
                                }
                            </Text>
                        </View>
                    </View>
                </View>

                {/* Booking liên quan */}
                <View className="mt-2 rounded-xl border border-border bg-white p-3">
                    <Text className="text-sm font-semibold text-text">
                        Booking liên quan
                    </Text>

                    <Text className="mt-1 text-xs text-text-secondary">
                        Thông tin dịch vụ, nhà cung cấp, nghiệm thu và tranh chấp được quản lý trong Booking.
                    </Text>

                    <Pressable
                        onPress={() => {
                            navigation.navigate(
                                "AdminBookingDetail",
                                {
                                    bookingId:
                                        payment.bookingId,
                                },
                            );
                        }}
                        className="mt-3 flex-row items-center justify-between rounded-xl bg-background px-3 py-3 active:bg-cream"
                    >
                        <View className="flex-1">
                            <Text className="text-[11px] text-text-secondary">
                                Mã Booking
                            </Text>

                            <Text className="mt-0.5 text-sm font-medium text-primary">
                                {
                                    payment.bookingCode
                                }
                            </Text>
                        </View>

                        <ArrowUpRight
                            size={18}
                            color="#2F416D"
                        />
                    </Pressable>
                </View>
            </ScrollView>
        </AdminLayout>
    );
}

type DetailRowProps = {
    label: string;
    value: string;

    icon:
    typeof ReceiptText;

    showDivider?: boolean;
};

function DetailRow({
    label,
    value,
    icon: Icon,
    showDivider = true,
}: DetailRowProps) {
    return (
        <View
            className={`flex-row items-start gap-2 px-3 py-3 ${showDivider
                ? "border-b border-border"
                : ""
                }`}
        >
            <View className="h-8 w-8 items-center justify-center rounded-lg bg-sky">
                <Icon
                    size={15}
                    color="#2F416D"
                />
            </View>

            <View className="flex-1">
                <Text className="text-[10px] text-text-secondary">
                    {label}
                </Text>

                <Text
                    selectable
                    className="mt-0.5 text-sm font-medium text-text"
                >
                    {value}
                </Text>
            </View>
        </View>
    );
}

function getPaymentStatusConfig(
    status: AdminPayment["paymentStatus"],
) {
    switch (status) {
        case "UNPAID":
            return {
                label: "Chưa thanh toán",
                backgroundClass:
                    "bg-background",
                textClass:
                    "text-text-secondary",
            };

        case "PENDING":
            return {
                label: "Đang xử lý",
                backgroundClass:
                    "bg-warning/10",
                textClass:
                    "text-warning",
            };

        case "PAID":
            return {
                label: "Đã thanh toán",
                backgroundClass:
                    "bg-success/10",
                textClass:
                    "text-success",
            };

        case "FAILED":
            return {
                label: "Thất bại",
                backgroundClass:
                    "bg-danger/10",
                textClass:
                    "text-danger",
            };

        case "REFUNDING":
            return {
                label: "Đang hoàn tiền",
                backgroundClass:
                    "bg-primary/10",
                textClass:
                    "text-primary",
            };

        case "REFUNDED":
            return {
                label: "Đã hoàn tiền",
                backgroundClass:
                    "bg-sky",
                textClass:
                    "text-primary",
            };
    }
}

function formatCurrency(
    value: number,
) {
    return `${value.toLocaleString(
        "vi-VN",
    )}đ`;
}

function formatDateTime(
    value: string,
) {
    return new Date(
        value,
    ).toLocaleString("vi-VN", {
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
    });
}
