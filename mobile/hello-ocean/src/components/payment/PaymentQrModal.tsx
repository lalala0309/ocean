import {
    paymentDate,
} from "../../utils/dateTime";

import {
    AlertCircle,
    Check,
    CheckCircle2,
    Clock,
    Copy,
    RefreshCw,
    X,
} from "lucide-react-native";

import {
    useEffect,
    useRef,
    useState,
} from "react";

import {
    ActivityIndicator,
    Image,
    Modal,
    Pressable,
    ScrollView,
    Text,
    View,
} from "react-native";

import * as Clipboard from "expo-clipboard";

import {
    getPaymentByBookingId,
    getPaymentQrByBookingId,
} from "../../api/BookingApi";

import apiClient from "../../api/apiClient";

// =====================================================
// TYPES
// =====================================================

type Props = {
    open: boolean;

    bookingId: number | null;

    onClose: () => void;

    onPaid?: () => void | Promise<void>;
};

type PaymentQr = {
    qrUrl?: string | null;

    amount?: number;

    bankCode?: string | null;

    accountName?: string | null;

    accountNumber?: string | null;

    transferContent?: string | null;

    expiredAt?: string | null;
};

// =====================================================
// CONSTANTS
// =====================================================

const TERMINAL_STATUSES = [
    "EXPIRED",
    "FAILED",
    "CANCELLED",
    "REFUNDED",
];

const PAYMENT_POLL_INTERVAL = 2500;

const PAYMENT_SUCCESS_DELAY = 2000;

const PAYMENT_STATUS_LABELS: Record<string, string> = {
    EXPIRED: "Thanh toán đã hết hạn",
    FAILED: "Thanh toán thất bại",
    CANCELLED: "Thanh toán đã bị hủy",
    REFUNDED: "Giao dịch đã hoàn tiền",
};

// =====================================================
// HELPERS
// =====================================================

const formatMoney = (
    value?: number | null,
) =>
    `${Number(value ?? 0).toLocaleString("vi-VN")}đ`;

const secondsLeft = (
    value?: string | null,
): number | null => {
    if (!value) {
        return null;
    }

    const target = paymentDate(
        String(value).replace(" ", "T"),
    ).getTime();

    if (!Number.isFinite(target)) {
        return null;
    }

    return Math.max(
        0,
        Math.ceil(
            (target - Date.now()) / 1000,
        ),
    );
};

const formatCountdown = (
    value: number | null,
) => {
    if (value === null) {
        return "--:--";
    }

    const minutes = Math.floor(
        value / 60,
    );

    const seconds = value % 60;

    return (
        `${String(minutes).padStart(2, "0")}:` +
        `${String(seconds).padStart(2, "0")}`
    );
};

const normalizePaymentStatus = (
    status?: string | null,
) =>
    String(status ?? "")
        .trim()
        .toUpperCase();

const isPaidStatus = (
    status: string,
) =>
    status === "PAID" ||
    status === "SUCCESS";

const getErrorMessage = (
    error: any,
    fallback: string,
) =>
    error?.response?.data?.message ||
    error?.response?.data?.error ||
    error?.message ||
    fallback;

// =====================================================
// RESOLVE QR URL
// Sử dụng baseURL từ apiClient.
// =====================================================

const resolveQrUrl = (
    path?: string | null,
): string => {
    if (!path?.trim()) {
        return "";
    }

    const value = path.trim();

    if (
        /^(https?:\/\/|data:|file:|content:)/i.test(
            value,
        )
    ) {
        return value;
    }

    const baseURL =
        apiClient.defaults.baseURL ?? "";

    const origin =
        baseURL.match(
            /^https?:\/\/[^/]+/i,
        )?.[0] ??
        baseURL.replace(/\/+$/, "");

    return `${origin}/${value.replace(/^\/+/, "")}`;
};

// =====================================================
// PAYMENT QR MODAL
// =====================================================

