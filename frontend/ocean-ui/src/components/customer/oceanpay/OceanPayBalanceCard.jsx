import {
    ArrowDownLeft,
    ArrowUpRight,
    Eye,
    EyeOff,
    WalletCards,
} from "lucide-react";

export default function OceanPayBalanceCard({
    balance,
    showBalance,
    onToggleBalance,
    onTopup,
    onWithdraw,
}) {
    return (
        <div
            className="
                relative
                overflow-hidden
                rounded-[22px]
                bg-[#2F416D]
                px-5
                py-4
                text-white
                shadow-[0_12px_30px_rgba(47,65,109,0.18)]
            "
        >
            {/* DECORATION */}

            <div
                className="
                    pointer-events-none
                    absolute
                    -right-8
                    -top-12
                    h-32
                    w-32
                    rounded-full
                    bg-[#CBD9E6]/15
                "
            />

            <div
                className="
                    pointer-events-none
                    absolute
                    -bottom-16
                    right-20
                    h-32
                    w-32
                    rounded-full
                    bg-[#587C8D]/25
                "
            />

            <div className="relative">
                {/* BALANCE */}

                <div className="flex flex-col items-center text-center">
                    <div className="flex items-center gap-1.5 text-[#CBD9E6]">
                        <WalletCards
                            size={13}
                        />

                        <span className="text-[8.5px] font-semibold">
                            Số dư tài khoản Ocean
                        </span>
                    </div>

                    <div className="mt-1 flex items-center justify-center gap-1.5">
                        <p
                            className="
                                text-[24px]
                                font-extrabold
                                tracking-tight
                                md:text-[27px]
                            "
                        >
                            {showBalance
                                ? formatCurrency(
                                      balance
                                  )
                                : "•••••••• ₫"}
                        </p>

                        <button
                            type="button"
                            onClick={
                                onToggleBalance
                            }
                            title={
                                showBalance
                                    ? "Ẩn số dư"
                                    : "Hiện số dư"
                            }
                            className="
                                flex
                                h-7
                                w-7
                                items-center
                                justify-center
                                rounded-lg
                                text-[#CBD9E6]
                                transition
                                hover:bg-white/10
                                hover:text-white
                            "
                        >
                            {showBalance ? (
                                <Eye
                                    size={14}
                                />
                            ) : (
                                <EyeOff
                                    size={14}
                                />
                            )}
                        </button>
                    </div>
                </div>

                {/* ACTIONS */}

                <div className="mx-auto mt-3 max-w-xl">
                    <div className="grid grid-cols-2 gap-2.5">
                        <button
                            type="button"
                            onClick={
                                onTopup
                            }
                            className="
                                flex
                                items-center
                                justify-center
                                gap-2
                                rounded-xl
                                bg-white
                                px-4
                                py-2.5
                                text-[8.5px]
                                font-bold
                                text-[#2F416D]
                                shadow-sm
                                transition-all
                                hover:-translate-y-0.5
                                hover:bg-[#F8FAFC]
                            "
                        >
                            <ArrowDownLeft
                                size={13}
                                className="text-[#587C8D]"
                            />

                            Nạp tiền
                        </button>

                        <button
                            type="button"
                            onClick={
                                onWithdraw
                            }
                            className="
                                flex
                                items-center
                                justify-center
                                gap-2
                                rounded-xl
                                border
                                border-[#CBD9E6]/35
                                bg-white/10
                                px-4
                                py-2.5
                                text-[8.5px]
                                font-bold
                                text-white
                                backdrop-blur-sm
                                transition-all
                                hover:-translate-y-0.5
                                hover:bg-white/15
                            "
                        >
                            <ArrowUpRight
                                size={13}
                            />

                            Rút tiền
                        </button>
                    </div>
                </div>
            </div>
        </div>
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