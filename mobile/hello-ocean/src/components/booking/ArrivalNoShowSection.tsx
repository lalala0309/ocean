// =====================================================
// KHU "KHÁCH VẮNG MẶT" TRONG CHI TIẾT ĐƠN (provider + staff)
//
// - ARRIVAL_CONFIRMING: đếm ngược thời gian chờ khách,
//   hết giờ thì cho bấm "Kết thúc đơn" -> mở hộp xác nhận
//   -> POST /api/bookings/{id}/arrival/resolve { resolutionType: "AUTO" }
// - BOOM: hiện kết quả xử lý khách không tiếp nhận.
// Giống web: components/booking/NoShowResolutionModal.jsx
// =====================================================

import {
    AlertTriangle,
    Clock3,
    Info,
    X,
} from "lucide-react-native";

import {
    useEffect,
    useState,
} from "react";

import {
    ActivityIndicator,
    Alert,
    Modal,
    Pressable,
    Text,
    View,
} from "react-native";

import {
    resolveArrivalNoShow,
    type ProviderBooking,
} from "../../api/BookingApi";

import {
    emitOrderNotification,
} from "../../events/notificationEvents";

import {
    formatCountdown,
    formatNoShowTime,
    getNoShowErrorMessage,
    getNoShowResultText,
    getRemainingMs,
    getValidCallCount,
    isInsufficientEvidence,
    REQUIRED_VALID_CALLS,
} from "../../utils/noShowUtils";

type Props = {
    order: ProviderBooking;
    /** true: người đang xem là người thực hiện đơn (provider cá nhân hoặc staff) */
    canResolve: boolean;
    /** Gọi lại API chi tiết đơn sau khi xử lý xong */
    onResolved: () => void | Promise<void>;
};

