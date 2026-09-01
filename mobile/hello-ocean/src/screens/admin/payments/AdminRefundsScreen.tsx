import type {
    NativeStackScreenProps,
} from "@react-navigation/native-stack";
import {
    CircleDollarSign,
    Clock3,
} from "lucide-react-native";
import {
    useMemo,
    useState,
} from "react";
import {
    ScrollView,
    Text,
    View,
} from "react-native";

import AdminEmptyState from "../../../components/admin/common/AdminEmptyState";
import AdminFilterChip from "../../../components/admin/common/AdminFilterChip";
import AdminPageHeader from "../../../components/admin/common/AdminPageHeader";
import AdminSearchBar from "../../../components/admin/common/AdminSearchBar";

import AdminRefundListItem from "../../../components/admin/payments/refund/AdminRefundListItem";

import AdminLayout from "../../../layouts/AdminLayout";

import type {
    AdminStackParamList,
} from "../../../navigation/types";

import type {
    AdminRefund,
    AdminRefundStatusFilter,
} from "../../../types/admin/refund";

type Props =
    NativeStackScreenProps<
        AdminStackParamList,
        "AdminRefunds"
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
        customerAvatarUrl:
            "https://picsum.photos/seed/refund-7001/300/300",

        amount: 440000,

        reason:
            "DISPUTE_ACCEPTED",

        reasonDetail:
            "Khiếu nại của khách hàng được chấp nhận.",

        status:
            "WAITING_BANK_INFO",

        bankName: null,
        bankAccountNumber: null,
        bankAccountName: null,

        transferReference: null,

        adminNote: null,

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

        transferReference: null,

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

        bankName: "MB Bank",
        bankAccountNumber:
            "0987654321",
        bankAccountName:
            "TRAN QUOC KHANH",

        transferReference: null,

        adminNote:
            "Đang thực hiện chuyển khoản thủ công.",

        createdAt:
            "2026-08-06T14:30:00",
        updatedAt:
            "2026-08-07T10:00:00",

        processingAt:
            "2026-08-07T10:00:00",
    },

    {
        refundId: 7004,
        refundCode:
            "RF-20260805-7004",

        paymentId: 9012,
        paymentCode:
            "OCEAN-BK0512",

        bookingId: 512,
        bookingCode:
            "BK-20260805-0512",

        customerId: 56,
        customerName:
            "Lê Minh Châu",

        amount: 280000,

        reason:
            "DUPLICATE_PAYMENT",

        reasonDetail:
            "Khách hàng chuyển khoản hai lần.",

        status: "COMPLETED",

        bankName: "ACB",
        bankAccountNumber:
            "1122334455",
        bankAccountName:
            "LE MINH CHAU",

        transferReference:
            "REFUND-20260805-8812",

        adminNote:
            "Đã hoàn tiền thành công.",

        createdAt:
            "2026-08-05T11:00:00",
        updatedAt:
            "2026-08-05T15:35:00",

        processingAt:
            "2026-08-05T14:50:00",

        completedAt:
            "2026-08-05T15:35:00",
    },

    {
        refundId: 7005,
        refundCode:
            "RF-20260804-7005",

        paymentId: 9015,
        paymentCode:
            "OCEAN-BK0515",

        bookingId: 515,
        bookingCode:
            "BK-20260804-0515",

        customerId: 67,
        customerName:
            "Phạm Hải Nam",

        amount: 500000,

        reason: "OTHER",

        reasonDetail:
            "Hoàn tiền theo kết quả xử lý của Admin.",

        status: "FAILED",

        bankName:
            "VietinBank",
        bankAccountNumber:
            "9988776655",
        bankAccountName:
            "PHAM HAI NAM",

        transferReference: null,

        adminNote:
            "Cần kiểm tra lại thông tin tài khoản.",

        createdAt:
            "2026-08-04T10:00:00",
        updatedAt:
            "2026-08-04T16:40:00",

        processingAt:
            "2026-08-04T16:00:00",

        failedAt:
            "2026-08-04T16:40:00",

        failureReason:
            "Thông tin tài khoản không hợp lệ.",
    },
];

const statusOptions: {
    key: AdminRefundStatusFilter;
    label: string;
}[] = [
        {
            key: "ALL",
            label: "Tất cả",
        },
        {
            key: "WAITING_BANK_INFO",
            label: "Chờ tài khoản",
        },
        {
            key: "PENDING",
            label: "Chờ xử lý",
        },
        {
            key: "PROCESSING",
            label: "Đang xử lý",
        },
        {
            key: "COMPLETED",
            label: "Đã hoàn",
        },
        {
            key: "FAILED",
            label: "Thất bại",
        },
    ];

