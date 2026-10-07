import {
    ArrowLeft,
    ArrowUpRight,
    Building2,
    Check,
    ChevronDown,
    ChevronRight,
    Landmark,
    Plus,
    ShieldCheck,
    Trash2,
    UserRound,
    WalletCards,
} from "lucide-react";

import {
    useEffect,
    useMemo,
    useState,
} from "react";

import OceanPayModal from "./OceanPayModal";

import {
    MOCK_BANKS,
    formatCurrency,
} from "../../../data/oceanPayMock";

import {
    addOceanPayBankAccount,
    deleteOceanPayBankAccount,
    getOceanPayBankAccounts,
    getOceanPayDefaultBankAccount,
    maskOceanPayBankAccount,
    setOceanPayDefaultBankId,
} from "../../../data/oceanPayBankStorage";

export default function OceanPayWithdrawModal({
    open,
    onClose,
    balance = 0,
    initialScreen = "WITHDRAW",
}) {
    const [
        screen,
        setScreen,
    ] = useState(
        initialScreen
    );

    const [
        amount,
        setAmount,
    ] = useState("");

    const [
        bankAccounts,
        setBankAccounts,
    ] = useState([]);

    const [
        selectedAccountId,
        setSelectedAccountId,
    ] = useState(null);

    const [
        confirming,
        setConfirming,
    ] = useState(false);

    const [
        deletingAccount,
        setDeletingAccount,
    ] = useState(null);

    const [
        newBankCode,
        setNewBankCode,
    ] = useState("");

    const [
        newAccountNumber,
        setNewAccountNumber,
    ] = useState("");

    const [
        newAccountName,
        setNewAccountName,
    ] = useState("");

    const [
        formError,
        setFormError,
    ] = useState("");

    /*
     * =========================================================
     * LOAD
     * =========================================================
     */

    const loadAccounts =
        () => {
            const accounts =
                getOceanPayBankAccounts();

            const defaultAccount =
                getOceanPayDefaultBankAccount();

            setBankAccounts(
                accounts
            );

            setSelectedAccountId(
                defaultAccount
                    ?.id ||
                    null
            );
        };

    useEffect(() => {
        if (!open) {
            return;
        }

        loadAccounts();

        setScreen(
            initialScreen
        );

        setAmount("");

        setConfirming(
            false
        );

        setDeletingAccount(
            null
        );

        resetAccountForm();
    }, [
        open,
        initialScreen,
    ]);

    /*
     * =========================================================
     * HELPERS
     * =========================================================
     */

    const resetAccountForm =
        () => {
            setNewBankCode(
                ""
            );

            setNewAccountNumber(
                ""
            );

            setNewAccountName(
                ""
            );

            setFormError(
                ""
            );
        };

    const handleClose =
        () => {
            setAmount("");

            setConfirming(
                false
            );

            setDeletingAccount(
                null
            );

            resetAccountForm();

            onClose?.();
        };

    const selectedAccount =
        useMemo(
            () =>
                bankAccounts.find(
                    (
                        account
                    ) =>
                        account.id ===
                        selectedAccountId
                ) ||
                null,
            [
                bankAccounts,
                selectedAccountId,
            ]
        );

    const numericAmount =
        Number(
            amount || 0
        );

    const valid =
        Boolean(
            selectedAccount &&
                numericAmount >
                    0 &&
                numericAmount <=
                    balance
        );

    const selectedNewBank =
        MOCK_BANKS.find(
            (bank) =>
                bank.code ===
                newBankCode
        );

    const canSaveNewAccount =
        Boolean(
            newBankCode &&
                newAccountNumber.trim() &&
                newAccountName.trim()
        );

    /*
     * =========================================================
     * CHỌN MẶC ĐỊNH
     * =========================================================
     */

    const chooseAccount = (
        account
    ) => {
        setSelectedAccountId(
            account.id
        );

        setOceanPayDefaultBankId(
            account.id
        );

        if (
            initialScreen ===
            "WITHDRAW"
        ) {
            setScreen(
                "WITHDRAW"
            );
        }
    };

    /*
     * =========================================================
     * ADD
     * =========================================================
     */

    const handleSaveNewAccount =
        () => {
            if (
                !canSaveNewAccount
            ) {
                return;
            }

            const result =
                addOceanPayBankAccount(
                    {
                        bankCode:
                            newBankCode,

                        bankName:
                            selectedNewBank
                                ?.name ||
                            newBankCode,

                        accountNumber:
                            newAccountNumber.trim(),

                        accountName:
                            newAccountName
                                .trim()
                                .toUpperCase(),
                    },
                    true
                );

            if (
                !result.success
            ) {
                setFormError(
                    "Tài khoản ngân hàng này đã được liên kết."
                );

                return;
            }

            loadAccounts();

            setSelectedAccountId(
                result.account.id
            );

            resetAccountForm();

            setScreen(
                "ACCOUNT_LIST"
            );
        };

    /*
     * =========================================================
     * DELETE
     * =========================================================
     */

    const confirmDeleteAccount =
        () => {
            if (
                !deletingAccount
            ) {
                return;
            }

            deleteOceanPayBankAccount(
                deletingAccount.id
            );

            setDeletingAccount(
                null
            );

            loadAccounts();
        };

    /*
     * =========================================================
     * DELETE CONFIRM
     * =========================================================
     */

    if (
        deletingAccount
    ) {
        return (
            <OceanPayModal
                open={open}
                onClose={() =>
                    setDeletingAccount(
                        null
                    )
                }
                maxWidth="max-w-md"
                title="Xóa liên kết"
                subtitle="Tài khoản ngân hàng sẽ được gỡ khỏi OceanPay."
            >
                <div className="p-5 md:p-6">
                    <div className="text-center">
                        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-red-50 text-red-500">
                            <Trash2
                                size={
                                    19
                                }
                            />
                        </div>

                        <h3 className="mt-3 text-[12px] font-extrabold text-[#2F416D]">
                            Xóa liên kết
                            tài khoản?
                        </h3>

                        <p className="mx-auto mt-1.5 max-w-sm text-[8.5px] leading-5 text-[#587C8D]/65">
                            Tài khoản này
                            sẽ không còn
                            được sử dụng
                            cho các giao
                            dịch OceanPay.
                        </p>
                    </div>

                    <div className="mt-5 rounded-2xl border border-[#CBD9E6]/55 bg-[#F8FAFC] p-4">
                        <div className="flex items-center gap-3">
                            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white text-[#2F416D] shadow-sm">
                                <Landmark
                                    size={
                                        17
                                    }
                                />
                            </div>

                            <div className="min-w-0">
                                <p className="text-[10.5px] font-extrabold text-[#2F416D]">
                                    {
                                        deletingAccount.bankName
                                    }
                                </p>

                                <p className="mt-0.5 text-[9px] font-semibold text-[#587C8D]">
                                    {maskOceanPayBankAccount(
                                        deletingAccount.accountNumber
                                    )}
                                </p>

                                <p className="mt-0.5 truncate text-[8px] text-[#587C8D]/55">
                                    {
                                        deletingAccount.accountName
                                    }
                                </p>
                            </div>
                        </div>
                    </div>

                    <div className="mt-5 grid grid-cols-2 gap-2.5">
                        <button
                            type="button"
                            onClick={() =>
                                setDeletingAccount(
                                    null
                                )
                            }
                            className="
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
                            "
                        >
                            Hủy
                        </button>

                        <button
                            type="button"
                            onClick={
                                confirmDeleteAccount
                            }
                            className="
                                flex
                                items-center
                                justify-center
                                gap-1.5
                                rounded-xl
                                bg-red-500
                                py-3
                                text-[9px]
                                font-bold
                                text-white
                                transition
                                hover:bg-red-600
                            "
                        >
                            <Trash2
                                size={
                                    12
                                }
                            />

                            Xóa liên kết
                        </button>
                    </div>
                </div>
            </OceanPayModal>
        );
    }

    /*
     * =========================================================
     * ACCOUNT LIST
     * =========================================================
     */

    if (
        screen ===
        "ACCOUNT_LIST"
    ) {
        return (
            <OceanPayModal
                open={open}
                onClose={
                    handleClose
                }
                title="Tài khoản ngân hàng"
                subtitle="Quản lý tài khoản ngân hàng liên kết với OceanPay."
            >
                <div className="p-5 md:p-6">
                    <BackButton
                        onClick={() => {
                            if (
                                initialScreen ===
                                "ACCOUNT_LIST"
                            ) {
                                handleClose();

                                return;
                            }

                            setScreen(
                                "WITHDRAW"
                            );
                        }}
                    />

                    {bankAccounts.length >
                    0 ? (
                        <div className="mt-4 space-y-2.5">
                            {bankAccounts.map(
                                (
                                    account
                                ) => (
                                    <AccountOption
                                        key={
                                            account.id
                                        }
                                        account={
                                            account
                                        }
                                        selected={
                                            account.id ===
                                            selectedAccountId
                                        }
                                        onSelect={() =>
                                            chooseAccount(
                                                account
                                            )
                                        }
                                        onDelete={() =>
                                            setDeletingAccount(
                                                account
                                            )
                                        }
                                    />
                                )
                            )}
                        </div>
                    ) : (
                        <EmptyAccounts />
                    )}

                    <button
                        type="button"
                        onClick={() => {
                            resetAccountForm();

                            setScreen(
                                "ADD_ACCOUNT"
                            );
                        }}
                        className="
                            mt-4
                            flex
                            w-full
                            items-center
                            justify-center
                            gap-2
                            rounded-2xl
                            border
                            border-dashed
                            border-[#CBD9E6]
                            bg-[#F5EFEB]/35
                            px-4
                            py-3.5
                            text-[9px]
                            font-bold
                            text-[#587C8D]
                            transition
                            hover:border-[#587C8D]/50
                            hover:bg-[#F5EFEB]/60
                            hover:text-[#2F416D]
                        "
                    >
                        <Plus
                            size={
                                14
                            }
                        />

                        Thêm tài khoản
                        ngân hàng
                    </button>
                </div>
            </OceanPayModal>
        );
    }

    /*
     * =========================================================
     * ADD ACCOUNT
     * =========================================================
     */

    if (
        screen ===
        "ADD_ACCOUNT"
    ) {
        return (
            <OceanPayModal
                open={open}
                onClose={
                    handleClose
                }
                title="Thêm tài khoản ngân hàng"
                subtitle="Liên kết tài khoản để sử dụng với OceanPay."
            >
                <div className="p-5 md:p-6">
                    <BackButton
                        onClick={() =>
                            setScreen(
                                "ACCOUNT_LIST"
                            )
                        }
                    />

                    <div className="mt-5">
                        <FormLabel>
                            Ngân hàng
                        </FormLabel>

                        <div className="relative mt-2">
                            <Building2
                                size={
                                    15
                                }
                                className="
                                    absolute
                                    left-3.5
                                    top-1/2
                                    -translate-y-1/2
                                    text-[#587C8D]
                                "
                            />

                            <select
                                value={
                                    newBankCode
                                }
                                onChange={(
                                    event
                                ) =>
                                    setNewBankCode(
                                        event
                                            .target
                                            .value
                                    )
                                }
                                className="
                                    w-full
                                    appearance-none
                                    rounded-xl
                                    border
                                    border-[#CBD9E6]/75
                                    bg-[#F8FAFC]
                                    py-3.5
                                    pl-10
                                    pr-10
                                    text-[10px]
                                    font-semibold
                                    text-[#2F416D]
                                    outline-none
                                    focus:border-[#587C8D]/60
                                    focus:bg-white
                                "
                            >
                                <option value="">
                                    Chọn ngân
                                    hàng
                                </option>

                                {MOCK_BANKS.map(
                                    (
                                        bank
                                    ) => (
                                        <option
                                            key={
                                                bank.code
                                            }
                                            value={
                                                bank.code
                                            }
                                        >
                                            {
                                                bank.name
                                            }
                                        </option>
                                    )
                                )}
                            </select>

                            <ChevronDown
                                size={
                                    14
                                }
                                className="
                                    pointer-events-none
                                    absolute
                                    right-3.5
                                    top-1/2
                                    -translate-y-1/2
                                    text-[#587C8D]/55
                                "
                            />
                        </div>
                    </div>

                    <div className="mt-4">
                        <FormLabel>
                            Tên chủ tài
                            khoản
                        </FormLabel>

                        <div className="relative mt-2">
                            <UserRound
                                size={
                                    15
                                }
                                className="
                                    absolute
                                    left-3.5
                                    top-1/2
                                    -translate-y-1/2
                                    text-[#587C8D]
                                "
                            />

                            <input
                                value={
                                    newAccountName
                                }
                                onChange={(
                                    event
                                ) =>
                                    setNewAccountName(
                                        event.target.value.toUpperCase()
                                    )
                                }
                                placeholder="NGUYEN VAN A"
                                className="
                                    w-full
                                    rounded-xl
                                    border
                                    border-[#CBD9E6]/75
                                    bg-[#F8FAFC]
                                    py-3.5
                                    pl-10
                                    pr-4
                                    text-[10px]
                                    font-semibold
                                    uppercase
                                    text-[#2F416D]
                                    outline-none
                                    placeholder:text-[#587C8D]/35
                                    focus:border-[#587C8D]/60
                                    focus:bg-white
                                "
                            />
                        </div>
                    </div>

                    <div className="mt-4">
                        <FormLabel>
                            Số tài khoản
                        </FormLabel>

                        <input
                            inputMode="numeric"
                            value={
                                newAccountNumber
                            }
                            onChange={(
                                event
                            ) =>
                                setNewAccountNumber(
                                    event.target.value.replace(
                                        /\D/g,
                                        ""
                                    )
                                )
                            }
                            placeholder="Nhập số tài khoản"
                            className={
                                inputClass
                            }
                        />
                    </div>

                    {formError && (
                        <p className="mt-3 text-[8px] font-semibold text-red-500">
                            {
                                formError
                            }
                        </p>
                    )}

                    <div className="mt-5 flex gap-3 rounded-xl border border-[#CBD9E6]/45 bg-[#F5EFEB]/35 p-4">
                        <ShieldCheck
                            size={
                                16
                            }
                            className="mt-0.5 shrink-0 text-[#587C8D]"
                        />

                        <p className="text-[9px] leading-5 text-[#587C8D]/80">
                            Tài khoản sau
                            khi liên kết
                            có thể sử dụng
                            chung cho nạp
                            tiền và rút
                            tiền trên
                            OceanPay.
                        </p>
                    </div>

                    <button
                        type="button"
                        disabled={
                            !canSaveNewAccount
                        }
                        onClick={
                            handleSaveNewAccount
                        }
                        className="
                            mt-6
                            w-full
                            rounded-xl
                            bg-[#2F416D]
                            py-3.5
                            text-[10px]
                            font-bold
                            text-white
                            transition
                            hover:bg-[#25365B]
                            disabled:cursor-not-allowed
                            disabled:opacity-40
                        "
                    >
                        Liên kết tài
                        khoản
                    </button>
                </div>
            </OceanPayModal>
        );
    }

    /*
     * =========================================================
     * CONFIRM WITHDRAW
     * =========================================================
     */

    if (confirming) {
        return (
            <OceanPayModal
                open={open}
                onClose={
                    handleClose
                }
                title="Xác nhận rút tiền"
                subtitle="Kiểm tra kỹ thông tin trước khi xác nhận giao dịch."
            >
                <div className="p-5 md:p-6">
                    <div className="text-center">
                        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#F5EFEB] text-[#2F416D]">
                            <ArrowUpRight
                                size={
                                    20
                                }
                            />
                        </div>

                        <p className="mt-3 text-[8px] font-semibold text-[#587C8D]/60">
                            Số tiền rút
                        </p>

                        <p className="mt-1 text-[22px] font-extrabold text-[#2F416D]">
                            {formatCurrency(
                                numericAmount
                            )}
                        </p>
                    </div>

                    <div className="mt-6 overflow-hidden rounded-2xl border border-[#CBD9E6]/55">
                        <ConfirmRow
                            label="Ngân hàng"
                            value={
                                selectedAccount
                                    ?.bankName ||
                                "--"
                            }
                        />

                        <ConfirmRow
                            label="Số tài khoản"
                            value={maskOceanPayBankAccount(
                                selectedAccount
                                    ?.accountNumber
                            )}
                        />

                        <ConfirmRow
                            label="Chủ tài khoản"
                            value={
                                selectedAccount
                                    ?.accountName ||
                                "--"
                            }
                        />

                        <ConfirmRow
                            label="Số dư hiện tại"
                            value={formatCurrency(
                                balance
                            )}
                        />

                        <ConfirmRow
                            label="Số tiền rút"
                            value={formatCurrency(
                                numericAmount
                            )}
                        />

                        <ConfirmRow
                            label="Số dư còn lại"
                            value={formatCurrency(
                                balance -
                                    numericAmount
                            )}
                            strong
                        />
                    </div>

                    <div className="mt-5 grid grid-cols-2 gap-2.5">
                        <button
                            type="button"
                            onClick={() =>
                                setConfirming(
                                    false
                                )
                            }
                            className="
                                rounded-xl
                                border
                                border-[#CBD9E6]
                                bg-white
                                py-3
                                text-[9px]
                                font-bold
                                text-[#587C8D]
                            "
                        >
                            Quay lại
                        </button>

                        <button
                            type="button"
                            onClick={
                                handleClose
                            }
                            className="
                                rounded-xl
                                bg-[#2F416D]
                                py-3
                                text-[9px]
                                font-bold
                                text-white
                            "
                        >
                            Xác nhận rút
                        </button>
                    </div>
                </div>
            </OceanPayModal>
        );
    }

    /*
     * =========================================================
     * WITHDRAW
     * =========================================================
     */

    return (
        <OceanPayModal
            open={open}
            onClose={
                handleClose
            }
            title="Rút tiền"
            subtitle="Chọn tài khoản nhận tiền và nhập số tiền bạn muốn rút."
        >
            <div className="p-5 md:p-6">
                <div className="flex items-center gap-3 rounded-2xl border border-[#CBD9E6]/55 bg-[#F5EFEB]/35 p-4">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white text-[#587C8D] shadow-sm">
                        <WalletCards
                            size={
                                17
                            }
                        />
                    </div>

                    <div>
                        <p className="text-[8px] font-semibold text-[#587C8D]/55">
                            Số dư khả dụng
                        </p>

                        <p className="mt-0.5 text-[16px] font-extrabold text-[#2F416D]">
                            {formatCurrency(
                                balance
                            )}
                        </p>
                    </div>
                </div>

                <div className="mt-5">
                    <div className="flex items-center justify-between">
                        <FormLabel>
                            Tài khoản
                            nhận tiền
                        </FormLabel>

                        <button
                            type="button"
                            onClick={() =>
                                setScreen(
                                    "ACCOUNT_LIST"
                                )
                            }
                            className="text-[8px] font-bold text-[#587C8D] hover:text-[#2F416D]"
                        >
                            Quản lý liên
                            kết
                        </button>
                    </div>

                    <button
                        type="button"
                        onClick={() =>
                            setScreen(
                                "ACCOUNT_LIST"
                            )
                        }
                        className="
                            group
                            mt-2
                            flex
                            w-full
                            items-center
                            gap-3
                            rounded-2xl
                            border
                            border-[#CBD9E6]/70
                            bg-white
                            p-4
                            text-left
                            transition
                            hover:border-[#587C8D]/45
                        "
                    >
                        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#F5EFEB] text-[#2F416D]">
                            <Landmark
                                size={
                                    18
                                }
                            />
                        </div>

                        <div className="min-w-0 flex-1">
                            {selectedAccount ? (
                                <>
                                    <div className="flex flex-wrap items-center gap-2">
                                        <p className="text-[11px] font-extrabold text-[#2F416D]">
                                            {
                                                selectedAccount.bankName
                                            }
                                        </p>

                                        <span className="rounded-full bg-[#CBD9E6]/35 px-2 py-0.5 text-[7px] font-bold text-[#587C8D]">
                                            Mặc định
                                        </span>
                                    </div>

                                    <p className="mt-1 text-[9px] font-semibold text-[#587C8D]">
                                        {maskOceanPayBankAccount(
                                            selectedAccount.accountNumber
                                        )}
                                    </p>

                                    <p className="mt-0.5 truncate text-[8px] text-[#587C8D]/55">
                                        {
                                            selectedAccount.accountName
                                        }
                                    </p>
                                </>
                            ) : (
                                <>
                                    <p className="text-[11px] font-extrabold text-[#2F416D]">
                                        Liên kết tài
                                        khoản
                                    </p>

                                    <p className="mt-1 text-[8px] text-[#587C8D]/55">
                                        Chưa có tài
                                        khoản ngân
                                        hàng.
                                    </p>
                                </>
                            )}
                        </div>

                        <ChevronRight
                            size={
                                16
                            }
                            className="shrink-0 text-[#CBD9E6]"
                        />
                    </button>
                </div>

                <div className="mt-5">
                    <FormLabel>
                        Số tiền muốn rút
                    </FormLabel>

                    <div className="mt-2 flex items-center rounded-2xl border border-[#CBD9E6]/70 bg-[#F8FAFC] px-4">
                        <input
                            type="number"
                            min="0"
                            value={
                                amount
                            }
                            onChange={(
                                event
                            ) =>
                                setAmount(
                                    event
                                        .target
                                        .value
                                )
                            }
                            placeholder="0"
                            className="
                                min-w-0
                                flex-1
                                bg-transparent
                                py-4
                                text-[21px]
                                font-extrabold
                                text-[#2F416D]
                                outline-none
                            "
                        />

                        <span className="text-[9px] font-bold text-[#587C8D]/60">
                            VND
                        </span>
                    </div>

                    {numericAmount >
                        balance && (
                        <p className="mt-2 text-[8px] font-semibold text-red-500">
                            Số tiền rút
                            vượt quá số dư
                            khả dụng.
                        </p>
                    )}

                    {!selectedAccount && (
                        <p className="mt-2 text-[8px] font-semibold text-amber-600">
                            Vui lòng liên
                            kết tài khoản
                            ngân hàng
                            trước khi rút
                            tiền.
                        </p>
                    )}
                </div>

                <button
                    type="button"
                    disabled={
                        !valid
                    }
                    onClick={() =>
                        setConfirming(
                            true
                        )
                    }
                    className="
                        mt-6
                        w-full
                        rounded-xl
                        bg-[#2F416D]
                        py-3.5
                        text-[10px]
                        font-bold
                        text-white
                        transition
                        hover:bg-[#25365B]
                        disabled:cursor-not-allowed
                        disabled:opacity-40
                    "
                >
                    Tiếp tục
                </button>
            </div>
        </OceanPayModal>
    );
}

/*
 * =========================================================
 * ACCOUNT OPTION
 * =========================================================
 */

function AccountOption({
    account,
    selected,
    onSelect,
    onDelete,
}) {
    return (
        <div
            className={`
                flex
                items-center
                gap-2
                rounded-2xl
                border
                p-3

                ${
                    selected
                        ? "border-[#587C8D]/55 bg-[#CBD9E6]/18"
                        : "border-[#CBD9E6]/55 bg-white"
                }
            `}
        >
            <button
                type="button"
                onClick={
                    onSelect
                }
                className="flex min-w-0 flex-1 items-center gap-3 text-left"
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

                        ${
                            selected
                                ? "bg-[#2F416D] text-white"
                                : "bg-[#F5EFEB] text-[#587C8D]"
                        }
                    `}
                >
                    <Landmark
                        size={
                            17
                        }
                    />
                </div>

                <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                        <p className="text-[10.5px] font-extrabold text-[#2F416D]">
                            {
                                account.bankName
                            }
                        </p>

                        {selected && (
                            <span className="rounded-full bg-[#587C8D]/10 px-2 py-0.5 text-[7px] font-bold text-[#587C8D]">
                                Mặc định
                            </span>
                        )}
                    </div>

                    <p className="mt-0.5 text-[8.5px] font-semibold text-[#587C8D]">
                        {maskOceanPayBankAccount(
                            account.accountNumber
                        )}
                    </p>

                    <p className="mt-0.5 truncate text-[7.5px] text-[#587C8D]/55">
                        {
                            account.accountName
                        }
                    </p>
                </div>

                <div
                    className={`
                        flex
                        h-5
                        w-5
                        shrink-0
                        items-center
                        justify-center
                        rounded-full
                        border

                        ${
                            selected
                                ? "border-[#2F416D] bg-[#2F416D] text-white"
                                : "border-[#CBD9E6]"
                        }
                    `}
                >
                    {selected && (
                        <Check
                            size={
                                11
                            }
                        />
                    )}
                </div>
            </button>

            <div className="mx-1 h-7 w-px bg-[#CBD9E6]/45" />

            <button
                type="button"
                onClick={
                    onDelete
                }
                title="Xóa liên kết"
                className="
                    flex
                    h-9
                    w-9
                    shrink-0
                    items-center
                    justify-center
                    rounded-xl
                    text-[#587C8D]/55
                    transition
                    hover:bg-red-50
                    hover:text-red-500
                "
            >
                <Trash2
                    size={
                        14
                    }
                />
            </button>
        </div>
    );
}

function EmptyAccounts() {
    return (
        <div className="mt-4 rounded-2xl border border-dashed border-[#CBD9E6] bg-[#F8FAFC] px-5 py-7 text-center">
            <div className="mx-auto flex h-10 w-10 items-center justify-center rounded-xl bg-white text-[#587C8D] shadow-sm">
                <Landmark
                    size={
                        17
                    }
                />
            </div>

            <p className="mt-3 text-[10px] font-extrabold text-[#2F416D]">
                Chưa có tài khoản
                ngân hàng
            </p>

            <p className="mx-auto mt-1 max-w-sm text-[8px] leading-4 text-[#587C8D]/55">
                Thêm tài khoản để
                sử dụng cho các giao
                dịch OceanPay.
            </p>
        </div>
    );
}

function BackButton({
    onClick,
}) {
    return (
        <button
            type="button"
            onClick={
                onClick
            }
            className="flex items-center gap-1.5 text-[9px] font-bold text-[#587C8D] hover:text-[#2F416D]"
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

function FormLabel({
    children,
}) {
    return (
        <label className="text-[9px] font-bold text-[#2F416D]/75">
            {
                children
            }
        </label>
    );
}

function ConfirmRow({
    label,
    value,
    strong = false,
}) {
    return (
        <div className="flex items-center justify-between gap-5 border-b border-[#CBD9E6]/35 px-4 py-3.5 last:border-b-0">
            <span className="text-[9px] text-[#587C8D]/60">
                {
                    label
                }
            </span>

            <span
                className={`
                    max-w-[65%]
                    text-right
                    text-[10px]
                    font-bold

                    ${
                        strong
                            ? "text-[#2F416D]"
                            : "text-[#2F416D]/80"
                    }
                `}
            >
                {
                    value
                }
            </span>
        </div>
    );
}

const inputClass = `
    mt-2
    w-full
    rounded-xl
    border
    border-[#CBD9E6]/75
    bg-[#F8FAFC]
    px-4
    py-3.5
    text-[10px]
    font-semibold
    text-[#2F416D]
    outline-none
    transition
    placeholder:text-[#587C8D]/35
    focus:border-[#587C8D]/60
    focus:bg-white
    focus:ring-4
    focus:ring-[#CBD9E6]/20
`;