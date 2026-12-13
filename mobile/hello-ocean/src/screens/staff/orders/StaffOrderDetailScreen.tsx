import {
    bookingDate,
    DISPLAY_TIME_ZONE,
} from "../../../utils/dateTime";

import {
    ArrowLeft,
    CalendarDays,
    Clock3,
    CreditCard,
    Image as ImageIcon,
    MessageCircle,
    MessageSquare,
    Navigation,
    Package,
    Phone,
    Star,
    Timer,
    UserRound,
    X,
} from "lucide-react-native";

import * as Location from "expo-location";

import * as ImagePicker from "expo-image-picker";

import {
    useCallback,
    useEffect,
    useState,
} from "react";

import {
    ActivityIndicator,
    Alert,
    Image,
    Pressable,
    ScrollView,
    Text,
    View,
} from "react-native";

import {
    useFocusEffect,
} from "@react-navigation/native";

import {
    SafeAreaView,
} from "react-native-safe-area-context";

import type {
    NativeStackScreenProps,
} from "@react-navigation/native-stack";

import {
    useAuth,
} from "../../../hooks/useAuth";

import {
    sendTrackingLocation,
} from "../../../api/MapApi";

import {
    confirmArrival,
    getBookingDetail,
    markArriving,
    requestCompleteBooking,
    startBooking,
    type ProviderBooking,
} from "../../../api/BookingApi";

import type {
    StaffStackParamList,
} from "../../../navigation/types";

import OrderCallBar from "../../../components/call/OrderCallBar";
import StaffOrderCustomerReview from "../../../components/staff/StaffOrderCustomerReview";

import {
    createBookingStaffCustomerRoom,
} from "../../../api/ChatApi";
import ArrivalNoShowSection from "../../../components/booking/ArrivalNoShowSection";

import {
    API_BASE_URL,
} from "../../../constants/env";

type Props =
    NativeStackScreenProps<
        StaffStackParamList,
        "StaffOrderDetail"
    >;

