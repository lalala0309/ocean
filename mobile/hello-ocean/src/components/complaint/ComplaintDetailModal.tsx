import {
    AlertCircle,
    Calendar,
    FileText,
    Image as ImageIcon,
    MessageSquare,
    ShieldAlert,
    X,
} from "lucide-react-native";

import {
    useEffect,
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
    View,
} from "react-native";

import {
    cancelComplaint,
    getComplaintDetail,
} from "../../api/ComplaintApi";

const API_URL =
    process.env.EXPO_PUBLIC_API_URL ??
    "http://192.168.1.10:8080";

const complaintTypeLabels:
    Record<
        string,
        string
    > = {
    BAD_SERVICE:
        "Dịch vụ kém",

    NO_SHOW:
        "Provider không đến",

    OVERCHARGE:
        "Thu phí quá mức",

    FRAUD:
        "Gian lận",

    HARASSMENT:
        "Quấy rối",

    SCAM:
        "Lừa đảo",

    OTHER:
        "Khác",
};

const priorityLabels:
    Record<
        string,
        string
    > = {
    LOW:
        "Thấp",

    MEDIUM:
        "Trung bình",

    HIGH:
        "Cao",

    URGENT:
        "Khẩn cấp",
};

const statusLabels:
    Record<
        string,
        string
    > = {
    PENDING:
        "Chờ xử lý",

    UNDER_REVIEW:
        "Đang xem xét",

    RESOLVED:
        "Đã giải quyết",

    REJECTED:
        "Từ chối",

    CANCELLED:
        "Đã hủy",
};

const responderRoleLabels:
    Record<
        string,
        string
    > = {
    SERVICE_PROVIDER_INDIVIDUAL:
        "Nhà cung cấp cá nhân",

    SERVICE_PROVIDER_ORGANIZATION:
        "Cửa hàng",

    STAFF:
        "Nhân viên",

    ADMIN:
        "Quản trị viên",
};

type Props = {
    complaintId:
        | number
        | null;

    onClose:
        () => void;
};

