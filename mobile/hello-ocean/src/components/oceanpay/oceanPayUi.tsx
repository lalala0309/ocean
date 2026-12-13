import {
    businessCalendarDate,
    paymentDate,
} from "../../utils/dateTime";

import type { ReactNode } from "react";

import {
    ActivityIndicator,
    KeyboardAvoidingView,
    Modal,
    Platform,
    Pressable,
    ScrollView,
    Text,
    View,
} from "react-native";

import {
    ArrowDownLeft,
    ArrowUpRight,
    CreditCard,
    RefreshCcw,
    SlidersHorizontal,
    X,
} from "lucide-react-native";

import type { OceanBankAccount, OceanTransaction } from "../../api/OceanPayApi";

// =====================================================
// MÀU, ĐỊNH DẠNG DÙNG CHUNG CHO VÍ OCEANPAY
// =====================================================

export const OP_COLORS = {
    primary: "#2F416D",
    secondary: "#587C8D",
    border: "#D9E6F2",
    soft: "#F5EFEB",
    danger: "#BE123C",
    success: "#047857",
};

const pad = (value: number) => String(value).padStart(2, "0");

export const formatVnd = (value?: number | string | null) =>
    `${Number(value || 0).toLocaleString("vi-VN")}đ`;

export const formatDateTime = (value?: string | null, withSeconds = false) => {
    if (!value) return "--";

    const date = businessCalendarDate(paymentDate(value));

    if (Number.isNaN(date.getTime())) return "--";

    const time = `${pad(date.getHours())}:${pad(date.getMinutes())}${
        withSeconds ? `:${pad(date.getSeconds())}` : ""
    }`;

    return `${time} ${pad(date.getDate())}/${pad(date.getMonth() + 1)}/${date.getFullYear()}`;
};

export const formatCountdown = (seconds: number) => {
    const safe = Math.max(0, Number(seconds || 0));
    return `${pad(Math.floor(safe / 60))}:${pad(safe % 60)}`;
};

export const getRemainingSeconds = (expiresAt?: string | null) => {
    if (!expiresAt) return 0;

    const target = paymentDate(expiresAt).getTime();

    if (Number.isNaN(target)) return 0;

    return Math.max(0, Math.ceil((target - Date.now()) / 1000));
};

export const maskAccountNumber = (value?: string | null) => {
    if (!value) return "--";

    const text = String(value);

    return text.length <= 4 ? text : `•••• ${text.slice(-4)}`;
};

export const getBankName = (account?: OceanBankAccount | null) =>
    account?.bankName || account?.bankCode || "Ngân hàng";

// =====================================================
// GIAO DỊCH: TÊN, DẤU +/-
// =====================================================

const TYPE_NAMES: Record<string, string> = {
    TOP_UP: "Nạp tiền",
    WITHDRAW: "Rút tiền",
    PAYMENT: "Thanh toán dịch vụ",
    REFUND: "Hoàn tiền",
    RECEIVE: "Nhận tiền",
    ADJUSTMENT: "Điều chỉnh số dư",
};

const SOURCE_NAMES: Record<string, string> = {
    QR_TRANSFER: "Quét mã QR",
    SEPAY_BANK: "Ngân hàng liên kết",
    OCEAN_PAYMENT: "Thanh toán OceanPay",
    OCEAN_REFUND: "Hoàn tiền OceanPay",
    SYSTEM: "Hệ thống",
};

export const getTransactionTypeName = (type?: string | null) =>
    TYPE_NAMES[String(type || "")] || "Giao dịch OceanPay";

export const getSourceName = (source?: string | null) =>
    SOURCE_NAMES[String(source || "")] || source || "--";

// Tiêu đề 1 dòng: ADJUSTMENT và RECEIVE có mô tả riêng
// (ví dụ "Phí sàn đơn tiền mặt #12", "Nhận tiền đơn #15 (đã trừ phí sàn)").
export const getTransactionTitle = (item: OceanTransaction) => {
    if (
        (item.transactionType === "ADJUSTMENT" || item.transactionType === "RECEIVE") &&
        item.description
    ) {
        return item.description;
    }

    return getTransactionTypeName(item.transactionType);
};