export default function StaffOrderDetailScreen({
    navigation,
    route,
}: Props) {
    const {
        bookingId,
    } = route.params;

    const {
        user,
    } = useAuth();

    const [
        order,
        setOrder,
    ] = useState<ProviderBooking | null>(
        null,
    );

    const [
        loading,
        setLoading,
    ] = useState(true);

    const [
        error,
        setError,
    ] = useState<string | null>(
        null,
    );

    const [
        processing,
        setProcessing,
    ] = useState(false);

    const [
        completionImages,
        setCompletionImages,
    ] = useState<
        {
            uri: string;
            name?: string;
            type?: string;
        }[]
    >([]);

    const [
        openingChat,
        setOpeningChat,
    ] = useState(false);

    const handleOpenCustomerChat = async () => {
        if (!order?.bookingId || openingChat) {
            return;
        }

        try {
            setOpeningChat(true);

            const res =
                await createBookingStaffCustomerRoom({
                    bookingId: order.bookingId,
                });

            const room = res.data;

            navigation.navigate("StaffChatDetail", {
                roomId: room.roomId,
                roomName:
                    order.customerName ||
                    room.roomName ||
                    "Khách hàng",
                roomType:
                    room.roomType ||
                    "BOOKING_STAFF_CUSTOMER",
                avatarUrl:
                    room.roomAvatar ?? undefined,
            });
        } catch (err: any) {
            console.error(
                "OPEN CUSTOMER CHAT ERROR:",
                err,
            );

            Alert.alert(
                "Không thể mở trò chuyện",
                err?.response?.data?.message ??
                    "Không thể mở cuộc trò chuyện với khách hàng.",
            );
        } finally {
            setOpeningChat(false);
        }
    };

    const loadBookingDetail =
        useCallback(async () => {
            try {
                setLoading(true);
                setError(null);

                const data =
                    await getBookingDetail(
                        bookingId,
                    );

                console.log(
                    "STAFF BOOKING DETAIL:",
                    data,
                );

                setOrder(data);
            } catch (err: any) {
                console.error(
                    "STAFF BOOKING DETAIL ERROR:",
                    err,
                );

                setError(
                    err?.response?.data
                        ?.message ??
                        err?.message ??
                        "Không thể tải chi tiết đơn.",
                );
            } finally {
                setLoading(false);
            }
        }, [bookingId]);

    useFocusEffect(
        useCallback(() => {
            void loadBookingDetail();
        }, [loadBookingDetail]),
    );

    useFocusEffect(
        useCallback(() => {
            if (
                order?.status !== "ARRIVAL_CONFIRMING" &&
                order?.status !== "COMPLETION_CONFIRMING"
            ) {
                return undefined;
            }

            const intervalId = setInterval(async () => {
                try {
                    const data =
                        await getBookingDetail(
                            bookingId,
                        );

                    setOrder(data);

                    console.log(
                        "STAFF ARRIVAL POLLING:",
                        {
                            bookingId,
                            status: data?.status,
                            customerMetConfirmed:
                                data?.customerMetConfirmed,
                        },
                    );
                } catch (err) {
                    console.error(
                        "STAFF ARRIVAL POLLING ERROR:",
                        err,
                    );
                }
            }, 5000);

            return () => {
                clearInterval(intervalId);
            };
        }, [
            bookingId,
            order?.status,
        ]),
    );

    const handleStartMoving = () => {
        if (!order || processing) {
            return;
        }

        if (
            order.bookingType !== "SCHEDULED" ||
            order.status !== "CONFIRMED"
        ) {
            Alert.alert(
                "Không thể bắt đầu di chuyển",
                "Đơn hàng không còn ở trạng thái chờ xuất phát.",
            );
            return;
        }

        Alert.alert(
            "Bắt đầu di chuyển",
            "Bạn xác nhận bắt đầu di chuyển đến khách hàng?",
            [
                {
                    text: "Hủy",
                    style: "cancel",
                },
                {
                    text: "Xác nhận",
                    onPress: async () => {
                        try {
                            setProcessing(true);

                            await markArriving(order.bookingId);

                            await loadBookingDetail();

                            navigation.navigate("StaffRouteMap", {
                                bookingId: order.bookingId,
                            });
                        } catch (err: any) {
                            console.error(
                                "STAFF START MOVING ERROR:",
                                err,
                            );

                            Alert.alert(
                                "Không thể bắt đầu di chuyển",
                                getErrorMessage(err),
                            );
                        } finally {
                            setProcessing(false);
                        }
                    },
                },
            ],
        );
    };
    
    const handleConfirmArrival =
        async () => {
            if (!order) {
                return;
            }

            if (!user?.authId) {
                Alert.alert(
                    "Không thể xác định nhân viên",
                    "Vui lòng đăng nhập lại.",
                );
                return;
            }

            try {
                setProcessing(true);

                const servicesEnabled =
                    await Location.hasServicesEnabledAsync();

                if (!servicesEnabled) {
                    Alert.alert(
                        "Chưa bật định vị",
                        "Vui lòng bật GPS trên điện thoại rồi thử lại.",
                    );
                    return;
                }

                let permission =
                    await Location.getForegroundPermissionsAsync();

                if (
                    permission.status !==
                    Location.PermissionStatus.GRANTED
                ) {
                    permission =
                        await Location.requestForegroundPermissionsAsync();
                }

                if (
                    permission.status !==
                    Location.PermissionStatus.GRANTED
                ) {
                    Alert.alert(
                        "Cần quyền vị trí",
                        "Ocean cần quyền vị trí để xác nhận bạn đã đến nơi.",
                    );
                    return;
                }

                const location =
                    await Location.getCurrentPositionAsync({
                        accuracy:
                            Location.Accuracy.Highest,
                    });

                const accuracy =
                    location.coords.accuracy;

                if (
                    accuracy === null ||
                    accuracy === undefined ||
                    !Number.isFinite(accuracy)
                ) {
                    Alert.alert(
                        "GPS chưa ổn định",
                        "Vui lòng chờ vài giây rồi thử lại.",
                    );
                    return;
                }

                console.log(
                    "STAFF ARRIVAL GPS:",
                    {
                        bookingId:
                            order.bookingId,
                        staffUserId:
                            user.authId,
                        latitude:
                            location.coords.latitude,
                        longitude:
                            location.coords.longitude,
                        accuracy,
                    },
                );

                await sendTrackingLocation({
                    bookingId:
                        order.bookingId,

                    latitude:
                        location.coords.latitude,

                    longitude:
                        location.coords.longitude,

                    accuracy,

                    speed:
                        location.coords.speed,

                    heading:
                        location.coords.heading,

                    source: "REAL",
                });

                await confirmArrival(
                    order.bookingId,
                );

                await loadBookingDetail();

                Alert.alert(
                    "Đã báo đến nơi",
                    "Đang chờ khách hàng xác nhận đã gặp.",
                );
            } catch (err: any) {
                console.error(
                    "STAFF CONFIRM ARRIVAL ERROR:",
                    err,
                );

                Alert.alert(
                    "Không thể xác nhận đã đến",
                    getErrorMessage(err),
                );
            } finally {
                setProcessing(false);
            }
        };

    const handleStartBooking =
        async () => {
            if (!order) {
                return;
            }

            try {
                setProcessing(true);

                await startBooking(
                    order.bookingId,
                );

                await loadBookingDetail();

                Alert.alert(
                    "Thành công",
                    "Đã bắt đầu thực hiện dịch vụ.",
                );
            } catch (err: any) {
                Alert.alert(
                    "Không thể bắt đầu dịch vụ",
                    getErrorMessage(err),
                );
            } finally {
                setProcessing(false);
            }
        };

    const handlePickCompletionImages =
        async () => {
            try {
                const permission =
                    await ImagePicker.requestMediaLibraryPermissionsAsync();

                if (!permission.granted) {
                    Alert.alert(
                        "Cần quyền truy cập ảnh",
                        "Vui lòng cho phép Ocean truy cập thư viện ảnh.",
                    );
                    return;
                }

                const result =
                    await ImagePicker.launchImageLibraryAsync({
                        mediaTypes: ["images"],
                        allowsMultipleSelection: true,
                        quality: 0.8,
                        selectionLimit: 5,
                    });

                if (result.canceled) {
                    return;
                }

                const selected =
                    result.assets.map(
                        (asset, index) => ({
                            uri: asset.uri,
                            name:
                                asset.fileName ??
                                `completion-${Date.now()}-${index}.jpg`,
                            type:
                                asset.mimeType ??
                                "image/jpeg",
                        }),
                    );

                setCompletionImages((previous) => {
                    const combined = [
                        ...previous,
                        ...selected,
                    ];

                    return combined.slice(0, 5);
                });
            } catch (err: any) {
                Alert.alert(
                    "Không thể chọn ảnh",
                    getErrorMessage(err),
                );
            }
        };

    const handleRemoveCompletionImage = (
        indexToRemove: number,
    ) => {
        setCompletionImages((previous) =>
            previous.filter(
                (_, index) =>
                    index !== indexToRemove,
            ),
        );
    };

    const handleRequestComplete =
        async () => {
            if (!order) {
                return;
            }

            if (completionImages.length === 0) {
                Alert.alert(
                    "Chưa có ảnh nghiệm thu",
                    "Vui lòng chọn ít nhất một ảnh trước khi gửi yêu cầu hoàn thành.",
                );
                return;
            }

            try {
                setProcessing(true);

                await requestCompleteBooking(
                    order.bookingId,
                    order.staffUserId ?? null,
                    completionImages.map(
                        (image, index) => ({
                            uri: image.uri,
                            name:
                                image.name ??
                                `completion-${index}.jpg`,
                            type:
                                image.type ??
                                "image/jpeg",
                        }),
                    ),
                );

                setCompletionImages([]);

                await loadBookingDetail();

                Alert.alert(
                    "Đã gửi yêu cầu",
                    "Đang chờ khách hàng xác nhận hoàn thành dịch vụ.",
                );
            } catch (err: any) {
                console.error(
                    "STAFF COMPLETE REQUEST ERROR:",
                    err,
                );

                Alert.alert(
                    "Không thể gửi yêu cầu hoàn thành",
                    getErrorMessage(err),
                );
            } finally {
                setProcessing(false);
            }
        };

    if (loading) {
        return (
            <SafeAreaView
                edges={["top"]}
                className="flex-1 bg-[#F5EFEB]"
            style={{ backgroundColor: "#F5EFEB" }}
            >
                <DetailHeader
                    navigation={
                        navigation
                    }
                    bookingId={
                        bookingId
                    }
                />

                <View className="flex-1 items-center justify-center">
                    <ActivityIndicator
                        size="large"
                        color="#2F416D"
                    />

                    <Text className="mt-3 text-[12px] text-[#587C8D]">
                        Đang tải chi tiết đơn...
                    </Text>
                </View>
            </SafeAreaView>
        );
    }

    if (
        error ||
        !order
    ) {
        return (
            <SafeAreaView
                edges={["top"]}
                className="flex-1 bg-[#F5EFEB]"
            style={{ backgroundColor: "#F5EFEB" }}
            >
                <DetailHeader
                    navigation={
                        navigation
                    }
                    bookingId={
                        bookingId
                    }
                />

                <View className="flex-1 items-center justify-center px-6">
                    <Text className="text-center text-[13px] font-semibold text-red-500">
                        {error ??
                            "Không tìm thấy đơn hàng."}
                    </Text>

                    <Pressable
                        onPress={() =>
                            void loadBookingDetail()
                        }
                        className="mt-4 rounded-xl bg-[#2F416D] px-4 py-3 active:opacity-80"
                    >
                        <Text className="text-[12px] font-bold text-white">
                            Thử lại
                        </Text>
                    </Pressable>
                </View>
            </SafeAreaView>
        );
    }

    const scheduledAt =
        formatDateTime(order.scheduledTime, order.bookingType);

    const duration =
        order.durationMinutes
            ? `${order.durationMinutes} phút`
            : "Chưa xác định";

    const reputation =
        order.customerReputationScore ??
        null;

    const proofImages =
        order.proofImageUrls?.length
            ? order.proofImageUrls
            : order.completionImageUrl
              ? [
                    order.completionImageUrl,
                ]
              : [];

    const showProofSection =
        proofImages.length > 0 ||
        [
            "IN_PROGRESS",
            "COMPLETION_CONFIRMING",
            "COMPLETED",
        ].includes(order.status);

    const hasDiscount =
        order.hasDiscount === true &&
        Number(
            order.discountAmount ?? 0,
        ) > 0;

    const showBottomActions =
        (
            order.bookingType === "SCHEDULED" &&
            order.status === "CONFIRMED"
        ) ||
        [
            "ON_THE_WAY",
            "ARRIVAL_CONFIRMING",
            "IN_PROGRESS",
            "COMPLETION_CONFIRMING",
        ].includes(order.status);

    return (
        <SafeAreaView
            edges={["top"]}
            className="flex-1 bg-[#F5EFEB]"
            style={{ backgroundColor: "#F5EFEB" }}
        >
            {/* HEADER */}
            <View className="flex-row items-center bg-[#2F416D] px-4 py-3">
                <Pressable
                    onPress={() =>
                        navigation.goBack()
                    }
                    className="h-10 w-10 items-center justify-center rounded-xl bg-white/10 active:bg-white/20"
                >
                    <ArrowLeft
                        size={21}
                        color="#FFFFFF"
                    />
                </Pressable>

                <View className="ml-3 flex-1">
                    <Text className="text-[11px] font-semibold text-[#CBD9E6]">
                        Chi tiết đơn hàng
                    </Text>

                    <Text className="mt-0.5 text-[17px] font-bold text-white">
                        #
                        {
                            order.bookingId
                        }
                    </Text>
                </View>

                {order.bookingType === "SCHEDULED" &&
                order.status === "CONFIRMED" ? (
                    <View className="rounded-full border border-violet-200 bg-violet-50 px-2.5 py-1">
                        <Text className="text-[10px] font-bold text-violet-600">
                            Đặt lịch trước
                        </Text>
                    </View>
                ) : (
                    <StatusBadge status={order.status} />
                )}
            </View>

            <ScrollView
                className="flex-1 bg-[#F5EFEB]"
            style={{ backgroundColor: "#F5EFEB" }}
                showsVerticalScrollIndicator={
                    false
                }
                contentContainerStyle={{
                    paddingBottom:
                        showBottomActions
                            ? 115
                            : 35,
                }}
            >
                {/* SERVICE */}
                <View className="px-4 pt-4">
                    <View className="overflow-hidden rounded-xl border border-[#D9E6F2] bg-white">
                        <View className="flex-row items-center p-4">
                            <ServiceImage
                                image={
                                    order.serviceImage
                                }
                            />

                            <View className="ml-3 flex-1">
                                <Text className="text-[10px] font-semibold text-[#64748B]">
                                    {order.serviceCategoryName ??
                                        "Dịch vụ"}
                                </Text>

                                <Text
                                    numberOfLines={
                                        2
                                    }
                                    className="mt-1 text-[16px] font-bold leading-6 text-[#2F416D]"
                                >
                                    {order.serviceName ??
                                        "Dịch vụ"}
                                </Text>

                                <Text
                                    numberOfLines={
                                        1
                                    }
                                    className="mt-1.5 text-[11px] text-[#64748B]"
                                >
                                    {order.packageName ??
                                        "Gói dịch vụ"}
                                </Text>
                            </View>
                        </View>

                        <View className="mx-3 mb-3 flex-row overflow-hidden rounded-lg border border-[#E7EDF2] bg-[#F4F7FA]">
                            <View className="flex-1 px-3 py-2.5">
                                <View className="flex-row items-center gap-1.5">
                                    <CalendarDays size={12} color="#587C8D" />
                                    <Text className="text-[10px] text-[#64748B]">
                                        Lịch hẹn
                                    </Text>
                                </View>

                                <Text className="mt-1 text-[12px] font-semibold text-[#2F416D]">
                                    {
                                        scheduledAt
                                    }
                                </Text>
                            </View>

                            <View className="w-px bg-[#E7EDF2]" />

                            <View className="flex-1 px-3 py-2.5">
                                <View className="flex-row items-center gap-1.5">
                                    <Clock3 size={12} color="#587C8D" />
                                    <Text className="text-[10px] text-[#64748B]">
                                        Thời lượng
                                    </Text>
                                </View>

                                <Text className="mt-1 text-[12px] font-semibold text-[#2F416D]">
                                    {
                                        duration
                                    }
                                </Text>
                            </View>
                        </View>
                    </View>
                </View>

                {/* CUSTOMER */}
                <Section title="Thông tin khách hàng">
                    <View className="flex-row items-center">
                        <View className="h-10 w-10 items-center justify-center rounded-full bg-[#EEF2F7]">
                            <UserRound
                                size={19}
                                color="#2F416D"
                            />
                        </View>

                        <View className="ml-3 flex-1">
                            <Text className="text-[14px] font-bold text-[#26354D]">
                                {order.customerName ??
                                    "Chưa có tên khách"}
                            </Text>

                            <View className="mt-1.5 flex-row items-center">
                                <Phone
                                    size={13}
                                    color="#587C8D"
                                />

                                <Text className="ml-1.5 text-[11px] text-[#64748B]">
                                    {order.customerPhone ??
                                        "Chưa có SĐT"}
                                </Text>
                            </View>
                        </View>

                        <View className="rounded-lg border border-[#F3E5CE] bg-[#FFFAF2] px-2.5 py-2">
                            <Text className="text-center text-[10px] font-medium text-amber-800">
                                Uy tín
                            </Text>

                            <View className="mt-1 flex-row items-center justify-center">
                                <Star
                                    size={12}
                                    color="#D97706"
                                />

                                <Text className="ml-1 text-[13px] font-bold text-amber-800">
                                    {reputation ??
                                        "--"}
                                    /100
                                </Text>
                            </View>
                        </View>
                    </View>

                    {/* Liên lạc với khách hàng: giữ thanh gọi riêng để tránh co hẹp nút. */}
                    <OrderCallBar
                        bookingId={order.bookingId}
                        bookingStatus={order.status}
                    />

                    <Pressable
                        onPress={() => void handleOpenCustomerChat()}
                        disabled={openingChat}
                        accessibilityRole="button"
                        accessibilityLabel="Nhắn tin với khách hàng"
                        className="mt-2 h-10 flex-row items-center justify-center gap-2 rounded-lg border border-[#D9E6F2] bg-[#F0F5F9] active:opacity-70 disabled:opacity-50"
                    >
                        {openingChat ? (
                            <ActivityIndicator size="small" color="#2F416D" />
                        ) : (
                            <MessageCircle size={15} color="#2F416D" />
                        )}
                        <Text className="text-[12px] font-semibold text-[#2F416D]">
                            Nhắn tin với khách hàng
                        </Text>
                    </Pressable>

                    <Divider />

                    <InfoRow
                        icon={
                            <CalendarDays
                                size={17}
                                color="#587C8D"
                            />
                        }
                        label="Thời gian hẹn"
                        value={
                            scheduledAt
                        }
                    />

                    <Divider />

                    <InfoRow
                        icon={
                            <Timer
                                size={17}
                                color="#587C8D"
                            />
                        }
                        label="Thời lượng"
                        value={
                            duration
                        }
                    />
                </Section>

                {/* KHÁCH VẮNG MẶT (chờ khách / kết quả BOOM) */}
                <ArrivalNoShowSection
                    order={order}
                    canResolve
                    onResolved={loadBookingDetail}
                />

                {/* PACKAGE */}
                <Section title="Gói dịch vụ">
                    <InfoRow
                        icon={
                            <Package
                                size={17}
                                color="#587C8D"
                            />
                        }
                        label="Tên gói"
                        value={
                            order.packageName ??
                            "Gói dịch vụ"
                        }
                    />

                    <Divider />

                    <InfoRow
                        icon={
                            <Clock3
                                size={17}
                                color="#587C8D"
                            />
                        }
                        label="Thời lượng"
                        value={
                            duration
                        }
                    />
                </Section>

                {/* NOTE */}
                <Section title="Ghi chú của khách">
                    <View className="flex-row items-start rounded-xl border border-[#EEE4D7] bg-[#FCF8F3] p-3">
                        <MessageSquare
                            size={17}
                            color="#587C8D"
                        />

                        <Text className="ml-2 flex-1 text-[12px] leading-5 text-[#587C8D]">
                            {order.note?.trim()
                                ? order.note
                                : "Không có ghi chú."}
                        </Text>
                    </View>
                </Section>

                {/* PAYMENT */}
                <Section title="Thanh toán">
                    <View className="mb-3 flex-row items-center rounded-xl border border-[#E3EBF3] bg-[#F4F7FA] p-3">
                        <View className="h-9 w-9 items-center justify-center rounded-xl bg-white">
                            <CreditCard
                                size={17}
                                color="#2F416D"
                            />
                        </View>

                        <View className="ml-3 flex-1">
                            <Text className="text-[9px] font-semibold uppercase text-[#587C8D]">
                                Phương thức
                            </Text>

                            <Text className="mt-0.5 text-[11px] font-bold text-[#2F416D]">
                                {getPaymentMethodLabel(
                                    order.paymentMethod,
                                )}
                            </Text>
                        </View>

                        <View>
                            <Text className="text-right text-[9px] text-[#587C8D]">
                                Trạng thái
                            </Text>

                            <Text className="mt-0.5 text-right text-[10px] font-bold text-[#2F416D]">
                                {getPaymentStatusLabel(
                                    order.paymentStatus,
                                )}
                            </Text>
                        </View>
                    </View>

                    <PriceRow
                        label="Giá gốc"
                        value={formatMoney(
                            order.basePrice,
                        )}
                        crossed={
                            hasDiscount
                        }
                    />

                    {hasDiscount && (
                        <PriceRow
                            label="Giảm giá"
                            value={`-${formatMoney(
                                order.discountAmount,
                            )}`}
                            danger
                        />
                    )}

                    <PriceRow
                        label="Giá sau ưu đãi"
                        value={formatMoney(
                            order.finalPrice,
                        )}
                    />

                    <PriceRow
                        label="Phí phát sinh"
                        value={formatMoney(
                            order.extraFee,
                        )}
                    />

                    <View className="my-2.5 h-px bg-[#E7EDF2]" />

                    <View className="flex-row items-end justify-between">
                        <Text className="text-[11px] font-semibold text-[#587C8D]">
                            Tổng thanh toán
                        </Text>

                        <Text className="text-[18px] font-bold text-[#2F416D]">
                            {formatMoney(
                                order.totalPrice,
                            )}
                        </Text>
                    </View>
                </Section>

                {/* PROOF */}
                {showProofSection && (
                    <Section title="Ảnh nghiệm thu">
                        {order.status === "IN_PROGRESS" &&
                            completionImages.length > 0 && (
                                <View className="mb-3 flex-row flex-wrap gap-2">
                                    {completionImages.map(
                                        (image, index) => (
                                            <View
                                                key={`${image.uri}-${index}`}
                                                className="relative"
                                            >
                                                <Image
                                                    source={{
                                                        uri: image.uri,
                                                    }}
                                                    className="h-20 w-20 rounded-xl bg-slate-100"
                                                    resizeMode="cover"
                                                />

                                                <Pressable
                                                    disabled={processing}
                                                    onPress={() =>
                                                        handleRemoveCompletionImage(
                                                            index,
                                                        )
                                                    }
                                                    className="
                                                        absolute
                                                        -right-1
                                                        -top-1
                                                        h-6
                                                        w-6
                                                        items-center
                                                        justify-center
                                                        rounded-full
                                                        border
                                                        border-slate-200
                                                        bg-white
                                                        shadow-sm
                                                        active:opacity-70
                                                    "
                                                >
                                                    <X
                                                        size={14}
                                                        color="#64748B"
                                                        strokeWidth={2.5}
                                                    />
                                                </Pressable>
                                            </View>
                                        ),
                                    )}
                                </View>
                            )}
                        {proofImages.length > 0 ? (
                            <View className="flex-row flex-wrap gap-2">
                                {proofImages.map(
                                    (
                                        image,
                                        index,
                                    ) => (
                                        <Image
                                            key={`${image}-${index}`}
                                            source={{
                                                uri: resolveImageUrl(
                                                    image,
                                                ),
                                            }}
                                            className="h-20 w-20 rounded-xl bg-slate-100"
                                            resizeMode="cover"
                                        />
                                    ),
                                )}
                            </View>
                        ) : completionImages.length === 0 ? (
                            <View className="items-center py-4">
                                <View className="h-12 w-12 items-center justify-center rounded-2xl bg-[#EEF2F7]">
                                    <ImageIcon
                                        size={21}
                                        color="#94A3B8"
                                    />
                                </View>

                                <Text className="mt-2 text-[11px] font-semibold text-[#587C8D]">
                                    Chưa có ảnh nghiệm thu
                                </Text>
                            </View>
                        ) : null}
                    </Section>
                )}

                {/* ĐÁNH GIÁ CỦA KHÁCH (đơn đã hoàn thành) */}
                {order.status === "COMPLETED" && (
                    <StaffOrderCustomerReview
                        bookingId={order.bookingId}
                    />
                )}
            </ScrollView>
            
            {showBottomActions && (
                <View className="absolute bottom-0 left-0 right-0 border-t border-[#D9E6F2] bg-white px-4 pb-4 pt-3">
                    {order.bookingType === "SCHEDULED" &&
                        order.status === "CONFIRMED" && (
                            <Pressable
                                disabled={processing}
                                onPress={handleStartMoving}
                                className="flex-row items-center justify-center rounded-xl bg-[#2F416D] py-3 active:opacity-80 disabled:opacity-50"
                            >
                                {processing ? (
                                    <ActivityIndicator
                                        size="small"
                                        color="#FFFFFF"
                                    />
                                ) : (
                                    <>
                                        <Navigation
                                            size={16}
                                            color="#FFFFFF"
                                        />

                                        <Text className="ml-2 text-[12px] font-bold text-white">
                                            Bắt đầu di chuyển
                                        </Text>
                                    </>
                                )}
                            </Pressable>
                        )}
                    
                    {order.status === "ON_THE_WAY" && (
                        <Pressable
                            onPress={() =>
                                navigation.navigate(
                                    "StaffRouteMap",
                                    {
                                        bookingId:
                                            order.bookingId,
                                    },
                                )
                            }
                            className="
                                flex-row
                                items-center
                                justify-center
                                rounded-xl
                                bg-[#2F416D]
                                py-3
                                active:opacity-80
                            "
                        >
                            <Navigation
                                size={16}
                                color="#FFFFFF"
                            />

                            <Text className="ml-2 text-[12px] font-bold text-white">
                                Bản đồ chỉ đường
                            </Text>
                        </Pressable>
                    )}

                    {order.status === "ARRIVAL_CONFIRMING" && (
                        <>
                            {order.customerMetConfirmed === true ? (
                                <Pressable
                                    disabled={processing}
                                    onPress={() =>
                                        void handleStartBooking()
                                    }
                                    className="
                                        flex-row
                                        items-center
                                        justify-center
                                        rounded-xl
                                        bg-[#2F416D]
                                        py-3
                                        active:opacity-80
                                        disabled:opacity-50
                                    "
                                >
                                    {processing ? (
                                        <ActivityIndicator
                                            size="small"
                                            color="#FFFFFF"
                                        />
                                    ) : (
                                        <Text className="text-[12px] font-bold text-white">
                                            Bắt đầu thực hiện
                                        </Text>
                                    )}
                                </Pressable>
                            ) : (
                                <View className="rounded-xl border border-blue-100 bg-blue-50 px-4 py-3">
                                    <Text className="text-center text-[11px] font-semibold text-blue-600">
                                        Đang chờ khách hàng xác nhận đã gặp.
                                    </Text>
                                </View>
                            )}
                        </>
                    )}

                    {order.status === "IN_PROGRESS" && (
                        <View className="gap-2">
                            <Pressable
                                disabled={
                                    processing ||
                                    completionImages.length >= 5
                                }
                                onPress={() =>
                                    void handlePickCompletionImages()
                                }
                                className="
                                    flex-row
                                    items-center
                                    justify-center
                                    rounded-xl
                                    border
                                    border-[#D9E6F2]
                                    bg-white
                                    py-3
                                    active:opacity-80
                                    disabled:opacity-50
                                "
                            >
                                <Text className="text-[12px] font-bold text-[#2F416D]">
                                    {completionImages.length >= 5
                                        ? "Đã chọn tối đa 5 ảnh"
                                        : completionImages.length > 0
                                        ? "Thêm ảnh"
                                        : "Chọn ảnh nghiệm thu"}
                                </Text>
                            </Pressable>

                            <Pressable
                                disabled={
                                    processing ||
                                    completionImages.length === 0
                                }
                                onPress={() =>
                                    void handleRequestComplete()
                                }
                                className="
                                    flex-row
                                    items-center
                                    justify-center
                                    rounded-xl
                                    bg-[#2F416D]
                                    py-3
                                    active:opacity-80
                                    disabled:opacity-50
                                "
                            >
                                {processing ? (
                                    <ActivityIndicator
                                        size="small"
                                        color="#FFFFFF"
                                    />
                                ) : (
                                    <Text className="text-[12px] font-bold text-white">
                                        Gửi yêu cầu hoàn thành
                                    </Text>
                                )}
                            </Pressable>
                        </View>
                    )}

                    {order.status === "COMPLETION_CONFIRMING" && (
                        <View className="rounded-xl border border-amber-100 bg-amber-50 px-4 py-3">
                            <Text className="text-center text-[11px] font-semibold text-amber-700">
                                Đã gửi ảnh nghiệm thu. Đang chờ khách hàng xác nhận hoàn thành.
                            </Text>
                        </View>
                    )}
                </View>
            )}

        </SafeAreaView>
    );
}

function DetailHeader({
    navigation,
    bookingId,
}: {
    navigation: Props["navigation"];
    bookingId: number;
}) {
    return (
        <View className="flex-row items-center bg-[#2F416D] px-4 py-3">
            <Pressable
                onPress={() =>
                    navigation.goBack()
                }
                className="h-10 w-10 items-center justify-center rounded-xl bg-white/10"
            >
                <ArrowLeft
                    size={21}
                    color="#FFFFFF"
                />
            </Pressable>

            <View className="ml-3">
                <Text className="text-[11px] font-semibold text-[#CBD9E6]">
                    Chi tiết đơn hàng
                </Text>

                <Text className="mt-0.5 text-[17px] font-bold text-white">
                    #{bookingId}
                </Text>
            </View>
        </View>
    );
}

function ServiceImage({
    image,
}: {
    image?: string | null;
}) {
    const uri =
        resolveImageUrl(image);

    if (!uri) {
        return (
            <View className="h-14 w-14 items-center justify-center rounded-2xl bg-[#EEF2F7]">
                <Package
                    size={25}
                    color="#2F416D"
                />
            </View>
        );
    }

    return (
        <Image
            source={{
                uri,
            }}
            className="h-14 w-14 rounded-xl bg-[#EEF2F7]"
            resizeMode="cover"
        />
    );
}

function Section({
    title,
    children,
}: { title: string; children: React.ReactNode }) {
    return (
        <View className="mt-3 px-4">
            <View className="rounded-xl border border-[#D9E6F2] bg-white p-3.5">
                <View className="mb-3 flex-row items-center gap-2">
                    <View className={`h-4 w-[3px] rounded-full ${
                        title === "Thanh toán"
                            ? "bg-[#459580]"
                            : title === "Ghi chú của khách"
                                ? "bg-[#C5A77D]"
                                : "bg-[#7895B5]"
                    }`} />
                    <Text className="flex-1 text-[14px] font-bold text-[#2F416D]">
                        {title}
                    </Text>
                </View>

                {children}
            </View>
        </View>
    );
}

type InfoRowProps = {
    icon: React.ReactNode;
    label: string;
    value: string;
};

function InfoRow({
    icon,
    label,
    value,
}: { icon: React.ReactNode; label: string; value: string }) {
    return (
        <View className="flex-row items-center">
            <View className="h-8 w-8 items-center justify-center rounded-lg bg-[#F0F5F9]">
                {icon}
            </View>

            <View className="ml-3 flex-1">
                <Text className="text-[10px] text-[#64748B]">
                    {label}
                </Text>

                <Text className="mt-0.5 text-[12px] font-semibold text-[#334155]">
                    {value}
                </Text>
            </View>
        </View>
    );
}

function PriceRow({
    label,
    value,
    danger = false,
    crossed = false,
}: {
    label: string;
    value: string;
    danger?: boolean;
    crossed?: boolean;
}) {
    return (
        <View className="mb-2.5 flex-row items-center justify-between">
            <Text className="text-[11px] text-[#587C8D]">
                {label}
            </Text>

            <Text
                className={`text-[12px] font-semibold ${
                    danger
                        ? "text-red-500"
                        : crossed
                          ? "text-slate-400 line-through"
                          : "text-[#1E293B]"
                }`}
            >
                {value}
            </Text>
        </View>
    );
}

function Divider() {
    return (
        <View className="my-2.5 h-px bg-[#E7EDF2]" />
    );
}

function StatusBadge({
    status,
}: {
    status: string;
}) {
    const map: Record<
        string,
        {
            label: string;
            bg: string;
            text: string;
        }
    > = {
        ON_THE_WAY: {
            label: "Đang đến",
            bg: "bg-blue-50",
            text: "text-blue-600",
        },

        ARRIVAL_CONFIRMING: {
            label: "Chờ xác nhận đến",
            bg: "bg-blue-50",
            text: "text-blue-600",
        },

        ARRIVED: {
            label: "Đã tới nơi",
            bg: "bg-blue-50",
            text: "text-blue-600",
        },

        IN_PROGRESS: {
            label: "Đang thực hiện",
            bg: "bg-indigo-50",
            text: "text-indigo-600",
        },

        COMPLETION_CONFIRMING: {
            label: "Chờ khách xác nhận",
            bg: "bg-yellow-50",
            text: "text-yellow-600",
        },

        COMPLETED: {
            label: "Hoàn thành",
            bg: "bg-emerald-50",
            text: "text-emerald-600",
        },

        BOOM: {
            label: "Khách không tiếp nhận",
            bg: "bg-rose-50",
            text: "text-rose-600",
        },

        CANCELLED: {
            label: "Đã hủy",
            bg: "bg-slate-100",
            text: "text-slate-500",
        },
    };

    const value =
        map[status] ?? {
            label: status,
            bg: "bg-slate-100",
            text: "text-slate-500",
        };

    return (
        <View
            className={`rounded-full px-2.5 py-1 ${value.bg}`}
        >
            <Text
                className={`text-[9px] font-bold ${value.text}`}
            >
                {value.label}
            </Text>
        </View>
    );
}

function resolveImageUrl(
    path?: string | null,
) {
    if (!path) {
        return "";
    }

    if (
        path.startsWith("http://") ||
        path.startsWith("https://")
    ) {
        return path;
    }

    return `${API_BASE_URL}${
        path.startsWith("/")
            ? ""
            : "/"
    }${path}`;
}

function formatMoney(
    value?: number | null,
) {
    const number =
        Number(value ?? 0);

    if (!Number.isFinite(number)) {
        return "0đ";
    }

    return (
        number.toLocaleString(
            "vi-VN",
        ) + "đ"
    );
}

function formatDateTime(value?: string, bookingType?: string) {
    if (!value) {
        return "Chưa có lịch";
    }

    const date =
        bookingDate(value, bookingType);

    if (
        Number.isNaN(
            date.getTime(),
        )
    ) {
        return "Chưa có lịch";
    }

    return date.toLocaleString(
        "vi-VN",
        { timeZone: DISPLAY_TIME_ZONE, 
            hour: "2-digit",
            minute: "2-digit",
            day: "2-digit",
            month: "2-digit",
            year: "numeric",
        },
    );
}

function getPaymentMethodLabel(
    value?: string,
) {
    const normalized =
        String(value ?? "")
            .trim()
            .toUpperCase();

    if (
        normalized === "CASH" ||
        normalized === "COD"
    ) {
        return "Thanh toán khi hoàn thành";
    }

    if (
        normalized === "SEPAY"
    ) {
        return "Chuyển khoản qua SePay";
    }

    return (
        value ??
        "Chưa xác định"
    );
}

function getPaymentStatusLabel(
    value?: string,
) {
    switch (
        String(value ?? "")
            .toUpperCase()
    ) {
        case "PAID":
            return "Đã thanh toán";

        case "UNPAID":
            return "Chưa thanh toán";

        case "REFUNDED":
            return "Đã hoàn tiền";

        default:
            return (
                value ??
                "Chưa xác định"
            );
    }
}

function getErrorMessage(
    error: any,
) {
    const data =
        error?.response?.data;

    if (
        typeof data === "string"
    ) {
        return data;
    }

    return (
        data?.message ??
        data?.error ??
        error?.message ??
        "Không thể xử lý yêu cầu."
    );
}