export default function ArrivalNoShowSection({
    order,
    canResolve,
    onResolved,
}: Props) {
    const isWaiting =
        order.status === "ARRIVAL_CONFIRMING";

    const [now, setNow] =
        useState(() => Date.now());

    const [modalVisible, setModalVisible] =
        useState(false);

    const [resolving, setResolving] =
        useState(false);

    const [warning, setWarning] =
        useState("");

    // Đồng hồ đếm ngược: chỉ chạy khi đang chờ khách
    useEffect(() => {
        if (!isWaiting) {
            return undefined;
        }

        setNow(Date.now());

        const timerId = setInterval(() => {
            setNow(Date.now());
        }, 1000);

        return () => {
            clearInterval(timerId);
        };
    }, [isWaiting]);

    // Đơn đổi trạng thái (polling 5 giây) thì đóng hộp xác nhận
    useEffect(() => {
        if (!isWaiting && modalVisible && !resolving) {
            setModalVisible(false);
            setWarning("");
        }
    }, [isWaiting, modalVisible, resolving]);

    // ================= ĐƠN BOOM: HIỆN KẾT QUẢ =================
    if (order.status === "BOOM") {
        const processedAt =
            formatNoShowTime(order.noShowProcessedAt);

        return (
            <View className="mx-5 mt-5 rounded-2xl border border-rose-200 bg-rose-50 p-4">
                <View className="flex-row items-start">
                    <AlertTriangle
                        size={18}
                        color="#E11D48"
                    />

                    <View className="ml-3 flex-1">
                        <Text className="text-[13px] font-bold text-rose-700">
                            Đơn đã kết thúc: khách không tiếp nhận
                        </Text>

                        <Text className="mt-1 text-[11px] leading-5 text-rose-600">
                            {getNoShowResultText(order.noShowResult)}
                        </Text>

                        {processedAt ? (
                            <Text className="mt-1 text-[10px] text-rose-500">
                                Xử lý lúc: {processedAt}
                            </Text>
                        ) : undefined}
                    </View>
                </View>
            </View>
        );
    }

    if (!isWaiting) {
        return null;
    }

    // ================= ĐANG CHỜ KHÁCH =================
    const remainingMs =
        getRemainingMs(order.arrivalWaitingDeadline, now);

    const hasDeadline =
        Number.isFinite(remainingMs);

    const expired =
        hasDeadline && remainingMs <= 0;

    const blocked =
        !!order.serviceStartedAt ||
        order.customerCancelReported === true ||
        order.customerCancelConfirmed === true ||
        !!order.noShowProcessedAt;

    const canPress =
        canResolve &&
        expired &&
        !blocked &&
        !resolving;

    const handleOpen = () => {
        if (!hasDeadline) {
            Alert.alert(
                "Không thể kết thúc đơn",
                "Không tìm thấy thời hạn chờ hợp lệ.",
            );
            return;
        }

        if (!expired) {
            Alert.alert(
                "Chưa hết thời gian chờ",
                "Vui lòng chờ hết thời gian rồi thử lại.",
            );
            return;
        }

        if (order.serviceStartedAt) {
            Alert.alert(
                "Không thể kết thúc đơn",
                "Dịch vụ đã bắt đầu.",
            );
            return;
        }

        if (
            order.customerCancelReported === true ||
            order.customerCancelConfirmed === true
        ) {
            Alert.alert(
                "Không thể kết thúc đơn",
                "Khách đã gửi yêu cầu hủy đơn.",
            );
            return;
        }

        setWarning("");
        setModalVisible(true);
    };

    const handleClose = () => {
        if (resolving) {
            return;
        }

        setModalVisible(false);
        setWarning("");
    };

    const handleConfirm = async () => {
        try {
            setResolving(true);
            setWarning("");

            const result =
                await resolveArrivalNoShow(
                    order.bookingId,
                    "AUTO",
                );

            setModalVisible(false);

            // Danh sách đơn (ProviderOrdersScreen / StaffOrdersScreen)
            // đang nghe sự kiện này để tải lại
            emitOrderNotification();

            await onResolved();

            Alert.alert(
                "Đã kết thúc đơn",
                result?.message ||
                    "Đơn đã kết thúc do khách không tiếp nhận dịch vụ.",
            );
        } catch (error: any) {
            console.error(
                "RESOLVE NO SHOW ERROR:",
                error,
            );

            // Chưa đủ cuộc gọi: giữ hộp mở, hiện cảnh báo
            if (isInsufficientEvidence(error)) {
                const count =
                    getValidCallCount(error);

                setWarning(
                    count !== null
                        ? `Hệ thống mới ghi nhận ${count}/${REQUIRED_VALID_CALLS} cuộc gọi hợp lệ. Hãy gọi thêm cho khách rồi thử lại.`
                        : "Hệ thống chưa ghi nhận đủ số cuộc gọi hợp lệ.",
                );
                return;
            }

            setModalVisible(false);

            Alert.alert(
                "Không thể kết thúc đơn",
                getNoShowErrorMessage(error),
            );

            await onResolved();
        } finally {
            setResolving(false);
        }
    };

    return (
        <View className="mx-5 mt-5 rounded-2xl border border-blue-100 bg-white p-4">
            <View className="flex-row items-center justify-between">
                <View className="flex-1 pr-3">
                    <Text className="text-[13px] font-bold text-[#2F416D]">
                        Chờ khách tại điểm hẹn
                    </Text>

                    <Text className="mt-1 text-[11px] leading-4 text-[#587C8D]">
                        {order.customerMetConfirmed === true
                            ? "Khách đã xác nhận gặp. Bạn có thể bắt đầu dịch vụ."
                            : "Chờ khách xác nhận đã gặp trước khi bắt đầu."}
                    </Text>
                </View>

                <View
                    className={`flex-row items-center rounded-xl px-3 py-2 ${
                        expired ? "bg-rose-50" : "bg-blue-50"
                    }`}
                >
                    <Clock3
                        size={14}
                        color={expired ? "#E11D48" : "#2563EB"}
                    />

                    <Text
                        className={`ml-1.5 text-[13px] font-bold ${
                            expired ? "text-rose-600" : "text-blue-600"
                        }`}
                    >
                        {hasDeadline
                            ? expired
                                ? "Hết giờ"
                                : formatCountdown(remainingMs)
                            : "--:--"}
                    </Text>
                </View>
            </View>

            {order.customerCancelReported === true ? (
                <View className="mt-3 rounded-xl border border-blue-200 bg-blue-50 px-3 py-2">
                    <Text className="text-[11px] font-semibold text-blue-700">
                        Khách đã gửi yêu cầu hủy đơn.
                    </Text>
                </View>
            ) : undefined}

            {canResolve && order.customerMetConfirmed !== true ? (
                <>
                    <View className="mt-3 flex-row items-start">
                        <Info
                            size={14}
                            color="#3B82F6"
                        />

                        <Text className="ml-2 flex-1 text-[10px] leading-4 text-slate-500">
                            Nếu không gặp khách, hãy gọi khách ít nhất {REQUIRED_VALID_CALLS} lần bằng nút Gọi ở mục Thông tin khách hàng. Hết thời gian chờ mới được kết thúc đơn.
                        </Text>
                    </View>

                    <Pressable
                        disabled={!canPress}
                        onPress={handleOpen}
                        className="
                            mt-3
                            flex-row
                            items-center
                            justify-center
                            rounded-xl
                            border
                            border-rose-200
                            bg-white
                            py-3
                            active:bg-rose-50
                            disabled:border-slate-200
                            disabled:bg-slate-100
                        "
                    >
                        <AlertTriangle
                            size={15}
                            color={canPress ? "#E11D48" : "#94A3B8"}
                        />

                        <Text
                            className={`ml-2 text-[12px] font-bold ${
                                canPress ? "text-rose-600" : "text-slate-400"
                            }`}
                        >
                            {expired
                                ? "Kết thúc đơn (khách vắng mặt)"
                                : "Chưa hết thời gian chờ"}
                        </Text>
                    </Pressable>
                </>
            ) : undefined}

            {/* HỘP XÁC NHẬN */}
            <Modal
                visible={modalVisible}
                transparent
                animationType="fade"
                onRequestClose={handleClose}
            >
                <View className="flex-1 items-center justify-center bg-black/50 px-6">
                    <View className="w-full overflow-hidden rounded-2xl bg-white">
                        <View className="flex-row items-center justify-between bg-[#2F416D] px-4 py-3">
                            <View>
                                <Text className="text-[14px] font-bold text-white">
                                    Kết thúc đơn
                                </Text>

                                <Text className="mt-0.5 text-[11px] text-white/70">
                                    Đơn #{order.bookingId}
                                </Text>
                            </View>

                            <Pressable
                                disabled={resolving}
                                onPress={handleClose}
                                className="rounded-lg p-1.5 active:bg-white/10"
                            >
                                <X
                                    size={18}
                                    color="#FFFFFF"
                                />
                            </Pressable>
                        </View>

                        <View className="p-4">
                            {warning ? (
                                <View className="mb-3 rounded-xl border border-amber-300 bg-amber-50 px-3 py-3">
                                    <Text className="text-[12px] font-bold text-amber-800">
                                        Chưa đủ bằng chứng cuộc gọi
                                    </Text>

                                    <Text className="mt-1 text-[11px] leading-4 text-amber-700">
                                        {warning}
                                    </Text>
                                </View>
                            ) : undefined}

                            <View className="rounded-xl border border-rose-200 bg-rose-50 p-3">
                                <Text className="text-[13px] font-bold text-rose-700">
                                    Khách hàng không tiếp nhận dịch vụ
                                </Text>

                                <Text className="mt-1.5 text-[11px] leading-4 text-slate-600">
                                    Bạn muốn xác nhận và kết thúc đơn? Hệ thống sẽ tự đối chiếu thời gian chờ và lịch sử cuộc gọi trước khi quyết định kết quả.
                                </Text>
                            </View>

                            <View className="mt-4 flex-row gap-3">
                                <Pressable
                                    disabled={resolving}
                                    onPress={handleClose}
                                    className="flex-1 items-center rounded-xl border border-slate-300 bg-white py-3 disabled:opacity-50"
                                >
                                    <Text className="text-[12px] font-bold text-slate-700">
                                        Hủy
                                    </Text>
                                </Pressable>

                                <Pressable
                                    disabled={resolving}
                                    onPress={() => {
                                        void handleConfirm();
                                    }}
                                                                        style={{
                                        backgroundColor: "#E11D48",
                                        opacity: resolving ? 0.6 : 1,
                                    }}
                                    className="flex-1 flex-row items-center justify-center rounded-xl py-3"
                                >
                                    {resolving ? (
                                        <ActivityIndicator
                                            size="small"
                                            color="#FFFFFF"
                                        />
                                    ) : (
                                        <Text
                                            style={{ color: "#FFFFFF" }}
                                            className="text-[12px] font-bold"
                                        >
                                            Đồng ý
                                        </Text>
                                    )}
                                </Pressable>
                            </View>
                        </View>
                    </View>
                </View>
            </Modal>
        </View>
    );
}
