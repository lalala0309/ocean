import { DISPLAY_TIME_ZONE } from "../../../utils/dateTime";
import { parsePaymentDateTime } from "../../../utils/paymentTime";

import {
    ArrowDownLeft,
    ArrowUpRight,
    Check,
    Clock3,
    CreditCard,
    Hash,
    Landmark,
    Loader2,
    ReceiptText,
    RefreshCcw,
    WalletCards,
    X,
} from "lucide-react";

import {
    useCallback,
    useEffect,
    useState,
} from "react";

import {
    useNavigate,
    useParams,
} from "react-router-dom";

import OceanPayLayout from "./OceanPayLayout";

import {
    getOceanPayErrorMessage,
    getOceanPayToken,
    getOceanPayTransactionDetail,
} from "../../../api/OceanPayApi";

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
        parsePaymentDateTime(value);

    if (
        !date
    ) {
        return "--";
    }

    return new Intl.DateTimeFormat(
        "vi-VN",
        {
            timeZone: DISPLAY_TIME_ZONE,
            hour: "2-digit",
            minute: "2-digit",
            second: "2-digit",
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

export default function OceanPayTransactionDetailPage() {

    const navigate =
        useNavigate();

    const {
        id,
    } =
        useParams();

    const token =
        getOceanPayToken();

    const [
        transaction,
        setTransaction,
    ] =
        useState(null);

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
     * LOAD DETAIL
     * =====================================================
     */

    const loadTransaction =
        useCallback(
            async () => {

                try {

                    setLoading(
                        true
                    );

                    setError(
                        ""
                    );

                    const result =
                        await getOceanPayTransactionDetail(
                            id,
                            token
                        );

                    /*
                     * PENDING không thuộc lịch sử chính.
                     */
                    if (
                        result?.status ===
                        "PENDING"
                    ) {

                        setTransaction(
                            null
                        );

                        setError(
                            "Giao dịch này đang được xử lý và chưa thuộc lịch sử giao dịch."
                        );

                        return;
                    }

                    setTransaction(
                        result
                    );

                } catch (
                err
                ) {

                    setTransaction(
                        null
                    );

                    setError(
                        getOceanPayErrorMessage(
                            err,
                            "Không thể tải chi tiết giao dịch."
                        )
                    );

                } finally {

                    setLoading(
                        false
                    );
                }
            },
            [
                id,
                token,
            ]
        );

    useEffect(() => {

        loadTransaction();

    }, [
        loadTransaction,
    ]);

    /*
     * =====================================================
     * LOADING
     * =====================================================
     */

    if (
        loading
    ) {

        return (
            <OceanPayLayout
                title="Chi tiết giao dịch"
            >
                <div
                    className="
                        mx-auto
                        flex
                        min-h-[260px]
                        max-w-xl
                        items-center
                        justify-center
                        gap-2
                        rounded-2xl
                        border
                        border-[#CBD9E6]/55
                        bg-white
                        text-[9px]
                        font-semibold
                        text-[#587C8D]
                        shadow-[0_5px_22px_rgba(47,65,109,0.05)]
                    "
                >
                    <Loader2
                        size={
                            16
                        }
                        className="animate-spin"
                    />

                    Đang tải giao dịch...
                </div>
            </OceanPayLayout>
        );
    }

    /*
     * =====================================================
     * NOT FOUND / ERROR
     * =====================================================
     */

    if (
        !transaction
    ) {

        return (
            <OceanPayLayout
                title="Chi tiết giao dịch"
            >
                <div
                    className="
                        mx-auto
                        max-w-lg
                        rounded-2xl
                        border
                        border-[#CBD9E6]/55
                        bg-white
                        px-6
                        py-12
                        text-center
                        shadow-[0_5px_22px_rgba(47,65,109,0.05)]
                    "
                >

                    <div
                        className="
                            mx-auto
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

                    <h2 className="mt-4 text-[13px] font-extrabold text-[#2F416D]">
                        Không thể hiển thị giao dịch
                    </h2>

                    <p className="mx-auto mt-1 max-w-sm text-[9px] leading-5 text-[#587C8D]/60">
                        {error ||
                            "Không tìm thấy giao dịch."}
                    </p>

                    <button
                        type="button"
                        onClick={() =>
                            navigate(
                                "/customer/oceanpay/transactions"
                            )
                        }
                        className="
                            mt-5
                            rounded-xl
                            bg-[#2F416D]
                            px-6
                            py-2.5
                            text-[9px]
                            font-bold
                            text-white
                            transition
                            hover:bg-[#25365B]
                        "
                    >
                        Quay lại lịch sử
                    </button>

                </div>
            </OceanPayLayout>
        );
    }

    /*
     * =====================================================
     * CONFIG
     * =====================================================
     */

    const info =
        getTransactionConfig(
            transaction
                .transactionType
        );

    const status =
        getStatusConfig(
            transaction.status
        );

    const StatusIcon =
        status.icon;

    /*
     * =====================================================
     * RENDER
     * =====================================================
     */

    return (
        <OceanPayLayout
            title="Chi tiết giao dịch"
        >
            <div className="mx-auto max-w-xl">

                <div
                    className="
                        overflow-hidden
                        rounded-[24px]
                        border
                        border-[#CBD9E6]/55
                        bg-white
                        shadow-[0_8px_30px_rgba(47,65,109,0.07)]
                    "
                >

                    {/* SUMMARY */}

                    <div
                        className="
                            relative
                            overflow-hidden
                            border-b
                            border-[#CBD9E6]/40
                            bg-[#F8FAFC]
                            px-6
                            py-7
                            text-center
                        "
                    >
                        <div className="pointer-events-none absolute -right-10 -top-12 h-32 w-32 rounded-full bg-[#CBD9E6]/20" />

                        <div
                            className={`
                                relative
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
                                size={
                                    20
                                }
                            />
                        </div>

                        <p
                            className={`
                                relative
                                mt-4
                                text-[24px]
                                font-extrabold
                                tracking-tight
                                ${info.amountClass}
                            `}
                        >
                            {info.sign}

                            {formatCurrency(
                                transaction.amount
                            )}
                        </p>

                        <p className="relative mt-1 text-[10px] font-bold text-[#2F416D]">
                            {info.name}
                        </p>

                        <span
                            className={`
                                relative
                                mt-2
                                inline-flex
                                rounded-full
                                px-3
                                py-1
                                text-[8px]
                                font-bold
                                ${status.badgeClass}
                            `}
                        >
                            {status.text}
                        </span>

                    </div>

                    {/* DETAIL */}

                    <div className="p-5 md:p-6">

                        <div className="mb-3 flex items-center gap-2">

                            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#F5EFEB] text-[#587C8D]">

                                <ReceiptText
                                    size={
                                        14
                                    }
                                />

                            </div>

                            <div>

                                <h3 className="text-[10px] font-extrabold text-[#2F416D]">
                                    Thông tin giao dịch
                                </h3>

                                <p className="mt-0.5 text-[8px] text-[#587C8D]/55">
                                    Chi tiết giao dịch OceanPay
                                </p>

                            </div>

                        </div>

                        <div
                            className="
                                overflow-hidden
                                rounded-2xl
                                border
                                border-[#CBD9E6]/55
                            "
                        >

                            <DetailRow
                                icon={
                                    CreditCard
                                }
                                label="Loại giao dịch"
                                value={
                                    info.name
                                }
                            />

                            <DetailRow
                                icon={
                                    Hash
                                }
                                label="Mã giao dịch"
                                value={
                                    transaction
                                        .referenceCode ||
                                    `#${transaction.transactionId}`
                                }
                            />

                            <DetailRow
                                icon={
                                    WalletCards
                                }
                                label="Số tiền"
                                value={formatCurrency(
                                    transaction.amount
                                )}
                                strong
                            />

                            <DetailRow
                                icon={
                                    Landmark
                                }
                                label="Phương thức"
                                value={getSourceName(
                                    transaction.source
                                )}
                            />

                            <DetailRow
                                icon={
                                    Clock3
                                }
                                label="Thời gian"
                                value={formatDateTime(
                                    transaction
                                        .createdAt
                                )}
                            />

                            <DetailRow
                                label="Trạng thái"
                                value={
                                    status.text
                                }
                                valueClassName={
                                    transaction
                                        .status ===
                                        "FAILED"
                                        ? "text-red-500"
                                        : "text-[#587C8D]"
                                }
                                strong
                            />

                            {transaction
                                .externalTransactionId && (

                                    <DetailRow
                                        icon={
                                            ReceiptText
                                        }
                                        label="Mã đối soát"
                                        value={
                                            transaction
                                                .externalTransactionId
                                        }
                                    />
                                )}

                        </div>

                        <button
                            type="button"
                            onClick={() =>
                                navigate(
                                    "/customer/oceanpay/transactions"
                                )
                            }
                            className="
                                mt-5
                                w-full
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
                            "
                        >
                            Quay lại lịch sử
                        </button>

                    </div>

                </div>

            </div>
        </OceanPayLayout>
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

                amountClass:
                    "text-[#2F416D]",
            };
    }
}

/*
 * =========================================================
 * STATUS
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
            Clock3,

        iconClass:
            "bg-amber-50 text-amber-600",

        badgeClass:
            "bg-amber-50 text-amber-600",
    };
}

/*
 * =========================================================
 * SOURCE
 * =========================================================
 */

function getSourceName(
    source
) {

    switch (
    source
    ) {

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
            return (
                source ||
                "--"
            );
    }
}

/*
 * =========================================================
 * DETAIL ROW
 * =========================================================
 */

function DetailRow({
    icon: Icon,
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
            <div className="flex items-center gap-2">

                {Icon && (

                    <Icon
                        size={
                            13
                        }
                        className="text-[#587C8D]/65"
                    />
                )}

                <span className="text-[9px] text-[#587C8D]/60">
                    {label}
                </span>

            </div>

            <span
                className={`
                    max-w-[65%]
                    break-words
                    text-right
                    text-[9px]
                    font-bold

                    ${strong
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
