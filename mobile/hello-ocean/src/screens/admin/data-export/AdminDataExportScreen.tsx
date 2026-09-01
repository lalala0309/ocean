import {
    Download,
    Info
} from "lucide-react-native";

import {
    Pressable,
    Switch,
    Text,
    View,
} from "react-native";

import {
    useState,
} from "react";

import {
    useNavigation,
} from "@react-navigation/native";

import type {
    NativeStackNavigationProp,
} from "@react-navigation/native-stack";

import AdminScreenContainer from "../../../components/admin/AdminScreenContainer";
import AdminSection from "../../../components/admin/AdminSection";
import AdminPageHeader from "../../../components/admin/common/AdminPageHeader";

import AdminExportDataTypeSelector, {
    type ExportDataType,
} from "../../../components/admin/data-export/AdminExportDataTypeSelector";

import AdminExportFormatSelector, {
    type ExportFormat,
} from "../../../components/admin/data-export/AdminExportFormatSelector";

import AdminExportDateRangePicker, {
    type ExportPeriod,
} from "../../../components/admin/data-export/AdminExportDateRangePicker";

import AdminExportHistoryItem, {
    type ExportHistoryItemData,
} from "../../../components/admin/data-export/AdminExportHistoryItem";

import AdminLayout from "../../../layouts/AdminLayout";

import type {
    AdminStackParamList,
} from "../../../navigation/types";

type AdminNavigationProp =
    NativeStackNavigationProp<
        AdminStackParamList
    >;

const MOCK_HISTORY: ExportHistoryItemData[] =
    [
        {
            id: "EXP-0089",

            name:
                "bookings_01-08_08-08-2026",

            format:
                "XLSX",

            createdAt:
                "08/08/2026 · 22:40",

            size:
                "1,8 MB",

            status:
                "COMPLETED",
        },

        {
            id: "EXP-0088",

            name:
                "payments_01-08_08-08-2026",

            format:
                "CSV",

            createdAt:
                "08/08/2026 · 21:12",

            size:
                "842 KB",

            status:
                "COMPLETED",
        },

        {
            id: "EXP-0087",

            name:
                "complaints_08-2026",

            format:
                "PDF",

            createdAt:
                "08/08/2026 · 20:50",

            status:
                "PROCESSING",
        },
    ];

