import {
    apiDate,
    DISPLAY_TIME_ZONE,
    BUSINESS_TIMESTAMP_OFFSET,
} from "../../../utils/dateTime";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
    ActivityIndicator,
    Alert,
    DeviceEventEmitter,
    FlatList,
    Image,
    KeyboardAvoidingView,
    Modal,
    Platform,
    Pressable,
    RefreshControl,
    ScrollView,
    Text,
    TextInput,
    View,
} from "react-native";
import {
    useFocusEffect,
    useNavigation,
} from "@react-navigation/native";

import {
    ArrowLeft,
    CalendarDays,
    Check,
    Clock3,
    RefreshCcw,
    UserRound,
    X,
} from "lucide-react-native";

import { LEAVE_NOTIFICATION_EVENT } from "../../../events/notificationEvents";
import ProviderHeader from "../../../components/provider/ProviderHeader";
import ProviderLayout from "../../../layouts/ProviderLayout";

import { useAuth } from "../../../hooks/useAuth";

import apiClient from "../../../api/apiClient";

import {
    getProviderEmployeeLeaveRequests,
    reviewEmployeeLeaveRequest,
    type ProviderEmployeeLeaveRequest,
} from "../../../api/ProviderApi";

type StatusFilter =
    | "ALL"
    | "PENDING"
    | "APPROVED"
    | "REJECTED";

type ReviewStatus =
    | "APPROVED"
    | "REJECTED"
    | "";

const STATUS_CONFIG = {
    PENDING: {
        label: "Chờ duyệt",
        backgroundColor: "#FFF7E6",
        textColor: "#B7791F",
    },
    APPROVED: {
        label: "Đã duyệt",
        backgroundColor: "#ECF8F1",
        textColor: "#2F855A",
    },
    REJECTED: {
        label: "Từ chối",
        backgroundColor: "#FFF0F0",
        textColor: "#C05656",
    },
};

const formatDate = (value?: string | null) => {
    if (!value) return "--";

    const date = apiDate(value);

    if (Number.isNaN(date.getTime())) {
        return "--";
    }

    return date.toLocaleDateString("vi-VN", { timeZone: DISPLAY_TIME_ZONE, 
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
    });
};

const formatDateTime = (value?: string | null) => {
    if (!value) return "--";

    const date = apiDate(value);

    if (Number.isNaN(date.getTime())) {
        return "--";
    }

    return date.toLocaleString("vi-VN", { timeZone: DISPLAY_TIME_ZONE, 
        hour: "2-digit",
        minute: "2-digit",
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
    });
};

const getLeaveDateText = (
    item: ProviderEmployeeLeaveRequest,
) => {
    if (!item.startDateTime) {
        return "--";
    }

    const start =
        apiDate(item.startDateTime, BUSINESS_TIMESTAMP_OFFSET);

    if (
        Number.isNaN(
            start.getTime(),
        )
    ) {
        return "--";
    }

    if (
        item.leaveType ===
        "FULL_DAY"
    ) {
        const end =
            apiDate(
                item.endDateTime, BUSINESS_TIMESTAMP_OFFSET
            );

        end.setMilliseconds(
            end.getMilliseconds() -
                1,
        );

        const startText =
            formatDate(
                start.toISOString(),
            );

        const endText =
            formatDate(
                end.toISOString(),
            );

        return startText ===
            endText
            ? startText
            : `${startText} - ${endText}`;
    }

    return formatDate(
        start.toISOString(),
    );
};

const getLeaveTimeText = (
    item: ProviderEmployeeLeaveRequest,
) => {
    if (
        item.leaveType ===
        "FULL_DAY"
    ) {
        return "Cả ngày";
    }

    const start =
        apiDate(
            item.startDateTime, BUSINESS_TIMESTAMP_OFFSET
        );

    const end =
        apiDate(
            item.endDateTime, BUSINESS_TIMESTAMP_OFFSET
        );

    if (
        Number.isNaN(
            start.getTime(),
        ) ||
        Number.isNaN(
            end.getTime(),
        )
    ) {
        return "--";
    }

    const startText =
        start.toLocaleTimeString(
            "vi-VN",
            { timeZone: DISPLAY_TIME_ZONE, 
                hour: "2-digit",
                minute: "2-digit",
            },
        );

    const endText =
        end.toLocaleTimeString(
            "vi-VN",
            { timeZone: DISPLAY_TIME_ZONE, 
                hour: "2-digit",
                minute: "2-digit",
            },
        );

    return `${startText} - ${endText}`;
};

