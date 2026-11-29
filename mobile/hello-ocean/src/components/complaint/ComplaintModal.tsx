import {
    AlertCircle,
    ChevronDown,
    Check,
    FileText,
    ImagePlus,
    MessageSquare,
    ShieldAlert,
    Trash2,
    X,
} from "lucide-react-native";

import {
    type ReactNode,
    useEffect,
    useRef,
    useState,
} from "react";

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

import * as ImagePicker from "expo-image-picker";

import {
    createComplaint,
    uploadComplaintEvidences,
    resolveComplaintAssetUrl,
    type MobileComplaintFile,
} from "../../api/ComplaintApi";

// =====================================================
// TYPES
// =====================================================

type Props = {
    booking: any | null;

    onSuccess?: () => void | Promise<void>;

    onClose: () => void;
};

type SelectOption = {
    value: string;
    label: string;
};

type SelectFieldProps = {
    title: string;
    icon: ReactNode;
    value: string;
    open: boolean;
    disabled?: boolean;
    onToggle: () => void;
    options: SelectOption[];
    onSelect: (value: string) => void;
};

type FieldLabelProps = {
    icon?: ReactNode;
    text: string;
    required?: boolean;
};

// =====================================================
// COMPLAINT TYPES
// =====================================================

const COMPLAINT_TYPES: SelectOption[] = [
    {
        value: "BAD_SERVICE",
        label: "Dịch vụ kém",
    },
    {
        value: "NO_SHOW",
        label: "Nhà cung cấp không đến",
    },
    {
        value: "OVERCHARGE",
        label: "Thu phí quá mức",
    },
    {
        value: "FRAUD",
        label: "Gian lận",
    },
    {
        value: "HARASSMENT",
        label: "Quấy rối",
    },
    {
        value: "SCAM",
        label: "Lừa đảo",
    },
    {
        value: "OTHER",
        label: "Khác",
    },
];

// =====================================================
// PRIORITIES
// =====================================================

const PRIORITIES: SelectOption[] = [
    {
        value: "LOW",
        label: "Thấp",
    },
    {
        value: "MEDIUM",
        label: "Trung bình",
    },
    {
        value: "HIGH",
        label: "Cao",
    },
    {
        value: "URGENT",
        label: "Khẩn cấp",
    },
];

// =====================================================
// HELPERS
// =====================================================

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

// =====================================================
// COMPLAINT MODAL
// =====================================================