export default function AdminDataExportScreen() {
    const navigation =
        useNavigation<AdminNavigationProp>();

    const [
        dataType,
        setDataType,
    ] =
        useState<ExportDataType>(
            "BOOKINGS",
        );

    const [
        format,
        setFormat,
    ] =
        useState<ExportFormat>(
            "XLSX",
        );

    const [
        period,
        setPeriod,
    ] =
        useState<ExportPeriod>(
            "30D",
        );

    const [
        includeHeader,
        setIncludeHeader,
    ] =
        useState(true);

    const [
        includeArchived,
        setIncludeArchived,
    ] =
        useState(false);

    const [
        startDate,
        setStartDate,
    ] = useState(() => {
        const date =
            new Date();

        date.setDate(
            date.getDate() -
            29,
        );

        date.setHours(
            0,
            0,
            0,
            0,
        );

        return date;
    });

    const [
        endDate,
        setEndDate,
    ] = useState(() => {
        const date =
            new Date();

        date.setHours(
            23,
            59,
            59,
            999,
        );

        return date;
    });

    const handleExport = () => {
        console.log(
            "EXPORT DATA:",
            {
                dataType,
                format,
                period,
                startDate,
                endDate,
                includeHeader,
                includeArchived,
            },
        );
    };

    return (
        <AdminLayout>
            <AdminPageHeader
                title="Xuất dữ liệu"
                subtitle="Tạo và quản lý file dữ liệu"
                onBack={() => {
                    navigation.goBack();
                }}
            />

            <AdminScreenContainer>
                {/* Heading */}
                <View className="mb-6">
                    <Text className="text-2xl font-black text-text">
                        Xuất dữ liệu
                    </Text>

                    <Text className="mt-2 text-sm leading-5 text-text-secondary">
                        Chọn dữ liệu, khoảng
                        thời gian và định dạng
                        file cần xuất.
                    </Text>
                </View>


                {/* Data type */}
                <View className="mb-6">
                    <Text className="mb-2 text-sm font-bold text-text">
                        Loại dữ liệu
                    </Text>

                    <AdminExportDataTypeSelector
                        value={
                            dataType
                        }
                        onChange={
                            setDataType
                        }
                    />

                    <Text className="mt-2 text-[11px] leading-5 text-text-secondary">
                        Chọn nhóm dữ liệu cần xuất.
                    </Text>
                </View>

                {/* Date range */}
                <AdminSection
                    title="Khoảng thời gian"
                    description="Giới hạn dữ liệu theo thời gian phát sinh"
                >
                    <AdminExportDateRangePicker
                        startDate={
                            startDate
                        }
                        endDate={
                            endDate
                        }
                        period={
                            period
                        }
                        onChange={(
                            data,
                        ) => {
                            setStartDate(
                                data.startDate,
                            );

                            setEndDate(
                                data.endDate,
                            );

                            setPeriod(
                                data.period,
                            );
                        }}
                    />
                </AdminSection>

                {/* Format */}
                <AdminSection
                    title="Định dạng file"
                    description="Chọn định dạng phù hợp với mục đích sử dụng"
                >
                    <AdminExportFormatSelector
                        value={
                            format
                        }
                        onChange={
                            setFormat
                        }
                    />
                </AdminSection>

                {/* Options */}
                <AdminSection
                    title="Tùy chọn"
                    description="Thiết lập nội dung file xuất"
                >
                    <View className="overflow-hidden rounded-2xl border border-border bg-white">
                        <OptionRow
                            title="Bao gồm tiêu đề cột"
                            description="Thêm tên trường ở dòng đầu của file"
                            value={
                                includeHeader
                            }
                            onChange={
                                setIncludeHeader
                            }
                        />

                        <OptionRow
                            title="Bao gồm dữ liệu lưu trữ"
                            description="Xuất cả bản ghi đã đóng hoặc lưu trữ"
                            value={
                                includeArchived
                            }
                            onChange={
                                setIncludeArchived
                            }
                            showDivider={
                                false
                            }
                        />
                    </View>
                </AdminSection>

                {/* Preview */}
                <AdminSection
                    title="Tóm tắt yêu cầu"
                    description="Kiểm tra trước khi tạo file"
                >
                    <View className="overflow-hidden rounded-2xl border border-border bg-white">
                        <SummaryRow
                            label="Dữ liệu"
                            value={getDataTypeLabel(
                                dataType,
                            )}
                        />

                        <SummaryRow
                            label="Thời gian"
                            value={`${formatDate(
                                startDate,
                            )} - ${formatDate(
                                endDate,
                            )}`}
                        />

                        <SummaryRow
                            label="Định dạng"
                            value={
                                format
                            }
                        />

                        <SummaryRow
                            label="Trạng thái lưu trữ"
                            value={
                                includeArchived
                                    ? "Bao gồm"
                                    : "Không bao gồm"
                            }
                            showDivider={
                                false
                            }
                        />
                    </View>
                </AdminSection>

                {/* Notice */}
                <View className="mb-4 flex-row items-start gap-3 rounded-2xl border border-sky bg-sky/30 p-4">
                    <Info
                        size={18}
                        color="#2F416D"
                    />

                    <Text className="flex-1 text-xs leading-5 text-text-secondary">
                        File xuất có thể chứa
                        dữ liệu quản trị. Chỉ
                        sử dụng cho mục đích
                        nghiệp vụ và không
                        chia sẻ ngoài phạm vi
                        được phép.
                    </Text>
                </View>

                {/* Export */}
                <Pressable
                    onPress={
                        handleExport
                    }
                    className="mb-7 flex-row items-center justify-center gap-2 rounded-xl bg-[#587C8D] px-4 py-4 active:opacity-90"
                >
                    <Download
                        size={19}
                        color="#FFFFFF"
                    />

                    <Text className="text-sm font-black text-white">
                        Tạo file xuất dữ liệu
                    </Text>
                </Pressable>

                {/* History */}
                <AdminSection
                    title="Lịch sử xuất dữ liệu"
                    description="Các file được tạo gần đây"
                >
                    <View className="overflow-hidden rounded-2xl border border-border bg-white">
                        {MOCK_HISTORY.map(
                            (item) => (
                                <AdminExportHistoryItem
                                    key={
                                        item.id
                                    }
                                    item={
                                        item
                                    }
                                    onPress={() => {
                                        console.log(
                                            "Tải:",
                                            item.id,
                                        );
                                    }}
                                />
                            ),
                        )}
                    </View>
                </AdminSection>
            </AdminScreenContainer>
        </AdminLayout>
    );
}

/* =========================
   OPTION
========================= */

function OptionRow({
    title,
    description,
    value,
    onChange,
    showDivider = true,
}: {
    title: string;

    description: string;

    value: boolean;

    onChange: (
        value: boolean,
    ) => void;

    showDivider?: boolean;
}) {
    return (
        <View
            className={`flex-row items-center gap-4 px-4 py-4 ${showDivider
                ? "border-b border-border"
                : ""
                }`}
        >
            <View className="flex-1">
                <Text className="text-sm font-bold text-text">
                    {title}
                </Text>

                <Text className="mt-1 text-xs leading-5 text-text-secondary">
                    {
                        description
                    }
                </Text>
            </View>

            <Switch
                value={
                    value
                }
                onValueChange={
                    onChange
                }
                trackColor={{
                    false:
                        "#E2E8F0",
                    true:
                        "#CBD9E6",
                }}
                thumbColor={
                    value
                        ? "#587C8D"
                        : "#FFFFFF"
                }
            />
        </View>
    );
}

/* =========================
   SUMMARY
========================= */

function SummaryRow({
    label,
    value,
    showDivider = true,
}: {
    label: string;

    value: string;

    showDivider?: boolean;
}) {
    return (
        <View
            className={`flex-row items-center justify-between gap-4 px-4 py-4 ${showDivider
                ? "border-b border-border"
                : ""
                }`}
        >
            <Text className="text-xs font-semibold text-text-secondary">
                {label}
            </Text>

            <Text
                numberOfLines={
                    2
                }
                className="max-w-[65%] text-right text-sm font-bold text-text"
            >
                {value}
            </Text>
        </View>
    );
}

function getDataTypeLabel(
    type: ExportDataType,
) {
    switch (type) {
        case "USERS":
            return "Người dùng";

        case "PROVIDERS":
            return "Nhà cung cấp";

        case "BOOKINGS":
            return "Booking";

        case "PAYMENTS":
            return "Thanh toán";

        case "REVIEWS":
            return "Đánh giá";

        case "COMPLAINTS":
            return "Khiếu nại & tranh chấp";
    }
}

function formatDate(
    date: Date,
) {
    return date.toLocaleDateString(
        "vi-VN",
    );
}
