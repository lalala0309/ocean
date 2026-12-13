import { useCallback, useEffect, useMemo, useState } from "react";

import { ActivityIndicator, FlatList, Pressable, ScrollView, Text, View } from "react-native";

import { ArrowLeft, Check, Loader, ReceiptText, RefreshCcw, X } from "lucide-react-native";

import {
    filterOceanPayHistory,
    getOceanPayErrorMessage,
    getOceanPayTransactionDetail,
    getOceanPayTransactions,
} from "../../api/OceanPayApi";

import type { OceanTransaction } from "../../api/OceanPayApi";

import {
    InfoRow,
    MessageBox,
    OceanPaySheet,
    OP_COLORS,
    TransactionRow,
    formatDateTime,
    formatVnd,
    getSourceName,
    getTransactionSign,
    getTransactionTitle,
    getTransactionTypeName,
} from "./oceanPayUi";

// Lịch sử giao dịch OceanPay + chi tiết (giống OceanPayTransactionsModal của web).
// Thêm 2 bộ lọc riêng cho provider: "Nhận tiền" (tiền đơn online) và "Điều chỉnh" (phí sàn đơn tiền mặt).

const TYPE_FILTERS: [string, string][] = [
    ["ALL", "Tất cả"],
    ["RECEIVE", "Nhận tiền"],
    ["ADJUSTMENT", "Điều chỉnh"],
    ["TOP_UP", "Nạp tiền"],
    ["WITHDRAW", "Rút tiền"],
    ["PAYMENT", "Thanh toán"],
    ["REFUND", "Hoàn tiền"],
];

const STATUS_FILTERS: [string, string][] = [
    ["ALL", "Tất cả trạng thái"],
    ["SUCCESS", "Thành công"],
    ["FAILED", "Thất bại"],
];

