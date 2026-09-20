import {
    ActivityIndicator,
    Pressable,
    ScrollView,
    Text,
    View,
} from "react-native";

import {
    useEffect,
    useMemo,
    useState,
} from "react";

import {
    AlertCircle,
    ArrowLeft,
    CalendarDays,
    RefreshCcw,
} from "lucide-react-native";

import {
    SafeAreaView,
} from "react-native-safe-area-context";

import type {
    NativeStackScreenProps,
} from "@react-navigation/native-stack";

import {
    getProviderComplaints,
    type ProviderComplaint,
} from "../../../api/ComplaintApi";

import type {
    ProviderStackParamList,
} from "../../../navigation/types";

import ProviderLayout from "../../../layouts/ProviderLayout";
import ProviderHeader from "../../../components/provider/ProviderHeader";

type Props =
    NativeStackScreenProps<
        ProviderStackParamList,
        "ProviderComplaints"
    >;

type ComplaintTab =
    | "ALL"
    | "PENDING"
    | "UNDER_REVIEW"
    | "RESOLVED"
    | "CANCELLED_GROUP";

const TABS: {
    key: ComplaintTab;
    label: string;
}[] = [
    {
        key: "ALL",
        label: "Tất cả",
    },
    {
        key: "PENDING",
        label: "Mới gửi",
    },
    {
        key: "UNDER_REVIEW",
        label: "Đang xem xét",
    },
    {
        key: "RESOLVED",
        label: "Đã xử lý",
    },
    {
        key: "CANCELLED_GROUP",
        label: "Huỷ / Từ chối",
    },
];

