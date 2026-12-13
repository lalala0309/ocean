import {
    apiDate,
    DISPLAY_TIME_ZONE,
} from "../../../utils/dateTime";

import {
    ActivityIndicator,
    FlatList,
    Pressable,
    RefreshControl,
    ScrollView,
    Text,
    TextInput,
    View,
} from "react-native";

import {
    useCallback,
    useMemo,
    useRef,
    useState,
} from "react";

import {
    AlertCircle,
    ArrowLeft,
    CalendarDays,
    RefreshCcw,
    Search,
    X,
} from "lucide-react-native";

import {
    useFocusEffect,
} from "@react-navigation/native";

import type {
    NativeStackScreenProps,
} from "@react-navigation/native-stack";

import ProviderLayout from "../../../layouts/ProviderLayout";
import ProviderHeader from "../../../components/provider/ProviderHeader";

import {
    getProviderComplaints,
    type ProviderComplaint,
} from "../../../api/ComplaintApi";

import type {
    ProviderStackParamList,
} from "../../../navigation/types";

type Props =
    NativeStackScreenProps<
        ProviderStackParamList,
        "ProviderComplaints"
    >;

/* =========================================================
 * TABS
 * Theo đúng trạng thái backend (ComplaintStatus):
 * PENDING, WAITING_PROVIDER_RESPONSE, UNDER_REVIEW,
 * RESOLVED, CLOSED, REJECTED. CANCELLED backend đã loại sẵn.
 * ======================================================= */

type ComplaintTab =
    | "ALL"
    | "PENDING"
    | "WAITING"
    | "UNDER_REVIEW"
    | "DONE"
    | "REJECTED";

const TABS: {
    key: ComplaintTab;
    label: string;
}[] = [
    { key: "ALL", label: "Tất cả" },
    { key: "PENDING", label: "Mới gửi" },
    { key: "WAITING", label: "Chờ phản hồi" },
    { key: "UNDER_REVIEW", label: "Đang xem xét" },
    { key: "DONE", label: "Đã xử lý" },
    { key: "REJECTED", label: "Từ chối / Hủy" },
];

const TAB_STATUSES: Record<
    Exclude<ComplaintTab, "ALL">,
    string[]
> = {
    PENDING: ["PENDING", "OPEN"],
    WAITING: ["WAITING_PROVIDER_RESPONSE"],
    UNDER_REVIEW: ["UNDER_REVIEW"],
    DONE: ["RESOLVED", "CLOSED"],
    REJECTED: ["REJECTED", "CANCELLED"],
};

// Mỗi lần tải 10 khiếu nại, cuộn gần cuối mới tải trang kế.
const PAGE_SIZE = 10;

function matchesTab(
    complaint: ProviderComplaint,
    tab: ComplaintTab,
) {
    if (tab === "ALL") {
        return true;
    }

    const status =
        String(complaint.status ?? "")
            .trim()
            .toUpperCase();

    return TAB_STATUSES[tab].includes(status);
}

function matchesKeyword(
    complaint: ProviderComplaint,
    keyword: string,
) {
    if (!keyword) {
        return true;
    }

    const searchable = [
        complaint.complaintId,
        complaint.bookingId,
        complaint.title,
        complaint.description,
        complaint.serviceName,
        complaint.packageName,
        getTypeLabel(complaint.complaintType),
    ]
        .filter(
            (value) =>
                value !== null &&
                value !== undefined,
        )
        .map(String)
        .join(" ")
        .toLowerCase();

    return searchable.includes(keyword);
}

function getErrorMessage(
    error: any,
    fallback: string,
) {
    return (
        error?.response?.data?.message ??
        error?.message ??
        fallback
    );
}

