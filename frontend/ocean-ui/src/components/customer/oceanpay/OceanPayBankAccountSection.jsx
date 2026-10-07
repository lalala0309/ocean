import {
    ArrowRight,
    Landmark,
    Plus,
} from "lucide-react";

export default function OceanPayBankAccountSection({
    account,
    count = 0,
    onManage,
}) {
    const bankName =
        account?.bankName ||
        account?.bank_name ||
        account?.bankCode ||
        account?.bank_code ||
        "";

    const accountNumber =
        account?.accountNumber ||
        account?.account_number ||
        "";

    const accountHolder =
        account?.accountHolderName ||
        account?.account_holder_name ||
        "";

    return (
        <div
            className="
                relative
                mt-3
                overflow-hidden
                rounded-2xl
                border
                border-[#CBD9E6]/55
                bg-white
                px-4
                py-3
                shadow-[0_3px_14px_rgba(47,65,109,0.04)]
            "
        >
            <div
                className="
                    pointer-events-none
                    absolute
                    -right-8
                    -top-9
                    h-24
                    w-24
                    rounded-full
                    bg-[#CBD9E6]/15
                "
            />

            <div className="relative flex items-center gap-3">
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
                    <Landmark
                        size={17}
                    />
                </div>

                <div className="min-w-0 flex-1">
                    {account ? (
                        <>
                            <div className="flex flex-wrap items-center gap-2">
                                <p
                                    className="
                                        truncate
                                        text-[10px]
                                        font-extrabold
                                        text-[#2F416D]
                                    "
                                >
                                    {bankName}
                                </p>

                                <span
                                    className="
                                        rounded-full
                                        bg-[#CBD9E6]/30
                                        px-2
                                        py-0.5
                                        text-[6.5px]
                                        font-bold
                                        text-[#587C8D]
                                    "
                                >
                                    {count} tài khoản
                                </span>
                            </div>

                            <p
                                className="
                                    mt-0.5
                                    text-[8.5px]
                                    font-semibold
                                    text-[#587C8D]
                                "
                            >
                                {maskAccountNumber(
                                    accountNumber
                                )}
                            </p>

                            <p
                                className="
                                    mt-0.5
                                    truncate
                                    text-[7.5px]
                                    text-[#587C8D]/50
                                "
                            >
                                {accountHolder}
                            </p>
                        </>
                    ) : (
                        <>
                            <p className="text-[10px] font-extrabold text-[#2F416D]">
                                Tài khoản ngân hàng
                            </p>

                            <p className="mt-1 text-[8px] leading-4 text-[#587C8D]/55">
                                Chưa liên kết tài khoản ngân hàng.
                            </p>
                        </>
                    )}
                </div>

                <button
                    type="button"
                    onClick={
                        onManage
                    }
                    className="
                        flex
                        shrink-0
                        items-center
                        gap-1
                        rounded-lg
                        px-2.5
                        py-2
                        text-[8px]
                        font-bold
                        text-[#587C8D]
                        transition
                        hover:bg-[#F5EFEB]
                        hover:text-[#2F416D]
                    "
                >
                    {account
                        ? "Quản lý"
                        : "Liên kết"}

                    {account ? (
                        <ArrowRight
                            size={11}
                        />
                    ) : (
                        <Plus
                            size={11}
                        />
                    )}
                </button>
            </div>
        </div>
    );
}

function maskAccountNumber(
    value
) {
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
}