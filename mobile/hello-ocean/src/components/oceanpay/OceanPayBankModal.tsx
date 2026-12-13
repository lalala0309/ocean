import { useCallback, useEffect, useRef, useState } from "react";

import { ActivityIndicator, Pressable, Text, View } from "react-native";

import { WebView } from "react-native-webview";

import {
    ArrowLeft,
    BadgeCheck,
    ExternalLink,
    Landmark,
    Plus,
    RefreshCcw,
    Trash2,
} from "lucide-react-native";

import {
    createOceanPayBankLink,
    createOceanPayBankUnlink,
    getOceanPayBankAccounts,
    getOceanPayBankLinkStatus,
    getOceanPayErrorMessage,
} from "../../api/OceanPayApi";

import type { OceanBankAccount } from "../../api/OceanPayApi";

import {
    MessageBox,
    OceanPaySheet,
    OP_COLORS,
    PrimaryButton,
    getBankName,
    maskAccountNumber,
} from "./oceanPayUi";

// Liên kết / hủy liên kết ngân hàng qua trang SePay (giống OceanPayBankModal của web).
// Web nhúng trang SePay bằng iframe, mobile dùng WebView. Kết quả lấy bằng cách hỏi backend mỗi 2,5 giây.
const POLL_MS = 2500;
const MAX_ATTEMPTS = 48;