const getErrorMessage = (
    error: any,
) => {
    return (
        error?.response?.data
            ?.message ||
        error?.response?.data ||
        error?.message ||
        "Đã xảy ra lỗi. Vui lòng thử lại."
    );
};

export default function ProviderLeaveRequestsScreen() {
    const navigation = useNavigation();

    const { user } = useAuth();

    const [
        requests,
        setRequests,
    ] =
        useState<
            ProviderEmployeeLeaveRequest[]
        >([]);

    const [
        loading,
        setLoading,
    ] =
        useState(false);

    const [
        refreshing,
        setRefreshing,
    ] =
        useState(false);

    const [
        statusFilter,
        setStatusFilter,
    ] =
        useState<StatusFilter>(
            "ALL",
        );

    const [
        selectedRequest,
        setSelectedRequest,
    ] =
        useState<
            ProviderEmployeeLeaveRequest | null
        >(null);

    const [
        reviewRequest,
        setReviewRequest,
    ] =
        useState<
            ProviderEmployeeLeaveRequest | null
        >(null);

    const [
        reviewStatus,
        setReviewStatus,
    ] =
        useState<ReviewStatus>(
            "",
        );

    const [
        reviewNote,
        setReviewNote,
    ] =
        useState("");

    const [
        submitting,
        setSubmitting,
    ] =
        useState(false);

    const providerUserId =
        user?.authId;

    const loadRequests =
        useCallback(
            async (
                isRefresh =
                    false,
            ) => {
                if (
                    !providerUserId
                ) {
                    return;
                }

                try {
                    if (
                        isRefresh
                    ) {
                        setRefreshing(
                            true,
                        );
                    } else {
                        setLoading(
                            true,
                        );
                    }

                    const data =
                        await getProviderEmployeeLeaveRequests(
                            providerUserId,
                        );

                    setRequests(
                        Array.isArray(
                            data,
                        )
                            ? data
                            : [],
                    );
                } catch (
                    error
                ) {
                    console.error(
                        "LOAD PROVIDER LEAVE REQUESTS ERROR:",
                        error,
                    );

                    Alert.alert(
                        "Không thể tải dữ liệu",
                        getErrorMessage(
                            error,
                        ),
                    );
                } finally {
                    setLoading(
                        false,
                    );

                    setRefreshing(
                        false,
                    );
                }
            },
            [
                providerUserId,
            ],
        );

    useFocusEffect(
        useCallback(() => {
            void loadRequests();
        }, [
            loadRequests,
        ]),
    );

    useEffect(() => {
        const sub = DeviceEventEmitter.addListener(
            LEAVE_NOTIFICATION_EVENT,
            () => {
                void loadRequests(true);
            },
        );

        return () => sub.remove();
    }, [loadRequests]);

    const requestCount =
        useMemo(
            () => ({
                all:
                    requests.length,

                pending:
                    requests.filter(
                        (
                            item,
                        ) =>
                            item.status ===
                            "PENDING",
                    ).length,

                approved:
                    requests.filter(
                        (
                            item,
                        ) =>
                            item.status ===
                            "APPROVED",
                    ).length,

                rejected:
                    requests.filter(
                        (
                            item,
                        ) =>
                            item.status ===
                            "REJECTED",
                    ).length,
            }),
            [
                requests,
            ],
        );

    const filteredRequests =
        useMemo(
            () => {
                if (
                    statusFilter ===
                    "ALL"
                ) {
                    return requests;
                }

                return requests.filter(
                    (
                        item,
                    ) =>
                        item.status ===
                        statusFilter,
                );
            },
            [
                requests,
                statusFilter,
            ],
        );

    const openReview = (
        item:
            ProviderEmployeeLeaveRequest,
        status:
            "APPROVED" |
            "REJECTED",
    ) => {
        setSelectedRequest(
            null,
        );

        setReviewRequest(
            item,
        );

        setReviewStatus(
            status,
        );

        setReviewNote("");
    };

    const closeReview =
        () => {
            if (
                submitting
            ) {
                return;
            }

            setReviewRequest(
                null,
            );

            setReviewStatus(
                "",
            );

            setReviewNote("");
        };

    const handleReview =
        async () => {
            if (
                !providerUserId ||
                !reviewRequest ||
                !reviewStatus
            ) {
                return;
            }

            try {
                setSubmitting(
                    true,
                );

                await reviewEmployeeLeaveRequest(
                    providerUserId,
                    reviewRequest.leaveRequestId,
                    {
                        status:
                            reviewStatus,
                        reviewNote:
                            reviewNote.trim() ||
                            null,
                    },
                );

                closeReview();

                await loadRequests();

                Alert.alert(
                    "Thành công",
                    reviewStatus ===
                        "APPROVED"
                        ? "Đã duyệt yêu cầu nghỉ."
                        : "Đã từ chối yêu cầu nghỉ.",
                );
            } catch (
                error
            ) {
                console.error(
                    "REVIEW PROVIDER LEAVE REQUEST ERROR:",
                    error,
                );

                Alert.alert(
                    "Không thể xử lý yêu cầu",
                    getErrorMessage(
                        error,
                    ),
                );
            } finally {
                setSubmitting(
                    false,
                );
            }
        };

    const getAvatarSource =
        (
            item:
                ProviderEmployeeLeaveRequest,
        ) => {
            const avatar =
                item.employeeAvatarUrl ||
                item.avatarUrl;

            if (!avatar) {
                return null;
            }

            if (
                avatar.startsWith(
                    "http",
                )
            ) {
                return {
                    uri: avatar,
                };
            }

            const baseURL =
                apiClient.defaults
                    .baseURL;

            if (!baseURL) {
                return null;
            }

            return {
                uri: `${baseURL}${avatar}`,
            };
        };

    const FilterButton = ({
        value,
        label,
        count,
    }: {
        value:
            StatusFilter;
        label:
            string;
        count:
            number;
    }) => {
        const active =
            statusFilter ===
            value;

        return (
            <Pressable
                onPress={() =>
                    setStatusFilter(
                        value,
                    )
                }
                className={`mr-2 flex-row items-center rounded-xl border px-3 py-2 ${
                    active
                        ? "border-[#2F416D] bg-[#2F416D]"
                        : "border-[#D9E6F2] bg-white"
                }`}
            >
                <Text
                    className={`text-[10px] font-semibold ${
                        active
                            ? "text-white"
                            : "text-[#587C8D]"
                    }`}
                >
                    {label}
                </Text>

                <View
                    className={`ml-1.5 min-w-[20px] items-center rounded-full px-1.5 py-0.5 ${
                        active
                            ? "bg-white/20"
                            : "bg-[#EEF2F7]"
                    }`}
                >
                    <Text
                        className={`text-[9px] font-bold ${
                            active
                                ? "text-white"
                                : "text-[#2F416D]"
                        }`}
                    >
                        {count}
                    </Text>
                </View>
            </Pressable>
        );
    };

    return (
        <ProviderLayout>
            <ProviderHeader />

            <View className="flex-1 bg-[#F5EFEB]">
                {/* TITLE */}
                <View className="px-5 pt-5">
                    <View className="flex-row items-center">
                        <Pressable
                            onPress={() => navigation.goBack()}
                            className="mr-3 h-10 w-10 items-center justify-center rounded-xl border border-[#D9E6F2] bg-white active:opacity-70"
                        >
                            <ArrowLeft
                                size={18}
                                color="#2F416D"
                            />
                        </Pressable>

                        <View className="flex-1">
                            <Text className="text-[20px] font-bold text-[#2F416D]">
                                Yêu cầu nghỉ nhân viên
                            </Text>

                            <Text className="mt-1 text-[11px] text-[#587C8D]">
                                Xem và xử lý các yêu cầu nghỉ của nhân viên
                            </Text>
                        </View>

                        <Pressable
                            onPress={() =>
                                void loadRequests(
                                    true,
                                )
                            }
                            disabled={
                                loading ||
                                refreshing
                            }
                            className="ml-3 h-10 w-10 items-center justify-center rounded-xl border border-[#D9E6F2] bg-white active:opacity-70"
                        >
                            {refreshing ? (
                                <ActivityIndicator
                                    size="small"
                                    color="#587C8D"
                                />
                            ) : (
                                <RefreshCcw
                                    size={16}
                                    color="#587C8D"
                                />
                            )}
                        </Pressable>
                    </View>
                </View>

                {/* FILTER */}
                <View className="pt-4">
                    <ScrollView
                        horizontal
                        showsHorizontalScrollIndicator={false}
                        contentContainerStyle={{
                            paddingHorizontal:
                                20,
                        }}
                    >
                        <FilterButton
                            value="ALL"
                            label="Tất cả"
                            count={
                                requestCount.all
                            }
                        />

                        <FilterButton
                            value="PENDING"
                            label="Chờ duyệt"
                            count={
                                requestCount.pending
                            }
                        />

                        <FilterButton
                            value="APPROVED"
                            label="Đã duyệt"
                            count={
                                requestCount.approved
                            }
                        />

                        <FilterButton
                            value="REJECTED"
                            label="Từ chối"
                            count={
                                requestCount.rejected
                            }
                        />
                    </ScrollView>
                </View>

                {/* LIST */}
                {loading ? (
                    <View className="flex-1 items-center justify-center">
                        <ActivityIndicator
                            size="small"
                            color="#2F416D"
                        />

                        <Text className="mt-3 text-[11px] text-[#587C8D]">
                            Đang tải yêu cầu nghỉ...
                        </Text>
                    </View>
                ) : (
                    <FlatList
                        data={
                            filteredRequests
                        }
                        keyExtractor={(
                            item,
                        ) =>
                            String(
                                item.leaveRequestId,
                            )
                        }
                        showsVerticalScrollIndicator={
                            false
                        }
                        refreshControl={
                            <RefreshControl
                                refreshing={
                                    refreshing
                                }
                                onRefresh={() =>
                                    void loadRequests(
                                        true,
                                    )
                                }
                            />
                        }
                        contentContainerStyle={{
                            paddingHorizontal:
                                20,
                            paddingTop: 16,
                            paddingBottom:
                                30,
                            flexGrow: 1,
                        }}
                        ListHeaderComponent={
                            <View className="mb-3 flex-row items-center justify-between">
                                <View>
                                    <Text className="text-[13px] font-bold text-[#2F416D]">
                                        Danh sách yêu cầu
                                    </Text>

                                    <Text className="mt-0.5 text-[9px] text-[#587C8D]">
                                        Các yêu cầu mới nhất của nhân viên
                                    </Text>
                                </View>

                                <View className="rounded-lg bg-white px-2.5 py-1.5">
                                    <Text className="text-[9px] font-bold text-[#587C8D]">
                                        {
                                            filteredRequests.length
                                        }{" "}
                                        yêu cầu
                                    </Text>
                                </View>
                            </View>
                        }
                        renderItem={({
                            item,
                        }) => {
                            const status =
                                STATUS_CONFIG[
                                    item.status as keyof typeof STATUS_CONFIG
                                ] ?? {
                                    label:
                                        item.status ||
                                        "--",
                                    backgroundColor:
                                        "#EEF2F7",
                                    textColor:
                                        "#587C8D",
                                };

                            const avatarSource =
                                getAvatarSource(
                                    item,
                                );

                            return (
                                <Pressable
                                    onPress={() =>
                                        setSelectedRequest(
                                            item,
                                        )
                                    }
                                    className="mb-2.5 rounded-2xl border border-[#D9E6F2] bg-white px-4 py-3.5 active:opacity-80"
                                >
                                    <View className="flex-row items-center">
                                        {/* AVATAR */}
                                        <View className="h-11 w-11 overflow-hidden rounded-full border border-[#D9E6F2] bg-[#EEF2F7]">
                                            {avatarSource ? (
                                                <Image
                                                    source={
                                                        avatarSource
                                                    }
                                                    className="h-full w-full"
                                                    resizeMode="cover"
                                                />
                                            ) : (
                                                <View className="h-full w-full items-center justify-center">
                                                    <Text className="text-[14px] font-bold text-[#2F416D]">
                                                        {(
                                                            item.employeeName ||
                                                            "N"
                                                        )
                                                            .charAt(
                                                                0,
                                                            )
                                                            .toUpperCase()}
                                                    </Text>
                                                </View>
                                            )}
                                        </View>

                                        {/* CONTENT */}
                                        <View className="ml-3 flex-1">
                                            <View className="flex-row items-center justify-between">
                                                <Text
                                                    numberOfLines={
                                                        1
                                                    }
                                                    className="flex-1 pr-2 text-[12px] font-bold text-[#2F416D]"
                                                >
                                                    {item.employeeName ||
                                                        "Nhân viên"}
                                                </Text>

                                                <View
                                                    className="rounded-full px-2.5 py-1"
                                                    style={{
                                                        backgroundColor:
                                                            status.backgroundColor,
                                                    }}
                                                >
                                                    <Text
                                                        className="text-[9px] font-bold"
                                                        style={{
                                                            color:
                                                                status.textColor,
                                                        }}
                                                    >
                                                        {
                                                            status.label
                                                        }
                                                    </Text>
                                                </View>
                                            </View>

                                            <Text className="mt-0.5 text-[9px] text-slate-400">
                                                #
                                                {
                                                    item.employeeId
                                                }{" "}
                                                ·{" "}
                                                {item.leaveType ===
                                                "FULL_DAY"
                                                    ? "Nghỉ cả ngày"
                                                    : "Nghỉ theo giờ"}
                                            </Text>

                                            <View className="mt-1.5 flex-row items-center">
                                                <CalendarDays
                                                    size={
                                                        12
                                                    }
                                                    color="#587C8D"
                                                />

                                                <Text className="ml-1.5 text-[10px] font-semibold text-[#587C8D]">
                                                    {getLeaveDateText(
                                                        item,
                                                    )}
                                                </Text>

                                                <View className="mx-2 h-1 w-1 rounded-full bg-slate-300" />

                                                <Text className="text-[10px] text-slate-500">
                                                    {getLeaveTimeText(
                                                        item,
                                                    )}
                                                </Text>
                                            </View>

                                            <Text
                                                numberOfLines={
                                                    1
                                                }
                                                className="mt-1.5 text-[10px] text-slate-500"
                                            >
                                                {item.reason ||
                                                    "--"}
                                            </Text>
                                        </View>
                                    </View>
                                </Pressable>
                            );
                        }}
                        ListEmptyComponent={
                            <View className="mt-2 items-center justify-center rounded-2xl border border-[#D9E6F2] bg-white px-5 py-9">
                                <View className="h-12 w-12 items-center justify-center rounded-2xl bg-[#F5EFEB]">
                                    <CalendarDays
                                        size={
                                            22
                                        }
                                        color="#587C8D"
                                    />
                                </View>

                                <Text className="mt-3 text-[13px] font-semibold text-[#2F416D]">
                                    {requests.length ===
                                    0
                                        ? "Chưa có yêu cầu nghỉ"
                                        : "Không có yêu cầu phù hợp"}
                                </Text>

                                <Text className="mt-1.5 text-center text-[10px] leading-5 text-[#587C8D]">
                                    {requests.length ===
                                    0
                                        ? "Hiện chưa có yêu cầu nghỉ nào từ nhân viên."
                                        : "Không có yêu cầu nghỉ ở trạng thái này."}
                                </Text>
                            </View>
                        }
                    />
                )}

                {/* DETAIL MODAL */}
                <Modal
                    visible={
                        !!selectedRequest
                    }
                    transparent
                    animationType="slide"
                    statusBarTranslucent
                    onRequestClose={() =>
                        setSelectedRequest(
                            null,
                        )
                    }
                >
                    <View className="flex-1 justify-end bg-black/40">
                        <View className="max-h-[85%] rounded-t-[26px] bg-white">
                            <View className="items-center pt-2.5">
                                <View className="h-1.5 w-11 rounded-full bg-slate-200" />
                            </View>

                            <View className="flex-row items-center border-b border-[#EDF1F4] px-5 pb-4 pt-3">
                                <View className="flex-1">
                                    <Text className="text-[15px] font-bold text-[#2F416D]">
                                        Chi tiết yêu cầu nghỉ
                                    </Text>

                                    <Text className="mt-0.5 text-[10px] text-[#587C8D]">
                                        Kiểm tra thông tin trước khi xử lý
                                    </Text>
                                </View>

                                <Pressable
                                    onPress={() =>
                                        setSelectedRequest(
                                            null,
                                        )
                                    }
                                    className="h-9 w-9 items-center justify-center rounded-xl bg-[#F5F7FA]"
                                >
                                    <X
                                        size={
                                            18
                                        }
                                        color="#587C8D"
                                    />
                                </Pressable>
                            </View>

                            {selectedRequest && (
                                <ScrollView
                                    showsVerticalScrollIndicator={
                                        false
                                    }
                                    contentContainerStyle={{
                                        padding:
                                            20,
                                        paddingBottom:
                                            32,
                                    }}
                                >
                                    {(() => {
                                        const status =
                                            STATUS_CONFIG[
                                                selectedRequest.status as keyof typeof STATUS_CONFIG
                                            ] ?? {
                                                label:
                                                    selectedRequest.status ||
                                                    "--",
                                                backgroundColor:
                                                    "#EEF2F7",
                                                textColor:
                                                    "#587C8D",
                                            };

                                        const avatarSource =
                                            getAvatarSource(
                                                selectedRequest,
                                            );

                                        return (
                                            <>
                                                {/* EMPLOYEE */}
                                                <View className="flex-row items-center">
                                                    <View className="h-12 w-12 overflow-hidden rounded-full border border-[#D9E6F2] bg-[#EEF2F7]">
                                                        {avatarSource ? (
                                                            <Image
                                                                source={
                                                                    avatarSource
                                                                }
                                                                className="h-full w-full"
                                                                resizeMode="cover"
                                                            />
                                                        ) : (
                                                            <View className="h-full w-full items-center justify-center">
                                                                <UserRound
                                                                    size={
                                                                        20
                                                                    }
                                                                    color="#587C8D"
                                                                />
                                                            </View>
                                                        )}
                                                    </View>

                                                    <View className="ml-3 flex-1">
                                                        <Text className="text-[13px] font-bold text-[#2F416D]">
                                                            {selectedRequest.employeeName ||
                                                                "Nhân viên"}
                                                        </Text>

                                                        <Text className="mt-0.5 text-[9px] text-slate-400">
                                                            Nhân viên #
                                                            {
                                                                selectedRequest.employeeId
                                                            }
                                                        </Text>
                                                    </View>

                                                    <View
                                                        className="rounded-full px-3 py-1.5"
                                                        style={{
                                                            backgroundColor:
                                                                status.backgroundColor,
                                                        }}
                                                    >
                                                        <Text
                                                            className="text-[9px] font-bold"
                                                            style={{
                                                                color:
                                                                    status.textColor,
                                                            }}
                                                        >
                                                            {
                                                                status.label
                                                            }
                                                        </Text>
                                                    </View>
                                                </View>

                                                {/* LEAVE TYPE */}
                                                <View className="mt-4 flex-row items-center rounded-xl bg-[#F8FAFC] px-3 py-3">
                                                    <View className="h-9 w-9 items-center justify-center rounded-xl bg-white">
                                                        {selectedRequest.leaveType ===
                                                        "FULL_DAY" ? (
                                                            <CalendarDays
                                                                size={
                                                                    16
                                                                }
                                                                color="#587C8D"
                                                            />
                                                        ) : (
                                                            <Clock3
                                                                size={
                                                                    16
                                                                }
                                                                color="#587C8D"
                                                            />
                                                        )}
                                                    </View>

                                                    <View className="ml-3">
                                                        <Text className="text-[9px] text-slate-400">
                                                            Loại nghỉ
                                                        </Text>

                                                        <Text className="mt-0.5 text-[11px] font-semibold text-[#2F416D]">
                                                            {selectedRequest.leaveType ===
                                                            "FULL_DAY"
                                                                ? "Nghỉ cả ngày"
                                                                : "Nghỉ theo giờ"}
                                                        </Text>
                                                    </View>
                                                </View>

                                                {/* DATE / TIME */}
                                                <View className="mt-3 flex-row rounded-xl bg-[#F8FAFC] px-3 py-3">
                                                    <View className="flex-1">
                                                        <Text className="text-[9px] text-slate-400">
                                                            Ngày nghỉ
                                                        </Text>

                                                        <Text className="mt-1 text-[11px] font-semibold text-[#2F416D]">
                                                            {getLeaveDateText(
                                                                selectedRequest,
                                                            )}
                                                        </Text>
                                                    </View>

                                                    <View className="mx-3 w-px bg-[#D9E6F2]" />

                                                    <View className="flex-1">
                                                        <Text className="text-[9px] text-slate-400">
                                                            Thời gian
                                                        </Text>

                                                        <Text className="mt-1 text-[11px] font-semibold text-[#587C8D]">
                                                            {getLeaveTimeText(
                                                                selectedRequest,
                                                            )}
                                                        </Text>
                                                    </View>
                                                </View>

                                                {/* REASON */}
                                                <View className="mt-4">
                                                    <Text className="text-[10px] font-semibold text-[#2F416D]">
                                                        Lý do nghỉ
                                                    </Text>

                                                    <Text className="mt-1.5 text-[11px] leading-5 text-slate-600">
                                                        {selectedRequest.reason ||
                                                            "--"}
                                                    </Text>
                                                </View>

                                                {/* REVIEW NOTE */}
                                                {selectedRequest.reviewNote ? (
                                                    <View className="mt-4 rounded-xl border border-[#D9E6F2] bg-[#F7F9FC] p-3">
                                                        <Text className="text-[10px] font-semibold text-[#587C8D]">
                                                            Phản hồi đã gửi
                                                        </Text>

                                                        <Text className="mt-1.5 text-[11px] leading-5 text-slate-600">
                                                            {
                                                                selectedRequest.reviewNote
                                                            }
                                                        </Text>
                                                    </View>
                                                ) : null}

                                                {/* CREATED */}
                                                <View className="mt-4 border-t border-[#EDF1F4] pt-3">
                                                    <Text className="text-[9px] text-slate-400">
                                                        Ngày tạo:{" "}
                                                        {formatDateTime(
                                                            selectedRequest.createdAt,
                                                        )}
                                                    </Text>

                                                    {selectedRequest.reviewedAt ? (
                                                        <Text className="mt-1 text-[9px] text-slate-400">
                                                            Ngày xử lý:{" "}
                                                            {formatDateTime(
                                                                selectedRequest.reviewedAt,
                                                            )}
                                                        </Text>
                                                    ) : null}
                                                </View>

                                                {/* ACTIONS */}
                                                {selectedRequest.status ===
                                                "PENDING" ? (
                                                    <View className="mt-5 flex-row">
                                                        <Pressable
                                                            onPress={() =>
                                                                openReview(
                                                                    selectedRequest,
                                                                    "REJECTED",
                                                                )
                                                            }
                                                            className="mr-2 h-11 flex-1 flex-row items-center justify-center rounded-xl border border-[#E8D2D2] bg-[#FFF9F9] active:opacity-70"
                                                        >
                                                            <X
                                                                size={
                                                                    15
                                                                }
                                                                color="#8A5555"
                                                            />

                                                            <Text className="ml-1.5 text-[11px] font-bold text-[#8A5555]">
                                                                Từ chối
                                                            </Text>
                                                        </Pressable>

                                                        <Pressable
                                                            onPress={() =>
                                                                openReview(
                                                                    selectedRequest,
                                                                    "APPROVED",
                                                                )
                                                            }
                                                            className="ml-2 h-11 flex-1 flex-row items-center justify-center rounded-xl bg-[#47705B] active:opacity-80"
                                                        >
                                                            <Check
                                                                size={
                                                                    15
                                                                }
                                                                color="#FFFFFF"
                                                            />

                                                            <Text className="ml-1.5 text-[11px] font-bold text-white">
                                                                Duyệt
                                                            </Text>
                                                        </Pressable>
                                                    </View>
                                                ) : null}
                                            </>
                                        );
                                    })()}
                                </ScrollView>
                            )}
                        </View>
                    </View>
                </Modal>

                {/* REVIEW MODAL */}
                <Modal
                    visible={
                        !!reviewRequest
                    }
                    transparent
                    animationType="fade"
                    statusBarTranslucent
                    onRequestClose={
                        closeReview
                    }
                >
                    <KeyboardAvoidingView
                        behavior={
                            Platform.OS === "ios"
                                ? "padding"
                                : "height"
                        }
                        className="flex-1"
                    >
                        <View className="flex-1 justify-end bg-black/40">
                            <View className="rounded-t-[26px] bg-white">
                                <View className="items-center pt-2.5">
                                    <View className="h-1.5 w-11 rounded-full bg-slate-200" />
                                </View>

                                <View className="flex-row items-center border-b border-[#EDF1F4] px-5 pb-4 pt-3">
                                    <View className="flex-1">
                                        <Text className="text-[15px] font-bold text-[#2F416D]">
                                            {reviewStatus ===
                                            "APPROVED"
                                                ? "Duyệt yêu cầu nghỉ"
                                                : "Từ chối yêu cầu nghỉ"}
                                        </Text>

                                        <Text className="mt-0.5 text-[10px] text-[#587C8D]">
                                            {reviewRequest?.employeeName ||
                                                "Nhân viên"}
                                        </Text>
                                    </View>

                                    <Pressable
                                        onPress={
                                            closeReview
                                        }
                                        disabled={
                                            submitting
                                        }
                                        className="h-9 w-9 items-center justify-center rounded-xl bg-[#F5F7FA]"
                                    >
                                        <X
                                            size={
                                                18
                                            }
                                            color="#587C8D"
                                        />
                                    </Pressable>
                                </View>

                                {reviewRequest && (
                                    <View className="px-5 pb-8 pt-4">
                                        <View className="flex-row rounded-xl bg-[#F8FAFC] px-3 py-3">
                                            <View className="flex-1">
                                                <Text className="text-[9px] text-slate-400">
                                                    Ngày nghỉ
                                                </Text>

                                                <Text className="mt-1 text-[11px] font-semibold text-[#2F416D]">
                                                    {getLeaveDateText(
                                                        reviewRequest,
                                                    )}
                                                </Text>
                                            </View>

                                            <View className="mx-3 w-px bg-[#D9E6F2]" />

                                            <View className="flex-1">
                                                <Text className="text-[9px] text-slate-400">
                                                    Thời gian
                                                </Text>

                                                <Text className="mt-1 text-[11px] font-semibold text-[#587C8D]">
                                                    {getLeaveTimeText(
                                                        reviewRequest,
                                                    )}
                                                </Text>
                                            </View>
                                        </View>

                                        <Text className="mb-1.5 mt-4 text-[10px] font-semibold text-[#2F416D]">
                                            Ghi chú phản hồi
                                        </Text>

                                        <View className="rounded-xl border border-[#D9E6F2] bg-white">
                                            <TextInput
                                                value={
                                                    reviewNote
                                                }
                                                onChangeText={
                                                    setReviewNote
                                                }
                                                placeholder={
                                                    reviewStatus ===
                                                    "APPROVED"
                                                        ? "Nhập ghi chú nếu cần..."
                                                        : "Nhập lý do từ chối..."
                                                }
                                                placeholderTextColor="#94A3B8"
                                                multiline
                                                maxLength={
                                                    1000
                                                }
                                                textAlignVertical="top"
                                                className="min-h-[100px] px-3 py-3 text-[11px] leading-5 text-[#2F416D]"
                                            />

                                            <Text className="pb-2 pr-3 text-right text-[9px] text-slate-400">
                                                {
                                                    reviewNote.length
                                                }
                                                /1000
                                            </Text>
                                        </View>

                                        <View className="mt-5 flex-row border-t border-[#EDF1F4] pt-4">
                                            <Pressable
                                                onPress={
                                                    closeReview
                                                }
                                                disabled={
                                                    submitting
                                                }
                                                className="mr-2 h-11 flex-1 items-center justify-center rounded-xl border border-[#D9E6F2] bg-white active:opacity-70"
                                            >
                                                <Text className="text-[11px] font-semibold text-[#587C8D]">
                                                    Hủy
                                                </Text>
                                            </Pressable>

                                            <Pressable
                                                onPress={() =>
                                                    void handleReview()
                                                }
                                                disabled={
                                                    submitting
                                                }
                                                className={`ml-2 h-11 flex-1 flex-row items-center justify-center rounded-xl ${
                                                    reviewStatus ===
                                                    "APPROVED"
                                                        ? "bg-[#47705B]"
                                                        : "bg-[#8A5555]"
                                                } ${
                                                    submitting
                                                        ? "opacity-60"
                                                        : "active:opacity-80"
                                                }`}
                                            >
                                                {submitting ? (
                                                    <ActivityIndicator
                                                        size="small"
                                                        color="#FFFFFF"
                                                    />
                                                ) : reviewStatus ===
                                                "APPROVED" ? (
                                                    <Check
                                                        size={
                                                            15
                                                        }
                                                        color="#FFFFFF"
                                                    />
                                                ) : (
                                                    <X
                                                        size={
                                                            15
                                                        }
                                                        color="#FFFFFF"
                                                    />
                                                )}

                                                <Text className="ml-2 text-[11px] font-bold text-white">
                                                    {submitting
                                                        ? "Đang xử lý..."
                                                        : reviewStatus ===
                                                        "APPROVED"
                                                        ? "Xác nhận duyệt"
                                                        : "Xác nhận từ chối"}
                                                </Text>
                                            </Pressable>
                                        </View>
                                    </View>
                                )}
                            </View>
                        </View>
                    </KeyboardAvoidingView>
                </Modal>
            </View>
        </ProviderLayout>
    );
}