import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { ReactNode } from "react";

import { ActivityIndicator, Image, Pressable, Text, TextInput, View } from "react-native";

import * as Clipboard from "expo-clipboard";

import {
    ArrowLeft,
    Check,
    ChevronRight,
    Clock3,
    Copy,
    Landmark,
    Plus,
    QrCode,
    RefreshCcw,
    WalletCards,
} from "lucide-react-native";

import {
    createOceanPayTopUp,
    getOceanPayBankAccounts,
    getOceanPayErrorMessage,
    getOceanPayTopUpStatus,
} from "../../api/OceanPayApi";

import type { OceanBankAccount, OceanTopUp, OceanTopUpMethod } from "../../api/OceanPayApi";

import {
    InfoRow,
    MessageBox,
    OceanPaySheet,
    OP_COLORS,
    PrimaryButton,
    formatCountdown,
    formatVnd,
    getBankName,
    getRemainingSeconds,
    maskAccountNumber,
} from "./oceanPayUi";

// Nạp tiền OceanPay (giống OceanPayTopupModal của web).
// 2 cách: quét mã QR, hoặc từ tài khoản ngân hàng đã liên kết.
// Màn: SELECT_METHOD -> AMOUNT -> PAYMENT (chờ, hỏi trạng thái mỗi 3 giây) -> SUCCESS / EXPIRED.

const QUICK_AMOUNTS = [100000, 200000, 500000, 1000000];
const POLL_MS = 3000;
const MIN_AMOUNT = 10000;
const MAX_AMOUNT = 50000000;

type Screen = "SELECT_METHOD" | "AMOUNT" | "PAYMENT" | "SUCCESS" | "EXPIRED";

const normalizeStatus = (value?: string | null) => String(value || "").trim().toUpperCase();

