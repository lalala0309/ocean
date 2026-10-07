import {
    ArrowLeft,
    BadgeCheck,
    Check,
    ChevronRight,
    Clock3,
    Copy,
    Landmark,
    Loader2,
    Plus,
    QrCode,
    RefreshCcw,
    ShieldCheck,
    WalletCards,
} from "lucide-react";

import {
    useCallback,
    useEffect,
    useMemo,
    useRef,
    useState,
} from "react";

import OceanPayModal from "./OceanPayModal";

import {
    createOceanPayTopUp,
    getOceanPayBankAccounts,
    getOceanPayErrorMessage,
    getOceanPayTopUpStatus,
    normalizeOceanPayBankAccounts,
} from "../../../api/OceanPayApi";

/*
 * =========================================================
 * CONFIG
 * =========================================================
 */

const QUICK_AMOUNTS = [
    100000,
    200000,
    500000,
    1000000,
];

const POLL_INTERVAL_MS =
    3000;

/*
 * =========================================================
 * FORMAT CURRENCY
 * =========================================================
 */

const formatCurrency = (
    value
) => {
    return new Intl.NumberFormat(
        "vi-VN",
        {
            style: "currency",
            currency: "VND",
            maximumFractionDigits: 0,
        }
    ).format(
        Number(
            value || 0
        )
    );
};

/*
 * =========================================================
 * FORMAT COUNTDOWN
 * =========================================================
 */

const formatCountdown = (
    seconds
) => {
    const safe =
        Math.max(
            0,
            Number(
                seconds || 0
            )
        );

    const minutes =
        Math.floor(
            safe / 60
        );

    const remainSeconds =
        safe % 60;

    return `${String(
        minutes
    ).padStart(
        2,
        "0"
    )}:${String(
        remainSeconds
    ).padStart(
        2,
        "0"
    )}`;
};

/*
 * =========================================================
 * CALCULATE REMAINING TIME
 * =========================================================
 */

const calculateRemainingSeconds = (
    expiresAt
) => {
    if (
        !expiresAt
    ) {
        return 0;
    }

    const target =
        new Date(
            expiresAt
        ).getTime();

    if (
        Number.isNaN(
            target
        )
    ) {
        return 0;
    }

    return Math.max(
        0,
        Math.ceil(
            (
                target -
                Date.now()
            ) /
                1000
        )
    );
};

/*
 * =========================================================
 * BANK HELPERS
 * =========================================================
 */

const getBankAccountId = (
    account
) => {
    return (
        account?.bankAccountId ||
        account?.bank_account_id ||
        account?.id ||
        null
    );
};

const getBankName = (
    account
) => {
    return (
        account?.bankName ||
        account?.bank_name ||
        account?.bankCode ||
        account?.bank_code ||
        "Ngân hàng"
    );
};

const getBankCode = (
    account
) => {
    return (
        account?.bankCode ||
        account?.bank_code ||
        ""
    );
};

const getAccountNumber = (
    account
) => {
    return (
        account?.accountNumber ||
        account?.account_number ||
        ""
    );
};

const getAccountHolderName = (
    account
) => {
    return (
        account?.accountHolderName ||
        account?.account_holder_name ||
        ""
    );
};

const maskAccountNumber = (
    value
) => {
    if (
        !value
    ) {
        return "--";
    }

    const text =
        String(
            value
        );

    if (
        text.length <=
        4
    ) {
        return text;
    }

    return `•••• ${text.slice(
        -4
    )}`;
};

/*
 * =========================================================
 * STATUS
 * =========================================================
 */

const normalizeStatus = (
    value
) => {
    return String(
        value || ""
    )
        .trim()
        .toUpperCase();
};

/*
 * =========================================================
 * METHOD FROM SOURCE
 * =========================================================
 */

const resolveMethodFromSource = (
    source
) => {
    if (
        source ===
        "SEPAY_BANK"
    ) {
        return "LINKED_BANK";
    }

    return "QR";
};

/*
 * =========================================================
 * COMPONENT
 * =========================================================
 */

