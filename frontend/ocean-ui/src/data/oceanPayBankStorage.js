export const OCEANPAY_BANK_ACCOUNTS_KEY =
    "oceanpayBankAccounts";

export const OCEANPAY_DEFAULT_BANK_KEY =
    "oceanpayDefaultBankAccount";

const OLD_ACCOUNTS_KEY =
    "oceanpayWithdrawAccounts";

const OLD_DEFAULT_KEY =
    "oceanpayDefaultWithdrawAccount";

export const OCEANPAY_BANK_CHANGE_EVENT =
    "oceanpay-bank-accounts-changed";

/*
 * =========================================================
 * MIGRATE DỮ LIỆU CŨ
 * =========================================================
 */

function migrateOldBankData() {
    const newAccounts =
        localStorage.getItem(
            OCEANPAY_BANK_ACCOUNTS_KEY
        );

    if (newAccounts === null) {
        const oldAccounts =
            localStorage.getItem(
                OLD_ACCOUNTS_KEY
            );

        if (oldAccounts !== null) {
            localStorage.setItem(
                OCEANPAY_BANK_ACCOUNTS_KEY,
                oldAccounts
            );
        }
    }

    const newDefault =
        localStorage.getItem(
            OCEANPAY_DEFAULT_BANK_KEY
        );

    if (newDefault === null) {
        const oldDefault =
            localStorage.getItem(
                OLD_DEFAULT_KEY
            );

        if (oldDefault !== null) {
            localStorage.setItem(
                OCEANPAY_DEFAULT_BANK_KEY,
                oldDefault
            );
        }
    }
}

/*
 * =========================================================
 * PHÁT SỰ KIỆN THAY ĐỔI
 * =========================================================
 */

function dispatchBankChanged() {
    window.dispatchEvent(
        new Event(
            OCEANPAY_BANK_CHANGE_EVENT
        )
    );
}

/*
 * =========================================================
 * LẤY DANH SÁCH
 * =========================================================
 */

export function getOceanPayBankAccounts() {
    migrateOldBankData();

    try {
        const raw =
            localStorage.getItem(
                OCEANPAY_BANK_ACCOUNTS_KEY
            );

        if (raw === null) {
            return [];
        }

        const parsed =
            JSON.parse(raw);

        return Array.isArray(parsed)
            ? parsed
            : [];
    } catch (error) {
        console.error(
            "Không thể đọc tài khoản ngân hàng OceanPay:",
            error
        );

        return [];
    }
}

/*
 * =========================================================
 * LƯU DANH SÁCH
 * =========================================================
 */

export function saveOceanPayBankAccounts(
    accounts
) {
    const safeAccounts =
        Array.isArray(accounts)
            ? accounts
            : [];

    localStorage.setItem(
        OCEANPAY_BANK_ACCOUNTS_KEY,
        JSON.stringify(
            safeAccounts
        )
    );

    dispatchBankChanged();

    return safeAccounts;
}

/*
 * =========================================================
 * ID TÀI KHOẢN MẶC ĐỊNH
 * =========================================================
 */

export function getOceanPayDefaultBankId() {
    migrateOldBankData();

    const value =
        localStorage.getItem(
            OCEANPAY_DEFAULT_BANK_KEY
        );

    if (!value) {
        return null;
    }

    const id =
        Number(value);

    return Number.isNaN(id)
        ? null
        : id;
}

export function setOceanPayDefaultBankId(
    id
) {
    if (
        id === null ||
        id === undefined
    ) {
        localStorage.removeItem(
            OCEANPAY_DEFAULT_BANK_KEY
        );
    } else {
        localStorage.setItem(
            OCEANPAY_DEFAULT_BANK_KEY,
            String(id)
        );
    }

    dispatchBankChanged();
}

/*
 * =========================================================
 * TÀI KHOẢN MẶC ĐỊNH
 * =========================================================
 */

export function getOceanPayDefaultBankAccount() {
    const accounts =
        getOceanPayBankAccounts();

    if (accounts.length === 0) {
        return null;
    }

    const defaultId =
        getOceanPayDefaultBankId();

    const account =
        accounts.find(
            (item) =>
                item.id ===
                defaultId
        ) ||
        accounts[0];

    if (
        defaultId !==
        account.id
    ) {
        localStorage.setItem(
            OCEANPAY_DEFAULT_BANK_KEY,
            String(
                account.id
            )
        );
    }

    return account;
}

/*
 * =========================================================
 * THÊM TÀI KHOẢN
 * =========================================================
 */

export function addOceanPayBankAccount(
    account,
    makeDefault = true
) {
    const accounts =
        getOceanPayBankAccounts();

    const existed =
        accounts.some(
            (item) =>
                item.bankCode ===
                    account.bankCode &&
                item.accountNumber ===
                    account.accountNumber
        );

    if (existed) {
        return {
            success: false,
            reason: "DUPLICATE",
            account: null,
        };
    }

    const newAccount = {
        id:
            account.id ??
            Date.now(),

        bankCode:
            account.bankCode,

        bankName:
            account.bankName,

        accountNumber:
            account.accountNumber,

        accountName:
            account.accountName,
    };

    const next = [
        ...accounts,
        newAccount,
    ];

    localStorage.setItem(
        OCEANPAY_BANK_ACCOUNTS_KEY,
        JSON.stringify(next)
    );

    if (
        makeDefault ||
        accounts.length === 0
    ) {
        localStorage.setItem(
            OCEANPAY_DEFAULT_BANK_KEY,
            String(
                newAccount.id
            )
        );
    }

    dispatchBankChanged();

    return {
        success: true,
        account:
            newAccount,
    };
}

/*
 * =========================================================
 * XÓA TÀI KHOẢN
 * =========================================================
 */

export function deleteOceanPayBankAccount(
    accountId
) {
    const accounts =
        getOceanPayBankAccounts();

    const defaultId =
        getOceanPayDefaultBankId();

    const next =
        accounts.filter(
            (account) =>
                account.id !==
                accountId
        );

    localStorage.setItem(
        OCEANPAY_BANK_ACCOUNTS_KEY,
        JSON.stringify(next)
    );

    if (
        defaultId === accountId
    ) {
        if (next.length > 0) {
            localStorage.setItem(
                OCEANPAY_DEFAULT_BANK_KEY,
                String(
                    next[0].id
                )
            );
        } else {
            localStorage.removeItem(
                OCEANPAY_DEFAULT_BANK_KEY
            );
        }
    }

    dispatchBankChanged();

    return next;
}

export function maskOceanPayBankAccount(
    value
) {
    if (!value) {
        return "";
    }

    if (value.length <= 4) {
        return value;
    }

    return `••••••${value.slice(
        -4
    )}`;
}