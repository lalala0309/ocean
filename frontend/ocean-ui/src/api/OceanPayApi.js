import apiClient, {
    authHeaders,
} from "./apiClient";

/*
 * =========================================================
 * TOKEN
 * =========================================================
 */
export const getOceanPayToken = () => {
    return (
        localStorage.getItem("token") ||
        localStorage.getItem("accessToken") ||
        localStorage.getItem("authToken") ||
        ""
    );
};

const buildConfig = (
    token
) => {
    return {
        headers: authHeaders(
            token ||
            getOceanPayToken()
        ),
    };
};

/*
 * =========================================================
 * WALLET
 * =========================================================
 */
export const getMyOceanWallet =
    async (
        token
    ) => {
        const response =
            await apiClient.get(
                "/api/wallet/me",
                buildConfig(
                    token
                )
            );

        return response.data;
    };

/*
 * =========================================================
 * ACTIVATION
 * =========================================================
 */
export const sendOceanPayOtp =
    async (
        token
    ) => {
        const response =
            await apiClient.post(
                "/api/wallet/activation/send-otp",
                {},
                buildConfig(
                    token
                )
            );

        return response.data;
    };

export const verifyOceanPayOtp =
    async (
        otp,
        token
    ) => {
        const response =
            await apiClient.post(
                "/api/wallet/activation/verify-otp",
                {
                    otp,
                },
                buildConfig(
                    token
                )
            );

        return response.data;
    };

export const completeOceanPayActivation =
    async ({
        fullName,
        identificationNumber,
        dateOfBirth,
        pin,
        confirmPin,
        cccdFront,
        cccdBack,
        token,
    }) => {
        const formData =
            new FormData();

        formData.append(
            "fullName",
            fullName
        );

        formData.append(
            "identificationNumber",
            identificationNumber
        );

        formData.append(
            "dateOfBirth",
            dateOfBirth
        );

        formData.append(
            "pin",
            pin
        );

        formData.append(
            "confirmPin",
            confirmPin
        );

        formData.append(
            "cccdFront",
            cccdFront
        );

        formData.append(
            "cccdBack",
            cccdBack
        );

        const response =
            await apiClient.post(
                "/api/wallet/activation/complete",
                formData,
                buildConfig(
                    token
                )
            );

        return response.data;
    };

/*
 * =========================================================
 * BANK ACCOUNT
 * =========================================================
 */
export const getOceanPayBankAccounts =
    async (
        token
    ) => {
        const response =
            await apiClient.get(
                "/api/wallet/banks",
                buildConfig(
                    token
                )
            );

        return response.data;
    };

/*
 * =========================================================
 * LINK BANK ACCOUNT
 * =========================================================
 */
export const createOceanPayBankLink =
    async (
        token
    ) => {
        const response =
            await apiClient.post(
                "/api/wallet/banks/link",
                {},
                buildConfig(
                    token
                )
            );

        return response.data;
    };

/*
 * =========================================================
 * LINK BANK STATUS
 * =========================================================
 */
export const getOceanPayBankLinkStatus =
    async (
        linkTokenXid,
        token
    ) => {
        if (
            !linkTokenXid
        ) {
            throw new Error(
                "Không xác định được Link Token XID."
            );
        }

        const response =
            await apiClient.get(
                `/api/wallet/banks/link-status/${encodeURIComponent(
                    linkTokenXid
                )}`,
                buildConfig(
                    token
                )
            );

        return response.data;
    };

/*
 * =========================================================
 * UNLINK BANK ACCOUNT
 * =========================================================
 */
export const createOceanPayBankUnlink =
    async (
        bankAccountId,
        token
    ) => {
        const response =
            await apiClient.post(
                `/api/wallet/banks/${bankAccountId}/unlink`,
                {},
                buildConfig(
                    token
                )
            );

        return response.data;
    };

/*
 * =========================================================
 * TOP UP
 * =========================================================
 */
export const createOceanPayTopUp =
    async ({
        amount,
        method,
        bankAccountId = null,
        token,
    }) => {
        const body = {
            amount:
                Number(
                    amount
                ),

            method,
        };

        if (
            method ===
                "LINKED_BANK" &&
            bankAccountId
        ) {
            body.bankAccountId =
                Number(
                    bankAccountId
                );
        }

        const response =
            await apiClient.post(
                "/api/wallet/top-up",
                body,
                buildConfig(
                    token
                )
            );

        return response.data;
    };

/*
 * =========================================================
 * TOP UP PENDING
 * =========================================================
 *
 * Backend:
 *
 * GET /api/wallet/top-up/pending
 *
 * Có giao dịch:
 * -> 200 + DTO
 *
 * Không có:
 * -> 204 No Content
 */
