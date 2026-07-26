import {
    Clock,
    CreditCard,
    LoaderCircle,
    ShieldCheck,
    X
} from "lucide-react";
import { useEffect, useState } from "react";
import { getBookingDetail,getPaymentQrByBookingId } from "../../api/BookingApi";

export default function PaymentQrModal({
    open,
    bookingId,
    onClose,
    onPaid,
}) {
    const [paymentQr, setPaymentQr] = useState(null);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");

    useEffect(() => {
        if (!open || !bookingId) {
            return;
        }

        const loadPaymentQr = async () => {
            try {
                setLoading(true);
                setError("");
                setPaymentQr(null);

                const result =
                    await getPaymentQrByBookingId(bookingId);

                setPaymentQr(result);
            } catch (err) {
                console.error(
                    "Không thể tải QR thanh toán:",
                    err
                );

                setError(
                    "Không thể tải mã QR thanh toán. Vui lòng thử lại."
                );
            } finally {
                setLoading(false);
            }
        };

        loadPaymentQr();
    }, [open, bookingId]);

    useEffect(() => {
        if (!open || !bookingId) {
            return;
        }

        let cancelled = false;
        let timeoutId = null;

        const checkPaymentStatus = async () => {
            try {
                const booking = await getBookingDetail(
                    bookingId
                );

                if (cancelled) {
                    return;
                }

                const paymentStatus =
                    booking?.paymentStatus?.toUpperCase();

                if (paymentStatus === "PAID") {
                    await onPaid?.();
                    onClose();
                    return;
                }

                /*
                * Chỉ tiếp tục kiểm tra khi modal vẫn mở
                * và giao dịch chưa thanh toán.
                */
                timeoutId = window.setTimeout(
                    checkPaymentStatus,
                    2000
                );
            } catch (error) {
                console.error(
                    "Không thể kiểm tra trạng thái thanh toán:",
                    error
                );

                /*
                * Lỗi mạng tạm thời không đóng modal.
                * Tiếp tục thử lại sau 2 giây.
                */
                if (!cancelled) {
                    timeoutId = window.setTimeout(
                        checkPaymentStatus,
                        2000
                    );
                }
            }
        };

        timeoutId = window.setTimeout(
            checkPaymentStatus,
            2000
        );

        return () => {
            cancelled = true;

            if (timeoutId) {
                window.clearTimeout(timeoutId);
            }
        };
    }, [
        open,
        bookingId,
        onClose,
        onPaid,
    ]);

    if (!open) {
        return null;
    }

    return (
        <div className="fixed inset-0 z-[100] flex items-center justify-center px-4">
            <button
                type="button"
                aria-label="Đóng cửa sổ thanh toán"
                onClick={onClose}
                className="absolute inset-0 bg-black/50"
            />

            <div className="relative z-10 max-h-[90vh] w-full max-w-md overflow-y-auto rounded-md border border-[#CBD9E6] bg-white shadow-2xl">
                <div className="flex items-center justify-between border-b border-[#F5EFEB] px-5 py-4">
                    <div>
                        <h2 className="text-base font-black text-[#2F416D]">
                            Thanh toán đơn hàng
                        </h2>

                        <p className="mt-0.5 text-[11px] text-[#587C8D]">
                            Quét mã QR để chuyển tiền vào Ocean
                        </p>
                    </div>

                    <button
                        type="button"
                        onClick={onClose}
                        className="rounded-full p-1.5 text-[#587C8D] hover:bg-[#F5EFEB]"
                    >
                        <X size={19} />
                    </button>
                </div>

                <div className="p-5">
                    {loading && (
                        <div className="flex min-h-72 flex-col items-center justify-center gap-3">
                            <LoaderCircle
                                size={34}
                                className="animate-spin text-[#2F416D]"
                            />

                            <p className="text-xs text-[#587C8D]">
                                Đang tải mã thanh toán...
                            </p>
                        </div>
                    )}

                    {!loading && error && (
                        <div className="space-y-4 text-center">
                            <div className="rounded-sm border border-red-200 bg-red-50 px-4 py-4 text-xs leading-relaxed text-red-600">
                                {error}
                            </div>

                            <button
                                type="button"
                                onClick={onClose}
                                className="w-full rounded-sm bg-[#2F416D] py-3 text-sm font-bold text-white"
                            >
                                Đóng
                            </button>
                        </div>
                    )}

                    {!loading && !error && paymentQr && (
                        <div className="space-y-4">
                            <div className="rounded-sm border border-blue-200 bg-blue-50 px-4 py-3">
                                <div className="flex items-start gap-2">
                                    <ShieldCheck
                                        size={17}
                                        className="mt-0.5 shrink-0 text-blue-600"
                                    />

                                    <p className="text-[11px] leading-relaxed text-blue-700">
                                        Khoản thanh toán sẽ được chuyển vào
                                        tài khoản Ocean và được giữ cho đến
                                        khi dịch vụ hoàn thành.
                                    </p>
                                </div>
                            </div>

                            <div className="flex justify-center">
                                <div className="rounded-md border border-[#CBD9E6] bg-white p-3">
                                    <img
                                        src={paymentQr.qrUrl}
                                        alt="Mã QR thanh toán Ocean"
                                        className="h-56 w-56 object-contain"
                                    />
                                </div>
                            </div>

                            <p className="text-center text-[11px] text-[#587C8D]">
                                Mở ứng dụng ngân hàng và quét mã QR
                            </p>

                            <div className="space-y-2 rounded-sm border border-[#CBD9E6] bg-[#F5EFEB] p-4 text-xs">
                                <PaymentRow
                                    label="Ngân hàng"
                                    value={paymentQr.bankCode}
                                />

                                <PaymentRow
                                    label="Số tài khoản"
                                    value={paymentQr.accountNumber}
                                />

                                <PaymentRow
                                    label="Chủ tài khoản"
                                    value={paymentQr.accountName}
                                />

                                <PaymentRow
                                    label="Số tiền"
                                    value={`${Number(
                                        paymentQr.amount || 0
                                    ).toLocaleString("vi-VN")}đ`}
                                    highlight
                                />

                                <PaymentRow
                                    label="Nội dung"
                                    value={paymentQr.transferContent}
                                    highlight
                                />
                            </div>

                            <div className="flex items-center justify-center gap-1.5 text-[11px] text-amber-600">
                                <Clock size={13} />

                                <span>
                                    Vui lòng thanh toán trước thời gian hết hạn.
                                </span>
                            </div>

                            <div className="flex items-start gap-2 rounded-sm border border-amber-200 bg-amber-50 px-3 py-3">
                                <CreditCard
                                    size={15}
                                    className="mt-0.5 shrink-0 text-amber-600"
                                />

                                <p className="text-[10px] leading-relaxed text-amber-700">
                                    Vui lòng giữ nguyên số tiền và nội dung
                                    chuyển khoản để hệ thống nhận diện giao
                                    dịch chính xác.
                                </p>
                            </div>

                            <button
                                type="button"
                                onClick={onClose}
                                className="w-full rounded-sm bg-[#2F416D] py-3 text-sm font-bold text-white transition hover:bg-[#2F416D]/90"
                            >
                                Đóng
                            </button>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}

function PaymentRow({
    label,
    value,
    highlight = false
}) {
    return (
        <div className="flex items-start justify-between gap-4">
            <span className="shrink-0 text-[#587C8D]">
                {label}
            </span>

            <span
                className={`break-all text-right font-semibold ${
                    highlight
                        ? "text-red-500"
                        : "text-[#2F416D]"
                }`}
            >
                {value || "—"}
            </span>
        </div>
    );
}