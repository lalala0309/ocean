import {
    ArrowDownLeft,
    ArrowUpRight,
    CreditCard,
    History,
    Loader2,
    ReceiptText,
    RefreshCcw,
} from "lucide-react";

import {
    useCallback,
    useEffect,
    useMemo,
    useState,
} from "react";

import {
    useNavigate,
} from "react-router-dom";

import OceanPayLayout from "./OceanPayLayout";

import {
    filterOceanPayHistoryTransactions,
    getOceanPayErrorMessage,
    getOceanPayToken,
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
 * FORMAT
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

const formatDateTime = (
    value
) => {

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
            hour: "2-digit",
            minute: "2-digit",
            day: "2-digit",
            month: "2-digit",
            year: "numeric",
        }
    ).format(
        date
    );
};

/*
 * =========================================================
 * PAGE
 * =========================================================
 */

export default function OceanPayTransactionsPage() {

    const navigate =
        useNavigate();

    const token =
        getOceanPayToken();

    const [
        typeFilter,
        setTypeFilter,
    ] =
        useState(
            "ALL"
        );

    const [
        statusFilter,
        setStatusFilter,
    ] =
        useState(
            "ALL"
        );

    const [
        transactions,
        setTransactions,
    ] =
        useState([]);

    const [
        loading,
        setLoading,
    ] =
        useState(true);

    const [
        error,
        setError,
    ] =
        useState("");

    /*
     * =====================================================
     * LOAD
     * =====================================================
     */

    const loadTransactions =
        useCallback(
            async () => {

                if (
                    !token
                ) {

                    setTransactions(
                        []
                    );

                    setError(
                        "Không tìm thấy phiên đăng nhập."
                    );

                    setLoading(
                        false
                    );

                    return;
                }

                try {

                    setLoading(
                        true
                    );

                    setError(
                        ""
                    );

                    const data =
                        await getOceanPayTransactions(
                            {
                                page: 0,
                                size: 100,
                                token,
                            }
                        );

                    const list =
                        normalizeOceanPayTransactions(
                            data
                        );

                    /*
                     * Không đưa PENDING vào lịch sử chính.
                     */
                    const history =
                        filterOceanPayHistoryTransactions(
                            list
                        );

                    setTransactions(
                        history
                    );

                } catch (
                    err
                ) {

                    setTransactions(
                        []
                    );

                    setError(
                        getOceanPayErrorMessage(
                            err,
                            "Không thể tải lịch sử giao dịch."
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
            ]
        );

    useEffect(() => {

        loadTransactions();

    }, [
        loadTransactions,
    ]);

    /*
     * =====================================================
     * FILTER DATA
     * =====================================================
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
     * =====================================================
     * RENDER
     * =====================================================
     */

    return (
        <OceanPayLayout
            title="Lịch sử giao dịch"
        >
            <div className="mx-auto max-w-4xl">

                {/* HEADER */}

                <div
                    className="
                        mb-4
                        flex
                        items-center
                        gap-3
                        rounded-2xl
                        border
                        border-[#CBD9E6]/55
                        bg-white
                        p-4
                        shadow-[0_4px_18px_rgba(47,65,109,0.04)]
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
                            size={
                                18
                            }
                        />
                    </div>

                    <div className="min-w-0 flex-1">

                        <h2 className="text-[12px] font-extrabold text-[#2F416D]">
                            Giao dịch OceanPay
                        </h2>

                        <p className="mt-0.5 text-[9px] text-[#587C8D]/60">
                            Theo dõi các giao dịch đã hoàn tất hoặc thất bại.
                        </p>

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
                            border-[#CBD9E6]/60
                            bg-white
                            text-[#587C8D]
                            transition
                            hover:bg-[#F5EFEB]/50
                            hover:text-[#2F416D]
                            disabled:cursor-not-allowed
                            disabled:opacity-50
                        "
                    >
                        <RefreshCcw
                            size={
                                14
                            }
                            className={
                                loading
                                    ? "animate-spin"
                                    : ""
                            }
                        />
                    </button>

                </div>

                <div
                    className="
                        overflow-hidden
                        rounded-2xl
                        border
                        border-[#CBD9E6]/55
                        bg-white
                        shadow-[0_5px_22px_rgba(47,65,109,0.05)]
                    "
                >

                    {/* TYPE FILTER */}

                    <div
                        className="
                            flex
                            gap-2
                            overflow-x-auto
                            border-b
                            border-[#CBD9E6]/40
                            bg-[#F8FAFC]
                            px-4
                            py-3
                        "
                    >
                        {TYPE_FILTERS.map(
                            (
                                item
                            ) => (

                                <button
                                    type="button"
                                    key={
                                        item.value
                                    }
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

                    {/* STATUS FILTER */}

                    <div
                        className="
                            flex
                            flex-wrap
                            gap-2
                            border-b
                            border-[#CBD9E6]/35
                            px-4
                            py-3
                        "
                    >
                        {STATUS_FILTERS.map(
                            (
                                item
                            ) => (

                                <button
                                    type="button"
                                    key={
                                        item.value
                                    }
                                    onClick={() =>
                                        setStatusFilter(
                                            item.value
                                        )
                                    }
                                    className={`
                                        rounded-lg
                                        px-3
                                        py-1.5
                                        text-[8px]
                                        font-bold
                                        transition

                                        ${
                                            statusFilter ===
                                            item.value
                                                ? "bg-[#587C8D]/12 text-[#2F416D]"
                                                : "text-[#587C8D]/60 hover:bg-[#F5EFEB]/50"
                                        }
                                    `}
                                >
                                    {item.label}
                                </button>
                            )
                        )}
                    </div>

                    {/* LOADING */}

                    {loading && (

                        <div
                            className="
                                flex
                                min-h-[220px]
                                items-center
                                justify-center
                                gap-2
                                text-[9px]
                                font-semibold
                                text-[#587C8D]
                            "
                        >
                            <Loader2
                                size={
                                    16
                                }
                                className="animate-spin"
                            />

                            Đang tải lịch sử giao dịch...
                        </div>
                    )}

                    {/* ERROR */}

                    {!loading &&
                        error && (

                            <div className="px-6 py-14 text-center">

                                <div
                                    className="
                                        mx-auto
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
                                        size={
                                            19
                                        }
                                    />
                                </div>

                                <p className="mt-3 text-[9px] font-semibold text-red-500">
                                    {error}
                                </p>

                                <button
                                    type="button"
                                    onClick={
                                        loadTransactions
                                    }
                                    className="
                                        mt-4
                                        rounded-xl
                                        bg-[#2F416D]
                                        px-5
                                        py-2.5
                                        text-[8.5px]
                                        font-bold
                                        text-white
                                        transition
                                        hover:bg-[#25365B]
                                    "
                                >
                                    Thử lại
                                </button>

                            </div>
                        )}

                    {/* TRANSACTIONS */}

                    {!loading &&
                        !error && (
                            <div>

                                {filteredTransactions.map(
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
                                                navigate(
                                                    `/customer/oceanpay/transactions/${transaction.transactionId}`
                                                )
                                            }
                                        />
                                    )
                                )}

                                {filteredTransactions.length ===
                                    0 && (

                                    <EmptyTransactions />
                                )}

                            </div>
                        )}

                </div>

            </div>
        </OceanPayLayout>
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
                .transactionType
        );

    const Icon =
        config.icon;

    const status =
        getStatusConfig(
            transaction.status
        );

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
                py-4
                text-left
                transition
                last:border-b-0
                hover:bg-[#F8FAFC]
                md:px-5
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
                    ${config.iconClass}
                `}
            >
                <Icon
                    size={
                        16
                    }
                />
            </div>

            <div className="min-w-0 flex-1">

                <p className="text-[10px] font-extrabold text-[#2F416D]">
                    {config.name}
                </p>

                <p className="mt-0.5 truncate text-[8px] text-[#587C8D]/55">
                    {getTransactionDescription(
                        transaction
                    )}
                </p>

                <div className="mt-1 flex items-center gap-1.5">

                    <p className="text-[8px] text-[#587C8D]/45">
                        {formatDateTime(
                            transaction
                                .createdAt
                        )}
                    </p>

                    <span className="text-[#CBD9E6]">
                        •
                    </span>

                    <span
                        className={`
                            text-[8px]
                            font-semibold
                            ${status.className}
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
                        text-[11px]
                        font-extrabold
                        ${config.amountClass}
                    `}
                >
                    {config.sign}

                    {formatCurrency(
                        transaction.amount
                    )}
                </p>

                <ArrowUpRight
                    size={
                        12
                    }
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
 * EMPTY
 * =========================================================
 */

function EmptyTransactions() {

    return (
        <div className="flex flex-col items-center justify-center px-6 py-16 text-center">

            <div
                className="
                    flex
                    h-14
                    w-14
                    items-center
                    justify-center
                    rounded-2xl
                    bg-[#F5EFEB]
                    text-[#587C8D]
                "
            >
                <ReceiptText
                    size={
                        22
                    }
                />
            </div>

            <p className="mt-3 text-[10px] font-bold text-[#2F416D]">
                Chưa có giao dịch
            </p>

            <p className="mt-1 text-[9px] text-[#587C8D]/55">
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

    switch (
        type
    ) {

        case "TOP_UP":
            return {
                name:
                    "Nạp tiền",

                sign:
                    "+",

                icon:
                    ArrowDownLeft,

                iconClass:
                    "bg-[#EAF2F2] text-[#587C8D]",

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
                    "bg-[#EAF2F2] text-[#587C8D]",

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

        default:
            return {
                name:
                    "Giao dịch",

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

            className:
                "text-[#587C8D]",
        };
    }

    if (
        status ===
        "FAILED"
    ) {
        return {
            text:
                "Thất bại",

            className:
                "text-red-500",
        };
    }

    return {
        text:
            "Đang xử lý",

        className:
            "text-amber-500",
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

    return (
        transaction
            ?.referenceCode ||
        "Giao dịch OceanPay"
    );
}