export const getPendingOceanPayTopUp =
    async (
        token
    ) => {
        const response =
            await apiClient.get(
                "/api/wallet/top-up/pending",
                buildConfig(
                    token
                )
            );

        /*
         * Axios với HTTP 204
         * thường trả data rỗng.
         */
        if (
            response.status ===
                204 ||
            !response.data
        ) {
            return null;
        }

        const status =
            String(
                response.data
                    ?.status ||
                ""
            )
                .trim()
                .toUpperCase();

        if (
            status !==
            "PENDING"
        ) {
            return null;
        }

        return response.data;
    };

/*
 * =========================================================
 * TOP UP STATUS
 * =========================================================
 */
export const getOceanPayTopUpStatus =
    async (
        transactionId,
        token
    ) => {
        if (
            !transactionId
        ) {
            throw new Error(
                "Không xác định được giao dịch nạp tiền."
            );
        }

        const response =
            await apiClient.get(
                `/api/wallet/top-up/${transactionId}`,
                buildConfig(
                    token
                )
            );

        return response.data;
    };

/*
 * =========================================================
 * TRANSACTION HISTORY
 * =========================================================
 */
export const getOceanPayTransactions =
    async ({
        page = 0,
        size = 50,
        token,
    } = {}) => {
        const response =
            await apiClient.get(
                "/api/wallet/transactions",
                {
                    ...buildConfig(
                        token
                    ),

                    params: {
                        page,
                        size,
                    },
                }
            );

        return response.data;
    };

/*
 * =========================================================
 * TRANSACTION DETAIL
 * =========================================================
 */
export const getOceanPayTransactionDetail =
    async (
        transactionId,
        token
    ) => {
        if (
            !transactionId
        ) {
            throw new Error(
                "Không xác định được giao dịch."
            );
        }

        const response =
            await apiClient.get(
                `/api/wallet/transactions/${transactionId}`,
                buildConfig(
                    token
                )
            );

        return response.data;
    };

/*
 * =========================================================
 * NORMALIZE BANK ACCOUNTS
 * =========================================================
 */
export const normalizeOceanPayBankAccounts =
    (
        data
    ) => {
        if (
            Array.isArray(
                data
            )
        ) {
            return data;
        }

        if (
            Array.isArray(
                data?.content
            )
        ) {
            return data.content;
        }

        if (
            Array.isArray(
                data?.accounts
            )
        ) {
            return data.accounts;
        }

        if (
            Array.isArray(
                data?.data
            )
        ) {
            return data.data;
        }

        return [];
    };

/*
 * =========================================================
 * NORMALIZE TRANSACTIONS
 * =========================================================
 */
export const normalizeOceanPayTransactions =
    (
        data
    ) => {
        if (
            Array.isArray(
                data
            )
        ) {
            return data;
        }

        if (
            Array.isArray(
                data?.content
            )
        ) {
            return data.content;
        }

        if (
            Array.isArray(
                data?.transactions
            )
        ) {
            return data.transactions;
        }

        if (
            Array.isArray(
                data?.data
            )
        ) {
            return data.data;
        }

        return [];
    };

/*
 * =========================================================
 * FILTER HISTORY
 * =========================================================
 */
export const filterOceanPayHistoryTransactions =
    (
        transactions
    ) => {
        if (
            !Array.isArray(
                transactions
            )
        ) {
            return [];
        }

        return transactions.filter(
            (
                transaction
            ) => {
                const status =
                    String(
                        transaction
                            ?.status ||
                        ""
                    )
                        .trim()
                        .toUpperCase();

                return (
                    status ===
                        "SUCCESS" ||
                    status ===
                        "FAILED"
                );
            }
        );
    };

/*
 * =========================================================
 * ERROR
 * =========================================================
 */
export const getOceanPayErrorMessage =
    (
        error,
        fallback =
            "Đã xảy ra lỗi. Vui lòng thử lại."
    ) => {
        const data =
            error?.response?.data;

        if (
            typeof data ===
            "string"
        ) {
            return data;
        }

        return (
            data?.message ||
            data?.error ||
            error?.message ||
            fallback
        );
    };

/*
 * =========================================================
 * WITHDRAW
 * =========================================================
 */
export const createOceanPayWithdraw =
    async (
        token,
        payload
    ) => {
        const response =
            await apiClient.post(
                "/api/wallet/withdraw",
                payload,
                buildConfig(
                    token
                )
            );

        return response.data;
    };

export const getOceanPayWithdrawStatus =
    async (
        token,
        transactionId
    ) => {
        const response =
            await apiClient.get(
                `/api/wallet/withdraw/${transactionId}`,
                buildConfig(
                    token
                )
            );

        return response.data;
    };