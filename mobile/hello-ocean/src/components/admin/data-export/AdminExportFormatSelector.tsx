import {
    FileSpreadsheet,
    FileText,
    Table2,
} from "lucide-react-native";

import {
    Pressable,
    Text,
    View,
} from "react-native";

export type ExportFormat =
    | "XLSX"
    | "CSV"
    | "PDF";

type Props = {
    value: ExportFormat;

    onChange: (
        value: ExportFormat,
    ) => void;
};

const FORMATS = [
    {
        value: "XLSX" as const,
        label: "Excel",
        extension: ".xlsx",
        icon: FileSpreadsheet,
    },
    {
        value: "CSV" as const,
        label: "CSV",
        extension: ".csv",
        icon: Table2,
    },
    {
        value: "PDF" as const,
        label: "PDF",
        extension: ".pdf",
        icon: FileText,
    },
];

export default function AdminExportFormatSelector({
    value,
    onChange,
}: Props) {
    return (
        <View className="flex-row gap-2">
            {FORMATS.map(
                (item) => {
                    const Icon =
                        item.icon;

                    const active =
                        item.value ===
                        value;

                    return (
                        <Pressable
                            key={
                                item.value
                            }
                            onPress={() => {
                                onChange(
                                    item.value,
                                );
                            }}
                            className={`flex-1 items-center rounded-2xl border px-2 py-4 ${active
                                ? "border-[#587C8D] bg-[#587C8D]/5"
                                : "border-border bg-white"
                                }`}
                        >
                            <View
                                className={`h-10 w-10 items-center justify-center rounded-xl ${active
                                    ? "bg-[#587C8D]"
                                    : "bg-sky"
                                    }`}
                            >
                                <Icon
                                    size={
                                        19
                                    }
                                    color={
                                        active
                                            ? "#FFFFFF"
                                            : "#2F416D"
                                    }
                                />
                            </View>

                            <Text
                                className={`mt-2 text-xs font-black ${active
                                    ? "text-[#587C8D]"
                                    : "text-text"
                                    }`}
                            >
                                {
                                    item.label
                                }
                            </Text>

                            <Text className="mt-0.5 text-[10px] text-text-secondary">
                                {
                                    item.extension
                                }
                            </Text>
                        </Pressable>
                    );
                },
            )}
        </View>
    );
}
