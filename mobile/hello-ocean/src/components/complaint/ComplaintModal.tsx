import {
    AlertCircle,
    FileText,
    ImagePlus,
    MessageSquare,
    ShieldAlert,
    Trash2,
    X,
} from "lucide-react-native";

import {
    type ReactNode,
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

import * as ImagePicker from "expo-image-picker";

import {
    createComplaint,
    uploadComplaintEvidences,
} from "../../api/ComplaintApi";

// =====================================================
// TYPES
// =====================================================

type Props = {
    booking: any | null;

    onSuccess?:
        () =>
            | void
            | Promise<void>;

    onClose:
        () => void;
};

type SelectedImage = {
    uri: string;
    name: string;
    type: string;
};

type SelectOption = {
    value: string;
    label: string;
};

type SelectFieldProps = {
    title: string;

    icon: ReactNode;

    value?: string;

    open: boolean;

    onToggle: () => void;

    options: SelectOption[];

    onSelect: (
        value: string,
    ) => void;
};

type FieldLabelProps = {
    icon: ReactNode;
    text: string;
};

// =====================================================
// COMPLAINT TYPES
// =====================================================

const COMPLAINT_TYPES:
    SelectOption[] = [
    {
        value:
            "BAD_SERVICE",

        label:
            "Dịch vụ kém",
    },

    {
        value:
            "NO_SHOW",

        label:
            "Provider không đến",
    },

    {
        value:
            "OVERCHARGE",

        label:
            "Thu phí quá mức",
    },

    {
        value:
            "FRAUD",

        label:
            "Gian lận",
    },

    {
        value:
            "HARASSMENT",

        label:
            "Quấy rối",
    },

    {
        value:
            "SCAM",

        label:
            "Lừa đảo",
    },

    {
        value:
            "OTHER",

        label:
            "Khác",
    },
];

// =====================================================
// PRIORITIES
// =====================================================

const PRIORITIES:
    SelectOption[] = [
    {
        value:
            "LOW",

        label:
            "Thấp",
    },

    {
        value:
            "MEDIUM",

        label:
            "Trung bình",
    },

    {
        value:
            "HIGH",

        label:
            "Cao",
    },

    {
        value:
            "URGENT",

        label:
            "Khẩn cấp",
    },
];

// =====================================================
// COMPLAINT MODAL
// =====================================================

export default function ComplaintModal({
    booking,
    onSuccess,
    onClose,
}: Props) {
    const [
        complaintType,
        setComplaintType,
    ] =
        useState(
            "BAD_SERVICE",
        );

    const [
        priority,
        setPriority,
    ] =
        useState(
            "MEDIUM",
        );

    const [
        title,
        setTitle,
    ] =
        useState("");

    const [
        description,
        setDescription,
    ] =
        useState("");

    const [
        files,
        setFiles,
    ] =
        useState<
            SelectedImage[]
        >([]);

    const [
        submitting,
        setSubmitting,
    ] =
        useState(false);

    const [
        typeOpen,
        setTypeOpen,
    ] =
        useState(false);

    const [
        priorityOpen,
        setPriorityOpen,
    ] =
        useState(false);

    if (
        !booking
    ) {
        return null;
    }

    // =================================================
    // SELECT IMAGES
    // =================================================

    const handleSelectFiles =
        async () => {
            const permission =
                await ImagePicker
                    .requestMediaLibraryPermissionsAsync();

            if (
                !permission.granted
            ) {
                Alert.alert(
                    "Quyền truy cập",
                    "Vui lòng cho phép Ocean truy cập thư viện ảnh.",
                );

                return;
            }

            const result =
                await ImagePicker
                    .launchImageLibraryAsync(
                        {
                            mediaTypes:
                                [
                                    "images",
                                ] as any,

                            allowsMultipleSelection:
                                true,

                            quality:
                                0.85,
                        },
                    );

            if (
                result.canceled
            ) {
                return;
            }

            const selected:
                SelectedImage[] =
                result.assets.map(
                    (
                        asset,
                        index,
                    ) => ({
                        uri:
                            asset.uri,

                        name:
                            asset.fileName ??
                            `complaint-${Date.now()}-${index}.jpg`,

                        type:
                            asset.mimeType ??
                            "image/jpeg",
                    }),
                );

            setFiles(
                (
                    previous,
                ) => [
                    ...previous,
                    ...selected,
                ],
            );
        };

    // =================================================
    // REMOVE IMAGE
    // =================================================

    const handleRemoveFile =
        (
            index:
                number,
        ) => {
            setFiles(
                (
                    previous,
                ) =>
                    previous.filter(
                        (
                            _,
                            i,
                        ) =>
                            i !==
                            index,
                    ),
            );
        };

    // =================================================
    // SUBMIT COMPLAINT
    // =================================================

    const handleSubmit =
        async () => {
            if (
                !title.trim()
            ) {
                Alert.alert(
                    "Thiếu thông tin",
                    "Vui lòng nhập tiêu đề khiếu nại",
                );

                return;
            }

            if (
                !description.trim()
            ) {
                Alert.alert(
                    "Thiếu thông tin",
                    "Vui lòng nhập nội dung khiếu nại",
                );

                return;
            }

            try {
                setSubmitting(
                    true,
                );

                const requestData = {
                    bookingId:
                        booking.bookingId,

                    complaintType,

                    title:
                        title.trim(),

                    description:
                        description.trim(),

                    priority,
                };

                const res =
                    await createComplaint(
                        requestData,
                    );

                const createdComplaint =
                    res.data;

                if (
                    files.length >
                    0
                ) {
                    await uploadComplaintEvidences(
                        Number(
                            createdComplaint
                                .complaintId,
                        ),

                        files,
                    );
                }

                Alert.alert(
                    "Thành công",
                    "Gửi khiếu nại thành công",
                );

                await onSuccess?.();

                onClose();
            } catch (
                error: any
            ) {
                console.error(
                    "Create complaint error:",
                    error,
                );

                Alert.alert(
                    "Lỗi",
                    error
                        ?.response
                        ?.data
                        ?.message ||
                        "Gửi khiếu nại thất bại",
                );
            } finally {
                setSubmitting(
                    false,
                );
            }
        };

    // =================================================
    // RENDER
    // =================================================

    return (
        <Modal
            visible={
                Boolean(
                    booking,
                )
            }
            transparent
            animationType="slide"
            onRequestClose={
                onClose
            }
        >
            <View className="flex-1 justify-end bg-black/40">
                <View className="max-h-[92%] overflow-hidden rounded-t-[28px] bg-white">
                    {/* HANDLE */}

                    <View className="items-center pt-2">
                        <View className="h-1 w-10 rounded-full bg-slate-300" />
                    </View>

                    {/* HEADER */}

                    <View className="flex-row items-center border-b border-slate-100 px-4 pb-3 pt-3">
                        <View className="flex-1">
                            <Text className="text-[15px] font-black text-[#172033]">
                                Tạo khiếu nại
                            </Text>

                            <Text className="mt-1 text-[10px] text-[#64748B]">
                                Đơn #
                                {
                                    booking.bookingId
                                }

                                {booking.serviceName
                                    ? ` • ${booking.serviceName}`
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
                                size={
                                    18
                                }
                                color="#64748B"
                            />
                        </Pressable>
                    </View>

                    {/* CONTENT */}

                    <ScrollView
                        showsVerticalScrollIndicator={
                            false
                        }
                        keyboardShouldPersistTaps="handled"
                        contentContainerStyle={{
                            padding:
                                16,

                            paddingBottom:
                                28,
                        }}
                    >
                        {/* NOTICE */}

                        <View className="flex-row rounded-2xl border border-amber-200 bg-amber-50 p-3">
                            <AlertCircle
                                size={
                                    17
                                }
                                color="#D97706"
                            />

                            <Text className="ml-2 flex-1 text-[10px] leading-5 text-amber-800">
                                Vui lòng mô tả rõ vấn đề bạn gặp phải. Khiếu nại cùng minh chứng sẽ được quản trị viên tiếp nhận và xử lý.
                            </Text>
                        </View>

                        {/* COMPLAINT TYPE */}

                        <SelectField
                            title="Loại khiếu nại"
                            icon={
                                <ShieldAlert
                                    size={
                                        14
                                    }
                                    color="#587C8D"
                                />
                            }
                            value={
                                COMPLAINT_TYPES.find(
                                    (
                                        item,
                                    ) =>
                                        item.value ===
                                        complaintType,
                                )?.label
                            }
                            open={
                                typeOpen
                            }
                            onToggle={() =>
                                setTypeOpen(
                                    (
                                        value,
                                    ) =>
                                        !value,
                                )
                            }
                            options={
                                COMPLAINT_TYPES
                            }
                            onSelect={(
                                value,
                            ) => {
                                setComplaintType(
                                    value,
                                );

                                setTypeOpen(
                                    false,
                                );
                            }}
                        />

                        {/* PRIORITY */}

                        <SelectField
                            title="Mức độ ưu tiên"
                            icon={
                                <AlertCircle
                                    size={
                                        14
                                    }
                                    color="#587C8D"
                                />
                            }
                            value={
                                PRIORITIES.find(
                                    (
                                        item,
                                    ) =>
                                        item.value ===
                                        priority,
                                )?.label
                            }
                            open={
                                priorityOpen
                            }
                            onToggle={() =>
                                setPriorityOpen(
                                    (
                                        value,
                                    ) =>
                                        !value,
                                )
                            }
                            options={
                                PRIORITIES
                            }
                            onSelect={(
                                value,
                            ) => {
                                setPriority(
                                    value,
                                );

                                setPriorityOpen(
                                    false,
                                );
                            }}
                        />

                        {/* TITLE */}

                        <FieldLabel
                            icon={
                                <FileText
                                    size={
                                        14
                                    }
                                    color="#587C8D"
                                />
                            }
                            text="Tiêu đề khiếu nại"
                        />

                        <TextInput
                            value={
                                title
                            }
                            onChangeText={
                                setTitle
                            }
                            placeholder="Ví dụ: Provider đến trễ..."
                            placeholderTextColor="#94A3B8"
                            className="h-12 rounded-xl border border-slate-200 bg-white px-3 text-xs text-[#172033]"
                        />

                        {/* DESCRIPTION */}

                        <FieldLabel
                            icon={
                                <MessageSquare
                                    size={
                                        14
                                    }
                                    color="#587C8D"
                                />
                            }
                            text="Nội dung khiếu nại"
                        />

                        <TextInput
                            value={
                                description
                            }
                            onChangeText={
                                setDescription
                            }
                            multiline
                            textAlignVertical="top"
                            placeholder="Mô tả chi tiết diễn biến sự việc..."
                            placeholderTextColor="#94A3B8"
                            className="min-h-[120px] rounded-xl border border-slate-200 bg-white px-3 py-3 text-xs leading-5 text-[#172033]"
                        />

                        {/* EVIDENCE */}

                        <Text className="mb-2 mt-4 text-[11px] font-bold text-[#64748B]">
                            Minh chứng đính kèm
                        </Text>

                        <Pressable
                            onPress={
                                handleSelectFiles
                            }
                            className="h-14 flex-row items-center justify-center rounded-xl border border-dashed border-[#CBD9E6] bg-slate-50"
                        >
                            <ImagePlus
                                size={
                                    18
                                }
                                color="#587C8D"
                            />

                            <Text className="ml-2 text-xs font-bold text-[#587C8D]">
                                Chọn ảnh minh chứng
                            </Text>
                        </Pressable>

                        {/* IMAGE PREVIEW */}

                        {files.length >
                            0 && (
                            <View className="mt-3 flex-row flex-wrap">
                                {files.map(
                                    (
                                        file,
                                        index,
                                    ) => (
                                        <View
                                            key={`${file.uri}-${index}`}
                                            className="mb-3 mr-3 h-24 w-24 overflow-hidden rounded-xl"
                                        >
                                            <Image
                                                source={{
                                                    uri:
                                                        file.uri,
                                                }}
                                                className="h-full w-full"
                                                resizeMode="cover"
                                            />

                                            <Pressable
                                                onPress={() =>
                                                    handleRemoveFile(
                                                        index,
                                                    )
                                                }
                                                className="absolute right-1 top-1 h-7 w-7 items-center justify-center rounded-full bg-black/60"
                                            >
                                                <Trash2
                                                    size={
                                                        13
                                                    }
                                                    color="#FFFFFF"
                                                />
                                            </Pressable>
                                        </View>
                                    ),
                                )}
                            </View>
                        )}

                        {/* ACTIONS */}

                        <View className="mt-5 flex-row">
                            <Pressable
                                onPress={
                                    onClose
                                }
                                disabled={
                                    submitting
                                }
                                className="mr-2 h-12 flex-1 items-center justify-center rounded-xl border border-slate-200 bg-white"
                            >
                                <Text className="text-xs font-bold text-[#64748B]">
                                    Hủy
                                </Text>
                            </Pressable>

                            <Pressable
                                onPress={
                                    handleSubmit
                                }
                                disabled={
                                    submitting
                                }
                                className="h-12 flex-[1.3] flex-row items-center justify-center rounded-xl bg-[#2F416D]"
                            >
                                {submitting && (
                                    <ActivityIndicator
                                        size="small"
                                        color="#FFFFFF"
                                    />
                                )}

                                <Text className="ml-2 text-xs font-bold text-white">
                                    {submitting
                                        ? "Đang gửi..."
                                        : "Gửi khiếu nại"}
                                </Text>
                            </Pressable>
                        </View>
                    </ScrollView>
                </View>
            </View>
        </Modal>
    );
}

// =====================================================
// FIELD LABEL
// =====================================================

function FieldLabel({
    icon,
    text,
}: FieldLabelProps) {
    return (
        <View className="mb-2 mt-4 flex-row items-center">
            {icon}

            <Text className="ml-1.5 text-[11px] font-bold text-[#64748B]">
                {text}
            </Text>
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
    onToggle,
    options,
    onSelect,
}: SelectFieldProps) {
    return (
        <View className="mt-4">
            <FieldLabel
                icon={
                    icon
                }
                text={
                    title
                }
            />

            <Pressable
                onPress={
                    onToggle
                }
                className="h-12 justify-center rounded-xl border border-slate-200 px-3"
            >
                <Text className="text-xs font-semibold text-[#172033]">
                    {value ??
                        ""}
                </Text>
            </Pressable>

            {open && (
                <View className="mt-2 overflow-hidden rounded-xl border border-slate-200 bg-white">
                    {options.map(
                        (
                            option,
                        ) => (
                            <Pressable
                                key={
                                    option.value
                                }
                                onPress={() =>
                                    onSelect(
                                        option.value,
                                    )
                                }
                                className="border-b border-slate-100 px-3 py-3"
                            >
                                <Text className="text-xs font-semibold text-[#172033]">
                                    {
                                        option.label
                                    }
                                </Text>
                            </Pressable>
                        ),
                    )}
                </View>
            )}
        </View>
    );
}