import {
    formatBookingDateTime,
    apiDate,
    DISPLAY_TIME_ZONE,
} from "../../../utils/dateTime";

import {
    ActivityIndicator,
    Alert,
    Image,
    KeyboardAvoidingView,
    Modal,
    Platform,
    Pressable,
    ScrollView,
    Text,
    TextInput,
    View,
} from "react-native";

import {
    useEffect,
    useMemo,
    useState,
} from "react";

import * as ImagePicker from "expo-image-picker";

import type {
    NativeStackScreenProps,
} from "@react-navigation/native-stack";

import {
    ArrowLeft,
    CalendarDays,
    ClipboardList,
    Clock,
    ImageIcon,
    MapPin,
    MessageSquare,
    Package,
    Phone,
    Wallet,
    Send,
    ShieldCheck,
    Store,
    UserRound,
    X,
} from "lucide-react-native";

import {
    SafeAreaView,
} from "react-native-safe-area-context";

import StaffHeader from "../../../components/staff/StaffHeader";

import {
    createComplaintResponse,
    resolveComplaintAssetUrl,
    uploadResponseEvidences,
    type ComplaintResponse,
    type StaffComplaint,
} from "../../../api/ComplaintApi";

import {
    getBookingDetail,
    type BookingDetail,
} from "../../../api/BookingApi";

import {
    formatCurrency,
    formatDateTimeVN,
    getServiceImageUrl,
} from "../../../utils/serviceFormat";

import type {
    StaffStackParamList,
} from "../../../navigation/types";

type Props =
    NativeStackScreenProps<
        StaffStackParamList,
        "StaffComplaintDetail"
    >;