export default function OceanPayBankModal({
    visible,
    onClose,
    onChanged,
}: {
    visible: boolean;
    onClose: () => void;
    onChanged?: (list: OceanBankAccount[]) => void;
}) {
    const [accounts, setAccounts] = useState<OceanBankAccount[]>([]);
    const [loading, setLoading] = useState(false);
    const [linking, setLinking] = useState(false);
    const [error, setError] = useState("");
    const [message, setMessage] = useState("");

    const [deletingAccount, setDeletingAccount] = useState<OceanBankAccount | null>(null);
    const [deleting, setDeleting] = useState(false);

    // Có link thì đang hiện trang SePay.
    const [linkUrl, setLinkUrl] = useState("");
    const [unlinkUrl, setUnlinkUrl] = useState("");

    const pollRef = useRef<ReturnType<typeof setInterval> | null>(null);

    const stopPolling = useCallback(() => {
        if (pollRef.current) {
            clearInterval(pollRef.current);
            pollRef.current = null;
        }
    }, []);

    const loadAccounts = useCallback(async (silent = false) => {
        try {
            if (!silent) {
                setLoading(true);
                setError("");
            }

            const list = await getOceanPayBankAccounts();
            setAccounts(list);
            return list;
        } catch (caught) {
            if (!silent) {
                setError(getOceanPayErrorMessage(caught, "Không thể tải tài khoản ngân hàng."));
            }
            return null;
        } finally {
            if (!silent) setLoading(false);
        }
    }, []);

    useEffect(() => {
        if (!visible) {
            stopPolling();
            return undefined;
        }

        setError("");
        setMessage("");
        setLinking(false);
        setDeletingAccount(null);
        setDeleting(false);
        setLinkUrl("");
        setUnlinkUrl("");
        void loadAccounts();

        return () => stopPolling();
    }, [visible, loadAccounts, stopPolling]);

    // ===== LIÊN KẾT: hỏi trạng thái link token =====
    const startLinkPolling = (linkTokenXid: string) => {
        stopPolling();

        let attempts = 0;
        let checking = false;

        const fail = (text: string) => {
            stopPolling();
            setLinkUrl("");
            setMessage("");
            setError(text);
        };

        pollRef.current = setInterval(async () => {
            if (checking) return;

            checking = true;
            attempts += 1;

            try {
                const result = await getOceanPayBankLinkStatus(linkTokenXid);
                const status = String(result?.status || "").trim().toUpperCase();

                if (!status || status === "PENDING") {
                    if (attempts >= MAX_ATTEMPTS) {
                        fail("OceanPay chưa nhận được kết quả liên kết từ SePay. Vui lòng thử lại.");
                    }
                    return;
                }

                if (status === "LINKED") {
                    stopPolling();
                    setLinkUrl("");

                    const list = await loadAccounts(true);

                    setError("");
                    setMessage(result?.message || "Liên kết tài khoản ngân hàng thành công.");

                    if (list) onChanged?.(list);
                    return;
                }

                const texts: Record<string, string> = {
                    IDENTITY_MISMATCH: "Tên chủ tài khoản ngân hàng không khớp.",
                    IDENTITY_UNAVAILABLE: "Không thể xác minh tên chủ tài khoản ngân hàng.",
                    FAILED: "Liên kết tài khoản ngân hàng không thành công.",
                    EXPIRED: "Phiên liên kết ngân hàng đã hết hạn.",
                };

                fail(
                    result?.message ||
                        texts[status] ||
                        "Không xác định được trạng thái liên kết ngân hàng.",
                );
            } catch (caught) {
                if (attempts >= MAX_ATTEMPTS) {
                    fail(getOceanPayErrorMessage(caught, "Không thể kiểm tra kết quả liên kết ngân hàng."));
                }
            } finally {
                checking = false;
            }
        }, POLL_MS);
    };

    // ===== HỦY LIÊN KẾT: chờ tài khoản biến mất khỏi danh sách =====
    const startUnlinkPolling = (bankAccountId: number) => {
        stopPolling();

        let attempts = 0;
        let checking = false;

        const reset = () => {
            stopPolling();
            setUnlinkUrl("");
            setDeletingAccount(null);
            setDeleting(false);
        };

        pollRef.current = setInterval(async () => {
            if (checking) return;

            checking = true;
            attempts += 1;

            try {
                const list = await loadAccounts(true);

                if (!list) {
                    if (attempts >= MAX_ATTEMPTS) {
                        reset();
                        setError("Không thể xác nhận kết quả hủy liên kết ngân hàng.");
                    }
                    return;
                }

                const stillExists = list.some(
                    (item) => String(item.bankAccountId) === String(bankAccountId),
                );

                if (!stillExists) {
                    reset();
                    setError("");
                    setMessage("Đã hủy liên kết tài khoản ngân hàng.");
                    onChanged?.(list);
                    return;
                }

                if (attempts >= MAX_ATTEMPTS) {
                    reset();
                    setError("OceanPay chưa nhận được kết quả hủy liên kết từ SePay. Vui lòng thử lại.");
                }
            } finally {
                checking = false;
            }
        }, POLL_MS);
    };

    const handleClose = () => {
        stopPolling();
        setLinkUrl("");
        setUnlinkUrl("");
        setDeletingAccount(null);
        onClose();
    };

    const handleLink = async () => {
        try {
            setLinking(true);
            setError("");
            setMessage("");

            const result: any = await createOceanPayBankLink();

            const hostedLinkUrl = result?.hostedLinkUrl || result?.hosted_link_url || result?.url;
            const linkTokenXid = result?.linkTokenXid || result?.link_token_xid;

            if (!hostedLinkUrl) throw new Error("Backend không trả về đường dẫn liên kết SePay.");
            if (!linkTokenXid) throw new Error("Backend không trả về Link Token XID.");

            setLinkUrl(hostedLinkUrl);
            startLinkPolling(linkTokenXid);
        } catch (caught) {
            stopPolling();
            setLinkUrl("");
            setError(getOceanPayErrorMessage(caught, "Không thể khởi tạo liên kết ngân hàng."));
        } finally {
            setLinking(false);
        }
    };

    const handleConfirmDelete = async () => {
        if (!deletingAccount?.bankAccountId) {
            setError("Không xác định được tài khoản ngân hàng cần hủy liên kết.");
            return;
        }

        try {
            setDeleting(true);
            setError("");
            setMessage("");

            const result: any = await createOceanPayBankUnlink(deletingAccount.bankAccountId);
            const hostedLinkUrl = result?.hostedLinkUrl || result?.hosted_link_url || result?.url;

            if (!hostedLinkUrl) throw new Error("Backend không trả về đường dẫn hủy liên kết SePay.");

            setUnlinkUrl(hostedLinkUrl);
            startUnlinkPolling(deletingAccount.bankAccountId);
        } catch (caught) {
            setError(getOceanPayErrorMessage(caught, "Không thể khởi tạo hủy liên kết ngân hàng."));
        } finally {
            setDeleting(false);
        }
    };

    // ===== TRANG SEPAY (liên kết hoặc hủy) =====
    const sepayUrl = linkUrl || (deletingAccount ? unlinkUrl : "");

    if (sepayUrl) {
        const isLink = !!linkUrl;

        const back = () => {
            stopPolling();
            setLinkUrl("");
            setUnlinkUrl("");
        };

        return (
            <OceanPaySheet
                visible={visible}
                title={isLink ? "Liên kết ngân hàng" : "Xác nhận hủy liên kết"}
                subtitle={
                    isLink
                        ? "Hoàn tất liên kết tài khoản ngân hàng với SePay."
                        : "Hoàn tất xác nhận hủy liên kết với SePay."
                }
                onClose={back}
                scroll={false}
                fullHeight
            >
                <View className="flex-row items-center justify-between px-5 py-2">
                    <Pressable onPress={back} className="flex-row items-center gap-1 py-1">
                        <ArrowLeft size={14} color={OP_COLORS.secondary} />
                        <Text className="text-[12px] font-semibold text-[#587C8D]">Quay lại</Text>
                    </Pressable>

                    <View className="flex-row items-center gap-1 rounded-full bg-[#F2F6F8] px-2 py-1">
                        <Landmark size={11} color={OP_COLORS.secondary} />
                        <Text className="text-[10px] font-bold text-[#587C8D]">SePay</Text>
                    </View>
                </View>

                <WebView
                    source={{ uri: sepayUrl }}
                    style={{ flex: 1 }}
                    startInLoadingState
                    renderLoading={() => (
                        <View className="absolute inset-0 items-center justify-center bg-white">
                            <ActivityIndicator color={OP_COLORS.primary} />
                        </View>
                    )}
                    javaScriptEnabled
                    domStorageEnabled
                    setSupportMultipleWindows={false}
                />
            </OceanPaySheet>
        );
    }

    // ===== XÁC NHẬN HỦY LIÊN KẾT =====
    if (deletingAccount) {
        return (
            <OceanPaySheet
                visible={visible}
                title="Hủy liên kết ngân hàng"
                onClose={() => !deleting && setDeletingAccount(null)}
            >
                <Text className="text-[15px] font-black text-[#2F416D]">
                    Hủy liên kết tài khoản này?
                </Text>

                <Text className="mt-2 text-[12px] leading-5 text-[#587C8D]">
                    Sau khi tiếp tục, OceanPay sẽ mở phần xác nhận của SePay. Tài khoản chỉ được gỡ sau khi bạn
                    xác nhận hủy thành công trên SePay.
                </Text>

                <View className="mb-4 mt-4">
                    <BankAccountCard account={deletingAccount} />
                </View>

                <MessageBox text={error} error />

                <View className="flex-row gap-3">
                    <View className="flex-1">
                        <PrimaryButton
                            title="Hủy"
                            variant="outline"
                            disabled={deleting}
                            onPress={() => setDeletingAccount(null)}
                        />
                    </View>

                    <View className="flex-1">
                        <PrimaryButton
                            title={deleting ? "Đang tải..." : "Tiếp tục"}
                            variant="danger"
                            loading={deleting}
                            onPress={handleConfirmDelete}
                            icon={<ExternalLink size={14} color="#FFFFFF" />}
                        />
                    </View>
                </View>
            </OceanPaySheet>
        );
    }

    // ===== DANH SÁCH TÀI KHOẢN =====
    return (
        <OceanPaySheet
            visible={visible}
            title="Tài khoản ngân hàng"
            subtitle="Liên kết tài khoản ngân hàng chính chủ để sử dụng với OceanPay."
            onClose={handleClose}
        >
            <MessageBox text={error} error />
            <MessageBox text={message} />

            <View className="mb-3 flex-row items-center justify-between">
                <View className="flex-1">
                    <Text className="text-[13px] font-bold text-[#2F416D]">Tài khoản đã liên kết</Text>
                    <Text className="mt-0.5 text-[10px] text-[#8196A0]">
                        Chỉ hiển thị tài khoản đã được OceanPay xác nhận.
                    </Text>
                </View>

                <Pressable
                    onPress={async () => {
                        const list = await loadAccounts();
                        if (list) onChanged?.(list);
                    }}
                    disabled={loading}
                    className="h-9 w-9 items-center justify-center rounded-xl border border-[#D9E6F2]"
                >
                    <RefreshCcw size={15} color={OP_COLORS.secondary} />
                </Pressable>
            </View>

            {loading ? (
                <View className="items-center py-8">
                    <ActivityIndicator color={OP_COLORS.primary} />
                </View>
            ) : accounts.length > 0 ? (
                accounts.map((account) => (
                    <View key={account.bankAccountId} className="mb-2">
                        <BankAccountCard
                            account={account}
                            onDelete={() => {
                                stopPolling();
                                setError("");
                                setMessage("");
                                setDeletingAccount(account);
                            }}
                        />
                    </View>
                ))
            ) : (
                <View className="items-center rounded-2xl border border-dashed border-[#D9E6F2] px-4 py-6">
                    <Landmark size={22} color={OP_COLORS.secondary} />
                    <Text className="mt-2 text-[13px] font-bold text-[#2F416D]">Chưa liên kết ngân hàng</Text>
                    <Text className="mt-1 text-center text-[11px] text-[#8196A0]">
                        Liên kết tài khoản ngân hàng chính chủ để rút tiền từ OceanPay.
                    </Text>
                </View>
            )}

            <View className="mt-4">
                <PrimaryButton
                    title={
                        linking
                            ? "Đang mở SePay..."
                            : accounts.length > 0
                              ? "Liên kết thêm tài khoản"
                              : "Liên kết ngân hàng"
                    }
                    loading={linking}
                    onPress={handleLink}
                    icon={
                        accounts.length > 0 ? (
                            <Plus size={15} color="#FFFFFF" />
                        ) : (
                            <ExternalLink size={15} color="#FFFFFF" />
                        )
                    }
                />
            </View>
        </OceanPaySheet>
    );
}