export default function ProviderComplaintsScreen({
    navigation,
}: Props) {
    const [
        complaints,
        setComplaints,
    ] = useState<ProviderComplaint[]>([]);

    const [
        page,
        setPage,
    ] = useState(0);

    const [
        hasMore,
        setHasMore,
    ] = useState(true);

    const [
        loading,
        setLoading,
    ] = useState(true);

    const [
        refreshing,
        setRefreshing,
    ] = useState(false);

    const [
        loadingMore,
        setLoadingMore,
    ] = useState(false);

    const [
        error,
        setError,
    ] = useState("");

    const [
        activeTab,
        setActiveTab,
    ] = useState<ComplaintTab>("ALL");

    const [
        searchText,
        setSearchText,
    ] = useState("");

    // Chặn gọi trùng khi onEndReached bắn nhiều lần.
    const requestingRef = useRef(false);

    /* =====================================================
     * LOAD
     * =================================================== */

    const loadFirstPage =
        useCallback(
            async (
                mode: "initial" | "refresh" = "initial",
            ) => {
                if (requestingRef.current) {
                    return;
                }

                requestingRef.current = true;

                try {
                    if (mode === "refresh") {
                        setRefreshing(true);
                    } else {
                        setLoading(true);
                    }

                    setError("");

                    const response =
                        await getProviderComplaints({
                            page: 0,
                            size: PAGE_SIZE,
                        });

                    const data =
                        Array.isArray(response.data)
                            ? response.data
                            : [];

                    setComplaints(data);
                    setPage(0);
                    setHasMore(
                        data.length === PAGE_SIZE,
                    );
                } catch (err) {
                    console.error(
                        "LOAD PROVIDER COMPLAINTS ERROR:",
                        err,
                    );

                    setError(
                        getErrorMessage(
                            err,
                            "Không thể tải danh sách khiếu nại.",
                        ),
                    );
                } finally {
                    requestingRef.current = false;
                    setLoading(false);
                    setRefreshing(false);
                }
            },
            [],
        );

    const loadMore =
        useCallback(async () => {
            if (
                requestingRef.current ||
                !hasMore ||
                loading
            ) {
                return;
            }

            requestingRef.current = true;

            try {
                setLoadingMore(true);

                const nextPage = page + 1;

                const response =
                    await getProviderComplaints({
                        page: nextPage,
                        size: PAGE_SIZE,
                    });

                const data =
                    Array.isArray(response.data)
                        ? response.data
                        : [];

                setComplaints((previous) => {
                    const ids = new Set(
                        previous.map(
                            (item) =>
                                item.complaintId,
                        ),
                    );

                    return [
                        ...previous,
                        ...data.filter(
                            (item) =>
                                !ids.has(
                                    item.complaintId,
                                ),
                        ),
                    ];
                });

                setPage(nextPage);
                setHasMore(
                    data.length === PAGE_SIZE,
                );
            } catch (err) {
                console.error(
                    "LOAD MORE PROVIDER COMPLAINTS ERROR:",
                    err,
                );

                setError(
                    getErrorMessage(
                        err,
                        "Không thể tải thêm khiếu nại.",
                    ),
                );
            } finally {
                requestingRef.current = false;
                setLoadingMore(false);
            }
        }, [hasMore, loading, page]);

    // Mỗi lần quay lại màn này (ví dụ sau khi gửi phản hồi)
    // thì tải lại trang đầu, giống web tải lại sau khi phản hồi.
    useFocusEffect(
        useCallback(() => {
            void loadFirstPage();
        }, [loadFirstPage]),
    );

    /* =====================================================
     * FILTER + SEARCH (trên các trang đã tải)
     * =================================================== */

    const filteredComplaints =
        useMemo(() => {
            const keyword =
                searchText.trim().toLowerCase();

            return complaints.filter(
                (item) =>
                    matchesTab(item, activeTab) &&
                    matchesKeyword(item, keyword),
            );
        }, [
            complaints,
            activeTab,
            searchText,
        ]);

    const getCount = (
        tab: ComplaintTab,
    ) =>
        complaints.filter((item) =>
            matchesTab(item, tab),
        ).length;

    /* =====================================================
     * HEADER CỦA DANH SÁCH
     * =================================================== */

    const listHeader = (
        <View>
            {/* PAGE HEADER */}
            <View className="px-4 pb-3 pt-4">
                <View className="flex-row items-center justify-between">
                    <Pressable
                        onPress={() => navigation.goBack()}
                        className="mr-3 h-10 w-10 items-center justify-center rounded-xl border active:opacity-70"
                        style={{
                            backgroundColor: "#FFFFFF",
                            borderColor: "#D9E6F2",
                        }}
                        accessibilityLabel="Quay lại"
                    >
                        <ArrowLeft
                            size={18}
                            color="#2F416D"
                        />
                    </Pressable>

                    <View className="flex-1 pr-3">
                        <Text className="text-[19px] font-bold text-[#2F416D]">
                            Quản lý khiếu nại
                        </Text>

                        <Text className="mt-1 text-[11px] text-[#475569]">
                            Theo dõi nội dung, minh chứng và phản hồi các khiếu nại từ khách hàng.
                        </Text>
                    </View>

                    <Pressable
                        disabled={loading || refreshing}
                        onPress={() =>
                            void loadFirstPage("refresh")
                        }
                        className="h-10 w-10 items-center justify-center rounded-xl border border-[#D9E6F2] bg-white active:bg-slate-50 disabled:opacity-50"
                    >
                        {loading || refreshing ? (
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

            {/* SEARCH */}
            <View className="mx-4 mb-3 flex-row items-center rounded-xl border border-[#D9E6F2] bg-white px-3">
                <Search
                    size={16}
                    color="#8196A0"
                />

                <TextInput
                    value={searchText}
                    onChangeText={setSearchText}
                    placeholder="Tìm theo mã, mã đơn, tiêu đề, nội dung..."
                    placeholderTextColor="#94A3B8"
                    className="ml-2 flex-1 py-2.5 text-[12px] text-[#2F416D]"
                    returnKeyType="search"
                />

                {searchText.length > 0 && (
                    <Pressable
                        onPress={() =>
                            setSearchText("")
                        }
                        hitSlop={8}
                    >
                        <X
                            size={16}
                            color="#8196A0"
                        />
                    </Pressable>
                )}
            </View>

            {/* TABS */}
            <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={{
                    paddingHorizontal: 16,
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
                            className={`rounded-lg border px-3 py-2 ${
                                selected
                                    ? "border-[#2F416D] bg-[#2F416D]"
                                    : "border-[#D9E6F2] bg-white"
                            }`}
                        >
                            <Text
                                className={`text-[11px] font-semibold ${
                                    selected
                                        ? "text-white"
                                        : "text-[#475569]"
                                }`}
                            >
                                {tab.label}{" "}
                                ({getCount(tab.key)})
                            </Text>
                        </Pressable>
                    );
                })}
            </ScrollView>

            {/* ERROR */}
            {!!error && (
                <View className="mx-4 mt-4 flex-row items-center rounded-xl border border-red-200 bg-red-50 px-3 py-2.5">
                    <AlertCircle
                        size={16}
                        color="#EF4444"
                    />

                    <Text className="ml-2 flex-1 text-[11px] text-red-600">
                        {error}
                    </Text>
                </View>
            )}

            <View className="h-4" />
        </View>
    );

    return (
        <ProviderLayout>
            <ProviderHeader />

            <FlatList
                className="flex-1 bg-[#F5EFEB]"
                data={loading ? [] : filteredComplaints}
                keyExtractor={(item) =>
                    String(item.complaintId)
                }
                renderItem={({ item }) => (
                    <View className="px-4">
                        <ComplaintCard
                            complaint={item}
                            onPress={() =>
                                navigation.navigate(
                                    "ProviderComplaintDetail",
                                    {
                                        complaintId:
                                            item.complaintId,
                                    },
                                )
                            }
                        />
                    </View>
                )}
                ListHeaderComponent={listHeader}
                ListEmptyComponent={
                    loading ? (
                        <View className="items-center px-4 py-12">
                            <ActivityIndicator
                                size="large"
                                color="#2F416D"
                            />

                            <Text className="mt-3 text-[12px] text-[#475569]">
                                Đang tải khiếu nại...
                            </Text>
                        </View>
                    ) : (
                        <View className="mx-4 mt-2 items-center rounded-xl border border-[#D9E6F2] bg-white px-4 py-8">
                            <View className="h-12 w-12 items-center justify-center rounded-full bg-[#F1F5F9]">
                                <AlertCircle
                                    size={24}
                                    color="#94A3B8"
                                />
                            </View>

                            <Text className="mt-3 text-[13px] font-bold text-[#1E293B]">
                                Không có khiếu nại
                            </Text>

                            <Text className="mt-1 text-center text-[11px] leading-5 text-[#475569]">
                                {hasMore
                                    ? "Chưa thấy khiếu nại phù hợp trong các trang đã tải. Kéo xuống để tải thêm."
                                    : "Không tìm thấy khiếu nại phù hợp."}
                            </Text>
                        </View>
                    )
                }
                ListFooterComponent={
                    loadingMore ? (
                        <View className="items-center py-4">
                            <ActivityIndicator
                                size="small"
                                color="#2F416D"
                            />
                        </View>
                    ) : !loading &&
                      !hasMore &&
                      complaints.length > 0 ? (
                        <Text className="py-4 text-center text-[10px] text-[#64748B]">
                            Đã tải hết {complaints.length} khiếu nại
                        </Text>
                    ) : undefined
                }
                onEndReached={() =>
                    void loadMore()
                }
                onEndReachedThreshold={0.4}
                refreshControl={
                    <RefreshControl
                        refreshing={refreshing}
                        onRefresh={() =>
                            void loadFirstPage("refresh")
                        }
                        tintColor="#2F416D"
                    />
                }
                keyboardShouldPersistTaps="handled"
                showsVerticalScrollIndicator={false}
                contentContainerStyle={{
                    paddingBottom: 32,
                }}
            />
        </ProviderLayout>
    );
}

