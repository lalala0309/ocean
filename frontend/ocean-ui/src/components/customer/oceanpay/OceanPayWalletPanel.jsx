import {
    Loader2,
    RefreshCcw,
} from "lucide-react";

import {
    useCallback,
    useEffect,
    useState,
} from "react";

import OceanPayActivationModal from "./OceanPayActivationModal";
import OceanPayBankModal from "./OceanPayBankModal";
import OceanPayTopupModal from "./OceanPayTopupModal";
import OceanPayWithdrawModal from "./OceanPayWithdrawModal";
import OceanPayTransactionsModal from "./OceanPayTransactionsModal";

import OceanPayBalanceCard from "./OceanPayBalanceCard";
import OceanPayBankAccountSection from "./OceanPayBankAccountSection";
import OceanPayPendingTopUpSection from "./OceanPayPendingTopUpSection";
import OceanPayRecentTransactions from "./OceanPayRecentTransactions";

import {
    OceanPayLockedWallet,
    OceanPayNotActivated,
} from "./OceanPayWalletStateCards";

import {
    filterOceanPayHistoryTransactions,
    getMyOceanWallet,
    getOceanPayBankAccounts,
    getOceanPayErrorMessage,
    getOceanPayToken,
    getOceanPayTransactions,
    getPendingOceanPayTopUp,
    normalizeOceanPayBankAccounts,
    normalizeOceanPayTransactions,
} from "../../../api/OceanPayApi";