export default function StaffComplaintDetailScreen({
    route,
    navigation,
}: Props) {
    const {
        complaintId,
        complaint: routeComplaint,
    } = route.params;

    const [
        complaint,
        setComplaint,
    ] = useState<StaffComplaint | null>(
        routeComplaint ?? null,
    );

    const [
        responseText,
        setResponseText,
    ] = useState("");

    const [
        selectedImages,
        setSelectedImages,
    ] = useState<
        ImagePicker.ImagePickerAsset[]
    >([]);

    const [
        submitting,
        setSubmitting,
    ] = useState(false);

    const [
        showResponseForm,
        setShowResponseForm,
    ] = useState(false);

    // Thông tin đơn hàng (dịch vụ, gói, nhà cung cấp, lịch hẹn...).
    // API khiếu nại của nhân viên không trả các trường này nên lấy thêm từ đơn.
    const [
        booking,
        setBooking,
    ] = useState<BookingDetail | null>(null);

    const [
        bookingLoading,
        setBookingLoading,
    ] = useState(false);

    const [
        bookingError,
        setBookingError,
    ] = useState<string | null>(null);

    const bookingId =
        complaint?.bookingId;

    useEffect(() => {
        if (!bookingId) {
            return;
        }

        let active = true;

        setBookingLoading(true);
        setBookingError(null);

        getBookingDetail(bookingId)
            .then((data) => {
                if (active) {
                    setBooking(data ?? null);
                }
            })
            .catch((error: any) => {
                if (active) {
                    setBookingError(
                        error?.response?.data
                            ?.message ??
                            "Không tải được thông tin đơn hàng.",
                    );
                }
            })
            .finally(() => {
                if (active) {
                    setBookingLoading(false);
                }
            });

        return () => {
            active = false;
        };
    }, [bookingId]);

    // Backend trả "Khách hàng #id" khi không lấy được tên,
    // lúc đó dùng tên khách trong đơn hàng.
    const customerName =
        complaint?.customerName &&
        !complaint.customerName.startsWith(
            "Khách hàng #",
        )
            ? complaint.customerName
            : booking?.customerName ??
              complaint?.customerName ??
              "Không xác định";

    const providerName =
        booking?.providerName ??
        complaint?.providerName ??
        "Nhà cung cấp";

    const providerResponses =
        useMemo(() => {
            return (
                complaint?.responses?.filter(
                    (response) =>
                        response.responderRole ===
                            "SERVICE_PROVIDER_INDIVIDUAL" ||
                        response.responderRole ===
                            "SERVICE_PROVIDER_ORGANIZATION",
                ) ?? []
            );
        }, [complaint]);

    const staffResponses =
        useMemo(() => {
            return (
                complaint?.responses?.filter(
                    (response) =>
                        response.responderRole ===
                        "STAFF",
                ) ?? []
            );
        }, [complaint]);

    // Giống backend: khiếu nại đã kết thúc thì không phản hồi được.
    const canRespond =
        complaint &&
        ![
            "RESOLVED",
            "CANCELLED",
            "REJECTED",
            "CLOSED",
        ].includes(
            String(complaint.status ?? "").toUpperCase(),
        ) &&
        staffResponses.length === 0;

    const pickImages =
        async () => {
            const permission =
                await ImagePicker.requestMediaLibraryPermissionsAsync();

            if (!permission.granted) {
                Alert.alert(
                    "Cần quyền truy cập",
                    "Vui lòng cho phép ứng dụng truy cập thư viện ảnh.",
                );

                return;
            }

            const result =
                await ImagePicker.launchImageLibraryAsync({
                    mediaTypes: ["images"],
                    allowsMultipleSelection: true,
                    quality: 0.8,
                });

            if (!result.canceled) {
                setSelectedImages(
                    (prev) => [
                        ...prev,
                        ...result.assets,
                    ],
                );
            }
        };

    const removeImage = (
        index: number,
    ) => {
        setSelectedImages(
            (prev) =>
                prev.filter(
                    (_, i) =>
                        i !== index,
                ),
        );
    };

    const handleSubmit =
        async () => {
            if (!complaint) {
                return;
            }

            if (!responseText.trim()) {
                Alert.alert(
                    "Thiếu nội dung",
                    "Vui lòng nhập nội dung phản hồi.",
                );

                return;
            }

            try {
                setSubmitting(true);

                const response =
                    await createComplaintResponse(
                        complaintId,
                        {
                            message:
                                responseText.trim(),
                        },
                    );

                const responseData =
                    response?.data as {
                        responseId?: number;
                    };

                const responseId =
                    responseData?.responseId;

                if (
                    selectedImages.length >
                    0
                ) {
                    if (!responseId) {
                        Alert.alert(
                            "Thiếu dữ liệu",
                            "Đã tạo phản hồi nhưng không lấy được responseId để tải ảnh.",
                        );

                        return;
                    }

                    await uploadResponseEvidences(
                        complaintId,
                        responseId,
                        selectedImages.map(
                            (
                                asset,
                                index,
                            ) => ({
                                uri:
                                    asset.uri,

                                name:
                                    asset.fileName ??
                                    `staff-response-${Date.now()}-${index}.jpg`,

                                type:
                                    asset.mimeType ??
                                    "image/jpeg",
                            }),
                        ),
                    );
                }

                const newResponse: ComplaintResponse =
                    {
                        responseId,

                        responderRole:
                            "STAFF",

                        message:
                            responseText.trim(),

                        evidences:
                            selectedImages.map(
                                (
                                    asset,
                                    index,
                                ) => ({
                                    evidenceId:
                                        Date.now() +
                                        index,

                                    fileUrl:
                                        asset.uri,
                                }),
                            ),
                    };

                setComplaint(
                    (prev) =>
                        prev
                            ? {
                                  ...prev,

                                  // Backend chuyển sang UNDER_REVIEW sau khi có phản hồi.
                                  status:
                                      "UNDER_REVIEW",

                                  responses: [
                                      ...(
                                          prev.responses ??
                                          []
                                      ),

                                      newResponse,
                                  ],
                              }
                            : prev,
                );

                setResponseText("");
                setSelectedImages([]);
                setShowResponseForm(false);

                Alert.alert(
                    "Thành công",
                    "Đã gửi phản hồi khiếu nại.",
                );
            } catch (error: any) {
                console.error(
                    "SUBMIT STAFF COMPLAINT RESPONSE ERROR:",
                    error,
                );

                Alert.alert(
                    "Không thể gửi phản hồi",
                    error?.response?.data
                        ?.message ??
                        error?.message ??
                        "Có lỗi xảy ra khi gửi phản hồi.",
                );
            } finally {
                setSubmitting(false);
            }
        };

    if (!complaint) {
        return (
            <SafeAreaView
                edges={["top", "left", "right"]}
                className="flex-1 bg-[#F5EFEB]"
                style={{ backgroundColor: "#F5EFEB" }}
            >
                <StaffHeader />

                <View className="flex-1 items-center justify-center px-5">
                    <Text className="text-[12px] font-semibold text-red-500">
                        Không tìm thấy khiếu nại.
                    </Text>
                </View>
            </SafeAreaView>
        );
    }

    return (
        <SafeAreaView
            edges={["top", "left", "right"]}
            className="flex-1 bg-[#F5EFEB]"
            style={{ backgroundColor: "#F5EFEB" }}
        >
            <KeyboardAvoidingView
                className="flex-1"
                behavior={
                    Platform.OS === "ios"
                        ? "padding"
                        : undefined
                }
            >
                <StaffHeader />

                <ScrollView
                    className="flex-1 bg-[#F5EFEB]"
                    style={{ backgroundColor: "#F5EFEB" }}
                    showsVerticalScrollIndicator={false}
                    keyboardShouldPersistTaps="handled"
                    contentContainerStyle={{
                        paddingHorizontal: 16,
                        paddingTop: 16,
                        paddingBottom: 50,
                    }}
                >
                    <View className="mb-3 flex-row items-center">
                        <Pressable
                            onPress={() => navigation.goBack()}
                            className="mr-2.5 h-9 w-9 items-center justify-center rounded-xl border active:opacity-70"
                            style={{
                                backgroundColor: "#FFFFFF",
                                borderColor: "#D9E6F2",
                            }}
                            accessibilityLabel="Quay lại"
                        >
                            <ArrowLeft
                                size={18}
                                color="#2F416D"
                            />
                        </Pressable>

                        <Text className="text-[19px] font-bold text-[#2F416D]">
                            Chi tiết khiếu nại
                        </Text>
                    </View>

                    {/* =====================================================
                    * GENERAL INFO
                    * =================================================== */}
                    <View className="overflow-hidden rounded-2xl border border-[#D9E6F2] bg-white">
                        <View className="border-b border-[#E7EDF2] bg-[#F8FAFC] px-3.5 py-2.5">
                            <View className="flex-row items-center justify-between">
                                <View className="flex-1 pr-3">
                                    <Text className="text-[13px] font-semibold text-[#2F416D]">
                                        Khiếu nại #{complaint.complaintId}
                                    </Text>

                                    <View className="mt-1.5 flex-row items-center">
                                        <CalendarDays
                                            size={14}
                                            color="#587C8D"
                                        />

                                        <Text className="ml-1.5 text-[11px] text-[#587C8D]">
                                            {formatDateTime(
                                                complaint.createdAt,
                                            )}
                                        </Text>
                                    </View>
                                </View>

                                <StatusBadge
                                    status={
                                        complaint.status
                                    }
                                />
                            </View>
                        </View>

                        <View className="px-3.5 py-3">
                            <Text className="text-[14px] font-bold leading-5 text-[#1E293B]">
                                {complaint.title ??
                                    "Khiếu nại không có tiêu đề"}
                            </Text>

                            <View className="mt-3 flex-row rounded-xl bg-[#EDF3F8] px-2.5 py-2.5">
                                <MetaItem
                                    label="Phân loại"
                                    value={getComplaintTypeLabel(
                                        complaint.complaintType,
                                    )}
                                />

                                <View className="mx-2 w-px bg-[#D9E6F2]" />

                                <MetaItem
                                    label="Mức độ"
                                    value={getPriorityLabel(
                                        complaint.priority,
                                    )}
                                    valueClassName="text-orange-600"
                                />

                                <View className="mx-2 w-px bg-[#D9E6F2]" />

                                <MetaItem
                                    label="Đơn hàng"
                                    value={`#${complaint.bookingId}`}
                                />
                            </View>
                        </View>
                    </View>

                    {/* =====================================================
                    * BOOKING (dịch vụ, gói, nhà cung cấp...)
                    * =================================================== */}
                    <View className="mt-3 overflow-hidden rounded-2xl border border-[#D9E6F2] bg-white">
                        <View className="flex-row items-center border-b border-[#E7EDF2] bg-[#F8FAFC] px-3.5 py-2.5">
                            <ClipboardList
                                size={16}
                                color="#2F416D"
                            />

                            <Text className="ml-2 flex-1 text-[13px] font-semibold text-[#2F416D]">
                                Đơn hàng bị khiếu nại
                            </Text>

                            <Text className="text-[11px] font-semibold text-[#587C8D]">
                                #{complaint.bookingId}
                            </Text>
                        </View>

                        <View className="px-3.5 py-3">
                            {bookingLoading ? (
                                <View className="flex-row items-center">
                                    <ActivityIndicator
                                        size="small"
                                        color="#587C8D"
                                    />

                                    <Text className="ml-2 text-[11px] text-[#587C8D]">
                                        Đang tải thông tin đơn hàng...
                                    </Text>
                                </View>
                            ) : !booking ? (
                                <Text className="text-[11px] italic text-[#8196A0]">
                                    {bookingError ??
                                        "Không có thông tin đơn hàng."}
                                </Text>
                            ) : (
                                <View>
                                    <View className="flex-row items-center">
                                        {getServiceImageUrl(
                                            booking.serviceImage,
                                        ) ? (
                                            <Image
                                                source={{
                                                    uri:
                                                        getServiceImageUrl(
                                                            booking.serviceImage,
                                                        ) ?? "",
                                                }}
                                                className="h-12 w-12 rounded-xl bg-[#E9EFF5]"
                                                resizeMode="cover"
                                            />
                                        ) : (
                                            <View className="h-12 w-12 items-center justify-center rounded-xl bg-[#EDF2F7]">
                                                <Package
                                                    size={22}
                                                    color="#2F416D"
                                                />
                                            </View>
                                        )}

                                        <View className="ml-3 flex-1">
                                            <Text className="text-[10px] text-[#587C8D]">
                                                Dịch vụ
                                            </Text>

                                            <Text className="mt-0.5 text-[13px] font-bold text-[#2F416D]">
                                                {booking.serviceName ??
                                                    "Không xác định"}
                                            </Text>

                                            {booking.serviceCategoryName ? (
                                                <Text className="mt-0.5 text-[11px] text-[#587C8D]">
                                                    {booking.serviceCategoryName}
                                                </Text>
                                            ) : null}
                                        </View>
                                    </View>

                                    <View className="mt-3 rounded-xl bg-[#F4F7FA] px-3 py-1">
                                        <InfoRow
                                            Icon={Package}
                                            label="Gói dịch vụ"
                                            value={
                                                booking.packageName
                                                    ? `${booking.packageName}${
                                                          booking.durationMinutes
                                                              ? ` (${booking.durationMinutes} phút)`
                                                              : ""
                                                      }`
                                                    : "Không có"
                                            }
                                        />

                                        <InfoRow
                                            Icon={Store}
                                            label="Nhà cung cấp"
                                            value={providerName}
                                        />

                                        <InfoRow
                                            Icon={Clock}
                                            label="Lịch hẹn"
                                            value={
                                                booking.scheduledTime
                                                    ? formatBookingDateTime(booking.scheduledTime, booking.bookingType)
                                                    : "Chưa có"
                                            }
                                        />

                                        <InfoRow
                                            Icon={MapPin}
                                            label="Địa chỉ"
                                            value={
                                                booking.serviceAddress ??
                                                "Chưa có"
                                            }
                                        />

                                        <InfoRow
                                            Icon={Wallet}
                                            label="Tổng tiền"
                                            value={formatCurrency(
                                                booking.totalPrice ??
                                                    booking.finalPrice,
                                            )}
                                            last
                                        />
                                    </View>
                                </View>
                            )}
                        </View>
                    </View>

                    {/* =====================================================
                    * CUSTOMER

                    * =================================================== */}
                    <View className="mt-3 overflow-hidden rounded-2xl border border-[#D9E6F2] bg-white">
                        <View className="flex-row items-center border-b border-[#E7EDF2] bg-[#F3F7FC] px-3.5 py-2.5">
                            {complaint.customerAvatarUrl ? (
                                <Image
                                    source={{
                                        uri: resolveFileUrl(
                                            complaint.customerAvatarUrl,
                                        ),
                                    }}
                                    className="h-10 w-10 rounded-full bg-[#E9EFF5]"
                                    resizeMode="cover"
                                />
                            ) : (
                                <View className="h-10 w-10 items-center justify-center rounded-full bg-[#E7EEF8]">
                                    <UserRound
                                        size={21}
                                        color="#2F416D"
                                    />
                                </View>
                            )}

                            <View className="ml-3 flex-1">
                                <Text className="text-[11px] font-semibold text-[#587C8D]">
                                    Khách hàng
                                </Text>

                                <Text className="mt-0.5 text-[13px] font-bold text-[#2F416D]">
                                    {customerName}
                                </Text>

                                {booking?.customerPhone ? (
                                    <View className="mt-0.5 flex-row items-center">
                                        <Phone
                                            size={11}
                                            color="#587C8D"
                                        />

                                        <Text className="ml-1 text-[11px] text-[#587C8D]">
                                            {booking.customerPhone}
                                        </Text>
                                    </View>
                                ) : null}
                            </View>

                            <View className="rounded-full bg-[#E7EEF8] px-2.5 py-1">
                                <Text className="text-[10px] font-semibold text-[#2F416D]">
                                    Người khiếu nại
                                </Text>
                            </View>
                        </View>

                        <View className="px-3.5 py-3">
                            <View className="flex-row items-start">
                                <View className="mr-2.5 h-8 w-8 items-center justify-center rounded-xl bg-[#EDF2F7]">
                                    <MessageSquare
                                        size={17}
                                        color="#2F416D"
                                    />
                                </View>

                                <View className="flex-1">
                                    <Text className="text-[13px] font-semibold text-[#2F416D]">
                                        Nội dung khiếu nại
                                    </Text>

                                    <Text className="mt-1.5 text-[12px] leading-5 text-slate-700">
                                        {complaint.description ??
                                            "Không có nội dung khiếu nại."}
                                    </Text>
                                </View>
                            </View>

                            <View className="mt-3 border-t border-[#E7EDF2] pt-3">
                                <View className="mb-2 flex-row items-center justify-between">
                                    <View className="flex-row items-center">
                                        <ImageIcon
                                            size={16}
                                            color="#2F416D"
                                        />

                                        <Text className="ml-2 text-[13px] font-semibold text-[#2F416D]">
                                            Minh chứng từ khách hàng
                                        </Text>
                                    </View>

                                    <Text className="text-[11px] font-semibold text-[#587C8D]">
                                        {complaint.evidences?.length ??
                                            0} ảnh
                                    </Text>
                                </View>

                                {complaint.evidences &&
                                complaint.evidences.length > 0 ? (
                                    <EvidenceList
                                        evidences={
                                            complaint.evidences
                                        }
                                    />
                                ) : (
                                    <EmptyEvidence
                                        text="Khách hàng chưa cung cấp hình ảnh minh chứng."
                                    />
                                )}
                            </View>
                        </View>
                    </View>

                    {/* =====================================================
                    * PROVIDER RESPONSE
                    * =================================================== */}
                    <View className="mt-3 overflow-hidden rounded-2xl border border-[#D9E6F2] bg-white">
                        <View className="flex-row items-center border-b border-[#E7EDF2] bg-[#F4F8F4] px-3.5 py-2.5">
                            <View className="h-10 w-10 items-center justify-center rounded-full bg-[#E6F0E8]">
                                <Store
                                    size={20}
                                    color="#39764A"
                                />
                            </View>

                            <View className="ml-3 flex-1">
                                <Text className="text-[11px] font-semibold text-[#587C8D]">
                                    Nhà cung cấp
                                </Text>

                                <Text className="mt-0.5 text-[13px] font-bold text-[#2F416D]">
                                    {providerName}
                                </Text>
                            </View>

                            {providerResponses.length > 0 && (
                                <View className="rounded-full bg-[#E5F3E8] px-2.5 py-1">
                                    <Text className="text-[10px] font-semibold text-[#39764A]">
                                        Đã phản hồi
                                    </Text>
                                </View>
                            )}
                        </View>

                        <View className="px-3.5 py-3">
                            {providerResponses.length > 0 ? (
                                providerResponses.map(
                                    (
                                        response,
                                        index,
                                    ) => (
                                        <ResponseBlock
                                            key={
                                                response.responseId ??
                                                index
                                            }
                                            response={
                                                response
                                            }
                                            index={
                                                index
                                            }
                                        />
                                    ),
                                )
                            ) : (
                                <EmptyResponse
                                    text="Nhà cung cấp chưa gửi phản hồi cho khiếu nại này."
                                />
                            )}
                        </View>
                    </View>

                    {/* =====================================================
                    * STAFF RESPONSE
                    * =================================================== */}
                    <View className="mt-3 overflow-hidden rounded-2xl border border-[#D9E6F2] bg-white">
                        <View className="border-b border-[#E7EDF2] bg-[#F3F6FA] px-3.5 py-2.5">
                            <Text className="text-[13px] font-bold text-[#2F416D]">
                                Phản hồi của nhân viên
                            </Text>

                            <Text className="mt-1 text-[10px] leading-4 text-[#587C8D]">
                                Ghi nhận ý kiến thẩm định và bằng chứng liên quan.
                            </Text>
                        </View>

                        <View className="px-3.5 py-3">
                            {staffResponses.length > 0 ? (
                                staffResponses.map(
                                    (
                                        response,
                                        index,
                                    ) => (
                                        <ResponseBlock
                                            key={
                                                response.responseId ??
                                                index
                                            }
                                            response={
                                                response
                                            }
                                            index={
                                                index
                                            }
                                        />
                                    ),
                                )
                            ) : (
                                <EmptyResponse
                                    text="Bạn chưa gửi phản hồi cho khiếu nại này."
                                />
                            )}

                            {canRespond &&
                                !showResponseForm && (
                                    <Pressable
                                        onPress={() =>
                                            setShowResponseForm(
                                                true,
                                            )
                                        }
                                        className="mt-3 h-11 flex-row items-center justify-center rounded-xl bg-[#2F416D] active:opacity-80"
                                    >
                                        <MessageSquare
                                            size={16}
                                            color="#FFFFFF"
                                        />

                                        <Text className="ml-2 text-[11px] font-bold text-white">
                                            Viết phản hồi
                                        </Text>
                                    </Pressable>
                                )}

                            {canRespond &&
                                showResponseForm && (
                                    <View className="mt-3 border-t border-[#E7EDF2] pt-3">
                                        <Text className="mb-2 text-[11px] font-bold text-[#2F416D]">
                                            Nội dung phản hồi
                                        </Text>

                                        <TextInput
                                            value={responseText}
                                            onChangeText={
                                                setResponseText
                                            }
                                            multiline
                                            textAlignVertical="top"
                                            placeholder="Nhập nội dung thẩm định..."
                                            placeholderTextColor="#94A3B8"
                                            className="min-h-[100px] rounded-xl border border-[#D9E6F2] bg-[#F8FAFC] px-3 py-3 text-[12px] leading-5 text-[#1E293B]"
                                        />

                                        <Pressable
                                            onPress={() =>
                                                void pickImages()
                                            }
                                            className="mt-3 flex-row items-center justify-center rounded-xl border border-[#D9E6F2] bg-white py-3 active:bg-slate-50"
                                        >
                                            <ImageIcon
                                                size={16}
                                                color="#2F416D"
                                            />

                                            <Text className="ml-2 text-[11px] font-bold text-[#2F416D]">
                                                Thêm ảnh minh chứng
                                            </Text>
                                        </Pressable>

                                        {selectedImages.length > 0 && (
                                            <ScrollView
                                                horizontal
                                                showsHorizontalScrollIndicator={
                                                    false
                                                }
                                                className="mt-3"
                                                contentContainerStyle={{
                                                    gap: 10,
                                                }}
                                            >
                                                {selectedImages.map(
                                                    (
                                                        image,
                                                        index,
                                                    ) => (
                                                        <View
                                                            key={`${image.uri}-${index}`}
                                                            className="relative overflow-hidden rounded-xl border border-[#D9E6F2]"
                                                            style={{
                                                                width: 100,
                                                                height: 90,
                                                            }}
                                                        >
                                                            <Image
                                                                source={{
                                                                    uri:
                                                                        image.uri,
                                                                }}
                                                                className="h-full w-full"
                                                                resizeMode="cover"
                                                            />

                                                            <Pressable
                                                                onPress={() =>
                                                                    removeImage(
                                                                        index,
                                                                    )
                                                                }
                                                                className="absolute right-1.5 top-1.5 h-6 w-6 items-center justify-center rounded-full bg-black/65"
                                                            >
                                                                <X
                                                                    size={13}
                                                                    color="#FFFFFF"
                                                                />
                                                            </Pressable>
                                                        </View>
                                                    ),
                                                )}
                                            </ScrollView>
                                        )}

                                        <View className="mt-4 flex-row gap-2">
                                            <Pressable
                                                disabled={
                                                    submitting
                                                }
                                                onPress={() =>
                                                    void handleSubmit()
                                                }
                                                className={`h-11 flex-1 flex-row items-center justify-center rounded-xl ${
                                                    submitting
                                                        ? "bg-slate-400"
                                                        : "bg-[#2F416D]"
                                                }`}
                                            >
                                                {submitting ? (
                                                    <ActivityIndicator
                                                        size="small"
                                                        color="#FFFFFF"
                                                    />
                                                ) : (
                                                    <>
                                                        <Send
                                                            size={16}
                                                            color="#FFFFFF"
                                                        />

                                                        <Text className="ml-2 text-[11px] font-bold text-white">
                                                            Gửi phản hồi
                                                        </Text>
                                                    </>
                                                )}
                                            </Pressable>

                                            <Pressable
                                                disabled={
                                                    submitting
                                                }
                                                onPress={() => {
                                                    setShowResponseForm(
                                                        false,
                                                    );

                                                    setResponseText(
                                                        "",
                                                    );

                                                    setSelectedImages(
                                                        [],
                                                    );
                                                }}
                                                className="h-11 items-center justify-center rounded-xl border border-[#D9E6F2] bg-white px-5"
                                            >
                                                <Text className="text-[11px] font-bold text-[#587C8D]">
                                                    Hủy
                                                </Text>
                                            </Pressable>
                                        </View>
                                    </View>
                                )}

                        </View>
                    </View>

                    {/* =====================================================
                    * ADMIN NOTE
                    * =================================================== */}
                    {complaint.adminNote ? (
                        <View className="mt-3 rounded-2xl border border-[#D9E6F2] bg-[#F7FAF8] px-3.5 py-3">
                            <View className="flex-row items-start">
                                <View className="mr-2.5 h-8 w-8 items-center justify-center rounded-xl bg-[#EDF2F7]">
                                    <ShieldCheck
                                        size={17}
                                        color="#2F416D"
                                    />
                                </View>

                                <View className="flex-1">
                                    <Text className="text-[13px] font-semibold text-[#2F416D]">
                                        Kết luận xử lý
                                    </Text>

                                    <Text className="mt-2 text-[12px] leading-5 text-[#587C8D]">
                                        {complaint.adminNote}
                                    </Text>
                                </View>
                            </View>
                        </View>
                    ) : null}
                </ScrollView>
            </KeyboardAvoidingView>
        </SafeAreaView>
    );
}

