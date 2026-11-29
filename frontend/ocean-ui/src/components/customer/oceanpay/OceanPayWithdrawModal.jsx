import {
    useEffect,
    useMemo,
    useRef,
    useState,
} from "react";

import {
    ArrowUpRight,
    Check,
    Landmark,
    Loader2,
} from "lucide-react";

import OceanPayModal from "./OceanPayModal";

import {
    formatCurrency,
} from "../../../data/oceanPayMock";

import {
    createOceanPayWithdraw,
    getOceanPayErrorMessage,
    getOceanPayWithdrawStatus,
} from "../../../api/OceanPayApi";

export default function OceanPayWithdrawModal({
    open,
    token,
    balance = 0,
    bankAccounts = [],
    onClose,
    onDone,
}) {
    const [accountId, setAccountId] =
        useState(null);
    const [amount, setAmount] =
        useState("");
    const [pin, setPin] =
        useState("");
    const [loading, setLoading] =
        useState(false);
    const [error, setError] =
        useState("");
    const [result, setResult] =
        useState(null);

    const doneRef = useRef(false);

        const finish = () => {
        if (doneRef.current) {
            return;
        }

        doneRef.current = true;
        onDone?.();
    };

    const accounts = useMemo(
        () =>
            bankAccounts.filter(
                (a) =>
                    a.active !== false
            ),
        [bankAccounts]
    );

    /* Mỗi lần mở: reset form, chọn sẵn tài khoản đầu tiên */
    useEffect(() => {
        if (!open) {
            return;
        }

        setAmount("");
        setPin("");
        setError("");
        setResult(null);
        setLoading(false);
        doneRef.current = false;
        setAccountId(
            accounts[0]
                ?.bankAccountId ||
                null
        );
    }, [open]);

    /* Lệnh rút đang PENDING thì hỏi lại trạng thái mỗi 3 giây */
    useEffect(() => {
        if (
            !open ||
            !result?.transactionId ||
            result.status !==
                "PENDING"
        ) {
            return undefined;
        }

        let count = 0;

        const timer = setInterval(
            async () => {
                count += 1;

                try {
                    const data =
                        await getOceanPayWithdrawStatus(
                            token,
                            result.transactionId
                        );

                    setResult(data);

                    if (
                        data.status !==
                        "PENDING"
                    ) {
                        clearInterval(
                            timer
                        );
                        finish();
                    }
                } catch (err) {
                    console.error(
                        err
                    );
                }

                if (count >= 20) {
                    clearInterval(
                        timer
                    );
                }
            },
            3000
        );

        return () =>
            clearInterval(timer);
    }, [
        open,
        result?.transactionId,
        result?.status,
    ]);

    const handleClose = () => {
        if (result) {
            finish();
        }

        onClose?.();
    };

    const numericAmount =
        Number(amount || 0);

    const valid =
        accountId &&
        numericAmount >= 10000 &&
        numericAmount <= balance &&
        /^\d{6}$/.test(pin);

    const handleSubmit =
        async () => {
            if (
                !valid ||
                loading
            ) {
                return;
            }

            setLoading(true);
            setError("");

            try {
                const data =
                    await createOceanPayWithdraw(
                        token,
                        {
                            amount:
                                numericAmount,
                            bankAccountId:
                                accountId,
                            pin,
                        }
                    );

                setResult(data);

                if (
                    data.status !==
                    "PENDING"
                ) {
                    finish();
                }
            } catch (err) {
                setError(
                    getOceanPayErrorMessage(
                        err,
                        "Không thể tạo lệnh rút tiền."
                    )
                );
            } finally {
                setLoading(false);
            }
        };

    /* ---------- KẾT QUẢ ---------- */
    if (result) {
        const success =
            result.status ===
            "SUCCESS";
        const failed =
            result.status ===
                "FAILED" ||
            result.status ===
                "EXPIRED";

        return (
            <OceanPayModal
                open={open}
                onClose={
                    handleClose
                }
                title="Rút tiền"
                subtitle="Kết quả lệnh rút tiền."
            >
                <div className="p-5 text-center md:p-6">
                    <div
                        className={`mx-auto flex h-12 w-12 items-center justify-center rounded-full ${
                            success
                                ? "bg-emerald-50 text-emerald-600"
                                : failed
                                ? "bg-red-50 text-red-500"
                                : "bg-amber-50 text-amber-600"
                        }`}
                    >
                        {success ? (
                            <Check
                                size={22}
                            />
                        ) : (
                            <Loader2
                                size={22}
                                className={
                                    failed
                                        ? ""
                                        : "animate-spin"
                                }
                            />
                        )}
                    </div>

                    <p className="mt-3 text-sm font-bold text-[#1E3A5F]">
                        {success
                            ? "Rút tiền thành công"
                            : failed
                            ? "Rút tiền không thành công"
                            : "Đang xử lý lệnh rút tiền"}
                    </p>

                    <p className="mt-1 text-xs text-[#587C8D]">
                        {formatCurrency(
                            result.amount
                        )}{" "}
                        về{" "}
                        {result.bankName}{" "}
                        {result.accountNumber}
                    </p>

                    <p className="mt-1 text-[11px] text-[#587C8D]/70">
                        Mã lệnh:{" "}
                        {
                            result.referenceCode
                        }
                    </p>

                    <button
                        type="button"
                        onClick={
                            handleClose
                        }
                        className="mt-5 w-full rounded-2xl bg-[#2F4370] py-3 text-sm font-bold text-white"
                    >
                        Đóng
                    </button>
                </div>
            </OceanPayModal>
        );
    }

    /* ---------- FORM ---------- */
    return (
        <OceanPayModal
            open={open}
            onClose={
                handleClose
            }
            title="Rút tiền"
            subtitle="Chọn tài khoản nhận tiền và nhập số tiền bạn muốn rút."
        >
            <div className="space-y-4 p-5 md:p-6">
                <div className="rounded-2xl bg-[#FAF7F4] p-4">
                    <p className="text-[10px] text-[#587C8D]">
                        Số dư khả dụng
                    </p>
                    <p className="text-lg font-extrabold text-[#2F4370]">
                        {formatCurrency(
                            balance
                        )}
                    </p>
                </div>

                <div>
                    <p className="mb-2 text-[11px] font-semibold text-[#587C8D]">
                        Tài khoản nhận tiền
                    </p>

                    <div className="space-y-2">
                        {accounts.map(
                            (a) => (
                                <button
                                    key={
                                        a.bankAccountId
                                    }
                                    type="button"
                                    onClick={() =>
                                        setAccountId(
                                            a.bankAccountId
                                        )
                                    }
                                    className={`flex w-full items-center gap-3 rounded-2xl border p-3 text-left ${
                                        accountId ===
                                        a.bankAccountId
                                            ? "border-[#2F4370] bg-[#F5F8FC]"
                                            : "border-[#D9E6F2] bg-white"
                                    }`}
                                >
                                    <Landmark
                                        size={18}
                                        className="text-[#587C8D]"
                                    />
                                    <div className="min-w-0 flex-1">
                                        <p className="text-xs font-bold text-[#1E3A5F]">
                                            {
                                                a.bankName
                                            }{" "}
                                            ••••{" "}
                                            {String(
                                                a.accountNumber ||
                                                    ""
                                            ).slice(
                                                -4
                                            )}
                                        </p>
                                        <p className="truncate text-[10px] text-[#587C8D]">
                                            {
                                                a.accountHolderName
                                            }
                                        </p>
                                    </div>
                                    {accountId ===
                                        a.bankAccountId && (
                                        <Check
                                            size={16}
                                            className="text-[#2F4370]"
                                        />
                                    )}
                                </button>
                            )
                        )}
                    </div>
                </div>

                <div>
                    <p className="mb-2 text-[11px] font-semibold text-[#587C8D]">
                        Số tiền muốn rút
                    </p>
                    <input
                        inputMode="numeric"
                        value={amount}
                        onChange={(e) =>
                            setAmount(
                                e.target.value.replace(
                                    /\D/g,
                                    ""
                                )
                            )
                        }
                        placeholder="Tối thiểu 10.000"
                        className="w-full rounded-2xl border border-[#D9E6F2] px-4 py-3 text-sm outline-none focus:border-[#2F4370]"
                    />
                    {amount &&
                        numericAmount >
                            balance && (
                            <p className="mt-1 text-[10px] text-red-500">
                                Số tiền vượt quá số dư.
                            </p>
                        )}
                </div>

                <div>
                    <p className="mb-2 text-[11px] font-semibold text-[#587C8D]">
                        PIN OceanPay (6 số)
                    </p>
                    <input
                        type="password"
                        inputMode="numeric"
                        maxLength={6}
                        value={pin}
                        onChange={(e) =>
                            setPin(
                                e.target.value.replace(
                                    /\D/g,
                                    ""
                                )
                            )
                        }
                        placeholder="••••••"
                        className="w-full rounded-2xl border border-[#D9E6F2] px-4 py-3 text-sm tracking-widest outline-none focus:border-[#2F4370]"
                    />
                </div>

                {error && (
                    <p className="rounded-xl bg-red-50 px-3 py-2 text-[11px] text-red-600">
                        {error}
                    </p>
                )}

                <button
                    type="button"
                    disabled={
                        !valid ||
                        loading
                    }
                    onClick={
                        handleSubmit
                    }
                    className="flex w-full items-center justify-center gap-2 rounded-2xl bg-[#2F4370] py-3 text-sm font-bold text-white disabled:cursor-not-allowed disabled:opacity-50"
                >
                    {loading ? (
                        <Loader2
                            size={16}
                            className="animate-spin"
                        />
                    ) : (
                        <ArrowUpRight
                            size={16}
                        />
                    )}
                    Xác nhận rút tiền
                </button>
            </div>
        </OceanPayModal>
    );
}