export const getTransactionSubtitle = (item: OceanTransaction) => {
    const type = item.transactionType;

    if (type === "TOP_UP") {
        if (item.source === "QR_TRANSFER") return "Nạp tiền bằng mã QR";
        if (item.source === "SEPAY_BANK") return "Nạp tiền bằng ngân hàng liên kết";
        return "Nạp tiền vào OceanPay";
    }

    if (type === "PAYMENT") return "Thanh toán dịch vụ bằng OceanPay";
    if (type === "REFUND") return "Hoàn tiền vào OceanPay";
    if (type === "WITHDRAW") return "Rút tiền từ OceanPay";
    if (type === "RECEIVE") return "Tiền đơn online vào ví";
    if (type === "ADJUSTMENT") return "Hệ thống điều chỉnh số dư";

    return "Giao dịch OceanPay";
};

// "+" khi cộng ví, "-" khi trừ ví. ADJUSTMENT xét số dư trước và sau.
export const getTransactionSign = (item: OceanTransaction) => {
    const type = item.transactionType;

    if (type === "ADJUSTMENT") {
        if (item.balanceBefore != null && item.balanceAfter != null) {
            return Number(item.balanceAfter) < Number(item.balanceBefore) ? "-" : "+";
        }

        return "";
    }

    if (type === "TOP_UP" || type === "REFUND" || type === "RECEIVE") return "+";
    if (type === "WITHDRAW" || type === "PAYMENT") return "-";

    return "";
};

export function TransactionIcon({ item, size = 16 }: { item: OceanTransaction; size?: number }) {
    const failed = item.status === "FAILED";
    const sign = getTransactionSign(item);

    let icon: ReactNode;
    let background = "#EEF3F6";
    let color = OP_COLORS.secondary;

    if (failed) {
        icon = <X size={size} color={OP_COLORS.danger} />;
        background = "#FFF1F2";
    } else if (item.transactionType === "ADJUSTMENT") {
        icon = <SlidersHorizontal size={size} color={sign === "-" ? "#B45309" : color} />;
        background = sign === "-" ? "#FFF7E6" : background;
    } else if (item.transactionType === "PAYMENT") {
        icon = <CreditCard size={size} color={OP_COLORS.primary} />;
    } else if (item.transactionType === "REFUND") {
        icon = <RefreshCcw size={size} color={color} />;
    } else if (sign === "+") {
        icon = <ArrowDownLeft size={size} color={OP_COLORS.success} />;
        background = "#E8F7F0";
    } else {
        icon = <ArrowUpRight size={size} color={OP_COLORS.primary} />;
        background = OP_COLORS.soft;
    }

    return (
        <View
            className="h-10 w-10 items-center justify-center rounded-xl"
            style={{ backgroundColor: background }}
        >
            {icon}
        </View>
    );
}

// Một dòng giao dịch (dùng ở màn ví và lịch sử).
export function TransactionRow({
    item,
    onPress,
}: {
    item: OceanTransaction;
    onPress?: () => void;
}) {
    const failed = item.status === "FAILED";
    const sign = getTransactionSign(item);

    return (
        <Pressable
            onPress={onPress}
            className="flex-row items-center gap-3 border-b border-[#EEF3F6] py-3"
        >
            <TransactionIcon item={item} />

            <View className="flex-1">
                <Text numberOfLines={1} className="text-[12px] font-bold text-[#2F416D]">
                    {getTransactionTitle(item)}
                </Text>

                <Text className="mt-0.5 text-[10px] text-[#8196A0]">
                    {formatDateTime(item.createdAt)}
                </Text>
            </View>

            <View className="items-end">
                <Text
                    className="text-[13px] font-black"
                    style={{
                        color: failed
                            ? "#94A3B8"
                            : sign === "+"
                              ? OP_COLORS.success
                              : OP_COLORS.primary,
                        textDecorationLine: failed ? "line-through" : "none",
                    }}
                >
                    {!failed && sign}
                    {formatVnd(item.amount)}
                </Text>

                <Text
                    className="mt-0.5 text-[10px] font-semibold"
                    style={{ color: failed ? OP_COLORS.danger : OP_COLORS.secondary }}
                >
                    {failed ? "Thất bại" : "Thành công"}
                </Text>
            </View>
        </Pressable>
    );
}

// =====================================================
// KHUNG BẢNG TRƯỢT TỪ DƯỚI LÊN (thay OceanPayModal của web)
// =====================================================

