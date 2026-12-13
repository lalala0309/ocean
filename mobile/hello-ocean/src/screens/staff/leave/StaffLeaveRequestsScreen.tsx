import {
    businessCalendarDate,
    apiDate,
    BUSINESS_TIMESTAMP_OFFSET,
} from "../../../utils/dateTime";

import {
    useCallback,
    useMemo,
    useEffect,
    useState,
} from "react";

import {
    ActivityIndicator,
    Alert,
    DeviceEventEmitter,
    FlatList,
    KeyboardAvoidingView,
    Modal,
    Platform,
    Pressable,
    ScrollView,
    Text,
    TextInput,
    View,
} from "react-native";

import {
    SafeAreaView,
} from "react-native-safe-area-context";

import {
    ArrowLeft,
    CalendarDays,
    Clock3,
    Plus,
    RefreshCcw,
    X,
} from "lucide-react-native";

import DateTimePicker, {
    DateTimePickerEvent,
} from "@react-native-community/datetimepicker";

import {
    useFocusEffect,
} from "@react-navigation/native";

import type {
    NativeStackScreenProps,
} from "@react-navigation/native-stack";

import type {
    StaffStackParamList,
} from "../../../navigation/types";

import { LEAVE_NOTIFICATION_EVENT } from "../../../events/notificationEvents";

import {
    useAuth,
} from "../../../hooks/useAuth";

import {
    cancelEmployeeLeaveRequest,
    createEmployeeLeaveRequest,
    getMyEmployeeLeaveRequests,
    type EmployeeLeaveRequest,
} from "../../../api/EmployeeLeaveApi";

import StaffHeader from "../../../components/staff/StaffHeader";

type Props =
    NativeStackScreenProps<
        StaffStackParamList,
        "StaffLeaveRequests"
    >;


type LeaveType =
    | "FULL_DAY"
    | "HOURLY";


type StatusFilter =
    | "ALL"
    | "PENDING"
    | "APPROVED"
    | "REJECTED"
    | "CANCELLED";


type PickerField =
    | "startDate"
    | "endDate"
    | "leaveDate"
    | "startTime"
    | "endTime";


type PickerMode =
    | "date"
    | "time";


type PickerState = {
    field: PickerField;
    mode: PickerMode;
} | null;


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

    CANCELLED: {
        label: "Đã hủy",
        backgroundColor: "#EEF2F7",
        textColor: "#64748B",
    },
};

const PAGE_SIZE = 10;


const createToday = () => {
    const now = businessCalendarDate();

    now.setSeconds(
        0,
        0,
    );

    return now;
};


const formatDateForApi = (
    value: Date,
) => {
    const year =
        value.getFullYear();

    const month =
        String(
            value.getMonth() + 1,
        ).padStart(
            2,
            "0",
        );

    const day =
        String(
            value.getDate(),
        ).padStart(
            2,
            "0",
        );

    return `${year}-${month}-${day}`;
};


const formatTimeForApi = (
    value: Date,
) => {
    const hour =
        String(
            value.getHours(),
        ).padStart(
            2,
            "0",
        );

    const minute =
        String(
            value.getMinutes(),
        ).padStart(
            2,
            "0",
        );

    return `${hour}:${minute}`;
};


const formatDateDisplay = (
    value: Date,
) => {
    const day =
        String(
            value.getDate(),
        ).padStart(
            2,
            "0",
        );

    const month =
        String(
            value.getMonth() + 1,
        ).padStart(
            2,
            "0",
        );

    const year =
        value.getFullYear();

    return `${day}/${month}/${year}`;
};


const formatTimeDisplay = (
    value: Date,
) => {
    const hour =
        String(
            value.getHours(),
        ).padStart(
            2,
            "0",
        );

    const minute =
        String(
            value.getMinutes(),
        ).padStart(
            2,
            "0",
        );

    return `${hour}:${minute}`;
};


const formatDateTime = (
    value?: string | null,
) => {
    if (!value) {
        return "--";
    }

    const date =
        businessCalendarDate(apiDate(value));

    if (
        Number.isNaN(
            date.getTime(),
        )
    ) {
        return "--";
    }

    return `${formatTimeDisplay(
        date,
    )} ${formatDateDisplay(
        date,
    )}`;
};


const getLeaveDateText = (
    item: EmployeeLeaveRequest,
) => {
    if (
        !item.startDateTime
    ) {
        return "--";
    }

    const start =
        businessCalendarDate(apiDate(item.startDateTime, BUSINESS_TIMESTAMP_OFFSET));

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
            businessCalendarDate(apiDate(item.endDateTime, BUSINESS_TIMESTAMP_OFFSET));

        /*
         * FULL_DAY từ backend thường trả endDateTime
         * ở đầu ngày kế tiếp.
         *
         * Trừ 1ms giống logic web để hiển thị
         * đúng ngày kết thúc mà nhân viên đã chọn.
         */
        end.setMilliseconds(
            end.getMilliseconds() -
                1,
        );

        const startText =
            formatDateDisplay(
                start,
            );

        const endText =
            formatDateDisplay(
                end,
            );

        return startText ===
            endText
            ? startText
            : `${startText} - ${endText}`;
    }

    return formatDateDisplay(
        start,
    );
};