export default function ComplaintModal({
    booking,
    onSuccess,
    onClose,
}: Props) {
    // =================================================
    // STATE
    // =================================================

    const [complaintType, setComplaintType] =
        useState("BAD_SERVICE");

    const [priority, setPriority] =
        useState("MEDIUM");

    const [title, setTitle] =
        useState("");

    const [description, setDescription] =
        useState("");

    const [files, setFiles] =
        useState<MobileComplaintFile[]>([]);

    const [submitting, setSubmitting] =
        useState(false);

    const [selectingImages, setSelectingImages] =
        useState(false);

    const [typeOpen, setTypeOpen] =
        useState(false);

    const [priorityOpen, setPriorityOpen] =
        useState(false);

    const [error, setError] =
        useState("");

    const [createdComplaintId, setCreatedComplaintId] =
        useState<number | null>(null);

    const [previewImage, setPreviewImage] =
        useState<string | null>(null);

    // =================================================
    // REFS
    // =================================================

    const submittingRef =
        useRef(false);

    const selectingRef =
        useRef(false);

    const createdRef =
        useRef<number | null>(null);

    const formVersionRef =
        useRef(0);

    const bookingId =
        booking?.bookingId ?? null;

    // =================================================
    // RESET FORM
    // =================================================

    useEffect(() => {
        formVersionRef.current += 1;

        setComplaintType("BAD_SERVICE");

        setPriority("MEDIUM");

        setTitle("");

        setDescription("");

        setFiles([]);

        setError("");

        setTypeOpen(false);

        setPriorityOpen(false);

        setSubmitting(false);

        setSelectingImages(false);

        setCreatedComplaintId(null);

        setPreviewImage(null);

        submittingRef.current = false;

        selectingRef.current = false;

        createdRef.current = null;

        return () => {
            formVersionRef.current += 1;
        };
    }, [bookingId]);

    // =================================================
    // DISPLAY STATE
    // =================================================

    const complaintCreated =
        createdComplaintId !== null;

    const formLocked =
        submitting || complaintCreated;

    const actionLocked =
        submitting || selectingImages;

    // =================================================
    // SELECT IMAGES
    // =================================================

    const handleSelectFiles = async () => {
        if (
            submittingRef.current ||
            selectingRef.current
        ) {
            return;
        }

        const version =
            formVersionRef.current;

        selectingRef.current = true;

        setSelectingImages(true);

        try {
            const permission =
                await ImagePicker
                    .requestMediaLibraryPermissionsAsync();

            if (
                version !== formVersionRef.current
            ) {
                return;
            }

            if (!permission.granted) {
                Alert.alert(
                    "Quyền truy cập",
                    "Vui lòng cho phép Ocean truy cập thư viện ảnh.",
                );

                return;
            }

            const result =
                await ImagePicker
                    .launchImageLibraryAsync({
                        mediaTypes: [
                            "images",
                        ] as any,

                        allowsMultipleSelection: true,

                        quality: 0.85,
                    });

            if (
                version !== formVersionRef.current ||
                result.canceled
            ) {
                return;
            }

            const selected: MobileComplaintFile[] =
                result.assets.map(
                    (asset, index) => ({
                        uri: asset.uri,

                        name:
                            asset.fileName ??
                            `complaint-${Date.now()}-${index}.jpg`,

                        type:
                            asset.mimeType ??
                            "image/jpeg",
                    }),
                );

            setFiles((previous) => {
                const existing = new Set(
                    previous.map(
                        (file) => file.uri,
                    ),
                );

                const next = [...previous];

                selected.forEach((file) => {
                    if (!existing.has(file.uri)) {
                        next.push(file);

                        existing.add(file.uri);
                    }
                });

                return next;
            });

            setError("");
        } catch (err) {
            if (
                version === formVersionRef.current
            ) {
                Alert.alert(
                    "Lỗi",
                    "Không thể chọn ảnh minh chứng.",
                );
            }
        } finally {
            if (
                version === formVersionRef.current
            ) {
                selectingRef.current = false;

                setSelectingImages(false);
            }
        }
    };

    // =================================================
    // REMOVE IMAGE
    // =================================================

    const handleRemoveFile = (
        index: number,
    ) => {
        if (submittingRef.current) {
            return;
        }

        setFiles((previous) =>
            previous.filter(
                (_, i) => i !== index,
            ),
        );
    };

    // =================================================
    // NOTIFY PARENT
    // =================================================

    const refreshParent = async () => {
        try {
            await onSuccess?.();
        } catch (err) {
            console.error(
                "Refresh complaints error:",
                err,
            );
        }
    };

    // =================================================
    // CLOSE MODAL
    // =================================================

    const handleClose = () => {
        if (
            submittingRef.current ||
            selectingRef.current
        ) {
            return;
        }

        if (createdRef.current !== null) {
            Alert.alert(
                "Khiếu nại đã được tạo",
                "Khiếu nại đã được lưu. Bạn có muốn đóng mà không gửi thêm ảnh minh chứng không?",
                [
                    {
                        text: "Tiếp tục",
                        style: "cancel",
                    },
                    {
                        text: "Đóng",
                        onPress: () => {
                            void refreshParent();

                            onClose();
                        },
                    },
                ],
            );

            return;
        }

        onClose();
    };

    // =================================================
    // SUBMIT COMPLAINT
    // =================================================

    const handleSubmit = async () => {
        if (
            submittingRef.current ||
            selectingRef.current
        ) {
            return;
        }

        const id = Number(bookingId);

        if (
            !Number.isSafeInteger(id) ||
            id <= 0
        ) {
            setError(
                "Không xác định được đơn dịch vụ.",
            );

            return;
        }

        // Chỉ kiểm tra form nếu chưa tạo khiếu nại.
        if (createdRef.current === null) {
            if (!title.trim()) {
                setError(
                    "Vui lòng nhập tiêu đề khiếu nại.",
                );

                return;
            }

            if (!description.trim()) {
                setError(
                    "Vui lòng nhập nội dung khiếu nại.",
                );

                return;
            }
        }

        const version =
            formVersionRef.current;

        submittingRef.current = true;

        setSubmitting(true);

        setError("");

        setTypeOpen(false);

        setPriorityOpen(false);

        try {
            let complaintId =
                createdRef.current;

            // =========================================
            // CREATE COMPLAINT
            // =========================================

            // Không tạo lại nếu khiếu nại
            // đã được tạo thành công trước đó.

            if (complaintId === null) {
                const requestData = {
                    bookingId: id,

                    complaintType,

                    title: title.trim(),

                    description: description.trim(),

                    priority,
                };

                const response =
                    await createComplaint(
                        requestData,
                    );

                if (
                    version !== formVersionRef.current
                ) {
                    return;
                }

                const newId = Number(
                    response.data?.complaintId,
                );

                if (
                    !Number.isSafeInteger(newId) ||
                    newId <= 0
                ) {
                    await refreshParent();

                    Alert.alert(
                        "Kiểm tra khiếu nại",
                        "Hệ thống đã phản hồi nhưng không trả về mã khiếu nại. Vui lòng kiểm tra lại danh sách khiếu nại trước khi gửi lại.",
                    );

                    if (
                        version === formVersionRef.current
                    ) {
                        onClose();
                    }

                    return;
                }

                complaintId = newId;

                createdRef.current = newId;

                setCreatedComplaintId(newId);
            }

            // =========================================
            // UPLOAD EVIDENCES
            // =========================================

            if (files.length > 0) {
                try {
                    await uploadComplaintEvidences(
                        complaintId,
                        files,
                    );

                    if (
                        version !== formVersionRef.current
                    ) {
                        return;
                    }

                    setFiles([]);
                } catch (uploadError: any) {
                    if (
                        version !== formVersionRef.current
                    ) {
                        return;
                    }

                    setError(
                        getErrorMessage(
                            uploadError,
                            "Khiếu nại đã được tạo nhưng tải ảnh minh chứng thất bại. Bạn có thể thử gửi lại ảnh.",
                        ),
                    );

                    return;
                }
            }

            // =========================================
            // SUCCESS
            // =========================================

            await refreshParent();

            if (
                version !== formVersionRef.current
            ) {
                return;
            }

            Alert.alert(
                "Thành công",
                "Gửi khiếu nại thành công.",
            );

            onClose();
        } catch (err: any) {
            if (
                version === formVersionRef.current
            ) {
                console.error(
                    "Create complaint error:",
                    err,
                );

                setError(
                    getErrorMessage(
                        err,
                        "Không thể gửi khiếu nại. Vui lòng thử lại.",
                    ),
                );
            }
        } finally {
            if (
                version === formVersionRef.current
            ) {
                submittingRef.current = false;

                setSubmitting(false);
            }
        }
    };

    // =================================================
    // EARLY RETURN
    // =================================================

    if (!booking) {
        return null;
    }

    const serviceImage =
        resolveComplaintAssetUrl(
            booking.serviceImage ??
            booking.serviceImageUrl,
        );

    // =================================================
    // RENDER
    // =================================================

    return (
        <Modal
            visible={Boolean(booking)}
            transparent
            animationType="slide"
            onRequestClose={() => {
                if (previewImage) {
                    setPreviewImage(null);
                } else {
                    handleClose();
                }
            }}
        >
            <KeyboardAvoidingView
                behavior={
                    Platform.OS === "ios"
                        ? "padding"
                        : undefined
                }
                className="flex-1 justify-end bg-black/40"
            >
                <View className="max-h-[94%] overflow-hidden rounded-t-[24px] bg-white">

                    {/* HANDLE */}

                    <View className="items-center pt-2.5">
                        <View className="h-1 w-10 rounded-full bg-slate-300" />
                    </View>

                    {/* HEADER */}

                    <View className="flex-row items-center border-b border-slate-100 px-4 pb-3 pt-2.5">

                        <View className="flex-1">

                            <Text className="text-[15px] font-bold text-[#2F416D]">
                                Tạo khiếu nại
                            </Text>

                            <Text className="mt-0.5 text-[11px] text-slate-400">
                                Đơn dịch vụ #{bookingId}
                            </Text>

                        </View>

                        <Pressable
                            onPress={handleClose}
                            disabled={actionLocked}
                            accessibilityLabel="Đóng khiếu nại"
                            className="h-9 w-9 items-center justify-center rounded-full bg-slate-100"
                        >
                            <X
                                size={18}
                                color="#64748B"
                            />
                        </Pressable>

                    </View>

                    {/* CONTENT */}

                    <ScrollView
                        showsVerticalScrollIndicator={false}
                        keyboardShouldPersistTaps="handled"
                        contentContainerStyle={{
                            padding: 14,
                            paddingBottom: 18,
                        }}
                    >

                        {/* BOOKING INFORMATION */}

                        <View className="flex-row items-center rounded-xl border border-slate-200 bg-slate-50 p-2.5">

                            {serviceImage ? (
                                <Image
                                    source={{
                                        uri: serviceImage,
                                    }}
                                    className="h-14 w-14 rounded-lg bg-slate-100"
                                    resizeMode="cover"
                                />
                            ) : (
                                <View className="h-14 w-14 items-center justify-center rounded-lg bg-slate-200">

                                    <FileText
                                        size={22}
                                        color="#94A3B8"
                                    />

                                </View>
                            )}

                            <View className="ml-3 flex-1">

                                <Text
                                    numberOfLines={2}
                                    className="text-[12px] font-bold text-[#2F416D]"
                                >
                                    {booking.serviceName ||
                                        "Đơn dịch vụ"}
                                </Text>

                                {!!booking.packageName && (
                                    <Text
                                        numberOfLines={1}
                                        className="mt-0.5 text-[11px] text-slate-500"
                                    >
                                        {booking.packageName}
                                    </Text>
                                )}

                                {!!booking.providerName && (
                                    <Text
                                        numberOfLines={1}
                                        className="mt-0.5 text-[10px] text-slate-400"
                                    >
                                        {booking.providerName}
                                    </Text>
                                )}

                            </View>

                        </View>

                        {/* NOTICE */}

                        <View className="mt-3 flex-row rounded-lg border border-amber-100 bg-amber-50 p-2.5">

                            <AlertCircle
                                size={16}
                                color="#D97706"
                            />

                            <Text className="ml-2 flex-1 text-[11px] leading-[17px] text-amber-800">
                                Vui lòng mô tả rõ vấn đề bạn gặp phải.
                                Khiếu nại và minh chứng sẽ được quản trị viên
                                tiếp nhận và xử lý.
                            </Text>

                        </View>

                        {/* CREATED NOTICE */}

                        {complaintCreated && (
                            <View className="mt-3 flex-row rounded-lg border border-emerald-100 bg-emerald-50 p-3">

                                <Check
                                    size={17}
                                    color="#059669"
                                />

                                <View className="ml-2 flex-1">

                                    <Text className="text-[12px] font-bold text-emerald-700">
                                        Đã tạo khiếu nại #{createdComplaintId}
                                    </Text>

                                    <Text className="mt-1 text-[10px] leading-4 text-emerald-700">
                                        Bạn có thể gửi lại ảnh minh chứng
                                        mà không cần tạo khiếu nại mới.
                                    </Text>

                                </View>

                            </View>
                        )}

                        {/* COMPLAINT TYPE */}

                        <SelectField
                            title="Loại khiếu nại"
                            icon={
                                <ShieldAlert
                                    size={14}
                                    color="#587C8D"
                                />
                            }
                            value={complaintType}
                            open={typeOpen}
                            disabled={formLocked}
                            options={COMPLAINT_TYPES}
                            onToggle={() => {
                                setPriorityOpen(false);

                                setTypeOpen(
                                    (previous) => !previous,
                                );
                            }}
                            onSelect={(value) => {
                                setComplaintType(value);

                                setTypeOpen(false);
                            }}
                        />

                        {/* PRIORITY */}

                        <SelectField
                            title="Mức độ ưu tiên"
                            icon={
                                <AlertCircle
                                    size={14}
                                    color="#587C8D"
                                />
                            }
                            value={priority}
                            open={priorityOpen}
                            disabled={formLocked}
                            options={PRIORITIES}
                            onToggle={() => {
                                setTypeOpen(false);

                                setPriorityOpen(
                                    (previous) => !previous,
                                );
                            }}
                            onSelect={(value) => {
                                setPriority(value);

                                setPriorityOpen(false);
                            }}
                        />

                        {/* TITLE */}

                        <FieldLabel
                            icon={
                                <FileText
                                    size={14}
                                    color="#587C8D"
                                />
                            }
                            text="Tiêu đề khiếu nại"
                            required
                        />

                        <TextInput
                            value={title}
                            onChangeText={(value) => {
                                setTitle(value);

                                setError("");
                            }}
                            editable={!formLocked}
                            placeholder="Nhập tiêu đề khiếu nại..."
                            placeholderTextColor="#94A3B8"
                            className={`h-11 rounded-lg border border-slate-200 px-3 text-[12px] text-[#172033] ${
                                formLocked
                                    ? "bg-slate-100"
                                    : "bg-white"
                            }`}
                        />

                        {/* DESCRIPTION */}

                        <FieldLabel
                            icon={
                                <MessageSquare
                                    size={14}
                                    color="#587C8D"
                                />
                            }
                            text="Nội dung khiếu nại"
                            required
                        />

                        <TextInput
                            value={description}
                            onChangeText={(value) => {
                                setDescription(value);

                                setError("");
                            }}
                            editable={!formLocked}
                            multiline
                            textAlignVertical="top"
                            placeholder="Mô tả chi tiết vấn đề bạn gặp phải..."
                            placeholderTextColor="#94A3B8"
                            className={`min-h-[105px] rounded-lg border border-slate-200 px-3 py-2.5 text-[12px] leading-5 text-[#172033] ${
                                formLocked
                                    ? "bg-slate-100"
                                    : "bg-white"
                            }`}
                        />

                        {/* EVIDENCE HEADER */}

                        <View className="mb-2 mt-4 flex-row items-center justify-between">

                            <View className="flex-row items-center">

                                <ImagePlus
                                    size={15}
                                    color="#587C8D"
                                />

                                <Text className="ml-1.5 text-[11px] font-semibold text-[#64748B]">
                                    Ảnh minh chứng
                                </Text>

                                <Text className="ml-1 text-[10px] text-slate-400">
                                    ({files.length})
                                </Text>

                            </View>

                            <Text className="text-[10px] text-slate-400">
                                Không bắt buộc
                            </Text>

                        </View>

                        {/* IMAGE PREVIEW LIST */}

                        <View className="flex-row flex-wrap">

                            {files.map((file, index) => (
                                <View
                                    key={file.uri}
                                    className="mb-2 mr-2 h-[74px] w-[74px] overflow-hidden rounded-lg border border-slate-200 bg-slate-50"
                                >

                                    <Pressable
                                        onPress={() => {
                                            setPreviewImage(
                                                file.uri,
                                            );
                                        }}
                                        className="h-full w-full"
                                    >

                                        <Image
                                            source={{
                                                uri: file.uri,
                                            }}
                                            className="h-full w-full"
                                            resizeMode="cover"
                                        />

                                    </Pressable>

                                    {!submitting && (
                                        <Pressable
                                            onPress={() => {
                                                handleRemoveFile(
                                                    index,
                                                );
                                            }}
                                            accessibilityLabel="Xóa ảnh minh chứng"
                                            className="absolute right-1 top-1 h-6 w-6 items-center justify-center rounded-full bg-black/60"
                                        >
                                            <Trash2
                                                size={12}
                                                color="#FFFFFF"
                                            />
                                        </Pressable>
                                    )}

                                </View>
                            ))}

                            {/* ADD IMAGE */}

                            <Pressable
                                onPress={handleSelectFiles}
                                disabled={actionLocked}
                                className="mb-2 h-[74px] w-[74px] items-center justify-center rounded-lg border border-dashed border-[#CBD9E6] bg-slate-50"
                            >

                                {selectingImages ? (
                                    <ActivityIndicator
                                        size="small"
                                        color="#587C8D"
                                    />
                                ) : (
                                    <ImagePlus
                                        size={22}
                                        color="#587C8D"
                                    />
                                )}

                                <Text className="mt-1 text-[10px] font-medium text-[#587C8D]">
                                    Thêm ảnh
                                </Text>

                            </Pressable>

                        </View>

                        <Text className="mt-1 text-[10px] leading-4 text-slate-400">
                            Bạn có thể chọn nhiều ảnh để bổ sung minh chứng
                            cho nội dung khiếu nại.
                        </Text>

                        {/* ERROR */}

                        {!!error && (
                            <View className="mt-3 flex-row rounded-lg border border-rose-100 bg-rose-50 p-2.5">

                                <AlertCircle
                                    size={16}
                                    color="#DC2626"
                                />

                                <Text className="ml-2 flex-1 text-[11px] leading-4 text-rose-600">
                                    {error}
                                </Text>

                            </View>
                        )}

                    </ScrollView>

                    {/* FOOTER */}

                    <View className="flex-row border-t border-slate-100 bg-white px-4 pb-5 pt-3">

                        <Pressable
                            onPress={handleClose}
                            disabled={actionLocked}
                            className="mr-2 h-11 flex-1 items-center justify-center rounded-lg border border-slate-200 bg-white"
                        >

                            <Text className="text-[12px] font-semibold text-slate-500">
                                {complaintCreated
                                    ? "Đóng"
                                    : "Hủy"}
                            </Text>

                        </Pressable>

                        <Pressable
                            onPress={handleSubmit}
                            disabled={actionLocked}
                            className={`h-11 flex-[1.5] flex-row items-center justify-center rounded-lg ${
                                actionLocked
                                    ? "bg-[#8C9AB8]"
                                    : "bg-[#2F416D]"
                            }`}
                        >

                            {submitting && (
                                <ActivityIndicator
                                    size="small"
                                    color="#FFFFFF"
                                />
                            )}

                            <Text
                                className={`text-[12px] font-semibold text-white ${
                                    submitting
                                        ? "ml-2"
                                        : ""
                                }`}
                            >
                                {submitting
                                    ? "Đang gửi..."
                                    : complaintCreated
                                        ? files.length > 0
                                            ? "Gửi lại ảnh"
                                            : "Hoàn tất"
                                        : "Gửi khiếu nại"}
                            </Text>

                        </Pressable>

                    </View>

                </View>

                {/* IMAGE PREVIEW OVERLAY */}

                {!!previewImage && (
                    <View className="absolute inset-0 items-center justify-center bg-black/95">

                        <Pressable
                            onPress={() => {
                                setPreviewImage(null);
                            }}
                            accessibilityLabel="Đóng xem ảnh"
                            className="absolute right-5 top-12 z-10 h-10 w-10 items-center justify-center rounded-full bg-white/20"
                        >
                            <X
                                size={22}
                                color="#FFFFFF"
                            />
                        </Pressable>

                        <Image
                            source={{
                                uri: previewImage,
                            }}
                            className="h-[80%] w-full"
                            resizeMode="contain"
                        />

                    </View>
                )}

            </KeyboardAvoidingView>
        </Modal>
    );
}