export default function ProviderComplaintsScreen({
    navigation,
}: Props) {
    const [
        complaints,
        setComplaints,
    ] = useState<ProviderComplaint[]>([]);

    const [
        loading,
        setLoading,
    ] = useState(true);

    const [
        activeTab,
        setActiveTab,
    ] = useState<ComplaintTab>("ALL");

    const loadComplaints =
        async () => {
            try {
                setLoading(true);

                const response =
                    await getProviderComplaints();

                console.log(
                    "PROVIDER COMPLAINTS DATA:",
                    response.data,
                );

                setComplaints(
                    response.data ?? [],
                );
            } catch (error) {
                console.error(
                    "LOAD PROVIDER COMPLAINTS ERROR:",
                    error,
                );

                setComplaints([]);
            } finally {
                setLoading(false);
            }
        };

    useEffect(() => {
        void loadComplaints();
    }, []);

    const filteredComplaints =
        useMemo(() => {
            if (
                activeTab === "ALL"
            ) {
                return complaints;
            }

            if (
                activeTab ===
                "CANCELLED_GROUP"
            ) {
                return complaints.filter(
                    (item) =>
                        item.status ===
                            "CANCELLED" ||
                        item.status ===
                            "REJECTED",
                );
            }

            return complaints.filter(
                (item) =>
                    item.status ===
                    activeTab,
            );
        }, [
            complaints,
            activeTab,
        ]);

    const getCount = (
        tab: ComplaintTab,
    ) => {
        if (
            tab === "ALL"
        ) {
            return complaints.length;
        }

        if (
            tab ===
                "CANCELLED_GROUP"
        ) {
            return complaints.filter(
                (item) =>
                    item.status ===
                        "CANCELLED" ||
                    item.status ===
                        "REJECTED",
            ).length;
        }

        return complaints.filter(
            (item) =>
                item.status === tab,
        ).length;
    };

    return (
        <ProviderLayout>
            <ProviderHeader/>

            <View className="flex-1 bg-[#F5EFEB]">
                <ScrollView
                    showsVerticalScrollIndicator={false}
                    contentContainerStyle={{
                        paddingBottom: 36,
                    }}
                >
                    {/* PAGE HEADER */}
                    <View className="px-5 pb-4 pt-6">
                        <View className="flex-row items-start">
                            {/* BACK */}
                            <Pressable
                                onPress={() => navigation.goBack()}
                                className="
                                    mr-3
                                    mt-0.5
                                    h-10
                                    w-10
                                    items-center
                                    justify-center
                                    rounded-xl
                                    border
                                    border-border
                                    bg-white
                                    active:opacity-70
                                "
                            >
                                <ArrowLeft
                                    size={22}
                                    color="#2F416D"
                                />
                            </Pressable>

                            {/* TITLE */}
                            <View className="flex-1 pr-3">
                                <Text className="text-[24px] font-black text-primary">
                                    Quản lý khiếu nại
                                </Text>

                                <Text className="mt-1.5 text-[12px] leading-5 text-text-secondary">
                                    Theo dõi nội dung, bằng chứng và phản hồi các khiếu nại từ khách hàng.
                                </Text>
                            </View>

                            {/* REFRESH */}
                            <Pressable
                                disabled={loading}
                                onPress={() =>
                                    void loadComplaints()
                                }
                                className="
                                    mt-0.5
                                    h-10
                                    w-10
                                    items-center
                                    justify-center
                                    rounded-xl
                                    border
                                    border-border
                                    bg-white
                                    active:bg-slate-50
                                    disabled:opacity-50
                                "
                            >
                                {loading ? (
                                    <ActivityIndicator
                                        size="small"
                                        color="#2F416D"
                                    />
                                ) : (
                                    <RefreshCcw
                                        size={18}
                                        color="#2F416D"
                                    />
                                )}
                            </Pressable>
                        </View>
                    </View>

                    {/* TABS */}
                    <ScrollView
                        horizontal
                        showsHorizontalScrollIndicator={false}
                        className="mt-1"
                        contentContainerStyle={{
                            paddingHorizontal: 20,
                            gap: 8,
                        }}
                    >
                        {TABS.map((tab) => {
                            const selected =
                                activeTab === tab.key;

                            return (
                                <Pressable
                                    key={tab.key}
                                    onPress={() =>
                                        setActiveTab(tab.key)
                                    }
                                    className={`
                                        rounded-full
                                        border
                                        px-3.5
                                        py-2
                                        ${
                                            selected
                                                ? "border-primary bg-primary"
                                                : "border-border bg-white"
                                        }
                                    `}
                                >
                                    <Text
                                        className={`text-[11px] font-bold ${
                                            selected
                                                ? "text-white"
                                                : "text-text-secondary"
                                        }`}
                                    >
                                        {tab.label}{" "}
                                        ({getCount(tab.key)})
                                    </Text>
                                </Pressable>
                            );
                        })}
                    </ScrollView>

                    {/* LOADING */}
                    {loading && (
                        <View className="items-center px-5 py-12">
                            <ActivityIndicator
                                size="large"
                                color="#2F416D"
                            />

                            <Text className="mt-3 text-[12px] text-text-secondary">
                                Đang tải khiếu nại...
                            </Text>
                        </View>
                    )}

                    {/* EMPTY */}
                    {!loading &&
                        filteredComplaints.length === 0 && (
                            <View className="mx-5 items-center rounded-2xl border border-border bg-white px-5 py-10">
                                <AlertCircle
                                    size={30}
                                    color="#94A3B8"
                                />

                                <Text className="mt-3 text-[13px] font-bold text-text">
                                    Không có khiếu nại
                                </Text>

                                <Text className="mt-1 text-center text-[11px] text-text-secondary">
                                    Không tìm thấy khiếu nại phù hợp.
                                </Text>
                            </View>
                        )}

                    {/* DANH SÁCH COMPLAINT */}
                    {!loading &&
                        filteredComplaints.length > 0 && (
                            <View className="mt-6 gap-3 px-5">
                                {filteredComplaints.map(
                                    (complaint) => (
                                        <ComplaintCard
                                            key={
                                                complaint.complaintId
                                            }
                                            complaint={
                                                complaint
                                            }
                                            onPress={() =>
                                                navigation.navigate(
                                                    "ProviderComplaintDetail",
                                                    {
                                                        complaintId:
                                                            complaint.complaintId,
                                                    },
                                                )
                                            }
                                        />
                                    ),
                                )}
                            </View>
                        )}
                </ScrollView>
            </View>
        </ProviderLayout>
    );
}