export function OceanPaySheet({
    visible,
    title,
    subtitle,
    onClose,
    children,
    scroll = true,
    fullHeight = false,
}: {
    visible: boolean;
    title: string;
    subtitle?: string;
    onClose?: () => void;
    children: ReactNode;
    scroll?: boolean;
    fullHeight?: boolean;
}) {
    return (
        <Modal
            visible={visible}
            transparent
            animationType="slide"
            onRequestClose={() => onClose?.()}
        >
            <KeyboardAvoidingView
                behavior={Platform.OS === "ios" ? "padding" : undefined}
                className="flex-1 justify-end bg-black/40"
            >
                <View
                    className="rounded-t-3xl bg-white"
                    style={{ maxHeight: "92%", height: fullHeight ? "92%" : undefined }}
                >
                    <View className="flex-row items-start gap-3 border-b border-[#EEF3F6] px-5 pb-3 pt-4">
                        <View className="flex-1">
                            <Text className="text-[16px] font-black text-[#2F416D]">{title}</Text>

                            {!!subtitle && (
                                <Text className="mt-1 text-[11px] leading-4 text-[#587C8D]">
                                    {subtitle}
                                </Text>
                            )}
                        </View>

                        {onClose && (
                            <Pressable
                                onPress={onClose}
                                className="h-9 w-9 items-center justify-center rounded-xl bg-[#F2F6F8]"
                                accessibilityLabel="Đóng"
                            >
                                <X size={18} color={OP_COLORS.secondary} />
                            </Pressable>
                        )}
                    </View>

                    {scroll ? (
                        <ScrollView
                            keyboardShouldPersistTaps="handled"
                            contentContainerStyle={{ padding: 20, paddingBottom: 36 }}
                        >
                            {children}
                        </ScrollView>
                    ) : (
                        <View style={{ flex: fullHeight ? 1 : undefined }}>{children}</View>
                    )}
                </View>
            </KeyboardAvoidingView>
        </Modal>
    );
}

// =====================================================
// NÚT, HỘP THÔNG BÁO, DÒNG THÔNG TIN
// =====================================================

export function PrimaryButton({
    title,
    onPress,
    disabled = false,
    loading = false,
    icon,
    variant = "primary",
}: {
    title: string;
    onPress: () => void;
    disabled?: boolean;
    loading?: boolean;
    icon?: ReactNode;
    variant?: "primary" | "outline" | "danger";
}) {
    const off = disabled || loading;

    const background =
        variant === "primary" ? OP_COLORS.primary : variant === "danger" ? OP_COLORS.danger : "#FFFFFF";

    const color = variant === "outline" ? OP_COLORS.primary : "#FFFFFF";

    return (
        <Pressable
            onPress={onPress}
            disabled={off}
            className="flex-row items-center justify-center gap-2 rounded-xl py-3.5"
            style={{
                backgroundColor: background,
                borderWidth: variant === "outline" ? 1 : 0,
                borderColor: OP_COLORS.border,
                opacity: off ? 0.45 : 1,
            }}
        >
            {loading ? <ActivityIndicator size="small" color={color} /> : icon}

            <Text className="text-[13px] font-bold" style={{ color }}>
                {title}
            </Text>
        </Pressable>
    );
}

export function MessageBox({ text, error = false }: { text: string; error?: boolean }) {
    if (!text) return null;

    return (
        <View
            className="mb-3 rounded-xl border p-3"
            style={{
                borderColor: error ? "#FECDD3" : "#BFE3D3",
                backgroundColor: error ? "#FFF1F2" : "#ECF8F2",
            }}
        >
            <Text
                className="text-[11px] font-semibold leading-4"
                style={{ color: error ? OP_COLORS.danger : OP_COLORS.success }}
            >
                {text}
            </Text>
        </View>
    );
}

export function InfoRow({
    label,
    value,
    strong = false,
    valueColor,
    right,
}: {
    label: string;
    value?: string | null;
    strong?: boolean;
    valueColor?: string;
    right?: ReactNode;
}) {
    return (
        <View className="flex-row items-center justify-between gap-3 border-b border-[#EEF3F6] py-2.5">
            <Text className="text-[11px] text-[#8196A0]">{label}</Text>

            <View className="flex-1 flex-row items-center justify-end gap-2">
                <Text
                    className={`flex-shrink text-right text-[12px] ${strong ? "font-black" : "font-semibold"}`}
                    style={{ color: valueColor || OP_COLORS.primary }}
                    selectable
                >
                    {value || "--"}
                </Text>

                {right}
            </View>
        </View>
    );
}