export default function OceanPayTopupModal({
    open,
    onClose,
    token,
    onSuccess,
    onManageBank,
    resumeTransaction = null,
}) {
    /*
     * =====================================================
     * SCREEN
     * =====================================================
     */

    const [
        screen,
        setScreen,
    ] = useState(
        "SELECT_METHOD"
    );

    /*
     * =====================================================
     * AMOUNT
     * =====================================================
     */

    const [
        amount,
        setAmount,
    ] = useState("");

    /*
     * =====================================================
     * METHOD
     * =====================================================
     */

    const [
        selectedMethod,
        setSelectedMethod,
    ] = useState("");

    /*
     * =====================================================
     * BANK
     * =====================================================
     */

    const [
        bankAccounts,
        setBankAccounts,
    ] = useState([]);

    const [
        selectedBankId,
        setSelectedBankId,
    ] = useState(null);

    /*
     * =====================================================
     * TRANSACTION
     * =====================================================
     */

    const [
        transaction,
        setTransaction,
    ] = useState(null);

    /*
     * =====================================================
     * COUNTDOWN
     * =====================================================
     */

    const [
        remainingSeconds,
        setRemainingSeconds,
    ] = useState(0);

    /*
     * =====================================================
     * UI
     * =====================================================
     */

    const [
        loading,
        setLoading,
    ] = useState(false);

    const [
        checking,
        setChecking,
    ] = useState(false);

    const [
        error,
        setError,
    ] = useState("");

    const [
        copiedField,
        setCopiedField,
    ] = useState("");

    /*
     * =====================================================
     * REFS
     * =====================================================
     */

    const pollRef =
        useRef(null);

    const checkingRef =
        useRef(false);

    const successHandledRef =
        useRef(false);

    /*
     * =====================================================
     * DERIVED AMOUNT
     * =====================================================
     */

    const numericAmount =
        Number(
            amount || 0
        );

    const amountValid =
        Number.isInteger(
            numericAmount
        ) &&
        numericAmount >=
            10000 &&
        numericAmount <=
            50000000;

    /*
     * =====================================================
     * MAIN BANK ACCOUNT
     * =====================================================
     */

    const mainBankAccount =
        useMemo(
            () => {
                return (
                    bankAccounts.find(
                        (
                            account
                        ) =>
                            account?.active !==
                            false
                    ) ||
                    bankAccounts[0] ||
                    null
                );
            },
            [
                bankAccounts,
            ]
        );

    /*
     * =====================================================
     * SELECTED BANK
     * =====================================================
     */

    const selectedBank =
        useMemo(
            () => {
                return (
                    bankAccounts.find(
                        (
                            account
                        ) =>
                            String(
                                getBankAccountId(
                                    account
                                )
                            ) ===
                            String(
                                selectedBankId
                            )
                    ) ||
                    null
                );
            },
            [
                bankAccounts,
                selectedBankId,
            ]
        );

    /*
     * =====================================================
     * STOP POLLING
     * =====================================================
     */

    const stopPolling =
        useCallback(
            () => {
                if (
                    pollRef.current
                ) {
                    clearInterval(
                        pollRef.current
                    );

                    pollRef.current =
                        null;
                }

                checkingRef.current =
                    false;
            },
            []
        );

    /*
     * =====================================================
     * LOAD BANK ACCOUNTS
     * =====================================================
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

                    setSelectedBankId(
                        null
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
                        ).filter(
                            (
                                account
                            ) =>
                                account?.active !==
                                false
                        );

                    setBankAccounts(
                        list
                    );

                    setSelectedBankId(
                        (
                            current
                        ) => {
                            if (
                                current &&
                                list.some(
                                    (
                                        account
                                    ) =>
                                        String(
                                            getBankAccountId(
                                                account
                                            )
                                        ) ===
                                        String(
                                            current
                                        )
                                )
                            ) {
                                return current;
                            }

                            return list.length >
                                0
                                ? getBankAccountId(
                                      list[0]
                                  )
                                : null;
                        }
                    );

                    return list;
                } catch (
                    err
                ) {
                    console.error(
                        "Không thể tải tài khoản ngân hàng:",
                        err
                    );

                    setBankAccounts(
                        []
                    );

                    setSelectedBankId(
                        null
                    );

                    return [];
                }
            },
            [
                token,
            ]
        );

    /*
     * =====================================================
     * OPEN
     * =====================================================
     */

    useEffect(() => {
        if (
            !open
        ) {
            stopPolling();

            return undefined;
        }

        successHandledRef.current =
            false;

        checkingRef.current =
            false;

        setError("");

        setCopiedField("");

        loadBankAccounts();

        /*
         * =================================================
         * RESUME PENDING
         * =================================================
         */

        if (
            resumeTransaction
                ?.transactionId &&
            normalizeStatus(
                resumeTransaction
                    ?.status
            ) ===
                "PENDING"
        ) {
            setTransaction(
                resumeTransaction
            );

            setAmount(
                String(
                    resumeTransaction
                        ?.amount ||
                        ""
                )
            );

            setSelectedMethod(
                resumeTransaction
                    ?.method ||
                    resolveMethodFromSource(
                        resumeTransaction
                            ?.source
                    )
            );

            if (
                resumeTransaction
                    ?.bankAccountId
            ) {
                setSelectedBankId(
                    resumeTransaction
                        .bankAccountId
                );
            }

            setScreen(
                "PAYMENT"
            );

            setRemainingSeconds(
                calculateRemainingSeconds(
                    resumeTransaction
                        ?.expiresAt
                )
            );
        } else {
            setScreen(
                "SELECT_METHOD"
            );

            setAmount("");

            setSelectedMethod("");

            setTransaction(
                null
            );

            setRemainingSeconds(
                0
            );
        }

        return () => {
            stopPolling();
        };
    }, [
        open,
        resumeTransaction,
        loadBankAccounts,
        stopPolling,
    ]);

    /*
     * =====================================================
     * CLOSE
     * =====================================================
     */

    const handleClose =
        () => {
            stopPolling();

            setError("");

            setCopiedField("");

            onClose?.();
        };

    /*
     * =====================================================
     * SUCCESS
     * =====================================================
     */

    const handleSuccess =
        useCallback(
            async (
                result
            ) => {
                stopPolling();

                setTransaction(
                    (
                        current
                    ) => ({
                        ...current,
                        ...result,
                    })
                );

                setRemainingSeconds(
                    0
                );

                setError("");

                setScreen(
                    "SUCCESS"
                );

                if (
                    !successHandledRef
                        .current
                ) {
                    successHandledRef.current =
                        true;

                    await onSuccess?.(
                        result
                    );
                }
            },
            [
                onSuccess,
                stopPolling,
            ]
        );

    /*
     * =====================================================
     * EXPIRED
     * =====================================================
     */

    const handleExpired =
        useCallback(
            (
                result
            ) => {
                stopPolling();

                setTransaction(
                    (
                        current
                    ) => ({
                        ...current,
                        ...result,
                        status:
                            "EXPIRED",
                    })
                );

                setRemainingSeconds(
                    0
                );

                setScreen(
                    "EXPIRED"
                );

                setError("");
            },
            [
                stopPolling,
            ]
        );

    /*
     * =====================================================
     * CHECK STATUS
     * =====================================================
     */

    const checkStatus =
        useCallback(
            async (
                silent = true
            ) => {
                const transactionId =
                    transaction
                        ?.transactionId;

                if (
                    !transactionId ||
                    checkingRef.current
                ) {
                    return;
                }

                try {
                    checkingRef.current =
                        true;

                    if (
                        !silent
                    ) {
                        setChecking(
                            true
                        );

                        setError("");
                    }

                    const result =
                        await getOceanPayTopUpStatus(
                            transactionId,
                            token
                        );

                    setTransaction(
                        (
                            current
                        ) => ({
                            ...current,
                            ...result,
                        })
                    );

                    const status =
                        normalizeStatus(
                            result
                                ?.status
                        );

                    if (
                        status ===
                        "SUCCESS"
                    ) {
                        await handleSuccess(
                            result
                        );

                        return;
                    }

                    if (
                        status ===
                        "EXPIRED"
                    ) {
                        handleExpired(
                            result
                        );

                        return;
                    }

                    if (
                        status ===
                        "FAILED"
                    ) {
                        stopPolling();

                        setError(
                            "Giao dịch nạp tiền không thành công."
                        );

                        return;
                    }

                    setRemainingSeconds(
                        calculateRemainingSeconds(
                            result
                                ?.expiresAt
                        )
                    );
                } catch (
                    err
                ) {
                    if (
                        !silent
                    ) {
                        setError(
                            getOceanPayErrorMessage(
                                err,
                                "Không thể kiểm tra trạng thái giao dịch."
                            )
                        );
                    }
                } finally {
                    checkingRef.current =
                        false;

                    if (
                        !silent
                    ) {
                        setChecking(
                            false
                        );
                    }
                }
            },
            [
                transaction
                    ?.transactionId,
                token,
                handleSuccess,
                handleExpired,
                stopPolling,
            ]
        );

    /*
     * =====================================================
     * POLLING
     * =====================================================
     */

    useEffect(() => {
        if (
            !open ||
            screen !==
                "PAYMENT" ||
            !transaction
                ?.transactionId ||
            normalizeStatus(
                transaction
                    ?.status
            ) !==
                "PENDING"
        ) {
            return undefined;
        }

        stopPolling();

        pollRef.current =
            setInterval(
                () => {
                    checkStatus(
                        true
                    );
                },
                POLL_INTERVAL_MS
            );

        return () => {
            stopPolling();
        };
    }, [
        open,
        screen,
        transaction
            ?.transactionId,
        transaction
            ?.status,
        checkStatus,
        stopPolling,
    ]);

    /*
     * =====================================================
     * COUNTDOWN
     * =====================================================
     */

    useEffect(() => {
        if (
            !open ||
            screen !==
                "PAYMENT" ||
            !transaction
                ?.expiresAt ||
            normalizeStatus(
                transaction
                    ?.status
            ) !==
                "PENDING"
        ) {
            return undefined;
        }

        let expiredChecked =
            false;

        const update =
            () => {
                const seconds =
                    calculateRemainingSeconds(
                        transaction
                            ?.expiresAt
                    );

                setRemainingSeconds(
                    seconds
                );

                if (
                    seconds <=
                        0 &&
                    !expiredChecked
                ) {
                    expiredChecked =
                        true;

                    checkStatus(
                        true
                    );
                }
            };

        update();

        const timer =
            setInterval(
                update,
                1000
            );

        return () => {
            clearInterval(
                timer
            );
        };
    }, [
        open,
        screen,
        transaction
            ?.expiresAt,
        transaction
            ?.status,
        checkStatus,
    ]);

    /*
     * =====================================================
     * MANAGE BANK
     * =====================================================
     */

    const handleManageLinkedBank =
        () => {
            setError("");

            onManageBank?.();
        };

    /*
     * =====================================================
     * QR
     * =====================================================
     */

    const handleSelectQr =
        () => {
            setSelectedMethod(
                "QR"
            );

            setSelectedBankId(
                null
            );

            setAmount("");

            setError("");

            setScreen(
                "AMOUNT"
            );
        };

    /*
     * =====================================================
     * STK
     * =====================================================
     */

    const handleSelectBankAccountTopUp =
        () => {
            setError("");

            if (
                !mainBankAccount
            ) {
                onManageBank?.();

                return;
            }

            setSelectedMethod(
                "LINKED_BANK"
            );

            setSelectedBankId(
                getBankAccountId(
                    mainBankAccount
                )
            );

            setAmount("");

            setScreen(
                "AMOUNT"
            );
        };

    /*
     * =====================================================
     * CREATE TOP UP
     * =====================================================
     */

    const createTopUp =
        async () => {
            setError("");

            if (
                !amountValid
            ) {
                setError(
                    "Số tiền nạp phải từ 10.000đ đến 50.000.000đ."
                );

                return;
            }

            if (
                !selectedMethod
            ) {
                setError(
                    "Vui lòng chọn phương thức nạp tiền."
                );

                return;
            }

            if (
                selectedMethod ===
                    "LINKED_BANK" &&
                !selectedBank
            ) {
                setError(
                    "Vui lòng chọn tài khoản ngân hàng."
                );

                return;
            }

            try {
                setLoading(
                    true
                );

                successHandledRef.current =
                    false;

                const result =
                    await createOceanPayTopUp(
                        {
                            amount:
                                numericAmount,

                            method:
                                selectedMethod,

                            bankAccountId:
                                selectedMethod ===
                                "LINKED_BANK"
                                    ? getBankAccountId(
                                          selectedBank
                                      )
                                    : null,

                            token,
                        }
                    );

                if (
                    !result
                        ?.transactionId
                ) {
                    throw new Error(
                        "Backend không trả về mã giao dịch."
                    );
                }

                setTransaction(
                    result
                );

                setRemainingSeconds(
                    calculateRemainingSeconds(
                        result
                            ?.expiresAt
                    )
                );

                setScreen(
                    "PAYMENT"
                );
            } catch (
                err
            ) {
                setError(
                    getOceanPayErrorMessage(
                        err,
                        "Không thể tạo yêu cầu nạp tiền."
                    )
                );
            } finally {
                setLoading(
                    false
                );
            }
        };

    /*
     * =====================================================
     * COPY
     * =====================================================
     */

    const handleCopy =
        async (
            value,
            field
        ) => {
            if (
                !value
            ) {
                return;
            }

            try {
                await navigator
                    .clipboard
                    .writeText(
                        String(
                            value
                        )
                    );

                setCopiedField(
                    field
                );

                setTimeout(
                    () => {
                        setCopiedField(
                            ""
                        );
                    },
                    1200
                );
            } catch {
                setError(
                    "Không thể sao chép nội dung."
                );
            }
        };

    /*
     * =====================================================
     * SUCCESS
     * =====================================================
     */

    if (
        screen ===
        "SUCCESS"
    ) {
        return (
            <OceanPayModal
                open={
                    open
                }
                onClose={
                    handleClose
                }
                maxWidth="max-w-lg"
                title="Nạp tiền OceanPay"
            >
                <div className="p-5 sm:p-6">
                    <div className="text-center">
                        <div
                            className="
                                mx-auto
                                flex
                                h-14
                                w-14
                                items-center
                                justify-center
                                rounded-full
                                bg-[#587C8D]/10
                                text-[#587C8D]
                            "
                        >
                            <BadgeCheck
                                size={27}
                            />
                        </div>

                        <h3
                            className="
                                mt-3
                                text-[12px]
                                font-extrabold
                                text-[#2F416D]
                            "
                        >
                            Nạp tiền thành công
                        </h3>

                        <p
                            className="
                                mt-1
                                text-[23px]
                                font-black
                                text-[#2F416D]
                            "
                        >
                            {formatCurrency(
                                transaction
                                    ?.amount
                            )}
                        </p>

                        <p
                            className="
                                mt-1
                                text-[8.5px]
                                text-[#587C8D]/60
                            "
                        >
                            Số dư OceanPay đã được cập nhật.
                        </p>
                    </div>

                    <div
                        className="
                            mt-5
                            overflow-hidden
                            rounded-2xl
                            border
                            border-[#CBD9E6]/55
                        "
                    >
                        <InfoRow
                            label="Trạng thái"
                            value="Thành công"
                        />

                        <InfoRow
                            label="Mã giao dịch"
                            value={
                                transaction
                                    ?.referenceCode ||
                                "--"
                            }
                        />

                        <InfoRow
                            label="Số tiền"
                            value={formatCurrency(
                                transaction
                                    ?.amount
                            )}
                        />
                    </div>

                    <button
                        type="button"
                        onClick={
                            handleClose
                        }
                        className={
                            primaryButtonClass
                        }
                    >
                        Hoàn tất
                    </button>
                </div>
            </OceanPayModal>
        );
    }

    /*
     * =====================================================
     * EXPIRED
     * =====================================================
     */

    if (
        screen ===
        "EXPIRED"
    ) {
        return (
            <OceanPayModal
                open={
                    open
                }
                onClose={
                    handleClose
                }
                maxWidth="max-w-lg"
                title="Phiên nạp tiền đã hết hạn"
            >
                <div className="p-5 sm:p-6">
                    <div className="text-center">
                        <div
                            className="
                                mx-auto
                                flex
                                h-14
                                w-14
                                items-center
                                justify-center
                                rounded-full
                                bg-amber-50
                                text-amber-600
                            "
                        >
                            <Clock3
                                size={25}
                            />
                        </div>

                        <h3
                            className="
                                mt-3
                                text-[12px]
                                font-extrabold
                                text-[#2F416D]
                            "
                        >
                            Phiên nạp tiền đã hết hạn
                        </h3>

                        <p
                            className="
                                mx-auto
                                mt-1
                                max-w-sm
                                text-[8.5px]
                                leading-5
                                text-[#587C8D]/60
                            "
                        >
                            Phiên giao dịch này không còn ở trạng thái chờ.
                        </p>
                    </div>

                    <div
                        className="
                            mt-5
                            overflow-hidden
                            rounded-2xl
                            border
                            border-[#CBD9E6]/55
                        "
                    >
                        <InfoRow
                            label="Số tiền"
                            value={formatCurrency(
                                transaction
                                    ?.amount
                            )}
                        />

                        <InfoRow
                            label="Mã giao dịch"
                            value={
                                transaction
                                    ?.referenceCode ||
                                "--"
                            }
                        />
                    </div>

                    <button
                        type="button"
                        onClick={() => {
                            setTransaction(
                                null
                            );

                            setAmount("");

                            setSelectedMethod("");

                            setError("");

                            setRemainingSeconds(
                                0
                            );

                            setScreen(
                                "SELECT_METHOD"
                            );
                        }}
                        className={
                            primaryButtonClass
                        }
                    >
                        Tạo giao dịch mới
                    </button>
                </div>
            </OceanPayModal>
        );
    }

    /*
     * =====================================================
     * PAYMENT
     * =====================================================
     */

    if (
        screen ===
        "PAYMENT"
    ) {
        const qrMethod =
            transaction
                ?.method ===
                "QR" ||
            transaction
                ?.source ===
                "QR_TRANSFER";

        return (
            <OceanPayModal
                open={
                    open
                }
                onClose={
                    handleClose
                }
                maxWidth="max-w-lg"
                title="Nạp tiền OceanPay"
            >
                <div className="p-5 sm:p-6">
                    <BackButton
                        onClick={() => {
                            stopPolling();

                            setTransaction(
                                null
                            );

                            setRemainingSeconds(
                                0
                            );

                            setError("");

                            setScreen(
                                "SELECT_METHOD"
                            );
                        }}
                    />

                    <div
                        className="
                            mt-4
                            rounded-2xl
                            bg-[#F6F9FC]
                            px-5
                            py-4
                            text-center
                        "
                    >
                        <p
                            className="
                                text-[8.5px]
                                font-semibold
                                text-[#587C8D]/55
                            "
                        >
                            Số tiền cần nạp
                        </p>

                        <p
                            className="
                                mt-1
                                text-[23px]
                                font-black
                                text-[#2F416D]
                            "
                        >
                            {formatCurrency(
                                transaction
                                    ?.amount
                            )}
                        </p>

                        <div
                            className="
                                mt-2
                                flex
                                flex-wrap
                                items-center
                                justify-center
                                gap-2
                            "
                        >
                            <span
                                className="
                                    inline-flex
                                    items-center
                                    gap-1.5
                                    rounded-full
                                    bg-amber-50
                                    px-2.5
                                    py-1
                                    text-[7.5px]
                                    font-bold
                                    text-amber-600
                                "
                            >
                                <Loader2
                                    size={10}
                                    className="animate-spin"
                                />

                                Đang chờ thanh toán
                            </span>

                            {transaction
                                ?.expiresAt && (
                                <span
                                    className="
                                        inline-flex
                                        items-center
                                        gap-1
                                        rounded-full
                                        bg-[#2F416D]/5
                                        px-2.5
                                        py-1
                                        text-[7.5px]
                                        font-extrabold
                                        text-[#2F416D]
                                    "
                                >
                                    <Clock3
                                        size={10}
                                    />

                                    {formatCountdown(
                                        remainingSeconds
                                    )}
                                </span>
                            )}
                        </div>
                    </div>

                    {qrMethod &&
                        transaction
                            ?.qrCodeUrl && (
                            <>
                                <div
                                    className="
                                        mx-auto
                                        mt-5
                                        w-fit
                                        overflow-hidden
                                        rounded-[22px]
                                        border
                                        border-[#CBD9E6]/60
                                        bg-white
                                        p-2.5
                                        shadow-[0_8px_26px_rgba(47,65,109,0.08)]
                                    "
                                >
                                    <img
                                        src={
                                            transaction
                                                .qrCodeUrl
                                        }
                                        alt="QR nạp tiền OceanPay"
                                        className="
                                            block
                                            h-auto
                                            w-[245px]
                                            max-w-full
                                            rounded-[14px]
                                        "
                                    />
                                </div>

                                <p
                                    className="
                                        mt-3
                                        text-center
                                        text-[8px]
                                        leading-4
                                        text-[#587C8D]/55
                                    "
                                >
                                    Quét bằng ứng dụng ngân hàng. Số tiền và nội dung chuyển khoản đã được điền sẵn.
                                </p>
                            </>
                        )}

                    <div
                        className="
                            mt-5
                            overflow-hidden
                            rounded-2xl
                            border
                            border-[#CBD9E6]/55
                        "
                    >
                        {qrMethod ? (
                            <>
                                <InfoRow
                                    label="Ngân hàng nhận"
                                    value={
                                        transaction
                                            ?.receiverBankName ||
                                        transaction
                                            ?.receiverBankCode ||
                                        "--"
                                    }
                                />

                                <InfoRow
                                    label="Số tài khoản"
                                    value={
                                        transaction
                                            ?.receiverAccountNumber ||
                                        "--"
                                    }
                                    copy
                                    copied={
                                        copiedField ===
                                        "ACCOUNT"
                                    }
                                    onCopy={() =>
                                        handleCopy(
                                            transaction
                                                ?.receiverAccountNumber,
                                            "ACCOUNT"
                                        )
                                    }
                                />

                                <InfoRow
                                    label="Tên tài khoản"
                                    value={
                                        transaction
                                            ?.receiverAccountName ||
                                        "--"
                                    }
                                />
                            </>
                        ) : (
                            <>
                                <InfoRow
                                    label="Ngân hàng"
                                    value={
                                        transaction
                                            ?.bankName ||
                                        transaction
                                            ?.bankCode ||
                                        "--"
                                    }
                                />

                                <InfoRow
                                    label="Số tài khoản"
                                    value={maskAccountNumber(
                                        transaction
                                            ?.accountNumber
                                    )}
                                />

                                <InfoRow
                                    label="Chủ tài khoản"
                                    value={
                                        transaction
                                            ?.accountHolderName ||
                                        "--"
                                    }
                                />
                            </>
                        )}

                        <InfoRow
                            label="Số tiền"
                            value={formatCurrency(
                                transaction
                                    ?.amount
                            )}
                        />

                        <InfoRow
                            label="Nội dung"
                            value={
                                transaction
                                    ?.transferContent ||
                                "--"
                            }
                            copy
                            copied={
                                copiedField ===
                                "CONTENT"
                            }
                            onCopy={() =>
                                handleCopy(
                                    transaction
                                        ?.transferContent,
                                    "CONTENT"
                                )
                            }
                        />
                    </div>

                    <div
                        className="
                            mt-4
                            flex
                            gap-2.5
                            rounded-xl
                            border
                            border-[#CBD9E6]/45
                            bg-[#F5EFEB]/35
                            p-3.5
                        "
                    >
                        <ShieldCheck
                            size={14}
                            className="
                                mt-0.5
                                shrink-0
                                text-[#587C8D]
                            "
                        />

                        <p
                            className="
                                text-[8.5px]
                                leading-5
                                text-[#587C8D]/75
                            "
                        >
                            Đóng cửa sổ này không hủy giao dịch. Nếu giao dịch vẫn còn thời hạn, bạn có thể mở lại sau.
                        </p>
                    </div>

                    {error && (
                        <ErrorBox>
                            {error}
                        </ErrorBox>
                    )}

                    <button
                        type="button"
                        disabled={
                            checking
                        }
                        onClick={() =>
                            checkStatus(
                                false
                            )
                        }
                        className="
                            mt-5
                            flex
                            w-full
                            items-center
                            justify-center
                            gap-2
                            rounded-xl
                            border
                            border-[#CBD9E6]
                            bg-white
                            py-3
                            text-[9px]
                            font-bold
                            text-[#587C8D]
                            transition
                            hover:bg-[#F5EFEB]/40
                            hover:text-[#2F416D]
                            disabled:cursor-not-allowed
                            disabled:opacity-50
                        "
                    >
                        {checking ? (
                            <Loader2
                                size={13}
                                className="animate-spin"
                            />
                        ) : (
                            <RefreshCcw
                                size={13}
                            />
                        )}

                        Kiểm tra trạng thái
                    </button>
                </div>
            </OceanPayModal>
        );
    }

    /*
     * =====================================================
     * AMOUNT
     * =====================================================
     */

    if (
        screen ===
        "AMOUNT"
    ) {
        const bankMethod =
            selectedMethod ===
            "LINKED_BANK";

        return (
            <OceanPayModal
                open={
                    open
                }
                onClose={
                    handleClose
                }
                maxWidth="max-w-lg"
                title="Nạp tiền OceanPay"
            >
                <div className="p-5 sm:p-6">
                    <BackButton
                        onClick={() => {
                            setAmount("");

                            setError("");

                            setScreen(
                                "SELECT_METHOD"
                            );
                        }}
                    />

                    <div
                        className="
                            mt-4
                            flex
                            items-center
                            gap-3
                            rounded-xl
                            border
                            border-[#CBD9E6]/45
                            bg-[#F8FAFC]
                            px-3.5
                            py-3
                        "
                    >
                        <div
                            className="
                                flex
                                h-9
                                w-9
                                shrink-0
                                items-center
                                justify-center
                                rounded-xl
                                bg-[#F5EFEB]
                                text-[#2F416D]
                            "
                        >
                            {bankMethod ? (
                                <Landmark
                                    size={15}
                                />
                            ) : (
                                <QrCode
                                    size={15}
                                />
                            )}
                        </div>

                        <div className="min-w-0">
                            <p
                                className="
                                    text-[7.5px]
                                    font-semibold
                                    text-[#587C8D]/50
                                "
                            >
                                Phương thức
                            </p>

                            <p
                                className="
                                    mt-0.5
                                    truncate
                                    text-[9px]
                                    font-extrabold
                                    text-[#2F416D]
                                "
                            >
                                {bankMethod
                                    ? "Nạp tiền bằng STK"
                                    : "Nạp tiền bằng QR"}
                            </p>

                            {bankMethod &&
                                selectedBank && (
                                    <p
                                        className="
                                            mt-0.5
                                            text-[7.5px]
                                            text-[#587C8D]/50
                                        "
                                    >
                                        {getBankName(
                                            selectedBank
                                        )}{" "}
                                        {maskAccountNumber(
                                            getAccountNumber(
                                                selectedBank
                                            )
                                        )}
                                    </p>
                                )}
                        </div>
                    </div>

                    <div className="mt-5">
                        <label
                            className="
                                text-[8.5px]
                                font-bold
                                text-[#2F416D]
                            "
                        >
                            Số tiền muốn nạp
                        </label>

                        <div className="relative mt-2">
                            <input
                                value={
                                    amount
                                }
                                inputMode="numeric"
                                onChange={(
                                    event
                                ) =>
                                    setAmount(
                                        event
                                            .target
                                            .value
                                            .replace(
                                                /\D/g,
                                                ""
                                            )
                                            .replace(
                                                /^0+/,
                                                ""
                                            )
                                    )
                                }
                                placeholder="0"
                                className="
                                    h-14
                                    w-full
                                    rounded-2xl
                                    border
                                    border-[#CBD9E6]/70
                                    bg-[#F8FAFC]
                                    px-4
                                    pr-12
                                    text-right
                                    text-[20px]
                                    font-extrabold
                                    text-[#2F416D]
                                    outline-none
                                    transition
                                    placeholder:text-[#CBD9E6]
                                    focus:border-[#587C8D]/60
                                    focus:bg-white
                                "
                            />

                            <span
                                className="
                                    absolute
                                    right-4
                                    top-1/2
                                    -translate-y-1/2
                                    text-[10px]
                                    font-bold
                                    text-[#587C8D]
                                "
                            >
                                ₫
                            </span>
                        </div>

                        <div
                            className="
                                mt-3
                                grid
                                grid-cols-2
                                gap-2
                                sm:grid-cols-4
                            "
                        >
                            {QUICK_AMOUNTS.map(
                                (
                                    value
                                ) => (
                                    <button
                                        key={
                                            value
                                        }
                                        type="button"
                                        onClick={() =>
                                            setAmount(
                                                String(
                                                    value
                                                )
                                            )
                                        }
                                        className={`
                                            rounded-xl
                                            border
                                            py-2.5
                                            text-[8.5px]
                                            font-bold
                                            transition

                                            ${
                                                numericAmount ===
                                                value
                                                    ? "border-[#587C8D] bg-[#587C8D] text-white"
                                                    : "border-[#CBD9E6]/65 bg-white text-[#587C8D] hover:bg-[#F5EFEB]/40"
                                            }
                                        `}
                                    >
                                        {new Intl.NumberFormat(
                                            "vi-VN"
                                        ).format(
                                            value
                                        )}
                                    </button>
                                )
                            )}
                        </div>

                        <p
                            className="
                                mt-3
                                text-[8px]
                                text-[#587C8D]/50
                            "
                        >
                            Tối thiểu 10.000đ • Tối đa 50.000.000đ
                        </p>
                    </div>

                    {error && (
                        <ErrorBox>
                            {error}
                        </ErrorBox>
                    )}

                    <button
                        type="button"
                        disabled={
                            loading ||
                            !amountValid
                        }
                        onClick={
                            createTopUp
                        }
                        className={
                            primaryButtonClass
                        }
                    >
                        {loading ? (
                            <>
                                <Loader2
                                    size={13}
                                    className="animate-spin"
                                />

                                Đang tạo giao dịch...
                            </>
                        ) : (
                            <>
                                {bankMethod ? (
                                    <Landmark
                                        size={13}
                                    />
                                ) : (
                                    <QrCode
                                        size={13}
                                    />
                                )}

                                Tiếp tục
                            </>
                        )}
                    </button>
                </div>
            </OceanPayModal>
        );
    }

    /*
     * =====================================================
     * SELECT METHOD
     * =====================================================
     */

    return (
        <OceanPayModal
            open={
                open
            }
            onClose={
                handleClose
            }
            maxWidth="max-w-lg"
            title="Nạp tiền OceanPay"
        >
            <div className="p-5 sm:p-6">

                {/* =================================================
                    LINKED BANK
                ================================================== */}

                <div
                    className="
                        overflow-hidden
                        rounded-[18px]
                        border
                        border-[#BFCFDB]/70
                        bg-gradient-to-br
                        from-[#EFF4F7]
                        via-[#F7FAFC]
                        to-white
                        shadow-[0_5px_18px_rgba(47,65,109,0.055)]
                    "
                >
                    <div
                        className="
                            flex
                            items-center
                            justify-between
                            gap-3
                            border-b
                            border-[#CBD9E6]/45
                            px-4
                            py-2.5
                        "
                    >
                        <div
                            className="
                                flex
                                items-center
                                gap-2
                            "
                        >
                            <WalletCards
                                size={12}
                                className="text-[#587C8D]"
                            />

                            <span
                                className="
                                    text-[7.5px]
                                    font-extrabold
                                    uppercase
                                    tracking-[0.08em]
                                    text-[#587C8D]/65
                                "
                            >
                                Tài khoản liên kết
                            </span>
                        </div>

                        {mainBankAccount && (
                            <span
                                className="
                                    rounded-full
                                    border
                                    border-[#587C8D]/15
                                    bg-white/75
                                    px-2
                                    py-0.5
                                    text-[6.5px]
                                    font-extrabold
                                    text-[#587C8D]
                                "
                            >
                                Đã liên kết
                            </span>
                        )}
                    </div>

                    <button
                        type="button"
                        onClick={
                            handleManageLinkedBank
                        }
                        className="
                            group
                            flex
                            w-full
                            items-center
                            gap-3
                            px-4
                            py-4
                            text-left
                            transition
                            hover:bg-white/55
                        "
                    >
                        <div
                            className="
                                flex
                                h-12
                                w-12
                                shrink-0
                                items-center
                                justify-center
                                rounded-[15px]
                                bg-[#2F416D]
                                text-white
                                shadow-[0_5px_12px_rgba(47,65,109,0.16)]
                            "
                        >
                            <Landmark
                                size={19}
                            />
                        </div>

                        <div
                            className="
                                min-w-0
                                flex-1
                            "
                        >
                            {mainBankAccount ? (
                                <>
                                    <div
                                        className="
                                            flex
                                            flex-wrap
                                            items-center
                                            gap-2
                                        "
                                    >
                                        <p
                                            className="
                                                truncate
                                                text-[10.5px]
                                                font-extrabold
                                                text-[#2F416D]
                                            "
                                        >
                                            {getBankName(
                                                mainBankAccount
                                            )}
                                        </p>

                                        {getBankCode(
                                            mainBankAccount
                                        ) && (
                                            <span
                                                className="
                                                    text-[7px]
                                                    font-semibold
                                                    text-[#587C8D]/45
                                                "
                                            >
                                                {getBankCode(
                                                    mainBankAccount
                                                )}
                                            </span>
                                        )}
                                    </div>

                                    <p
                                        className="
                                            mt-1
                                            text-[9px]
                                            font-bold
                                            tracking-[0.02em]
                                            text-[#587C8D]
                                        "
                                    >
                                        {maskAccountNumber(
                                            getAccountNumber(
                                                mainBankAccount
                                            )
                                        )}
                                    </p>

                                    {getAccountHolderName(
                                        mainBankAccount
                                    ) && (
                                        <p
                                            className="
                                                mt-0.5
                                                truncate
                                                text-[7.5px]
                                                font-medium
                                                uppercase
                                                tracking-[0.04em]
                                                text-[#587C8D]/45
                                            "
                                        >
                                            {getAccountHolderName(
                                                mainBankAccount
                                            )}
                                        </p>
                                    )}
                                </>
                            ) : (
                                <>
                                    <p
                                        className="
                                            text-[10px]
                                            font-extrabold
                                            text-[#2F416D]
                                        "
                                    >
                                        Chưa liên kết ngân hàng
                                    </p>

                                    <p
                                        className="
                                            mt-1
                                            text-[8px]
                                            text-[#587C8D]/55
                                        "
                                    >
                                        Liên kết tài khoản để sử dụng OceanPay thuận tiện hơn.
                                    </p>
                                </>
                            )}
                        </div>

                        <div
                            className="
                                flex
                                shrink-0
                                items-center
                                gap-1
                                rounded-xl
                                border
                                border-[#CBD9E6]/65
                                bg-white
                                px-2.5
                                py-2
                                text-[7.5px]
                                font-bold
                                text-[#587C8D]
                                shadow-sm
                                transition
                                group-hover:border-[#587C8D]/35
                                group-hover:text-[#2F416D]
                            "
                        >
                            {mainBankAccount
                                ? "Quản lý"
                                : "Liên kết"}

                            {mainBankAccount ? (
                                <ChevronRight
                                    size={12}
                                />
                            ) : (
                                <Plus
                                    size={12}
                                />
                            )}
                        </div>
                    </button>
                </div>

                {/* =================================================
                    TOP UP METHODS
                ================================================== */}

                <div className="mt-5">
                    <div
                        className="
                            mb-2.5
                            flex
                            items-center
                            gap-2
                        "
                    >
                        <div
                            className="
                                h-4
                                w-1
                                rounded-full
                                bg-[#587C8D]
                            "
                        />

                        <p
                            className="
                                text-[9px]
                                font-extrabold
                                text-[#2F416D]
                            "
                        >
                            Nạp tiền
                        </p>
                    </div>

                    <div
                        className="
                            grid
                            grid-cols-1
                            gap-3
                            sm:grid-cols-2
                        "
                    >
                        <TopUpMethodCard
                            icon={
                                QrCode
                            }
                            title="Mã QR"
                            description="Quét bằng ứng dụng ngân hàng."
                            onClick={
                                handleSelectQr
                            }
                        />

                        <TopUpMethodCard
                            icon={
                                Landmark
                            }
                            title="Số tài khoản"
                            description={
                                mainBankAccount
                                    ? `${getBankName(
                                          mainBankAccount
                                      )} ${maskAccountNumber(
                                          getAccountNumber(
                                              mainBankAccount
                                          )
                                      )}`
                                    : "Cần liên kết ngân hàng."
                            }
                            badge={
                                !mainBankAccount
                                    ? "Cần liên kết"
                                    : null
                            }
                            onClick={
                                handleSelectBankAccountTopUp
                            }
                        />
                    </div>
                </div>
            </div>
        </OceanPayModal>
    );
}

/*
 * =========================================================
 * TOP UP METHOD CARD
 * =========================================================
 */

function TopUpMethodCard({
    icon: Icon,
    title,
    description,
    badge = null,
    onClick,
}) {
    return (
        <button
            type="button"
            onClick={
                onClick
            }
            className="
                group
                relative
                flex
                min-h-[118px]
                w-full
                flex-col
                items-start
                overflow-hidden
                rounded-[18px]
                border
                border-[#CBD9E6]/65
                bg-white
                p-4
                text-left
                shadow-[0_2px_10px_rgba(47,65,109,0.025)]
                transition-all
                duration-200
                hover:-translate-y-[2px]
                hover:border-[#587C8D]/35
                hover:shadow-[0_8px_22px_rgba(47,65,109,0.07)]
            "
        >
            <div
                className="
                    pointer-events-none
                    absolute
                    -right-6
                    -top-7
                    h-20
                    w-20
                    rounded-full
                    bg-[#F5EFEB]/65
                "
            />

            <div
                className="
                    relative
                    flex
                    w-full
                    items-start
                    justify-between
                    gap-3
                "
            >
                <div
                    className="
                        flex
                        h-10
                        w-10
                        items-center
                        justify-center
                        rounded-xl
                        bg-[#F5EFEB]
                        text-[#2F416D]
                        transition
                        group-hover:bg-[#2F416D]
                        group-hover:text-white
                    "
                >
                    <Icon
                        size={17}
                    />
                </div>

                <div
                    className="
                        flex
                        items-center
                        gap-1
                    "
                >
                    {badge && (
                        <span
                            className="
                                rounded-full
                                bg-amber-50
                                px-2
                                py-0.5
                                text-[6px]
                                font-bold
                                text-amber-600
                            "
                        >
                            {badge}
                        </span>
                    )}

                    <ChevronRight
                        size={14}
                        className="
                            text-[#587C8D]/60
                            transition-transform
                            group-hover:translate-x-0.5
                        "
                    />
                </div>
            </div>

            <div className="relative mt-3">
                <p
                    className="
                        text-[10px]
                        font-extrabold
                        text-[#2F416D]
                    "
                >
                    {title}
                </p>

                <p
                    className="
                        mt-1
                        text-[7.5px]
                        leading-4
                        text-[#587C8D]/55
                    "
                >
                    {description}
                </p>
            </div>
        </button>
    );
}

/*
 * =========================================================
 * BACK
 * =========================================================
 */

function BackButton({
    onClick,
}) {
    return (
        <button
            type="button"
            onClick={
                onClick
            }
            className="
                inline-flex
                items-center
                gap-1.5
                text-[8.5px]
                font-bold
                text-[#587C8D]
                transition
                hover:text-[#2F416D]
            "
        >
            <ArrowLeft
                size={13}
            />

            Quay lại
        </button>
    );
}

/*
 * =========================================================
 * INFO ROW
 * =========================================================
 */

function InfoRow({
    label,
    value,
    copy = false,
    copied = false,
    onCopy,
}) {
    return (
        <div
            className="
                flex
                items-center
                justify-between
                gap-4
                border-b
                border-[#CBD9E6]/35
                px-4
                py-3.5
                last:border-b-0
            "
        >
            <span
                className="
                    shrink-0
                    text-[8.5px]
                    text-[#587C8D]/60
                "
            >
                {label}
            </span>

            <div
                className="
                    flex
                    min-w-0
                    items-center
                    justify-end
                    gap-2
                "
            >
                <span
                    className="
                        break-all
                        text-right
                        text-[9px]
                        font-bold
                        text-[#2F416D]
                    "
                >
                    {value}
                </span>

                {copy && (
                    <button
                        type="button"
                        onClick={
                            onCopy
                        }
                        className="
                            flex
                            h-7
                            w-7
                            shrink-0
                            items-center
                            justify-center
                            rounded-lg
                            bg-[#F5EFEB]
                            text-[#587C8D]
                            transition
                            hover:bg-[#CBD9E6]/30
                            hover:text-[#2F416D]
                        "
                    >
                        {copied ? (
                            <Check
                                size={12}
                            />
                        ) : (
                            <Copy
                                size={12}
                            />
                        )}
                    </button>
                )}
            </div>
        </div>
    );
}

/*
 * =========================================================
 * ERROR
 * =========================================================
 */

function ErrorBox({
    children,
}) {
    return (
        <div
            className="
                mt-4
                rounded-xl
                border
                border-red-100
                bg-red-50
                px-3.5
                py-3
                text-[8.5px]
                font-semibold
                leading-5
                text-red-500
            "
        >
            {children}
        </div>
    );
}

/*
 * =========================================================
 * PRIMARY BUTTON
 * =========================================================
 */

const primaryButtonClass = `
    mt-5
    flex
    w-full
    items-center
    justify-center
    gap-2
    rounded-xl
    bg-[#2F416D]
    py-3.5
    text-[9.5px]
    font-bold
    text-white
    transition
    hover:bg-[#25365B]
    disabled:cursor-not-allowed
    disabled:opacity-40
`;