function ComplaintCard({
    complaint,
    onPress,
}: {
    complaint: ProviderComplaint;
    onPress: () => void;
}) {
    return (
        <Pressable
            onPress={onPress}
            className="
                mb-3
                overflow-hidden
                rounded-2xl
                border
                border-[#DDE5EC]
                bg-white
                active:opacity-80
            "
        >
            <View className="flex-row items-center justify-between border-b border-[#EDF1F4] bg-[#FAFAFA] px-4 py-3">
                <Text className="text-[11px] font-bold text-[#2F416D]">
                    Khiếu nại #
                    {
                        complaint.complaintId
                    }
                </Text>

                <StatusBadge
                    status={
                        complaint.status
                    }
                />
            </View>

            <View className="p-4">
                <Text
                    numberOfLines={2}
                    className="text-[14px] font-bold leading-5 text-[#1E293B]"
                >
                    {complaint.title ??
                        "Khiếu nại không có tiêu đề"}
                </Text>

                <Text
                    numberOfLines={2}
                    className="mt-2 text-[11px] leading-5 text-[#587C8D]"
                >
                    {complaint.description ??
                        "Không có nội dung mô tả."}
                </Text>

                <View className="mt-3 flex-row flex-wrap gap-2">
                    <MiniBadge
                        text={getTypeLabel(
                            complaint.complaintType,
                        )}
                    />

                    <PriorityBadge
                        priority={
                            complaint.priority
                        }
                    />
                </View>

                <View className="mt-4 flex-row items-center justify-between border-t border-[#EDF1F4] pt-3">
                    <View className="flex-row items-center">
                        <CalendarDays
                            size={13}
                            color="#587C8D"
                        />

                        <Text className="ml-1.5 text-[10px] text-[#587C8D]">
                            {formatDateTime(
                                complaint.createdAt,
                            )}
                        </Text>
                    </View>

                    <Text className="text-[10px] font-bold text-[#2F416D]">
                        Đơn #
                        {
                            complaint.bookingId
                        }
                    </Text>
                </View>
            </View>
        </Pressable>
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
        "text-slate-500";

    if (
        normalized === "OPEN" ||
        normalized === "PENDING"
    ) {
        label = "Mới gửi";
        bg = "bg-orange-50";
        text =
            "text-orange-600";
    }

    if (
        normalized ===
        "UNDER_REVIEW"
    ) {
        label =
            "Đang xem xét";
        bg = "bg-blue-50";
        text =
            "text-blue-600";
    }

    if (
        normalized ===
        "RESOLVED"
    ) {
        label = "Đã xử lý";
        bg =
            "bg-emerald-50";
        text =
            "text-emerald-600";
    }

    if (
        normalized ===
        "REJECTED"
    ) {
        label = "Từ chối";
    }

    if (
        normalized ===
        "CANCELLED"
    ) {
        label = "Đã huỷ";
    }

    return (
        <View
            className={`rounded-full px-2.5 py-1 ${bg}`}
        >
            <Text
                className={`text-[9px] font-bold ${text}`}
            >
                {label}
            </Text>
        </View>
    );
}

function PriorityBadge({
    priority,
}: {
    priority?: string | null;
}) {
    const normalized =
        String(priority ?? "")
            .trim()
            .toUpperCase();

    let label =
        normalized ||
        "Trung bình";

    let bg =
        "bg-slate-100";

    let text =
        "text-slate-500";

    if (
        normalized === "LOW"
    ) {
        label = "Thấp";
    }

    if (
        normalized ===
        "MEDIUM"
    ) {
        label = "Trung bình";
        bg =
            "bg-orange-50";
        text =
            "text-orange-600";
    }

    if (
        normalized === "HIGH"
    ) {
        label = "Cao";
        bg =
            "bg-orange-50";
        text =
            "text-orange-700";
    }

    if (
        normalized ===
        "URGENT"
    ) {
        label = "Khẩn cấp";
        bg = "bg-red-50";
        text = "text-red-600";
    }

    return (
        <View
            className={`rounded-lg px-2 py-1 ${bg}`}
        >
            <Text
                className={`text-[9px] font-bold ${text}`}
            >
                {label}
            </Text>
        </View>
    );
}

function MiniBadge({
    text,
}: {
    text: string;
}) {
    return (
        <View className="rounded-lg border border-[#DDE5EC] bg-[#F8FAFC] px-2 py-1">
            <Text className="text-[9px] font-bold text-[#587C8D]">
                {text}
            </Text>
        </View>
    );
}

function getTypeLabel(
    value?: string | null,
) {
    switch (
        String(value ?? "")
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

        default:
            return "Khác";
    }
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