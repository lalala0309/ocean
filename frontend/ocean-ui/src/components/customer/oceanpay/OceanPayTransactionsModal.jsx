import {
    ArrowDownLeft,
    ArrowLeft,
    ArrowUpRight,
    Check,
    CreditCard,
    History,
    Loader2,
    ReceiptText,
    RefreshCcw,
    X,
} from "lucide-react";

import {
    useCallback,
    useEffect,
    useMemo,
    useState,
} from "react";

import OceanPayModal from "./OceanPayModal";

import {
    filterOceanPayHistoryTransactions,
    getOceanPayErrorMessage,
    getOceanPayTransactionDetail,
    getOceanPayTransactions,
    normalizeOceanPayTransactions,
} from "../../../api/OceanPayApi";

/*
 * =========================================================
 * FILTER
 * =========================================================
 */

const TYPE_FILTERS = [
    {
        label: "Tất cả",
        value: "ALL",
    },
    {
        label: "Nạp tiền",
        value: "TOP_UP",
    },
    {
        label: "Thanh toán",
        value: "PAYMENT",
    },
    {
        label: "Hoàn tiền",
        value: "REFUND",
    },
    {
        label: "Rút tiền",
        value: "WITHDRAW",
    },
];

const STATUS_FILTERS = [
    {
        label: "Tất cả trạng thái",
        value: "ALL",
    },
    {
        label: "Thành công",
        value: "SUCCESS",
    },
    {
        label: "Thất bại",
        value: "FAILED",
    },
];

/*
 * =========================================================
 * COMPONENT
 * =========================================================
 */

