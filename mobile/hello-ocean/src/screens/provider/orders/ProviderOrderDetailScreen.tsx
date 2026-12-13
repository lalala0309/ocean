import {
    bookingDate,
    DISPLAY_TIME_ZONE,
} from "../../../utils/dateTime";

import {
    ArrowLeft,
    CalendarDays,
    Check,
    Clock3,
    CreditCard,
    Image as ImageIcon,
    MessageSquare,
    Package,
    Phone,
    Star,
    Timer,
    UserCheck,
    UserRound,
    X,
} from "lucide-react-native";

import * as ImagePicker from "expo-image-picker";

import {
    useCallback,
    useState,
} from "react";

import {
    ActivityIndicator,
    Alert,
    Image,
    Modal,
    Pressable,
    ScrollView,
    Text,
    TextInput,
    View,
} from "react-native";

import type {
    NativeStackScreenProps,
} from "@react-navigation/native-stack";

import * as Location from "expo-location";

import {
    useFocusEffect,
} from "@react-navigation/native";

import {
    assignStaffToBooking,
    checkEmployeeScheduleConflict,
    confirmArrival,
    confirmBooking,
    getBookingDetail,
    markArriving,
    providerCancelBooking,
    rejectBooking,
    requestCompleteBooking,
    startBooking,
    type ProviderBooking,
} from "../../../api/BookingApi";

import {
    getEmployeeScheduledAvailability,
    getProviderEmployees,
    getProviderProfile,
    type EmployeeScheduledAvailability,
    type ProviderEmployee,
} from "../../../api/ProviderApi";

import {
    sendTrackingLocation,
} from "../../../api/MapApi";

import {
    useAuth,
} from "../../../hooks/useAuth";

import ProviderLayout from "../../../layouts/ProviderLayout";
import OrderCallBar from "../../../components/call/OrderCallBar";
import ArrivalNoShowSection from "../../../components/booking/ArrivalNoShowSection";

import type {
    ProviderStackParamList,
} from "../../../navigation/types";

const API_BASE_URL =
    process.env.EXPO_PUBLIC_API_URL ??
    "http://192.168.1.2:8080";

type Props =
    NativeStackScreenProps<
        ProviderStackParamList,
        "ProviderOrderDetail"
    >;

type StaffScheduleResult = EmployeeScheduledAvailability & {
    hasConflict?: boolean;
    checkFailed?: boolean;
};

