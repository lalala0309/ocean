export const MOCK_WALLET = {
    balance: 1250000,

    // ACTIVE
    // NOT_ACTIVATED
    // LOCKED
    status: "ACTIVE",

    lockReason: null,
};

export const MOCK_TRANSACTIONS = [
    {
        id: 1,
        type: "TOPUP",
        transactionType: "TOPUP",
        title: "Nạp tiền",
        description:
            "Nạp tiền vào OceanPay",
        amount: 500000,
        status: "SUCCESS",
        createdAt:
            "2026-09-26T14:30:00",
    },
    {
        id: 2,
        type: "PAYMENT",
        transactionType:
            "PAYMENT",
        title:
            "Thanh toán dịch vụ",
        description:
            "Thanh toán đơn dịch vụ Ocean",
        amount: 150000,
        status: "SUCCESS",
        createdAt:
            "2026-09-25T10:15:00",
    },
    {
        id: 3,
        type: "REFUND",
        transactionType:
            "REFUND",
        title: "Hoàn tiền",
        description:
            "Hoàn tiền booking BK000123",
        amount: 150000,
        status: "SUCCESS",
        createdAt:
            "2026-09-24T18:20:00",
    },
    {
        id: 4,
        type: "WITHDRAW",
        transactionType:
            "WITHDRAW",
        title: "Rút tiền",
        description:
            "Rút tiền về tài khoản ngân hàng",
        amount: 300000,
        status: "PENDING",
        createdAt:
            "2026-09-23T08:45:00",
    },
];

export const MOCK_BANKS = [
    {
        code: "MB",
        name: "MB Bank",
    },
    {
        code: "VCB",
        name: "Vietcombank",
    },
    {
        code: "TCB",
        name: "Techcombank",
    },
    {
        code: "ACB",
        name: "ACB",
    },
    {
        code: "BIDV",
        name: "BIDV",
    },
];

export const formatCurrency = (
    value = 0
) =>
    new Intl.NumberFormat(
        "vi-VN",
        {
            style:
                "currency",

            currency:
                "VND",

            maximumFractionDigits:
                0,
        }
    ).format(value);

export const formatDateTime = (
    value
) => {
    if (!value) {
        return "--";
    }

    return new Intl.DateTimeFormat(
        "vi-VN",
        {
            hour:
                "2-digit",

            minute:
                "2-digit",

            day:
                "2-digit",

            month:
                "2-digit",

            year:
                "numeric",
        }
    ).format(
        new Date(value)
    );
};