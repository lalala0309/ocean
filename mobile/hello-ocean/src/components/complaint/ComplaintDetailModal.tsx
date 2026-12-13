import {
    apiDate,
    DISPLAY_TIME_ZONE,
} from "../../utils/dateTime";

import {
    AlertCircle,
    Calendar,
    CheckCircle2,
    ChevronLeft,
    ChevronRight,
    Clock,
    FileText,
    Image as ImageIcon,
    MessageSquare,
    RefreshCw,
    ShieldAlert,
    X,
} from "lucide-react-native";

import {
    type ReactNode,
    type ComponentRef,
    useEffect,
    useRef,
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

import apiClient, {
    getAuthHeaders,
} from "../../api/apiClient";

import {
    cancelComplaint,
    getComplaintDetail,
    resolveComplaintAssetUrl,
} from "../../api/ComplaintApi";

// =====================================================
// TYPES
// =====================================================

type Props = {
    complaintId: number | null;

    onClose: () => void;

    onSuccess?: () => void | Promise<void>;

    serviceInfo?: any;

    focusNotification?: any;
};

type ImagePreview = {
    images: string[];
    index: number;
};

type FocusTarget =
    | "information"
    | "status"
    | "response";

type SectionProps = {
    title: string;
    icon?: ReactNode;
    count?: number;
    highlighted?: boolean;
    onLayout?: (y: number) => void;
    children: ReactNode;
};

// =====================================================
// LABELS
// =====================================================

const complaintTypeLabels: Record<string, string> = {
    BAD_SERVICE: "Dịch vụ kém",
    NO_SHOW: "Nhà cung cấp không đến",
    OVERCHARGE: "Thu phí quá mức",
    FRAUD: "Gian lận",
    HARASSMENT: "Quấy rối",
    SCAM: "Lừa đảo",
    OTHER: "Khác",
};

const priorityLabels: Record<string, string> = {
    LOW: "Thấp",
    MEDIUM: "Trung bình",
    HIGH: "Cao",
    URGENT: "Khẩn cấp",
};

const statusLabels: Record<string, string> = {
    PENDING: "Chờ xử lý",
    UNDER_REVIEW: "Đang xem xét",
    RESOLVED: "Đã giải quyết",
    REJECTED: "Từ chối",
    CANCELLED: "Đã hủy",
};

const responderRoleLabels: Record<string, string> = {
    SERVICE_PROVIDER_INDIVIDUAL:
        "Nhà cung cấp cá nhân",

    SERVICE_PROVIDER_ORGANIZATION:
        "Cửa hàng",

    STAFF: "Nhân viên",

    CUSTOMER: "Khách hàng",

    ADMIN: "Quản trị viên",
};

const statusDescriptions: Record<string, string> = {
    PENDING:
        "Khiếu nại đã được tiếp nhận và đang chờ xử lý.",

    UNDER_REVIEW:
        "Quản trị viên đang xem xét nội dung, phản hồi và minh chứng liên quan.",

    RESOLVED:
        "Khiếu nại đã được giải quyết.",

    REJECTED:
        "Khiếu nại đã bị từ chối sau quá trình xem xét.",

    CANCELLED:
        "Khiếu nại đã được hủy.",
};

// =====================================================
// STATUS STYLES
// =====================================================

const statusStyles: Record<
    string,
    {
        background: string;
        text: string;
        border: string;
        color: string;
    }
> = {
    PENDING: {
        background: "bg-amber-50",
        text: "text-amber-700",
        border: "border-amber-100",
        color: "#D97706",
    },

    UNDER_REVIEW: {
        background: "bg-sky-50",
        text: "text-sky-700",
        border: "border-sky-100",
        color: "#0284C7",
    },

    RESOLVED: {
        background: "bg-emerald-50",
        text: "text-emerald-700",
        border: "border-emerald-100",
        color: "#059669",
    },

    REJECTED: {
        background: "bg-rose-50",
        text: "text-rose-700",
        border: "border-rose-100",
        color: "#E11D48",
    },

    CANCELLED: {
        background: "bg-slate-100",
        text: "text-slate-500",
        border: "border-slate-200",
        color: "#64748B",
    },
};

const priorityStyles: Record<string, string> = {
    LOW: "bg-slate-100 text-slate-600",
    MEDIUM: "bg-sky-50 text-sky-700",
    HIGH: "bg-orange-50 text-orange-700",
    URGENT: "bg-rose-50 text-rose-700",
};

// =====================================================
// HELPERS
// =====================================================

const firstValue = (
    ...values: any[]
): string => {
    return (
        values.find(
            (value) =>
                typeof value === "string" &&
                value.trim().length > 0,
        )?.trim() ?? ""
    );
};

const unwrapData = (response: any) => {
    const payload =
        response?.data ?? response;

    return payload?.data ?? payload ?? null;
};

const formatDate = (
    value?: string | null,
): string => {
    if (!value) {
        return "—";
    }

    const date = apiDate(
        String(value).replace(" ", "T"),
    );

    if (
        Number.isNaN(date.getTime())
    ) {
        return "—";
    }

    return date.toLocaleString("vi-VN", { timeZone: DISPLAY_TIME_ZONE });
};

const getErrorMessage = (
    error: any,
    fallback: string,
): string => {
    const message =
        error?.response?.data?.message ??
        error?.response?.data?.error ??
        error?.message;

    return typeof message === "string"
        ? message
        : fallback;
};

const extractImagePath = (
    data: any,
): string => {
    if (!data) {
        return "";
    }

    return firstValue(
        data.serviceImageUrl,
        data.serviceImage,
        data.imageUrl,
        data.thumbnailUrl,
        data.thumbnail,
        data.image,
        data.coverImageUrl,
        data.packageImageUrl,
        data.service?.imageUrl,
        data.service?.image,
        data.images?.[0]?.imageUrl,
        data.images?.[0]?.url,

        typeof data.images?.[0] === "string"
            ? data.images[0]
            : "",
    );
};

const extractEvidenceImages = (
    evidences: any,
): string[] => {
    if (!Array.isArray(evidences)) {
        return [];
    }

    const images = evidences
        .filter(Boolean)
        .map((evidence) => {
            const path =
                typeof evidence === "string"
                    ? evidence
                    : firstValue(
                        evidence.fileUrl,
                        evidence.evidenceUrl,
                        evidence.imageUrl,
                        evidence.url,
                    );

            return resolveComplaintAssetUrl(path);
        })
        .filter(Boolean);

    return [...new Set<string>(images)];
};

// =====================================================
// NOTIFICATION FOCUS
// =====================================================

const getFocusTarget = (
    notification: any,
): FocusTarget | null => {
    if (!notification) {
        return null;
    }

    const actual =
        notification.notification ??
        notification;

    const type = String(
        actual.type ??
        actual.notificationType ??
        actual.eventType ??
        "",
    ).toUpperCase();

    const title = String(
        actual.title ??
        actual.message ??
        "",
    ).toLowerCase();

    const isComplaint =
        type.includes("COMPLAINT") ||
        title.includes("khiếu nại");

    if (!isComplaint) {
        return null;
    }

    if (
        type.includes("RESPON") ||
        type.includes("REPLY") ||
        type.includes("FEEDBACK") ||
        title.includes("phản hồi")
    ) {
        return "response";
    }

    if (
        type.includes("RESOLV") ||
        type.includes("REJECT") ||
        type.includes("CANCEL") ||
        type.includes("CLOS") ||
        type.includes("REVIEW") ||
        title.includes("giải quyết") ||
        title.includes("từ chối") ||
        title.includes("đã hủy")
    ) {
        return "status";
    }

    return "information";
};

// =====================================================
// COMPLAINT DETAIL MODAL
// =====================================================

export default function ComplaintDetailModal({
    complaintId,
    onClose,
    onSuccess,
    serviceInfo = null,
    focusNotification = null,
}: Props) {
    // =================================================
    // STATE
    // =================================================

    const [loading, setLoading] =
        useState(true);

    const [complaint, setComplaint] =
        useState<any>(null);

    const [booking, setBooking] =
        useState<any>(null);

    const [serviceDetail, setServiceDetail] =
        useState<any>(null);

    const [error, setError] =
        useState("");

    const [cancelError, setCancelError] =
        useState("");

    const [cancelling, setCancelling] =
        useState(false);

    const [preview, setPreview] =
        useState<ImagePreview | null>(null);

    const [reloadKey, setReloadKey] =
        useState(0);

    const [highlightTarget, setHighlightTarget] =
        useState<FocusTarget | null>(null);

    const [sectionsReady, setSectionsReady] =
        useState(0);

    // =================================================
    // REFS
    // =================================================
    const scrollRef =
        useRef<ComponentRef<typeof ScrollView>>(null);

    const cancellingRef =
        useRef(false);

    const versionRef =
        useRef(0);

    const sectionPositions = useRef<
        Partial<Record<FocusTarget, number>>
    >({});

    // =================================================
    // LOAD COMPLAINT
    // =================================================

    useEffect(() => {
        const version =
            ++versionRef.current;

        let disposed = false;

        setComplaint(null);
        setBooking(null);
        setServiceDetail(null);
        setError("");
        setCancelError("");
        setPreview(null);
        setHighlightTarget(null);
        setSectionsReady(0);

        sectionPositions.current = {};

        if (!complaintId) {
            setLoading(false);

            return;
        }

        const isActive = () =>
            !disposed &&
            version === versionRef.current;

        const loadComplaint = async () => {
            try {
                setLoading(true);

                const response =
                    await getComplaintDetail(
                        complaintId,
                    );

                if (!isActive()) {
                    return;
                }

                const complaintData =
                    unwrapData(response);

                if (!complaintData) {
                    throw new Error(
                        "Không tìm thấy thông tin khiếu nại.",
                    );
                }

                setComplaint(complaintData);

                // =====================================
                // LOAD BOOKING INFORMATION
                // =====================================

                let bookingData: any = null;

                if (complaintData.bookingId) {
                    try {
                        const bookingResponse =
                            await apiClient.get(
                                `/api/bookings/${encodeURIComponent(
                                    String(
                                        complaintData.bookingId,
                                    ),
                                )}`,
                                {
                                    headers:
                                        await getAuthHeaders(),
                                },
                            );

                        if (!isActive()) {
                            return;
                        }

                        bookingData =
                            unwrapData(
                                bookingResponse,
                            );

                        setBooking(bookingData);
                    } catch (bookingError) {
                        console.warn(
                            "Không thể tải thông tin đơn dịch vụ:",
                            bookingError,
                        );
                    }
                }

                // =====================================
                // LOAD SERVICE INFORMATION
                // =====================================

                if (!isActive()) {
                    return;
                }

                const serviceId =
                    bookingData?.serviceId ??
                    complaintData?.serviceId ??
                    null;

                if (serviceId) {
                    try {
                        const serviceResponse =
                            await apiClient.get(
                                `/api/services/${encodeURIComponent(
                                    String(serviceId),
                                )}`,
                                {
                                    headers:
                                        await getAuthHeaders(),
                                },
                            );

                        if (!isActive()) {
                            return;
                        }

                        setServiceDetail(
                            unwrapData(
                                serviceResponse,
                            ),
                        );
                    } catch (serviceError) {
                        console.warn(
                            "Không thể tải thông tin dịch vụ:",
                            serviceError,
                        );
                    }
                }
            } catch (err: any) {
                if (!isActive()) {
                    return;
                }

                setComplaint(null);

                setError(
                    getErrorMessage(
                        err,
                        "Không thể tải chi tiết khiếu nại.",
                    ),
                );
            } finally {
                if (isActive()) {
                    setLoading(false);
                }
            }
        };

        void loadComplaint();

        return () => {
            disposed = true;

            versionRef.current += 1;
        };
    }, [complaintId, reloadKey]);

    // =================================================
    // REGISTER SECTION POSITION
    // =================================================

    const registerSection = (
        section: FocusTarget,
        y: number,
    ) => {
        const previous =
            sectionPositions.current[section];

        sectionPositions.current[section] = y;

        if (previous !== y) {
            setSectionsReady(
                (value) => value + 1,
            );
        }
    };

    // =================================================
    // AUTO FOCUS FROM NOTIFICATION
    // =================================================

    useEffect(() => {
        if (
            loading ||
            !complaint ||
            !focusNotification
        ) {
            return;
        }

        const target =
            getFocusTarget(
                focusNotification,
            );

        if (!target) {
            return;
        }

        const position =
            sectionPositions.current[target];

        if (position === undefined) {
            return;
        }

        const focusTimer = setTimeout(() => {
            scrollRef.current?.scrollTo({
                y: Math.max(0, position - 8),
                animated: true,
            });

            setHighlightTarget(target);
        }, 250);

        const clearTimer = setTimeout(() => {
            setHighlightTarget(null);
        }, 3000);

        return () => {
            clearTimeout(focusTimer);
            clearTimeout(clearTimer);
        };
    }, [
        loading,
        complaint,
        focusNotification,
        sectionsReady,
    ]);

    // =================================================
    // CANCEL COMPLAINT
    // =================================================

    const handleCancelComplaint = async () => {
        if (
            !complaint?.complaintId ||
            complaint.status !== "PENDING" ||
            cancellingRef.current
        ) {
            return;
        }

        const version =
            versionRef.current;

        cancellingRef.current = true;

        setCancelling(true);

        setCancelError("");

        try {
            await cancelComplaint(
                Number(
                    complaint.complaintId,
                ),
            );

            if (
                version !== versionRef.current
            ) {
                return;
            }

            // Cập nhật trạng thái ngay sau khi
            // Backend xác nhận hủy thành công.

            setComplaint((previous: any) => ({
                ...previous,
                status: "CANCELLED",
            }));

            try {
                await onSuccess?.();
            } catch (refreshError) {
                console.warn(
                    "Không thể làm mới danh sách khiếu nại:",
                    refreshError,
                );
            }

            if (
                version === versionRef.current
            ) {
                setReloadKey(
                    (value) => value + 1,
                );

                Alert.alert(
                    "Thành công",
                    "Khiếu nại đã được hủy.",
                );
            }
        } catch (err: any) {
            if (
                version === versionRef.current
            ) {
                setCancelError(
                    getErrorMessage(
                        err,
                        "Không thể hủy khiếu nại.",
                    ),
                );
            }
        } finally {
            cancellingRef.current = false;

            setCancelling(false);
        }
    };

    // =================================================
    // CONFIRM CANCEL
    // =================================================

    const confirmCancel = () => {
        if (
            cancellingRef.current ||
            complaint?.status !== "PENDING"
        ) {
            return;
        }

        Alert.alert(
            "Hủy khiếu nại",
            "Bạn có chắc chắn muốn hủy khiếu nại này không?",
            [
                {
                    text: "Không",

                    style: "cancel",
                },

                {
                    text: "Xác nhận hủy",

                    style: "destructive",

                    onPress: () => {
                        void handleCancelComplaint();
                    },
                },
            ],
        );
    };

    // =================================================
    // IMAGE PREVIEW
    // =================================================

    const openImagePreview = (
        images: string[],
        index: number,
    ) => {
        if (
            images.length === 0 ||
            index < 0 ||
            index >= images.length
        ) {
            return;
        }

        setPreview({
            images,
            index,
        });
    };

    const changePreviewImage = (
        direction: number,
    ) => {
        setPreview((previous) => {
            if (!previous) {
                return null;
            }

            const index =
                previous.index + direction;

            if (
                index < 0 ||
                index >= previous.images.length
            ) {
                return previous;
            }

            return {
                ...previous,
                index,
            };
        });
    };

    // =================================================
    // CLOSE MODAL
    // =================================================

    const handleClose = () => {
        if (preview) {
            setPreview(null);

            return;
        }

        if (cancellingRef.current) {
            return;
        }

        onClose();
    };

    // =================================================
    // DISPLAY DATA
    // =================================================

    const serviceName = firstValue(
        serviceInfo?.serviceName,
        booking?.serviceName,
        serviceDetail?.serviceName,
        serviceDetail?.name,
        complaint?.serviceName,
        "Dịch vụ đã đặt",
    );

    const packageName = firstValue(
        serviceInfo?.packageName,
        booking?.packageName,
        serviceDetail?.packageName,
        complaint?.packageName,
    );

    const providerName = firstValue(
        serviceInfo?.providerName,
        booking?.providerName,
        complaint?.providerName,
    );

    const serviceImage =
        resolveComplaintAssetUrl(
            firstValue(
                extractImagePath(serviceInfo),
                extractImagePath(booking),
                extractImagePath(serviceDetail),
                extractImagePath(complaint),
            ),
        );

    const status = String(
        complaint?.status ?? "",
    ).toUpperCase();

    const priority = String(
        complaint?.priority ?? "",
    ).toUpperCase();

    const currentStatusStyle =
        statusStyles[status] ??
        statusStyles.CANCELLED;

    const evidences =
        extractEvidenceImages(
            complaint?.evidences,
        );

    const responses = Array.isArray(
        complaint?.responses,
    )
        ? complaint.responses.filter(Boolean)
        : [];

    const canCancel =
        status === "PENDING";

    const isResolved =
        status === "RESOLVED" ||
        status === "REJECTED";

    const adminNote =
        firstValue(
            complaint?.adminNote,
        );

    // =================================================
    // EARLY RETURN
    // =================================================

    if (!complaintId) {
        return null;
    }

    // =================================================
    // RENDER
    // =================================================

    return (
        <Modal
            visible
            transparent
            animationType="slide"
            onRequestClose={handleClose}
        >
            <View className="flex-1 justify-end bg-black/45">

                <View className="max-h-[94%] overflow-hidden rounded-t-[24px] bg-white">

                    {/* HANDLE */}

                    <View className="items-center pt-2.5">

                        <View className="h-1 w-10 rounded-full bg-slate-300" />

                    </View>

                    {/* HEADER */}

                    <View className="flex-row items-center border-b border-slate-100 px-4 pb-3 pt-2.5">

                        <View className="flex-1">

                            <Text className="text-[15px] font-bold text-[#2F416D]">
                                Chi tiết khiếu nại
                            </Text>

                            <Text className="mt-0.5 text-[11px] text-slate-400">
                                Mã #{complaintId}
                                {complaint?.bookingId
                                    ? ` • Đơn #${complaint.bookingId}`
                                    : ""}
                            </Text>

                        </View>

                        <Pressable
                            onPress={handleClose}
                            disabled={cancelling}
                            accessibilityLabel="Đóng chi tiết khiếu nại"
                            className="h-9 w-9 items-center justify-center rounded-full bg-slate-100"
                        >

                            <X
                                size={18}
                                color="#64748B"
                            />

                        </Pressable>

                    </View>

                    {/* LOADING */}

                    {loading ? (
                        <View className="min-h-[350px] items-center justify-center">

                            <ActivityIndicator
                                size="large"
                                color="#2F416D"
                            />

                            <Text className="mt-3 text-[12px] text-slate-500">
                                Đang tải chi tiết khiếu nại...
                            </Text>

                        </View>

                    /* ERROR */

                    ) : error ? (
                        <View className="min-h-[280px] items-center justify-center px-5">

                            <AlertCircle
                                size={32}
                                color="#DC2626"
                            />

                            <Text className="mt-3 text-center text-[12px] leading-5 text-rose-600">
                                {error}
                            </Text>

                            <Pressable
                                onPress={() => {
                                    setReloadKey(
                                        (value) => value + 1,
                                    );
                                }}
                                className="mt-4 flex-row items-center rounded-lg bg-[#2F416D] px-4 py-2.5"
                            >

                                <RefreshCw
                                    size={14}
                                    color="#FFFFFF"
                                />

                                <Text className="ml-2 text-[11px] font-semibold text-white">
                                    Thử lại
                                </Text>

                            </Pressable>

                        </View>

                    ) : complaint ? (
                        <ScrollView
                            ref={scrollRef}
                            showsVerticalScrollIndicator={false}
                            contentContainerStyle={{
                                padding: 14,
                                paddingBottom: 18,
                            }}
                        >

                            {/* SERVICE INFORMATION */}

                            <View className="flex-row items-center rounded-xl border border-slate-200 bg-slate-50 p-2.5">

                                {serviceImage ? (
                                    <Pressable
                                        onPress={() => {
                                            openImagePreview(
                                                [serviceImage],
                                                0,
                                            );
                                        }}
                                    >

                                        <Image
                                            source={{
                                                uri: serviceImage,
                                            }}
                                            className="h-[62px] w-[62px] rounded-lg bg-slate-100"
                                            resizeMode="cover"
                                        />

                                    </Pressable>
                                ) : (
                                    <View className="h-[62px] w-[62px] items-center justify-center rounded-lg bg-slate-200">

                                        <ImageIcon
                                            size={23}
                                            color="#94A3B8"
                                        />

                                    </View>
                                )}

                                <View className="ml-3 flex-1">

                                    <Text
                                        numberOfLines={2}
                                        className="text-[13px] font-bold text-[#2F416D]"
                                    >
                                        {serviceName}
                                    </Text>

                                    {!!packageName && (
                                        <Text className="mt-1 text-[11px] text-slate-500">
                                            {packageName}
                                        </Text>
                                    )}

                                    {!!providerName && (
                                        <Text
                                            numberOfLines={1}
                                            className="mt-0.5 text-[10px] text-slate-400"
                                        >
                                            {providerName}
                                        </Text>
                                    )}

                                </View>

                            </View>

                            {/* STATUS */}

                            <View
                                onLayout={(event) => {
                                    registerSection(
                                        "status",
                                        event.nativeEvent.layout.y,
                                    );
                                }}
                                className={`mt-3 rounded-xl border p-3 ${
                                    currentStatusStyle.background
                                } ${
                                    highlightTarget === "status"
                                        ? "border-sky-400"
                                        : currentStatusStyle.border
                                }`}
                            >

                                <View className="flex-row items-center">

                                    {status === "RESOLVED" ? (
                                        <CheckCircle2
                                            size={17}
                                            color={
                                                currentStatusStyle.color
                                            }
                                        />
                                    ) : status === "PENDING" ? (
                                        <Clock
                                            size={17}
                                            color={
                                                currentStatusStyle.color
                                            }
                                        />
                                    ) : (
                                        <AlertCircle
                                            size={17}
                                            color={
                                                currentStatusStyle.color
                                            }
                                        />
                                    )}

                                    <Text
                                        className={`ml-2 text-[12px] font-bold ${currentStatusStyle.text}`}
                                    >
                                        {statusLabels[status] ||
                                            status ||
                                            "Không xác định"}
                                    </Text>

                                </View>

                                <Text
                                    className={`mt-1.5 text-[11px] leading-[17px] ${currentStatusStyle.text}`}
                                >
                                    {statusDescriptions[status] ||
                                        "Theo dõi trạng thái xử lý khiếu nại tại đây."}
                                </Text>

                            </View>

                            {/* COMPLAINT INFORMATION */}

                            <Section
                                title="Thông tin khiếu nại"
                                icon={
                                    <ShieldAlert
                                        size={15}
                                        color="#587C8D"
                                    />
                                }
                                highlighted={
                                    highlightTarget ===
                                    "information"
                                }
                                onLayout={(y) => {
                                    registerSection(
                                        "information",
                                        y,
                                    );
                                }}
                            >

                                {/* TYPE + PRIORITY */}

                                <View className="flex-row">

                                    <View className="mr-2 flex-1 rounded-lg border border-slate-100 bg-slate-50 p-2.5">

                                        <Text className="text-[10px] text-slate-400">
                                            Loại khiếu nại
                                        </Text>

                                        <Text className="mt-1.5 text-[12px] font-semibold text-[#172033]">
                                            {complaintTypeLabels[
                                                complaint.complaintType
                                            ] ||
                                                complaint.complaintType ||
                                                "—"}
                                        </Text>

                                    </View>

                                    <View className="flex-1 rounded-lg border border-slate-100 bg-slate-50 p-2.5">

                                        <Text className="text-[10px] text-slate-400">
                                            Mức độ ưu tiên
                                        </Text>

                                        <View className="mt-1.5 flex-row">

                                            <Text
                                                className={`rounded-md px-2 py-1 text-[10px] font-semibold ${
                                                    priorityStyles[
                                                        priority
                                                    ] ??
                                                    priorityStyles.LOW
                                                }`}
                                            >
                                                {priorityLabels[
                                                    priority
                                                ] ||
                                                    priority ||
                                                    "—"}
                                            </Text>

                                        </View>

                                    </View>

                                </View>

                                {/* CREATED TIME */}

                                <InfoRow
                                    label="Thời gian tạo"
                                    value={formatDate(
                                        complaint.createdAt,
                                    )}
                                    icon={
                                        <Calendar
                                            size={13}
                                            color="#94A3B8"
                                        />
                                    }
                                />

                                {/* TITLE */}

                                <View className="mt-3 border-t border-slate-100 pt-3">

                                    <Text className="text-[10px] font-semibold text-slate-400">
                                        Tiêu đề khiếu nại
                                    </Text>

                                    <Text className="mt-1.5 text-[13px] font-bold text-[#172033]">
                                        {complaint.title ||
                                            "—"}
                                    </Text>

                                </View>

                                {/* DESCRIPTION */}

                                <View className="mt-3">

                                    <Text className="mb-1.5 text-[10px] font-semibold text-slate-400">
                                        Nội dung khiếu nại
                                    </Text>

                                    <View className="rounded-lg border border-slate-100 bg-slate-50 p-2.5">

                                        <Text className="text-[12px] leading-5 text-slate-700">
                                            {complaint.description ||
                                                "—"}
                                        </Text>

                                    </View>

                                </View>

                            </Section>

                            {/* CUSTOMER EVIDENCES */}

                            <Section
                                title="Ảnh minh chứng"
                                count={evidences.length}
                                icon={
                                    <ImageIcon
                                        size={15}
                                        color="#587C8D"
                                    />
                                }
                            >

                                {evidences.length > 0 ? (
                                    <EvidenceImages
                                        images={evidences}
                                        onPreview={
                                            openImagePreview
                                        }
                                    />
                                ) : (
                                    <EmptyState
                                        icon={
                                            <ImageIcon
                                                size={19}
                                                color="#94A3B8"
                                            />
                                        }
                                        text="Chưa có ảnh minh chứng"
                                    />
                                )}

                            </Section>

                            {/* RESPONSES */}

                            <Section
                                title="Phản hồi"
                                count={responses.length}
                                icon={
                                    <MessageSquare
                                        size={15}
                                        color="#587C8D"
                                    />
                                }
                                highlighted={
                                    highlightTarget ===
                                    "response"
                                }
                                onLayout={(y) => {
                                    registerSection(
                                        "response",
                                        y,
                                    );
                                }}
                            >

                                {responses.length > 0 ? (
                                    responses.map(
                                        (
                                            response: any,
                                            index: number,
                                        ) => (
                                            <ResponseCard
                                                key={
                                                    response.responseId ??
                                                    response.complaintResponseId ??
                                                    response.id ??
                                                    index
                                                }
                                                response={response}
                                                last={
                                                    index ===
                                                    responses.length - 1
                                                }
                                                onPreview={
                                                    openImagePreview
                                                }
                                            />
                                        ),
                                    )
                                ) : (
                                    <EmptyState
                                        icon={
                                            <MessageSquare
                                                size={19}
                                                color="#94A3B8"
                                            />
                                        }
                                        text="Chưa có phản hồi"
                                    />
                                )}

                            </Section>

                            {/* ADMIN RESULT */}

                            {isResolved && (
                                <Section
                                    title="Kết quả xử lý"
                                    icon={
                                        <FileText
                                            size={15}
                                            color="#587C8D"
                                        />
                                    }
                                >

                                    <InfoRow
                                        label="Kết quả"
                                        value={
                                            statusLabels[
                                                status
                                            ] || status
                                        }
                                    />

                                    {!!complaint.resolvedAt && (
                                        <InfoRow
                                            label="Thời gian xử lý"
                                            value={formatDate(
                                                complaint.resolvedAt,
                                            )}
                                        />
                                    )}

                                    {!!adminNote && (
                                        <View className="mt-3 rounded-lg border border-slate-100 bg-slate-50 p-2.5">

                                            <Text className="text-[11px] font-bold text-[#2F416D]">
                                                Ghi chú xử lý
                                            </Text>

                                            <Text className="mt-1.5 text-[12px] leading-5 text-slate-600">
                                                {adminNote}
                                            </Text>

                                        </View>
                                    )}

                                </Section>
                            )}

                            {/* CANCEL ERROR */}

                            {!!cancelError && (
                                <View className="mt-3 flex-row rounded-lg border border-rose-100 bg-rose-50 p-2.5">

                                    <AlertCircle
                                        size={15}
                                        color="#DC2626"
                                    />

                                    <Text className="ml-2 flex-1 text-[11px] leading-4 text-rose-600">
                                        {cancelError}
                                    </Text>

                                </View>
                            )}

                        </ScrollView>
                    ) : null}

                    {/* FOOTER */}

                    <View className="flex-row border-t border-slate-100 bg-white px-4 pb-5 pt-3">

                        {!loading &&
                            !error &&
                            canCancel && (
                                <Pressable
                                    onPress={confirmCancel}
                                    disabled={cancelling}
                                    className={`mr-2 h-11 flex-1 flex-row items-center justify-center rounded-lg border border-rose-200 ${
                                        cancelling
                                            ? "bg-rose-100"
                                            : "bg-rose-50"
                                    }`}
                                >

                                    {cancelling && (
                                        <ActivityIndicator
                                            size="small"
                                            color="#DC2626"
                                        />
                                    )}

                                    <Text
                                        className={`text-[12px] font-semibold text-rose-600 ${
                                            cancelling
                                                ? "ml-2"
                                                : ""
                                        }`}
                                    >
                                        {cancelling
                                            ? "Đang hủy..."
                                            : "Hủy khiếu nại"}
                                    </Text>

                                </Pressable>
                            )}

                        <Pressable
                            onPress={handleClose}
                            disabled={cancelling}
                            className="h-11 flex-1 items-center justify-center rounded-lg bg-[#2F416D]"
                        >

                            <Text className="text-[12px] font-semibold text-white">
                                Đóng
                            </Text>

                        </Pressable>

                    </View>

                </View>

                {/* IMAGE PREVIEW */}

                {!!preview && (
                    <View className="absolute inset-0 z-50 items-center justify-center bg-black/95">

                        {/* PREVIEW HEADER */}

                        <View className="absolute left-4 right-4 top-12 z-10 flex-row items-center justify-between">

                            <View className="rounded-full bg-white/15 px-3 py-2">

                                <Text className="text-[12px] font-semibold text-white">
                                    {preview.index + 1}
                                    {" / "}
                                    {preview.images.length}
                                </Text>

                            </View>

                            <Pressable
                                onPress={() => {
                                    setPreview(null);
                                }}
                                accessibilityLabel="Đóng xem ảnh"
                                className="h-10 w-10 items-center justify-center rounded-full bg-white/20"
                            >

                                <X
                                    size={22}
                                    color="#FFFFFF"
                                />

                            </Pressable>

                        </View>

                        {/* CURRENT IMAGE */}

                        <Image
                            source={{
                                uri: preview.images[
                                    preview.index
                                ],
                            }}
                            className="h-[78%] w-full"
                            resizeMode="contain"
                        />

                        {/* PREVIOUS IMAGE */}

                        {preview.index > 0 && (
                            <Pressable
                                onPress={() => {
                                    changePreviewImage(-1);
                                }}
                                accessibilityLabel="Ảnh trước"
                                className="absolute left-3 top-[48%] h-10 w-10 items-center justify-center rounded-full bg-white/20"
                            >

                                <ChevronLeft
                                    size={25}
                                    color="#FFFFFF"
                                />

                            </Pressable>
                        )}

                        {/* NEXT IMAGE */}

                        {preview.index <
                            preview.images.length - 1 && (
                            <Pressable
                                onPress={() => {
                                    changePreviewImage(1);
                                }}
                                accessibilityLabel="Ảnh tiếp theo"
                                className="absolute right-3 top-[48%] h-10 w-10 items-center justify-center rounded-full bg-white/20"
                            >

                                <ChevronRight
                                    size={25}
                                    color="#FFFFFF"
                                />

                            </Pressable>
                        )}

                    </View>
                )}

            </View>

        </Modal>
    );
}

// =====================================================
// SECTION
// =====================================================

function Section({
    title,
    icon,
    count,
    highlighted = false,
    onLayout,
    children,
}: SectionProps) {
    return (
        <View
            onLayout={(event) => {
                onLayout?.(
                    event.nativeEvent.layout.y,
                );
            }}
            className={`mt-3 rounded-xl border bg-white p-3 ${
                highlighted
                    ? "border-sky-400 bg-sky-50"
                    : "border-slate-200"
            }`}
        >

            <View className="mb-3 flex-row items-center">

                {icon}

                <Text
                    className={`text-[12px] font-bold text-[#2F416D] ${
                        icon
                            ? "ml-1.5"
                            : ""
                    }`}
                >
                    {title}
                </Text>

                {count !== undefined && (
                    <View className="ml-1.5 rounded-md bg-slate-100 px-1.5 py-0.5">

                        <Text className="text-[10px] font-semibold text-slate-500">
                            {count}
                        </Text>

                    </View>
                )}

            </View>

            {children}

        </View>
    );
}

// =====================================================
// INFO ROW
// =====================================================

function InfoRow({
    label,
    value,
    icon,
}: {
    label: string;

    value: string;

    icon?: ReactNode;
}) {
    return (
        <View className="mt-2.5 flex-row items-start justify-between">

            <View className="flex-row items-center">

                {icon}

                <Text
                    className={`text-[11px] text-slate-500 ${
                        icon
                            ? "ml-1.5"
                            : ""
                    }`}
                >
                    {label}
                </Text>

            </View>

            <Text className="ml-3 flex-1 text-right text-[11px] font-semibold text-[#172033]">
                {value || "—"}
            </Text>

        </View>
    );
}

// =====================================================
// EVIDENCE IMAGES
// =====================================================

function EvidenceImages({
    images,
    onPreview,
}: {
    images: string[];

    onPreview: (
        images: string[],
        index: number,
    ) => void;
}) {
    return (
        <View className="flex-row flex-wrap">

            {images.map((url, index) => (
                <Pressable
                    key={`${url}-${index}`}
                    onPress={() => {
                        onPreview(
                            images,
                            index,
                        );
                    }}
                    accessibilityLabel={`Xem ảnh minh chứng ${index + 1}`}
                    className="mb-1.5 mr-1.5 h-[66px] w-[66px] overflow-hidden rounded-lg border border-slate-200 bg-slate-50"
                >

                    <Image
                        source={{
                            uri: url,
                        }}
                        className="h-full w-full"
                        resizeMode="cover"
                    />

                </Pressable>
            ))}

        </View>
    );
}

// =====================================================
// RESPONSE CARD
// =====================================================

function ResponseCard({
    response,
    last,
    onPreview,
}: {
    response: any;

    last: boolean;

    onPreview: (
        images: string[],
        index: number,
    ) => void;
}) {
    const role = String(
        response?.responderRole ?? "",
    ).toUpperCase();

    const roleLabel =
        responderRoleLabels[role] ||
        role ||
        "Người phản hồi";

    const responderName =
        firstValue(
            response.responderName,
        );

    const message = firstValue(
        response.message,
        response.content,
        response.responseContent,
        "—",
    );

    const images =
        extractEvidenceImages(
            response.evidences,
        );

    const isAdmin =
        role === "ADMIN";

    return (
        <View
            className={`rounded-lg border p-2.5 ${
                isAdmin
                    ? "border-sky-100 bg-sky-50"
                    : "border-slate-100 bg-slate-50"
            } ${
                last
                    ? ""
                    : "mb-2"
            }`}
        >

            {/* RESPONSE HEADER */}

            <View className="flex-row items-center">

                <View
                    className={`h-8 w-8 items-center justify-center rounded-full ${
                        isAdmin
                            ? "bg-sky-100"
                            : "bg-slate-200"
                    }`}
                >

                    {isAdmin ? (
                        <ShieldAlert
                            size={16}
                            color="#0284C7"
                        />
                    ) : (
                        <MessageSquare
                            size={15}
                            color="#64748B"
                        />
                    )}

                </View>

                <View className="ml-2 flex-1">

                    <Text className="text-[11px] font-bold text-[#2F416D]">
                        {roleLabel}
                    </Text>

                    {!!responderName && (
                        <Text className="mt-0.5 text-[10px] text-slate-500">
                            {responderName}
                        </Text>
                    )}

                    <Text className="mt-0.5 text-[10px] text-slate-400">
                        {formatDate(
                            response.createdAt,
                        )}
                    </Text>

                </View>

            </View>

            {/* RESPONSE CONTENT */}

            <Text className="mt-2.5 text-[12px] leading-5 text-slate-700">
                {message}
            </Text>

            {/* RESPONSE EVIDENCES */}

            {images.length > 0 && (
                <View className="mt-2.5">

                    <Text className="mb-1.5 text-[10px] font-semibold text-slate-500">
                        Ảnh minh chứng ({images.length})
                    </Text>

                    <EvidenceImages
                        images={images}
                        onPreview={onPreview}
                    />

                </View>
            )}

        </View>
    );
}

// =====================================================
// EMPTY STATE
// =====================================================

function EmptyState({
    icon,
    text,
}: {
    icon?: ReactNode;
    text: string;
}) {
    return (
        <View className="items-center rounded-lg border border-dashed border-slate-200 bg-slate-50 px-3 py-4">

            {icon}

            <Text className="mt-1.5 text-[11px] text-slate-400">
                {text}
            </Text>

        </View>
    );
}