export default function OceanPayTransactionsModal({
    visible,
    initialTransactionId = null,
    onClose,
}: {
    visible: boolean;
    // Có giá trị: mở thẳng chi tiết giao dịch này.
    initialTransactionId?: number | null;
    onClose: () => void;
}) {
    const [transactions, setTransactions] = useState<OceanTransaction[]>([]);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");

    const [typeFilter, setTypeFilter] = useState("ALL");
    const [statusFilter, setStatusFilter] = useState("ALL");

    const [selected, setSelected] = useState<OceanTransaction | null>(null);
    const [detailLoading, setDetailLoading] = useState(false);
    const [detailError, setDetailError] = useState("");

    const loadTransactions = useCallback(async () => {
        try {
            setLoading(true);
            setError("");

            const list = await getOceanPayTransactions({ page: 0, size: 100 });
            setTransactions(filterOceanPayHistory(list));
        } catch (caught) {
            setTransactions([]);
            setError(getOceanPayErrorMessage(caught, "Không thể tải lịch sử giao dịch."));
        } finally {
            setLoading(false);
        }
    }, []);

    const loadDetail = useCallback(async (transactionId: number) => {
        try {
            setDetailLoading(true);
            setDetailError("");

            const result = await getOceanPayTransactionDetail(transactionId);

            if (result?.status === "PENDING") {
                setSelected(null);
                setDetailError("Giao dịch này vẫn đang được xử lý.");
                return;
            }

            setSelected(result);
        } catch (caught) {
            setSelected(null);
            setDetailError(getOceanPayErrorMessage(caught, "Không thể tải chi tiết giao dịch."));
        } finally {
            setDetailLoading(false);
        }
    }, []);

    useEffect(() => {
        if (!visible) return;

        setTypeFilter("ALL");
        setStatusFilter("ALL");
        setError("");
        setDetailError("");
        setSelected(null);
        void loadTransactions();

        if (initialTransactionId) {
            void loadDetail(initialTransactionId);
        }
    }, [visible, initialTransactionId, loadTransactions, loadDetail]);

    const filtered = useMemo(
        () =>
            transactions.filter(
                (item) =>
                    (typeFilter === "ALL" || item.transactionType === typeFilter) &&
                    (statusFilter === "ALL" || item.status === statusFilter),
            ),
        [transactions, typeFilter, statusFilter],
    );

    const handleClose = () => {
        setSelected(null);
        setDetailError("");
        setError("");
        onClose();
    };

    // ===== ĐANG TẢI CHI TIẾT =====
    if (detailLoading) {
        return (
            <OceanPaySheet visible={visible} title="Chi tiết giao dịch" onClose={handleClose}>
                <View className="items-center py-10">
                    <ActivityIndicator color={OP_COLORS.primary} />
                    <Text className="mt-3 text-[11px] text-[#587C8D]">Đang tải giao dịch...</Text>
                </View>
            </OceanPaySheet>
        );
    }

    // ===== CHI TIẾT =====
    if (selected) {
        const failed = selected.status === "FAILED";
        const sign = getTransactionSign(selected);

        return (
            <OceanPaySheet
                visible={visible}
                title="Chi tiết giao dịch"
                subtitle="Thông tin chi tiết giao dịch OceanPay."
                onClose={handleClose}
            >
                <Pressable
                    onPress={() => {
                        setSelected(null);
                        setDetailError("");
                    }}
                    className="mb-3 flex-row items-center gap-1 self-start py-1"
                >
                    <ArrowLeft size={14} color={OP_COLORS.secondary} />
                    <Text className="text-[12px] font-semibold text-[#587C8D]">Quay lại lịch sử</Text>
                </Pressable>

                <View className="items-center rounded-2xl bg-[#F7FAFC] p-5">
                    <View
                        className="h-12 w-12 items-center justify-center rounded-full"
                        style={{ backgroundColor: failed ? "#FFF1F2" : "#E8F7F0" }}
                    >
                        {failed ? (
                            <X size={22} color={OP_COLORS.danger} />
                        ) : selected.status === "SUCCESS" ? (
                            <Check size={22} color={OP_COLORS.success} />
                        ) : (
                            <Loader size={22} color="#B45309" />
                        )}
                    </View>

                    <Text
                        className="mt-3 text-[24px] font-black"
                        style={{ color: failed ? "#94A3B8" : sign === "+" ? OP_COLORS.success : OP_COLORS.primary }}
                    >
                        {!failed && sign}
                        {formatVnd(selected.amount)}
                    </Text>

                    <Text className="mt-1 text-center text-[12px] font-semibold text-[#2F416D]">
                        {getTransactionTitle(selected)}
                    </Text>

                    <Text
                        className="mt-2 rounded-full px-3 py-1 text-[10px] font-bold"
                        style={{
                            color: failed ? OP_COLORS.danger : OP_COLORS.success,
                            backgroundColor: failed ? "#FFF1F2" : "#E8F7F0",
                        }}
                    >
                        {failed ? "Thất bại" : selected.status === "SUCCESS" ? "Thành công" : "Đang xử lý"}
                    </Text>
                </View>

                <View className="mt-4">
                    <InfoRow label="Loại giao dịch" value={getTransactionTypeName(selected.transactionType)} />
                    <InfoRow
                        label="Mã giao dịch"
                        value={selected.referenceCode || `#${selected.transactionId}`}
                    />
                    <InfoRow label="Số tiền" value={formatVnd(selected.amount)} strong />
                    <InfoRow label="Phương thức" value={getSourceName(selected.source)} />
                    {!!selected.description && <InfoRow label="Nội dung" value={selected.description} />}
                    {!!selected.bankName && (
                        <InfoRow
                            label="Ngân hàng"
                            value={`${selected.bankName} ${selected.accountNumber || ""}`.trim()}
                        />
                    )}
                    {selected.balanceBefore != null && selected.balanceAfter != null && (
                        <InfoRow
                            label="Số dư"
                            value={`${formatVnd(selected.balanceBefore)} → ${formatVnd(selected.balanceAfter)}`}
                        />
                    )}
                    <InfoRow label="Thời gian" value={formatDateTime(selected.createdAt, true)} />
                    {!!selected.externalTransactionId && (
                        <InfoRow label="Mã đối soát" value={selected.externalTransactionId} />
                    )}
                </View>
            </OceanPaySheet>
        );
    }

    // ===== DANH SÁCH =====
    return (
        <OceanPaySheet
            visible={visible}
            title="Lịch sử giao dịch"
            subtitle="Các giao dịch đã hoàn tất hoặc thất bại, không gồm giao dịch đang chờ."
            onClose={handleClose}
            scroll={false}
            fullHeight
        >
            <View className="px-5 pt-3">
                <View className="mb-2 flex-row items-center justify-between">
                    <Text className="text-[12px] font-bold text-[#2F416D]">
                        {filtered.length} giao dịch
                    </Text>

                    <Pressable
                        onPress={() => void loadTransactions()}
                        disabled={loading}
                        className="h-9 w-9 items-center justify-center rounded-xl border border-[#D9E6F2]"
                        style={{ opacity: loading ? 0.5 : 1 }}
                        accessibilityLabel="Làm mới"
                    >
                        <RefreshCcw size={15} color={OP_COLORS.secondary} />
                    </Pressable>
                </View>

                <ChipRow items={TYPE_FILTERS} value={typeFilter} onChange={setTypeFilter} />
                <ChipRow items={STATUS_FILTERS} value={statusFilter} onChange={setStatusFilter} />

                <View className="mt-2">
                    <MessageBox text={detailError} error />
                </View>
            </View>

            {loading ? (
                <View className="items-center py-10">
                    <ActivityIndicator color={OP_COLORS.primary} />
                </View>
            ) : error ? (
                <View className="items-center px-5 py-10">
                    <ReceiptText size={22} color={OP_COLORS.danger} />
                    <Text className="mt-2 text-center text-[12px] text-rose-600">{error}</Text>
                    <Pressable onPress={() => void loadTransactions()} className="mt-3 rounded-xl bg-[#2F416D] px-4 py-2">
                        <Text className="text-[12px] font-bold text-white">Thử lại</Text>
                    </Pressable>
                </View>
            ) : (
                <FlatList
                    data={filtered}
                    keyExtractor={(item) => String(item.transactionId)}
                    contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 36 }}
                    renderItem={({ item }) => (
                        <TransactionRow item={item} onPress={() => void loadDetail(item.transactionId)} />
                    )}
                    ListEmptyComponent={
                        <View className="items-center py-10">
                            <View className="h-12 w-12 items-center justify-center rounded-2xl bg-[#EEF3F6]">
                                <ReceiptText size={20} color={OP_COLORS.secondary} />
                            </View>
                            <Text className="mt-2 text-[13px] font-bold text-[#2F416D]">Chưa có giao dịch</Text>
                            <Text className="mt-1 text-[11px] text-[#8196A0]">
                                Không có giao dịch phù hợp với bộ lọc này.
                            </Text>
                        </View>
                    }
                />
            )}
        </OceanPaySheet>
    );
}

function ChipRow({
    items,
    value,
    onChange,
}: {
    items: [string, string][];
    value: string;
    onChange: (value: string) => void;
}) {
    return (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} className="mb-2" contentContainerStyle={{ gap: 8 }}>
            {items.map(([key, label]) => {
                const active = value === key;

                return (
                    <Pressable
                        key={key}
                        onPress={() => onChange(key)}
                        className="rounded-lg px-3 py-1.5"
                        style={{ backgroundColor: active ? OP_COLORS.primary : "#F2F6F8" }}
                    >
                        <Text className="text-[11px] font-semibold" style={{ color: active ? "#FFFFFF" : OP_COLORS.secondary }}>
                            {label}
                        </Text>
                    </Pressable>
                );
            })}
        </ScrollView>
    );
}
