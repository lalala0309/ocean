import {
    ActivityIndicator,
    Alert,
    Image,
    KeyboardAvoidingView,
    Platform,
    Pressable,
    ScrollView,
    Text,
    TextInput,
    View,
} from "react-native";

import {
    useMemo,
    useState,
} from "react";

import * as ImagePicker from "expo-image-picker";

import type {
    NativeStackScreenProps,
} from "@react-navigation/native-stack";

import {
    CalendarDays,
    ImageIcon,
    MessageSquare,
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
    uploadResponseEvidences,
    type ComplaintResponse,
    type StaffComplaint,
} from "../../../api/ComplaintApi";

import type {
    StaffStackParamList,
} from "../../../navigation/types";

type Props =
    NativeStackScreenProps<
        StaffStackParamList,
        "StaffComplaintDetail"
    >;

const API_ORIGIN =
    (
        process.env.EXPO_PUBLIC_API_URL ??
        "http://192.168.1.7:8080"
    ).replace(/\/$/, "");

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

    const canRespond =
        complaint &&
        complaint.status !== "RESOLVED" &&
        complaint.status !== "CANCELLED" &&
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
            >
                <StaffHeader />

                <View className="flex-1 items-center justify-center px-5">
                    <Text className="text-[14px] font-semibold text-red-500">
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
                    showsVerticalScrollIndicator={false}
                    keyboardShouldPersistTaps="handled"
                    contentContainerStyle={{
                        paddingHorizontal: 18,
                        paddingTop: 18,
                        paddingBottom: 50,
                    }}
                >
                    {/* =====================================================
                    * GENERAL INFO
                    * =================================================== */}
                    <View className="overflow-hidden rounded-2xl border border-[#D7E0E8] bg-white">
                        <View className="border-b border-[#E7EDF2] bg-[#F8FAFC] px-4 py-3.5">
                            <View className="flex-row items-center justify-between">
                                <View className="flex-1 pr-3">
                                    <Text className="text-[13px] font-bold text-[#2F416D]">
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

                        <View className="px-4 py-4">
                            <Text className="text-[17px] font-bold leading-6 text-[#1E293B]">
                                {complaint.title ??
                                    "Khiếu nại không có tiêu đề"}
                            </Text>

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
                    * CUSTOMER
                    * =================================================== */}
                    <View className="mt-4 overflow-hidden rounded-2xl border border-[#D7E0E8] bg-white">
                        <View className="flex-row items-center border-b border-[#E7EDF2] bg-[#F3F7FC] px-4 py-3.5">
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
                                <Text className="text-[11px] font-semibold text-[#587C8D]">
                                    Khách hàng
                                </Text>

                                <Text className="mt-0.5 text-[14px] font-bold text-[#1E293B]">
                                    {complaint.customerName ??
                                        "Không xác định"}
                                </Text>
                            </View>

                            <View className="rounded-full bg-[#E7EEF8] px-2.5 py-1">
                                <Text className="text-[10px] font-semibold text-[#2F416D]">
                                    Người khiếu nại
                                </Text>
                            </View>
                        </View>

                        <View className="px-4 py-4">
                            <View className="flex-row items-start">
                                <View className="mr-3 h-9 w-9 items-center justify-center rounded-xl bg-[#EDF2F7]">
                                    <MessageSquare
                                        size={17}
                                        color="#2F416D"
                                    />
                                </View>

                                <View className="flex-1">
                                    <Text className="text-[12px] font-bold text-[#2F416D]">
                                        Nội dung khiếu nại
                                    </Text>

                                    <Text className="mt-2 text-[13px] leading-6 text-[#1E293B]">
                                        {complaint.description ??
                                            "Không có nội dung khiếu nại."}
                                    </Text>
                                </View>
                            </View>

                            <View className="mt-4 border-t border-[#E7EDF2] pt-4">
                                <View className="mb-3 flex-row items-center justify-between">
                                    <View className="flex-row items-center">
                                        <ImageIcon
                                            size={16}
                                            color="#2F416D"
                                        />

                                        <Text className="ml-2 text-[12px] font-bold text-[#2F416D]">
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
                    <View className="mt-4 overflow-hidden rounded-2xl border border-[#D7E0E8] bg-white">
                        <View className="flex-row items-center border-b border-[#E7EDF2] bg-[#F4F8F4] px-4 py-3.5">
                            <View className="h-11 w-11 items-center justify-center rounded-full bg-[#E6F0E8]">
                                <Store
                                    size={20}
                                    color="#39764A"
                                />
                            </View>

                            <View className="ml-3 flex-1">
                                <Text className="text-[11px] font-semibold text-[#587C8D]">
                                    Nhà cung cấp
                                </Text>

                                <Text className="mt-0.5 text-[14px] font-bold text-[#1E293B]">
                                    Phản hồi từ nhà cung cấp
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

                        <View className="px-4 py-4">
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
                    <View className="mt-4 overflow-hidden rounded-2xl border border-[#D7E0E8] bg-white">
                        <View className="border-b border-[#E7EDF2] bg-[#F3F6FA] px-4 py-3.5">
                            <Text className="text-[14px] font-bold text-[#2F416D]">
                                Phản hồi của nhân viên
                            </Text>

                            <Text className="mt-1 text-[10px] leading-4 text-[#587C8D]">
                                Ghi nhận ý kiến thẩm định và bằng chứng liên quan.
                            </Text>
                        </View>

                        <View className="px-4 py-4">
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
                                        className="mt-4 h-11 flex-row items-center justify-center rounded-xl bg-[#2F416D] active:opacity-80"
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
                                    <View className="mt-4 border-t border-[#E7EDF2] pt-4">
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
                                            className="min-h-[110px] rounded-xl border border-[#D7E0E8] bg-[#F8FAFC] px-3 py-3 text-[12px] leading-5 text-[#1E293B]"
                                        />

                                        <Pressable
                                            onPress={() =>
                                                void pickImages()
                                            }
                                            className="mt-3 flex-row items-center justify-center rounded-xl border border-[#D7E0E8] bg-white py-3 active:bg-slate-50"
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

                    {/* =====================================================
                    * ADMIN NOTE
                    * =================================================== */}
                    {complaint.adminNote ? (
                        <View className="mt-4 rounded-2xl border border-[#D7E0E8] bg-white px-4 py-4">
                            <View className="flex-row items-start">
                                <View className="mr-3 h-9 w-9 items-center justify-center rounded-xl bg-[#EDF2F7]">
                                    <ShieldCheck
                                        size={17}
                                        color="#2F416D"
                                    />
                                </View>

                                <View className="flex-1">
                                    <Text className="text-[12px] font-bold text-[#2F416D]">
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
                numberOfLines={1}
                className={`mt-1 text-[11px] font-bold ${valueClassName}`}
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

            {evidences.length >
            0 ? (
                <View className="mt-4 border-t border-[#E7EDF2] pt-4">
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
                                className="h-full w-full"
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
        <View className="items-center rounded-xl border border-dashed border-[#D7E0E8] bg-[#F8FAFC] px-4 py-5">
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

function resolveFileUrl(
    value?: string | null,
) {
    if (!value) {
        return "";
    }

    if (
        value.startsWith(
            "http://",
        ) ||
        value.startsWith(
            "https://",
        ) ||
        value.startsWith(
            "file://",
        ) ||
        value.startsWith(
            "content://",
        )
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