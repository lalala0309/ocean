import {
    formatBookingDateTime,
    apiDate,
    DISPLAY_TIME_ZONE,
} from "../../../utils/dateTime";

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

import {
    useEffect,
    useState,
} from "react";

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
    Send,
    ShieldAlert,
    ShieldCheck,
    Store,
    UserRound,
    Wallet,
    X,
} from "lucide-react-native";

import * as ImagePicker from "expo-image-picker";

import ProviderLayout from "../../../layouts/ProviderLayout";

import {
    createComplaintResponse,
    getProviderComplaints,
    resolveComplaintAssetUrl,
    uploadResponseEvidences,
    type ComplaintImageFile,
    type ProviderComplaint,
} from "../../../api/ComplaintApi";

import {
    useAuth,
} from "../../../hooks/useAuth";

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
    ProviderStackParamList,
} from "../../../navigation/types";


type Props =
    NativeStackScreenProps<
        ProviderStackParamList,
        "ProviderComplaintDetail"
    >;

export default function ProviderComplaintDetailScreen({
    navigation,
    route,
}: Props) {
    const {
        complaintId,
    } = route.params;

    const {
        user,
    } = useAuth();

    const isOrganizationProvider =
        user?.role ===
        "SERVICE_PROVIDER_ORGANIZATION";

    const [
        complaint,
        setComplaint,
    ] = useState<ProviderComplaint | null>(
        null,
    );

    const [
        loading,
        setLoading,
    ] = useState(true);

    const [
        responseText,
        setResponseText,
    ] = useState("");

    const [
        responseImages,
        setResponseImages,
    ] = useState<ComplaintImageFile[]>([]);

    const [
        showResponseForm,
        setShowResponseForm,
    ] = useState(false);

    const [
        submitting,
        setSubmitting,
    ] = useState(false);

    // Thông tin đơn hàng (dịch vụ, gói, lịch hẹn, SĐT khách...).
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

    const loadComplaint = async () => {
        try {
            setLoading(true);

            const response =
                await getProviderComplaints();

            const data =
                response.data ?? [];

            const selected =
                data.find(
                    (item) =>
                        item.complaintId ===
                        complaintId,
                ) ?? null;

            console.log(
                "PROVIDER COMPLAINT DETAIL:",
                selected,
            );

            setComplaint(selected);
        } catch (error) {
            console.error(
                "LOAD PROVIDER COMPLAINT DETAIL ERROR:",
                error,
            );

            setComplaint(null);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        void loadComplaint();
    }, [complaintId]);

    const pickImages = async () => {
        const permission =
            await ImagePicker.requestMediaLibraryPermissionsAsync();

        if (!permission.granted) {
            Alert.alert(
                "Thông báo",
                "Bạn cần cấp quyền truy cập thư viện ảnh.",
            );
            return;
        }

        const result =
            await ImagePicker.launchImageLibraryAsync({
                mediaTypes: ["images"],
                allowsMultipleSelection: true,
                quality: 0.85,
            });

        if (result.canceled) {
            return;
        }

        const files: ComplaintImageFile[] =
            result.assets.map(
                (asset, index) => ({
                    uri: asset.uri,
                    name:
                        asset.fileName ??
                        `provider-response-${Date.now()}-${index}.jpg`,
                    type:
                        asset.mimeType ??
                        "image/jpeg",
                }),
            );

        setResponseImages(
            (previous) => [
                ...previous,
                ...files,
            ],
        );
    };

    const removeImage = (
        index: number,
    ) => {
        setResponseImages(
            (previous) =>
                previous.filter(
                    (_, currentIndex) =>
                        currentIndex !== index,
                ),
        );
    };

    const handleSubmitResponse = async () => {
        const message =
            responseText.trim();

        if (!message) {
            Alert.alert(
                "Thông báo",
                "Vui lòng nhập nội dung phản hồi.",
            );
            return;
        }

        if (!complaint) {
            return;
        }

        try {
            setSubmitting(true);

            const result =
                await createComplaintResponse(
                    complaint.complaintId,
                    {
                        message,
                    },
                );

            const responseId =
                result?.data?.responseId ??
                result?.data?.id ??
                result?.data?.complaintResponseId;

            if (
                responseImages.length > 0 &&
                !responseId
            ) {
                Alert.alert(
                    "Không thể tải ảnh",
                    "Phản hồi đã được tạo nhưng không lấy được responseId để tải ảnh.",
                );
                return;
            }

            if (
                responseImages.length > 0 &&
                responseId
            ) {
                await uploadResponseEvidences(
                    complaint.complaintId,
                    responseId,
                    responseImages,
                );
            }

            setResponseText("");
            setResponseImages([]);
            setShowResponseForm(false);

            await loadComplaint();

            Alert.alert(
                "Thành công",
                "Đã gửi phản hồi khiếu nại.",
            );
        } catch (error: any) {
            console.error(
                "CREATE PROVIDER COMPLAINT RESPONSE ERROR:",
                error,
            );

            Alert.alert(
                "Không thể gửi phản hồi",
                error?.response?.data?.message ??
                    "Đã xảy ra lỗi khi gửi phản hồi.",
            );
        } finally {
            setSubmitting(false);
        }
    };

    if (loading) {
        return (
            <ProviderLayout>
                <View className="flex-row items-center bg-[#2F416D] px-4 py-3">
                    <Pressable
                        onPress={() => navigation.goBack()}
                        className="h-10 w-10 items-center justify-center rounded-xl bg-white/10 active:bg-white/20"
                    >
                        <ArrowLeft
                            size={21}
                            color="#FFFFFF"
                        />
                    </Pressable>

                    <Text className="ml-3 text-[17px] font-semibold text-white">
                        Chi tiết khiếu nại
                    </Text>
                </View>

                <View className="flex-1 items-center justify-center bg-[#F5EFEB]">
                    <ActivityIndicator
                        size="large"
                        color="#2F416D"
                    />

                    <Text className="mt-3 text-[12px] text-[#475569]">
                        Đang tải chi tiết khiếu nại...
                    </Text>
                </View>
            </ProviderLayout>
        );
    }


    if (!complaint) {
        return (
            <ProviderLayout>
                <View className="flex-row items-center bg-[#2F416D] px-4 py-3">
                    <Pressable
                        onPress={() => navigation.goBack()}
                        className="h-10 w-10 items-center justify-center rounded-xl bg-white/10 active:bg-white/20"
                    >
                        <ArrowLeft
                            size={21}
                            color="#FFFFFF"
                        />
                    </Pressable>

                    <Text className="ml-3 text-[17px] font-semibold text-white">
                        Chi tiết khiếu nại
                    </Text>
                </View>

                <View className="flex-1 items-center justify-center bg-[#F5EFEB] px-5">
                    <Text className="text-center text-[13px] font-semibold text-red-700">
                        Không tìm thấy khiếu nại.
                    </Text>
                </View>
            </ProviderLayout>
        );
    }


    const providerResponses =
        complaint.responses?.filter(
            (response: any) =>
                response.responderRole ===
                    "SERVICE_PROVIDER_INDIVIDUAL" ||
                response.responderRole ===
                    "SERVICE_PROVIDER_ORGANIZATION",
        ) ?? [];

        const staffResponses =
            complaint.responses?.filter(
                (response: any) =>
                    response.responderRole ===
                    "STAFF",
            ) ?? [];

        const hasMyResponse =
            providerResponses.length > 0;

        const normalizedStatus =
            String(
                complaint.status ?? "",
            ).toUpperCase();

        // Giống backend: khiếu nại đã kết thúc thì không phản hồi được.
        const isFinished = [
            "CANCELLED",
            "RESOLVED",
            "REJECTED",
            "CLOSED",
        ].includes(normalizedStatus);

        const canRespond =
            !isFinished &&
            !hasMyResponse;

        // Backend trả "Khách hàng #id" khi không lấy được tên,
        // lúc đó dùng tên khách trong đơn hàng.
        const customerName =
            complaint.customerName &&
            !complaint.customerName.startsWith(
                "Khách hàng #",
            )
                ? complaint.customerName
                : booking?.customerName ??
                  complaint.customerName ??
                  "Không xác định";

    return (
        <ProviderLayout>
            {/* HEADER */}
            <View className="flex-row items-center bg-[#2F416D] px-4 py-3">
                <Pressable
                    onPress={() => navigation.goBack()}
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
                        Chi tiết khiếu nại
                    </Text>

                    <Text
                        numberOfLines={1}
                        className="mt-0.5 text-[17px] font-semibold text-white"
                    >
                        {complaint.title ??
                            `Khiếu nại #${complaint.complaintId}`}
                    </Text>
                </View>

            </View>

            <View className="flex-1 bg-[#F5EFEB]">
                <ScrollView
                    showsVerticalScrollIndicator={false}
                    keyboardShouldPersistTaps="handled"
                    contentContainerStyle={{
                        paddingHorizontal: 16,
                        paddingTop: 14,
                        paddingBottom: 40,
                    }}
                >

                    {/* =====================================================
                        THÔNG TIN CHUNG
                    ===================================================== */}
                    <View className="overflow-hidden rounded-xl border border-[#D9E6F2] bg-white">

                        {/* HEADER */}
                        <View className="border-b border-[#E5EDF3] bg-white px-3.5 py-3">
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

                                        <Text className="ml-1.5 text-[11px] text-[#475569]">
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


                        {/* BODY */}
                        <View className="px-3.5 py-3">

                            <Text className="text-[16px] font-semibold leading-6 text-[#2F416D]">
                                {complaint.title ??
                                    "Khiếu nại không có tiêu đề"}
                            </Text>


                            {/* META */}
                            <View className="mt-3 flex-row rounded-lg bg-[#F7FAFC] px-2.5 py-2.5">

                                <MetaItem
                                    label="Phân loại"
                                    value={getComplaintTypeLabel(
                                        complaint.complaintType,
                                    )}
                                />

                                <View className="mx-2 w-px bg-[#E5EDF3]" />

                                <MetaItem
                                    label="Mức độ"
                                    value={getPriorityLabel(
                                        complaint.priority,
                                    )}
                                    valueClassName="text-orange-700"
                                />

                                <View className="mx-2 w-px bg-[#E5EDF3]" />

                                <MetaItem
                                    label="Đơn hàng"
                                    value={`#${complaint.bookingId}`}
                                />

                            </View>

                        </View>
                    </View>


                    {/* =====================================================
                        ĐƠN HÀNG (dịch vụ, gói, lịch hẹn...)
                    ===================================================== */}
                    <View className="mt-3 overflow-hidden rounded-xl border border-[#D9E6F2] bg-white">
                        <View className="flex-row items-center border-b border-[#E5EDF3] bg-white px-3.5 py-3">
                            <ClipboardList
                                size={16}
                                color="#2F416D"
                            />

                            <Text className="ml-2 flex-1 text-[13px] font-semibold text-[#2F416D]">
                                Đơn hàng bị khiếu nại
                            </Text>

                            <Text className="text-[11px] font-semibold text-[#475569]">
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

                                    <Text className="ml-2 text-[11px] text-[#475569]">
                                        Đang tải thông tin đơn hàng...
                                    </Text>
                                </View>
                            ) : !booking ? (
                                <Text className="text-[11px] italic text-[#64748B]">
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
                                                className="h-14 w-14 rounded-xl bg-[#E9EFF5]"
                                                resizeMode="cover"
                                            />
                                        ) : (
                                            <View className="h-14 w-14 items-center justify-center rounded-xl bg-[#EDF2F7]">
                                                <Package
                                                    size={22}
                                                    color="#2F416D"
                                                />
                                            </View>
                                        )}

                                        <View className="ml-3 flex-1">
                                            <Text className="text-[10px] text-[#475569]">
                                                Dịch vụ
                                            </Text>

                                            <Text className="mt-0.5 text-[13px] font-semibold text-[#334155]">
                                                {booking.serviceName ??
                                                    "Không xác định"}
                                            </Text>

                                            {booking.serviceCategoryName ? (
                                                <Text className="mt-0.5 text-[11px] text-[#475569]">
                                                    {booking.serviceCategoryName}
                                                </Text>
                                            ) : null}
                                        </View>
                                    </View>

                                    <View className="mt-3 rounded-lg border border-[#E5EDF3] bg-white px-2.5 py-1">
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
                                        />

                                        <InfoRow
                                            Icon={Wallet}
                                            label="Thanh toán"
                                            value={
                                                [
                                                    booking.paymentMethod,
                                                    booking.paymentStatus,
                                                ]
                                                    .filter(Boolean)
                                                    .join(" · ") ||
                                                "Chưa có"
                                            }
                                            last={!booking.staffName}
                                        />

                                        {booking.staffName ? (
                                            <InfoRow
                                                Icon={UserRound}
                                                label="Nhân viên"
                                                value={`${booking.staffName}${
                                                    booking.staffPhone
                                                        ? ` · ${booking.staffPhone}`
                                                        : ""
                                                }`}
                                                last
                                            />
                                        ) : null}
                                    </View>
                                </View>
                            )}
                        </View>
                    </View>

                    {/* =====================================================
                        KẾT QUẢ XỬ LÝ (giống web)
                    ===================================================== */}
                    {["RESOLVED", "REJECTED", "CLOSED"].includes(
                        normalizedStatus,
                    ) && (
                        <View className="mt-3 overflow-hidden rounded-xl border border-[#D9E6F2] bg-white">
                            <View className="flex-row items-center border-b border-[#E5EDF3] bg-white px-3.5 py-3">
                                <ShieldAlert
                                    size={16}
                                    color="#2F416D"
                                />

                                <Text className="ml-2 flex-1 text-[13px] font-semibold text-[#2F416D]">
                                    Kết quả xử lý
                                </Text>

                                <StatusBadge
                                    status={complaint.status}
                                />
                            </View>

                            <View className="px-3.5 py-3">
                                <Text className="text-[12px] text-[#334155]">
                                    <Text className="font-semibold">
                                        Hình phạt:{" "}
                                    </Text>

                                    {getPenaltyLabel(
                                        complaint.penaltyType,
                                    )}
                                </Text>

                                {complaint.adminNote ? (
                                    <Text className="mt-2 text-[12px] leading-5 text-[#475569]">
                                        {complaint.adminNote}
                                    </Text>
                                ) : null}
                            </View>
                        </View>
                    )}

                    {/* =====================================================
                        KHÁCH HÀNG
                    ===================================================== */}

                    <View className="mt-3 overflow-hidden rounded-xl border border-[#D9E6F2] bg-white">

                        {/* HEADER CUSTOMER */}
                        <View className="flex-row items-center border-b border-[#E5EDF3] bg-white px-3.5 py-3">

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
                                <Text className="text-[11px] font-semibold text-[#2F416D]">
                                    Khách hàng
                                </Text>

                                <Text className="mt-0.5 text-[13px] font-semibold text-[#334155]">
                                    {customerName}
                                </Text>

                                {booking?.customerPhone ? (
                                    <View className="mt-1 flex-row items-center">
                                        <Phone
                                            size={12}
                                            color="#587C8D"
                                        />

                                        <Text className="ml-1 text-[11px] text-[#475569]">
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

                            {/* NỘI DUNG */}
                            <View className="flex-row items-start">

                                <View className="mr-2.5 h-7 w-7 items-center justify-center rounded-lg bg-[#EDF2F7]">
                                    <MessageSquare
                                        size={17}
                                        color="#2F416D"
                                    />
                                </View>

                                <View className="flex-1">
                                    <Text className="text-[13px] font-semibold text-[#2F416D]">
                                        Nội dung khiếu nại
                                    </Text>

                                    <Text className="mt-2 text-[12px] leading-5 text-[#475569]">
                                        {complaint.description ??
                                            "Không có nội dung khiếu nại."}
                                    </Text>
                                </View>

                            </View>


                            {/* MINH CHỨNG */}
                            <View className="mt-3 border-t border-[#E5EDF3] pt-3">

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

                                    <Text className="text-[11px] font-semibold text-[#475569]">
                                        {complaint.evidences?.length ?? 0} ảnh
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
                        NHÀ CUNG CẤP
                    ===================================================== */}
                    <View className="mt-3 overflow-hidden rounded-xl border border-[#D9E6F2] bg-white">

                        {/* HEADER PROVIDER */}
                        <View className="flex-row items-center border-b border-[#E5EDF3] bg-white px-3.5 py-3">

                            <View className="h-10 w-10 items-center justify-center rounded-full bg-[#E6F0E8]">
                                <Store
                                    size={20}
                                    color="#39764A"
                                />
                            </View>

                            <View className="ml-3 flex-1">
                                <Text className="text-[11px] font-semibold text-[#2F416D]">
                                    Nhà cung cấp
                                </Text>

                                <Text className="mt-0.5 text-[13px] font-semibold text-[#334155]">
                                    Phản hồi của bạn
                                </Text>
                            </View>

                            {providerResponses.length > 0 ? (
                                <View className="rounded-full bg-[#E5F3E8] px-2.5 py-1">
                                    <Text className="text-[10px] font-semibold text-[#39764A]">
                                        Đã phản hồi
                                    </Text>
                                </View>
                            ) : null}

                        </View>


                        <View className="px-3.5 py-3">

                            {providerResponses.length > 0 ? (
                                providerResponses.map(
                                    (
                                        response: any,
                                        index: number,
                                    ) => (
                                        <View
                                            key={
                                                response.responseId ??
                                                index
                                            }
                                            className={
                                                index > 0
                                                    ? "mt-3 border-t border-[#E5EDF3] pt-3"
                                                    : ""
                                            }
                                        >

                                            {/* NỘI DUNG RESPONSE */}
                                            <View className="flex-row items-start">

                                                <View className="mr-2.5 h-7 w-7 items-center justify-center rounded-lg bg-[#EDF3EE]">
                                                    <MessageSquare
                                                        size={17}
                                                        color="#39764A"
                                                    />
                                                </View>

                                                <View className="flex-1">
                                                    <Text className="text-[13px] font-semibold text-[#2F416D]">
                                                        Nội dung phản hồi
                                                    </Text>

                                                    <Text className="mt-2 text-[12px] leading-5 text-[#475569]">
                                                        {getResponseContent(
                                                            response,
                                                        )}
                                                    </Text>
                                                </View>

                                            </View>


                                            {/* RESPONSE EVIDENCE */}
                                            <View className="mt-3 border-t border-[#E5EDF3] pt-3">

                                                <View className="mb-2 flex-row items-center justify-between">

                                                    <View className="flex-row items-center">
                                                        <ImageIcon
                                                            size={16}
                                                            color="#2F416D"
                                                        />

                                                        <Text className="ml-2 text-[13px] font-semibold text-[#2F416D]">
                                                            Minh chứng từ nhà cung cấp
                                                        </Text>
                                                    </View>

                                                    <Text className="text-[11px] font-semibold text-[#475569]">
                                                        {
                                                            getResponseEvidences(
                                                                response,
                                                            ).length
                                                        }{" "}
                                                        ảnh
                                                    </Text>

                                                </View>


                                                {getResponseEvidences(
                                                    response,
                                                ).length > 0 ? (
                                                    <EvidenceList
                                                        evidences={getResponseEvidences(
                                                            response,
                                                        )}
                                                    />
                                                ) : (
                                                    <EmptyEvidence
                                                        text="Không có hình ảnh minh chứng đính kèm."
                                                    />
                                                )}

                                            </View>

                                        </View>
                                    ),
                                )
                            ) : (
                                <View className="items-center py-3">

                                    <View className="h-9 w-9 items-center justify-center rounded-full bg-[#EDF3EE]">
                                        <MessageSquare
                                            size={20}
                                            color="#39764A"
                                        />
                                    </View>

                                    <Text className="mt-3 text-[12px] font-semibold text-[#334155]">
                                        Chưa có phản hồi
                                    </Text>

                                    <Text className="mt-1 max-w-[240px] text-center text-[11px] leading-5 text-[#475569]">
                                        Nhà cung cấp chưa gửi phản hồi
                                        cho khiếu nại này.
                                    </Text>

                                </View>
                            )}

                            {!canRespond && (
                                <View className="mt-3 rounded-xl border border-[#E5EDF3] bg-[#F8FAFC] px-3 py-2.5">
                                    <Text className="text-[11px] leading-5 text-[#475569]">
                                        {hasMyResponse
                                            ? "Bạn đã gửi phản hồi cho khiếu nại này."
                                            : "Khiếu nại đã kết thúc nên không thể gửi phản hồi."}
                                    </Text>
                                </View>
                            )}

                            {canRespond &&
                                !showResponseForm && (
                                    <Pressable
                                        onPress={() =>
                                            setShowResponseForm(true)
                                        }
                                        className="mt-3 h-11 flex-row items-center justify-center rounded-xl bg-[#2F416D] active:opacity-80"
                                    >
                                        <MessageSquare
                                            size={16}
                                            color="#FFFFFF"
                                        />

                                        <Text className="ml-2 text-[11px] font-semibold text-white">
                                            Viết phản hồi giải trình
                                        </Text>
                                    </Pressable>
                                )}

                            {canRespond &&
                                showResponseForm && (
                                    <View className="mt-3 border-t border-[#E5EDF3] pt-3">
                                        <Text className="text-[11px] font-semibold text-[#2F416D]">
                                            Nội dung phản hồi
                                        </Text>

                                        <TextInput
                                            value={responseText}
                                            onChangeText={
                                                setResponseText
                                            }
                                            multiline
                                            textAlignVertical="top"
                                            placeholder="Nhập nội dung phản hồi giải trình..."
                                            placeholderTextColor="#64748B"
                                            className="mt-2 min-h-[110px] rounded-xl border border-[#D9E6F2] bg-[#F8FAFC] px-3 py-3 text-[12px] leading-5 text-[#1E293B]"
                                        />

                                        <Pressable
                                            onPress={() =>
                                                void pickImages()
                                            }
                                            className="mt-3 flex-row items-center justify-center rounded-xl border border-[#D9E6F2] bg-white py-3"
                                        >
                                            <ImageIcon
                                                size={16}
                                                color="#2F416D"
                                            />

                                            <Text className="ml-2 text-[11px] font-semibold text-[#2F416D]">
                                                Đính kèm hình ảnh chứng cứ
                                            </Text>
                                        </Pressable>

                                        {responseImages.length > 0 && (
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
                                                {responseImages.map(
                                                    (image, index) => (
                                                        <View
                                                            key={`${image.uri}-${index}`}
                                                            className="relative overflow-hidden rounded-xl border border-[#D9E6F2]"
                                                            style={{
                                                                width: 88,
                                                                height: 76,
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

                                        <View className="mt-3 flex-row gap-2">
                                            <Pressable
                                                disabled={submitting}
                                                onPress={() =>
                                                    void handleSubmitResponse()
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

                                                        <Text className="ml-2 text-[11px] font-semibold text-white">
                                                            Gửi phản hồi
                                                        </Text>
                                                    </>
                                                )}
                                            </Pressable>

                                            <Pressable
                                                disabled={submitting}
                                                onPress={() => {
                                                    setShowResponseForm(
                                                        false,
                                                    );
                                                    setResponseText("");
                                                    setResponseImages([]);
                                                }}
                                                className="h-11 items-center justify-center rounded-xl border border-[#D9E6F2] bg-white px-5"
                                            >
                                                <Text className="text-[11px] font-semibold text-[#587C8D]">
                                                    Hủy
                                                </Text>
                                            </Pressable>
                                        </View>
                                    </View>
                                )}

                        </View>
                    </View>

                    {isOrganizationProvider && (
                        <View className="mt-3 overflow-hidden rounded-xl border border-[#D9E6F2] bg-white">

                            <View className="border-b border-[#E5EDF3] bg-white px-3.5 py-3">
                                <Text className="text-[13px] font-semibold text-[#2F416D]">
                                    Phản hồi từ nhân viên
                                </Text>

                                <Text className="mt-1 text-[10px] leading-4 text-[#587C8D]">
                                    Ý kiến thẩm định của nhân viên được phân công xử lý.
                                </Text>
                            </View>

                            <View className="px-3.5 py-3">
                                {staffResponses.length > 0 ? (
                                    staffResponses.map(
                                        (
                                            response: any,
                                            index: number,
                                        ) => (
                                            <View
                                                key={
                                                    response.responseId ??
                                                    index
                                                }
                                                className={
                                                    index > 0
                                                        ? "mt-3 border-t border-[#E5EDF3] pt-3"
                                                        : ""
                                                }
                                            >
                                                <View className="flex-row items-start">
                                                    <View className="mr-2.5 h-7 w-7 items-center justify-center rounded-lg bg-[#EDF2F7]">
                                                        <MessageSquare
                                                            size={17}
                                                            color="#2F416D"
                                                        />
                                                    </View>

                                                    <View className="flex-1">
                                                        <Text className="text-[13px] font-semibold text-[#2F416D]">
                                                            Nội dung phản hồi
                                                        </Text>

                                                        <Text className="mt-2 text-[12px] leading-5 text-[#1E293B]">
                                                            {getResponseContent(
                                                                response,
                                                            )}
                                                        </Text>
                                                    </View>
                                                </View>

                                                {getResponseEvidences(
                                                    response,
                                                ).length > 0 && (
                                                    <View className="mt-3 border-t border-[#E5EDF3] pt-3">
                                                        <View className="mb-2 flex-row items-center justify-between">
                                                            <View className="flex-row items-center">
                                                                <ImageIcon
                                                                    size={16}
                                                                    color="#2F416D"
                                                                />

                                                                <Text className="ml-2 text-[13px] font-semibold text-[#2F416D]">
                                                                    Minh chứng từ nhân viên
                                                                </Text>
                                                            </View>

                                                            <Text className="text-[11px] font-semibold text-[#587C8D]">
                                                                {
                                                                    getResponseEvidences(
                                                                        response,
                                                                    ).length
                                                                } ảnh
                                                            </Text>
                                                        </View>

                                                        <EvidenceList
                                                            evidences={getResponseEvidences(
                                                                response,
                                                            )}
                                                        />
                                                    </View>
                                                )}
                                            </View>
                                        ),
                                    )
                                ) : (
                                    <View className="items-center py-3">
                                        <MessageSquare
                                            size={22}
                                            color="#94A3B8"
                                        />

                                        <Text className="mt-3 text-[12px] font-semibold text-[#1E293B]">
                                            Chưa có phản hồi từ nhân viên
                                        </Text>

                                        <Text className="mt-1 text-center text-[11px] leading-5 text-[#587C8D]">
                                            Nhân viên được phân công chưa gửi ý kiến thẩm định.
                                        </Text>
                                    </View>
                                )}
                            </View>
                        </View>
                    )}
                    
                    {/* =====================================================
                        NOTICE
                    ===================================================== */}
                    <View className="mt-3 flex-row items-start rounded-xl border border-[#E5EDF3] bg-white px-3.5 py-3">

                        <View className="mr-3 h-8 w-8 items-center justify-center rounded-lg bg-[#EDF2F7]">
                            <ShieldCheck
                                size={16}
                                color="#2F416D"
                            />
                        </View>

                        <Text className="flex-1 text-[11px] leading-5 text-[#475569]">
                            Mọi phản hồi giải trình của nhà cung cấp
                            đều được lưu vết để đối soát khi xử lý
                            tranh chấp.
                        </Text>

                    </View>

                </ScrollView>
            </View>
        </ProviderLayout>
    );
}


/* =========================================================
   META ITEM
========================================================= */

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
        <View className={`flex-row items-start py-2.5 ${last ? "" : "border-b border-[#EDF2F5]"}`}>
            <Icon
                size={14}
                color="#587C8D"
            />

            <Text className="ml-2 w-[82px] text-[11px] text-[#475569]">
                {label}
            </Text>

            <Text className="flex-1 text-[12px] font-medium text-[#334155]">
                {value}
            </Text>
        </View>
    );
}

function getPenaltyLabel(
    value?: string | null,
) {
    switch (
        String(value ?? "")
            .trim()
            .toUpperCase()
    ) {
        case "":
            return "Không áp dụng hình phạt";

        case "WARNING":
            return "Cảnh cáo";

        case "TEMPORARY_SUSPENSION":
            return "Tạm khóa tài khoản";

        case "PERMANENT_BAN":
            return "Khóa vĩnh viễn";

        case "FINE":
            return "Phạt tiền";

        case "LIMIT_SERVICE":
            return "Hạn chế dịch vụ";

        default:
            return String(value);
    }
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
                className="text-[10px] text-[#475569]"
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


/* =========================================================
   EVIDENCE
========================================================= */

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
                                    width: 112,
                                    height: 92,
                                }}
                            >
                                <Image
                                    source={{
                                        uri,
                                    }}
                                    style={{
                                        width: "100%",
                                        height: "100%",
                                    }}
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

            <Text className="text-center text-[11px] leading-5 text-[#475569]">
                {text}
            </Text>

        </View>
    );
}


