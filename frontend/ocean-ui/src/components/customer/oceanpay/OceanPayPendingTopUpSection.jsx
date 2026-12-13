import {
    Clock3,
    QrCode,
} from "lucide-react";
import { parsePaymentTimestamp } from "../../../utils/paymentTime";

import {
    useEffect,
    useRef,
    useState,
} from "react";

export default function OceanPayPendingTopUpSection({
    transaction,
    onOpen,
    onExpired,
}) {
    const [
        remainingSeconds,
        setRemainingSeconds,
    ] = useState(
        getRemainingSeconds(
            transaction
                ?.expiresAt
        )
    );

    const expiredHandledRef =
        useRef(false);

    useEffect(() => {
        expiredHandledRef.current =
            false;

        const updateCountdown =
            () => {
                const seconds =
                    getRemainingSeconds(
                        transaction
                            ?.expiresAt
                    );

                setRemainingSeconds(
                    seconds
                );

                if (
                    seconds <=
                    0 &&
                    !expiredHandledRef
                        .current
                ) {
                    expiredHandledRef.current =
                        true;

                    onExpired?.();
                }
            };

        updateCountdown();

        const timer =
            setInterval(
                updateCountdown,
                1000
            );

        return () => {
            clearInterval(
                timer
            );
        };
    }, [
        transaction
            ?.expiresAt,
        onExpired,
    ]);

    if (
        !transaction
            ?.transactionId
    ) {
        return null;
    }

    return (
        <div
            className="
                mt-3
                overflow-hidden
                rounded-2xl
                border
                border-amber-200/70
                bg-gradient-to-br
                from-amber-50/70
                to-white
                shadow-[0_3px_14px_rgba(47,65,109,0.04)]
            "
        >
            <div className="flex items-center justify-between gap-4 p-4">
                <div className="flex min-w-0 items-center gap-3">
                    <div
                        className="
                            flex
                            h-10
                            w-10
                            shrink-0
                            items-center
                            justify-center
                            rounded-xl
                            bg-amber-100
                            text-amber-600
                        "
                    >
                        <Clock3
                            size={16}
                        />
                    </div>

                    <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                            <p className="text-[10px] font-extrabold text-[#2F416D]">
                                Nạp tiền đang chờ
                            </p>

                            <span
                                className="
                                    rounded-full
                                    bg-amber-100
                                    px-2
                                    py-0.5
                                    text-[6.5px]
                                    font-extrabold
                                    text-amber-600
                                "
                            >
                                PENDING
                            </span>
                        </div>

                        <p className="mt-0.5 text-[7.5px] text-[#587C8D]/50">
                            {transaction
                                ?.referenceCode ||
                                "--"}
                        </p>

                        <p className="mt-1 text-[11px] font-black text-[#2F416D]">
                            {formatCurrency(
                                transaction
                                    ?.amount
                            )}
                        </p>
                    </div>
                </div>

                <div className="shrink-0 text-right">
                    <p className="text-[7px] font-semibold text-[#587C8D]/50">
                        Còn lại
                    </p>

                    <p
                        className={`
                            mt-1
                            font-mono
                            text-[11px]
                            font-black

                            ${remainingSeconds <=
                                60
                                ? "text-red-500"
                                : "text-amber-600"
                            }
                        `}
                    >
                        {formatCountdown(
                            remainingSeconds
                        )}
                    </p>
                </div>
            </div>

            <div className="border-t border-amber-200/55 bg-white/65 px-4 py-3">
                <button
                    type="button"
                    onClick={
                        onOpen
                    }
                    className="
                        flex
                        w-full
                        items-center
                        justify-center
                        gap-2
                        rounded-xl
                        bg-[#2F416D]
                        py-2.5
                        text-[8.5px]
                        font-bold
                        text-white
                        transition
                        hover:bg-[#25365B]
                    "
                >
                    <QrCode
                        size={12}
                    />

                    Xem lại giao dịch
                </button>
            </div>
        </div>
    );
}

function getRemainingSeconds(
    expiresAt
) {
    if (
        !expiresAt
    ) {
        return 0;
    }

    // Dùng cùng cách đọc thời hạn với popup nạp tiền.
    const target = parsePaymentTimestamp(expiresAt);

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
}

function formatCountdown(
    seconds
) {
    const safeSeconds =
        Math.max(
            0,
            Number(
                seconds || 0
            )
        );

    const minutes =
        Math.floor(
            safeSeconds /
            60
        );

    const remainSeconds =
        safeSeconds %
        60;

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