function InfoRow({
    Icon,
    label,
    value,
    last = false,
}: {
    Icon: typeof Package;
    label: string;
    value: string;
    last?: boolean;
}) {
    return (
        <View
            className="flex-row items-start py-1.5"
        >
            <Icon
                size={14}
                color="#587C8D"
            />

            <Text className="ml-2 w-[86px] text-[11px] text-[#587C8D]">
                {label}
            </Text>

            <Text className="flex-1 text-[12px] font-medium leading-5 text-slate-700">
                {value}
            </Text>
        </View>
    );
}

function MetaItem({
    label,
    value,
    valueClassName = "text-[#2F416D]",
}: {
    label: string;
    value: string;
    valueClassName?: string;
}) {
    return (
        <View className="flex-1">
            <Text
                numberOfLines={1}
                className="text-[10px] text-[#587C8D]"
            >
                {label}
            </Text>

            <Text
                numberOfLines={2}
                className={`mt-1 text-[11px] font-semibold ${valueClassName}`}
            >
                {value}
            </Text>
        </View>
    );
}

function ResponseBlock({
    response,
    index,
}: {
    response: ComplaintResponse;
    index: number;
}) {
    const evidences =
        response.evidences ?? [];

    return (
        <View
            className={
                index > 0
                    ? "mt-3 border-t border-[#E7EDF2] pt-3"
                    : ""
            }
        >
            <View className="flex-row items-start">
                <View className="mr-2.5 h-8 w-8 items-center justify-center rounded-xl bg-[#EDF2F7]">
                    <MessageSquare
                        size={17}
                        color="#2F416D"
                    />
                </View>

                <View className="flex-1">
                    <Text className="text-[13px] font-semibold text-[#2F416D]">
                        Nội dung phản hồi
                    </Text>

                    {response.createdAt ? (
                        <Text className="mt-0.5 text-[10px] text-[#8196A0]">
                            Gửi lúc {formatDateTime(response.createdAt)}
                        </Text>
                    ) : null}

                    <Text className="mt-1.5 text-[12px] leading-5 text-slate-700">
                        {getResponseContent(
                            response,
                        )}
                    </Text>
                </View>
            </View>

            {evidences.length >
            0 ? (
                <View className="mt-3 border-t border-[#E7EDF2] pt-3">
                    <EvidenceList
                        evidences={
                            evidences
                        }
                    />
                </View>
            ) : null}
        </View>
    );
}

