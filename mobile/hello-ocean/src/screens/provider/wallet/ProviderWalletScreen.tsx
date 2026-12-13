import { useCallback, useEffect, useState } from "react";

import { ActivityIndicator, Pressable, RefreshControl, ScrollView, Text, View } from "react-native";

import { useNavigation } from "@react-navigation/native";

import {
    AlertCircle,
    ArrowDownLeft,
    ArrowLeft,
    ArrowRight,
    ArrowUpRight,
    Clock3,
    Eye,
    EyeOff,
    Info,
    Landmark,
    Plus,
    QrCode,
    RefreshCw,
    ShieldCheck,
    WalletCards,
} from "lucide-react-native";

import ProviderHeader from "../../../components/provider/ProviderHeader";
import ProviderLayout from "../../../layouts/ProviderLayout";

import {
    filterOceanPayHistory,
    getMyOceanWallet,
    getOceanPayBankAccounts,
    getOceanPayErrorMessage,
    getOceanPayTransactions,
    getPendingOceanPayTopUp,
} from "../../../api/OceanPayApi";

import type { OceanBankAccount, OceanTopUp, OceanTransaction, OceanWallet } from "../../../api/OceanPayApi";

import {
    OP_COLORS,
    TransactionRow,
    formatCountdown,
    formatVnd,
    getBankName,
    getRemainingSeconds,
    maskAccountNumber,
} from "../../../components/oceanpay/oceanPayUi";

import OceanPayActivationModal from "../../../components/oceanpay/OceanPayActivationModal";
import OceanPayBankModal from "../../../components/oceanpay/OceanPayBankModal";
import OceanPayTopupModal from "../../../components/oceanpay/OceanPayTopupModal";
import OceanPayTransactionsModal from "../../../components/oceanpay/OceanPayTransactionsModal";
import OceanPayWithdrawModal from "../../../components/oceanpay/OceanPayWithdrawModal";

import { useAuth } from "../../../hooks/useAuth";

