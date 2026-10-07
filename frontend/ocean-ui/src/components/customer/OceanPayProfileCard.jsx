import {
    ChevronRight,
    WalletCards,
} from "lucide-react";

import { useNavigate } from "react-router-dom";

export default function OceanPayProfileCard() {
    const navigate = useNavigate();

    return (
        <button
            type="button"
            onClick={() =>
                navigate("/customer/oceanpay")
            }
            className="
                group
                relative
                w-full
                overflow-hidden
                rounded-2xl
                border
                border-[#CBD9E6]/70
                bg-white
                p-4
                text-left
                shadow-[0_4px_18px_rgba(47,65,109,0.05)]
                transition-all
                duration-200
                hover:-translate-y-0.5
                hover:border-[#587C8D]/35
                hover:shadow-[0_10px_28px_rgba(47,65,109,0.10)]
            "
        >
            <div
                className="
                    pointer-events-none
                    absolute
                    -right-7
                    -top-8
                    h-20
                    w-20
                    rounded-full
                    bg-[#CBD9E6]/20
                "
            />

            <div className="relative flex items-center gap-3.5">
                <div
                    className="
                        flex
                        h-11
                        w-11
                        shrink-0
                        items-center
                        justify-center
                        rounded-xl
                        bg-[#F5EFEB]
                        text-[#2F416D]
                        transition-all
                        group-hover:bg-[#2F416D]
                        group-hover:text-white
                    "
                >
                    <WalletCards size={19} />
                </div>

                <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                        <h3 className="text-[12px] font-extrabold text-[#2F416D]">
                            OceanPay
                        </h3>

                        <span
                            className="
                                rounded-full
                                bg-[#CBD9E6]/35
                                px-2
                                py-0.5
                                text-[7px]
                                font-bold
                                text-[#587C8D]
                            "
                        >
                            Ví Ocean
                        </span>
                    </div>

                    <p
                        className="
                            mt-1
                            text-[9px]
                            leading-4
                            text-[#587C8D]/70
                        "
                    >
                        Số dư, nạp tiền, rút tiền
                        và lịch sử giao dịch.
                    </p>
                </div>

                <div
                    className="
                        flex
                        h-8
                        w-8
                        shrink-0
                        items-center
                        justify-center
                        rounded-lg
                        text-[#587C8D]
                        transition
                        group-hover:bg-[#CBD9E6]/25
                        group-hover:text-[#2F416D]
                    "
                >
                    <ChevronRight
                        size={16}
                        className="
                            transition-transform
                            group-hover:translate-x-0.5
                        "
                    />
                </div>
            </div>
        </button>
    );
}