export default function PaymentQrModal({
    open,
    bookingId,
    onClose,
    onPaid,
}: Props) {
    // =================================================
    // STATE
    // =================================================

    const [qr, setQr] =
        useState<PaymentQr | null>(null);

    const [status, setStatus] =
        useState("PENDING");

    const [loading, setLoading] =
        useState(false);

    const [error, setError] =
        useState("");

    const [remaining, setRemaining] =
        useState<number | null>(null);

    const [success, setSuccess] =
        useState(false);

    const [copied, setCopied] =
        useState("");

    const [copyError, setCopyError] =
        useState("");

    const [reloadKey, setReloadKey] =
        useState(0);

    // =================================================
    // REFS
    // =================================================

    const callbacks = useRef({
        onClose,
        onPaid,
    });

    const finalized = useRef(false);

    const successTimer = useRef<
        ReturnType<typeof setTimeout> | null
    >(null);

    const copyTimer = useRef<
        ReturnType<typeof setTimeout> | null
    >(null);

    // =================================================
    // UPDATE CALLBACKS
    // =================================================

    useEffect(() => {
        callbacks.current = {
            onClose,
            onPaid,
        };
    }, [onClose, onPaid]);

    // =================================================
    // LOAD QR + POLL PAYMENT STATUS
    // =================================================

    useEffect(() => {
        if (!open || !bookingId) {
            return;
        }

        let disposed = false;

        let pollTimer:
            | ReturnType<typeof setTimeout>
            | null = null;

        finalized.current = false;

        setQr(null);
        setStatus("PENDING");
        setLoading(true);
        setError("");
        setRemaining(null);
        setSuccess(false);
        setCopied("");
        setCopyError("");

        // =============================================
        // CLEAR POLLING
        // =============================================

        const clearPolling = () => {
            if (pollTimer !== null) {
                clearTimeout(pollTimer);
                pollTimer = null;
            }
        };

        // =============================================
        // PAYMENT SUCCESS
        // =============================================

        const finishSuccess = () => {
            if (
                disposed ||
                finalized.current
            ) {
                return;
            }

            finalized.current = true;

            clearPolling();

            setLoading(false);
            setError("");
            setStatus("PAID");
            setSuccess(true);

            successTimer.current =
                setTimeout(async () => {
                    if (disposed) {
                        return;
                    }

                    try {
                        await callbacks.current.onPaid?.();
                    } catch (err) {
                        console.error(
                            "ON PAYMENT PAID ERROR:",
                            err,
                        );
                    }

                    if (!disposed) {
                        callbacks.current.onClose?.();
                    }
                }, PAYMENT_SUCCESS_DELAY);
        };

        // =============================================
        // PAYMENT TERMINAL
        // =============================================

        const finishTerminal = (
            current: string,
        ) => {
            if (disposed) {
                return;
            }

            clearPolling();

            finalized.current = true;

            setStatus(current);
            setQr(null);
            setLoading(false);
        };

        // =============================================
        // POLL PAYMENT STATUS
        // =============================================

        const pollStatus = async () => {
            if (
                disposed ||
                finalized.current
            ) {
                return;
            }

            try {
                const details =
                    await getPaymentByBookingId(
                        bookingId,
                    );

                if (
                    disposed ||
                    finalized.current
                ) {
                    return;
                }

                const current =
                    normalizePaymentStatus(
                        details?.status,
                    );

                if (current) {
                    setStatus(current);
                }

                // Thanh toán thành công
                if (isPaidStatus(current)) {
                    finishSuccess();
                    return;
                }

                // Giao dịch đã kết thúc
                if (
                    TERMINAL_STATUSES.includes(
                        current,
                    )
                ) {
                    finishTerminal(current);
                    return;
                }
            } catch (err) {
                if (!disposed) {
                    console.warn(
                        "PAYMENT STATUS POLL ERROR:",
                        err,
                    );
                }
            }

            if (
                !disposed &&
                !finalized.current
            ) {
                pollTimer = setTimeout(
                    () => {
                        void pollStatus();
                    },
                    PAYMENT_POLL_INTERVAL,
                );
            }
        };

        // =============================================
        // LOAD PAYMENT QR
        // =============================================

        const loadPaymentQr = async () => {
            try {
                const details =
                    await getPaymentByBookingId(
                        bookingId,
                    );

                if (disposed) {
                    return;
                }

                const current =
                    normalizePaymentStatus(
                        details?.status,
                    );

                if (current) {
                    setStatus(current);
                }

                // Đơn đã thanh toán
                if (isPaidStatus(current)) {
                    finishSuccess();
                    return;
                }

                // Giao dịch không còn hiệu lực
                if (
                    TERMINAL_STATUSES.includes(
                        current,
                    )
                ) {
                    finishTerminal(current);
                    return;
                }

                // Chỉ cho phép thanh toán
                // giao dịch đang PENDING
                if (current !== "PENDING") {
                    setError(
                        "Giao dịch không còn đủ điều kiện thanh toán.",
                    );

                    return;
                }

                // Kiểm tra thời hạn từ Payment Service
                const paymentRemaining =
                    secondsLeft(
                        details?.expiredAt,
                    );

                if (paymentRemaining === 0) {
                    setRemaining(0);

                    // Không hiển thị QR đã hết hạn,
                    // vẫn kiểm tra trạng thái cuối từ server.
                    pollTimer = setTimeout(
                        () => {
                            void pollStatus();
                        },
                        PAYMENT_POLL_INTERVAL,
                    );

                    return;
                }

                // Lấy mã QR
                const result =
                    await getPaymentQrByBookingId(
                        bookingId,
                    );

                if (disposed) {
                    return;
                }

                if (!result) {
                    throw new Error(
                        "Không tìm thấy thông tin thanh toán.",
                    );
                }

                const expiredAt =
                    result.expiredAt ??
                    details?.expiredAt ??
                    null;

                setQr({
                    ...result,
                    expiredAt,
                });

                setRemaining(
                    secondsLeft(expiredAt),
                );

                // Chỉ bắt đầu polling sau khi
                // quá trình tải QR hoàn tất.
                pollTimer = setTimeout(
                    () => {
                        void pollStatus();
                    },
                    PAYMENT_POLL_INTERVAL,
                );
            } catch (err: any) {
                if (!disposed) {
                    setError(
                        getErrorMessage(
                            err,
                            "Không thể tải mã QR thanh toán.",
                        ),
                    );
                }
            } finally {
                if (!disposed) {
                    setLoading(false);
                }
            }
        };

        void loadPaymentQr();

        // =============================================
        // CLEANUP
        // =============================================

        return () => {
            disposed = true;

            clearPolling();

            if (successTimer.current !== null) {
                clearTimeout(
                    successTimer.current,
                );

                successTimer.current = null;
            }

            if (copyTimer.current !== null) {
                clearTimeout(copyTimer.current);

                copyTimer.current = null;
            }
        };
    }, [open, bookingId, reloadKey]);

    // =================================================
    // COUNTDOWN
    // =================================================

    useEffect(() => {
        if (
            !open ||
            !qr?.expiredAt ||
            success ||
            TERMINAL_STATUSES.includes(status)
        ) {
            return;
        }

        const updateCountdown = () => {
            setRemaining(
                secondsLeft(qr.expiredAt),
            );
        };

        updateCountdown();

        const timer = setInterval(
            updateCountdown,
            1000,
        );

        return () => {
            clearInterval(timer);
        };
    }, [
        open,
        qr?.expiredAt,
        success,
        status,
    ]);

    // =================================================
    // COPY PAYMENT INFORMATION
    // =================================================

    const copyValue = async (
        name: string,
        value?: string | number | null,
    ) => {
        if (
            value === null ||
            value === undefined ||
            value === ""
        ) {
            return;
        }

        try {
            setCopyError("");

            await Clipboard.setStringAsync(
                String(value),
            );

            setCopied(name);

            if (copyTimer.current !== null) {
                clearTimeout(copyTimer.current);
            }

            copyTimer.current = setTimeout(
                () => {
                    setCopied("");
                },
                1200,
            );
        } catch (err) {
            console.error(
                "COPY PAYMENT INFO ERROR:",
                err,
            );

            setCopyError(
                "Không thể sao chép thông tin.",
            );
        }
    };

    // =================================================
    // CLOSE MODAL
    // =================================================

    const handleClose = () => {
        if (success) {
            return;
        }

        callbacks.current.onClose?.();
    };

    // =================================================
    // RETRY
    // =================================================

    const handleRetry = () => {
        setReloadKey(
            (previous) => previous + 1,
        );
    };

    // =================================================
    // DISPLAY STATE
    // =================================================

    const expired =
        !success &&
        (
            TERMINAL_STATUSES.includes(status) ||
            remaining === 0
        );

    const expiredLabel =
        PAYMENT_STATUS_LABELS[status] ||
        "Thanh toán đã hết thời gian";

    const qrUrl =
        resolveQrUrl(qr?.qrUrl);

    // =================================================
    // EARLY RETURN
    // =================================================

    if (!open || !bookingId) {
        return null;
    }

    // =================================================
    // RENDER
    // =================================================

    return (
        <Modal
            visible={open}
            transparent
            animationType="slide"
            onRequestClose={handleClose}
        >
            <View className="flex-1 justify-end bg-black/45">

                <View className="max-h-[92%] overflow-hidden rounded-t-[24px] bg-white">

                    {/* HANDLE */}

                    <View className="items-center pt-2.5">
                        <View className="h-1 w-10 rounded-full bg-slate-300" />
                    </View>

                    {/* HEADER */}

                    <View className="flex-row items-center border-b border-slate-100 px-4 pb-3 pt-2.5">

                        <View className="flex-1">

                            <Text className="text-[15px] font-bold text-[#2F416D]">
                                Thanh toán đơn #{bookingId}
                            </Text>

                            <Text className="mt-0.5 text-[11px] text-slate-400">
                                Thanh toán chuyển khoản qua SePay
                            </Text>

                        </View>

                        <Pressable
                            onPress={handleClose}
                            disabled={success}
                            accessibilityLabel="Đóng thanh toán"
                            className="h-9 w-9 items-center justify-center rounded-full bg-slate-100"
                        >
                            <X
                                size={18}
                                color="#64748B"
                            />
                        </Pressable>

                    </View>

                    {/* CONTENT */}

                    <ScrollView
                        showsVerticalScrollIndicator={false}
                        contentContainerStyle={{
                            padding: 16,
                            paddingBottom: 20,
                        }}
                    >

                        {/* LOADING */}

                        {loading ? (
                            <View className="min-h-[280px] items-center justify-center">

                                <ActivityIndicator
                                    size="large"
                                    color="#2F416D"
                                />

                                <Text className="mt-3 text-[12px] text-slate-500">
                                    Đang tải mã thanh toán...
                                </Text>

                            </View>

                        /* SUCCESS */

                        ) : success ? (
                            <View className="min-h-[280px] items-center justify-center px-4">

                                <View className="h-20 w-20 items-center justify-center rounded-full bg-emerald-50">

                                    <CheckCircle2
                                        size={53}
                                        strokeWidth={1.7}
                                        color="#10B981"
                                    />

                                </View>

                                <Text className="mt-4 text-[17px] font-bold text-emerald-600">
                                    Thanh toán thành công
                                </Text>

                                <Text className="mt-2 text-center text-[11px] leading-5 text-slate-500">
                                    Hệ thống đã ghi nhận giao dịch của bạn.
                                </Text>

                                <Text className="mt-1 text-[10px] text-slate-400">
                                    Đang cập nhật thông tin đơn dịch vụ...
                                </Text>

                            </View>

                        /* EXPIRED */

                        ) : expired ? (
                            <View className="min-h-[260px] items-center justify-center px-3">

                                <View className="h-16 w-16 items-center justify-center rounded-full bg-rose-50">

                                    <Clock
                                        size={32}
                                        color="#E11D48"
                                    />

                                </View>

                                <Text className="mt-4 text-center text-[15px] font-bold text-rose-600">
                                    {expiredLabel}
                                </Text>

                                <Text className="mt-2 text-center text-[12px] leading-5 text-slate-500">
                                    Không chuyển khoản bằng mã QR cũ.
                                    Vui lòng kiểm tra lại trạng thái đơn dịch vụ.
                                </Text>

                            </View>

                        /* ERROR */

                        ) : error ? (
                            <View className="min-h-[240px] items-center justify-center px-3">

                                <AlertCircle
                                    size={32}
                                    color="#E11D48"
                                />

                                <Text className="mt-3 text-center text-[12px] leading-5 text-rose-600">
                                    {error}
                                </Text>

                                <Pressable
                                    onPress={handleRetry}
                                    className="mt-4 flex-row items-center rounded-lg bg-[#2F416D] px-4 py-2.5"
                                >

                                    <RefreshCw
                                        size={14}
                                        color="#FFFFFF"
                                    />

                                    <Text className="ml-1.5 text-[11px] font-semibold text-white">
                                        Thử lại
                                    </Text>

                                </Pressable>

                            </View>

                        /* PAYMENT QR */

                        ) : qr ? (
                            <>

                                {/* COUNTDOWN */}

                                <View
                                    className={`flex-row items-center justify-center rounded-lg border px-3 py-2 ${
                                        remaining !== null &&
                                        remaining <= 60
                                            ? "border-rose-100 bg-rose-50"
                                            : "border-[#E2E8F0] bg-[#F6F8FB]"
                                    }`}
                                >

                                    <Clock
                                        size={15}
                                        color={
                                            remaining !== null &&
                                            remaining <= 60
                                                ? "#E11D48"
                                                : "#64748B"
                                        }
                                    />

                                    <Text className="ml-1.5 text-[11px] text-slate-500">
                                        Còn
                                    </Text>

                                    <Text
                                        className={`mx-1.5 text-[14px] font-bold ${
                                            remaining !== null &&
                                            remaining <= 60
                                                ? "text-rose-600"
                                                : "text-[#2F416D]"
                                        }`}
                                    >
                                        {formatCountdown(remaining)}
                                    </Text>

                                    <Text className="text-[11px] text-slate-500">
                                        để thanh toán
                                    </Text>

                                </View>

                                {/* QR CODE */}

                                <View className="mt-3 items-center">

                                    <View className="rounded-2xl border border-slate-200 bg-white p-2">

                                        {qrUrl ? (
                                            <Image
                                                source={{
                                                    uri: qrUrl,
                                                }}
                                                className="h-[210px] w-[210px]"
                                                resizeMode="contain"
                                                accessibilityLabel="Mã QR thanh toán SePay"
                                            />
                                        ) : (
                                            <View className="h-[210px] w-[210px] items-center justify-center">

                                                <AlertCircle
                                                    size={26}
                                                    color="#94A3B8"
                                                />

                                                <Text className="mt-2 text-[11px] text-slate-400">
                                                    Không có mã QR
                                                </Text>

                                            </View>
                                        )}

                                    </View>

                                    <Text className="mt-2 text-center text-[10px] text-slate-400">
                                        Quét mã QR hoặc chuyển khoản theo thông tin bên dưới
                                    </Text>

                                </View>

                                {/* AMOUNT */}

                                <View className="mt-3 flex-row items-center justify-center">

                                    <Text className="text-[12px] text-slate-500">
                                        Số tiền:
                                    </Text>

                                    <Text className="ml-2 text-[21px] font-bold text-[#E44849]">
                                        {formatMoney(qr.amount)}
                                    </Text>

                                    <CopyButton
                                        name="amount"
                                        value={qr.amount}
                                        copied={copied}
                                        onCopy={copyValue}
                                    />

                                </View>

                                {/* BANK INFORMATION */}

                                <View className="mt-3 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-1">

                                    {/* BANK + ACCOUNT NAME */}

                                    <View className="flex-row border-b border-slate-200 py-3">

                                        <View className="mr-3 flex-1">

                                            <Text className="text-[10px] text-slate-400">
                                                Ngân hàng
                                            </Text>

                                            <Text className="mt-1 text-[12px] font-semibold text-[#2F416D]">
                                                {qr.bankCode || "—"}
                                            </Text>

                                        </View>

                                        <View className="flex-1">

                                            <Text className="text-[10px] text-slate-400">
                                                Chủ tài khoản
                                            </Text>

                                            <Text className="mt-1 text-[12px] font-semibold text-[#2F416D]">
                                                {qr.accountName || "—"}
                                            </Text>

                                        </View>

                                    </View>

                                    {/* ACCOUNT NUMBER */}

                                    <PaymentField
                                        label="Số tài khoản"
                                        name="account"
                                        value={qr.accountNumber}
                                        copied={copied}
                                        onCopy={copyValue}
                                    />

                                    {/* TRANSFER CONTENT */}

                                    <PaymentField
                                        label="Nội dung chuyển khoản"
                                        name="content"
                                        value={qr.transferContent}
                                        copied={copied}
                                        onCopy={copyValue}
                                        highlight
                                        last
                                    />

                                </View>

                                {!!copyError && (
                                    <Text className="mt-2 text-center text-[11px] text-rose-600">
                                        {copyError}
                                    </Text>
                                )}

                                {/* AUTO CONFIRM */}

                                <View className="mt-3 flex-row items-center justify-center">

                                    <ActivityIndicator
                                        size="small"
                                        color="#94A3B8"
                                    />

                                    <Text className="ml-2 text-[10px] text-slate-500">
                                        Đang chờ ngân hàng xác nhận giao dịch
                                    </Text>

                                </View>

                                {/* PAYMENT NOTICE */}

                                <View className="mt-3 flex-row rounded-lg border border-amber-100 bg-amber-50 p-2.5">

                                    <AlertCircle
                                        size={15}
                                        color="#D97706"
                                    />

                                    <Text className="ml-2 flex-1 text-[10px] leading-4 text-amber-700">
                                        Vui lòng giữ nguyên số tiền và nội dung
                                        chuyển khoản để hệ thống nhận diện
                                        giao dịch chính xác.
                                    </Text>

                                </View>

                            </>
                        ) : null}

                    </ScrollView>

                    {/* FOOTER */}

                    {!success && (
                        <View className="border-t border-slate-100 bg-white px-4 pb-5 pt-3">

                            <Pressable
                                onPress={handleClose}
                                className="h-11 items-center justify-center rounded-xl border border-[#CBD9E6] bg-white"
                            >

                                <Text className="text-[12px] font-semibold text-[#2F416D]">
                                    Đóng
                                </Text>

                            </Pressable>

                        </View>
                    )}

                </View>

            </View>
        </Modal>
    );
}