/* =========================================================
 * COMPLAINT CARD
 * ======================================================= */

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
                rounded-xl
                border
                border-[#D9E6F2]
                bg-white
                active:opacity-80
            "
        >
            {/* CARD HEADER */}
            <View className="flex-row items-center justify-between border-b border-[#EDF1F4] bg-white px-3.5 py-2.5">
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
            <View className="p-3.5">
                <Text
                    numberOfLines={2}
                    className="text-[14px] font-semibold leading-5 text-[#2F416D]"
                >
                    {complaint.title ??
                        "Khiếu nại không có tiêu đề"}
                </Text>

                <Text
                    numberOfLines={2}
                    className="mt-1.5 text-[12px] leading-5 text-[#475569]"
                >
                    {complaint.description ??
                        "Không có nội dung mô tả."}
                </Text>

                {/* TYPE + PRIORITY */}
                <View className="mt-2.5 flex-row flex-wrap gap-1.5">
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
                <View className="mt-3 flex-row items-center justify-between border-t border-[#EDF1F4] pt-2.5">
                    <View className="flex-row items-center">
                        <CalendarDays
                            size={13}
                            color="#587C8D"
                        />

                        <Text className="ml-1.5 text-[10px] text-[#475569]">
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
        "text-slate-600";

    if (
        normalized === "OPEN" ||
        normalized === "PENDING"
    ) {
        label = "Mới gửi";
        bg = "bg-orange-50";
        text =
            "text-orange-700";
    }

    if (
        normalized ===
        "WAITING_PROVIDER_RESPONSE"
    ) {
        label = "Chờ phản hồi";
        bg = "bg-amber-50";
        text =
            "text-amber-700";
    }

    if (
        normalized === "CLOSED"
    ) {
        label = "Đã đóng";
        bg = "bg-slate-100";
        text =
            "text-slate-600";
    }

    if (
        normalized ===
        "UNDER_REVIEW"
    ) {
        label =
            "Đang xem xét";
        bg = "bg-blue-50";
        text =
            "text-blue-700";
    }

    if (
        normalized ===
        "RESOLVED"
    ) {
        label = "Đã xử lý";
        bg =
            "bg-emerald-50";
        text =
            "text-emerald-700";
    }

    if (
        normalized ===
        "REJECTED"
    ) {
        label = "Từ chối";
        bg = "bg-red-50";
        text = "text-red-700";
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
            className={`rounded-md px-2.5 py-1 ${bg}`}
        >
            <Text
                className={`text-[10px] font-semibold ${text}`}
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
        "text-slate-600";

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
            "text-orange-700";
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
                className={`text-[10px] font-semibold ${text}`}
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
        <View className="rounded-lg border border-[#D9E6F2] bg-[#F8FAFC] px-2 py-1">
            <Text className="text-[10px] font-semibold text-[#475569]">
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
        apiDate(value);

    if (
        Number.isNaN(
            date.getTime(),
        )
    ) {
        return "Chưa có";
    }

    return date.toLocaleString(
        "vi-VN",
        { timeZone: DISPLAY_TIME_ZONE, 
            hour: "2-digit",
            minute: "2-digit",
            day: "2-digit",
            month: "2-digit",
            year: "numeric",
        },
    );
}