export default function OceanPayWalletPanel({
    userData,
    token: tokenProp,
    containerClassName,
}) {
    /*
     * =========================================================
     * TOKEN
     * =========================================================
     */

    const token =
        tokenProp ||
        getOceanPayToken();


    /*
     * =========================================================
     * WALLET STATE
     * =========================================================
     */

    const [
        wallet,
        setWallet,
    ] = useState(null);

    const [
        bankAccounts,
        setBankAccounts,
    ] = useState([]);

    const [
        recentTransactions,
        setRecentTransactions,
    ] = useState([]);

    const [
        pendingTopUp,
        setPendingTopUp,
    ] = useState(null);

    const [
        loading,
        setLoading,
    ] = useState(true);

    const [
        error,
        setError,
    ] = useState("");

    const [
        showBalance,
        setShowBalance,
    ] = useState(true);


    /*
     * =========================================================
     * MODAL STATE
     * =========================================================
     */

    const [
        activationOpen,
        setActivationOpen,
    ] = useState(false);

    const [
        bankManagerOpen,
        setBankManagerOpen,
    ] = useState(false);

    const [
        topupOpen,
        setTopupOpen,
    ] = useState(false);

    const [
        withdrawOpen,
        setWithdrawOpen,
    ] = useState(false);

    const [
        transactionsOpen,
        setTransactionsOpen,
    ] = useState(false);

    const [
        selectedTransactionId,
        setSelectedTransactionId,
    ] = useState(null);


    /*
     * Transaction PENDING muốn mở lại.
     *
     * null:
     * -> mở luồng nạp mới.
     *
     * có object:
     * -> mở lại giao dịch PENDING cũ.
     */

    const [
        resumeTopUp,
        setResumeTopUp,
    ] = useState(null);


    /*
     * =========================================================
     * LOAD BANK ACCOUNTS
     * =========================================================
     */

    const loadBankAccounts =
        useCallback(
            async () => {
                if (
                    !token
                ) {
                    setBankAccounts(
                        []
                    );

                    return [];
                }

                try {
                    const data =
                        await getOceanPayBankAccounts(
                            token
                        );

                    const list =
                        normalizeOceanPayBankAccounts(
                            data
                        );

                    setBankAccounts(
                        list
                    );

                    return list;
                } catch (
                    err
                ) {
                    console.error(
                        "Không thể tải tài khoản OceanPay:",
                        err
                    );

                    setBankAccounts(
                        []
                    );

                    return [];
                }
            },
            [
                token,
            ]
        );


    /*
     * =========================================================
     * LOAD RECENT TRANSACTIONS
     * =========================================================
     */

    const loadRecentTransactions =
        useCallback(
            async () => {
                if (
                    !token
                ) {
                    setRecentTransactions(
                        []
                    );

                    return [];
                }

                try {
                    const data =
                        await getOceanPayTransactions(
                            {
                                page: 0,
                                size: 10,
                                token,
                            }
                        );

                    const list =
                        normalizeOceanPayTransactions(
                            data
                        );

                    /*
                     * History chính chỉ:
                     *
                     * SUCCESS
                     * FAILED
                     */
                    const history =
                        filterOceanPayHistoryTransactions(
                            list
                        );

                    const recent =
                        history.slice(
                            0,
                            3
                        );

                    setRecentTransactions(
                        recent
                    );

                    return recent;
                } catch (
                    err
                ) {
                    console.error(
                        "Không thể tải giao dịch OceanPay:",
                        err
                    );

                    setRecentTransactions(
                        []
                    );

                    return [];
                }
            },
            [
                token,
            ]
        );


    /*
     * =========================================================
     * LOAD PENDING TOP UP
     * =========================================================
     */

    const loadPendingTopUp =
        useCallback(
            async () => {
                if (
                    !token
                ) {
                    setPendingTopUp(
                        null
                    );

                    return null;
                }

                try {
                    const result =
                        await getPendingOceanPayTopUp(
                            token
                        );

                    setPendingTopUp(
                        result ||
                        null
                    );

                    return (
                        result ||
                        null
                    );
                } catch (
                    err
                ) {
                    console.error(
                        "Không thể tải phiên nạp tiền đang chờ:",
                        err
                    );

                    setPendingTopUp(
                        null
                    );

                    return null;
                }
            },
            [
                token,
            ]
        );


    /*
     * =========================================================
     * LOAD WALLET
     * =========================================================
     *
     * Chỉ dùng khi:
     *
     * - lần đầu mở trang
     * - kích hoạt ví
     * - reload toàn bộ dữ liệu
     *
     * KHÔNG dùng khi top-up SUCCESS,
     * vì hàm này setLoading(true) sẽ làm modal bị unmount.
     * =========================================================
     */

    const loadWallet =
        useCallback(
            async () => {
                if (
                    !token
                ) {
                    setWallet(
                        null
                    );

                    setBankAccounts(
                        []
                    );

                    setRecentTransactions(
                        []
                    );

                    setPendingTopUp(
                        null
                    );

                    setLoading(
                        false
                    );

                    setError(
                        "Không tìm thấy phiên đăng nhập."
                    );

                    return;
                }

                try {
                    setLoading(
                        true
                    );

                    setError("");

                    const data =
                        await getMyOceanWallet(
                            token
                        );

                    setWallet(
                        data
                    );

                    if (
                        data?.status ===
                        "ACTIVE"
                    ) {
                        await Promise.all([
                            loadBankAccounts(),
                            loadRecentTransactions(),
                            loadPendingTopUp(),
                        ]);
                    } else {
                        setBankAccounts(
                            []
                        );

                        setRecentTransactions(
                            []
                        );

                        setPendingTopUp(
                            null
                        );
                    }
                } catch (
                    err
                ) {
                    console.error(
                        "Không thể tải OceanPay:",
                        err
                    );

                    setWallet(
                        null
                    );

                    setBankAccounts(
                        []
                    );

                    setRecentTransactions(
                        []
                    );

                    setPendingTopUp(
                        null
                    );

                    setError(
                        getOceanPayErrorMessage(
                            err,
                            "Không thể tải thông tin OceanPay."
                        )
                    );
                } finally {
                    setLoading(
                        false
                    );
                }
            },
            [
                token,
                loadBankAccounts,
                loadRecentTransactions,
                loadPendingTopUp,
            ]
        );


    /*
     * =========================================================
     * REFRESH SAU KHI TOP UP THÀNH CÔNG
     * =========================================================
     *
     * CỰC KỲ QUAN TRỌNG:
     *
     * Hàm này KHÔNG setLoading(true).
     *
     * Vì nếu setLoading(true):
     *
     * OceanPayWalletPanel
     * -> return loading screen
     * -> OceanPayTopupModal bị unmount
     * -> màn hình SUCCESS biến mất.
     *
     * Hàm này chỉ cập nhật âm thầm:
     *
     * - balance
     * - bank accounts
     * - recent transactions
     * - clear pending
     *
     * Modal vẫn giữ nguyên.
     * =========================================================
     */

    const refreshWalletAfterTopUp =
        useCallback(
            async () => {
                if (
                    !token
                ) {
                    return;
                }

                try {
                    /*
                     * Không setLoading(true)
                     */
                    const data =
                        await getMyOceanWallet(
                            token
                        );

                    setWallet(
                        data
                    );

                    /*
                     * Transaction vừa SUCCESS
                     * nên không còn pending.
                     */
                    setPendingTopUp(
                        null
                    );

                    /*
                     * Refresh các phần phía sau modal.
                     */
                    await Promise.all([
                        loadBankAccounts(),
                        loadRecentTransactions(),
                    ]);
                } catch (
                    err
                ) {
                    /*
                     * Không đóng modal nếu refresh phụ thất bại.
                     *
                     * Transaction đã thành công rồi,
                     * nên chỉ log lỗi.
                     */
                    console.error(
                        "Không thể làm mới OceanPay sau khi nạp tiền:",
                        err
                    );
                }
            },
            [
                token,
                loadBankAccounts,
                loadRecentTransactions,
            ]
        );


    /*
     * =========================================================
     * FIRST LOAD
     * =========================================================
     */

    useEffect(() => {
        loadWallet();
    }, [
        loadWallet,
    ]);


    /*
     * =========================================================
     * DERIVED
     * =========================================================
     */

    const activated =
        wallet?.status ===
        "ACTIVE";

    const locked =
        wallet?.status ===
        "LOCKED";

    const mainBankAccount =
        bankAccounts.find(
            (
                account
            ) =>
                account?.active !==
                false
        ) ||
        bankAccounts[0] ||
        null;


    /*
     * =========================================================
     * TOP UP
     * =========================================================
     */

    const handleTopup =
        () => {
            if (
                !activated
            ) {
                setActivationOpen(
                    true
                );

                return;
            }

            /*
             * Nạp tiền mới.
             */
            setResumeTopUp(
                null
            );

            setTopupOpen(
                true
            );
        };


    /*
     * =========================================================
     * RESUME TOP UP
     * =========================================================
     */

    const handleResumeTopUp =
        () => {
            if (
                !pendingTopUp
                    ?.transactionId
            ) {
                return;
            }

            setResumeTopUp(
                pendingTopUp
            );

            setTopupOpen(
                true
            );
        };


    /*
     * =========================================================
     * WITHDRAW
     * =========================================================
     */

    const handleWithdraw =
        () => {
            if (
                !activated
            ) {
                setActivationOpen(
                    true
                );

                return;
            }

            if (
                bankAccounts.length ===
                0
            ) {
                setBankManagerOpen(
                    true
                );

                return;
            }

            setWithdrawOpen(
                true
            );
        };


    /*
     * =========================================================
     * BANK
     * =========================================================
     */

    const handleManageBank =
        () => {
            if (
                !activated
            ) {
                setActivationOpen(
                    true
                );

                return;
            }

            setBankManagerOpen(
                true
            );
        };


    /*
     * =========================================================
     * TRANSACTIONS
     * =========================================================
     */

    const handleViewAllTransactions =
        () => {
            setSelectedTransactionId(
                null
            );

            setTransactionsOpen(
                true
            );
        };


    const handleOpenTransaction =
        (
            transactionId
        ) => {
            setSelectedTransactionId(
                transactionId
            );

            setTransactionsOpen(
                true
            );
        };


    const handleCloseTransactions =
        () => {
            setTransactionsOpen(
                false
            );

            setSelectedTransactionId(
                null
            );
        };


    /*
     * =========================================================
     * LOADING
     * =========================================================
     */

    if (
        loading
    ) {
        return (
            <div
                className="
                    flex
                    min-h-[260px]
                    items-center
                    justify-center
                    rounded-2xl
                    border
                    border-[#CBD9E6]/55
                    bg-white
                    shadow-[0_5px_22px_rgba(47,65,109,0.05)]
                "
            >
                <div className="text-center">

                    <Loader2
                        size={22}
                        className="
                            mx-auto
                            animate-spin
                            text-[#587C8D]
                        "
                    />

                    <p
                        className="
                            mt-3
                            text-[8.5px]
                            font-semibold
                            text-[#587C8D]/60
                        "
                    >
                        Đang tải OceanPay...
                    </p>

                </div>
            </div>
        );
    }


    /*
     * =========================================================
     * ERROR
     * =========================================================
     */

    if (
        error &&
        !wallet
    ) {
        return (
            <div
                className="
                    rounded-2xl
                    border
                    border-red-100
                    bg-white
                    px-6
                    py-8
                    text-center
                    shadow-[0_5px_22px_rgba(47,65,109,0.05)]
                "
            >
                <p
                    className="
                        text-[9px]
                        font-semibold
                        text-red-500
                    "
                >
                    {error}
                </p>


                <button
                    type="button"
                    onClick={
                        loadWallet
                    }
                    className="
                        mt-4
                        inline-flex
                        items-center
                        gap-1.5
                        rounded-xl
                        bg-[#2F416D]
                        px-4
                        py-2.5
                        text-[8.5px]
                        font-bold
                        text-white
                        transition
                        hover:bg-[#25365B]
                    "
                >
                    <RefreshCcw
                        size={12}
                    />

                    Thử lại
                </button>

            </div>
        );
    }


    /*
     * =========================================================
     * RENDER
     * =========================================================
     */

    return (
        <>
            <div
                className={
                    containerClassName ||
                    `
                    animate-fadeIn
                    rounded-2xl
                    border
                    border-[#CBD9E6]/55
                    bg-white
                    p-4
                    shadow-[0_5px_22px_rgba(47,65,109,0.05)]
                    md:p-5
                    `
                }
            >
                {!locked ? (
                    <>
                        <OceanPayBalanceCard
                            balance={
                                Number(
                                    wallet
                                        ?.balance ||
                                    0
                                )
                            }
                            showBalance={
                                showBalance
                            }
                            onToggleBalance={() =>
                                setShowBalance(
                                    (
                                        current
                                    ) =>
                                        !current
                                )
                            }
                            onTopup={
                                handleTopup
                            }
                            onWithdraw={
                                handleWithdraw
                            }
                        />


                        {!activated && (
                            <OceanPayNotActivated
                                onActivate={() =>
                                    setActivationOpen(
                                        true
                                    )
                                }
                            />
                        )}


                        {activated && (
                            <>
                                <OceanPayBankAccountSection
                                    account={
                                        mainBankAccount
                                    }
                                    count={
                                        bankAccounts.length
                                    }
                                    onManage={
                                        handleManageBank
                                    }
                                />


                                {pendingTopUp && (
                                    <OceanPayPendingTopUpSection
                                        transaction={
                                            pendingTopUp
                                        }
                                        onOpen={
                                            handleResumeTopUp
                                        }
                                        onExpired={
                                            loadPendingTopUp
                                        }
                                    />
                                )}
                            </>
                        )}


                        <OceanPayRecentTransactions
                            transactions={
                                recentTransactions
                            }
                            onTransactionClick={
                                handleOpenTransaction
                            }
                            onViewAll={
                                handleViewAllTransactions
                            }
                        />

                    </>
                ) : (
                    <OceanPayLockedWallet
                        reason={
                            wallet
                                ?.lockReason
                        }
                    />
                )}
            </div>


            {/* =====================================================
                ACTIVATION
            ====================================================== */}

            <OceanPayActivationModal
                open={
                    activationOpen
                }
                token={
                    token
                }
                userData={
                    userData
                }
                onClose={() =>
                    setActivationOpen(
                        false
                    )
                }
                onActivated={
                    async () => {
                        setActivationOpen(
                            false
                        );

                        await loadWallet();
                    }
                }
            />


            {/* =====================================================
                BANK
            ====================================================== */}

            <OceanPayBankModal
                open={
                    bankManagerOpen
                }
                token={
                    token
                }
                onClose={
                    async () => {
                        setBankManagerOpen(
                            false
                        );

                        await loadBankAccounts();
                    }
                }
                onChanged={(
                    list
                ) => {
                    setBankAccounts(
                        list
                    );
                }}
            />


            {/* =====================================================
                TOP UP
            ====================================================== */}

            <OceanPayTopupModal
                open={
                    topupOpen
                }
                token={
                    token
                }
                resumeTransaction={
                    resumeTopUp
                }

                /*
                 * =================================================
                 * USER CHỦ ĐỘNG ĐÓNG
                 * =================================================
                 *
                 * Chỉ chạy khi người dùng:
                 *
                 * - bấm X
                 * - hoặc đóng modal ở màn chưa SUCCESS
                 *
                 * SUCCESS screen đã khóa backdrop + ESC.
                 */
                onClose={
                    async () => {
                        setTopupOpen(
                            false
                        );

                        setResumeTopUp(
                            null
                        );

                        /*
                         * Nếu transaction vẫn PENDING,
                         * lấy lại để card pending hiện.
                         *
                         * Nếu vừa SUCCESS,
                         * backend sẽ trả null.
                         */
                        await loadPendingTopUp();
                    }
                }

                /*
                 * =================================================
                 * TOP UP SUCCESS
                 * =================================================
                 *
                 * TUYỆT ĐỐI KHÔNG:
                 *
                 * setTopupOpen(false)
                 * loadWallet()
                 *
                 * Vì loadWallet() bật loading=true,
                 * khiến modal bị unmount.
                 *
                 * Chỉ refresh dữ liệu âm thầm.
                 */
                onSuccess={
                    async () => {
                        await refreshWalletAfterTopUp();
                    }
                }

                onManageBank={() => {
                    setTopupOpen(
                        false
                    );

                    setResumeTopUp(
                        null
                    );

                    setBankManagerOpen(
                        true
                    );
                }}
            />


            {/* =====================================================
                WITHDRAW
            ====================================================== */}

            <OceanPayWithdrawModal
                open={
                    withdrawOpen
                }
                token={
                    token
                }
                balance={
                    Number(
                        wallet
                            ?.balance ||
                        0
                    )
                }
                bankAccounts={
                    bankAccounts
                }
                onClose={() => {
                    setWithdrawOpen(
                        false
                    );
                }}
                onDone={
                    refreshWalletAfterTopUp
                }
            />


            {/* =====================================================
                HISTORY
            ====================================================== */}

            <OceanPayTransactionsModal
                open={
                    transactionsOpen
                }
                token={
                    token
                }
                initialTransactionId={
                    selectedTransactionId
                }
                onClose={
                    handleCloseTransactions
                }
            />

        </>
    );
}