export default function AdminRefundsScreen({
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
        useState<AdminRefundStatusFilter>(
            "ALL",
        );

    const filteredRefunds =
        useMemo(() => {
            const search =
                normalizeText(
                    keyword,
                );

            return mockRefunds.filter(
                (refund) => {
                    const matchesSearch =
                        !search ||
                        normalizeText(
                            refund.refundCode,
                        ).includes(
                            search,
                        ) ||
                        normalizeText(
                            refund.paymentCode,
                        ).includes(
                            search,
                        ) ||
                        normalizeText(
                            refund.bookingCode,
                        ).includes(
                            search,
                        ) ||
                        normalizeText(
                            refund.customerName,
                        ).includes(
                            search,
                        );

                    const matchesStatus =
                        statusFilter ===
                        "ALL" ||
                        refund.status ===
                        statusFilter;

                    return (
                        matchesSearch &&
                        matchesStatus
                    );
                },
            );
        }, [
            keyword,
            statusFilter,
        ]);

    const waitingCount =
        mockRefunds.filter(
            (item) =>
                item.status ===
                "PENDING" ||
                item.status ===
                "WAITING_BANK_INFO",
        ).length;

    const totalCompleted =
        mockRefunds
            .filter(
                (item) =>
                    item.status ===
                    "COMPLETED",
            )
            .reduce(
                (
                    total,
                    item,
                ) =>
                    total +
                    item.amount,
                0,
            );

    const getStatusCount = (
        status:
            AdminRefundStatusFilter,
    ) => {
        if (status === "ALL") {
            return mockRefunds.length;
        }

        return mockRefunds.filter(
            (item) =>
                item.status ===
                status,
        ).length;
    };

    const resetFilter = () => {
        setKeyword("");
        setStatusFilter("ALL");
    };

    return (
        <AdminLayout>
            <AdminPageHeader
                title="Hoàn tiền"
                subtitle={`${mockRefunds.length} yêu cầu`}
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
                        label="Chờ xử lý"
                        value={String(
                            waitingCount,
                        )}
                        icon={Clock3}
                    />

                    <SummaryCard
                        label="Đã hoàn"
                        value={formatCurrency(
                            totalCompleted,
                        )}
                        icon={
                            CircleDollarSign
                        }
                    />
                </View>

                <AdminSearchBar
                    value={keyword}
                    placeholder="Tìm mã hoàn tiền, Payment..."
                    onChangeText={
                        setKeyword
                    }
                    onClear={() => {
                        setKeyword("");
                    }}
                />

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

                <View className="mb-2">
                    <Text className="text-base font-semibold text-text">
                        Yêu cầu hoàn tiền
                    </Text>

                    <Text className="mt-0.5 text-xs text-text-secondary">
                        {
                            filteredRefunds.length
                        }{" "}
                        kết quả
                    </Text>
                </View>

                {filteredRefunds.length ===
                    0 ? (
                    <AdminEmptyState
                        title="Không tìm thấy yêu cầu"
                        description="Không có yêu cầu hoàn tiền phù hợp."
                        actionLabel="Xóa bộ lọc"
                        onPressAction={
                            resetFilter
                        }
                        compact
                    />
                ) : (
                    <View className="overflow-hidden rounded-xl border border-border bg-white">
                        {filteredRefunds.map(
                            (
                                refund,
                                index,
                            ) => (
                                <AdminRefundListItem
                                    key={
                                        refund.refundId
                                    }
                                    refund={
                                        refund
                                    }
                                    showDivider={
                                        index <
                                        filteredRefunds.length -
                                        1
                                    }
                                    onPress={() => {
                                        navigation.navigate(
                                            "AdminRefundDetail",
                                            {
                                                refundId:
                                                    refund.refundId,
                                            },
                                        );
                                    }}
                                />
                            ),
                        )}
                    </View>
                )}
            </ScrollView>
        </AdminLayout>
    );
}

type SummaryCardProps = {
    label: string;
    value: string;

    icon: typeof Clock3;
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

function formatCurrency(
    value: number,
) {
    return `${value.toLocaleString(
        "vi-VN",
    )}đ`;
}