// =====================================================
// COPY BUTTON
// =====================================================

type CopyButtonProps = {
    name: string;

    value?: string | number | null;

    copied: string;

    onCopy: (
        name: string,
        value?: string | number | null,
    ) => void | Promise<void>;
};

function CopyButton({
    name,
    value,
    copied,
    onCopy,
}: CopyButtonProps) {
    if (
        value === null ||
        value === undefined ||
        value === ""
    ) {
        return null;
    }

    const isCopied =
        copied === name;

    return (
        <Pressable
            onPress={() => {
                void onCopy(name, value);
            }}
            accessibilityLabel="Sao chép thông tin"
            className="ml-2 h-9 w-9 items-center justify-center rounded-lg"
        >

            {isCopied ? (
                <Check
                    size={17}
                    color="#059669"
                />
            ) : (
                <Copy
                    size={16}
                    color="#64748B"
                />
            )}

        </Pressable>
    );
}

// =====================================================
// PAYMENT FIELD
// =====================================================

type PaymentFieldProps = {
    label: string;

    name: string;

    value?: string | number | null;

    copied: string;

    onCopy: (
        name: string,
        value?: string | number | null,
    ) => void | Promise<void>;

    highlight?: boolean;

    last?: boolean;
};

function PaymentField({
    label,
    name,
    value,
    copied,
    onCopy,
    highlight = false,
    last = false,
}: PaymentFieldProps) {
    return (
        <View
            className={`flex-row items-center py-2.5 ${
                last
                    ? ""
                    : "border-b border-slate-200"
            }`}
        >

            <View className="flex-1">

                <Text className="text-[10px] text-slate-400">
                    {label}
                </Text>

                <Text
                    selectable={false}
                    className={`mt-1 text-[12px] font-semibold ${
                        highlight
                            ? "text-[#E44849]"
                            : "text-[#2F416D]"
                    }`}
                >
                    {value ?? "—"}
                </Text>

            </View>

            <CopyButton
                name={name}
                value={value}
                copied={copied}
                onCopy={onCopy}
            />

        </View>
    );
}