// Ví OceanPay của provider (giống pages/provider/ProviderWallet.jsx + OceanPayWalletPanel của web):
// số dư, nạp / rút, kích hoạt ví, ngân hàng liên kết, phiên nạp đang chờ, 3 giao dịch gần nhất, lịch sử đầy đủ.
// Ví gắn theo tài khoản đăng nhập nên provider cá nhân và tổ chức dùng chung màn này.
export default function ProviderWalletScreen() {
    const navigation = useNavigation<any>();

    const { user } = useAuth();

    const [wallet, setWallet] = useState<OceanWallet | null>(null);
    const [bankAccounts, setBankAccounts] = useState<OceanBankAccount[]>([]);
    const [recent, setRecent] = useState<OceanTransaction[]>([]);
    const [pendingTopUp, setPendingTopUp] = useState<OceanTopUp | null>(null);

    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [error, setError] = useState("");
    const [showBalance, setShowBalance] = useState(true);

    const [activationOpen, setActivationOpen] = useState(false);
    const [bankOpen, setBankOpen] = useState(false);
    const [topupOpen, setTopupOpen] = useState(false);
    const [withdrawOpen, setWithdrawOpen] = useState(false);
    const [transactionsOpen, setTransactionsOpen] = useState(false);
    const [selectedTransactionId, setSelectedTransactionId] = useState<number | null>(null);
    const [resumeTopUp, setResumeTopUp] = useState<OceanTopUp | null>(null);

    // ===== TẢI DỮ LIỆU PHỤ (chỉ khi ví ACTIVE) =====
    const loadBankAccounts = useCallback(async () => {
        try {
            const list = await getOceanPayBankAccounts();
            setBankAccounts(list);
            return list;
        } catch (caught) {
            console.error("Không thể tải tài khoản OceanPay:", caught);
            setBankAccounts([]);
            return [];
        }
    }, []);

    const loadRecent = useCallback(async () => {
        try {
            const list = await getOceanPayTransactions({ page: 0, size: 10 });
            setRecent(filterOceanPayHistory(list).slice(0, 3));
        } catch (caught) {
            console.error("Không thể tải giao dịch OceanPay:", caught);
            setRecent([]);
        }
    }, []);

    const loadPending = useCallback(async () => {
        try {
            setPendingTopUp(await getPendingOceanPayTopUp());
        } catch (caught) {
            console.error("Không thể tải phiên nạp tiền đang chờ:", caught);
            setPendingTopUp(null);
        }
    }, []);

    // ===== TẢI VÍ =====
    // silent = true: không hiện vòng tải cả màn (dùng sau nạp / rút, để modal không bị tắt).
    const loadWallet = useCallback(
        async (mode: "first" | "refresh" | "silent" = "first") => {
            try {
                if (mode === "first") setLoading(true);
                if (mode === "refresh") setRefreshing(true);
                setError("");

                const data = await getMyOceanWallet();
                setWallet(data);

                if (data?.status === "ACTIVE") {
                    await Promise.all([loadBankAccounts(), loadRecent(), loadPending()]);
                } else {
                    setBankAccounts([]);
                    setRecent([]);
                    setPendingTopUp(null);
                }
            } catch (caught) {
                if (mode !== "silent") {
                    setWallet(null);
                    setError(getOceanPayErrorMessage(caught, "Không thể tải thông tin OceanPay."));
                }
            } finally {
                setLoading(false);
                setRefreshing(false);
            }
        },
        [loadBankAccounts, loadRecent, loadPending],
    );

    useEffect(() => {
        void loadWallet("first");
    }, [loadWallet]);

    const activated = wallet?.status === "ACTIVE";
    const locked = wallet?.status === "LOCKED";
    const balance = Number(wallet?.balance || 0);

    const mainBankAccount = bankAccounts.find((item) => item.active !== false) || bankAccounts[0] || null;

    // ===== NÚT =====
    const handleTopup = () => {
        if (!activated) return setActivationOpen(true);
        setResumeTopUp(null);
        setTopupOpen(true);
    };

    const handleWithdraw = () => {
        if (!activated) return setActivationOpen(true);
        if (bankAccounts.length === 0) return setBankOpen(true);
        setWithdrawOpen(true);
    };

    const handleManageBank = () => {
        if (!activated) return setActivationOpen(true);
        setBankOpen(true);
    };

    const openTransactions = (transactionId: number | null) => {
        setSelectedTransactionId(transactionId);
        setTransactionsOpen(true);
    };

    return (
        <ProviderLayout>
            <ProviderHeader />

            <ScrollView
                className="flex-1 bg-[#F5EFEB]"
                showsVerticalScrollIndicator={false}
                contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 16, paddingBottom: 32 }}
                refreshControl={
                    <RefreshControl
                        refreshing={refreshing}
                        onRefresh={() => void loadWallet("refresh")}
                        tintColor={OP_COLORS.primary}
                    />
                }
            >
                {/* TIÊU ĐỀ */}
                <View className="mb-4 flex-row items-center gap-3">
                    <Pressable
                        onPress={() => navigation.goBack()}
                        className="h-10 w-10 items-center justify-center rounded-xl border border-[#D9E6F2] bg-white"
                    >
                        <ArrowLeft size={20} color={OP_COLORS.primary} />
                    </Pressable>

                    <View className="flex-1">
                        <Text className="text-[19px] font-semibold text-[#2F416D]">Ví OceanPay</Text>
                        <Text className="mt-1 text-[11px] text-[#475569]">Nhận tiền đơn online, rút về ngân hàng</Text>
                    </View>

                    <Pressable
                        onPress={() => void loadWallet("refresh")}
                        disabled={loading || refreshing}
                        className="h-10 w-10 items-center justify-center rounded-xl border border-[#D9E6F2] bg-white"
                        style={{ opacity: loading || refreshing ? 0.5 : 1 }}
                    >
                        <RefreshCw size={18} color={OP_COLORS.secondary} />
                    </Pressable>
                </View>

                <Text className="mb-3 text-[11px] leading-4 text-[#475569]">
                    Nhận tiền từ các đơn online và rút về tài khoản ngân hàng. Phí sàn của đơn tiền mặt cũng được trừ
                    vào ví này.
                </Text>

                {loading ? (
                    <View className="items-center rounded-2xl border border-[#D9E6F2] bg-white py-16">
                        <ActivityIndicator color={OP_COLORS.primary} />
                        <Text className="mt-3 text-[11px] text-[#475569]">Đang tải OceanPay...</Text>
                    </View>
                ) : error && !wallet ? (
                    <View className="items-center rounded-2xl border border-rose-200 bg-white px-5 py-10">
                        <AlertCircle size={22} color={OP_COLORS.danger} />
                        <Text className="mt-2 text-center text-[12px] text-rose-600">{error}</Text>
                        <Pressable
                            onPress={() => void loadWallet("first")}
                            className="mt-4 flex-row items-center gap-2 rounded-xl bg-[#2F416D] px-4 py-2.5"
                        >
                            <RefreshW />
                            <Text className="text-[12px] font-bold text-white">Thử lại</Text>
                        </Pressable>
                    </View>
                ) : locked ? (
                    /* VÍ BỊ KHÓA */
                    <View className="items-center rounded-2xl border border-[#D9E6F2] bg-white px-5 py-10">
                        <View className="h-12 w-12 items-center justify-center rounded-2xl bg-[#FFF1F2]">
                            <ShieldCheck size={22} color={OP_COLORS.danger} />
                        </View>
                        <Text className="mt-3 text-[15px] font-bold text-[#2F416D]">OceanPay đang tạm khóa</Text>
                        <Text className="mt-1 text-center text-[11px] text-[#475569]">
                            {wallet?.lockReason || "Các chức năng tài chính hiện tạm thời không khả dụng."}
                        </Text>
                    </View>
                ) : (
                    <>
                        {/* Số dư và thao tác tài chính */}
                        <View className="overflow-hidden rounded-2xl border border-[#2F416D] bg-[#2F416D]">
                            <View className="px-5 pb-4 pt-4">
                                <View className="flex-row items-center gap-2.5">
                                    <View className="h-9 w-9 items-center justify-center rounded-xl bg-white/10">
                                        <WalletCards size={18} color="#DCE7F5" />
                                    </View>
                                    <Text className="flex-1 text-[12px] font-medium text-[#DCE7F5]">
                                        Số dư tài khoản Ocean
                                    </Text>
                                    <Pressable
                                        onPress={() => setShowBalance((current) => !current)}
                                        className="h-9 w-9 items-center justify-center rounded-lg border border-white/20 bg-white/10 active:bg-white/20"
                                        accessibilityLabel={showBalance ? "Ẩn số dư" : "Hiện số dư"}
                                    >
                                        {showBalance ? (
                                            <Eye size={17} color="#FFFFFF" />
                                        ) : (
                                            <EyeOff size={17} color="#FFFFFF" />
                                        )}
                                    </Pressable>
                                </View>

                                <Text
                                    className="mt-3 text-[30px] font-bold"
                                    numberOfLines={1}
                                    adjustsFontSizeToFit
                                    style={{ color: showBalance && balance < 0 ? "#FDA4AF" : "#FFFFFF" }}
                                >
                                    {showBalance ? formatVnd(balance) : "••••••••đ"}
                                </Text>
                            </View>

                            <View className="flex-row gap-2.5 border-t border-white/15 px-5 py-3">
                                <Pressable
                                    onPress={handleTopup}
                                    className="flex-1 flex-row items-center justify-center gap-2 rounded-xl border border-white bg-white py-3 active:opacity-70"
                                >
                                    <ArrowDownLeft size={17} color="#2F416D" />
                                    <Text className="text-[12px] font-semibold text-[#2F416D]">Nạp tiền</Text>
                                </Pressable>

                                <Pressable
                                    onPress={handleWithdraw}
                                    className="flex-1 flex-row items-center justify-center gap-2 rounded-xl border border-white/35 bg-white/10 py-3 active:opacity-70"
                                >
                                    <ArrowUpRight size={17} color="#FFFFFF" />
                                    <Text className="text-[12px] font-semibold text-white">Rút tiền</Text>
                                </Pressable>
                            </View>
                        </View>

                        {/* NỢ PHÍ SÀN */}
                        {balance < 0 && (
                            <View className="mt-3 flex-row gap-2 rounded-xl border border-[#EDD5D9] bg-[#FFF9F9] p-3">
                                <Info size={15} color={OP_COLORS.danger} />
                                <Text className="flex-1 text-[11px] leading-4 text-rose-700">
                                    Bạn đang nợ phí sàn của đơn tiền mặt. Khoản này sẽ được bù từ các đơn online tiếp
                                    theo, hoặc bạn có thể nạp tiền để bù.
                                </Text>
                            </View>
                        )}

                        {/* CHƯA KÍCH HOẠT */}
                        {!activated && (
                            <View className="mt-3 rounded-2xl border border-[#EADCC3] bg-white p-4">
                                <View className="flex-row gap-3">
                                    <View className="h-10 w-10 items-center justify-center rounded-xl bg-[#FFF1D6]">
                                        <ShieldCheck size={18} color="#B45309" />
                                    </View>

                                    <View className="flex-1">
                                        <View className="flex-row flex-wrap items-center gap-2">
                                            <Text className="text-[13px] font-bold text-[#2F416D]">Kích hoạt OceanPay</Text>
                                            <Text className="rounded-full bg-[#FFF1D6] px-2 py-0.5 text-[9px] font-bold text-[#B45309]">
                                                Chưa kích hoạt
                                            </Text>
                                        </View>

                                        <Text className="mt-1 text-[11px] leading-4 text-[#475569]">
                                            Xác minh email, CCCD và tạo mã PIN để nạp, rút tiền. Tiền đơn online vẫn
                                            được cộng vào ví khi chưa kích hoạt.
                                        </Text>
                                    </View>
                                </View>

                                <Pressable
                                    onPress={() => setActivationOpen(true)}
                                    className="mt-3 flex-row items-center justify-center gap-1.5 rounded-xl bg-[#2F416D] py-3"
                                >
                                    <Text className="text-[12px] font-bold text-white">Kích hoạt ngay</Text>
                                    <ArrowRight size={14} color="#FFFFFF" />
                                </Pressable>
                            </View>
                        )}

                        {/* NGÂN HÀNG LIÊN KẾT */}
                        {activated && (
                            <Pressable
                                onPress={handleManageBank}
                                className="mt-3 flex-row items-center gap-3 rounded-2xl border border-[#D9E6F2] bg-white p-4"
                            >
                                <View className="h-10 w-10 items-center justify-center rounded-xl bg-[#EEF3F6]">
                                    <Landmark size={18} color={OP_COLORS.secondary} />
                                </View>

                                <View className="flex-1">
                                    {mainBankAccount ? (
                                        <>
                                            <View className="flex-row flex-wrap items-center gap-2">
                                                <Text className="text-[13px] font-bold text-[#2F416D]">
                                                    {getBankName(mainBankAccount)}
                                                </Text>
                                                <Text className="rounded-full bg-[#EEF3F6] px-2 py-0.5 text-[9px] font-bold text-[#475569]">
                                                    {bankAccounts.length} tài khoản
                                                </Text>
                                            </View>
                                            <Text className="mt-0.5 text-[11px] text-[#475569]">
                                                {maskAccountNumber(mainBankAccount.accountNumber)}
                                            </Text>
                                            {!!mainBankAccount.accountHolderName && (
                                                <Text className="mt-0.5 text-[10px] text-[#64748B]">
                                                    {mainBankAccount.accountHolderName}
                                                </Text>
                                            )}
                                        </>
                                    ) : (
                                        <>
                                            <Text className="text-[13px] font-bold text-[#2F416D]">Tài khoản ngân hàng</Text>
                                            <Text className="mt-0.5 text-[11px] text-[#64748B]">
                                                Chưa liên kết tài khoản ngân hàng.
                                            </Text>
                                        </>
                                    )}
                                </View>

                                <View className="flex-row items-center gap-1">
                                    <Text className="text-[11px] font-bold text-[#475569]">
                                        {mainBankAccount ? "Quản lý" : "Liên kết"}
                                    </Text>
                                    {mainBankAccount ? (
                                        <ArrowRight size={13} color={OP_COLORS.secondary} />
                                    ) : (
                                        <Plus size={13} color={OP_COLORS.secondary} />
                                    )}
                                </View>
                            </Pressable>
                        )}

                        {/* PHIÊN NẠP ĐANG CHỜ */}
                        {activated && pendingTopUp && (
                            <PendingTopUpCard
                                transaction={pendingTopUp}
                                onOpen={() => {
                                    setResumeTopUp(pendingTopUp);
                                    setTopupOpen(true);
                                }}
                                onExpired={() => void loadPending()}
                            />
                        )}

                        {/* GIAO DỊCH GẦN ĐÂY */}
                        <View className="mt-3 rounded-2xl border border-[#D9E6F2] bg-white p-4">
                            <View className="mb-2 flex-row items-center justify-between border-b border-[#E7EDF4] pb-3">
                                <View className="flex-1">
                                    <Text className="text-[14px] font-bold text-[#2F416D]">Giao dịch gần đây</Text>
                                    <Text className="mt-0.5 text-[10px] text-[#64748B]">
                                        Các giao dịch OceanPay gần nhất.
                                    </Text>
                                </View>

                                <Pressable
                                    onPress={() => openTransactions(null)}
                                    className="flex-row items-center gap-1 rounded-lg bg-[#F0F4F9] px-2.5 py-2 active:opacity-70"
                                >
                                    <Text className="text-[11px] font-semibold text-[#2F416D]">Xem tất cả</Text>
                                    <ArrowRight size={13} color={OP_COLORS.secondary} />
                                </Pressable>
                            </View>

                            {recent.length > 0 ? (
                                recent.map((item) => (
                                    <TransactionRow
                                        key={item.transactionId}
                                        item={item}
                                        onPress={() => openTransactions(item.transactionId)}
                                    />
                                ))
                            ) : (
                                <Text className="py-6 text-center text-[11px] text-[#64748B]">
                                    {activated
                                        ? "Chưa có giao dịch hoàn tất hoặc thất bại."
                                        : "Kích hoạt ví để xem giao dịch."}
                                </Text>
                            )}
                        </View>
                    </>
                )}
            </ScrollView>

            {/* MODAL */}
            <OceanPayActivationModal
                visible={activationOpen}
                email={user?.email}
                defaultFullName={wallet?.fullName || user?.fullName}
                onClose={() => setActivationOpen(false)}
                onActivated={async () => {
                    setActivationOpen(false);
                    await loadWallet("first");
                }}
            />

            <OceanPayBankModal
                visible={bankOpen}
                onClose={() => {
                    setBankOpen(false);
                    void loadBankAccounts();
                }}
                onChanged={(list) => setBankAccounts(list)}
            />

            <OceanPayTopupModal
                visible={topupOpen}
                resumeTransaction={resumeTopUp}
                onClose={() => {
                    setTopupOpen(false);
                    setResumeTopUp(null);
                    void loadPending();
                }}
                onSuccess={async () => {
                    setPendingTopUp(null);
                    await loadWallet("silent");
                }}
                onManageBank={() => {
                    setTopupOpen(false);
                    setResumeTopUp(null);
                    setBankOpen(true);
                }}
            />

            <OceanPayWithdrawModal
                visible={withdrawOpen}
                balance={balance}
                bankAccounts={bankAccounts}
                onClose={() => setWithdrawOpen(false)}
                onDone={() => void loadWallet("silent")}
            />

            <OceanPayTransactionsModal
                visible={transactionsOpen}
                initialTransactionId={selectedTransactionId}
                onClose={() => {
                    setTransactionsOpen(false);
                    setSelectedTransactionId(null);
                }}
            />
        </ProviderLayout>
    );
}

