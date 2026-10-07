import {
    ArrowLeft,
    BadgeCheck,
    Check,
    Copy,
    Loader2,
    QrCode,
    RefreshCcw,
    ShieldCheck,
} from "lucide-react";

import {
    useCallback,
    useEffect,
    useRef,
    useState,
} from "react";

import {
    createOceanPayTopUp,
    getOceanPayErrorMessage,
    getOceanPayTopUpStatus,
} from "../../../api/OceanPayApi";

const QUICK_AMOUNTS = [
    100000,
    200000,
    500000,
    1000000,
];

const POLL_INTERVAL_MS =
    3000;

const MAX_POLL_ATTEMPTS =
    100;

const formatCurrency = (
    value
) => {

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
            value || 0
        )
    );
};

export default function OceanPayQrTopup({
    token,
    onBack,
    onClose,
    onSuccess,
}) {

    /*
     * =========================================================
     * SCREEN
     * =========================================================
     */

    const [
        screen,
        setScreen,
    ] = useState(
        "AMOUNT"
    );

    /*
     * =========================================================
     * AMOUNT
     * =========================================================
     */

    const [
        amount,
        setAmount,
    ] = useState("");

    /*
     * =========================================================
     * TRANSACTION
     * =========================================================
     */

    const [
        transaction,
        setTransaction,
    ] = useState(null);

    /*
     * =========================================================
     * UI STATE
     * =========================================================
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
        copied,
        setCopied,
    ] = useState("");

    /*
     * =========================================================
     * POLLING
     * =========================================================
     */

    const pollRef =
        useRef(null);

    const pollingRequestRef =
        useRef(false);

    const pollCountRef =
        useRef(0);

    const successHandledRef =
        useRef(false);

    /*
     * =========================================================
     * DERIVED
     * =========================================================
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
     * =========================================================
     * STOP POLLING
     * =========================================================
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

                pollingRequestRef.current =
                    false;
            },
            []
        );

    /*
     * =========================================================
     * CLEANUP
     * =========================================================
     */

    useEffect(() => {

        return () => {

            stopPolling();
        };

    }, [
        stopPolling,
    ]);

    /*
     * =========================================================
     * CREATE QR TOP UP
     * =========================================================
     */

    const handleCreateQr =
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
                                "QR",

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

                if (
                    !result
                        ?.qrCodeUrl
                ) {

                    throw new Error(
                        "Backend không trả về mã QR thanh toán."
                    );
                }

                setTransaction(
                    result
                );

                setScreen(
                    "QR"
                );

            } catch (err) {

                setError(
                    getOceanPayErrorMessage(
                        err,
                        "Không thể tạo mã QR nạp tiền."
                    )
                );

            } finally {

                setLoading(
                    false
                );
            }
        };

    /*
     * =========================================================
     * SUCCESS
     * =========================================================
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
     * =========================================================
     * CHECK STATUS
     * =========================================================
     */

    const checkStatus =
        useCallback(
            async (
                silent =
                    true
            ) => {

                if (
                    !transaction
                        ?.transactionId ||
                    pollingRequestRef
                        .current
                ) {

                    return;
                }

                try {

                    pollingRequestRef.current =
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
                            transaction
                                .transactionId,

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
                        String(
                            result
                                ?.status ||
                                ""
                        )
                            .trim()
                            .toUpperCase();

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
                        "FAILED"
                    ) {

                        stopPolling();

                        setError(
                            "Giao dịch nạp tiền thất bại."
                        );
                    }

                } catch (err) {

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

                    pollingRequestRef.current =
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
                stopPolling,
            ]
        );

    /*
     * =========================================================
     * POLLING QR
     * =========================================================
     */

    useEffect(() => {

        if (
            screen !==
                "QR" ||
            !transaction
                ?.transactionId
        ) {

            return undefined;
        }

        stopPolling();

        pollCountRef.current =
            0;

        pollRef.current =
            setInterval(
                async () => {

                    pollCountRef.current +=
                        1;

                    await checkStatus(
                        true
                    );

                    if (
                        pollCountRef.current >=
                        MAX_POLL_ATTEMPTS
                    ) {

                        stopPolling();

                        setError(
                            "OceanPay chưa nhận được xác nhận thanh toán. Bạn có thể kiểm tra trạng thái lại."
                        );
                    }

                },
                POLL_INTERVAL_MS
            );

        return () => {

            stopPolling();
        };

    }, [
        screen,
        transaction
            ?.transactionId,
        checkStatus,
        stopPolling,
    ]);

    /*
     * =========================================================
     * COPY
     * =========================================================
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

                setCopied(
                    field
                );

                setTimeout(
                    () => {

                        setCopied(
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
     * =========================================================
     * SUCCESS SCREEN
     * =========================================================
     */

    if (
        screen ===
        "SUCCESS"
    ) {

        return (
            <div className="p-5 md:p-6">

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
                            size={
                                27
                            }
                        />
                    </div>

                    <h3 className="mt-3 text-[12px] font-extrabold text-[#2F416D]">
                        Nạp tiền thành công
                    </h3>

                    <p className="mt-1 text-[23px] font-black text-[#2F416D]">
                        {formatCurrency(
                            transaction
                                ?.amount
                        )}
                    </p>

                    <p className="mt-1 text-[8.5px] text-[#587C8D]/60">
                        Số dư OceanPay đã được cập nhật.
                    </p>

                </div>

                <div className="mt-5 overflow-hidden rounded-2xl border border-[#CBD9E6]/55">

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

                </div>

                <button
                    type="button"
                    onClick={
                        onClose
                    }
                    className={
                        primaryButtonClass
                    }
                >
                    Hoàn tất
                </button>

            </div>
        );
    }

    /*
     * =========================================================
     * QR SCREEN
     * =========================================================
     */

    if (
        screen ===
        "QR"
    ) {

        return (
            <div className="p-5 md:p-6">

                <BackButton
                    onClick={() => {

                        stopPolling();

                        setError("");

                        setTransaction(
                            null
                        );

                        setScreen(
                            "AMOUNT"
                        );
                    }}
                />

                <div className="mt-4 rounded-2xl bg-[#F6F9FC] px-5 py-4 text-center">

                    <p className="text-[8.5px] font-semibold text-[#587C8D]/55">
                        Số tiền cần nạp
                    </p>

                    <p className="mt-1 text-[23px] font-black text-[#2F416D]">
                        {formatCurrency(
                            transaction
                                ?.amount
                        )}
                    </p>

                    <span
                        className="
                            mt-2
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
                            size={
                                10
                            }
                            className="animate-spin"
                        />

                        Đang chờ thanh toán
                    </span>

                </div>

                {/* QR THẬT */}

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
                                ?.qrCodeUrl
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

                <p className="mt-3 text-center text-[8px] leading-4 text-[#587C8D]/55">
                    Quét bằng ứng dụng ngân hàng. Số tiền và nội dung chuyển khoản đã được điền sẵn.
                </p>

                <div className="mt-5 overflow-hidden rounded-2xl border border-[#CBD9E6]/55">

                    <InfoRow
                        label="Ngân hàng"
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
                            copied ===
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
                            copied ===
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
                        size={
                            14
                        }
                        className="mt-0.5 shrink-0 text-[#587C8D]"
                    />

                    <p className="text-[8.5px] leading-5 text-[#587C8D]/75">
                        Không chỉnh sửa số tiền hoặc nội dung chuyển khoản. OceanPay sẽ tự động xác nhận sau khi nhận webhook từ SePay.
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
                            size={
                                13
                            }
                            className="animate-spin"
                        />

                    ) : (

                        <RefreshCcw
                            size={
                                13
                            }
                        />
                    )}

                    Kiểm tra trạng thái

                </button>

            </div>
        );
    }

    /*
     * =========================================================
     * AMOUNT SCREEN
     * =========================================================
     */

    return (
        <div className="p-5 md:p-6">

            <BackButton
                onClick={
                    onBack
                }
            />

            <div className="mt-5 text-center">

                <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-2xl bg-[#F5EFEB] text-[#2F416D]">

                    <QrCode
                        size={
                            18
                        }
                    />

                </div>

                <h3 className="mt-3 text-[11px] font-extrabold text-[#2F416D]">
                    Nạp tiền bằng QR
                </h3>

                <p className="mt-1 text-[8.5px] text-[#587C8D]/60">
                    Nhập số tiền, OceanPay sẽ tạo mã QR thanh toán.
                </p>

            </div>

            <div className="mt-5">

                <label className="text-[8.5px] font-bold text-[#2F416D]">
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

                    <span className="absolute right-4 top-1/2 -translate-y-1/2 text-[10px] font-bold text-[#587C8D]">
                        ₫
                    </span>

                </div>

                <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">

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

                <p className="mt-3 text-[8px] text-[#587C8D]/50">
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
                    handleCreateQr
                }
                className={
                    primaryButtonClass
                }
            >

                {loading ? (
                    <>
                        <Loader2
                            size={
                                13
                            }
                            className="animate-spin"
                        />

                        Đang tạo mã QR...
                    </>
                ) : (
                    <>
                        <QrCode
                            size={
                                13
                            }
                        />

                        Tạo mã QR
                    </>
                )}

            </button>

        </div>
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
                size={
                    13
                }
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

            <span className="shrink-0 text-[8.5px] text-[#587C8D]/60">
                {label}
            </span>

            <div className="flex min-w-0 items-center justify-end gap-2">

                <span className="break-all text-right text-[9px] font-bold text-[#2F416D]">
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
                        "
                    >

                        {copied ? (

                            <Check
                                size={
                                    12
                                }
                            />

                        ) : (

                            <Copy
                                size={
                                    12
                                }
                            />
                        )}

                    </button>
                )}

            </div>
        </div>
    );
}

function ErrorBox({
    children,
}) {

    return (
        <div className="mt-4 rounded-xl border border-red-100 bg-red-50 px-3.5 py-3 text-[8.5px] font-semibold leading-5 text-red-500">
            {children}
        </div>
    );
}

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