// =====================================================
// FIELD LABEL
// =====================================================

function FieldLabel({
    icon,
    text,
    required = false,
}: FieldLabelProps) {
    return (
        <View className="mb-1.5 mt-3.5 flex-row items-center">

            {icon}

            <Text
                className={`text-[11px] font-semibold text-[#64748B] ${
                    icon
                        ? "ml-1.5"
                        : ""
                }`}
            >
                {text}
            </Text>

            {required && (
                <Text className="ml-1 text-[11px] text-rose-500">
                    *
                </Text>
            )}

        </View>
    );
}

// =====================================================
// SELECT FIELD
// =====================================================

function SelectField({
    title,
    icon,
    value,
    open,
    disabled = false,
    onToggle,
    options,
    onSelect,
}: SelectFieldProps) {
    const selected =
        options.find(
            (option) =>
                option.value === value,
        );

    return (
        <View>

            <FieldLabel
                icon={icon}
                text={title}
                required
            />

            <Pressable
                onPress={onToggle}
                disabled={disabled}
                className={`h-11 flex-row items-center justify-between rounded-lg border px-3 ${
                    disabled
                        ? "border-slate-200 bg-slate-100"
                        : open
                            ? "border-[#587C8D] bg-white"
                            : "border-slate-200 bg-white"
                }`}
            >

                <Text className="flex-1 text-[12px] font-medium text-[#172033]">
                    {selected?.label ?? "Vui lòng chọn"}
                </Text>

                <ChevronDown
                    size={16}
                    color="#94A3B8"
                    style={{
                        transform: [
                            {
                                rotate: open
                                    ? "180deg"
                                    : "0deg",
                            },
                        ],
                    }}
                />

            </Pressable>

            {open && !disabled && (
                <View className="mt-1 overflow-hidden rounded-lg border border-slate-200 bg-white">

                    {options.map(
                        (option, index) => {
                            const active =
                                option.value === value;

                            const last =
                                index === options.length - 1;

                            return (
                                <Pressable
                                    key={option.value}
                                    onPress={() => {
                                        onSelect(option.value);
                                    }}
                                    className={`min-h-[40px] flex-row items-center justify-between px-3 py-2.5 ${
                                        active
                                            ? "bg-[#EEF3F8]"
                                            : "bg-white"
                                    } ${
                                        last
                                            ? ""
                                            : "border-b border-slate-100"
                                    }`}
                                >

                                    <Text
                                        className={`flex-1 text-[12px] ${
                                            active
                                                ? "font-semibold text-[#2F416D]"
                                                : "text-slate-600"
                                        }`}
                                    >
                                        {option.label}
                                    </Text>

                                    {active && (
                                        <Check
                                            size={16}
                                            color="#2F416D"
                                        />
                                    )}

                                </Pressable>
                            );
                        },
                    )}

                </View>
            )}

        </View>
    );
}