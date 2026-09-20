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
    CalendarDays,
    RefreshCcw,
} from "lucide-react-native";

import {
    SafeAreaView,
} from "react-native-safe-area-context";

import type {
    NativeStackScreenProps,
} from "@react-navigation/native-stack";

import StaffHeader from "../../../components/staff/StaffHeader";

import {
    getStaffComplaints,
    type StaffComplaint,
} from "../../../api/ComplaintApi";

import type {
    StaffStackParamList,
} from "../../../navigation/types";

type Props =
    NativeStackScreenProps<
        StaffStackParamList,
        "StaffComplaints"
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

export default function StaffComplaintsScreen({
    navigation,
}: Props) {
    const [
        complaints,
        setComplaints,
    ] = useState<StaffComplaint[]>([]);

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
                    await getStaffComplaints();

                console.log(
                    "STAFF COMPLAINTS DATA:",
                    response.data,
                );

                setComplaints(
                    Array.isArray(response.data)
                        ? response.data
                        : [],
                );
            } catch (error) {
                console.error(
                    "LOAD STAFF COMPLAINTS ERROR:",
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

    /* =====================================================
     * FILTER
     * =================================================== */

    const filteredComplaints =
        useMemo(() => {
            if (
                activeTab === "ALL"
            ) {
                return complaints;
            }

            if (
                activeTab ===
                "PENDING"
            ) {
                return complaints.filter(
                    (item) =>
                        item.status ===
                            "PENDING" ||
                        item.status ===
                            "OPEN",
                );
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
            tab === "PENDING"
        ) {
            return complaints.filter(
                (item) =>
                    item.status ===
                        "PENDING" ||
                    item.status ===
                        "OPEN",
            ).length;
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
                item.status ===
                tab,
        ).length;
    };

    return (
        <SafeAreaView
            edges={["top", "left", "right"]}
            className="flex-1 bg-[#F5EFEB]"
        >
            <StaffHeader />

            <View className="flex-1 bg-[#F5EFEB]">
                <ScrollView
                    showsVerticalScrollIndicator={false}
                    contentContainerStyle={{
                        paddingBottom: 40,
                    }}
                >
                    {/* PAGE HEADER */}
                    <View className="px-5 pb-4 pt-6">
                        <View className="flex-row items-start justify-between">
                            <View className="flex-1 pr-3">
                                <Text className="text-[24px] font-black text-[#2F416D]">
                                    Quản lý khiếu nại
                                </Text>

                                <Text className="mt-1.5 text-[12px] leading-5 text-[#587C8D]">
                                    Theo dõi và phản hồi các khiếu nại được phân công cho bạn.
                                </Text>
                            </View>

                            <Pressable
                                disabled={loading}
                                onPress={() =>
                                    void loadComplaints()
                                }
                                className="h-10 w-10 items-center justify-center rounded-xl border border-[#DDE5EC] bg-white active:bg-slate-50 disabled:opacity-50"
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
                                                ? "border-[#2F416D] bg-[#2F416D]"
                                                : "border-[#DDE5EC] bg-white"
                                        }
                                    `}
                                >
                                    <Text
                                        className={`text-[11px] font-bold ${
                                            selected
                                                ? "text-white"
                                                : "text-[#587C8D]"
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

                            <Text className="mt-3 text-[12px] text-[#587C8D]">
                                Đang tải khiếu nại...
                            </Text>
                        </View>
                    )}

                    {/* EMPTY */}
                    {!loading &&
                        filteredComplaints.length === 0 && (
                            <View className="mx-5 mt-6 items-center rounded-2xl border border-[#DDE5EC] bg-white px-5 py-10">
                                <View className="h-12 w-12 items-center justify-center rounded-full bg-[#F1F5F9]">
                                    <AlertCircle
                                        size={24}
                                        color="#94A3B8"
                                    />
                                </View>

                                <Text className="mt-3 text-[13px] font-bold text-[#1E293B]">
                                    Không có khiếu nại
                                </Text>

                                <Text className="mt-1 text-center text-[11px] leading-5 text-[#587C8D]">
                                    Không tìm thấy khiếu nại phù hợp với trạng thái này.
                                </Text>
                            </View>
                        )}

                    {/* COMPLAINT LIST */}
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
                                                    "StaffComplaintDetail",
                                                    {
                                                        complaintId:
                                                            complaint.complaintId,
                                                        complaint,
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
        </SafeAreaView>
    );
}

/* =========================================================
 * COMPLAINT CARD
 * ======================================================= */

function ComplaintCard({
    complaint,
    onPress,
}: {
    complaint: StaffComplaint;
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
            {/* CARD HEADER */}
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

            {/* CARD BODY */}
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

                {/* TYPE + PRIORITY */}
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

                {/* FOOTER */}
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

/* =========================================================
 * STATUS BADGE
 * ======================================================= */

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
        bg = "bg-red-50";
        text = "text-red-500";
    }

    if (
        normalized ===
        "CANCELLED"
    ) {
        label = "Đã huỷ";
        bg = "bg-slate-100";
        text =
            "text-slate-600";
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

/* =========================================================
 * PRIORITY BADGE
 * ======================================================= */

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
        bg = "bg-orange-50";
        text =
            "text-orange-600";
    }

    if (
        normalized === "HIGH"
    ) {
        label = "Cao";
        bg = "bg-orange-50";
        text =
            "text-orange-700";
    }

    if (
        normalized ===
        "URGENT"
    ) {
        label = "Khẩn cấp";
        bg = "bg-red-50";
        text =
            "text-red-600";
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

/* =========================================================
 * MINI BADGE
 * ======================================================= */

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

/* =========================================================
 * HELPERS
 * ======================================================= */

function getTypeLabel(
    value?: string | null,
) {
    switch (
        String(value ?? "")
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
                value ??
                "Khác"
            );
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