export default function ProviderOrderDetailScreen({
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
        assignModalVisible,
        setAssignModalVisible,
    ] = useState(false);

    const [
        cancelModalVisible,
        setCancelModalVisible,
    ] = useState(false);

    const [
        cancelReason,
        setCancelReason,
    ] = useState("");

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
        employees,
        setEmployees,
    ] = useState<ProviderEmployee[]>([]);

    const [
        loadingEmployees,
        setLoadingEmployees,
    ] = useState(false);

    // Provider ID dùng để kiểm tra lịch nhân viên
    const [
        providerId,
        setProviderId,
    ] = useState<number | null>(null);

    // Kết quả kiểm tra lịch của từng nhân viên
    const [
        scheduledAvailability,
        setScheduledAvailability,
    ] = useState<Record<number, StaffScheduleResult>>({});

    // Trạng thái đang kiểm tra lịch hẹn
    const [
        loadingScheduledAvailability,
        setLoadingScheduledAvailability,
    ] = useState(false);

    const isOrganization =
        user?.role ===
        "SERVICE_PROVIDER_ORGANIZATION";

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
                    "BOOKING DETAIL DATA:",
                    data,
                );

                setOrder(data);
            } catch (err: any) {
                console.error(
                    "BOOKING DETAIL ERROR:",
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
            if (!order) {
                return undefined;
            }

            const shouldPoll =
                isOrganization ||
                order.status === "ARRIVAL_CONFIRMING" ||
                order.status === "COMPLETION_CONFIRMING";

            if (!shouldPoll) {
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
                        "PROVIDER STATUS POLLING:",
                        {
                            bookingId,
                            status:
                                data?.status,
                        },
                    );
                } catch (err) {
                    console.error(
                        "PROVIDER STATUS POLLING ERROR:",
                        err,
                    );
                }
            }, 5000);

            return () => {
                clearInterval(intervalId);
            };
        }, [
            bookingId,
            isOrganization,
            order?.status,
        ]),
    );

    const handleConfirm =
        async () => {
            if (!order) {
                return;
            }

            try {
                setProcessing(true);

                const response =
                    await confirmBooking(
                        order.bookingId,
                    );

                setOrder((previous) =>
                    previous
                        ? {
                            ...previous,
                            status:
                                response?.status ??
                                "CONFIRMED",
                        }
                        : previous,
                );

                await loadBookingDetail();

                Alert.alert(
                    "Thành công",
                    "Đã xác nhận đơn hàng.",
                );
            } catch (err: any) {
                Alert.alert(
                    "Không thể xác nhận",
                    getErrorMessage(err),
                );
            } finally {
                setProcessing(false);
            }
        };

    const handleReject =
        () => {
            if (!order) {
                return;
            }

            Alert.alert(
                "Từ chối đơn",
                "Bạn có chắc muốn từ chối đơn hàng này?",
                [
                    {
                        text: "Hủy",
                        style: "cancel",
                    },
                    {
                        text: "Từ chối",
                        style: "destructive",

                        onPress: async () => {
                            try {
                                setProcessing(true);

                                const response =
                                    await rejectBooking(
                                        order.bookingId,
                                    );

                                setOrder((previous) =>
                                    previous
                                        ? {
                                            ...previous,
                                            status:
                                                response?.status ??
                                                "REJECTED",
                                        }
                                        : previous,
                                );

                                await loadBookingDetail();

                                Alert.alert(
                                    "Thành công",
                                    "Đã từ chối đơn hàng.",
                                );
                            } catch (err: any) {
                                Alert.alert(
                                    "Không thể từ chối",
                                    getErrorMessage(
                                        err,
                                    ),
                                );
                            } finally {
                                setProcessing(false);
                            }
                        },
                    },
                ],
            );
        };

    const handleProviderCancel =
        async () => {
            if (!order) {
                return;
            }

            const reason =
                cancelReason.trim();

            if (!reason) {
                Alert.alert(
                    "Thiếu lý do",
                    "Vui lòng nhập lý do hủy.",
                );

                return;
            }

            try {
                setProcessing(true);

                const response =
                    await providerCancelBooking(
                        order.bookingId,
                        reason,
                    );

                setOrder((previous) =>
                    previous
                        ? {
                            ...previous,
                            status:
                                response?.status ??
                                "CANCELLED",
                        }
                        : previous,
                );

                setCancelModalVisible(false);
                setCancelReason("");

                await loadBookingDetail();

                Alert.alert(
                    "Thành công",
                    "Đã hủy lịch hẹn.",
                );
            } catch (err: any) {
                Alert.alert(
                    "Không thể hủy lịch hẹn",
                    getErrorMessage(err),
                );
            } finally {
                setProcessing(false);
            }
        };

    const handleOpenAssignStaff =
        async () => {
            if (!user?.authId) {
                Alert.alert(
                    "Không thể tải nhân viên",
                    "Không xác định được tài khoản nhà cung cấp.",
                );
                return;
            }

            try {
                setLoadingEmployees(true);

                const profile = await getProviderProfile(
                    Number(user.authId),
                );

                if (!profile?.profileId) {
                    Alert.alert(
                        "Không thể kiểm tra lịch",
                        "Không tìm thấy hồ sơ nhà cung cấp.",
                    );
                    return;
                }

                const data = await getProviderEmployees(
                    Number(user.authId),
                );

                setProviderId(profile.profileId);
                setScheduledAvailability({});

                const staffList = Array.isArray(data) ? data : [];

                setEmployees(staffList);

                if (order?.bookingType === "SCHEDULED") {
                    const scheduledTime = order.scheduledTime;
                    const durationMinutes = Number(order.durationMinutes);

                    // Không cho phân công nếu thiếu thông tin lịch hẹn
                    if (
                        !scheduledTime ||
                        !Number.isFinite(durationMinutes) ||
                        durationMinutes <= 0
                    ) {
                        Alert.alert(
                            "Thiếu thông tin lịch hẹn",
                            "Không thể kiểm tra lịch nhân viên vì đơn hàng thiếu thời gian hoặc thời lượng.",
                        );
                        return;
                    }

                    setLoadingScheduledAvailability(true);

                    try {
                        const results = await Promise.all(
                            staffList.map(async (staff) => {
                                try {
                                    const [availability, hasConflict] =
                                        await Promise.all([
                                            getEmployeeScheduledAvailability(
                                                profile.profileId,
                                                staff.employeeId,
                                                scheduledTime,
                                                durationMinutes,
                                            ),
                                            checkEmployeeScheduleConflict(
                                                staff.employeeId,
                                                scheduledTime,
                                                durationMinutes,
                                            ),
                                        ]);

                                    return {
                                        employeeId: staff.employeeId,
                                        result: {
                                            ...availability,
                                            hasConflict: hasConflict === true,
                                            assignable:
                                                availability.assignable === true &&
                                                hasConflict === false,
                                        },
                                    };
                                } catch (error) {
                                    console.error(
                                        "CHECK STAFF SCHEDULE ERROR:",
                                        error,
                                    );

                                    return {
                                        employeeId: staff.employeeId,
                                        result: {
                                            assignable: false,
                                            hasConflict: false,
                                            checkFailed: true,
                                        },
                                    };
                                }
                            }),
                        );

                        const availabilityMap: Record<
                            number,
                            StaffScheduleResult
                        > = {};

                        results.forEach(({ employeeId, result }) => {
                            availabilityMap[employeeId] = result;
                        });

                        setScheduledAvailability(availabilityMap);
                    } finally {
                        setLoadingScheduledAvailability(false);
                    }
                }

                setAssignModalVisible(true);
            } catch (err: any) {
                Alert.alert(
                    "Không thể tải nhân viên",
                    getErrorMessage(err),
                );
            } finally {
                setLoadingEmployees(false);
            }
        };

    const handleAssignStaff =
        async (staff: ProviderEmployee) => {
            if (!order || processing) {
                return;
            }

            const staffName =
                staff.fullName ??
                staff.displayName ??
                staff.name ??
                "Nhân viên";

            try {
                setProcessing(true);

                // Lấy trạng thái mới nhất trước khi phân công
                const latestOrder = await getBookingDetail(
                    order.bookingId,
                );

                // Đơn đang chờ thì xác nhận trước
                if (latestOrder.status === "PENDING") {
                    await confirmBooking(order.bookingId);
                } else if (latestOrder.status !== "CONFIRMED") {
                    throw new Error(
                        "Đơn hàng không còn ở trạng thái có thể phân công.",
                    );
                }

                // Phân công sau khi đơn đã được xác nhận
                await assignStaffToBooking(
                    order.bookingId,
                    {
                        employeeId: staff.employeeId,
                        staffUserId: staff.userId,
                        staffName,
                        staffPhone: staff.phone ?? "",
                    },
                );

                setAssignModalVisible(false);

                await loadBookingDetail();

                Alert.alert(
                    "Thành công",
                    `Đã nhận đơn và phân công ${staffName}.`,
                );
            } catch (err: any) {
                // Cập nhật lại trạng thái thực tế nếu có lỗi
                try {
                    await loadBookingDetail();
                } catch (refreshError) {
                    console.error(
                        "REFRESH BOOKING ERROR:",
                        refreshError,
                    );
                }

                Alert.alert(
                    "Không thể phân công",
                    getErrorMessage(err),
                );
            } finally {
                setProcessing(false);
            }
        };

    const handleStartArriving =
        async () => {
            if (!order) {
                return;
            }

            try {
                setProcessing(true);

                await markArriving(
                    order.bookingId,
                );

                await loadBookingDetail();

                navigation.navigate(
                    "ProviderRouteMap",
                    {
                        bookingId:
                            order.bookingId,
                    },
                );
            } catch (err: any) {
                Alert.alert(
                    "Không thể bắt đầu di chuyển",
                    getErrorMessage(err),
                );
            } finally {
                setProcessing(false);
            }
        };

    const handleConfirmArrival =
        async () => {
            if (!order) {
                return;
            }

            try {
                setProcessing(true);

                // 1. Kiểm tra dịch vụ GPS
                const servicesEnabled =
                    await Location.hasServicesEnabledAsync();

                if (!servicesEnabled) {
                    Alert.alert(
                        "Chưa bật định vị",
                        "Vui lòng bật GPS trên điện thoại rồi thử lại.",
                    );
                    return;
                }

                // 2. Kiểm tra quyền vị trí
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

                // 3. Lấy GPS hiện tại
                const location =
                    await Location.getCurrentPositionAsync({
                        accuracy:
                            Location.Accuracy.Highest,
                    });

                const accuracy =
                    location.coords.accuracy;

                console.log(
                    "PROVIDER ARRIVAL GPS:",
                    {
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
                    },
                );

                if (
                    accuracy === null ||
                    accuracy === undefined ||
                    !Number.isFinite(accuracy)
                ) {
                    Alert.alert(
                        "GPS chưa ổn định",
                        "Điện thoại chưa xác định được độ chính xác vị trí. Vui lòng chờ vài giây rồi thử lại.",
                    );
                    return;
                }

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

                // 5. GPS đã được Map Service nhận
                //-> yêu cầu Booking Service xác nhận đến nơi
                await confirmArrival(
                    order.bookingId,
                );

                // // 6. Load lại booking
                await loadBookingDetail();

                Alert.alert(
                    "Đã báo đến nơi",
                    "Đang chờ khách hàng xác nhận đã gặp.",
                );
            } catch (err: any) {
                console.error(
                    "CONFIRM ARRIVAL ERROR:",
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

            if (
                completionImages.length === 0
            ) {
                Alert.alert(
                    "Thiếu ảnh nghiệm thu",
                    "Vui lòng chọn ít nhất một ảnh trước khi gửi yêu cầu hoàn thành.",
                );

                return;
            }

            try {
                setProcessing(true);

                await requestCompleteBooking(
                    order.bookingId,
                    null,
                    completionImages.map((image, index) => ({
                        uri: image.uri,
                        name:
                            image.name ??
                            `completion-${index}.jpg`,
                        type:
                            image.type ??
                            "image/jpeg",
                    })),
                );

                setCompletionImages([]);

                await loadBookingDetail();

                Alert.alert(
                    "Đã gửi yêu cầu",
                    "Ảnh nghiệm thu đã được gửi. Đang chờ khách hàng xác nhận hoàn thành.",
                );
            } catch (err: any) {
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
            <ProviderLayout>
                <DetailHeader
                    navigation={
                        navigation
                    }
                    bookingId={
                        bookingId
                    }
                />

                <View className="flex-1 items-center justify-center bg-[#F5EFEB]">
                    <ActivityIndicator
                        size="large"
                        color="#2F416D"
                    />

                    <Text className="mt-3 text-[12px] text-[#64748B]">
                        Đang tải chi tiết đơn...
                    </Text>
                </View>
            </ProviderLayout>
        );
    }

    if (error || !order) {
        return (
            <ProviderLayout>
                <DetailHeader
                    navigation={
                        navigation
                    }
                    bookingId={
                        bookingId
                    }
                />

                <View className="flex-1 items-center justify-center bg-[#F5EFEB] px-6">
                    <Text className="text-center text-[13px] font-semibold text-red-600">
                        {error ??
                            "Không tìm thấy đơn hàng."}
                    </Text>

                    <Pressable
                        onPress={() =>
                            void loadBookingDetail()
                        }
                        className="mt-4 rounded-xl bg-[#2F416D] px-5 py-3 active:opacity-80"
                    >
                        <Text className="text-[12px] font-bold text-white">
                            Thử lại
                        </Text>
                    </Pressable>
                </View>
            </ProviderLayout>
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

    const assignedStaff =
        order.staffName
            ? {
                  name: order.staffName,

                  phone:
                      order.staffPhone ??
                      "Chưa có SĐT",
              }
            : null;

    const showBottomActions =
        [
            "PENDING",
            "CONFIRMED",
            "ON_THE_WAY",
            "ARRIVAL_CONFIRMING",
            "IN_PROGRESS",
        ].includes(order.status) &&
        !(
            isOrganization &&
            order.status === "CONFIRMED" &&
            !!order.staffUserId &&
            order.bookingType !== "SCHEDULED"
        );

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

    return (
        <ProviderLayout>
            {/* HEADER */}
            <View className="flex-row items-center bg-[#2F416D] px-4 py-3">
                <Pressable
                    onPress={() =>
                        navigation.goBack()
                    }
                    className="
                        h-10
                        w-10
                        items-center
                        justify-center
                        rounded-xl
                        bg-white/10
                        active:bg-white/20
                    "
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

                    <View className="mt-1 flex-row flex-wrap items-center gap-1.5">
                        <Text className="text-[19px] font-bold text-white">
                            #SO{order.bookingId}
                        </Text>

                        <View
                            className={`rounded-md border px-2 py-1 ${
                                order.bookingType === "SCHEDULED"
                                    ? "border-violet-200 bg-violet-50"
                                    : "border-blue-200 bg-blue-50"
                            }`}
                        >
                            <Text
                                className={`text-[10px] font-semibold ${
                                    order.bookingType === "SCHEDULED"
                                        ? "text-violet-600"
                                        : "text-blue-700"
                                }`}
                            >
                                {order.bookingType === "SCHEDULED"
                                    ? "Đặt lịch trước"
                                    : "Đặt ngay"}
                            </Text>
                        </View>
                    </View>
                </View>

                <StatusBadge
                    status={
                        order.status
                    }
                />
            </View>

            <ScrollView
                className="flex-1 bg-[#F5EFEB]"
                showsVerticalScrollIndicator={
                    false
                }
                contentContainerStyle={{
                    paddingBottom:
                        showBottomActions
                            ? 115
                            : 30,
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

                    <OrderCallBar
                        bookingId={order.bookingId}
                        bookingStatus={order.status}
                        disabled={processing}
                    />

                    <View className="my-2.5 h-px bg-[#E7EDF2]" />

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
                    canResolve={!isOrganization}
                    onResolved={loadBookingDetail}
                />

                {/* STAFF */}
                {isOrganization && (
                    <Section title="Nhân viên phụ trách">
                        {assignedStaff ? (
                            <View className="flex-row items-center">
                                <View className="h-10 w-10 items-center justify-center rounded-full bg-[#EEF2F7]">
                                    <UserCheck
                                        size={19}
                                        color="#2F416D"
                                    />
                                </View>

                                <View className="ml-3 flex-1">
                                    <Text className="text-[13px] font-bold text-[#334155]">
                                        {
                                            assignedStaff.name
                                        }
                                    </Text>

                                    <Text className="mt-1 text-[11px] text-[#64748B]">
                                        {
                                            assignedStaff.phone
                                        }
                                    </Text>
                                </View>
                            </View>
                        ) : (
                            <Text className="rounded-lg border border-[#EEE4D5] bg-[#FFFAF2] px-3 py-2.5 text-[12px] leading-5 text-[#86683D]">
                                Đơn hàng chưa
                                được phân công
                                nhân viên.
                            </Text>
                        )}
                    </Section>
                )}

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
                    <View className="flex-row items-start rounded-lg border-l-2 border-[#D8C6A9] bg-[#FAF7F2] p-3">
                        <MessageSquare
                            size={17}
                            color="#587C8D"
                        />

                        <Text className="ml-2 flex-1 text-[12px] leading-5 text-[#475569]">
                            {order.note?.trim()
                                ? order.note
                                : "Không có ghi chú."}
                        </Text>
                    </View>
                </Section>

                {/* PAYMENT */}
                <Section title="Thanh toán">
                    <View className="mb-3 flex-row items-center rounded-lg border border-[#E7EDF2] bg-[#F8FAFC] p-2.5">
                        <View className="h-8 w-8 items-center justify-center rounded-xl bg-white">
                            <CreditCard
                                size={17}
                                color="#2F416D"
                            />
                        </View>

                        <View className="ml-3 flex-1">
                            <Text className="text-[10px] font-semibold text-[#64748B]">
                                Phương thức
                            </Text>

                            <Text className="mt-0.5 text-[12px] font-semibold text-[#2F416D]">
                                {getPaymentMethodLabel(
                                    order.paymentMethod,
                                )}
                            </Text>
                        </View>

                        <View>
                            <Text className="text-right text-[10px] text-[#64748B]">
                                Trạng thái
                            </Text>

                            <Text
                                className={`mt-1 self-end rounded-md px-2 py-1 text-right text-[10px] font-semibold ${
                                    order.paymentStatus === "PAID"
                                        ? "bg-emerald-50 text-emerald-700"
                                        : order.paymentStatus === "UNPAID"
                                            ? "bg-amber-50 text-amber-700"
                                            : "bg-[#EDF2F7] text-[#475569]"
                                }`}
                            >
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

                    <View className="flex-row items-end justify-between rounded-lg bg-[#F8FAFC] px-3 py-2.5">
                        <View className="flex-1">
                            <Text className="text-[13px] font-bold text-[#2F416D]">
                                Tổng thanh toán
                            </Text>

                            <Text className="mt-0.5 text-[10px] text-[#64748B]">
                                Khách cần thanh
                                toán
                            </Text>
                        </View>

                        <Text className="ml-2 flex-shrink text-right text-[23px] font-bold text-[#2F416D]">
                            {formatMoney(
                                order.totalPrice,
                            )}
                        </Text>
                    </View>
                </Section>

                {/* PROOF */}
                {showProofSection && !isOrganization && (
                    <Section title="Ảnh nghiệm thu">
                        {/* Ảnh đã được backend lưu */}
                        {proofImages.length > 0 ? (
                            <View className="flex-row flex-wrap gap-2">
                                {proofImages.map(
                                    (image, index) => (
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
                        ) : order.status === "IN_PROGRESS" ? (
                            /* ĐANG THỰC HIỆN -> CHO PROVIDER CHỌN ẢNH */
                            <View>
                                {completionImages.length > 0 ? (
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

                                                    {/* NÚT XÓA ẢNH */}
                                                    <Pressable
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
                                ) : (
                                    <View className="items-center py-4">
                                        <View className="h-12 w-12 items-center justify-center rounded-xl bg-[#EEF2F7]">
                                            <ImageIcon
                                                size={21}
                                                color="#94A3B8"
                                            />
                                        </View>

                                        <Text className="mt-2 text-[11px] font-semibold text-[#64748B]">
                                            Chưa chọn ảnh nghiệm thu
                                        </Text>

                                        <Text className="mt-1 text-center text-[10px] leading-4 text-slate-500">
                                            Thêm ảnh để xác minh dịch vụ đã được thực hiện.
                                        </Text>
                                    </View>
                                )}

                                <Pressable
                                    disabled={processing}
                                    onPress={() =>
                                        void handlePickCompletionImages()
                                    }
                                    className="
                                        mt-2
                                        items-center
                                        rounded-xl
                                        border
                                        border-[#D9E6F2]
                                        bg-[#F8FAFC]
                                        py-3
                                        active:opacity-70
                                        disabled:opacity-50
                                    "
                                >
                                    <Text className="text-[12px] font-semibold text-[#2F416D]">
                                        {completionImages.length > 0
                                            ? "Thêm ảnh"
                                            : "Chọn ảnh nghiệm thu"}
                                    </Text>
                                </Pressable>
                            </View>
                        ) : (
                            /* CÁC TRẠNG THÁI KHÁC */
                            <View className="items-center py-4">
                                <View className="h-12 w-12 items-center justify-center rounded-xl bg-[#EEF2F7]">
                                    <ImageIcon
                                        size={21}
                                        color="#94A3B8"
                                    />
                                </View>

                                <Text className="mt-2 text-[11px] font-semibold text-[#64748B]">
                                    Chưa có ảnh nghiệm thu
                                </Text>

                                {order.status ===
                                "COMPLETION_CONFIRMING" ? (
                                    <Text className="mt-1 text-center text-[10px] leading-4 text-slate-500">
                                        Đang chờ khách hàng xác nhận hoàn thành.
                                    </Text>
                                ) : (
                                    <Text className="mt-1 text-center text-[10px] leading-4 text-slate-500">
                                        Ảnh sẽ xuất hiện khi dịch vụ được nghiệm thu.
                                    </Text>
                                )}
                            </View>
                        )}
                    </Section>
                )}
            </ScrollView>
            
            {/* STAFF STATUS */}
            {isOrganization &&
                order.staffUserId &&
                [
                    "ON_THE_WAY",
                    "ARRIVAL_CONFIRMING",
                    "ARRIVED",
                    "IN_PROGRESS",
                    "COMPLETION_CONFIRMING",
                    "COMPLETED",
                ].includes(order.status) && (
                    <View className="mx-4 mb-4 mt-2 rounded-xl border border-[#D9E6F2] bg-[#F5F8FC] px-3.5 py-3">
                        <Text className="text-center text-[12px] font-medium leading-5 text-[#2F416D]">
                            {order.status === "ON_THE_WAY"
                                ? "Nhân viên đang di chuyển đến khách hàng."
                                : order.status === "ARRIVAL_CONFIRMING"
                                ? "Nhân viên đã đến nơi, đang chờ khách xác nhận."
                                : order.status === "ARRIVED"
                                    ? "Nhân viên đã đến và sẵn sàng thực hiện dịch vụ."
                                    : order.status === "IN_PROGRESS"
                                    ? "Nhân viên đang thực hiện dịch vụ."
                                    : order.status === "COMPLETION_CONFIRMING"
                                        ? "Đang chờ khách hàng xác nhận hoàn thành."
                                        : "Dịch vụ đã hoàn thành."}
                        </Text>

                        {order.status === "ON_THE_WAY" && (
                            <Pressable
                                onPress={() => {
                                    navigation.navigate(
                                        "ProviderTrackStaffMap",
                                        {
                                            bookingId:
                                                order.bookingId,
                                            staffName:
                                                order.staffName ??
                                                "Nhân viên",
                                        },
                                    );
                                }}
                                className="
                                    mt-3
                                    flex-row
                                    items-center
                                    justify-center
                                    rounded-xl
                                    bg-[#2F416D]
                                    py-3
                                    active:opacity-80
                                "
                            >
                                <Text className="text-[12px] font-bold text-white">
                                    Theo dõi vị trí nhân viên
                                </Text>
                            </Pressable>
                        )}
                    </View>
            )}

            {/* ACTIONS */}
            {showBottomActions && (
                <View className="absolute bottom-0 left-0 right-0 border-t border-[#D9E6F2] bg-white px-4 pb-4 pt-3">
                    {order.status === "PENDING" && (
                        <View className="flex-row gap-3">
                            <Pressable
                                disabled={processing}
                                onPress={handleReject}
                                className="
                                    flex-1
                                    flex-row
                                    items-center
                                    justify-center
                                    rounded-xl
                                    border
                                    border-red-200
                                    bg-white
                                    py-3
                                    active:bg-red-50
                                    disabled:opacity-50
                                "
                            >
                                <X
                                    size={16}
                                    color="#EF4444"
                                />

                                <Text className="ml-2 text-[12px] font-semibold text-red-600">
                                    Từ chối
                                </Text>
                            </Pressable>

                            <Pressable
                                disabled={
                                    processing ||
                                    loadingEmployees
                                }
                                onPress={() => {
                                    if (isOrganization) {
                                        void handleOpenAssignStaff();
                                        return;
                                    }

                                    void handleConfirm();
                                }}
                                className="
                                    flex-[1.35]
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
                                {processing ||
                                loadingEmployees ? (
                                    <ActivityIndicator
                                        size="small"
                                        color="#FFFFFF"
                                    />
                                ) : isOrganization ? (
                                    <UserCheck
                                        size={16}
                                        color="#FFFFFF"
                                    />
                                ) : (
                                    <Check
                                        size={16}
                                        color="#FFFFFF"
                                    />
                                )}

                                <Text className="ml-2 text-[12px] font-bold text-white">
                                    {processing ||
                                    loadingEmployees
                                        ? "Đang xử lý..."
                                        : isOrganization
                                        ? "Nhận & phân công"
                                        : "Xác nhận đơn"}
                                </Text>
                            </Pressable>
                        </View>
                    )}

                    {order.status === "CONFIRMED" && (
                        <>
                            {isOrganization && !order.staffUserId ? (
                                <Pressable
                                    disabled={
                                        processing ||
                                        loadingEmployees
                                    }
                                    onPress={() =>
                                        void handleOpenAssignStaff()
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
                                    {loadingEmployees ? (
                                        <ActivityIndicator
                                            size="small"
                                            color="#FFFFFF"
                                        />
                                    ) : (
                                        <>
                                            <UserCheck
                                                size={16}
                                                color="#FFFFFF"
                                            />

                                            <Text className="ml-2 text-[12px] font-bold text-white">
                                                Phân công nhân viên
                                            </Text>
                                        </>
                                    )}
                                </Pressable>
                            ) : !isOrganization ? (
                                <Pressable
                                    disabled={processing}
                                    onPress={() =>
                                        void handleStartArriving()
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
                                            {order.bookingType === "SCHEDULED"
                                                ? "Bắt đầu di chuyển"
                                                : "Định vị đường đi"}
                                        </Text>
                                    )}
                                </Pressable>
                            ) : null}
                            {order.bookingType === "SCHEDULED" && (
                                <Pressable
                                    disabled={processing}
                                    onPress={() =>
                                        setCancelModalVisible(true)
                                    }
                                    className="
                                        mt-2
                                        flex-row
                                        items-center
                                        justify-center
                                        rounded-xl
                                        border
                                        border-red-200
                                        bg-white
                                        py-3
                                        active:opacity-80
                                        disabled:opacity-50
                                    "
                                >
                                    <X
                                        size={16}
                                        color="#EF4444"
                                    />

                                    <Text className="ml-2 text-[12px] font-semibold text-red-600">
                                        Hủy lịch hẹn
                                    </Text>
                                </Pressable>
                            )}                            
                        </>
                    )}

                    {order.status === "ON_THE_WAY" &&
                        !isOrganization && (
                            <Pressable
                                onPress={() =>
                                    navigation.navigate(
                                        "ProviderRouteMap",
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
                                <Text className="text-[12px] font-bold text-white">
                                    Bản đồ chỉ đường
                                </Text>
                            </Pressable>
                        )}

                        {order.status === "ARRIVAL_CONFIRMING" &&
                            order.customerMetConfirmed === true &&
                            !isOrganization && (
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
                        )}

                        {order.status === "IN_PROGRESS" && !isOrganization && (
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
                        )}
                </View>
            )}

            <Modal
                visible={cancelModalVisible}
                transparent
                animationType="fade"
                onRequestClose={() =>
                    setCancelModalVisible(false)
                }
            >
                <View className="flex-1 items-center justify-center bg-black/40 px-6">
                    <View className="w-full rounded-xl bg-white p-4">
                        <Text className="text-[14px] font-semibold text-slate-900">
                            Hủy lịch hẹn
                        </Text>

                        <Text className="mt-1 text-[12px] text-slate-500">
                            Nhập lý do hủy (khách sẽ nhận được thông báo).
                        </Text>

                        <TextInput
                            value={cancelReason}
                            onChangeText={setCancelReason}
                            placeholder="Lý do hủy..."
                            multiline
                            textAlignVertical="top"
                            className="mt-3 min-h-[90px] rounded-xl border border-slate-200 px-3 py-2 text-[13px] text-slate-900"
                        />

                        <View className="mt-4 flex-row">
                            <Pressable
                                disabled={processing}
                                onPress={() => {
                                    setCancelModalVisible(false);
                                    setCancelReason("");
                                }}
                                className="mr-2 flex-1 items-center rounded-xl border border-slate-200 py-3 active:opacity-80"
                            >
                                <Text className="text-[12px] font-semibold text-slate-600">
                                    Đóng
                                </Text>
                            </Pressable>

                            <Pressable
                                disabled={processing}
                                onPress={() =>
                                    void handleProviderCancel()
                                }
                                className="flex-1 items-center rounded-xl bg-red-500 py-3 active:opacity-80 disabled:opacity-50"
                            >
                                {processing ? (
                                    <ActivityIndicator
                                        size="small"
                                        color="#FFFFFF"
                                    />
                                ) : (
                                    <Text className="text-[12px] font-bold text-white">
                                        Xác nhận hủy
                                    </Text>
                                )}
                            </Pressable>
                        </View>
                    </View>
                </View>
            </Modal>

            <AssignStaffModal
                visible={assignModalVisible}
                order={order}
                employees={employees}
                loading={loadingEmployees}
                processing={processing}
                scheduledAvailability={scheduledAvailability}
                loadingScheduledAvailability={loadingScheduledAvailability}
                onClose={() =>
                    setAssignModalVisible(false)
                }
                onSelect={(staff) =>
                    void handleAssignStaff(staff)
                }
            />
        </ProviderLayout>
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

                <Text className="mt-0.5 text-[19px] font-bold text-white">
                    #SO{bookingId}
                </Text>
            </View>
        </View>
    );
}

function AssignStaffModal({
    visible,
    order,
    employees,
    loading,
    processing,
    scheduledAvailability,
    loadingScheduledAvailability,
    onClose,
    onSelect,
}: {
    visible: boolean;
    order: ProviderBooking;
    employees: ProviderEmployee[];
    loading: boolean;
    processing: boolean;
    scheduledAvailability: Record<number, StaffScheduleResult>;
    loadingScheduledAvailability: boolean;
    onClose: () => void;
    onSelect: (staff: ProviderEmployee) => void;
}) {
    const [
        search,
        setSearch,
    ] = useState("");

    const filteredEmployees =
        employees.filter((staff) => {
            const name =
                staff.fullName ??
                staff.displayName ??
                staff.name ??
                "";

            const phone =
                staff.phone ?? "";

            const keyword =
                search
                    .trim()
                    .toLowerCase();

            if (!keyword) {
                return true;
            }

            return (
                name
                    .toLowerCase()
                    .includes(keyword) ||
                phone.includes(keyword)
            );
        });

    return (
        <Modal
            visible={visible}
            transparent
            animationType="slide"
            onRequestClose={onClose}
        >
            <View className="flex-1 justify-end bg-black/40">
                <View
                    className="
                        max-h-[78%]
                        rounded-t-[28px]
                        bg-[#F8FAFC]
                    "
                >
                    {/* HEADER */}
                    <View className="flex-row items-center border-b border-[#D9E6F2] bg-white px-5 pb-4 pt-5">
                        <View className="flex-1">
                            <Text className="text-[16px] font-semibold text-[#2F416D]">
                                Phân công nhân viên
                            </Text>

                            <Text className="mt-1 text-[11px] text-[#64748B]">
                                Chọn nhân viên sẵn sàng để phụ trách đơn này.
                            </Text>
                        </View>

                        <Pressable
                            disabled={processing}
                            onPress={onClose}
                            className="ml-3 h-8 w-8 items-center justify-center rounded-full bg-[#F1F5F9]"
                        >
                            <X
                                size={18}
                                color="#475569"
                            />
                        </Pressable>
                    </View>

                    {/* SEARCH */}
                    <View className="bg-white px-5 pb-4">
                        <View className="flex-row items-center rounded-xl border border-[#D9E6F2] bg-[#F8FAFC] px-3">
                            <UserRound
                                size={16}
                                color="#64748B"
                            />

                            <TextInput
                                value={search}
                                onChangeText={setSearch}
                                placeholder="Tìm tên hoặc số điện thoại"
                                placeholderTextColor="#94A3B8"
                                className="ml-2 flex-1 py-3 text-[12px] text-[#334155]"
                            />
                        </View>
                    </View>

                    {/* LIST */}
                    {loading ? (
                        <View className="items-center py-10">
                            <ActivityIndicator
                                size="small"
                                color="#2F416D"
                            />

                            <Text className="mt-3 text-[11px] text-[#64748B]">
                                Đang tải danh sách nhân viên...
                            </Text>
                        </View>
                    ) : (
                        <ScrollView
                            showsVerticalScrollIndicator={
                                false
                            }
                            contentContainerStyle={{
                                paddingHorizontal: 20,
                                paddingTop: 14,
                                paddingBottom: 28,
                            }}
                        >
                            {filteredEmployees.length ===
                            0 ? (
                                <View className="items-center py-10">
                                    <UserRound
                                        size={28}
                                        color="#94A3B8"
                                    />

                                    <Text className="mt-3 text-[12px] font-semibold text-[#64748B]">
                                        Không tìm thấy nhân viên
                                    </Text>
                                </View>
                            ) : (
                                filteredEmployees.map(
                                    (staff) => {
                                        const name =
                                            staff.fullName ??
                                            staff.displayName ??
                                            staff.name ??
                                            "Nhân viên";

                                        const phone =
                                            staff.phone ??
                                            "Chưa có SĐT";

                                        const isScheduled =
                                            order.bookingType === "SCHEDULED";

                                        const scheduleResult =
                                            scheduledAvailability[staff.employeeId];

                                        const isLocked =
                                            staff.isActive === false ||
                                            staff.workStatus === "LOCKED";

                                        const isAvailable =
                                            staff.isActive !== false &&
                                            staff.workStatus === "AVAILABLE";

                                        const canAssign = isScheduled
                                            ? !loadingScheduledAvailability &&
                                            !isLocked &&
                                            scheduleResult?.assignable === true &&
                                            scheduleResult?.hasConflict === false
                                            : isAvailable;

                                        const staffStatusLabel = isScheduled
                                            ? loadingScheduledAvailability || !scheduleResult
                                                ? "Đang kiểm tra"
                                                : scheduleResult.checkFailed
                                                ? "Lỗi kiểm tra"
                                                : isLocked
                                                    ? "Đã khóa"
                                                    : scheduleResult.hasConflict
                                                    ? "Trùng lịch"
                                                    : canAssign
                                                        ? "Có thể nhận"
                                                        : "Không thể nhận"
                                            : isAvailable
                                            ? "Sẵn sàng"
                                            : staff.workStatus === "OFF"
                                                ? "Đang nghỉ"
                                                : isLocked
                                                ? "Đã khóa"
                                                : "Đang bận";

                                        return (
                                            <Pressable
                                                key={
                                                    staff.employeeId
                                                }
                                                disabled={
                                                    !canAssign ||
                                                    processing
                                                }
                                                onPress={() =>
                                                    onSelect(
                                                        staff,
                                                    )
                                                }
                                                className={`
                                                    mb-2.5
                                                    flex-row
                                                    items-center
                                                    rounded-xl
                                                    border
                                                    bg-white
                                                    p-3.5
                                                    ${
                                                        canAssign
                                                            ? "border-[#D9E6F2] active:bg-[#F8FAFC]"
                                                            : "border-slate-200 opacity-60"
                                                    }
                                                `}
                                            >
                                                <View className="h-10 w-10 items-center justify-center rounded-full bg-[#EEF2F7]">
                                                    <Text className="text-[14px] font-semibold text-[#2F416D]">
                                                        {getStaffInitial(
                                                            name,
                                                        )}
                                                    </Text>
                                                </View>

                                                <View className="ml-3 flex-1">
                                                    <Text
                                                        numberOfLines={
                                                            1
                                                        }
                                                        className="text-[13px] font-bold text-[#334155]"
                                                    >
                                                        {
                                                            name
                                                        }
                                                    </Text>

                                                    <View className="mt-1 flex-row items-center">
                                                        <Phone
                                                            size={
                                                                12
                                                            }
                                                            color="#64748B"
                                                        />

                                                        <Text className="ml-1.5 text-[10px] text-[#64748B]">
                                                            {
                                                                phone
                                                            }
                                                        </Text>
                                                    </View>
                                                </View>

                                                <View
                                                    className={`
                                                        rounded-full
                                                        px-2.5
                                                        py-1.5
                                                        ${
                                                            canAssign
                                                                ? "bg-emerald-50"
                                                                : isScheduled && scheduleResult?.hasConflict
                                                                ? "bg-red-50"
                                                                : "bg-slate-100"
                                                        }
                                                    `}
                                                >
                                                    <Text
                                                        className={`
                                                            text-[10px]
                                                            font-semibold
                                                            ${
                                                                canAssign
                                                                    ? "text-emerald-600"
                                                                    : isScheduled && scheduleResult?.hasConflict
                                                                    ? "text-red-600"
                                                                    : "text-slate-500"
                                                            }
                                                        `}
                                                    >
                                                        {staffStatusLabel}
                                                    </Text>
                                                </View>
                                            </Pressable>
                                        );
                                    },
                                )
                            )}
                        </ScrollView>
                    )}
                </View>
            </View>
        </Modal>
    );
}

function getStaffInitial(
    name: string,
) {
    const parts =
        name
            .trim()
            .split(/\s+/);

    return (
        parts[
            parts.length - 1
        ]
            ?.charAt(0)
            .toUpperCase() || "?"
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
            <View className="h-14 w-14 items-center justify-center rounded-xl bg-[#EEF2F7]">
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

function resolveImageUrl(
    path?: string | null,
) {
    if (!path) {
        return "";
    }

    if (
        path.startsWith(
            "http://",
        ) ||
        path.startsWith(
            "https://",
        )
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
    const number = Number(
        value ?? 0,
    );

    if (
        !Number.isFinite(number)
    ) {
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

    return value ||
        "Chưa xác định";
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

type SectionProps = {
    title: string;
    children: React.ReactNode;
};

function Section({
    title,
    children,
}: SectionProps) {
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
}: InfoRowProps) {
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
            <Text className="text-[11px] text-[#64748B]">
                {label}
            </Text>

            <Text
                className={`text-[12px] font-semibold ${
                    danger
                        ? "text-red-600"
                        : crossed
                          ? "text-slate-400 line-through"
                          : "text-[#334155]"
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
    if (status === "PENDING") {
        return (
            <View className="rounded-md bg-orange-50 px-2.5 py-1">
                <Text className="text-[10px] font-semibold text-amber-800">
                    Chờ xác nhận
                </Text>
            </View>
        );
    }

    if (
        status === "CONFIRMED"
    ) {
        return (
            <View className="rounded-md bg-blue-50 px-2.5 py-1">
                <Text className="text-[10px] font-semibold text-blue-700">
                    Đã xác nhận
                </Text>
            </View>
        );
    }

    if (
        status === "ON_THE_WAY" ||
        status ===
            "ARRIVAL_CONFIRMING" ||
        status === "ARRIVED" ||
        status === "IN_PROGRESS"
    ) {
        return (
            <View className="rounded-md bg-blue-50 px-2.5 py-1">
                <Text className="text-[10px] font-semibold text-blue-700">
                    Đang thực hiện
                </Text>
            </View>
        );
    }

    if (
        status ===
        "COMPLETION_CONFIRMING"
    ) {
        return (
            <View className="rounded-md bg-yellow-50 px-2.5 py-1">
                <Text className="text-[10px] font-semibold text-amber-800">
                    Chờ khách xác nhận
                </Text>
            </View>
        );
    }

    if (
        status === "COMPLETED"
    ) {
        return (
            <View className="rounded-md bg-emerald-50 px-2.5 py-1">
                <Text className="text-[10px] font-semibold text-emerald-700">
                    Hoàn thành
                </Text>
            </View>
        );
    }

    if (
        status === "REJECTED"
    ) {
        return (
            <View className="rounded-md bg-red-50 px-2.5 py-1">
                <Text className="text-[10px] font-semibold text-red-600">
                    Đã từ chối
                </Text>
            </View>
        );
    }

    if (
        status === "CANCELLED"
    ) {
        return (
            <View className="rounded-md bg-slate-100 px-2.5 py-1">
                <Text className="text-[10px] font-semibold text-slate-500">
                    Đã hủy
                </Text>
            </View>
        );
    }

    if (status === "BOOM") {
        return (
            <View className="rounded-md bg-rose-50 px-2.5 py-1">
                <Text className="text-[10px] font-semibold text-rose-600">
                    Khách không tiếp nhận
                </Text>
            </View>
        );
    }

    return (
        <View className="rounded-md bg-slate-100 px-2.5 py-1">
            <Text className="text-[10px] font-semibold text-slate-500">
                {status}
            </Text>
        </View>
    );
}