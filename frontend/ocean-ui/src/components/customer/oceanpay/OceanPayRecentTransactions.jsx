import {
    ArrowDownLeft,
    ArrowRight,
    ArrowUpRight,
    RefreshCcw,
} from "lucide-react";

export default function OceanPayRecentTransactions({
    transactions = [],
    onTransactionClick,
    onViewAll,
}) {
    return (
        <div className="mt-4">
            <div className="mb-2.5 flex items-center justify-between gap-3">
                <div>
                    <h4 className="text-[10px] font-extrabold text-[#2F416D]">
                        Giao dịch gần đây
                    </h4>

                    <p className="mt-0.5 text-[7.5px] text-[#587C8D]/50">
                        Các giao dịch OceanPay gần nhất.
                    </p>
                </div>

                <button
                    type="button"
                    onClick={
                        onViewAll
                    }
                    className="
                        flex
                        items-center
                        gap-1
                        rounded-lg
                        px-2
                        py-1.5
                        text-[8px]
                        font-bold
                        text-[#587C8D]
                        transition
                        hover:bg-[#CBD9E6]/20
                        hover:text-[#2F416D]
                    "
                >
                    Xem tất cả

                    <ArrowRight
                        size={11}
                    />
                </button>
            </div>

            {transactions.length >
            0 ? (
                <div
                    className="
                        overflow-hidden
                        rounded-2xl
                        border
                        border-[#CBD9E6]/55
                        bg-white
                    "
                >
                    {transactions.map(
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
                                    onTransactionClick?.(
                                        transaction
                                            .transactionId
                                    )
                                }
                            />
                        )
                    )}
                </div>
            ) : (
                <div
                    className="
                        rounded-2xl
                        border
                        border-dashed
                        border-[#CBD9E6]
                        bg-[#F8FAFC]
                        px-5
                        py-7
                        text-center
                    "
                >
                    <p className="text-[8.5px] font-semibold text-[#587C8D]/55">
                        Chưa có giao dịch hoàn tất hoặc thất bại.
                    </p>
                </div>
            )}
        </div>
    );
}

function TransactionRow({
    transaction,
    onClick,
}) {
    const type =
        transaction
            ?.transactionType;

    const status =
        transaction
            ?.status;

    const positive =
        type ===
            "TOP_UP" ||
        type ===
            "REFUND" ||
        type ===
            "RECEIVE";

    const failed =
        status ===
        "FAILED";

    return (
        <button
            type="button"
            onClick={
                onClick
            }
            className="
                flex
                w-full
                items-center
                gap-3
                border-b
                border-[#CBD9E6]/35
                px-3.5
                py-3
                text-left
                transition
                last:border-b-0
                hover:bg-[#F8FAFC]
            "
        >
            <div
                className={`
                    flex
                    h-9
                    w-9
                    shrink-0
                    items-center
                    justify-center
                    rounded-xl

                    ${
                        failed
                            ? "bg-red-50 text-red-500"
                            : positive
                              ? "bg-[#587C8D]/10 text-[#587C8D]"
                              : "bg-[#F5EFEB] text-[#2F416D]"
                    }
                `}
            >
                {failed ? (
                    <RefreshCcw
                        size={14}
                    />
                ) : positive ? (
                    <ArrowDownLeft
                        size={14}
                    />
                ) : (
                    <ArrowUpRight
                        size={14}
                    />
                )}
            </div>

            <div className="min-w-0 flex-1">
                <p className="text-[9px] font-extrabold text-[#2F416D]">
                    {type === "ADJUSTMENT" &&
                    transaction?.description
                        ? transaction.description
                        : getTransactionTitle(
                              type
                          )}
                </p>

                <p className="mt-0.5 text-[7.5px] text-[#587C8D]/50">
                    {formatDateTime(
                        transaction
                            ?.createdAt
                    )}
                </p>
            </div>

            <div className="shrink-0 text-right">
                <p
                    className={`
                        text-[9.5px]
                        font-extrabold

                        ${
                            failed
                                ? "text-red-500"
                                : positive
                                  ? "text-[#587C8D]"
                                  : "text-[#2F416D]"
                        }
                    `}
                >
                    {!failed &&
                        (positive
                            ? "+"
                            : "-")}

                    {formatCurrency(
                        transaction
                            ?.amount
                    )}
                </p>

                <p
                    className={`
                        mt-0.5
                        text-[7px]
                        font-semibold

                        ${
                            failed
                                ? "text-red-500"
                                : "text-[#587C8D]/55"
                        }
                    `}
                >
                    {failed
                        ? "Thất bại"
                        : "Thành công"}
                </p>
            </div>
        </button>
    );
}

function getTransactionTitle(
    type
) {
    switch (
        type
    ) {
        case "TOP_UP":
            return "Nạp tiền";

        case "WITHDRAW":
            return "Rút tiền";

        case "PAYMENT":
            return "Thanh toán dịch vụ";

        case "REFUND":
            return "Hoàn tiền";

        case "RECEIVE":
            return "Nhận tiền";

        case "ADJUSTMENT":
            return "Điều chỉnh số dư";

        default:
            return "Giao dịch OceanPay";
    }
}

function formatDateTime(
    value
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
            hour: "2-digit",
            minute: "2-digit",
            day: "2-digit",
            month: "2-digit",
        }
    ).format(
        date
    );
}

function formatCurrency(
    amount
) {
    return new Intl.NumberFormat(
        "vi-VN",
        {
            style: "currency",
            currency: "VND",
            maximumFractionDigits: 0,
        }
    ).format(
        Number(
            amount || 0
        )
    );
}