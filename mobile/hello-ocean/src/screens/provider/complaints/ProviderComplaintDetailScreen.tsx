import {
    ActivityIndicator,
    Alert,
    Image,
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
    ImageIcon,
    MessageSquare,
    Send,
    ShieldCheck,
    Store,
    UserRound,
    X,
} from "lucide-react-native";

import * as ImagePicker from "expo-image-picker";

import ProviderLayout from "../../../layouts/ProviderLayout";

import {
    createComplaintResponse,
    getProviderComplaints,
    uploadResponseEvidences,
    type ComplaintImageFile,
    type ProviderComplaint,
} from "../../../api/ComplaintApi";

import {
    useAuth,
} from "../../../hooks/useAuth";

import type {
    ProviderStackParamList,
} from "../../../navigation/types";


type Props =
    NativeStackScreenProps<
        ProviderStackParamList,
        "ProviderComplaintDetail"
    >;


const API_ORIGIN = (
    process.env.EXPO_PUBLIC_API_URL ??
    "http://192.168.1.7:8080"
).replace(/\/$/, "");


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
                <View className="flex-row items-center bg-primary px-4 py-3">
                    <Pressable
                        onPress={() => navigation.goBack()}
                        className="h-10 w-10 items-center justify-center rounded-xl bg-white/10 active:bg-white/20"
                    >
                        <ArrowLeft
                            size={21}
                            color="#FFFFFF"
                        />
                    </Pressable>

                    <Text className="ml-3 text-[17px] font-black text-white">
                        Chi tiết khiếu nại
                    </Text>
                </View>

                <View className="flex-1 items-center justify-center bg-[#F5EFEB]">
                    <ActivityIndicator
                        size="large"
                        color="#2F416D"
                    />

                    <Text className="mt-3 text-[13px] text-text-secondary">
                        Đang tải chi tiết khiếu nại...
                    </Text>
                </View>
            </ProviderLayout>
        );
    }


    if (!complaint) {
        return (
            <ProviderLayout>
                <View className="flex-row items-center bg-primary px-4 py-3">
                    <Pressable
                        onPress={() => navigation.goBack()}
                        className="h-10 w-10 items-center justify-center rounded-xl bg-white/10 active:bg-white/20"
                    >
                        <ArrowLeft
                            size={21}
                            color="#FFFFFF"
                        />
                    </Pressable>

                    <Text className="ml-3 text-[17px] font-black text-white">
                        Chi tiết khiếu nại
                    </Text>
                </View>

                <View className="flex-1 items-center justify-center bg-[#F5EFEB] px-5">
                    <Text className="text-center text-[14px] font-semibold text-red-500">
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

        const canRespond =
            normalizedStatus !== "CANCELLED" &&
            normalizedStatus !== "RESOLVED" &&
            !hasMyResponse;

    return (
        <ProviderLayout>
            {/* HEADER */}
            <View className="flex-row items-center bg-primary px-4 py-3">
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
                        className="mt-0.5 text-[17px] font-black text-white"
                    >
                        {complaint.title ??
                            `Khiếu nại #${complaint.complaintId}`}
                    </Text>
                </View>

                <StatusBadge
                    status={complaint.status}
                />
            </View>

            <View className="flex-1 bg-[#F5EFEB]">
                <ScrollView
                    showsVerticalScrollIndicator={false}
                    contentContainerStyle={{
                        paddingHorizontal: 18,
                        paddingTop: 18,
                        paddingBottom: 40,
                    }}
                >

                    {/* =====================================================
                        THÔNG TIN CHUNG
                    ===================================================== */}
                    <View className="overflow-hidden rounded-2xl border border-[#D7E0E8] bg-white">

                        {/* HEADER */}
                        <View className="border-b border-border bg-[#F8FAFC] px-4 py-3.5">
                            <View className="flex-row items-center justify-between">

                                <View className="flex-1 pr-3">
                                    <Text className="text-[13px] font-bold text-primary">
                                        Khiếu nại #{complaint.complaintId}
                                    </Text>

                                    <View className="mt-1.5 flex-row items-center">
                                        <CalendarDays
                                            size={14}
                                            color="#587C8D"
                                        />

                                        <Text className="ml-1.5 text-[11px] text-text-secondary">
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
                        <View className="px-4 py-4">

                            <Text className="text-[17px] font-bold leading-6 text-text">
                                {complaint.title ??
                                    "Khiếu nại không có tiêu đề"}
                            </Text>


                            {/* META */}
                            <View className="mt-4 flex-row rounded-xl bg-[#F4F7FA] px-3 py-3.5">

                                <MetaItem
                                    label="Phân loại"
                                    value={getComplaintTypeLabel(
                                        complaint.complaintType,
                                    )}
                                />

                                <View className="mx-2.5 w-px bg-[#D7E0E8]" />

                                <MetaItem
                                    label="Mức độ"
                                    value={getPriorityLabel(
                                        complaint.priority,
                                    )}
                                    valueClassName="text-orange-600"
                                />

                                <View className="mx-2.5 w-px bg-[#D7E0E8]" />

                                <MetaItem
                                    label="Đơn hàng"
                                    value={`#${complaint.bookingId}`}
                                />

                            </View>

                        </View>
                    </View>


                    {/* =====================================================
                        KHÁCH HÀNG
                    ===================================================== */}
                    <View className="mt-4 overflow-hidden rounded-2xl border border-[#D7E0E8] bg-white">

                        {/* HEADER CUSTOMER */}
                        <View className="flex-row items-center border-b border-border bg-[#F3F7FC] px-4 py-3.5">

                            {complaint.customerAvatarUrl ? (
                                <Image
                                    source={{
                                        uri: resolveFileUrl(
                                            complaint.customerAvatarUrl,
                                        ),
                                    }}
                                    className="h-11 w-11 rounded-full bg-[#E9EFF5]"
                                    resizeMode="cover"
                                />
                            ) : (
                                <View className="h-11 w-11 items-center justify-center rounded-full bg-[#E7EEF8]">
                                    <UserRound
                                        size={21}
                                        color="#2F416D"
                                    />
                                </View>
                            )}

                            <View className="ml-3 flex-1">
                                <Text className="text-[11px] font-semibold text-primary">
                                    Khách hàng
                                </Text>

                                <Text className="mt-0.5 text-[14px] font-bold text-text">
                                    {complaint.customerName ??
                                        "Không xác định"}
                                </Text>
                            </View>

                            <View className="rounded-full bg-[#E7EEF8] px-2.5 py-1">
                                <Text className="text-[10px] font-semibold text-primary">
                                    Người khiếu nại
                                </Text>
                            </View>

                        </View>


                        <View className="px-4 py-4">

                            {/* NỘI DUNG */}
                            <View className="flex-row items-start">

                                <View className="mr-3 h-9 w-9 items-center justify-center rounded-xl bg-[#EDF2F7]">
                                    <MessageSquare
                                        size={17}
                                        color="#2F416D"
                                    />
                                </View>

                                <View className="flex-1">
                                    <Text className="text-[12px] font-bold text-primary">
                                        Nội dung khiếu nại
                                    </Text>

                                    <Text className="mt-2 text-[13px] leading-6 text-text">
                                        {complaint.description ??
                                            "Không có nội dung khiếu nại."}
                                    </Text>
                                </View>

                            </View>


                            {/* MINH CHỨNG */}
                            <View className="mt-4 border-t border-border pt-4">

                                <View className="mb-3 flex-row items-center justify-between">

                                    <View className="flex-row items-center">
                                        <ImageIcon
                                            size={16}
                                            color="#2F416D"
                                        />

                                        <Text className="ml-2 text-[12px] font-bold text-primary">
                                            Minh chứng từ khách hàng
                                        </Text>
                                    </View>

                                    <Text className="text-[11px] font-semibold text-text-secondary">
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
                    <View className="mt-4 overflow-hidden rounded-2xl border border-[#D7E0E8] bg-white">

                        {/* HEADER PROVIDER */}
                        <View className="flex-row items-center border-b border-border bg-[#F4F8F4] px-4 py-3.5">

                            <View className="h-11 w-11 items-center justify-center rounded-full bg-[#E6F0E8]">
                                <Store
                                    size={20}
                                    color="#39764A"
                                />
                            </View>

                            <View className="ml-3 flex-1">
                                <Text className="text-[11px] font-semibold text-primary">
                                    Nhà cung cấp
                                </Text>

                                <Text className="mt-0.5 text-[14px] font-bold text-text">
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


                        <View className="px-4 py-4">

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
                                                    ? "mt-5 border-t border-border pt-5"
                                                    : ""
                                            }
                                        >

                                            {/* NỘI DUNG RESPONSE */}
                                            <View className="flex-row items-start">

                                                <View className="mr-3 h-9 w-9 items-center justify-center rounded-xl bg-[#EDF3EE]">
                                                    <MessageSquare
                                                        size={17}
                                                        color="#39764A"
                                                    />
                                                </View>

                                                <View className="flex-1">
                                                    <Text className="text-[12px] font-bold text-primary">
                                                        Nội dung phản hồi
                                                    </Text>

                                                    <Text className="mt-2 text-[13px] leading-6 text-text">
                                                        {getResponseContent(
                                                            response,
                                                        )}
                                                    </Text>
                                                </View>

                                            </View>


                                            {/* RESPONSE EVIDENCE */}
                                            <View className="mt-4 border-t border-border pt-4">

                                                <View className="mb-3 flex-row items-center justify-between">

                                                    <View className="flex-row items-center">
                                                        <ImageIcon
                                                            size={16}
                                                            color="#2F416D"
                                                        />

                                                        <Text className="ml-2 text-[12px] font-bold text-primary">
                                                            Minh chứng từ nhà cung cấp
                                                        </Text>
                                                    </View>

                                                    <Text className="text-[11px] font-semibold text-text-secondary">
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
                                <View className="items-center py-6">

                                    <View className="h-12 w-12 items-center justify-center rounded-full bg-[#EDF3EE]">
                                        <MessageSquare
                                            size={20}
                                            color="#39764A"
                                        />
                                    </View>

                                    <Text className="mt-3 text-[13px] font-semibold text-text">
                                        Chưa có phản hồi
                                    </Text>

                                    <Text className="mt-1 max-w-[240px] text-center text-[11px] leading-5 text-text-secondary">
                                        Nhà cung cấp chưa gửi phản hồi
                                        cho khiếu nại này.
                                    </Text>

                                </View>
                            )}

                            {canRespond &&
                                !showResponseForm && (
                                    <Pressable
                                        onPress={() =>
                                            setShowResponseForm(true)
                                        }
                                        className="mt-4 h-11 flex-row items-center justify-center rounded-xl bg-[#2F416D] active:opacity-80"
                                    >
                                        <MessageSquare
                                            size={16}
                                            color="#FFFFFF"
                                        />

                                        <Text className="ml-2 text-[11px] font-bold text-white">
                                            Viết phản hồi giải trình
                                        </Text>
                                    </Pressable>
                                )}

                            {canRespond &&
                                showResponseForm && (
                                    <View className="mt-4 border-t border-[#E7EDF2] pt-4">
                                        <Text className="text-[11px] font-bold text-[#2F416D]">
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
                                            placeholderTextColor="#94A3B8"
                                            className="mt-2 min-h-[110px] rounded-xl border border-[#D7E0E8] bg-[#F8FAFC] px-3 py-3 text-[12px] leading-5 text-[#1E293B]"
                                        />

                                        <Pressable
                                            onPress={() =>
                                                void pickImages()
                                            }
                                            className="mt-3 flex-row items-center justify-center rounded-xl border border-[#D7E0E8] bg-white py-3"
                                        >
                                            <ImageIcon
                                                size={16}
                                                color="#2F416D"
                                            />

                                            <Text className="ml-2 text-[11px] font-bold text-[#2F416D]">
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
                                                            className="relative overflow-hidden rounded-xl border border-[#D7E0E8]"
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

                                                        <Text className="ml-2 text-[11px] font-bold text-white">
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
                                                className="h-11 items-center justify-center rounded-xl border border-[#D7E0E8] bg-white px-5"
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

                    {isOrganizationProvider && (
                        <View className="mt-4 overflow-hidden rounded-2xl border border-[#D7E0E8] bg-white">

                            <View className="border-b border-[#E7EDF2] bg-[#F3F6FA] px-4 py-3.5">
                                <Text className="text-[14px] font-bold text-[#2F416D]">
                                    Phản hồi từ nhân viên
                                </Text>

                                <Text className="mt-1 text-[10px] leading-4 text-[#587C8D]">
                                    Ý kiến thẩm định của nhân viên được phân công xử lý.
                                </Text>
                            </View>

                            <View className="px-4 py-4">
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
                                                        ? "mt-5 border-t border-[#E7EDF2] pt-5"
                                                        : ""
                                                }
                                            >
                                                <View className="flex-row items-start">
                                                    <View className="mr-3 h-9 w-9 items-center justify-center rounded-xl bg-[#EDF2F7]">
                                                        <MessageSquare
                                                            size={17}
                                                            color="#2F416D"
                                                        />
                                                    </View>

                                                    <View className="flex-1">
                                                        <Text className="text-[12px] font-bold text-[#2F416D]">
                                                            Nội dung phản hồi
                                                        </Text>

                                                        <Text className="mt-2 text-[13px] leading-6 text-[#1E293B]">
                                                            {getResponseContent(
                                                                response,
                                                            )}
                                                        </Text>
                                                    </View>
                                                </View>

                                                {getResponseEvidences(
                                                    response,
                                                ).length > 0 && (
                                                    <View className="mt-4 border-t border-[#E7EDF2] pt-4">
                                                        <View className="mb-3 flex-row items-center justify-between">
                                                            <View className="flex-row items-center">
                                                                <ImageIcon
                                                                    size={16}
                                                                    color="#2F416D"
                                                                />

                                                                <Text className="ml-2 text-[12px] font-bold text-[#2F416D]">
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
                                    <View className="items-center py-6">
                                        <MessageSquare
                                            size={22}
                                            color="#94A3B8"
                                        />

                                        <Text className="mt-3 text-[13px] font-semibold text-[#1E293B]">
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
                    <View className="mt-4 flex-row items-start rounded-xl border border-border bg-white px-4 py-3.5">

                        <View className="mr-3 h-8 w-8 items-center justify-center rounded-lg bg-[#EDF2F7]">
                            <ShieldCheck
                                size={16}
                                color="#2F416D"
                            />
                        </View>

                        <Text className="flex-1 text-[11px] leading-5 text-text-secondary">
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

function MetaItem({
    label,
    value,
    valueClassName = "text-primary",
}: {
    label: string;
    value: string;
    valueClassName?: string;
}) {
    return (
        <View className="flex-1">

            <Text
                numberOfLines={1}
                className="text-[10px] text-text-secondary"
            >
                {label}
            </Text>

            <Text
                numberOfLines={1}
                className={`mt-1 text-[11px] font-bold ${valueClassName}`}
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
    return (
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

                    return (
                        <View
                            key={
                                evidence.evidenceId ??
                                index
                            }
                            className="overflow-hidden rounded-xl border border-[#D7E0E8] bg-[#F5F7F9]"
                            style={{
                                width: 150,
                                height: 120,
                            }}
                        >
                            <Image
                                source={{
                                    uri: resolveFileUrl(
                                        fileUrl,
                                    ),
                                }}
                                style={{
                                    width: "100%",
                                    height: "100%",
                                }}
                                resizeMode="cover"
                            />
                        </View>
                    );
                },
            )}
        </ScrollView>
    );
}


function EmptyEvidence({
    text,
}: {
    text: string;
}) {
    return (
        <View className="rounded-xl border border-dashed border-[#D7E0E8] bg-[#F8FAFC] px-4 py-4">

            <Text className="text-center text-[11px] leading-5 text-text-secondary">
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
        text = "text-orange-600";
    }


    if (
        normalized ===
        "UNDER_REVIEW"
    ) {
        label = "Đang xem xét";
        bg = "bg-blue-50";
        text = "text-blue-600";
    }


    if (
        normalized ===
        "RESOLVED"
    ) {
        label = "Đã xử lý";
        bg = "bg-emerald-50";
        text = "text-emerald-600";
    }


    if (
        normalized ===
        "REJECTED"
    ) {
        label = "Từ chối";
        bg = "bg-red-50";
        text = "text-red-500";
    }


    if (
        normalized ===
        "CANCELLED"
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


/* =========================================================
   HELPERS
========================================================= */

function resolveFileUrl(
    value?: string | null,
) {
    if (!value) {
        return "";
    }

    if (
        value.startsWith("http://") ||
        value.startsWith("https://")
    ) {
        return value;
    }

    return `${API_ORIGIN}${
        value.startsWith("/")
            ? ""
            : "/"
    }${value}`;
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
        new Date(value);

    if (
        Number.isNaN(
            date.getTime(),
        )
    ) {
        return "Chưa có";
    }

    return date.toLocaleString(
        "vi-VN",
        {
            hour: "2-digit",
            minute: "2-digit",
            day: "2-digit",
            month: "2-digit",
            year: "numeric",
        },
    );
}