export default function OceanPayTopupModal({
    visible,
    onClose,
    onSuccess,
    onManageBank,
    resumeTransaction = null,
}: {
    visible: boolean;
    onClose: () => void;
    onSuccess: () => void | Promise<void>;
    onManageBank: () => void;
    // Có giá trị: mở lại phiên nạp đang chờ.
    resumeTransaction?: OceanTopUp | null;
}) {
    const [screen, setScreen] = useState<Screen>("SELECT_METHOD");
    const [amount, setAmount] = useState("");
    const [method, setMethod] = useState<OceanTopUpMethod | "">("");
    const [bankAccounts, setBankAccounts] = useState<OceanBankAccount[]>([]);
    const [selectedBankId, setSelectedBankId] = useState<number | null>(null);
    const [transaction, setTransaction] = useState<OceanTopUp | null>(null);
    const [remainingSeconds, setRemainingSeconds] = useState(0);
    const [loading, setLoading] = useState(false);
    const [checking, setChecking] = useState(false);
    const [error, setError] = useState("");
    const [copiedField, setCopiedField] = useState("");

    const pollRef = useRef<ReturnType<typeof setInterval> | null>(null);
    const checkingRef = useRef(false);
    const successHandledRef = useRef(false);

    const numericAmount = Number(amount || 0);
    const amountValid =
        Number.isInteger(numericAmount) && numericAmount >= MIN_AMOUNT && numericAmount <= MAX_AMOUNT;

    const mainBankAccount = useMemo(
        () => bankAccounts.find((item) => item.active !== false) || bankAccounts[0] || null,
        [bankAccounts],
    );

    const selectedBank = useMemo(
        () => bankAccounts.find((item) => String(item.bankAccountId) === String(selectedBankId)) || null,
        [bankAccounts, selectedBankId],
    );

    const stopPolling = useCallback(() => {
        if (pollRef.current) {
            clearInterval(pollRef.current);
            pollRef.current = null;
        }
        checkingRef.current = false;
    }, []);

    const loadBankAccounts = useCallback(async () => {
        try {
            const list = (await getOceanPayBankAccounts()).filter((item) => item.active !== false);

            setBankAccounts(list);
            setSelectedBankId((current) => {
                if (current && list.some((item) => String(item.bankAccountId) === String(current))) {
                    return current;
                }
                return list[0]?.bankAccountId ?? null;
            });
        } catch (caught) {
            console.error("Không thể tải tài khoản ngân hàng:", caught);
            setBankAccounts([]);
            setSelectedBankId(null);
        }
    }, []);

    // Mở modal: nạp mới hoặc mở lại phiên đang chờ.
    useEffect(() => {
        if (!visible) {
            stopPolling();
            return undefined;
        }

        successHandledRef.current = false;
        checkingRef.current = false;
        setError("");
        setCopiedField("");
        void loadBankAccounts();

        if (resumeTransaction?.transactionId && normalizeStatus(resumeTransaction.status) === "PENDING") {
            setTransaction(resumeTransaction);
            setAmount(String(resumeTransaction.amount || ""));
            setMethod(
                resumeTransaction.method ||
                    (resumeTransaction.source === "SEPAY_BANK" ? "LINKED_BANK" : "QR"),
            );

            if (resumeTransaction.bankAccountId) {
                setSelectedBankId(resumeTransaction.bankAccountId);
            }

            setScreen("PAYMENT");
            setRemainingSeconds(getRemainingSeconds(resumeTransaction.expiresAt));
        } else {
            setScreen("SELECT_METHOD");
            setAmount("");
            setMethod("");
            setTransaction(null);
            setRemainingSeconds(0);
        }

        return () => stopPolling();
    }, [visible, resumeTransaction, loadBankAccounts, stopPolling]);

    const handleClose = () => {
        stopPolling();
        setError("");
        setCopiedField("");
        onClose();
    };

    const handleSuccess = useCallback(
        async (result: OceanTopUp) => {
            stopPolling();
            setTransaction((current) => ({ ...(current || {}), ...result }));
            setRemainingSeconds(0);
            setError("");
            setScreen("SUCCESS");

            if (!successHandledRef.current) {
                successHandledRef.current = true;
                await onSuccess();
            }
        },
        [onSuccess, stopPolling],
    );

    const handleExpired = useCallback(
        (result: OceanTopUp) => {
            stopPolling();
            setTransaction((current) => ({ ...(current || {}), ...result, status: "EXPIRED" }));
            setRemainingSeconds(0);
            setScreen("EXPIRED");
            setError("");
        },
        [stopPolling],
    );

    const checkStatus = useCallback(
        async (silent = true) => {
            const transactionId = transaction?.transactionId;

            if (!transactionId || checkingRef.current) return;

            try {
                checkingRef.current = true;

                if (!silent) {
                    setChecking(true);
                    setError("");
                }

                const result = await getOceanPayTopUpStatus(transactionId);

                setTransaction((current) => ({ ...(current || {}), ...result }));

                const status = normalizeStatus(result?.status);

                if (status === "SUCCESS") {
                    await handleSuccess(result);
                    return;
                }

                if (status === "EXPIRED") {
                    handleExpired(result);
                    return;
                }

                if (status === "FAILED") {
                    stopPolling();
                    setError("Giao dịch nạp tiền không thành công.");
                    return;
                }

                setRemainingSeconds(getRemainingSeconds(result?.expiresAt));
            } catch (caught) {
                if (!silent) {
                    setError(getOceanPayErrorMessage(caught, "Không thể kiểm tra trạng thái giao dịch."));
                }
            } finally {
                checkingRef.current = false;
                if (!silent) setChecking(false);
            }
        },
        [transaction?.transactionId, handleSuccess, handleExpired, stopPolling],
    );

    // Đang chờ thanh toán: hỏi trạng thái định kỳ.
    useEffect(() => {
        if (
            !visible ||
            screen !== "PAYMENT" ||
            !transaction?.transactionId ||
            normalizeStatus(transaction?.status) !== "PENDING"
        ) {
            return undefined;
        }

        stopPolling();
        pollRef.current = setInterval(() => void checkStatus(true), POLL_MS);

        return () => stopPolling();
    }, [visible, screen, transaction?.transactionId, transaction?.status, checkStatus, stopPolling]);

    // Đếm ngược, hết giờ thì hỏi lại trạng thái một lần.
    useEffect(() => {
        if (
            !visible ||
            screen !== "PAYMENT" ||
            !transaction?.expiresAt ||
            normalizeStatus(transaction?.status) !== "PENDING"
        ) {
            return undefined;
        }

        let expiredChecked = false;

        const update = () => {
            const seconds = getRemainingSeconds(transaction?.expiresAt);
            setRemainingSeconds(seconds);

            if (seconds <= 0 && !expiredChecked) {
                expiredChecked = true;
                void checkStatus(true);
            }
        };

        update();
        const timer = setInterval(update, 1000);

        return () => clearInterval(timer);
    }, [visible, screen, transaction?.expiresAt, transaction?.status, checkStatus]);

    const selectQr = () => {
        setMethod("QR");
        setAmount("");
        setError("");
        setScreen("AMOUNT");
    };

    const selectLinkedBank = () => {
        setError("");

        if (!mainBankAccount) {
            onManageBank();
            return;
        }

        setMethod("LINKED_BANK");
        setSelectedBankId(mainBankAccount.bankAccountId);
        setAmount("");
        setScreen("AMOUNT");
    };

    const createTopUp = async () => {
        setError("");

        if (!amountValid) {
            setError("Số tiền nạp phải từ 10.000đ đến 50.000.000đ.");
            return;
        }

        if (!method) {
            setError("Vui lòng chọn phương thức nạp tiền.");
            return;
        }

        if (method === "LINKED_BANK" && !selectedBank) {
            setError("Vui lòng chọn tài khoản ngân hàng.");
            return;
        }

        try {
            setLoading(true);
            successHandledRef.current = false;

            const result = await createOceanPayTopUp({
                amount: numericAmount,
                method,
                bankAccountId: method === "LINKED_BANK" ? selectedBank?.bankAccountId : null,
            });

            if (!result?.transactionId) throw new Error("Backend không trả về mã giao dịch.");

            if (method === "QR" && !result?.qrCodeUrl) {
                throw new Error("Backend không trả về mã QR thanh toán.");
            }

            setTransaction(result);
            setRemainingSeconds(getRemainingSeconds(result?.expiresAt));

            if (normalizeStatus(result?.status) === "SUCCESS") {
                await handleSuccess(result);
                return;
            }

            setScreen("PAYMENT");
        } catch (caught) {
            setError(getOceanPayErrorMessage(caught, "Không thể tạo yêu cầu nạp tiền."));
        } finally {
            setLoading(false);
        }
    };

    const handleCopy = async (value: string | null | undefined, field: string) => {
        if (!value) return;

        try {
            await Clipboard.setStringAsync(String(value));
            setCopiedField(field);
            setTimeout(() => setCopiedField(""), 1200);
        } catch {
            setError("Không thể sao chép nội dung.");
        }
    };

    const copyButton = (value: string | null | undefined, field: string) => (
        <Pressable
            onPress={() => void handleCopy(value, field)}
            className="h-7 w-7 items-center justify-center rounded-lg bg-[#F2F6F8]"
            accessibilityLabel="Sao chép"
        >
            {copiedField === field ? (
                <Check size={13} color={OP_COLORS.success} />
            ) : (
                <Copy size={13} color={OP_COLORS.secondary} />
            )}
        </Pressable>
    );

    // ===== THÀNH CÔNG =====
    if (screen === "SUCCESS") {
        return (
            <OceanPaySheet visible={visible} title="Nạp tiền OceanPay" onClose={handleClose}>
                <View className="items-center">
                    <View className="h-20 w-20 items-center justify-center rounded-full bg-[#E8F7F0]">
                        <Check size={40} color={OP_COLORS.success} strokeWidth={3} />
                    </View>

                    <Text className="mt-4 text-[17px] font-black text-[#2F416D]">Nạp tiền thành công</Text>

                    <Text className="mt-1 text-[24px] font-black text-[#047857]">
                        {formatVnd(transaction?.amount)}
                    </Text>

                    <Text className="mt-1 text-[11px] text-[#587C8D]">Số dư OceanPay đã được cập nhật.</Text>
                </View>

                <View className="mt-4">
                    <InfoRow label="Trạng thái" value="Thành công" valueColor={OP_COLORS.success} />
                    <InfoRow label="Mã giao dịch" value={transaction?.referenceCode || "--"} />
                    <InfoRow label="Số tiền" value={formatVnd(transaction?.amount)} strong />
                </View>

                <View className="mt-5">
                    <PrimaryButton title="Đóng" onPress={handleClose} />
                </View>
            </OceanPaySheet>
        );
    }

    // ===== HẾT HẠN =====
    if (screen === "EXPIRED") {
        return (
            <OceanPaySheet
                visible={visible}
                title="Phiên nạp tiền đã hết hạn"
                subtitle="Giao dịch này không còn hiệu lực."
                onClose={handleClose}
            >
                <View className="items-center py-2">
                    <View className="h-16 w-16 items-center justify-center rounded-full bg-[#FFF7E6]">
                        <Clock3 size={28} color="#B45309" />
                    </View>

                    <Text className="mt-3 text-[15px] font-black text-[#2F416D]">Giao dịch đã hết hạn</Text>
                    <Text className="mt-1 text-[11px] text-[#587C8D]">Vui lòng tạo giao dịch nạp tiền mới.</Text>
                </View>

                <View className="mt-4">
                    <PrimaryButton
                        title="Tạo giao dịch mới"
                        onPress={() => {
                            setTransaction(null);
                            setAmount("");
                            setMethod("");
                            setSelectedBankId(mainBankAccount?.bankAccountId ?? null);
                            setRemainingSeconds(0);
                            setError("");
                            setScreen("SELECT_METHOD");
                        }}
                    />
                </View>
            </OceanPaySheet>
        );
    }

    // ===== CHỜ THANH TOÁN =====
    if (screen === "PAYMENT") {
        const isQr = method === "QR";

        return (
            <OceanPaySheet
                visible={visible}
                title={isQr ? "Quét mã QR" : "Chờ thanh toán"}
                subtitle={
                    isQr
                        ? "Quét mã bằng ứng dụng ngân hàng để nạp tiền vào OceanPay."
                        : "OceanPay đang chờ xác nhận giao dịch từ tài khoản ngân hàng."
                }
                onClose={handleClose}
            >
                <View className="items-center rounded-2xl bg-[#F7FAFC] p-4">
                    <Text className="text-[11px] text-[#587C8D]">Số tiền cần nạp</Text>

                    <Text className="mt-1 text-[24px] font-black text-[#2F416D]">
                        {formatVnd(transaction?.amount)}
                    </Text>

                    <View className="mt-2 flex-row items-center gap-1.5 rounded-full bg-[#FFF7E6] px-3 py-1">
                        <ActivityIndicator size="small" color="#B45309" />
                        <Text className="text-[10px] font-bold text-[#B45309]">Đang chờ xác nhận</Text>
                    </View>

                    {!!transaction?.expiresAt && (
                        <View className="mt-2 flex-row items-center gap-1">
                            <Clock3 size={12} color={OP_COLORS.secondary} />
                            <Text className="text-[11px] text-[#587C8D]">Còn lại</Text>
                            <Text className="text-[12px] font-black text-[#2F416D]">
                                {formatCountdown(remainingSeconds)}
                            </Text>
                        </View>
                    )}
                </View>

                {isQr && !!transaction?.qrCodeUrl && (
                    <View className="mt-4 items-center">
                        <View className="rounded-2xl border border-[#D9E6F2] bg-white p-3">
                            <Image
                                source={{ uri: transaction.qrCodeUrl }}
                                style={{ width: 230, height: 230 }}
                                resizeMode="contain"
                                accessibilityLabel="Mã QR nạp tiền OceanPay"
                            />
                        </View>

                        <Text className="mt-2 text-center text-[11px] leading-4 text-[#587C8D]">
                            Quét mã QR bằng ứng dụng ngân hàng. Số tiền và nội dung chuyển khoản đã được điền sẵn.
                            Có thể chụp màn hình rồi mở bằng ứng dụng ngân hàng.
                        </Text>
                    </View>
                )}

                {method === "LINKED_BANK" && !!selectedBank && (
                    <View className="mt-4 flex-row items-center gap-3 rounded-xl border border-[#D9E6F2] p-3">
                        <Landmark size={18} color={OP_COLORS.secondary} />

                        <View className="flex-1">
                            <Text className="text-[10px] text-[#8196A0]">Tài khoản nguồn đã chọn</Text>
                            <Text className="text-[12px] font-bold text-[#2F416D]">
                                {getBankName(selectedBank)} {maskAccountNumber(selectedBank.accountNumber)}
                            </Text>
                        </View>
                    </View>
                )}

                <View className="mt-4">
                    <InfoRow
                        label="Ngân hàng nhận"
                        value={transaction?.receiverBankName || transaction?.receiverBankCode || "--"}
                    />
                    <InfoRow
                        label="Số tài khoản nhận"
                        value={transaction?.receiverAccountNumber || "--"}
                        right={copyButton(transaction?.receiverAccountNumber, "ACCOUNT")}
                    />
                    <InfoRow label="Tên tài khoản" value={transaction?.receiverAccountName || "--"} />
                    <InfoRow label="Số tiền" value={formatVnd(transaction?.amount)} strong />
                    <InfoRow
                        label="Nội dung chuyển khoản"
                        value={transaction?.transferContent || transaction?.referenceCode || "--"}
                        right={copyButton(
                            transaction?.transferContent || transaction?.referenceCode,
                            "CONTENT",
                        )}
                    />
                </View>

                <View className="mt-4">
                    <MessageBox text={error} error />

                    <PrimaryButton
                        title="Kiểm tra trạng thái"
                        variant="outline"
                        loading={checking}
                        onPress={() => void checkStatus(false)}
                        icon={<RefreshCcw size={14} color={OP_COLORS.primary} />}
                    />
                </View>
            </OceanPaySheet>
        );
    }

    // ===== NHẬP SỐ TIỀN =====
    if (screen === "AMOUNT") {
        const isQr = method === "QR";

        return (
            <OceanPaySheet
                visible={visible}
                title={isQr ? "Nạp tiền bằng QR" : "Nạp tiền bằng tài khoản"}
                subtitle={
                    isQr
                        ? "Nhập số tiền để tạo mã QR thanh toán."
                        : "Nhập số tiền muốn nạp từ tài khoản ngân hàng đã liên kết."
                }
                onClose={handleClose}
            >
                <Pressable
                    onPress={() => {
                        setError("");
                        setAmount("");
                        setScreen("SELECT_METHOD");
                    }}
                    className="mb-3 flex-row items-center gap-1 self-start py-1"
                >
                    <ArrowLeft size={14} color={OP_COLORS.secondary} />
                    <Text className="text-[12px] font-semibold text-[#587C8D]">Quay lại</Text>
                </Pressable>

                {!isQr && !!selectedBank && (
                    <View className="mb-3 flex-row items-center gap-3 rounded-xl border border-[#D9E6F2] p-3">
                        <Landmark size={18} color={OP_COLORS.secondary} />
                        <Text className="text-[12px] font-bold text-[#2F416D]">
                            {getBankName(selectedBank)} {maskAccountNumber(selectedBank.accountNumber)}
                        </Text>
                    </View>
                )}

                <Text className="mb-2 text-[12px] font-bold text-[#2F416D]">Số tiền muốn nạp</Text>

                <View className="flex-row items-center rounded-xl border border-[#D9E6F2] bg-[#F8FAFC] px-4">
                    <TextInput
                        value={amount}
                        onChangeText={(text) => setAmount(text.replace(/\D/g, "").replace(/^0+/, ""))}
                        keyboardType="number-pad"
                        placeholder="0"
                        placeholderTextColor="#A8B8C2"
                        className="flex-1 py-3 text-[20px] font-black text-[#2F416D]"
                    />
                    <Text className="text-[16px] font-bold text-[#587C8D]">₫</Text>
                </View>

                {!!amount && (
                    <Text className="mt-1 text-[11px] text-[#587C8D]">{formatVnd(numericAmount)}</Text>
                )}

                <View className="mt-3 flex-row flex-wrap gap-2">
                    {QUICK_AMOUNTS.map((value) => {
                        const active = numericAmount === value;

                        return (
                            <Pressable
                                key={value}
                                onPress={() => setAmount(String(value))}
                                className="rounded-lg px-3 py-2"
                                style={{ backgroundColor: active ? OP_COLORS.primary : "#F2F6F8" }}
                            >
                                <Text
                                    className="text-[12px] font-bold"
                                    style={{ color: active ? "#FFFFFF" : OP_COLORS.secondary }}
                                >
                                    {value.toLocaleString("vi-VN")}
                                </Text>
                            </Pressable>
                        );
                    })}
                </View>

                <Text className="mt-3 text-[11px] text-[#8196A0]">
                    Số tiền nạp từ 10.000đ đến 50.000.000đ.
                </Text>

                <View className="mt-4">
                    <MessageBox text={error} error />

                    <PrimaryButton
                        title={loading ? "Đang xử lý..." : isQr ? "Tạo mã QR" : "Tiếp tục nạp tiền"}
                        disabled={!amountValid}
                        loading={loading}
                        onPress={() => void createTopUp()}
                        icon={
                            isQr ? (
                                <QrCode size={15} color="#FFFFFF" />
                            ) : (
                                <Landmark size={15} color="#FFFFFF" />
                            )
                        }
                    />
                </View>
            </OceanPaySheet>
        );
    }

    // ===== CHỌN CÁCH NẠP =====
    return (
        <OceanPaySheet
            visible={visible}
            title="Nạp tiền OceanPay"
            subtitle="Chọn phương thức nạp tiền phù hợp với bạn."
            onClose={handleClose}
        >
            <View className="mb-4 flex-row items-center gap-3 rounded-2xl bg-[#2F416D] p-4">
                <View className="h-10 w-10 items-center justify-center rounded-xl bg-white/15">
                    <WalletCards size={19} color="#FFFFFF" />
                </View>

                <View className="flex-1">
                    <Text className="text-[13px] font-bold text-white">Nạp tiền vào OceanPay</Text>
                    <Text className="mt-0.5 text-[10px] leading-4 text-white/75">
                        Tiền chỉ được cộng vào ví sau khi giao dịch được xác nhận thành công.
                    </Text>
                </View>
            </View>

            <Text className="mb-2 text-[12px] font-bold text-[#2F416D]">Tài khoản ngân hàng</Text>

            <Pressable
                onPress={() => {
                    setError("");
                    onManageBank();
                }}
                className="mb-4 flex-row items-center gap-3 rounded-xl border border-[#D9E6F2] p-3"
            >
                <View className="h-10 w-10 items-center justify-center rounded-xl bg-[#EEF3F6]">
                    <Landmark size={18} color={OP_COLORS.secondary} />
                </View>

                <View className="flex-1">
                    {mainBankAccount ? (
                        <>
                            <Text className="text-[12px] font-bold text-[#2F416D]">
                                {getBankName(mainBankAccount)}
                            </Text>
                            <Text className="mt-0.5 text-[11px] text-[#587C8D]">
                                {maskAccountNumber(mainBankAccount.accountNumber)}
                            </Text>
                        </>
                    ) : (
                        <>
                            <Text className="text-[12px] font-bold text-[#2F416D]">Chưa liên kết ngân hàng</Text>
                            <Text className="mt-0.5 text-[10px] text-[#8196A0]">
                                Liên kết tài khoản để sử dụng OceanPay thuận tiện hơn.
                            </Text>
                        </>
                    )}
                </View>

                <View className="flex-row items-center gap-1">
                    <Text className="text-[11px] font-bold text-[#587C8D]">
                        {mainBankAccount ? "Quản lý" : "Liên kết"}
                    </Text>
                    {mainBankAccount ? (
                        <ChevronRight size={13} color={OP_COLORS.secondary} />
                    ) : (
                        <Plus size={13} color={OP_COLORS.secondary} />
                    )}
                </View>
            </Pressable>

            <Text className="mb-2 text-[12px] font-bold text-[#2F416D]">Nạp tiền</Text>

            <View className="flex-row gap-3">
                <MethodCard
                    icon={<QrCode size={19} color={OP_COLORS.primary} />}
                    title="Mã QR"
                    description="Quét bằng ứng dụng ngân hàng."
                    onPress={selectQr}
                />

                <MethodCard
                    icon={<Landmark size={19} color={OP_COLORS.primary} />}
                    title="Số tài khoản"
                    description={
                        mainBankAccount
                            ? `${getBankName(mainBankAccount)} ${maskAccountNumber(mainBankAccount.accountNumber)}`
                            : "Cần liên kết ngân hàng."
                    }
                    badge={!mainBankAccount ? "Cần liên kết" : undefined}
                    onPress={selectLinkedBank}
                />
            </View>

            <View className="mt-3">
                <MessageBox text={error} error />
            </View>
        </OceanPaySheet>
    );
}

function MethodCard({
    icon,
    title,
    description,
    badge,
    onPress,
}: {
    icon: ReactNode;
    title: string;
    description: string;
    badge?: string;
    onPress: () => void;
}) {
    return (
        <Pressable onPress={onPress} className="flex-1 rounded-2xl border border-[#D9E6F2] bg-white p-3">
            <View className="flex-row items-start justify-between">
                <View className="h-10 w-10 items-center justify-center rounded-xl bg-[#EEF3F6]">{icon}</View>

                {badge ? (
                    <Text className="rounded-full bg-[#FFF7E6] px-2 py-0.5 text-[9px] font-bold text-[#B45309]">
                        {badge}
                    </Text>
                ) : (
                    <ChevronRight size={15} color={OP_COLORS.secondary} />
                )}
            </View>

            <Text className="mt-3 text-[13px] font-bold text-[#2F416D]">{title}</Text>
            <Text className="mt-0.5 text-[10px] leading-4 text-[#8196A0]">{description}</Text>
        </Pressable>
    );
}
