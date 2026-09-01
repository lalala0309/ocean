import type {
    NativeStackScreenProps,
} from "@react-navigation/native-stack";
import {
    ChevronDown,
    CreditCard,
    WalletCards,
} from "lucide-react-native";
import {
    useMemo,
    useState,
} from "react";
import {
    Modal,
    Pressable,
    ScrollView,
    Text,
    View,
} from "react-native";

import AdminEmptyState from "../../../components/admin/common/AdminEmptyState";
import AdminFilterChip from "../../../components/admin/common/AdminFilterChip";
import AdminPageHeader from "../../../components/admin/common/AdminPageHeader";
import AdminSearchBar from "../../../components/admin/common/AdminSearchBar";
import AdminPaymentListItem from "../../../components/admin/payments/AdminPaymentListItem";
import AdminLayout from "../../../layouts/AdminLayout";
import type {
    AdminStackParamList,
} from "../../../navigation/types";
import type {
    AdminPayment,
    AdminPaymentMethodFilter,
    AdminPaymentStatusFilter,
} from "../../../types/admin/payment";

type Props =
    NativeStackScreenProps<
        AdminStackParamList,
        "AdminPayments"
    >;

const mockPayments: AdminPayment[] = [
    {
        paymentId: 9001,

        paymentCode:
            "OCEAN-BK0501",

        bookingId: 501,
        bookingCode:
            "BK-20260806-0501",

        customerId: 7,
        customerName:
            "Nguyễn Minh Thư",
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

        paymentCode:
            "OCEAN-BK0502",

        bookingId: 502,
        bookingCode:
            "BK-20260806-0502",

        customerId: 12,
        customerName:
            "Trần Hoàng Nam",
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

        paymentCode:
            "OCEAN-BK0503",

        bookingId: 503,
        bookingCode:
            "BK-20260805-0503",

        customerId: 19,
        customerName:
            "Lê Thu Trang",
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

        paymentCode:
            "OCEAN-BK0504",

        bookingId: 504,
        bookingCode:
            "BK-20260805-0504",

        customerId: 25,
        customerName:
            "Phạm Quốc Huy",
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

        paymentCode:
            "OCEAN-BK0505",

        bookingId: 505,
        bookingCode:
            "BK-20260804-0505",

        customerId: 31,
        customerName:
            "Đỗ Tuấn Kiệt",
        customerAvatarUrl:
            "https://picsum.photos/seed/payment-customer-9005/300/300",

        paymentMethod: "ONLINE",
        paymentStatus:
            "REFUNDING",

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

const statusOptions: {
    key: AdminPaymentStatusFilter;
    label: string;
}[] = [
        {
            key: "ALL",
            label: "Tất cả",
        },
        {
            key: "UNPAID",
            label: "Chưa thanh toán",
        },
        {
            key: "PENDING",
            label: "Đang xử lý",
        },
        {
            key: "PAID",
            label: "Đã thanh toán",
        },
        {
            key: "FAILED",
            label: "Thất bại",
        },
        {
            key: "REFUNDING",
            label: "Đang hoàn",
        },
        {
            key: "REFUNDED",
            label: "Đã hoàn",
        },
    ];

const methodOptions: {
    key: AdminPaymentMethodFilter;
    label: string;
}[] = [
        {
            key: "ALL",
            label: "Tất cả phương thức",
        },
        {
            key: "ONLINE",
            label: "Thanh toán Online",
        },
        {
            key: "COD",
            label: "Thanh toán COD",
        },
    ];

export default function AdminPaymentsScreen({
    navigation,
}: Props) {
    const [
        keyword,
        setKeyword,
    ] = useState("");

    const [
        statusFilter,
        setStatusFilter,
    ] =
        useState<AdminPaymentStatusFilter>(
            "ALL",
        );

    const [
        methodFilter,
        setMethodFilter,
    ] =
        useState<AdminPaymentMethodFilter>(
            "ALL",
        );

    const [
        methodModalVisible,
        setMethodModalVisible,
    ] = useState(false);

    const filteredPayments =
        useMemo(() => {
            const normalizedKeyword =
                normalizeText(keyword);

            return mockPayments.filter(
                (payment) => {
                    const matchesKeyword =
                        !normalizedKeyword ||
                        normalizeText(
                            payment.paymentCode,
                        ).includes(
                            normalizedKeyword,
                        ) ||
                        normalizeText(
                            payment.bookingCode,
                        ).includes(
                            normalizedKeyword,
                        ) ||
                        normalizeText(
                            payment.customerName,
                        ).includes(
                            normalizedKeyword,
                        ) ||
                        normalizeText(
                            payment.bankTransactionId ??
                            "",
                        ).includes(
                            normalizedKeyword,
                        );

                    const matchesStatus =
                        statusFilter ===
                        "ALL" ||
                        payment.paymentStatus ===
                        statusFilter;

                    const matchesMethod =
                        methodFilter ===
                        "ALL" ||
                        payment.paymentMethod ===
                        methodFilter;

                    return (
                        matchesKeyword &&
                        matchesStatus &&
                        matchesMethod
                    );
                },
            );
        }, [
            keyword,
            statusFilter,
            methodFilter,
        ]);

    const totalPaidAmount =
        useMemo(() => {
            return mockPayments
                .filter(
                    (payment) =>
                        payment.paymentStatus ===
                        "PAID",
                )
                .reduce(
                    (
                        total,
                        payment,
                    ) =>
                        total +
                        payment.amount,
                    0,
                );
        }, []);

    const getStatusCount = (
        status:
            AdminPaymentStatusFilter,
    ) => {
        if (status === "ALL") {
            return mockPayments.length;
        }

        return mockPayments.filter(
            (payment) =>
                payment.paymentStatus ===
                status,
        ).length;
    };

    const resetFilters = () => {
        setKeyword("");
        setStatusFilter("ALL");
        setMethodFilter("ALL");
    };

    const hasActiveFilter =
        keyword.trim().length > 0 ||
        statusFilter !== "ALL" ||
        methodFilter !== "ALL";

    return (
        <AdminLayout>
            <AdminPageHeader
                title="Thanh toán"
                subtitle={`${mockPayments.length} giao dịch`}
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
                keyboardShouldPersistTaps="handled"
            >
                <View className="mb-3 flex-row gap-2">
                    <SummaryCard
                        label="Đã thanh toán"
                        value={String(
                            mockPayments.filter(
                                (payment) =>
                                    payment.paymentStatus ===
                                    "PAID",
                            ).length,
                        )}
                        icon={CreditCard}
                    />

                    <SummaryCard
                        label="Tổng đã thu"
                        value={formatCompactCurrency(
                            totalPaidAmount,
                        )}
                        icon={WalletCards}
                    />
                </View>

                <AdminSearchBar
                    value={keyword}
                    placeholder="Tìm mã thanh toán, Booking..."
                    onChangeText={
                        setKeyword
                    }
                    onClear={() => {
                        setKeyword("");
                    }}
                />

                <Pressable
                    onPress={() => {
                        setMethodModalVisible(
                            true,
                        );
                    }}
                    className={`mb-3 flex-row items-center gap-2 rounded-xl border px-3 py-3 active:bg-cream ${methodFilter !== "ALL"
                        ? "border-primary bg-primary/5"
                        : "border-border bg-white"
                        }`}
                >
                    <CreditCard
                        size={17}
                        color="#2F416D"
                    />

                    <Text
                        numberOfLines={1}
                        className={`flex-1 text-xs font-medium ${methodFilter !==
                            "ALL"
                            ? "text-primary"
                            : "text-text"
                            }`}
                    >
                        {getMethodLabel(
                            methodFilter,
                        )}
                    </Text>

                    <ChevronDown
                        size={16}
                        color="#64748B"
                    />
                </Pressable>

                <ScrollView
                    horizontal
                    showsHorizontalScrollIndicator={
                        false
                    }
                    className="mb-3"
                    contentContainerStyle={{
                        gap: 8,
                    }}
                >
                    {statusOptions.map(
                        (option) => (
                            <AdminFilterChip
                                key={
                                    option.key
                                }
                                label={
                                    option.label
                                }
                                count={getStatusCount(
                                    option.key,
                                )}
                                active={
                                    statusFilter ===
                                    option.key
                                }
                                onPress={() => {
                                    setStatusFilter(
                                        option.key,
                                    );
                                }}
                            />
                        ),
                    )}
                </ScrollView>

                <View className="mb-2 flex-row items-end justify-between gap-2">
                    <View className="flex-1">
                        <Text className="text-base font-semibold text-text">
                            Danh sách giao dịch
                        </Text>

                        <Text className="mt-0.5 text-xs text-text-secondary">
                            {
                                filteredPayments.length
                            }{" "}
                            kết quả
                        </Text>
                    </View>

                    {hasActiveFilter && (
                        <Pressable
                            onPress={
                                resetFilters
                            }
                            className="rounded-lg px-2 py-1 active:bg-cream"
                        >
                            <Text className="text-xs font-medium text-primary">
                                Xóa lọc
                            </Text>
                        </Pressable>
                    )}
                </View>

                {filteredPayments.length ===
                    0 ? (
                    <AdminEmptyState
                        title="Không tìm thấy giao dịch"
                        description="Không có giao dịch phù hợp với điều kiện hiện tại."
                        actionLabel="Xóa bộ lọc"
                        onPressAction={
                            resetFilters
                        }
                        compact
                    />
                ) : (
                    <View className="overflow-hidden rounded-xl border border-border bg-white">
                        {filteredPayments.map(
                            (
                                payment,
                                index,
                            ) => (
                                <AdminPaymentListItem
                                    key={
                                        payment.paymentId
                                    }
                                    payment={
                                        payment
                                    }
                                    showDivider={
                                        index <
                                        filteredPayments.length -
                                        1
                                    }
                                    onPress={() => {
                                        navigation.navigate(
                                            "AdminPaymentDetail",
                                            {
                                                paymentId:
                                                    payment.paymentId,
                                            },
                                        );
                                    }}
                                />
                            ),
                        )}
                    </View>
                )}
            </ScrollView>

            <PaymentMethodModal
                visible={
                    methodModalVisible
                }
                value={methodFilter}
                onChange={(
                    method,
                ) => {
                    setMethodFilter(
                        method,
                    );

                    setMethodModalVisible(
                        false,
                    );
                }}
                onClose={() => {
                    setMethodModalVisible(
                        false,
                    );
                }}
            />
        </AdminLayout>
    );
}

type SummaryCardProps = {
    label: string;
    value: string;
    icon: typeof CreditCard;
};

function SummaryCard({
    label,
    value,
    icon: Icon,
}: SummaryCardProps) {
    return (
        <View className="flex-1 rounded-xl border border-border bg-white p-3">
            <View className="flex-row items-center gap-2">
                <View className="h-8 w-8 items-center justify-center rounded-lg bg-sky">
                    <Icon
                        size={16}
                        color="#2F416D"
                    />
                </View>

                <Text className="flex-1 text-[11px] text-text-secondary">
                    {label}
                </Text>
            </View>

            <Text className="mt-2 text-lg font-semibold text-text">
                {value}
            </Text>
        </View>
    );
}

type PaymentMethodModalProps = {
    visible: boolean;

    value: AdminPaymentMethodFilter;

    onChange: (
        value: AdminPaymentMethodFilter,
    ) => void;

    onClose: () => void;
};

function PaymentMethodModal({
    visible,
    value,
    onChange,
    onClose,
}: PaymentMethodModalProps) {
    return (
        <Modal
            visible={visible}
            transparent
            animationType="fade"
            onRequestClose={onClose}
        >
            <Pressable
                onPress={onClose}
                className="flex-1 justify-end bg-black/40"
            >
                <Pressable
                    onPress={() => { }}
                    className="rounded-t-3xl bg-white px-4 pb-7 pt-4"
                >
                    <Text className="text-lg font-semibold text-text">
                        Phương thức thanh toán
                    </Text>

                    <Text className="mt-0.5 text-xs text-text-secondary">
                        Chọn phương thức cần xem
                    </Text>

                    <View className="mt-3 overflow-hidden rounded-xl border border-border">
                        {methodOptions.map(
                            (
                                option,
                                index,
                            ) => (
                                <Pressable
                                    key={
                                        option.key
                                    }
                                    onPress={() => {
                                        onChange(
                                            option.key,
                                        );
                                    }}
                                    className={`flex-row items-center gap-2 px-3 py-3 active:bg-background ${index <
                                        methodOptions.length -
                                        1
                                        ? "border-b border-border"
                                        : ""
                                        }`}
                                >
                                    <Text
                                        className={`flex-1 text-sm ${value ===
                                            option.key
                                            ? "font-semibold text-primary"
                                            : "font-normal text-text"
                                            }`}
                                    >
                                        {
                                            option.label
                                        }
                                    </Text>

                                    {value ===
                                        option.key && (
                                            <View className="h-2.5 w-2.5 rounded-full bg-primary" />
                                        )}
                                </Pressable>
                            ),
                        )}
                    </View>
                </Pressable>
            </Pressable>
        </Modal>
    );
}

function getMethodLabel(
    value: AdminPaymentMethodFilter,
) {
    return (
        methodOptions.find(
            (option) =>
                option.key === value,
        )?.label ??
        "Tất cả phương thức"
    );
}

function normalizeText(
    value: string,
) {
    return value
        .trim()
        .toLowerCase()
        .normalize("NFD")
        .replace(
            /[\u0300-\u036f]/g,
            "",
        );
}

function formatCompactCurrency(
    value: number,
) {
    return `${value.toLocaleString(
        "vi-VN",
    )}đ`;
}