const getLeaveTimeText = (
    item: EmployeeLeaveRequest,
) => {
    if (
        item.leaveType ===
        "FULL_DAY"
    ) {
        return "Cả ngày";
    }

    const start =
        businessCalendarDate(apiDate(item.startDateTime, BUSINESS_TIMESTAMP_OFFSET));

    const end =
        businessCalendarDate(apiDate(item.endDateTime, BUSINESS_TIMESTAMP_OFFSET));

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

    return `${formatTimeDisplay(
        start,
    )} - ${formatTimeDisplay(
        end,
    )}`;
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


export default function StaffLeaveRequestsScreen({
    navigation,
}: Props) {
    const {
        user,
    } = useAuth();


    /* =====================================================
     * LIST STATE
     * =================================================== */

    const [
        requests,
        setRequests,
    ] =
        useState<
            EmployeeLeaveRequest[]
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

    const [selectedRequest, setSelectedRequest] =
        useState<EmployeeLeaveRequest | null>(null);

    const [cancelling, setCancelling] =
        useState(false);

    const [visibleCount, setVisibleCount] =
        useState(PAGE_SIZE);

    /* =====================================================
     * CREATE MODAL STATE
     * =================================================== */

    const [
        openCreateModal,
        setOpenCreateModal,
    ] =
        useState(false);


    const [
        leaveType,
        setLeaveType,
    ] =
        useState<LeaveType>(
            "FULL_DAY",
        );


    const [
        startDate,
        setStartDate,
    ] =
        useState(
            createToday(),
        );


    const [
        endDate,
        setEndDate,
    ] =
        useState(
            createToday(),
        );


    const [
        leaveDate,
        setLeaveDate,
    ] =
        useState(
            createToday(),
        );


    const [
        startTime,
        setStartTime,
    ] =
        useState(() => {
            const date =
                createToday();

            date.setHours(
                8,
                0,
                0,
                0,
            );

            return date;
        });


    const [
        endTime,
        setEndTime,
    ] =
        useState(() => {
            const date =
                createToday();

            date.setHours(
                9,
                0,
                0,
                0,
            );

            return date;
        });


    const [
        reason,
        setReason,
    ] =
        useState("");


    const [
        submitting,
        setSubmitting,
    ] =
        useState(false);


    const [
        picker,
        setPicker,
    ] =
        useState<PickerState>(
            null,
        );


    /* =====================================================
     * LOAD DATA
     * =================================================== */

    const loadRequests =
        useCallback(
            async (
                isRefresh =
                    false,
            ) => {
                if (
                    !user?.authId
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
                        await getMyEmployeeLeaveRequests(
                            user.authId,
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
                        "LOAD STAFF LEAVE REQUESTS ERROR:",
                        error,
                    );

                    if (
                        !isRefresh
                    ) {
                        setRequests(
                            [],
                        );
                    }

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
                user?.authId,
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
                void loadRequests();
            },
        );

        return () => sub.remove();
    }, [loadRequests]);

    const doCancelRequest = async (
        item: EmployeeLeaveRequest,
    ) => {
        if (!user?.authId) {
            return;
        }

        try {
            setCancelling(true);

            await cancelEmployeeLeaveRequest(
                user.authId,
                item.leaveRequestId,
            );

            setSelectedRequest(null);

            await loadRequests(true);

            Alert.alert(
                "Đã hủy",
                "Yêu cầu nghỉ đã được hủy.",
            );
        } catch (error) {
            console.error(
                "CANCEL LEAVE REQUEST ERROR:",
                error,
            );

            Alert.alert(
                "Không thể hủy yêu cầu",
                getErrorMessage(error),
            );
        } finally {
            setCancelling(false);
        }
    };

    const handleCancelRequest = (
        item: EmployeeLeaveRequest,
    ) => {
        if (
            item.status !== "PENDING" ||
            cancelling
        ) {
            return;
        }

        Alert.alert(
            "Hủy yêu cầu nghỉ",
            "Bạn có chắc muốn hủy yêu cầu nghỉ này không?",
            [
                {
                    text: "Không",
                    style: "cancel",
                },
                {
                    text: "Hủy yêu cầu",
                    style: "destructive",
                    onPress: () => {
                        void doCancelRequest(item);
                    },
                },
            ],
        );
    };

    /* =====================================================
     * FILTER
     * =================================================== */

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


    /* =====================================================
     * CREATE FORM
     * =================================================== */

    const resetCreateForm =
        () => {
            const today =
                createToday();

            const newStartTime =
                createToday();

            newStartTime.setHours(
                8,
                0,
                0,
                0,
            );

            const newEndTime =
                createToday();

            newEndTime.setHours(
                9,
                0,
                0,
                0,
            );

            setLeaveType(
                "FULL_DAY",
            );

            setStartDate(
                today,
            );

            setEndDate(
                new Date(
                    today,
                ),
            );

            setLeaveDate(
                new Date(
                    today,
                ),
            );

            setStartTime(
                newStartTime,
            );

            setEndTime(
                newEndTime,
            );

            setReason("");

            setPicker(
                null,
            );
        };


    const openCreate =
        () => {
            resetCreateForm();

            setOpenCreateModal(
                true,
            );
        };


    const closeCreate =
        () => {
            if (
                submitting
            ) {
                return;
            }

            setPicker(
                null,
            );

            setOpenCreateModal(
                false,
            );
        };


    const getPickerValue =
        () => {
            switch (
                picker?.field
            ) {
                case "startDate":
                    return startDate;

                case "endDate":
                    return endDate;

                case "leaveDate":
                    return leaveDate;

                case "startTime":
                    return startTime;

                case "endTime":
                    return endTime;

                default:
                    return new Date();
            }
        };


    const handlePickerChange =
        (
            event:
                DateTimePickerEvent,
            selectedDate?:
                Date,
        ) => {
            /*
             * Android tự đóng picker
             * sau khi chọn / hủy.
             */
            if (
                Platform.OS ===
                "android"
            ) {
                setPicker(
                    null,
                );
            }

            if (
                event.type ===
                    "dismissed" ||
                !selectedDate ||
                !picker
            ) {
                return;
            }

            switch (
                picker.field
            ) {
                case "startDate":
                    setStartDate(
                        selectedDate,
                    );

                    /*
                     * Nếu ngày kết thúc đang nhỏ hơn
                     * ngày bắt đầu mới thì kéo theo.
                     */
                    if (
                        selectedDate >
                        endDate
                    ) {
                        setEndDate(
                            selectedDate,
                        );
                    }

                    break;

                case "endDate":
                    setEndDate(
                        selectedDate,
                    );

                    break;

                case "leaveDate":
                    setLeaveDate(
                        selectedDate,
                    );

                    break;

                case "startTime":
                    setStartTime(
                        selectedDate,
                    );

                    break;

                case "endTime":
                    setEndTime(
                        selectedDate,
                    );

                    break;
            }
        };


    const handleSubmit =
        async () => {
            if (
                !user?.authId
            ) {
                Alert.alert(
                    "Không thể gửi yêu cầu",
                    "Không xác định được tài khoản nhân viên.",
                );

                return;
            }


            if (
                !reason.trim()
            ) {
                Alert.alert(
                    "Thiếu thông tin",
                    "Vui lòng nhập lý do nghỉ.",
                );

                return;
            }


            if (
                leaveType ===
                "FULL_DAY"
            ) {
                const start =
                    new Date(
                        startDate,
                    );

                start.setHours(
                    0,
                    0,
                    0,
                    0,
                );

                const end =
                    new Date(
                        endDate,
                    );

                end.setHours(
                    0,
                    0,
                    0,
                    0,
                );

                if (
                    end <
                    start
                ) {
                    Alert.alert(
                        "Ngày nghỉ chưa hợp lệ",
                        "Ngày kết thúc không được trước ngày bắt đầu.",
                    );

                    return;
                }
            } else {
                const startMinutes =
                    startTime.getHours() *
                        60 +
                    startTime.getMinutes();

                const endMinutes =
                    endTime.getHours() *
                        60 +
                    endTime.getMinutes();

                if (
                    endMinutes <=
                    startMinutes
                ) {
                    Alert.alert(
                        "Thời gian chưa hợp lệ",
                        "Giờ kết thúc phải sau giờ bắt đầu.",
                    );

                    return;
                }
            }


            try {
                setSubmitting(
                    true,
                );


                if (
                    leaveType ===
                    "FULL_DAY"
                ) {
                    await createEmployeeLeaveRequest(
                        user.authId,
                        {
                            leaveType:
                                "FULL_DAY",

                            startDate:
                                formatDateForApi(
                                    startDate,
                                ),

                            endDate:
                                formatDateForApi(
                                    endDate,
                                ),

                            reason:
                                reason.trim(),
                        },
                    );
                } else {
                    await createEmployeeLeaveRequest(
                        user.authId,
                        {
                            leaveType:
                                "HOURLY",

                            leaveDate:
                                formatDateForApi(
                                    leaveDate,
                                ),

                            startTime:
                                formatTimeForApi(
                                    startTime,
                                ),

                            endTime:
                                formatTimeForApi(
                                    endTime,
                                ),

                            reason:
                                reason.trim(),
                        },
                    );
                }


                setOpenCreateModal(
                    false,
                );

                resetCreateForm();

                await loadRequests();


                Alert.alert(
                    "Thành công",
                    "Đã gửi yêu cầu nghỉ.",
                );
            } catch (
                error
            ) {
                console.error(
                    "CREATE STAFF LEAVE REQUEST ERROR:",
                    error,
                );

                Alert.alert(
                    "Không thể gửi yêu cầu",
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


    /* =====================================================
     * FILTER BUTTON
     * =================================================== */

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
                className={`mr-2 flex-row items-center rounded-lg border px-3 py-2 ${
                    active
                        ? "border-[#B9CDE7] bg-[#EAF1FA]"
                        : "border-[#D9E6F2] bg-white"
                }`}
            >
                <Text
                    className={`text-[11px] font-semibold ${
                        active
                            ? "text-[#2F416D]"
                            : "text-[#587C8D]"
                    }`}
                >
                    {label}
                </Text>

                <View
                    className={`ml-1.5 min-w-[20px] items-center rounded-full px-1.5 py-0.5 ${
                        active
                            ? "bg-[#D8E5F5]"
                            : "bg-[#EEF2F7]"
                    }`}
                >
                    <Text
                        className={`text-[10px] font-bold ${
                            active
                                ? "text-[#2F416D]"
                                : "text-[#2F416D]"
                        }`}
                    >
                        {count}
                    </Text>
                </View>
            </Pressable>
        );
    };


    /* =====================================================
     * FORM FIELD
     * =================================================== */

    const DateField = ({
        label,
        value,
        field,
    }: {
        label:
            string;
        value:
            Date;
        field:
            | "startDate"
            | "endDate"
            | "leaveDate";
    }) => (
        <View className="flex-1">
            <Text className="mb-1.5 text-[11px] font-semibold text-[#2F416D]">
                {label}
            </Text>

            <Pressable
                onPress={() =>
                    setPicker({
                        field,
                        mode:
                            "date",
                    })
                }
                className="h-11 flex-row items-center rounded-xl border border-[#D9E6F2] bg-[#FAFCFE] px-3"
            >
                <CalendarDays
                    size={15}
                    color="#587C8D"
                />

                <Text className="ml-2 text-[12px] font-medium text-[#2F416D]">
                    {formatDateDisplay(
                        value,
                    )}
                </Text>
            </Pressable>
        </View>
    );


    const TimeField = ({
        label,
        value,
        field,
    }: {
        label:
            string;
        value:
            Date;
        field:
            | "startTime"
            | "endTime";
    }) => (
        <View className="flex-1">
            <Text className="mb-1.5 text-[11px] font-semibold text-[#2F416D]">
                {label}
            </Text>

            <Pressable
                onPress={() =>
                    setPicker({
                        field,
                        mode:
                            "time",
                    })
                }
                className="h-11 flex-row items-center rounded-xl border border-[#D9E6F2] bg-[#FAFCFE] px-3"
            >
                <Clock3
                    size={15}
                    color="#587C8D"
                />

                <Text className="ml-2 text-[12px] font-medium text-[#2F416D]">
                    {formatTimeDisplay(
                        value,
                    )}
                </Text>
            </Pressable>
        </View>
    );


    return (
        <SafeAreaView className="flex-1" style={{ backgroundColor: "#F5EFEB" }}>
            <StaffHeader />

            <View className="flex-row items-center px-4 pt-4">
                <Pressable
                    onPress={() => navigation.goBack()}
                    className="mr-2.5 h-9 w-9 items-center justify-center rounded-xl border active:opacity-70"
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

                <View className="flex-1">
                    <Text className="text-[19px] font-bold text-[#2F416D]">
                        Đơn xin nghỉ
                    </Text>

                    <Text className="mt-1 text-[12px] text-[#587C8D]">
                        Theo dõi và quản lý các yêu cầu nghỉ của bạn
                    </Text>
                </View>
            </View>


            {/* =====================================================
             * ACTIONS
             * =================================================== */}

            <View className="flex-row px-4 pt-3">
                <Pressable
                    onPress={() =>
                        void loadRequests(
                            true,
                        )
                    }
                    disabled={
                        refreshing ||
                        loading
                    }
                    className="mr-2 h-11 flex-row items-center justify-center rounded-xl border border-[#D9E6F2] bg-white px-4 active:opacity-70"
                >
                    {refreshing ? (
                        <ActivityIndicator
                            size="small"
                            color="#587C8D"
                        />
                    ) : (
                        <RefreshCcw
                            size={15}
                            color="#587C8D"
                        />
                    )}

                    <Text className="ml-2 text-[11px] font-semibold text-[#587C8D]">
                        Làm mới
                    </Text>
                </Pressable>

                <Pressable
                    onPress={
                        openCreate
                    }
                    className="h-11 flex-1 flex-row items-center justify-center rounded-xl bg-[#2F416D] px-4 active:opacity-80"
                >
                    <Plus
                        size={15}
                        color="#FFFFFF"
                    />

                    <Text className="ml-1.5 text-[12px] font-bold text-white">
                        Tạo yêu cầu nghỉ
                    </Text>
                </Pressable>
            </View>


            {/* =====================================================
             * FILTER
             * =================================================== */}

            <View className="pt-3">
                <ScrollView
                    horizontal
                    showsHorizontalScrollIndicator={
                        false
                    }
                    contentContainerStyle={{
                        paddingHorizontal:
                            16,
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


            {/* =====================================================
             * LIST
             * =================================================== */}

            {loading ? (
                <View className="flex-1 items-center justify-center">
                    <ActivityIndicator
                        size="small"
                        color="#2F416D"
                    />

                    <Text className="mt-3 text-[12px] text-[#587C8D]">
                        Đang tải đơn xin nghỉ...
                    </Text>
                </View>
            ) : (
                <FlatList
                    style={{ backgroundColor: "#F5EFEB" }}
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
                    refreshing={
                        refreshing
                    }
                    onRefresh={() =>
                        void loadRequests(
                            true,
                        )
                    }
                    showsVerticalScrollIndicator={
                        false
                    }
                    contentContainerStyle={{
                        padding:
                            16,
                        paddingBottom:
                            30,
                        flexGrow:
                            1,
                    }}
                    ListHeaderComponent={
                        <View className="mb-3 flex-row items-center justify-between">
                            <View>
                                <Text className="text-[13px] font-bold text-[#2F416D]">
                                    Lịch sử yêu cầu nghỉ
                                </Text>

                                <Text className="mt-0.5 text-[10px] text-[#587C8D]">
                                    Các yêu cầu nghỉ đã gửi
                                </Text>
                            </View>

                            <View className="rounded-lg border border-[#D9E6F2] bg-white px-2.5 py-1.5">
                                <Text className="text-[10px] font-bold text-[#587C8D]">
                                    {
                                        filteredRequests.length
                                    }{" "}
                                    yêu cầu
                                </Text>
                            </View>
                        </View>
                    }
                    renderItem={({ item }) => {
                        const status =
                            STATUS_CONFIG[item.status as keyof typeof STATUS_CONFIG] ?? {
                                label: item.status || "--",
                                backgroundColor: "#EEF2F7",
                                textColor: "#587C8D",
                            };

                        return (
                            <Pressable
                                onPress={() => setSelectedRequest(item)}
                                className="mb-2.5 rounded-xl border border-[#D9E6F2] bg-[#FAFCFE] px-3 py-3 active:opacity-80"
                            >
                                <View className="flex-row items-center">
                                    {/* ICON */}
                                    <View className={`h-9 w-9 items-center justify-center rounded-lg ${item.leaveType === "FULL_DAY" ? "bg-[#EAF1FA]" : "bg-[#F1EDFA]"}`}>
                                        {item.leaveType === "FULL_DAY" ? (
                                            <CalendarDays
                                                size={17}
                                                color="#587C8D"
                                            />
                                        ) : (
                                            <Clock3
                                                size={17}
                                                color="#587C8D"
                                            />
                                        )}
                                    </View>

                                    {/* THÔNG TIN */}
                                    <View className="ml-3 flex-1">
                                        <View className="flex-row items-center justify-between">
                                            <View className="flex-1 pr-2">
                                                <Text className="text-[13px] font-bold text-[#2F416D]">
                                                    {item.leaveType === "FULL_DAY"
                                                        ? "Nghỉ cả ngày"
                                                        : "Nghỉ theo giờ"}
                                                </Text>

                                                <Text className="mt-0.5 text-[10px] text-[#64748B]">
                                                    #NR{item.leaveRequestId}
                                                </Text>
                                            </View>

                                            <View
                                                className="rounded-full px-2.5 py-1"
                                                style={{
                                                    backgroundColor: status.backgroundColor,
                                                }}
                                            >
                                                <Text
                                                    className="text-[10px] font-bold"
                                                    style={{
                                                        color: status.textColor,
                                                    }}
                                                >
                                                    {status.label}
                                                </Text>
                                            </View>
                                        </View>

                                        <View className="mt-1.5 flex-row flex-wrap items-center">
                                            <Text className="text-[11px] font-semibold text-[#587C8D]">
                                                {getLeaveDateText(item)}
                                            </Text>

                                            <View className="mx-2 h-1 w-1 rounded-full bg-slate-300" />

                                            <Text className="text-[11px] text-slate-500">
                                                {getLeaveTimeText(item)}
                                            </Text>
                                        </View>

                                        <Text
                                            numberOfLines={1}
                                            className="mt-1.5 text-[11px] text-slate-500"
                                        >
                                            {item.reason || "--"}
                                        </Text>
                                    </View>
                                </View>
                            </Pressable>
                        );
                    }}
                    ListEmptyComponent={
                        <View className="mt-2 items-center justify-center rounded-2xl border border-[#D9E6F2] bg-white px-5 py-8">
                            <View className="h-12 w-12 items-center justify-center rounded-2xl bg-[#F5EFEB]">
                                <CalendarDays
                                    size={
                                        22
                                    }
                                    color="#587C8D"
                                />
                            </View>

                            <Text className="mt-3 text-[14px] font-semibold text-[#2F416D]">
                                {requests.length ===
                                0
                                    ? "Chưa có yêu cầu nghỉ"
                                    : "Không có yêu cầu phù hợp"}
                            </Text>

                            <Text className="mt-2 text-center text-[11px] leading-5 text-[#587C8D]">
                                {requests.length ===
                                0
                                    ? "Bạn chưa tạo yêu cầu nghỉ nào."
                                    : "Không có yêu cầu nghỉ ở trạng thái này."}
                            </Text>
                        </View>
                    }
                />
            )}

            {/* =====================================================
            * DETAIL MODAL
            * =================================================== */}

            <Modal
                visible={!!selectedRequest}
                transparent
                animationType="slide"
                statusBarTranslucent
                onRequestClose={() => setSelectedRequest(null)}
            >
                <View className="flex-1 justify-end bg-[#172A49]/40">
                    <View className="max-h-[80%] rounded-t-[26px] bg-white">
                        {/* THANH KÉO */}
                        <View className="items-center pt-2.5">
                            <View className="h-1.5 w-11 rounded-full bg-slate-200" />
                        </View>

                        {/* HEADER */}
                        <View className="flex-row items-center border-b border-[#EDF1F4] px-5 pb-4 pt-3">
                            <View className="flex-1">
                                <Text className="text-[16px] font-bold text-[#2F416D]">
                                    Chi tiết yêu cầu nghỉ
                                </Text>

                                <Text className="mt-0.5 text-[11px] text-[#587C8D]">
                                    Thông tin yêu cầu đã gửi
                                </Text>
                            </View>

                            <Pressable
                                onPress={() => setSelectedRequest(null)}
                                className="h-9 w-9 items-center justify-center rounded-xl bg-[#F5F7FA]"
                            >
                                <X
                                    size={18}
                                    color="#587C8D"
                                />
                            </Pressable>
                        </View>

                        {selectedRequest && (
                            <ScrollView
                                showsVerticalScrollIndicator={false}
                                contentContainerStyle={{
                                    padding: 20,
                                    paddingBottom: 32,
                                }}
                            >
                                {(() => {
                                    const status =
                                        STATUS_CONFIG[
                                            selectedRequest.status as keyof typeof STATUS_CONFIG
                                        ] ?? {
                                            label: selectedRequest.status || "--",
                                            backgroundColor: "#EEF2F7",
                                            textColor: "#587C8D",
                                        };

                                    return (
                                        <>
                                            {/* LOẠI NGHỈ */}
                                            <View className="flex-row items-center">
                                                <View className="h-11 w-11 items-center justify-center rounded-xl bg-[#F5EFEB]">
                                                    {selectedRequest.leaveType === "FULL_DAY" ? (
                                                        <CalendarDays
                                                            size={19}
                                                            color="#587C8D"
                                                        />
                                                    ) : (
                                                        <Clock3
                                                            size={19}
                                                            color="#587C8D"
                                                        />
                                                    )}
                                                </View>

                                                <View className="ml-3 flex-1">
                                                    <Text className="text-[14px] font-bold text-[#2F416D]">
                                                        {selectedRequest.leaveType === "FULL_DAY"
                                                            ? "Nghỉ cả ngày"
                                                            : "Nghỉ theo giờ"}
                                                    </Text>

                                                    <Text className="mt-0.5 text-[10px] text-[#64748B]">
                                                        #NR{selectedRequest.leaveRequestId}
                                                    </Text>
                                                </View>

                                                <View
                                                    className="rounded-full px-3 py-1.5"
                                                    style={{
                                                        backgroundColor: status.backgroundColor,
                                                    }}
                                                >
                                                    <Text
                                                        className="text-[10px] font-bold"
                                                        style={{
                                                            color: status.textColor,
                                                        }}
                                                    >
                                                        {status.label}
                                                    </Text>
                                                </View>
                                            </View>

                                            {/* NGÀY / GIỜ */}
                                            <View className="mt-4 flex-row rounded-xl border border-[#D9E6F2] bg-[#EEF5FC] px-3 py-3">
                                                <View className="flex-1">
                                                    <Text className="text-[10px] text-[#64748B]">
                                                        Ngày nghỉ
                                                    </Text>

                                                    <Text className="mt-1 text-[12px] font-semibold text-[#2F416D]">
                                                        {getLeaveDateText(selectedRequest)}
                                                    </Text>
                                                </View>

                                                <View className="mx-3 w-px bg-[#D9E6F2]" />

                                                <View className="flex-1">
                                                    <Text className="text-[10px] text-[#64748B]">
                                                        Thời gian
                                                    </Text>

                                                    <Text className="mt-1 text-[12px] font-semibold text-[#587C8D]">
                                                        {getLeaveTimeText(selectedRequest)}
                                                    </Text>
                                                </View>
                                            </View>

                                            {/* LÝ DO */}
                                            <View className="mt-4">
                                                <Text className="text-[11px] font-semibold text-[#2F416D]">
                                                    Lý do nghỉ
                                                </Text>

                                                <Text className="mt-1.5 text-[12px] leading-5 text-slate-600">
                                                    {selectedRequest.reason || "--"}
                                                </Text>
                                            </View>

                                            {/* PHẢN HỒI */}
                                            {selectedRequest.reviewNote ? (
                                                <View className="mt-4 rounded-xl border border-[#D9E6F2] bg-[#F7F9FC] p-3">
                                                    <Text className="text-[11px] font-semibold text-[#587C8D]">
                                                        Phản hồi từ nhà cung cấp
                                                    </Text>

                                                    <Text className="mt-1.5 text-[12px] leading-5 text-slate-600">
                                                        {selectedRequest.reviewNote}
                                                    </Text>
                                                </View>
                                            ) : null}

                                            {/* NGÀY TẠO */}
                                            <View className="mt-4 border-t border-[#EDF1F4] pt-3">
                                                <Text className="text-[10px] text-[#64748B]">
                                                    Ngày tạo:{" "}
                                                    {formatDateTime(selectedRequest.createdAt)}
                                                </Text>
                                            </View>

                                            {selectedRequest.status === "PENDING" ? (
                                                <Pressable
                                                    onPress={() => handleCancelRequest(selectedRequest)}
                                                    disabled={cancelling}
                                                    className="mt-5 h-11 flex-row items-center justify-center rounded-xl border active:opacity-80"
                                                    style={{
                                                        backgroundColor: "#FFF1F2",
                                                        borderColor: "#FECDD3",
                                                        opacity: cancelling ? 0.6 : 1,
                                                    }}
                                                >
                                                    {cancelling ? (
                                                        <ActivityIndicator
                                                            size="small"
                                                            color="#E11D48"
                                                        />
                                                    ) : (
                                                        <Text
                                                            className="text-[13px] font-bold"
                                                            style={{ color: "#E11D48" }}
                                                        >
                                                            Hủy yêu cầu
                                                        </Text>
                                                    )}
                                                </Pressable>
                                            ) : null}
                                        </>
                                    );
                                })()}
                            </ScrollView>
                        )}
                    </View>
                </View>
            </Modal>


            {/* =====================================================
             * CREATE MODAL
             * =================================================== */}

            <Modal
                visible={
                    openCreateModal
                }
                transparent
                animationType="fade"
                statusBarTranslucent
                onRequestClose={
                    closeCreate
                }
            >
                <KeyboardAvoidingView
                    behavior={
                        Platform.OS ===
                        "ios"
                            ? "padding"
                            : undefined
                    }
                    className="flex-1"
                >
                    <View className="flex-1 justify-end bg-[#172A49]/40">
                        <View className="max-h-[90%] overflow-hidden rounded-t-[24px] bg-white">
                            {/* MODAL HEADER */}

                            <View className="flex-row items-center border-b border-[#D9E6F2] bg-[#F7FAFC] px-5 py-4">
                                <View className="flex-1">
                                    <Text className="text-[16px] font-bold text-[#2F416D]">
                                        Tạo yêu cầu nghỉ
                                    </Text>

                                    <Text className="mt-1 text-[11px] text-[#587C8D]">
                                        Chọn loại nghỉ và thời gian phù hợp
                                    </Text>
                                </View>

                                <Pressable
                                    onPress={
                                        closeCreate
                                    }
                                    disabled={
                                        submitting
                                    }
                                    className="h-9 w-9 items-center justify-center rounded-xl bg-white"
                                >
                                    <X
                                        size={
                                            18
                                        }
                                        color="#587C8D"
                                    />
                                </Pressable>
                            </View>


                            <ScrollView
                                keyboardShouldPersistTaps="handled"
                                showsVerticalScrollIndicator={
                                    false
                                }
                                contentContainerStyle={{
                                    padding:
                                        20,
                                    paddingBottom:
                                        30,
                                }}
                            >
                                {/* LEAVE TYPE */}

                                <Text className="mb-1.5 text-[11px] font-semibold text-[#2F416D]">
                                    Loại nghỉ
                                </Text>

                                <View className="mb-4 flex-row rounded-xl bg-[#F1F5F9] p-1">
                                    <Pressable
                                        onPress={() =>
                                            setLeaveType(
                                                "FULL_DAY",
                                            )
                                        }
                                        className={`h-10 flex-1 items-center justify-center rounded-lg border ${
                                            leaveType ===
                                            "FULL_DAY"
                                                ? "border-[#B9CDE7] bg-[#E4EDF9]"
                                                : "border-transparent"
                                        }`}
                                    >
                                        <Text
                                            className={`text-[12px] font-bold ${
                                                leaveType ===
                                                "FULL_DAY"
                                                    ? "text-[#2F416D]"
                                                    : "text-[#587C8D]"
                                            }`}
                                        >
                                            Cả ngày
                                        </Text>
                                    </Pressable>

                                    <Pressable
                                        onPress={() =>
                                            setLeaveType(
                                                "HOURLY",
                                            )
                                        }
                                        className={`h-10 flex-1 items-center justify-center rounded-lg border ${
                                            leaveType ===
                                            "HOURLY"
                                                ? "border-[#B9CDE7] bg-[#E4EDF9]"
                                                : "border-transparent"
                                        }`}
                                    >
                                        <Text
                                            className={`text-[12px] font-bold ${
                                                leaveType ===
                                                "HOURLY"
                                                    ? "text-[#2F416D]"
                                                    : "text-[#587C8D]"
                                            }`}
                                        >
                                            Theo giờ
                                        </Text>
                                    </Pressable>
                                </View>


                                {leaveType ===
                                "FULL_DAY" ? (
                                    <View className="mb-4 flex-row">
                                        <View className="mr-2 flex-1">
                                            <DateField
                                                label="Từ ngày"
                                                value={
                                                    startDate
                                                }
                                                field="startDate"
                                            />
                                        </View>

                                        <View className="ml-2 flex-1">
                                            <DateField
                                                label="Đến ngày"
                                                value={
                                                    endDate
                                                }
                                                field="endDate"
                                            />
                                        </View>
                                    </View>
                                ) : (
                                    <>
                                        <View className="mb-4">
                                            <DateField
                                                label="Ngày nghỉ"
                                                value={
                                                    leaveDate
                                                }
                                                field="leaveDate"
                                            />
                                        </View>

                                        <View className="mb-4 flex-row">
                                            <View className="mr-2 flex-1">
                                                <TimeField
                                                    label="Giờ bắt đầu"
                                                    value={
                                                        startTime
                                                    }
                                                    field="startTime"
                                                />
                                            </View>

                                            <View className="ml-2 flex-1">
                                                <TimeField
                                                    label="Giờ kết thúc"
                                                    value={
                                                        endTime
                                                    }
                                                    field="endTime"
                                                />
                                            </View>
                                        </View>
                                    </>
                                )}


                                {/* REASON */}

                                <Text className="mb-1.5 text-[11px] font-semibold text-[#2F416D]">
                                    Lý do nghỉ
                                </Text>

                                <View className="rounded-xl border border-[#D9E6F2] bg-white">
                                    <TextInput
                                        value={
                                            reason
                                        }
                                        onChangeText={
                                            setReason
                                        }
                                        placeholder="Nhập lý do nghỉ..."
                                        placeholderTextColor="#94A3B8"
                                        multiline
                                        maxLength={
                                            1000
                                        }
                                        textAlignVertical="top"
                                        className="min-h-[100px] px-3 py-3 text-[12px] leading-5 text-[#2F416D]"
                                    />

                                    <Text className="pb-2 pr-3 text-right text-[10px] text-[#64748B]">
                                        {
                                            reason.length
                                        }
                                        /1000
                                    </Text>
                                </View>


                                {/* ACTIONS */}

                                <View className="mt-5 flex-row border-t border-[#EDF1F4] pt-4">
                                    <Pressable
                                        onPress={
                                            closeCreate
                                        }
                                        disabled={
                                            submitting
                                        }
                                        className="mr-2 h-11 flex-1 items-center justify-center rounded-xl border border-[#D9E6F2] bg-white active:opacity-70"
                                    >
                                        <Text className="text-[12px] font-semibold text-[#587C8D]">
                                            Hủy
                                        </Text>
                                    </Pressable>

                                    <Pressable
                                        onPress={() =>
                                            void handleSubmit()
                                        }
                                        disabled={
                                            submitting
                                        }
                                        className={`ml-2 h-11 flex-1 flex-row items-center justify-center rounded-xl bg-[#2F416D] ${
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
                                        ) : null}

                                        <Text className="ml-2 text-[12px] font-bold text-white">
                                            {submitting
                                                ? "Đang gửi..."
                                                : "Gửi yêu cầu"}
                                        </Text>
                                    </Pressable>
                                </View>
                            </ScrollView>

                            {/* PICKER NGÀY / GIỜ */}
                            {picker && (
                                <View className="absolute inset-0 z-50 justify-end bg-[#172A49]/30">
                                    <Pressable
                                        onPress={() => setPicker(null)}
                                        className="absolute inset-0"
                                    />

                                    <View className="rounded-t-[24px] bg-white px-5 pb-8 pt-3">
                                        <View className="items-center">
                                            <View className="h-1.5 w-10 rounded-full bg-slate-200" />
                                        </View>

                                        <View className="mt-3 flex-row items-center justify-between">
                                            <View>
                                                <Text className="text-[14px] font-bold text-[#2F416D]">
                                                    {picker.mode === "date"
                                                        ? "Chọn ngày"
                                                        : "Chọn giờ"}
                                                </Text>

                                                <Text className="mt-0.5 text-[11px] text-[#587C8D]">
                                                    {picker.mode === "date"
                                                        ? "Chọn ngày nghỉ phù hợp"
                                                        : "Chọn thời gian nghỉ"}
                                                </Text>
                                            </View>

                                            <Pressable
                                                onPress={() => setPicker(null)}
                                                className="rounded-xl bg-[#2F416D] px-4 py-2.5 active:opacity-80"
                                            >
                                                <Text className="text-[11px] font-bold text-white">
                                                    Xong
                                                </Text>
                                            </Pressable>
                                        </View>

                                        <View className="mt-3 overflow-hidden rounded-2xl bg-[#F8FAFC]">
                                            <DateTimePicker
                                                value={getPickerValue()}
                                                mode={picker.mode}
                                                display={Platform.OS === "ios" ? "spinner" : "default"}
                                                is24Hour
                                                onChange={handlePickerChange}
                                                themeVariant="light"
                                                textColor="#2F416D"
                                            />
                                        </View>
                                    </View>
                                </View>
                            )}

                            </View>
                            </View>
                            </KeyboardAvoidingView>
                            </Modal>
        </SafeAreaView>
    );
}