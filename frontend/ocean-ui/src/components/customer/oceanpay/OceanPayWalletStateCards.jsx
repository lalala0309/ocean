import {
    ArrowRight,
    ShieldCheck,
} from "lucide-react";

export function OceanPayNotActivated({
    onActivate,
}) {
    return (
        <div
            className="
                mt-3
                rounded-2xl
                border
                border-[#CBD9E6]/55
                bg-[#F8FAFC]
                p-4
            "
        >
            <div
                className="
                    flex
                    flex-col
                    gap-4
                    sm:flex-row
                    sm:items-center
                    sm:justify-between
                "
            >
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
                            bg-[#2F416D]
                            text-white
                        "
                    >
                        <ShieldCheck
                            size={17}
                        />
                    </div>

                    <div>
                        <div className="flex flex-wrap items-center gap-2">
                            <h4 className="text-[10px] font-extrabold text-[#2F416D]">
                                Kích hoạt OceanPay
                            </h4>

                            <span
                                className="
                                    rounded-full
                                    bg-amber-50
                                    px-2
                                    py-0.5
                                    text-[7px]
                                    font-bold
                                    text-amber-600
                                "
                            >
                                Chưa kích hoạt
                            </span>
                        </div>

                        <p className="mt-1 text-[8px] leading-4 text-[#587C8D]/60">
                            Xác minh email, CCCD và tạo mã PIN để sử dụng đầy đủ OceanPay.
                        </p>
                    </div>
                </div>

                <button
                    type="button"
                    onClick={
                        onActivate
                    }
                    className="
                        flex
                        shrink-0
                        items-center
                        justify-center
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
                    Kích hoạt ngay

                    <ArrowRight
                        size={11}
                    />
                </button>
            </div>
        </div>
    );
}

export function OceanPayLockedWallet({
    reason,
}) {
    return (
        <div
            className="
                rounded-[20px]
                border
                border-[#CBD9E6]/60
                bg-[#F5EFEB]/45
                px-6
                py-7
                text-center
            "
        >
            <div
                className="
                    mx-auto
                    flex
                    h-11
                    w-11
                    items-center
                    justify-center
                    rounded-2xl
                    bg-white
                    text-[#587C8D]
                    shadow-sm
                "
            >
                <ShieldCheck
                    size={19}
                />
            </div>

            <h3 className="mt-3 text-[11px] font-extrabold text-[#2F416D]">
                OceanPay đang tạm khóa
            </h3>

            <p className="mx-auto mt-1.5 max-w-sm text-[8.5px] leading-5 text-[#587C8D]/70">
                {reason ||
                    "Các chức năng tài chính hiện tạm thời không khả dụng."}
            </p>
        </div>
    );
}