/* =========================================================
   STATUS
========================================================= */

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
        text = "text-orange-700";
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
        normalized ===
        "UNDER_REVIEW"
    ) {
        label = "Đang xem xét";
        bg = "bg-blue-50";
        text = "text-blue-700";
    }


    if (
        normalized ===
        "RESOLVED"
    ) {
        label = "Đã xử lý";
        bg = "bg-emerald-50";
        text = "text-emerald-700";
    }


    if (
        normalized ===
        "REJECTED"
    ) {
        label = "Từ chối";
        bg = "bg-red-50";
        text = "text-red-700";
    }


    if (
        normalized ===
        "CANCELLED"
    ) {
        label = "Đã huỷ";
        bg = "bg-slate-100";
        text = "text-slate-600";
    }


    if (
        normalized ===
        "CLOSED"
    ) {
        label = "Đã đóng";
        bg = "bg-emerald-50";
        text = "text-emerald-700";
    }


    return (
        <View
            className={`rounded-lg px-2.5 py-1 ${bg}`}
        >
            <Text
                className={`text-[10px] font-semibold ${text}`}
            >
                {label}
            </Text>
        </View>
    );
}


/* =========================================================
   HELPERS
========================================================= */

// Ảnh lấy theo EXPO_PUBLIC_API_URL, không gõ cứng IP.
function resolveFileUrl(
    value?: string | null,
) {
    return resolveComplaintAssetUrl(value);
}


function getComplaintTypeLabel(
    type?: string | null,
) {
    const normalized =
        String(type ?? "")
            .trim()
            .toUpperCase();

    switch (normalized) {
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
    const normalized =
        String(priority ?? "")
            .trim()
            .toUpperCase();

    switch (normalized) {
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
    response: any,
) {
    return (
        response?.message ??
        response?.content ??
        response?.response ??
        response?.description ??
        response?.responseContent ??
        "Đã gửi phản hồi."
    );
}


function getResponseEvidences(
    response: any,
): any[] {
    if (
        Array.isArray(
            response?.evidences,
        )
    ) {
        return response.evidences;
    }

    if (
        Array.isArray(
            response?.attachments,
        )
    ) {
        return response.attachments;
    }

    if (
        Array.isArray(
            response?.evidenceFiles,
        )
    ) {
        return response.evidenceFiles;
    }

    return [];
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