export default function ComplaintDetailModal({
    complaintId,
    onClose,
}: Props) {
    const [
        loading,
        setLoading,
    ] =
        useState(true);

    const [
        complaint,
        setComplaint,
    ] =
        useState<any>(
            null,
        );

    const [
        cancelling,
        setCancelling,
    ] =
        useState(false);

    const [
        previewImage,
        setPreviewImage,
    ] =
        useState<
            string | null
        >(null);

    useEffect(() => {
        if (
            !complaintId
        ) {
            return;
        }

        void loadComplaint();
    }, [
        complaintId,
    ]);

    const loadComplaint =
        async () => {
            if (
                !complaintId
            ) {
                return;
            }

            try {
                setLoading(
                    true,
                );

                const response =
                    await getComplaintDetail(
                        complaintId,
                    );

                setComplaint(
                    response.data,
                );
            } catch (
                error
            ) {
                console.error(
                    "Load complaint error:",
                    error,
                );

                Alert.alert(
                    "Lỗi",
                    "Không thể tải chi tiết khiếu nại.",
                );
            } finally {
                setLoading(
                    false,
                );
            }
        };

    const confirmCancel =
        () => {
            Alert.alert(
                "Hủy khiếu nại",
                "Bạn có chắc chắn muốn hủy khiếu nại này không?",
                [
                    {
                        text:
                            "Không",

                        style:
                            "cancel",
                    },

                    {
                        text:
                            "Hủy khiếu nại",

                        style:
                            "destructive",

                        onPress:
                            () => {
                                void handleCancelComplaint();
                            },
                    },
                ],
            );
        };

    const handleCancelComplaint =
        async () => {
            if (
                !complaint
            ) {
                return;
            }

            try {
                setCancelling(
                    true,
                );

                await cancelComplaint(
                    Number(
                        complaint
                            .complaintId,
                    ),
                );

                Alert.alert(
                    "Thành công",
                    "Hủy khiếu nại thành công",
                );

                await loadComplaint();
            } catch (
                error: any
            ) {
                console.error(
                    "Cancel complaint error:",
                    error,
                );

                Alert.alert(
                    "Lỗi",
                    error
                        ?.response
                        ?.data
                        ?.message ||
                        "Hủy khiếu nại thất bại",
                );
            } finally {
                setCancelling(
                    false,
                );
            }
        };

    const resolveImageUrl =
        (
            path?: string,
        ) => {
            if (
                !path
            ) {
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

            return `${API_URL}${
                path.startsWith(
                    "/",
                )
                    ? ""
                    : "/"
            }${path}`;
        };

    if (
        !complaintId
    ) {
        return null;
    }

    return (
        <>
            <Modal
                visible
                transparent
                animationType="slide"
                onRequestClose={
                    onClose
                }
            >
                <View className="flex-1 justify-end bg-black/40">
                    <View className="max-h-[92%] overflow-hidden rounded-t-[28px] bg-white">
                        <View className="items-center pt-2">
                            <View className="h-1 w-10 rounded-full bg-slate-300" />
                        </View>

                        <View className="flex-row items-center border-b border-slate-100 px-4 pb-3 pt-3">
                            <View className="flex-1">
                                <Text className="text-[15px] font-black uppercase text-[#172033]">
                                    Chi tiết khiếu nại
                                </Text>

                                <Text className="mt-1 text-[10px] text-[#64748B]">
                                    Mã #{complaintId}
                                    {complaint?.bookingId
                                        ? ` • Đơn #${complaint.bookingId}`
                                        : ""}
                                </Text>
                            </View>

                            <Pressable
                                onPress={
                                    onClose
                                }
                                className="h-9 w-9 items-center justify-center rounded-full bg-slate-100"
                            >
                                <X
                                    size={18}
                                    color="#64748B"
                                />
                            </Pressable>
                        </View>

                        {loading ? (
                            <View className="min-h-[400px] items-center justify-center">
                                <ActivityIndicator
                                    size="large"
                                    color="#2F416D"
                                />

                                <Text className="mt-3 text-xs text-[#64748B]">
                                    Đang tải dữ liệu khiếu nại...
                                </Text>
                            </View>
                        ) : (
                            <ScrollView
                                showsVerticalScrollIndicator={
                                    false
                                }
                                contentContainerStyle={{
                                    padding:
                                        16,

                                    paddingBottom:
                                        30,
                                }}
                            >
                                <View className="flex-row rounded-2xl border border-sky-100 bg-sky-50 p-3">
                                    <AlertCircle
                                        size={17}
                                        color="#0284C7"
                                    />

                                    <Text className="ml-2 flex-1 text-[10px] leading-5 text-sky-800">
                                        Khiếu nại đang ở trạng thái{" "}
                                        <Text className="font-black">
                                            {statusLabels[
                                                complaint
                                                    ?.status
                                            ] ||
                                                complaint
                                                    ?.status ||
                                                "-"}
                                        </Text>
                                        . Hệ thống sẽ kiểm tra nội dung và minh chứng liên quan.
                                    </Text>
                                </View>

                                <View className="mt-4 flex-row">
                                    <View className="mr-2 flex-1">
                                        <ReadonlyField
                                            label="Loại khiếu nại"
                                            icon={
                                                <ShieldAlert
                                                    size={14}
                                                    color="#587C8D"
                                                />
                                            }
                                            value={
                                                complaintTypeLabels[
                                                    complaint
                                                        ?.complaintType
                                                ] ||
                                                complaint
                                                    ?.complaintType ||
                                                "-"
                                            }
                                        />
                                    </View>

                                    <View className="flex-1">
                                        <ReadonlyField
                                            label="Mức độ ưu tiên"
                                            icon={
                                                <AlertCircle
                                                    size={14}
                                                    color="#587C8D"
                                                />
                                            }
                                            value={
                                                priorityLabels[
                                                    complaint
                                                        ?.priority
                                                ] ||
                                                complaint
                                                    ?.priority ||
                                                "-"
                                            }
                                        />
                                    </View>
                                </View>

                                <ReadonlyField
                                    label="Trạng thái"
                                    value={
                                        statusLabels[
                                            complaint
                                                ?.status
                                        ] ||
                                        complaint
                                            ?.status ||
                                        "-"
                                    }
                                />

                                <ReadonlyField
                                    label="Ngày tạo"
                                    icon={
                                        <Calendar
                                            size={14}
                                            color="#587C8D"
                                        />
                                    }
                                    value={
                                        complaint
                                            ?.createdAt
                                            ? new Date(
                                                  complaint
                                                      .createdAt,
                                              ).toLocaleString(
                                                  "vi-VN",
                                              )
                                            : "-"
                                    }
                                />

                                <ReadonlyField
                                    label="Tiêu đề"
                                    icon={
                                        <FileText
                                            size={14}
                                            color="#587C8D"
                                        />
                                    }
                                    value={
                                        complaint
                                            ?.title ||
                                        "-"
                                    }
                                />

                                <Text className="mb-2 mt-4 text-[11px] font-bold text-[#64748B]">
                                    Nội dung khiếu nại
                                </Text>

                                <View className="rounded-xl border border-slate-200 bg-slate-50 p-3">
                                    <Text className="text-xs leading-5 text-[#172033]">
                                        {complaint
                                            ?.description ||
                                            "-"}
                                    </Text>
                                </View>

                                <View className="mb-2 mt-4 flex-row items-center">
                                    <ImageIcon
                                        size={15}
                                        color="#587C8D"
                                    />

                                    <Text className="ml-1.5 text-[11px] font-bold text-[#64748B]">
                                        Minh chứng (
                                        {complaint
                                            ?.evidences
                                            ?.length ||
                                            0}
                                        )
                                    </Text>
                                </View>

                                {complaint
                                    ?.evidences
                                    ?.length >
                                0 ? (
                                    <View className="flex-row flex-wrap">
                                        {complaint.evidences.map(
                                            (
                                                evidence:
                                                    any,
                                                index:
                                                    number,
                                            ) => {
                                                const url =
                                                    resolveImageUrl(
                                                        evidence.fileUrl,
                                                    );

                                                return (
                                                    <Pressable
                                                        key={
                                                            evidence.evidenceId ??
                                                            index
                                                        }
                                                        onPress={() =>
                                                            setPreviewImage(
                                                                url,
                                                            )
                                                        }
                                                        className="mb-3 mr-3 h-24 w-24 overflow-hidden rounded-xl border border-slate-200"
                                                    >
                                                        <Image
                                                            source={{
                                                                uri:
                                                                    url,
                                                            }}
                                                            className="h-full w-full"
                                                            resizeMode="cover"
                                                        />
                                                    </Pressable>
                                                );
                                            },
                                        )}
                                    </View>
                                ) : (
                                    <View className="items-center rounded-xl border border-dashed border-slate-200 bg-slate-50 p-5">
                                        <ImageIcon
                                            size={20}
                                            color="#94A3B8"
                                        />

                                        <Text className="mt-2 text-[10px] text-slate-400">
                                            Chưa có ảnh minh chứng
                                        </Text>
                                    </View>
                                )}

                                <View className="mb-2 mt-4 flex-row items-center">
                                    <MessageSquare
                                        size={15}
                                        color="#587C8D"
                                    />

                                    <Text className="ml-1.5 text-[11px] font-bold text-[#64748B]">
                                        Phản hồi (
                                        {complaint
                                            ?.responses
                                            ?.length ||
                                            0}
                                        )
                                    </Text>
                                </View>

                                {complaint
                                    ?.responses
                                    ?.length >
                                0 ? (
                                    complaint.responses.map(
                                        (
                                            response:
                                                any,
                                        ) => (
                                            <View
                                                key={
                                                    response.responseId
                                                }
                                                className="mb-3 rounded-xl border border-slate-100 bg-slate-50 p-3"
                                            >
                                                <View className="flex-row justify-between">
                                                    <Text className="flex-1 text-[10px] font-black text-[#2F416D]">
                                                        {responderRoleLabels[
                                                            response
                                                                .responderRole
                                                        ] ||
                                                            response
                                                                .responderRole ||
                                                            "Người phản hồi"}
                                                    </Text>

                                                    <Text className="ml-2 text-[9px] text-slate-400">
                                                        {response
                                                            .createdAt
                                                            ? new Date(
                                                                  response.createdAt,
                                                              ).toLocaleString(
                                                                  "vi-VN",
                                                              )
                                                            : "-"}
                                                    </Text>
                                                </View>

                                                <Text className="mt-2 text-[11px] leading-5 text-[#64748B]">
                                                    {response
                                                        .message ||
                                                        "-"}
                                                </Text>
                                            </View>
                                        ),
                                    )
                                ) : (
                                    <View className="items-center rounded-xl border border-dashed border-slate-200 p-5">
                                        <Text className="text-[10px] text-slate-400">
                                            Chưa có phản hồi
                                        </Text>
                                    </View>
                                )}

                                {complaint
                                    ?.status ===
                                    "PENDING" && (
                                    <Pressable
                                        onPress={
                                            confirmCancel
                                        }
                                        disabled={
                                            cancelling
                                        }
                                        className="mt-5 h-12 flex-row items-center justify-center rounded-xl border border-red-200 bg-red-50"
                                    >
                                        {cancelling && (
                                            <ActivityIndicator
                                                size="small"
                                                color="#DC2626"
                                            />
                                        )}

                                        <Text className="ml-2 text-xs font-bold text-red-600">
                                            {cancelling
                                                ? "Đang hủy..."
                                                : "Hủy khiếu nại"}
                                        </Text>
                                    </Pressable>
                                )}

                                <Pressable
                                    onPress={
                                        onClose
                                    }
                                    className="mt-3 h-12 items-center justify-center rounded-xl bg-[#2F416D]"
                                >
                                    <Text className="text-xs font-bold text-white">
                                        Đóng
                                    </Text>
                                </Pressable>
                            </ScrollView>
                        )}
                    </View>
                </View>
            </Modal>

            <Modal
                visible={
                    Boolean(
                        previewImage,
                    )
                }
                transparent
                animationType="fade"
                onRequestClose={() =>
                    setPreviewImage(
                        null,
                    )
                }
            >
                <View className="flex-1 items-center justify-center bg-black/90 px-4">
                    <Pressable
                        onPress={() =>
                            setPreviewImage(
                                null,
                            )
                        }
                        className="absolute right-5 top-14 z-10 h-10 w-10 items-center justify-center rounded-full bg-white/20"
                    >
                        <X
                            size={22}
                            color="#FFFFFF"
                        />
                    </Pressable>

                    {!!previewImage && (
                        <Image
                            source={{
                                uri:
                                    previewImage,
                            }}
                            className="h-[75%] w-full"
                            resizeMode="contain"
                        />
                    )}
                </View>
            </Modal>
        </>
    );
}

function ReadonlyField({
    label,
    value,
    icon,
}: {
    label: string;

    value: any;

    icon?:
        React.ReactNode;
}) {
    return (
        <View className="mt-3">
            <Text className="mb-1.5 text-[10px] font-bold text-[#64748B]">
                {label}
            </Text>

            <View className="min-h-11 flex-row items-center rounded-xl border border-slate-200 bg-slate-50 px-3">
                {icon}

                <Text
                    className={`${
                        icon
                            ? "ml-2"
                            : ""
                    } flex-1 text-[11px] font-semibold text-[#172033]`}
                >
                    {value}
                </Text>
            </View>
        </View>
    );
}