function EvidenceList({
    evidences,
}: {
    evidences: any[];
}) {
    // Ảnh đang phóng to (giống web: bấm vào minh chứng để xem lớn).
    const [
        previewUri,
        setPreviewUri,
    ] = useState<string | null>(null);

    return (
        <>
            <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={{
                    gap: 10,
                }}
            >
                {evidences.map(
                    (
                        evidence,
                        index,
                    ) => {
                        const fileUrl =
                            evidence.fileUrl ??
                            evidence.evidenceUrl ??
                            evidence.url ??
                            evidence.imageUrl;

                        if (!fileUrl) {
                            return null;
                        }

                        const uri =
                            resolveFileUrl(fileUrl);

                        return (
                            <Pressable
                                key={
                                    evidence.evidenceId ??
                                    index
                                }
                                onPress={() =>
                                    setPreviewUri(uri)
                                }
                                className="overflow-hidden rounded-xl border border-[#D9E6F2] bg-[#F5F7F9] active:opacity-80"
                                style={{
                                    width: 132,
                                    height: 104,
                                }}
                            >
                                <Image
                                    source={{
                                        uri,
                                    }}
                                    className="h-full w-full"
                                    resizeMode="cover"
                                />
                            </Pressable>
                        );
                    },
                )}
            </ScrollView>

            <Modal
                visible={!!previewUri}
                transparent
                animationType="fade"
                onRequestClose={() =>
                    setPreviewUri(null)
                }
            >
                <View className="flex-1 items-center justify-center bg-black/90">
                    {previewUri ? (
                        <Image
                            source={{
                                uri: previewUri,
                            }}
                            style={{
                                width: "100%",
                                height: "80%",
                            }}
                            resizeMode="contain"
                        />
                    ) : null}

                    <Pressable
                        onPress={() =>
                            setPreviewUri(null)
                        }
                        hitSlop={12}
                        className="absolute right-5 top-12 h-10 w-10 items-center justify-center rounded-full bg-white/15"
                    >
                        <X
                            size={20}
                            color="#FFFFFF"
                        />
                    </Pressable>
                </View>
            </Modal>
        </>
    );
}