export default function OceanPayTransactionsModal({
    open,
    token,
    initialTransactionId = null,
    onClose,
}) {
    const [
        transactions,
        setTransactions,
    ] = useState([]);

    const [
        loading,
        setLoading,
    ] = useState(false);

    const [
        error,
        setError,
    ] = useState("");

    const [
        typeFilter,
        setTypeFilter,
    ] = useState("ALL");

    const [
        statusFilter,
        setStatusFilter,
    ] = useState("ALL");

    const [
        selectedTransaction,
        setSelectedTransaction,
    ] = useState(null);

    const [
        detailLoading,
        setDetailLoading,
    ] = useState(false);

    const [
        detailError,
        setDetailError,
    ] = useState("");

    /*
     * =========================================================
     * LOAD TRANSACTIONS
     * =========================================================
     */

    const loadTransactions =
        useCallback(
            async () => {
                if (!token) {
                    setTransactions([]);
                    setError(
                        "Không tìm thấy phiên đăng nhập."
                    );

                    return [];
                }

                try {
                    setLoading(true);
                    setError("");

                    const data =
                        await getOceanPayTransactions({
                            page: 0,
                            size: 100,
                            token,
                        });

                    const list =
                        normalizeOceanPayTransactions(
                            data
                        );

                    /*
                     * Chỉ giữ SUCCESS và FAILED.
                     * Không đưa PENDING vào lịch sử chính.
                     */
                    const history =
                        filterOceanPayHistoryTransactions(
                            list
                        );

                    setTransactions(
                        history
                    );

                    return history;
                } catch (err) {
                    setTransactions([]);

                    setError(
                        getOceanPayErrorMessage(
                            err,
                            "Không thể tải lịch sử giao dịch."
                        )
                    );

                    return [];
                } finally {
                    setLoading(false);
                }
            },
            [
                token,
            ]
        );

    /*
     * =========================================================
     * LOAD DETAIL
     * =========================================================
     */

    const loadTransactionDetail =
        useCallback(
            async (
                transactionId
            ) => {
                if (
                    !transactionId ||
                    !token
                ) {
                    return;
                }

                try {
                    setDetailLoading(true);
                    setDetailError("");

                    const result =
                        await getOceanPayTransactionDetail(
                            transactionId,
                            token
                        );

                    if (
                        result?.status ===
                        "PENDING"
                    ) {
                        setSelectedTransaction(
                            null
                        );

                        setDetailError(
                            "Giao dịch này vẫn đang được xử lý."
                        );

                        return;
                    }

                    setSelectedTransaction(
                        result
                    );
                } catch (err) {
                    setSelectedTransaction(
                        null
                    );

                    setDetailError(
                        getOceanPayErrorMessage(
                            err,
                            "Không thể tải chi tiết giao dịch."
                        )
                    );
                } finally {
                    setDetailLoading(false);
                }
            },
            [
                token,
            ]
        );

    /*
     * =========================================================
     * OPEN / RESET
     * =========================================================
     */

    useEffect(() => {
        if (!open) {
            return;
        }

        setTypeFilter("ALL");
        setStatusFilter("ALL");
        setError("");
        setDetailError("");
        setSelectedTransaction(null);

        loadTransactions();

        if (
            initialTransactionId
        ) {
            loadTransactionDetail(
                initialTransactionId
            );
        }
    }, [
        open,
        initialTransactionId,
        loadTransactions,
        loadTransactionDetail,
    ]);

    /*
     * =========================================================
     * CLOSE
     * =========================================================
     */

    const handleClose =
        () => {
            setSelectedTransaction(
                null
            );

            setDetailError("");
            setError("");

            onClose?.();
        };

    /*
     * =========================================================
     * FILTERED DATA
     * =========================================================
     */

    const filteredTransactions =
        useMemo(
            () => {
                return transactions.filter(
                    (
                        transaction
                    ) => {
                        const typeMatched =
                            typeFilter ===
                                "ALL" ||
                            transaction
                                ?.transactionType ===
                                typeFilter;

                        const statusMatched =
                            statusFilter ===
                                "ALL" ||
                            transaction
                                ?.status ===
                                statusFilter;

                        return (
                            typeMatched &&
                            statusMatched
                        );
                    }
                );
            },
            [
                transactions,
                typeFilter,
                statusFilter,
            ]
        );

    /*
     * =========================================================
     * DETAIL LOADING
     * =========================================================
     */

    if (
        detailLoading
    ) {
        return (
            <OceanPayModal
                open={open}
                onClose={
                    handleClose
                }
                maxWidth="max-w-xl"
                title="Chi tiết giao dịch"
                subtitle="Đang tải thông tin giao dịch OceanPay."
            >
                <div
                    className="
                        flex
                        h-[410px]
                        items-center
                        justify-center
                        sm:h-[440px]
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
                            Đang tải giao dịch...
                        </p>
                    </div>
                </div>
            </OceanPayModal>
        );
    }

    /*
     * =========================================================
     * DETAIL
     * =========================================================
     */

    if (
        selectedTransaction
    ) {
        return (
            <OceanPayModal
                open={open}
                onClose={
                    handleClose
                }
                maxWidth="max-w-xl"
                title="Chi tiết giao dịch"
                subtitle="Thông tin chi tiết giao dịch OceanPay."
            >
                <TransactionDetail
                    transaction={
                        selectedTransaction
                    }
                    onBack={() => {
                        setSelectedTransaction(
                            null
                        );

                        setDetailError(
                            ""
                        );
                    }}
                />
            </OceanPayModal>
        );
    }

    /*
     * =========================================================
     * HISTORY
     * =========================================================
     */

    return (
        <OceanPayModal
            open={open}
            onClose={
                handleClose
            }
            maxWidth="max-w-3xl"
            title="Lịch sử giao dịch"
            subtitle="Theo dõi các giao dịch đã hoàn tất hoặc thất bại trên OceanPay."
        >
            <div
                className="
                    flex
                    min-h-[520px]
                    flex-col
                    p-5
                    sm:min-h-[555px]
                    sm:p-6
                "
            >
                {/* =================================================
                    HEADER
                ================================================== */}

                <div
                    className="
                        flex
                        shrink-0
                        items-center
                        justify-between
                        gap-3
                    "
                >
                    <div
                        className="
                            flex
                            min-w-0
                            items-center
                            gap-3
                        "
                    >
                        <div
                            className="
                                flex
                                h-10
                                w-10
                                shrink-0
                                items-center
                                justify-center
                                rounded-xl
                                bg-[#F5EFEB]
                                text-[#587C8D]
                            "
                        >
                            <History
                                size={18}
                            />
                        </div>

                        <div className="min-w-0">
                            <h3
                                className="
                                    text-[11px]
                                    font-extrabold
                                    text-[#2F416D]
                                "
                            >
                                Giao dịch OceanPay
                            </h3>

                            <p
                                className="
                                    mt-0.5
                                    text-[8px]
                                    leading-4
                                    text-[#587C8D]/55
                                "
                            >
                                Không bao gồm các giao dịch đang chờ xử lý.
                            </p>
                        </div>
                    </div>

                    <button
                        type="button"
                        disabled={
                            loading
                        }
                        onClick={
                            loadTransactions
                        }
                        title="Làm mới"
                        className="
                            flex
                            h-9
                            w-9
                            shrink-0
                            items-center
                            justify-center
                            rounded-xl
                            border
                            border-[#CBD9E6]/65
                            bg-white
                            text-[#587C8D]
                            transition-all
                            hover:border-[#587C8D]/30
                            hover:bg-[#F5EFEB]/50
                            hover:text-[#2F416D]
                            disabled:cursor-not-allowed
                            disabled:opacity-50
                        "
                    >
                        <RefreshCcw
                            size={14}
                            className={
                                loading
                                    ? "animate-spin"
                                    : ""
                            }
                        />
                    </button>
                </div>

                {/* =================================================
                    TYPE FILTER
                ================================================== */}

                <div
                    className="
                        mt-5
                        flex
                        shrink-0
                        gap-2
                        overflow-x-auto
                        pb-1
                    "
                >
                    {TYPE_FILTERS.map(
                        (
                            item
                        ) => (
                            <button
                                key={
                                    item.value
                                }
                                type="button"
                                onClick={() =>
                                    setTypeFilter(
                                        item.value
                                    )
                                }
                                className={`
                                    whitespace-nowrap
                                    rounded-xl
                                    px-3.5
                                    py-2
                                    text-[8.5px]
                                    font-bold
                                    transition-all

                                    ${
                                        typeFilter ===
                                        item.value
                                            ? "bg-[#2F416D] text-white shadow-sm"
                                            : "border border-[#CBD9E6]/60 bg-white text-[#587C8D] hover:bg-[#F5EFEB]/45 hover:text-[#2F416D]"
                                    }
                                `}
                            >
                                {item.label}
                            </button>
                        )
                    )}
                </div>

                {/* =================================================
                    STATUS FILTER
                ================================================== */}

                <div
                    className="
                        mt-2
                        flex
                        shrink-0
                        flex-wrap
                        gap-2
                    "
                >
                    {STATUS_FILTERS.map(
                        (
                            item
                        ) => (
                            <button
                                key={
                                    item.value
                                }
                                type="button"
                                onClick={() =>
                                    setStatusFilter(
                                        item.value
                                    )
                                }
                                className={`
                                    rounded-lg
                                    px-3
                                    py-1.5
                                    text-[7.5px]
                                    font-bold
                                    transition

                                    ${
                                        statusFilter ===
                                        item.value
                                            ? "bg-[#587C8D]/12 text-[#2F416D]"
                                            : "text-[#587C8D]/55 hover:bg-[#F5EFEB]/50 hover:text-[#2F416D]"
                                    }
                                `}
                            >
                                {item.label}
                            </button>
                        )
                    )}
                </div>

                {/* =================================================
                    DETAIL ERROR
                ================================================== */}

                {detailError && (
                    <div
                        className="
                            mt-3
                            shrink-0
                            rounded-xl
                            border
                            border-red-100
                            bg-red-50
                            px-4
                            py-2.5
                            text-[8px]
                            font-semibold
                            text-red-500
                        "
                    >
                        {detailError}
                    </div>
                )}

                {/* =================================================
                    LIST
                ================================================== */}

                <div
                    className="
                        mt-4
                        h-[320px]
                        min-h-0
                        shrink-0
                        overflow-y-auto
                        overscroll-contain
                        rounded-2xl
                        border
                        border-[#CBD9E6]/55
                        bg-white
                        sm:h-[350px]
                    "
                >
                    {loading ? (
                        <LoadingHistory />
                    ) : error ? (
                        <ErrorHistory
                            message={
                                error
                            }
                            onRetry={
                                loadTransactions
                            }
                        />
                    ) : filteredTransactions.length >
                      0 ? (
                        filteredTransactions.map(
                            (
                                transaction
                            ) => (
                                <TransactionRow
                                    key={
                                        transaction
                                            .transactionId
                                    }
                                    transaction={
                                        transaction
                                    }
                                    onClick={() =>
                                        loadTransactionDetail(
                                            transaction
                                                .transactionId
                                        )
                                    }
                                />
                            )
                        )
                    ) : (
                        <EmptyHistory />
                    )}
                </div>
            </div>
        </OceanPayModal>
    );
}

/*
 * =========================================================
 * TRANSACTION ROW
 * =========================================================
 */

function TransactionRow({
    transaction,
    onClick,
}) {
    const config =
        getTransactionConfig(
            transaction
                ?.transactionType
        );

    const status =
        getStatusConfig(
            transaction
                ?.status
        );

    const Icon =
        config.icon;

    const failed =
        transaction?.status ===
        "FAILED";

    return (
        <button
            type="button"
            onClick={
                onClick
            }
            className="
                group
                flex
                w-full
                items-center
                gap-3
                border-b
                border-[#CBD9E6]/35
                px-4
                py-3.5
                text-left
                transition
                last:border-b-0
                hover:bg-[#F8FAFC]
            "
        >
            <div
                className={`
                    flex
                    h-10
                    w-10
                    shrink-0
                    items-center
                    justify-center
                    rounded-xl

                    ${
                        failed
                            ? "bg-red-50 text-red-500"
                            : config.iconClass
                    }
                `}
            >
                {failed ? (
                    <X
                        size={16}
                    />
                ) : (
                    <Icon
                        size={16}
                    />
                )}
            </div>

            <div className="min-w-0 flex-1">
                <p
                    className="
                        text-[9.5px]
                        font-extrabold
                        text-[#2F416D]
                    "
                >
                    {transaction?.transactionType ===
                        "ADJUSTMENT" &&
                    transaction?.description
                        ? transaction.description
                        : config.name}
                </p>

                <p
                    className="
                        mt-0.5
                        truncate
                        text-[7.5px]
                        text-[#587C8D]/50
                    "
                >
                    {getTransactionDescription(
                        transaction
                    )}
                </p>

                <div
                    className="
                        mt-1
                        flex
                        items-center
                        gap-1.5
                    "
                >
                    <span
                        className="
                            text-[7.5px]
                            text-[#587C8D]/45
                        "
                    >
                        {formatDateTime(
                            transaction
                                ?.createdAt
                        )}
                    </span>

                    <span className="text-[#CBD9E6]">
                        •
                    </span>

                    <span
                        className={`
                            text-[7.5px]
                            font-semibold
                            ${status.textClass}
                        `}
                    >
                        {status.text}
                    </span>
                </div>
            </div>

            <div className="shrink-0 text-right">
                <p
                    className={`
                        whitespace-nowrap
                        text-[10px]
                        font-extrabold

                        ${
                            failed
                                ? "text-red-500"
                                : config.amountClass
                        }
                    `}
                >
                    {!failed &&
                        (transaction?.transactionType ===
                            "ADJUSTMENT" &&
                        transaction?.balanceBefore != null &&
                        transaction?.balanceAfter != null
                            ? Number(
                                  transaction.balanceAfter
                              ) <
                              Number(
                                  transaction.balanceBefore
                              )
                                ? "-"
                                : "+"
                            : config.sign)}

                    {formatCurrency(
                        transaction
                            ?.amount
                    )}
                </p>

                <ArrowUpRight
                    size={11}
                    className="
                        ml-auto
                        mt-1
                        text-[#CBD9E6]
                        transition
                        group-hover:text-[#587C8D]
                    "
                />
            </div>
        </button>
    );
}

/*
 * =========================================================
 * DETAIL
 * =========================================================
 */

function TransactionDetail({
    transaction,
    onBack,
}) {
    const info =
        getTransactionConfig(
            transaction
                ?.transactionType
        );

    const status =
        getStatusConfig(
            transaction
                ?.status
        );

    const StatusIcon =
        status.icon;

    const failed =
        transaction?.status ===
        "FAILED";

    return (
        <div
            className="
                min-h-[410px]
                p-5
                sm:min-h-[440px]
                sm:p-6
            "
        >
            {/* BACK */}

            <button
                type="button"
                onClick={
                    onBack
                }
                className="
                    inline-flex
                    items-center
                    gap-1.5
                    rounded-lg
                    px-2
                    py-1.5
                    text-[8px]
                    font-bold
                    text-[#587C8D]
                    transition
                    hover:bg-[#F5EFEB]
                    hover:text-[#2F416D]
                "
            >
                <ArrowLeft
                    size={12}
                />

                Quay lại lịch sử
            </button>

            {/* SUMMARY */}

            <div
                className="
                    mt-4
                    rounded-2xl
                    border
                    border-[#CBD9E6]/55
                    bg-[#F8FAFC]
                    px-5
                    py-5
                    text-center
                "
            >
                <div
                    className={`
                        mx-auto
                        flex
                        h-12
                        w-12
                        items-center
                        justify-center
                        rounded-2xl
                        ${status.iconClass}
                    `}
                >
                    <StatusIcon
                        size={20}
                    />
                </div>

                <p
                    className={`
                        mt-3
                        text-[22px]
                        font-extrabold
                        tracking-tight

                        ${
                            failed
                                ? "text-red-500"
                                : info.amountClass
                        }
                    `}
                >
                    {!failed &&
                        (transaction?.transactionType ===
                            "ADJUSTMENT" &&
                        transaction?.balanceBefore != null &&
                        transaction?.balanceAfter != null
                            ? Number(
                                  transaction.balanceAfter
                              ) <
                              Number(
                                  transaction.balanceBefore
                              )
                                ? "-"
                                : "+"
                            : info.sign)}

                    {formatCurrency(
                        transaction
                            ?.amount
                    )}
                </p>

                <p
                    className="
                        mt-1
                        text-[10px]
                        font-extrabold
                        text-[#2F416D]
                    "
                >
                    {info.name}
                </p>

                <span
                    className={`
                        mt-2
                        inline-flex
                        rounded-full
                        px-3
                        py-1
                        text-[7.5px]
                        font-bold
                        ${status.badgeClass}
                    `}
                >
                    {status.text}
                </span>
            </div>

            {/* INFO */}

            <div
                className="
                    mt-4
                    overflow-hidden
                    rounded-2xl
                    border
                    border-[#CBD9E6]/55
                "
            >
                <DetailRow
                    label="Loại giao dịch"
                    value={
                        info.name
                    }
                />

                <DetailRow
                    label="Mã giao dịch"
                    value={
                        transaction
                            ?.referenceCode ||
                        `#${transaction?.transactionId}`
                    }
                />

                <DetailRow
                    label="Số tiền"
                    value={formatCurrency(
                        transaction
                            ?.amount
                    )}
                    strong
                />

                <DetailRow
                    label="Phương thức"
                    value={getSourceName(
                        transaction
                            ?.source
                    )}
                />

                <DetailRow
                    label="Thời gian"
                    value={formatDateTime(
                        transaction
                            ?.createdAt,
                        true
                    )}
                />

                <DetailRow
                    label="Trạng thái"
                    value={
                        status.text
                    }
                    valueClassName={
                        failed
                            ? "text-red-500"
                            : "text-[#587C8D]"
                    }
                    strong
                />

                {transaction
                    ?.externalTransactionId && (
                    <DetailRow
                        label="Mã đối soát"
                        value={
                            transaction
                                .externalTransactionId
                        }
                    />
                )}
            </div>
        </div>
    );
}

/*
 * =========================================================
 * DETAIL ROW
 * =========================================================
 */

function DetailRow({
    label,
    value,
    strong = false,
    valueClassName = "",
}) {
    return (
        <div
            className="
                flex
                items-center
                justify-between
                gap-5
                border-b
                border-[#CBD9E6]/35
                px-4
                py-3.5
                last:border-b-0
            "
        >
            <span
                className="
                    text-[8.5px]
                    text-[#587C8D]/60
                "
            >
                {label}
            </span>

            <span
                className={`
                    max-w-[65%]
                    break-words
                    text-right
                    text-[8.5px]
                    font-bold

                    ${
                        strong
                            ? "text-[#2F416D]"
                            : "text-[#2F416D]/80"
                    }

                    ${valueClassName}
                `}
            >
                {value ||
                    "--"}
            </span>
        </div>
    );
}

/*
 * =========================================================
 * LOADING
 * =========================================================
 */

function LoadingHistory() {
    return (
        <div
            className="
                flex
                h-full
                w-full
                items-center
                justify-center
                gap-2
                text-[8.5px]
                font-semibold
                text-[#587C8D]
            "
        >
            <Loader2
                size={15}
                className="animate-spin"
            />

            Đang tải giao dịch...
        </div>
    );
}

/*
 * =========================================================
 * ERROR
 * =========================================================
 */

function ErrorHistory({
    message,
    onRetry,
}) {
    return (
        <div
            className="
                flex
                h-full
                w-full
                flex-col
                items-center
                justify-center
                px-6
                text-center
            "
        >
            <div
                className="
                    flex
                    h-12
                    w-12
                    items-center
                    justify-center
                    rounded-2xl
                    bg-red-50
                    text-red-500
                "
            >
                <ReceiptText
                    size={19}
                />
            </div>

            <p
                className="
                    mt-3
                    max-w-sm
                    text-[8.5px]
                    font-semibold
                    leading-5
                    text-red-500
                "
            >
                {message}
            </p>

            <button
                type="button"
                onClick={
                    onRetry
                }
                className="
                    mt-4
                    rounded-xl
                    bg-[#2F416D]
                    px-5
                    py-2.5
                    text-[8px]
                    font-bold
                    text-white
                    transition
                    hover:bg-[#25365B]
                "
            >
                Thử lại
            </button>
        </div>
    );
}

/*
 * =========================================================
 * EMPTY
 * =========================================================
 */

function EmptyHistory() {
    return (
        <div
            className="
                flex
                h-full
                w-full
                flex-col
                items-center
                justify-center
                px-6
                text-center
            "
        >
            <div
                className="
                    flex
                    h-12
                    w-12
                    items-center
                    justify-center
                    rounded-2xl
                    bg-[#F5EFEB]
                    text-[#587C8D]
                "
            >
                <ReceiptText
                    size={19}
                />
            </div>

            <p
                className="
                    mt-3
                    text-[9px]
                    font-bold
                    text-[#2F416D]
                "
            >
                Chưa có giao dịch
            </p>

            <p
                className="
                    mt-1
                    text-[8px]
                    text-[#587C8D]/55
                "
            >
                Không có giao dịch phù hợp với bộ lọc này.
            </p>
        </div>
    );
}

/*
 * =========================================================
 * TRANSACTION CONFIG
 * =========================================================
 */

function getTransactionConfig(
    type
) {
    switch (type) {
        case "TOP_UP":
            return {
                name:
                    "Nạp tiền",

                sign:
                    "+",

                icon:
                    ArrowDownLeft,

                iconClass:
                    "bg-[#587C8D]/10 text-[#587C8D]",

                amountClass:
                    "text-[#587C8D]",
            };

        case "PAYMENT":
            return {
                name:
                    "Thanh toán dịch vụ",

                sign:
                    "-",

                icon:
                    CreditCard,

                iconClass:
                    "bg-[#CBD9E6]/25 text-[#2F416D]",

                amountClass:
                    "text-[#2F416D]",
            };

        case "REFUND":
            return {
                name:
                    "Hoàn tiền",

                sign:
                    "+",

                icon:
                    RefreshCcw,

                iconClass:
                    "bg-[#587C8D]/10 text-[#587C8D]",

                amountClass:
                    "text-[#587C8D]",
            };

        case "WITHDRAW":
            return {
                name:
                    "Rút tiền",

                sign:
                    "-",

                icon:
                    ArrowUpRight,

                iconClass:
                    "bg-[#F5EFEB] text-[#2F416D]",

                amountClass:
                    "text-[#2F416D]",
            };

        case "RECEIVE":
            return {
                name:
                    "Nhận tiền",

                sign:
                    "+",

                icon:
                    ArrowDownLeft,

                iconClass:
                    "bg-[#587C8D]/10 text-[#587C8D]",

                amountClass:
                    "text-[#587C8D]",
            };

        case "ADJUSTMENT":
            return {
                name:
                    "Điều chỉnh số dư",

                sign:
                    "",

                icon:
                    RefreshCcw,

                iconClass:
                    "bg-[#F5EFEB] text-[#587C8D]",

                amountClass:
                    "text-[#2F416D]",
            };

        default:
            return {
                name:
                    "Giao dịch OceanPay",

                sign:
                    "",

                icon:
                    CreditCard,

                iconClass:
                    "bg-[#CBD9E6]/25 text-[#587C8D]",

                amountClass:
                    "text-[#2F416D]",
            };
    }
}

/*
 * =========================================================
 * STATUS CONFIG
 * =========================================================
 */

function getStatusConfig(
    status
) {
    if (
        status ===
        "SUCCESS"
    ) {
        return {
            text:
                "Thành công",

            icon:
                Check,

            textClass:
                "text-[#587C8D]",

            iconClass:
                "bg-[#587C8D]/10 text-[#587C8D]",

            badgeClass:
                "bg-[#587C8D]/10 text-[#587C8D]",
        };
    }

    if (
        status ===
        "FAILED"
    ) {
        return {
            text:
                "Thất bại",

            icon:
                X,

            textClass:
                "text-red-500",

            iconClass:
                "bg-red-50 text-red-500",

            badgeClass:
                "bg-red-50 text-red-500",
        };
    }

    return {
        text:
            "Đang xử lý",

        icon:
            Loader2,

        textClass:
            "text-amber-500",

        iconClass:
            "bg-amber-50 text-amber-600",

        badgeClass:
            "bg-amber-50 text-amber-600",
    };
}

/*
 * =========================================================
 * DESCRIPTION
 * =========================================================
 */

function getTransactionDescription(
    transaction
) {
    const type =
        transaction
            ?.transactionType;

    const source =
        transaction
            ?.source;

    if (
        type ===
        "TOP_UP"
    ) {
        if (
            source ===
            "QR_TRANSFER"
        ) {
            return "Nạp tiền bằng mã QR";
        }

        if (
            source ===
            "SEPAY_BANK"
        ) {
            return "Nạp tiền bằng ngân hàng liên kết";
        }

        return "Nạp tiền vào OceanPay";
    }

    if (
        type ===
        "PAYMENT"
    ) {
        return "Thanh toán dịch vụ bằng OceanPay";
    }

    if (
        type ===
        "REFUND"
    ) {
        return "Hoàn tiền vào OceanPay";
    }

    if (
        type ===
        "WITHDRAW"
    ) {
        return "Rút tiền từ OceanPay";
    }

    if (
        type ===
        "RECEIVE"
    ) {
        return "Nhận tiền vào OceanPay";
    }

    return "Giao dịch OceanPay";
}

/*
 * =========================================================
 * SOURCE
 * =========================================================
 */

function getSourceName(
    source
) {
    switch (source) {
        case "QR_TRANSFER":
            return "Quét mã QR";

        case "SEPAY_BANK":
            return "Ngân hàng liên kết";

        case "OCEAN_PAYMENT":
            return "Thanh toán OceanPay";

        case "OCEAN_REFUND":
            return "Hoàn tiền OceanPay";

        case "SYSTEM":
            return "Hệ thống";

        default:
            return source || "--";
    }
}

/*
 * =========================================================
 * FORMAT
 * =========================================================
 */

function formatCurrency(
    value
) {
    return new Intl.NumberFormat(
        "vi-VN",
        {
            style:
                "currency",

            currency:
                "VND",

            maximumFractionDigits:
                0,
        }
    ).format(
        Number(
            value ||
            0
        )
    );
}

function formatDateTime(
    value,
    includeSeconds = false
) {
    if (
        !value
    ) {
        return "--";
    }

    const date =
        new Date(
            value
        );

    if (
        Number.isNaN(
            date.getTime()
        )
    ) {
        return "--";
    }

    return new Intl.DateTimeFormat(
        "vi-VN",
        {
            hour:
                "2-digit",

            minute:
                "2-digit",

            ...(includeSeconds
                ? {
                    second:
                        "2-digit",
                }
                : {}),

            day:
                "2-digit",

            month:
                "2-digit",

            year:
                "numeric",
        }
    ).format(
        date
    );
}