function RefreshW() {
    return <RefreshCw size={14} color="#FFFFFF" />;
}

// Phiên nạp QR đang chờ, đếm ngược tới lúc hết hạn (giống OceanPayPendingTopUpSection của web).
function PendingTopUpCard({
    transaction,
    onOpen,
    onExpired,
}: {
    transaction: OceanTopUp;
    onOpen: () => void;
    onExpired: () => void;
}) {
    const [seconds, setSeconds] = useState(getRemainingSeconds(transaction.expiresAt));

    useEffect(() => {
        let handled = false;

        const update = () => {
            const value = getRemainingSeconds(transaction.expiresAt);
            setSeconds(value);

            if (value <= 0 && !handled) {
                handled = true;
                onExpired();
            }
        };

        update();
        const timer = setInterval(update, 1000);

        return () => clearInterval(timer);
    }, [transaction.expiresAt, onExpired]);

    return (
        <View className="mt-3 rounded-2xl border border-[#EADCC3] bg-white p-4">
            <View className="flex-row items-center gap-3">
                <View className="h-10 w-10 items-center justify-center rounded-xl bg-[#FFF1D6]">
                    <Clock3 size={17} color="#B45309" />
                </View>

                <View className="flex-1">
                    <Text className="text-[13px] font-bold text-[#2F416D]">Nạp tiền đang chờ</Text>
                    <Text className="mt-0.5 text-[10px] text-[#64748B]">{transaction.referenceCode || "--"}</Text>
                    <Text className="mt-1 text-[15px] font-bold text-[#2F416D]">{formatVnd(transaction.amount)}</Text>
                </View>

                <View className="items-end rounded-lg bg-[#FFF5E5] px-3 py-2">
                    <Text className="text-[10px] text-[#92631F]">Còn lại</Text>
                    <Text className="text-[15px] font-bold text-[#B45309]">{formatCountdown(seconds)}</Text>
                </View>
            </View>

            <Pressable
                onPress={onOpen}
                className="mt-3 flex-row items-center justify-center gap-2 rounded-xl border border-[#EADCC3] bg-[#FFFBF4] py-2.5 active:opacity-70"
            >
                <QrCode size={14} color={OP_COLORS.primary} />
                <Text className="text-[12px] font-bold text-[#2F416D]">Xem lại giao dịch</Text>
            </Pressable>
        </View>
    );
}