function EmptyEvidence({
    text,
}: {
    text: string;
}) {
    return (
        <View className="rounded-xl border border-dashed border-[#D9E6F2] bg-[#F8FAFC] px-3.5 py-3">
            <Text className="text-center text-[11px] leading-5 text-[#587C8D]">
                {text}
            </Text>
        </View>
    );
}

function EmptyResponse({
    text,
}: {
    text: string;
}) {
    return (
        <View className="items-center rounded-xl border border-[#E7EDF2] bg-[#F8FAFC] px-3 py-3">
            <MessageSquare
                size={20}
                color="#94A3B8"
            />

            <Text className="mt-2 text-center text-[11px] leading-5 text-[#587C8D]">
                {text}
            </Text>
        </View>
    );
}

function StatusBadge({
    status,
}: {
    status?: string | null;
}) {
    const normalized =
        String(status ?? "")
            .trim()
            .toUpperCase();

    let label =
        normalized ||
        "Không xác định";

    let bg =
        "bg-slate-100";

    let text =
        "text-slate-600";

    if (
        normalized === "OPEN" ||
        normalized === "PENDING"
    ) {
        label = "Mới gửi";
        bg = "bg-orange-50";
        text = "text-orange-600";
    }

    if (
        normalized ===
        "UNDER_REVIEW"
    ) {
        label =
            "Đang xem xét";
        bg = "bg-blue-50";
        text = "text-blue-600";
    }

    if (
        normalized ===
        "WAITING_PROVIDER_RESPONSE"
    ) {
        label = "Chờ phản hồi";
        bg = "bg-amber-50";
        text = "text-amber-700";
    }

    if (
        normalized === "CLOSED"
    ) {
        label = "Đã đóng";
        bg = "bg-slate-100";
        text = "text-slate-600";
    }

    if (
        normalized === "RESOLVED"
    ) {
        label = "Đã xử lý";
        bg = "bg-emerald-50";
        text = "text-emerald-600";
    }

    if (
        normalized === "REJECTED"
    ) {
        label = "Từ chối";
        bg = "bg-red-50";
        text = "text-red-500";
    }

    if (
        normalized === "CANCELLED"
    ) {
        label = "Đã huỷ";
        bg = "bg-slate-100";
        text = "text-slate-600";
    }

    return (
        <View
            className={`rounded-full px-3 py-1.5 ${bg}`}
        >
            <Text
                className={`text-[10px] font-bold ${text}`}
            >
                {label}
            </Text>
        </View>
    );
}