function BankAccountCard({
    account,
    onDelete,
}: {
    account: OceanBankAccount;
    onDelete?: () => void;
}) {
    return (
        <View className="flex-row items-center gap-3 rounded-xl border border-[#D9E6F2] bg-white p-3">
            <View className="h-10 w-10 items-center justify-center rounded-xl bg-[#EEF3F6]">
                <Landmark size={18} color={OP_COLORS.secondary} />
            </View>

            <View className="flex-1">
                <View className="flex-row items-center gap-1">
                    <Text className="text-[12px] font-bold text-[#2F416D]">{getBankName(account)}</Text>
                    {account.active !== false && <BadgeCheck size={13} color={OP_COLORS.success} />}
                </View>

                <Text className="mt-0.5 text-[11px] text-[#587C8D]">
                    {maskAccountNumber(account.accountNumber)}
                </Text>

                {!!account.accountHolderName && (
                    <Text className="mt-0.5 text-[10px] text-[#8196A0]">{account.accountHolderName}</Text>
                )}
            </View>

            {onDelete && (
                <Pressable
                    onPress={onDelete}
                    className="h-9 w-9 items-center justify-center rounded-xl bg-[#FFF1F2]"
                    accessibilityLabel="Hủy liên kết tài khoản ngân hàng"
                >
                    <Trash2 size={15} color={OP_COLORS.danger} />
                </Pressable>
            )}
        </View>
    );
}
