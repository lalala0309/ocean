import {
    ArrowLeft,
    BadgeCheck,
    ExternalLink,
    Landmark,
    Loader2,
    Plus,
    RefreshCcw,
    Trash2,
} from "lucide-react";

import {
    useCallback,
    useEffect,
    useRef,
    useState,
} from "react";

import OceanPayModal from "./OceanPayModal";

import {
    createOceanPayBankLink,
    createOceanPayBankUnlink,
    getOceanPayBankAccounts,
    getOceanPayBankLinkStatus,
    getOceanPayErrorMessage,
    normalizeOceanPayBankAccounts,
} from "../../../api/OceanPayApi";


export default function OceanPayBankModal({
    open,
    onClose,
    token,
    onChanged,
}) {

    /*
     * =========================================================
     * STATE
     * =========================================================
     */

    const [
        accounts,
        setAccounts,
    ] = useState([]);

    const [
        loading,
        setLoading,
    ] = useState(false);

    const [
        linking,
        setLinking,
    ] = useState(false);

    const [
        error,
        setError,
    ] = useState("");

    const [
        message,
        setMessage,
    ] = useState("");

    const [
        deletingAccount,
        setDeletingAccount,
    ] = useState(null);

    const [
        deleting,
        setDeleting,
    ] = useState(false);

    /*
     * =========================================================
     * SEPAY LINK
     * =========================================================
     */

    const [
        linkUrl,
        setLinkUrl,
    ] = useState("");

    /*
     * =========================================================
     * SEPAY UNLINK
     * =========================================================
     */

    const [
        unlinkUrl,
        setUnlinkUrl,
    ] = useState("");

    const [
        unlinkAccountId,
        setUnlinkAccountId,
    ] = useState(null);

    /*
     * =========================================================
     * POLLING
     * =========================================================
     */

    const pollRef =
        useRef(null);


    /*
     * =========================================================
     * LOAD BANK ACCOUNTS
     * =========================================================
     *
     * null
     * -> request lỗi
     *
     * []
     * -> request thành công nhưng không có tài khoản
     */

    const loadAccounts =
        useCallback(
            async (
                silent = false
            ) => {

                try {

                    if (
                        !silent
                    ) {
                        setLoading(
                            true
                        );

                        setError(
                            ""
                        );
                    }

                    const data =
                        await getOceanPayBankAccounts(
                            token
                        );

                    const list =
                        normalizeOceanPayBankAccounts(
                            data
                        );

                    setAccounts(
                        list
                    );

                    return list;

                } catch (err) {

                    if (
                        !silent
                    ) {
                        setError(
                            getOceanPayErrorMessage(
                                err,
                                "Không thể tải tài khoản ngân hàng."
                            )
                        );
                    }

                    /*
                     * Không trả [].
                     *
                     * Nếu request lỗi mà trả [] thì
                     * polling hủy có thể hiểu nhầm
                     * rằng tài khoản đã biến mất.
                     */
                    return null;

                } finally {

                    if (
                        !silent
                    ) {
                        setLoading(
                            false
                        );
                    }
                }
            },
            [
                token,
            ]
        );


    /*
     * =========================================================
     * STOP POLLING
     * =========================================================
     */

    const stopPolling =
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
        };


    /*
     * =========================================================
     * POLLING LINK
     * =========================================================
     *
     * Không còn kiểm tra bằng cách:
     *
     * "Có bank account mới hay chưa?"
     *
     * Mà kiểm tra trực tiếp:
     *
     * OceanWalletBankLinkSession
     *
     * thông qua:
     *
     * linkTokenXid
     */

    const startEmbeddedLinkPolling =
        (
            linkTokenXid
        ) => {

            stopPolling();

            let attempts =
                0;

            /*
             * Ngăn nhiều request status
             * bị chạy chồng lên nhau.
             */
            let checking =
                false;

            pollRef.current =
                setInterval(
                    async () => {

                        if (
                            checking
                        ) {
                            return;
                        }

                        checking =
                            true;

                        attempts +=
                            1;

                        try {

                            /*
                             * =================================================
                             * HỎI BACKEND TRẠNG THÁI SESSION
                             * =================================================
                             */

                            const result =
                                await getOceanPayBankLinkStatus(
                                    linkTokenXid,
                                    token
                                );

                            const status =
                                String(
                                    result?.status ||
                                    ""
                                )
                                    .trim()
                                    .toUpperCase();


                            /*
                             * =================================================
                             * PENDING
                             * =================================================
                             *
                             * Chưa nhận được webhook hoàn tất.
                             */

                            if (
                                !status ||
                                status ===
                                    "PENDING"
                            ) {

                                /*
                                 * 48 lần * 2.5 giây
                                 * ≈ 2 phút.
                                 */
                                if (
                                    attempts >=
                                    48
                                ) {

                                    stopPolling();

                                    /*
                                     * Đóng iframe SePay,
                                     * tránh màn hình trắng vô hạn.
                                     */
                                    setLinkUrl(
                                        ""
                                    );

                                    setMessage(
                                        ""
                                    );

                                    setError(
                                        "OceanPay chưa nhận được kết quả liên kết từ SePay. Vui lòng thử lại."
                                    );
                                }

                                return;
                            }


                            /*
                             * =================================================
                             * LINKED
                             * =================================================
                             *
                             * Backend đã:
                             *
                             * - nhận BANK_ACCOUNT_LINKED
                             * - lấy thông tin tài khoản
                             * - đối chiếu tên
                             * - tên đúng
                             * - lưu bank account
                             */

                            if (
                                status ===
                                    "LINKED"
                            ) {

                                stopPolling();

                                /*
                                 * Đóng SePay.
                                 */
                                setLinkUrl(
                                    ""
                                );

                                /*
                                 * Tải lại danh sách account.
                                 */
                                const list =
                                    await loadAccounts(
                                        true
                                    );

                                setError(
                                    ""
                                );

                                setMessage(
                                    result?.message ||
                                    "Liên kết tài khoản ngân hàng thành công."
                                );

                                if (
                                    Array.isArray(
                                        list
                                    )
                                ) {
                                    onChanged?.(
                                        list
                                    );
                                }

                                return;
                            }


                            /*
                             * =================================================
                             * IDENTITY_MISMATCH
                             * =================================================
                             *
                             * Tên tài khoản ngân hàng khác
                             * tên chủ ví OceanPay.
                             *
                             * Backend KHÔNG lưu account.
                             */

                            if (
                                status ===
                                    "IDENTITY_MISMATCH"
                            ) {

                                stopPolling();

                                /*
                                 * Đóng iframe trắng của SePay.
                                 */
                                setLinkUrl(
                                    ""
                                );

                                setMessage(
                                    ""
                                );

                                setError(
                                    result?.message ||
                                    "Tên chủ tài khoản ngân hàng không khớp."
                                );

                                return;
                            }


                            /*
                             * =================================================
                             * IDENTITY_UNAVAILABLE
                             * =================================================
                             */

                            if (
                                status ===
                                    "IDENTITY_UNAVAILABLE"
                            ) {

                                stopPolling();

                                setLinkUrl(
                                    ""
                                );

                                setMessage(
                                    ""
                                );

                                setError(
                                    result?.message ||
                                    "Không thể xác minh tên chủ tài khoản ngân hàng."
                                );

                                return;
                            }


                            /*
                             * =================================================
                             * FAILED
                             * =================================================
                             */

                            if (
                                status ===
                                    "FAILED"
                            ) {

                                stopPolling();

                                setLinkUrl(
                                    ""
                                );

                                setMessage(
                                    ""
                                );

                                setError(
                                    result?.message ||
                                    "Liên kết tài khoản ngân hàng không thành công."
                                );

                                return;
                            }


                            /*
                             * =================================================
                             * EXPIRED
                             * =================================================
                             */

                            if (
                                status ===
                                    "EXPIRED"
                            ) {

                                stopPolling();

                                setLinkUrl(
                                    ""
                                );

                                setMessage(
                                    ""
                                );

                                setError(
                                    result?.message ||
                                    "Phiên liên kết ngân hàng đã hết hạn."
                                );

                                return;
                            }


                            /*
                             * =================================================
                             * TRẠNG THÁI KHÔNG XÁC ĐỊNH
                             * =================================================
                             */

                            stopPolling();

                            setLinkUrl(
                                ""
                            );

                            setMessage(
                                ""
                            );

                            setError(
                                result?.message ||
                                "Không xác định được trạng thái liên kết ngân hàng."
                            );

                        } catch (err) {

                            /*
                             * Request status lỗi tạm thời
                             * thì không đóng SePay ngay.
                             *
                             * Tiếp tục thử cho tới timeout.
                             */

                            if (
                                attempts >=
                                48
                            ) {

                                stopPolling();

                                setLinkUrl(
                                    ""
                                );

                                setMessage(
                                    ""
                                );

                                setError(
                                    getOceanPayErrorMessage(
                                        err,
                                        "Không thể kiểm tra kết quả liên kết ngân hàng."
                                    )
                                );
                            }

                        } finally {

                            checking =
                                false;
                        }
                    },
                    2500
                );
        };


    /*
     * =========================================================
     * POLLING UNLINK
     * =========================================================
     *
     * Phần hủy vẫn giữ logic cũ:
     *
     * account biến mất khỏi danh sách active
     * -> hủy thành công.
     */

    const startEmbeddedUnlinkPolling =
        (
            bankAccountId
        ) => {

            stopPolling();

            let attempts =
                0;

            let checking =
                false;

            const targetId =
                String(
                    bankAccountId
                );

            pollRef.current =
                setInterval(
                    async () => {

                        if (
                            checking
                        ) {
                            return;
                        }

                        checking =
                            true;

                        attempts +=
                            1;

                        try {

                            const list =
                                await loadAccounts(
                                    true
                                );

                            /*
                             * Backend lỗi.
                             */
                            if (
                                !Array.isArray(
                                    list
                                )
                            ) {

                                if (
                                    attempts >=
                                    48
                                ) {
                                    stopPolling();

                                    setUnlinkUrl(
                                        ""
                                    );

                                    setUnlinkAccountId(
                                        null
                                    );

                                    setDeletingAccount(
                                        null
                                    );

                                    setError(
                                        "Không thể xác nhận kết quả hủy liên kết ngân hàng."
                                    );
                                }

                                return;
                            }

                            const stillExists =
                                list.some(
                                    (
                                        account
                                    ) => {

                                        const currentId =
                                            account.bankAccountId ||
                                            account.bank_account_id;

                                        return (
                                            String(
                                                currentId
                                            ) ===
                                            targetId
                                        );
                                    }
                                );


                            /*
                             * =================================================
                             * HỦY THÀNH CÔNG
                             * =================================================
                             */

                            if (
                                !stillExists
                            ) {

                                stopPolling();

                                setUnlinkUrl(
                                    ""
                                );

                                setUnlinkAccountId(
                                    null
                                );

                                setDeletingAccount(
                                    null
                                );

                                setDeleting(
                                    false
                                );

                                setError(
                                    ""
                                );

                                setMessage(
                                    "Đã hủy liên kết tài khoản ngân hàng."
                                );

                                onChanged?.(
                                    list
                                );

                                return;
                            }


                            /*
                             * Timeout.
                             */
                            if (
                                attempts >=
                                48
                            ) {

                                stopPolling();

                                setUnlinkUrl(
                                    ""
                                );

                                setUnlinkAccountId(
                                    null
                                );

                                setDeletingAccount(
                                    null
                                );

                                setError(
                                    "OceanPay chưa nhận được kết quả hủy liên kết từ SePay. Vui lòng thử lại."
                                );
                            }

                        } finally {

                            checking =
                                false;
                        }
                    },
                    2500
                );
        };


    /*
     * =========================================================
     * OPEN / RESET
     * =========================================================
     */

    useEffect(() => {

        if (
            !open
        ) {
            stopPolling();

            return undefined;
        }

        setError(
            ""
        );

        setMessage(
            ""
        );

        setLinking(
            false
        );

        setDeletingAccount(
            null
        );

        setDeleting(
            false
        );

        setLinkUrl(
            ""
        );

        setUnlinkUrl(
            ""
        );

        setUnlinkAccountId(
            null
        );

        loadAccounts();

        return () => {

            stopPolling();
        };

    }, [
        open,
        loadAccounts,
    ]);


    /*
     * =========================================================
     * CLOSE MAIN MODAL
     * =========================================================
     */

    const handleClose =
        () => {

            stopPolling();

            setLinkUrl(
                ""
            );

            setUnlinkUrl(
                ""
            );

            setUnlinkAccountId(
                null
            );

            setDeletingAccount(
                null
            );

            setDeleting(
                false
            );

            setError(
                ""
            );

            setMessage(
                ""
            );

            onClose?.();
        };


    /*
     * =========================================================
     * LINK BANK
     * =========================================================
     */

    const handleLink =
        async () => {

            try {

                setLinking(
                    true
                );

                setError(
                    ""
                );

                setMessage(
                    ""
                );


                /*
                 * =================================================
                 * 1. TẠO LINK TOKEN
                 * =================================================
                 */

                const result =
                    await createOceanPayBankLink(
                        token
                    );


                /*
                 * =================================================
                 * 2. LẤY HOSTED LINK
                 * =================================================
                 */

                const hostedLinkUrl =
                    result?.hostedLinkUrl ||
                    result?.hosted_link_url ||
                    result?.url;


                /*
                 * =================================================
                 * 3. LẤY LINK TOKEN XID
                 * =================================================
                 */

                const linkTokenXid =
                    result?.linkTokenXid ||
                    result?.link_token_xid;


                if (
                    !hostedLinkUrl
                ) {
                    throw new Error(
                        "Backend không trả về đường dẫn liên kết SePay."
                    );
                }


                if (
                    !linkTokenXid
                ) {
                    throw new Error(
                        "Backend không trả về Link Token XID."
                    );
                }


                /*
                 * =================================================
                 * 4. MỞ SEPAY TRONG MODAL
                 * =================================================
                 */

                setLinkUrl(
                    hostedLinkUrl
                );


                /*
                 * =================================================
                 * 5. POLLING SESSION
                 * =================================================
                 */

                startEmbeddedLinkPolling(
                    linkTokenXid
                );

            } catch (err) {

                stopPolling();

                setLinkUrl(
                    ""
                );

                setError(
                    getOceanPayErrorMessage(
                        err,
                        "Không thể khởi tạo liên kết ngân hàng."
                    )
                );

            } finally {

                setLinking(
                    false
                );
            }
        };


    /*
     * =========================================================
     * BACK FROM LINK
     * =========================================================
     */

    const handleBackFromLink =
        () => {

            stopPolling();

            setLinkUrl(
                ""
            );
        };


    /*
     * =========================================================
     * REFRESH
     * =========================================================
     */

    const handleRefresh =
        async () => {

            const list =
                await loadAccounts();

            if (
                Array.isArray(
                    list
                )
            ) {
                onChanged?.(
                    list
                );
            }
        };


    /*
     * =========================================================
     * REQUEST UNLINK
     * =========================================================
     */

    const handleRequestDelete =
        (
            account
        ) => {

            stopPolling();

            setError(
                ""
            );

            setMessage(
                ""
            );

            setLinkUrl(
                ""
            );

            setUnlinkUrl(
                ""
            );

            setUnlinkAccountId(
                null
            );

            setDeletingAccount(
                account
            );
        };


    /*
     * =========================================================
     * CANCEL UNLINK
     * =========================================================
     */

    const handleCancelDelete =
        () => {

            if (
                deleting
            ) {
                return;
            }

            stopPolling();

            setDeletingAccount(
                null
            );

            setUnlinkUrl(
                ""
            );

            setUnlinkAccountId(
                null
            );

            setError(
                ""
            );
        };


    /*
     * =========================================================
     * CONFIRM UNLINK
     * =========================================================
     */

    const handleConfirmDelete =
        async () => {

            if (
                !deletingAccount
            ) {
                return;
            }

            const bankAccountId =
                deletingAccount.bankAccountId ||
                deletingAccount.bank_account_id;

            if (
                !bankAccountId
            ) {

                setError(
                    "Không xác định được tài khoản ngân hàng cần hủy liên kết."
                );

                return;
            }

            try {

                setDeleting(
                    true
                );

                setError(
                    ""
                );

                setMessage(
                    ""
                );

                const result =
                    await createOceanPayBankUnlink(
                        bankAccountId,
                        token
                    );

                const hostedLinkUrl =
                    result?.hostedLinkUrl ||
                    result?.hosted_link_url ||
                    result?.url;

                if (
                    !hostedLinkUrl
                ) {
                    throw new Error(
                        "Backend không trả về đường dẫn hủy liên kết SePay."
                    );
                }

                setUnlinkAccountId(
                    bankAccountId
                );

                setUnlinkUrl(
                    hostedLinkUrl
                );

                startEmbeddedUnlinkPolling(
                    bankAccountId
                );

            } catch (err) {

                setError(
                    getOceanPayErrorMessage(
                        err,
                        "Không thể khởi tạo hủy liên kết ngân hàng."
                    )
                );

            } finally {

                setDeleting(
                    false
                );
            }
        };


    /*
     * =========================================================
     * BACK FROM UNLINK
     * =========================================================
     */

    const handleBackFromUnlink =
        () => {

            stopPolling();

            setUnlinkUrl(
                ""
            );

            setUnlinkAccountId(
                null
            );

            /*
             * Giữ deletingAccount.
             *
             * Người dùng quay lại sẽ thấy
             * modal xác nhận hủy ban đầu.
             */
        };


    /*
     * =========================================================
     * SEPAY LINK MODAL
     * =========================================================
     */

    if (
        linkUrl
    ) {
        return (
            <OceanPayModal
                open={
                    open
                }
                onClose={
                    handleBackFromLink
                }
                maxWidth="max-w-2xl"
                title="Liên kết ngân hàng"
                subtitle="Hoàn tất liên kết tài khoản ngân hàng với SePay."
            >
                <div className="flex h-[610px] max-h-[78vh] min-h-0 flex-col overflow-hidden bg-white">

                    {/* TOP BAR */}

                    <div className="flex h-[44px] shrink-0 items-center justify-between border-b border-[#CBD9E6]/50 bg-white px-4">

                        <button
                            type="button"
                            onClick={
                                handleBackFromLink
                            }
                            className="flex items-center gap-1.5 rounded-lg px-2 py-1.5 text-[8px] font-bold text-[#587C8D] transition-all hover:bg-[#F5EFEB] hover:text-[#2F416D]"
                        >
                            <ArrowLeft
                                size={12}
                            />

                            Quay lại
                        </button>

                        <div className="flex items-center gap-1.5 rounded-lg bg-[#F5EFEB] px-2.5 py-1.5 text-[7px] font-bold text-[#587C8D]">
                            <Landmark
                                size={10}
                            />

                            SePay
                        </div>
                    </div>


                    {/* IFRAME */}

                    <div className="relative min-h-0 flex-1 overflow-hidden bg-white">

                        <iframe
                            src={
                                linkUrl
                            }
                            title="Liên kết tài khoản ngân hàng"
                            scrolling="no"
                            className="absolute left-0 top-0 border-0 bg-white"
                            style={{
                                width:
                                    "121.96%",
                                height:
                                    "121.96%",
                                transform:
                                    "scale(0.82)",
                                transformOrigin:
                                    "top left",
                            }}
                        />
                    </div>
                </div>
            </OceanPayModal>
        );
    }


    /*
     * =========================================================
     * SEPAY UNLINK MODAL
     * =========================================================
     */

    if (
        deletingAccount &&
        unlinkUrl
    ) {
        return (
            <OceanPayModal
                open={
                    open
                }
                onClose={
                    handleBackFromUnlink
                }
                maxWidth="max-w-2xl"
                title="Xác nhận hủy liên kết"
                subtitle="Hoàn tất xác nhận hủy liên kết với SePay."
            >
                <div className="flex h-[610px] max-h-[78vh] min-h-0 flex-col overflow-hidden bg-white">

                    {/* TOP BAR */}

                    <div className="flex h-[44px] shrink-0 items-center justify-between border-b border-[#CBD9E6]/50 bg-white px-4">

                        <button
                            type="button"
                            onClick={
                                handleBackFromUnlink
                            }
                            className="flex items-center gap-1.5 rounded-lg px-2 py-1.5 text-[8px] font-bold text-[#587C8D] transition-all hover:bg-[#F5EFEB] hover:text-[#2F416D]"
                        >
                            <ArrowLeft
                                size={12}
                            />

                            Quay lại
                        </button>

                        <div className="flex items-center gap-1.5 rounded-lg bg-[#F5EFEB] px-2.5 py-1.5 text-[7px] font-bold text-[#587C8D]">
                            <Landmark
                                size={10}
                            />

                            SePay
                        </div>
                    </div>


                    {/* IFRAME */}

                    <div className="relative min-h-0 flex-1 overflow-hidden bg-white">

                        <iframe
                            src={
                                unlinkUrl
                            }
                            title="Xác nhận hủy liên kết ngân hàng"
                            scrolling="no"
                            className="absolute left-0 top-0 border-0 bg-white"
                            style={{
                                width:
                                    "121.96%",
                                height:
                                    "121.96%",
                                transform:
                                    "scale(0.82)",
                                transformOrigin:
                                    "top left",
                            }}
                        />
                    </div>
                </div>
            </OceanPayModal>
        );
    }


    /*
     * =========================================================
     * UNLINK CONFIRM MODAL
     * =========================================================
     */

    if (
        deletingAccount
    ) {
        return (
            <OceanPayModal
                open={
                    open
                }
                onClose={
                    handleCancelDelete
                }
                maxWidth="max-w-md"
                title="Hủy liên kết tài khoản"
                subtitle="Xác nhận tài khoản ngân hàng bạn muốn hủy liên kết."
            >
                <div className="px-5 pb-5 pt-4 sm:px-6 sm:pb-6">

                    {/* HEADER */}

                    <div className="flex flex-col items-center text-center">

                        <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-red-100 bg-red-50 text-red-500">
                            <Trash2
                                size={18}
                            />
                        </div>

                        <h3 className="mt-3 text-[12px] font-extrabold text-[#2F416D]">
                            Hủy liên kết tài khoản này?
                        </h3>

                        <p className="mt-1.5 max-w-sm text-[8.5px] leading-5 text-[#587C8D]/65">
                            Sau khi tiếp tục, OceanPay sẽ mở phần xác nhận của SePay ngay trong cửa sổ này.
                            Tài khoản chỉ được gỡ sau khi bạn xác nhận hủy thành công trên SePay.
                        </p>
                    </div>


                    {/* BANK INFO */}

                    <div className="mt-5 rounded-2xl border border-[#CBD9E6]/60 bg-[#F8FAFC] px-4 py-3.5">

                        <div className="flex items-center gap-3">

                            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[#CBD9E6]/45 bg-white text-[#587C8D] shadow-[0_2px_8px_rgba(47,65,109,0.04)]">
                                <Landmark
                                    size={17}
                                />
                            </div>

                            <div className="min-w-0 flex-1">

                                <div className="flex items-center gap-1.5">

                                    <p className="truncate text-[10.5px] font-extrabold text-[#2F416D]">
                                        {getBankName(
                                            deletingAccount
                                        )}
                                    </p>

                                    <BadgeCheck
                                        size={12}
                                        className="shrink-0 text-[#587C8D]"
                                    />
                                </div>

                                <p className="mt-0.5 text-[8.5px] font-semibold text-[#587C8D]">
                                    {maskAccountNumber(
                                        getAccountNumber(
                                            deletingAccount
                                        )
                                    )}
                                </p>

                                <p className="mt-0.5 truncate text-[7.5px] font-medium uppercase tracking-[0.02em] text-[#587C8D]/45">
                                    {getHolderName(
                                        deletingAccount
                                    )}
                                </p>
                            </div>
                        </div>
                    </div>


                    {/* ERROR */}

                    {error && (
                        <div className="mt-3 rounded-xl border border-red-100 bg-red-50 px-3.5 py-2.5 text-[8px] font-semibold leading-4 text-red-500">
                            {error}
                        </div>
                    )}


                    {/* BUTTONS */}

                    <div className="mt-5 grid grid-cols-2 gap-2.5">

                        <button
                            type="button"
                            disabled={
                                deleting
                            }
                            onClick={
                                handleCancelDelete
                            }
                            className="rounded-xl border border-[#CBD9E6]/80 bg-white py-3 text-[9px] font-bold text-[#587C8D] transition-all hover:border-[#587C8D]/30 hover:bg-[#F8FAFC] hover:text-[#2F416D] disabled:cursor-not-allowed disabled:opacity-40"
                        >
                            Hủy
                        </button>

                        <button
                            type="button"
                            disabled={
                                deleting
                            }
                            onClick={
                                handleConfirmDelete
                            }
                            className="flex items-center justify-center gap-1.5 rounded-xl bg-red-500 py-3 text-[9px] font-bold text-white shadow-[0_4px_12px_rgba(239,68,68,0.16)] transition-all hover:bg-red-600 disabled:cursor-not-allowed disabled:opacity-50"
                        >
                            {deleting ? (
                                <Loader2
                                    size={12}
                                    className="animate-spin"
                                />
                            ) : (
                                <ExternalLink
                                    size={12}
                                />
                            )}

                            {deleting
                                ? "Đang tải..."
                                : "Tiếp tục"}
                        </button>
                    </div>
                </div>
            </OceanPayModal>
        );
    }


    /*
     * =========================================================
     * MAIN MODAL
     * =========================================================
     */

    return (
        <OceanPayModal
            open={
                open
            }
            onClose={
                handleClose
            }
            maxWidth="max-w-lg"
            title="Tài khoản ngân hàng"
            subtitle="Liên kết tài khoản ngân hàng chính chủ để sử dụng với OceanPay."
        >
            <div className="px-5 pb-5 pt-4 sm:px-6 sm:pb-6">

                {/* ERROR */}

                {error && (
                    <div className="rounded-xl border border-red-100 bg-red-50 px-4 py-2.5 text-[8.5px] font-semibold leading-4 text-red-500">
                        {error}
                    </div>
                )}


                {/* SUCCESS */}

                {message && (
                    <div className="rounded-xl border border-emerald-100 bg-emerald-50 px-4 py-2.5 text-[8.5px] font-semibold leading-4 text-emerald-600">
                        {message}
                    </div>
                )}


                {/* TITLE */}

                <div
                    className={`
                        flex
                        items-center
                        justify-between
                        gap-3
                        ${
                            error ||
                            message
                                ? "mt-4"
                                : ""
                        }
                    `}
                >
                    <div>

                        <h3 className="text-[10px] font-extrabold text-[#2F416D]">
                            Tài khoản đã liên kết
                        </h3>

                        <p className="mt-0.5 text-[7.5px] text-[#587C8D]/45">
                            Chỉ hiển thị tài khoản đã được OceanPay xác nhận.
                        </p>
                    </div>


                    {/* REFRESH */}

                    <button
                        type="button"
                        onClick={
                            handleRefresh
                        }
                        disabled={
                            loading
                        }
                        title="Làm mới"
                        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-transparent text-[#587C8D]/70 transition-all hover:border-[#CBD9E6]/70 hover:bg-[#F8FAFC] hover:text-[#2F416D] disabled:opacity-40"
                    >
                        <RefreshCcw
                            size={13}
                            className={
                                loading
                                    ? "animate-spin"
                                    : ""
                            }
                        />
                    </button>
                </div>


                {/* ACCOUNT LIST */}

                {loading ? (

                    <div className="flex min-h-[110px] items-center justify-center">
                        <Loader2
                            size={20}
                            className="animate-spin text-[#587C8D]"
                        />
                    </div>

                ) : accounts.length >
                  0 ? (

                    <div className="mt-3 space-y-2.5">

                        {accounts.map(
                            (
                                account
                            ) => (

                                <BankAccountCard
                                    key={
                                        account.bankAccountId ||
                                        account.bank_account_id ||
                                        account.bankAccountXid ||
                                        account.bank_account_xid ||
                                        account.accountNumber ||
                                        account.account_number
                                    }
                                    account={
                                        account
                                    }
                                    onDelete={() =>
                                        handleRequestDelete(
                                            account
                                        )
                                    }
                                />
                            )
                        )}
                    </div>

                ) : (

                    <div className="mt-3 rounded-2xl border border-dashed border-[#CBD9E6] bg-[#F8FAFC] px-5 py-8 text-center">

                        <div className="mx-auto flex h-10 w-10 items-center justify-center rounded-xl bg-white text-[#587C8D] shadow-sm">
                            <Landmark
                                size={17}
                            />
                        </div>

                        <p className="mt-3 text-[9.5px] font-extrabold text-[#2F416D]">
                            Chưa liên kết ngân hàng
                        </p>

                        <p className="mx-auto mt-1 max-w-xs text-[8px] leading-4 text-[#587C8D]/50">
                            Liên kết tài khoản ngân hàng chính chủ để sử dụng với OceanPay.
                        </p>
                    </div>
                )}


                {/* LINK BUTTON */}

                <button
                    type="button"
                    disabled={
                        linking
                    }
                    onClick={
                        handleLink
                    }
                    className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl bg-[#2F416D] py-3 text-[9px] font-bold text-white shadow-[0_5px_14px_rgba(47,65,109,0.14)] transition-all hover:-translate-y-[1px] hover:bg-[#25365B] hover:shadow-[0_7px_18px_rgba(47,65,109,0.18)] disabled:cursor-not-allowed disabled:opacity-50"
                >
                    {linking ? (

                        <Loader2
                            size={13}
                            className="animate-spin"
                        />

                    ) : accounts.length >
                      0 ? (

                        <Plus
                            size={13}
                        />

                    ) : (

                        <ExternalLink
                            size={13}
                        />
                    )}

                    {linking
                        ? "Đang mở SePay..."
                        : accounts.length >
                            0
                          ? "Liên kết thêm tài khoản"
                          : "Liên kết ngân hàng"}
                </button>
            </div>
        </OceanPayModal>
    );
}


/*
 * =========================================================
 * BANK ACCOUNT CARD
 * =========================================================
 */

function BankAccountCard({
    account,
    onDelete,
}) {

    const bankName =
        getBankName(
            account
        );

    const accountNumber =
        getAccountNumber(
            account
        );

    const holderName =
        getHolderName(
            account
        );

    const active =
        account?.active !==
        false;

    return (
        <div className="group relative flex min-h-[72px] items-center gap-3 rounded-2xl border border-[#CBD9E6]/60 bg-white px-3.5 py-3 shadow-[0_3px_12px_rgba(47,65,109,0.035)] transition-all duration-200 hover:border-[#587C8D]/25 hover:shadow-[0_7px_20px_rgba(47,65,109,0.07)]">

            {/* ICON */}

            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#F5EFEB] text-[#587C8D]">
                <Landmark
                    size={17}
                />
            </div>


            {/* INFO */}

            <div className="min-w-0 flex-1">

                <div className="flex items-center gap-1.5">

                    <p className="truncate text-[10px] font-extrabold text-[#2F416D]">
                        {bankName}
                    </p>

                    {active && (
                        <BadgeCheck
                            size={12}
                            className="shrink-0 text-[#587C8D]"
                        />
                    )}
                </div>

                <p className="mt-0.5 text-[8.5px] font-semibold tracking-[0.01em] text-[#587C8D]">
                    {maskAccountNumber(
                        accountNumber
                    )}
                </p>

                <p className="mt-0.5 truncate text-[7.5px] font-medium uppercase tracking-[0.02em] text-[#587C8D]/40">
                    {holderName}
                </p>
            </div>


            {/* DELETE */}

            <div className="ml-1 flex shrink-0 items-center border-l border-[#CBD9E6]/45 pl-2.5">

                <button
                    type="button"
                    onClick={
                        onDelete
                    }
                    title="Hủy liên kết"
                    aria-label="Hủy liên kết tài khoản ngân hàng"
                    className="flex h-8 w-8 items-center justify-center rounded-lg text-[#587C8D]/35 transition-all hover:bg-red-50 hover:text-red-500 focus:outline-none focus:ring-2 focus:ring-red-100"
                >
                    <Trash2
                        size={13}
                    />
                </button>
            </div>
        </div>
    );
}


/*
 * =========================================================
 * HELPERS
 * =========================================================
 */

function getBankName(
    account
) {

    return (
        account?.bankName ||
        account?.bank_name ||
        account?.bankCode ||
        account?.bank_code ||
        "Ngân hàng"
    );
}


function getAccountNumber(
    account
) {

    return (
        account?.accountNumber ||
        account?.account_number ||
        ""
    );
}


function getHolderName(
    account
) {

    return (
        account?.accountHolderName ||
        account?.account_holder_name ||
        account?.accountName ||
        ""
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