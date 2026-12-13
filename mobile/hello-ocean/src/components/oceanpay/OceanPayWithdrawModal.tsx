import { useEffect, useMemo, useRef, useState } from "react";

import { ActivityIndicator, Pressable, Text, TextInput, View } from "react-native";

import { ArrowUpRight, Check, Landmark, X } from "lucide-react-native";

import {
    createOceanPayWithdraw,
    getOceanPayErrorMessage,
    getOceanPayWithdrawStatus,
} from "../../api/OceanPayApi";

import type { OceanBankAccount, OceanWithdraw } from "../../api/OceanPayApi";

import {
    MessageBox,
    OceanPaySheet,
    OP_COLORS,
    PrimaryButton,
    formatVnd,
    getBankName,
} from "./oceanPayUi";

// Rút tiền về tài khoản ngân hàng đã liên kết (giống OceanPayWithdrawModal của web).
// Tối thiểu 10.000đ, không quá số dư, cần PIN 6 số.
export default function OceanPayWithdrawModal({
    visible,
    balance,
    bankAccounts,
    onClose,
    onDone,
}: {
    visible: boolean;
    balance: number;
    bankAccounts: OceanBankAccount[];
    onClose: () => void;
    onDone: () => void;
}) {
    const [accountId, setAccountId] = useState<number | null>(null);
    const [amount, setAmount] = useState("");
    const [pin, setPin] = useState("");
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");
    const [result, setResult] = useState<OceanWithdraw | null>(null);

    const doneRef = useRef(false);

    const accounts = useMemo(
        () => bankAccounts.filter((item) => item.active !== false),
        [bankAccounts],
    );

    const finish = () => {
        if (doneRef.current) return;
        doneRef.current = true;
        onDone();
    };

    // Mở lại thì làm mới form.
    useEffect(() => {
        if (!visible) return;

        setAmount("");
        setPin("");
        setError("");
        setResult(null);
        setLoading(false);
        doneRef.current = false;
        setAccountId(accounts[0]?.bankAccountId ?? null);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [visible]);

    // Lệnh đang PENDING: hỏi lại mỗi 3 giây, tối đa 20 lần.
    useEffect(() => {
        if (!visible || !result?.transactionId || result.status !== "PENDING") {
            return undefined;
        }

        let count = 0;

        const timer = setInterval(async () => {
            count += 1;

            try {
                const data = await getOceanPayWithdrawStatus(result.transactionId);
                setResult(data);

                if (data.status !== "PENDING") {
                    clearInterval(timer);
                    finish();
                }
            } catch (caught) {
                console.error(caught);
            }

            if (count >= 20) clearInterval(timer);
        }, 3000);

        return () => clearInterval(timer);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [visible, result?.transactionId, result?.status]);

    const handleClose = () => {
        if (result) finish();
        onClose();
    };

    const numericAmount = Number(amount || 0);

    const valid =
        !!accountId &&
        numericAmount >= 10000 &&
        numericAmount <= balance &&
        /^\d{6}$/.test(pin);

    const handleSubmit = async () => {
        if (!valid || loading || !accountId) return;

        setLoading(true);
        setError("");

        try {
            const data = await createOceanPayWithdraw({
                amount: numericAmount,
                bankAccountId: accountId,
                pin,
            });

            setResult(data);

            if (data.status !== "PENDING") finish();
        } catch (caught) {
            setError(getOceanPayErrorMessage(caught, "Không thể tạo lệnh rút tiền."));
        } finally {
            setLoading(false);
        }
    };

    // ===== KẾT QUẢ =====
    if (result) {
        const success = result.status === "SUCCESS";
        const failed = result.status === "FAILED" || result.status === "EXPIRED";

        return (
            <OceanPaySheet visible={visible} title="Rút tiền" subtitle="Kết quả lệnh rút tiền." onClose={handleClose}>
                <View className="items-center">
                    <View
                        className="h-16 w-16 items-center justify-center rounded-full"
                        style={{
                            backgroundColor: success ? "#E8F7F0" : failed ? "#FFF1F2" : "#FFF7E6",
                        }}
                    >
                        {success ? (
                            <Check size={28} color={OP_COLORS.success} />
                        ) : failed ? (
                            <X size={28} color={OP_COLORS.danger} />
                        ) : (
                            <ActivityIndicator color="#B45309" />
                        )}
                    </View>

                    <Text className="mt-3 text-[16px] font-black text-[#2F416D]">
                        {success
                            ? "Rút tiền thành công"
                            : failed
                              ? "Rút tiền không thành công"
                              : "Đang xử lý lệnh rút tiền"}
                    </Text>

                    <Text className="mt-2 text-center text-[12px] text-[#587C8D]">
                        {formatVnd(result.amount)} về {result.bankName || "ngân hàng"}{" "}
                        {result.accountNumber || ""}
                    </Text>

                    <Text className="mt-1 text-[11px] text-[#8196A0]">
                        Mã lệnh: {result.referenceCode || `#${result.transactionId}`}
                    </Text>

                    <View className="mt-5 w-full">
                        <PrimaryButton title="Đóng" onPress={handleClose} />
                    </View>
                </View>
            </OceanPaySheet>
        );
    }

    // ===== FORM =====
    return (
        <OceanPaySheet
            visible={visible}
            title="Rút tiền"
            subtitle="Chọn tài khoản nhận tiền và nhập số tiền bạn muốn rút."
            onClose={handleClose}
        >
            <View className="mb-4 rounded-2xl bg-[#F7FAFC] p-4">
                <Text className="text-[11px] text-[#587C8D]">Số dư khả dụng</Text>

                <Text
                    className="mt-1 text-[22px] font-black"
                    style={{ color: balance < 0 ? OP_COLORS.danger : OP_COLORS.primary }}
                >
                    {formatVnd(balance)}
                </Text>
            </View>

            <Text className="mb-2 text-[12px] font-bold text-[#2F416D]">Tài khoản nhận tiền</Text>

            {accounts.map((account) => {
                const active = accountId === account.bankAccountId;

                return (
                    <Pressable
                        key={account.bankAccountId}
                        onPress={() => setAccountId(account.bankAccountId)}
                        className="mb-2 flex-row items-center gap-3 rounded-xl border p-3"
                        style={{
                            borderColor: active ? OP_COLORS.primary : OP_COLORS.border,
                            backgroundColor: active ? "#F2F6FB" : "#FFFFFF",
                        }}
                    >
                        <Landmark size={18} color={OP_COLORS.secondary} />

                        <View className="flex-1">
                            <Text className="text-[12px] font-bold text-[#2F416D]">
                                {getBankName(account)} •••• {String(account.accountNumber || "").slice(-4)}
                            </Text>

                            <Text className="mt-0.5 text-[10px] text-[#8196A0]">
                                {account.accountHolderName || ""}
                            </Text>
                        </View>

                        {active && <Check size={16} color={OP_COLORS.primary} />}
                    </Pressable>
                );
            })}

            <Text className="mb-2 mt-3 text-[12px] font-bold text-[#2F416D]">Số tiền muốn rút</Text>

            <TextInput
                value={amount}
                onChangeText={(text) => setAmount(text.replace(/\D/g, "").replace(/^0+/, ""))}
                keyboardType="number-pad"
                placeholder="Tối thiểu 10.000"
                placeholderTextColor="#A8B8C2"
                className="rounded-xl border border-[#D9E6F2] bg-[#F8FAFC] px-4 py-3 text-[15px] font-bold text-[#2F416D]"
            />

            {!!amount && (
                <Text className="mt-1 text-[11px] text-[#587C8D]">{formatVnd(numericAmount)}</Text>
            )}

            {!!amount && numericAmount > balance && (
                <Text className="mt-1 text-[11px] font-semibold text-rose-600">
                    Số tiền vượt quá số dư.
                </Text>
            )}

            <Text className="mb-2 mt-4 text-[12px] font-bold text-[#2F416D]">PIN OceanPay (6 số)</Text>

            <TextInput
                value={pin}
                onChangeText={(text) => setPin(text.replace(/\D/g, "").slice(0, 6))}
                keyboardType="number-pad"
                secureTextEntry
                maxLength={6}
                placeholder="••••••"
                placeholderTextColor="#A8B8C2"
                className="rounded-xl border border-[#D9E6F2] bg-[#F8FAFC] px-4 py-3 text-center text-[18px] font-bold tracking-[8px] text-[#2F416D]"
            />

            <View className="mt-4">
                <MessageBox text={error} error />

                <PrimaryButton
                    title="Xác nhận rút tiền"
                    onPress={handleSubmit}
                    disabled={!valid}
                    loading={loading}
                    icon={<ArrowUpRight size={16} color="#FFFFFF" />}
                />
            </View>
        </OceanPaySheet>
    );
}