// Ảnh lấy theo API_BASE_URL (biến môi trường), không gõ cứng IP.
function resolveFileUrl(
    value?: string | null,
) {
    return resolveComplaintAssetUrl(value);
}

function getComplaintTypeLabel(
    type?: string | null,
) {
    switch (
        String(type ?? "")
            .trim()
            .toUpperCase()
    ) {
        case "FRAUD":
            return "Gian lận";

        case "BAD_SERVICE":
            return "Dịch vụ kém";

        case "NO_SHOW":
            return "Không đến";

        case "OVERCHARGE":
            return "Tính phí quá mức";

        case "HARASSMENT":
            return "Quấy rối";

        case "SCAM":
            return "Lừa đảo";

        case "OTHER":
            return "Khác";

        default:
            return (
                type ??
                "Không xác định"
            );
    }
}

function getPriorityLabel(
    priority?: string | null,
) {
    switch (
        String(priority ?? "")
            .trim()
            .toUpperCase()
    ) {
        case "LOW":
            return "Thấp";

        case "MEDIUM":
            return "Trung bình";

        case "HIGH":
            return "Cao";

        case "URGENT":
            return "Khẩn cấp";

        default:
            return (
                priority ??
                "Không xác định"
            );
    }
}

function getResponseContent(
    response: ComplaintResponse,
) {
    return (
        response.message ??
        response.content ??
        response.responseContent ??
        "Đã gửi phản hồi."
    );
}

function formatDateTime(
    value?: string | null,
) {
    if (!value) {
        return "Chưa có";
    }

    const date =
        apiDate(value);

    if (
        Number.isNaN(
            date.getTime(),
        )
    ) {
        return "Chưa có";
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