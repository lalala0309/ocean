import {
    Clock,
    CreditCard,
    ShieldCheck,
    X,
} from "lucide-react-native";

import {
    useEffect,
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

import {
    getBookingDetail,
    getPaymentQrByBookingId,
} from "../../api/BookingApi";

type Props = {
    open: boolean;

    bookingId:
        | number
        | null;

    onClose:
        () => void;

    onPaid?:
        () =>
            | void
            | Promise<void>;
};

export default function PaymentQrModal({
    open,
    bookingId,
    onClose,
    onPaid,
}: Props) {
    const [
        paymentQr,
        setPaymentQr,
    ] =
        useState<any>(
            null,
        );

    const [
        loading,
        setLoading,
    ] =
        useState(false);

    const [
        error,
        setError,
    ] =
        useState("");

    useEffect(() => {
        if (
            !open ||
            !bookingId
        ) {
            return;
        }

        const loadPaymentQr =
            async () => {
                try {
                    setLoading(
                        true,
                    );

                    setError(
                        "",
                    );

                    setPaymentQr(
                        null,
                    );

                    const result =
                        await getPaymentQrByBookingId(
                            bookingId,
                        );

                    setPaymentQr(
                        result,
                    );
                } catch (
                    err
                ) {
                    console.error(
                        "Không thể tải QR thanh toán:",
                        err,
                    );

                    setError(
                        "Không thể tải mã QR thanh toán. Vui lòng thử lại.",
                    );
                } finally {
                    setLoading(
                        false,
                    );
                }
            };

        void loadPaymentQr();
    }, [
        open,
        bookingId,
    ]);

    useEffect(() => {
        if (
            !open ||
            !bookingId
        ) {
            return;
        }

        let cancelled =
            false;

        let timeoutId:
            ReturnType<
                typeof setTimeout
            > | null =
            null;

        const checkPaymentStatus =
            async () => {
                try {
                    const booking =
                        await getBookingDetail(
                            bookingId,
                        );

                    if (
                        cancelled
                    ) {
                        return;
                    }

                    const paymentStatus =
                        booking
                            ?.paymentStatus
                            ?.toUpperCase();

                    if (
                        paymentStatus ===
                        "PAID"
                    ) {
                        await onPaid?.();

                        onClose();

                        return;
                    }

                    timeoutId =
                        setTimeout(
                            () => {
                                void checkPaymentStatus();
                            },
                            2000,
                        );
                } catch (
                    err
                ) {
                    console.error(
                        "Không thể kiểm tra trạng thái thanh toán:",
                        err,
                    );

                    if (
                        !cancelled
                    ) {
                        timeoutId =
                            setTimeout(
                                () => {
                                    void checkPaymentStatus();
                                },
                                2000,
                            );
                    }
                }
            };

        timeoutId =
            setTimeout(
                () => {
                    void checkPaymentStatus();
                },
                2000,
            );

        return () => {
            cancelled =
                true;

            if (
                timeoutId
            ) {
                clearTimeout(
                    timeoutId,
                );
            }
        };
    }, [
        open,
        bookingId,
        onClose,
        onPaid,
    ]);

    return (
        <Modal
            visible={
                open
            }
            transparent
            animationType="slide"
            onRequestClose={
                onClose
            }
        >
            <View className="flex-1 justify-end bg-black/45">
                <View className="max-h-[92%] overflow-hidden rounded-t-[28px] bg-white">
                    <View className="items-center pt-2">
                        <View className="h-1 w-10 rounded-full bg-slate-300" />
                    </View>

                    <View className="flex-row items-center border-b border-slate-100 px-4 pb-3 pt-3">
                        <View className="flex-1">
                            <Text className="text-[16px] font-black text-[#2F416D]">
                                Thanh toán đơn hàng
                            </Text>

                            <Text className="mt-1 text-[10px] text-[#587C8D]">
                                Quét mã QR để chuyển tiền vào Ocean
                            </Text>
                        </View>

                        <Pressable
                            onPress={
                                onClose
                            }
                            className="h-9 w-9 items-center justify-center rounded-full bg-[#F5EFEB]"
                        >
                            <X
                                size={18}
                                color="#587C8D"
                            />
                        </Pressable>
                    </View>

                    <ScrollView
                        showsVerticalScrollIndicator={
                            false
                        }
                        contentContainerStyle={{
                            padding:
                                18,

                            paddingBottom:
                                30,
                        }}
                    >
                        {loading && (
                            <View className="min-h-[330px] items-center justify-center">
                                <ActivityIndicator
                                    size="large"
                                    color="#2F416D"
                                />

                                <Text className="mt-3 text-xs text-[#587C8D]">
                                    Đang tải mã thanh toán...
                                </Text>
                            </View>
                        )}

                        {!loading &&
                            !!error && (
                                <View>
                                    <View className="rounded-2xl border border-red-200 bg-red-50 p-4">
                                        <Text className="text-center text-xs leading-5 text-red-600">
                                            {
                                                error
                                            }
                                        </Text>
                                    </View>

                                    <Pressable
                                        onPress={
                                            onClose
                                        }
                                        className="mt-4 h-12 items-center justify-center rounded-xl bg-[#2F416D]"
                                    >
                                        <Text className="font-bold text-white">
                                            Đóng
                                        </Text>
                                    </Pressable>
                                </View>
                            )}

                        {!loading &&
                            !error &&
                            paymentQr && (
                                <>
                                    <View className="flex-row rounded-2xl border border-blue-200 bg-blue-50 p-3">
                                        <ShieldCheck
                                            size={18}
                                            color="#2563EB"
                                        />

                                        <Text className="ml-2 flex-1 text-[10px] leading-5 text-blue-700">
                                            Khoản thanh toán sẽ được chuyển vào tài khoản Ocean và được giữ cho đến khi dịch vụ hoàn thành.
                                        </Text>
                                    </View>

                                    <View className="mt-4 items-center">
                                        <View className="rounded-2xl border border-[#CBD9E6] bg-white p-3">
                                            <Image
                                                source={{
                                                    uri:
                                                        paymentQr.qrUrl,
                                                }}
                                                className="h-56 w-56"
                                                resizeMode="contain"
                                            />
                                        </View>

                                        <Text className="mt-3 text-[10px] text-[#587C8D]">
                                            Mở ứng dụng ngân hàng và quét mã QR
                                        </Text>
                                    </View>

                                    <View className="mt-4 rounded-2xl border border-[#CBD9E6] bg-[#F5EFEB] p-4">
                                        <PaymentRow
                                            label="Ngân hàng"
                                            value={
                                                paymentQr.bankCode
                                            }
                                        />

                                        <PaymentRow
                                            label="Số tài khoản"
                                            value={
                                                paymentQr.accountNumber
                                            }
                                        />

                                        <PaymentRow
                                            label="Chủ tài khoản"
                                            value={
                                                paymentQr.accountName
                                            }
                                        />

                                        <PaymentRow
                                            label="Số tiền"
                                            value={`${Number(
                                                paymentQr.amount ??
                                                    0,
                                            ).toLocaleString(
                                                "vi-VN",
                                            )}đ`}
                                            highlight
                                        />

                                        <PaymentRow
                                            label="Nội dung"
                                            value={
                                                paymentQr.transferContent
                                            }
                                            highlight
                                        />
                                    </View>

                                    <View className="mt-4 flex-row items-center justify-center">
                                        <Clock
                                            size={14}
                                            color="#D97706"
                                        />

                                        <Text className="ml-1.5 text-[10px] text-amber-600">
                                            Vui lòng thanh toán trước thời gian hết hạn.
                                        </Text>
                                    </View>

                                    <View className="mt-3 flex-row rounded-2xl border border-amber-200 bg-amber-50 p-3">
                                        <CreditCard
                                            size={16}
                                            color="#D97706"
                                        />

                                        <Text className="ml-2 flex-1 text-[10px] leading-5 text-amber-700">
                                            Vui lòng giữ nguyên số tiền và nội dung chuyển khoản để hệ thống nhận diện giao dịch chính xác.
                                        </Text>
                                    </View>

                                    <Pressable
                                        onPress={
                                            onClose
                                        }
                                        className="mt-4 h-12 items-center justify-center rounded-xl bg-[#2F416D]"
                                    >
                                        <Text className="font-bold text-white">
                                            Đóng
                                        </Text>
                                    </Pressable>
                                </>
                            )}
                    </ScrollView>
                </View>
            </View>
        </Modal>
    );
}

function PaymentRow({
    label,
    value,
    highlight = false,
}: {
    label: string;
    value?: any;
    highlight?: boolean;
}) {
    return (
        <View className="mb-3 flex-row items-start">
            <Text className="w-[36%] text-[10px] text-[#587C8D]">
                {label}
            </Text>

            <Text
                selectable
                className={`flex-1 text-right text-[11px] font-bold ${
                    highlight
                        ? "text-red-500"
                        : "text-[#2F416D]"
                }`}
            >
                {value ||
                    "—"}
            </Text>
        </View>
    );
}