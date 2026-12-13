import {
    Check,
    CheckCircle2,
    Clock3,
    Copy,
    LoaderCircle,
    RefreshCw,
    X,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { parsePaymentTimestamp } from "../../utils/paymentTime";

import {
    getPaymentByBookingId,
    getPaymentQrByBookingId,
} from "../../api/BookingApi";

// =====================================================
// HELPERS
// =====================================================

const formatMoney = (value) =>
    `${Number(value || 0).toLocaleString("vi-VN")}đ`;

const secondsLeft = (value) => {
    if (!value) return null;

    // Đọc thời hạn theo múi giờ của Payment Service, không theo giờ trình duyệt.
    const target = parsePaymentTimestamp(value);

    return Number.isFinite(target)
        ? Math.max(
            0,
            Math.ceil((target - Date.now()) / 1000)
        )
        : null;
};

const formatCountdown = (value) => {
    if (value == null) return "--:--";

    return (
        `${String(Math.floor(value / 60)).padStart(2, "0")}:` +
        `${String(value % 60).padStart(2, "0")}`
    );
};

const TERMINAL_STATUSES = [
    "EXPIRED",
    "FAILED",
    "CANCELLED",
    "REFUNDED",
];

// =====================================================
// COPY BUTTON
// =====================================================

function CopyButton({
    copyName,
    value,
    label,
    copied,
    onCopy,
}) {
    if (!value) return null;

    const isCopied = copied === copyName;

    return (
        <button
            type="button"
            title={`Sao chép ${label}`}
            aria-label={`Sao chép ${label}`}
            onClick={() => onCopy(copyName, value)}
            className="
                flex h-7 w-7 shrink-0
                items-center justify-center
                rounded-md text-[#8B98AB]
                transition hover:bg-[#EAF0F8]
            "
        >
            {isCopied ? (
                <Check
                    size={13}
                    className="text-emerald-600"
                />
            ) : (
                <Copy size={13} />
            )}
        </button>
    );
}

// =====================================================
// PAYMENT QR MODAL
// =====================================================

export default function PaymentQrModal({
    open,
    bookingId,
    onClose,
    onPaid,
}) {
    const [qr, setQr] = useState(null);
    const [status, setStatus] = useState("PENDING");
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");
    const [remaining, setRemaining] = useState(null);
    const [success, setSuccess] = useState(false);
    const [copied, setCopied] = useState("");

    const callbacks = useRef({ onClose, onPaid });
    const finalized = useRef(false);
    const successTimer = useRef(null);
    const copyTimer = useRef(null);

    // =====================================================
    // UPDATE CALLBACKS
    // =====================================================

    useEffect(() => {
        callbacks.current = { onClose, onPaid };
    }, [onClose, onPaid]);

    // =====================================================
    // LOAD QR + POLL PAYMENT STATUS
    // =====================================================

    useEffect(() => {
        if (!open || !bookingId) return;

        let disposed = false;
        let pollTimer = null;

        finalized.current = false;

        setQr(null);
        setStatus("PENDING");
        setSuccess(false);
        setLoading(true);
        setError("");
        setRemaining(null);
        setCopied("");

        // ================================================
        // HANDLE PAYMENT SUCCESS
        // ================================================

        const finishSuccess = () => {
            if (disposed || finalized.current) return;

            finalized.current = true;

            window.clearTimeout(pollTimer);

            setSuccess(true);
            setStatus("PAID");

            successTimer.current = window.setTimeout(
                async () => {
                    if (disposed) return;

                    try {
                        await callbacks.current.onPaid?.();
                    } catch (err) {
                        console.error(
                            "ON PAYMENT PAID ERROR:",
                            err
                        );
                    }

                    if (!disposed) {
                        callbacks.current.onClose?.();
                    }
                },
                2000
            );
        };

        // ================================================
        // LOAD PAYMENT QR
        // ================================================

        const loadQr = async () => {
            try {
                const details =
                    await getPaymentByBookingId(bookingId);

                if (disposed) return;

                const current = String(
                    details?.status || ""
                ).toUpperCase();

                if (current) {
                    setStatus(current);
                }

                if (
                    current === "PAID" ||
                    current === "SUCCESS"
                ) {
                    finishSuccess();
                    return;
                }

                if (
                    TERMINAL_STATUSES.includes(current) ||
                    secondsLeft(details?.expiredAt) === 0
                ) {
                    setStatus(
                        TERMINAL_STATUSES.includes(current)
                            ? current
                            : "EXPIRED"
                    );
                    return;
                }

                if (current !== "PENDING") {
                    setError(
                        "Giao dịch không còn đủ điều kiện thanh toán."
                    );
                    return;
                }

                const result =
                    await getPaymentQrByBookingId(bookingId);

                if (disposed) return;

                setQr(result);
                setRemaining(
                    secondsLeft(result?.expiredAt)
                );
            } catch (err) {
                if (!disposed) {
                    setError(
                        err?.response?.data?.message ||
                        err?.message ||
                        "Không thể tải mã QR thanh toán."
                    );
                }
            } finally {
                if (!disposed) {
                    setLoading(false);
                }
            }
        };

        // ================================================
        // POLL PAYMENT STATUS
        // ================================================

        const pollStatus = async () => {
            if (disposed || finalized.current) return;

            try {
                const details =
                    await getPaymentByBookingId(bookingId);

                if (disposed) return;

                const current = String(
                    details?.status || ""
                ).toUpperCase();

                if (current) {
                    setStatus(current);
                }

                if (
                    current === "PAID" ||
                    current === "SUCCESS"
                ) {
                    finishSuccess();
                    return;
                }

                if (TERMINAL_STATUSES.includes(current)) {
                    return;
                }
            } catch (err) {
                console.warn(
                    "PAYMENT STATUS POLL ERROR:",
                    err
                );
            }

            if (!disposed && !finalized.current) {
                pollTimer = window.setTimeout(
                    pollStatus,
                    2500
                );
            }
        };

        void loadQr();

        pollTimer = window.setTimeout(
            pollStatus,
            1500
        );

        return () => {
            disposed = true;

            window.clearTimeout(pollTimer);
            window.clearTimeout(successTimer.current);
        };
    }, [open, bookingId]);

    // =====================================================
    // COUNTDOWN
    // =====================================================

    useEffect(() => {
        if (!open || !qr?.expiredAt || success) return;

        const update = () => {
            setRemaining(
                secondsLeft(qr.expiredAt)
            );
        };

        update();

        const timer = window.setInterval(
            update,
            1000
        );

        return () => {
            window.clearInterval(timer);
        };
    }, [open, qr?.expiredAt, success]);

    // =====================================================
    // ESCAPE KEY
    // =====================================================

    useEffect(() => {
        if (!open) return;

        const onKeyDown = (event) => {
            if (event.key === "Escape" && !success) {
                callbacks.current.onClose?.();
            }
        };

        window.addEventListener(
            "keydown",
            onKeyDown
        );

        return () => {
            window.removeEventListener(
                "keydown",
                onKeyDown
            );
        };
    }, [open, success]);

    // =====================================================
    // COPY TIMER CLEANUP
    // =====================================================

    useEffect(() => {
        return () => {
            window.clearTimeout(copyTimer.current);
        };
    }, []);

    // =====================================================
    // COPY VALUE
    // =====================================================

    const copyValue = async (name, value) => {
        try {
            await navigator.clipboard.writeText(
                String(value)
            );

            setCopied(name);

            window.clearTimeout(copyTimer.current);

            copyTimer.current = window.setTimeout(
                () => {
                    setCopied("");
                },
                1200
            );
        } catch (err) {
            console.error(
                "COPY PAYMENT INFO ERROR:",
                err
            );

            setCopied("");
        }
    };

    // =====================================================
    // EARLY RETURN
    // =====================================================

    if (!open) return null;

    const expired =
        TERMINAL_STATUSES.includes(status) ||
        (!success && remaining === 0);

    // =====================================================
    // RENDER
    // =====================================================

    return createPortal(
        <div
            className="
                fixed inset-0 z-[4000]
                flex items-center justify-center
                overflow-y-auto
                bg-[#122033]/60
                px-3 py-3
                backdrop-blur-[2px]
                sm:px-5
            "
            role="dialog"
            aria-modal="true"
            aria-label="Thanh toán qua mã QR"
        >
            {/* ========================================= */}
            {/* BACKDROP */}
            {/* ========================================= */}

            <div
                className="absolute inset-0"
                onClick={() => {
                    if (!success) {
                        callbacks.current.onClose?.();
                    }
                }}
            />

            {/* ========================================= */}
            {/* MODAL */}
            {/* ========================================= */}

            <div
                className={`
                    relative z-10
                    flex max-h-[calc(100dvh-24px)]
                    w-full max-w-[480px]
                    flex-col overflow-hidden
                    rounded-[20px] bg-white
                    shadow-[0_20px_60px_rgba(15,23,42,0.28)]
                    transition duration-300
                    ${success
                        ? "scale-[0.985] blur-[2px] brightness-95"
                        : ""
                    }
                `}
            >
                {/* ===================================== */}
                {/* HEADER */}
                {/* ===================================== */}

                <div className="flex shrink-0 items-center justify-between gap-3 border-b border-[#E8EEF5] px-4 py-2.5">
                    <div className="min-w-0">
                        <h2 className="truncate text-[13px] font-extrabold text-[#2F416D]">
                            Thanh toán đơn #{bookingId}
                        </h2>

                        <p className="mt-0.5 text-[10px] text-[#8595AB]">
                            Quét mã bằng ứng dụng ngân hàng
                        </p>
                    </div>

                    <button
                        type="button"
                        onClick={() =>
                            callbacks.current.onClose?.()
                        }
                        disabled={success}
                        aria-label="Đóng"
                        className="
                            flex h-7 w-7 shrink-0
                            items-center justify-center
                            rounded-full text-[#71839B]
                            hover:bg-[#F3F6FA]
                            disabled:opacity-40
                        "
                    >
                        <X size={17} />
                    </button>
                </div>

                {/* ===================================== */}
                {/* CONTENT */}
                {/* ===================================== */}

                <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 pb-3 pt-2.5">

                    {/* ================================= */}
                    {/* LOADING */}
                    {/* ================================= */}

                    {loading ? (
                        <div className="flex min-h-[260px] flex-col items-center justify-center gap-2 text-[11px] text-[#7B8BA3]">
                            <LoaderCircle
                                size={27}
                                className="animate-spin text-[#2F416D]"
                            />
                            Đang lấy mã thanh toán...
                        </div>

                    ) : success ? (
                        <div className="h-[260px]" />

                    ) : expired ? (
                        <div className="py-8 text-center">
                            <Clock3
                                size={36}
                                className="mx-auto text-rose-500"
                            />

                            <h3 className="mt-2 text-[14px] font-extrabold text-rose-600">
                                Thanh toán không còn hiệu lực
                            </h3>

                            <p className="mt-2 text-[11px] leading-5 text-[#75869E]">
                                Không chuyển khoản bằng mã QR cũ.
                                Vui lòng kiểm tra trạng thái đơn.
                            </p>
                        </div>

                    ) : error ? (
                        <div className="py-8 text-center">
                            <p className="text-[11px] leading-5 text-rose-600">
                                {error}
                            </p>
                        </div>

                    ) : qr ? (
                        <>
                            {/* ============================= */}
                            {/* COUNTDOWN */}
                            {/* ============================= */}

                            <div className="flex items-center justify-center gap-1.5 rounded-lg bg-[#F2F6FB] px-2 py-1.5 text-[10px] text-[#637894]">
                                <Clock3 size={13} />

                                <span>Còn</span>

                                <strong className="tabular-nums text-[12px] text-[#2F416D]">
                                    {formatCountdown(remaining)}
                                </strong>

                                <span>để thanh toán</span>
                            </div>

                            {/* ============================= */}
                            {/* QR CODE */}
                            {/* ============================= */}

                            <div className="mt-2 flex justify-center">
                                <div className="rounded-[14px] border border-[#E5EAF2] bg-white p-1 shadow-sm">
                                    <img
                                        src={qr.qrUrl}
                                        alt="Mã QR chuyển khoản SePay"
                                        className="
                                            h-[215px] w-[215px]
                                            object-contain
                                            sm:h-[225px] sm:w-[225px]
                                        "
                                    />
                                </div>
                            </div>

                            {/* ============================= */}
                            {/* AMOUNT */}
                            {/* ============================= */}

                            <div className="mt-2 flex items-center justify-center gap-2">
                                <span className="text-[11px] text-[#8796AB]">
                                    Số tiền
                                </span>

                                <span className="text-[17px] font-medium leading-none text-[#E44849]">
                                    {formatMoney(qr.amount)}
                                </span>
                            </div>

                            {/* ============================= */}
                            {/* BANK DETAILS */}
                            {/* ============================= */}

                            <div className="mt-2.5 rounded-xl border border-[#E5EAF2] bg-[#FAFBFD] px-3 py-2.5">

                                {/* BANK + ACCOUNT NAME */}

                                <div className="grid grid-cols-2 gap-3 pb-2.5">
                                    <div className="min-w-0">
                                        <p className="text-[10px] text-[#8B98AB]">
                                            Ngân hàng
                                        </p>

                                        <p className="mt-0.5 break-words text-[11px] font-semibold text-[#2F416D]">
                                            {qr.bankCode || "—"}
                                        </p>
                                    </div>

                                    <div className="min-w-0">
                                        <p className="text-[10px] text-[#8B98AB]">
                                            Chủ tài khoản
                                        </p>

                                        <p className="mt-0.5 break-words text-[11px] font-semibold text-[#2F416D]">
                                            {qr.accountName || "—"}
                                        </p>
                                    </div>
                                </div>

                                {/* ACCOUNT NUMBER */}

                                <div className="flex items-center justify-between gap-3 border-t border-[#E8EEF5] py-2">
                                    <div className="min-w-0">
                                        <p className="text-[10px] text-[#8B98AB]">
                                            Số tài khoản
                                        </p>

                                        <p className="mt-0.5 break-all text-[11px] font-medium text-[#2F416D]">
                                            {qr.accountNumber || "—"}
                                        </p>
                                    </div>

                                    <CopyButton
                                        copyName="account"
                                        value={qr.accountNumber}
                                        label="số tài khoản"
                                        copied={copied}
                                        onCopy={copyValue}
                                    />
                                </div>

                                {/* TRANSFER CONTENT */}

                                <div className="flex items-center justify-between gap-3 border-t border-[#E8EEF5] pt-2">
                                    <div className="min-w-0 flex-1">
                                        <p className="text-[10px] text-[#8B98AB]">
                                            Nội dung chuyển khoản
                                        </p>

                                        <p className="mt-0.5 break-all text-[11px] font-medium text-[#E44849]">
                                            {qr.transferContent || "—"}
                                        </p>
                                    </div>

                                    <CopyButton
                                        copyName="content"
                                        value={qr.transferContent}
                                        label="nội dung chuyển khoản"
                                        copied={copied}
                                        onCopy={copyValue}
                                    />
                                </div>
                            </div>

                            {/* ============================= */}
                            {/* AUTO CONFIRM */}
                            {/* ============================= */}

                            <div className="mt-2 flex items-center justify-center gap-1.5 text-center text-[10px] text-[#8494A9]">
                                <RefreshCw
                                    size={12}
                                    className="shrink-0 animate-spin"
                                />

                                <span>
                                    Tự động xác nhận khi ngân hàng ghi nhận
                                </span>
                            </div>
                        </>
                    ) : null}
                </div>

                {/* ===================================== */}
                {/* FOOTER */}
                {/* ===================================== */}

                <div className="shrink-0 border-t border-[#EEF2F7] px-4 py-2">
                    <button
                        type="button"
                        onClick={() =>
                            callbacks.current.onClose?.()
                        }
                        disabled={success}
                        className="
                            w-full rounded-lg
                            border border-[#DCE4EE]
                            py-2 text-[11px] font-bold
                            text-[#2F416D]
                            transition hover:bg-[#F6F8FB]
                            disabled:opacity-40
                        "
                    >
                        Đóng
                    </button>
                </div>
            </div>

            {/* ========================================= */}
            {/* SUCCESS OVERLAY */}
            {/* ========================================= */}

            {success && (
                <div
                    className="
                        pointer-events-none absolute inset-0 z-20
                        flex flex-col items-center justify-center
                    "
                    role="status"
                    aria-live="polite"
                >
                    <div className="flex h-20 w-20 items-center justify-center rounded-full bg-white shadow-xl">
                        <CheckCircle2
                            size={58}
                            strokeWidth={1.8}
                            className="text-emerald-500"
                        />
                    </div>

                    <p className="mt-3 rounded-xl bg-white px-4 py-2 text-[15px] font-extrabold text-emerald-600 shadow-lg">
                        Thanh toán thành công
                    </p>
                </div>
            )}
        </div>,
        document.body
    );
}
