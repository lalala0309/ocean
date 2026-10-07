import React, {
    useEffect,
    useState,
} from "react";

import {
    ActivityIndicator,
    Alert,
    Modal,
    Pressable,
    ScrollView,
    StyleSheet,
    Switch,
    Text,
    View,
} from "react-native";

import {
    ArrowLeft,
} from "lucide-react-native";

import {
    useNavigation,
} from "@react-navigation/native";

import {
    getProviderWorkingHours,
    updateProviderWorkingHours,
    type ProviderWorkingHour,
} from "../../api/ProviderApi";

import {
    useAuth,
} from "../../hooks/useAuth";

import ProviderLayout from "../../layouts/ProviderLayout";

const DAY_LABELS: Record<number, string> = {
    1: "Thứ 2",
    2: "Thứ 3",
    3: "Thứ 4",
    4: "Thứ 5",
    5: "Thứ 6",
    6: "Thứ 7",
    7: "Chủ nhật",
};

const TIME_OPTIONS: string[] = [];

for (let hour = 0; hour < 24; hour++) {
    for (
        let minute = 0;
        minute < 60;
        minute += 30
    ) {
        TIME_OPTIONS.push(
            `${String(hour).padStart(
                2,
                "0",
            )}:${String(
                minute,
            ).padStart(2, "0")}`,
        );
    }
}

const formatTime = (
    value?: string | null,
) => {
    if (!value) {
        return "--:--";
    }

    return value.slice(0, 5);
};

export default function ProviderWorkingHoursScreen() {
    const {
        user,
    } = useAuth();

    const navigation =
        useNavigation<any>();

    const [
        loading,
        setLoading,
    ] = useState(true);

    const [
        workingHours,
        setWorkingHours,
    ] = useState<ProviderWorkingHour[]>(
        [],
    );

    const [
        isEditing,
        setIsEditing,
    ] = useState(false);

    const [
        originalWorkingHours,
        setOriginalWorkingHours,
    ] = useState<ProviderWorkingHour[]>([]);

    const [
        saving,
        setSaving,
    ] = useState(false);

    const [
        timePicker,
        setTimePicker,
    ] = useState<{
        visible: boolean;
        dayOfWeek: number | null;
        field:
            | "openTime"
            | "closeTime"
            | null;
        value: string;
    }>({
        visible: false,
        dayOfWeek: null,
        field: null,
        value: "08:00",
    });

    const [
        error,
        setError,
    ] = useState<string | null>(
        null,
    );

    useEffect(() => {
        const authId = user?.authId;

        if (!authId) {
            setError(
                "Không tìm thấy tài khoản Provider.",
            );

            setLoading(false);

            return;
        }

        const loadWorkingHours =
            async () => {
                try {
                    setLoading(true);
                    setError(null);

                    const data =
                        await getProviderWorkingHours(
                            authId,
                        );

                    console.log(
                        "PROVIDER WORKING HOURS:",
                        data,
                    );

                    setWorkingHours(
                        data ?? [],
                    );
                } catch (loadError: any) {
                    console.error(
                        "LOAD WORKING HOURS ERROR:",
                        loadError?.response?.data ??
                            loadError,
                    );

                    setError(
                        loadError?.response?.data
                            ?.message ??
                            loadError?.message ??
                            "Không thể tải lịch hoạt động.",
                    );
                } finally {
                    setLoading(false);
                }
            };

        void loadWorkingHours();
    }, [user?.authId]);

    const handleToggleDay = (
        dayOfWeek: number,
    ) => {
        if (!isEditing) {
            return;
        }

        setWorkingHours(
            (current) =>
                current.map((item) => {
                    if (
                        item.dayOfWeek !==
                        dayOfWeek
                    ) {
                        return item;
                    }

                    // Đang nghỉ -> bật hoạt động
                    if (item.isClosed) {
                        return {
                            ...item,
                            isClosed: false,
                            openTime:
                                item.openTime ??
                                "08:00",
                            closeTime:
                                item.closeTime ??
                                "20:00",
                        };
                    }

                    // Đang hoạt động -> chuyển thành nghỉ
                    return {
                        ...item,
                        isClosed: true,
                    };
                }),
        );
    };

    const handleStartEdit = () => {
        setOriginalWorkingHours(
            workingHours.map((item) => ({
                ...item,
            })),
        );

        setIsEditing(true);
    };

    const handleCancelEdit = () => {
        setWorkingHours(
            originalWorkingHours.map(
                (item) => ({
                    ...item,
                }),
            ),
        );

        setIsEditing(false);
    };

    const handleSave = async () => {
        const authId = user?.authId;

        if (!authId) {
            Alert.alert(
                "Lỗi",
                "Không tìm thấy tài khoản Provider.",
            );

            return;
        }

        for (const item of workingHours) {
            if (item.isClosed) {
                continue;
            }

            const openTime =
                formatTime(item.openTime);

            const closeTime =
                formatTime(item.closeTime);

            if (
                openTime === "--:--" ||
                closeTime === "--:--"
            ) {
                Alert.alert(
                    "Thiếu thời gian",
                    `${
                        DAY_LABELS[
                            item.dayOfWeek
                        ]
                    }: Vui lòng chọn giờ mở cửa và đóng cửa.`,
                );

                return;
            }

            if (openTime >= closeTime) {
                Alert.alert(
                    "Thời gian không hợp lệ",
                    `${
                        DAY_LABELS[
                            item.dayOfWeek
                        ]
                    }: Giờ mở cửa phải sớm hơn giờ đóng cửa.`,
                );

                return;
            }
        }

        const payload =
            workingHours.map(
                (item) => ({
                    dayOfWeek:
                        item.dayOfWeek,

                    openTime:
                        item.isClosed
                            ? null
                            : formatTime(
                                item.openTime,
                            ),

                    closeTime:
                        item.isClosed
                            ? null
                            : formatTime(
                                item.closeTime,
                            ),

                    isClosed:
                        item.isClosed,
                }),
            );

        try {
            setSaving(true);

            const data =
                await updateProviderWorkingHours(
                    authId,
                    payload,
                );

            setWorkingHours(
                data ?? [],
            );

            setOriginalWorkingHours(
                [],
            );

            setIsEditing(false);

            Alert.alert(
                "Thành công",
                "Đã lưu lịch hoạt động.",
            );
        } catch (saveError: any) {
            console.error(
                "SAVE WORKING HOURS ERROR:",
                saveError?.response?.data ??
                    saveError,
            );

            Alert.alert(
                "Không thể lưu",
                saveError?.response?.data
                    ?.message ??
                    saveError?.message ??
                    "Không thể lưu lịch hoạt động. Vui lòng thử lại.",
            );
        } finally {
            setSaving(false);
        }
    };

    const handleOpenTimePicker = (
        dayOfWeek: number,
        field:
            | "openTime"
            | "closeTime",
        value?: string | null,
    ) => {
        if (!isEditing) {
            return;
        }

        setTimePicker({
            visible: true,
            dayOfWeek,
            field,
            value:
                formatTime(value) ===
                "--:--"
                    ? field ===
                    "openTime"
                        ? "08:00"
                        : "20:00"
                    : formatTime(
                        value,
                    ),
        });
    };

    const handleConfirmTime = () => {
        if (
            timePicker.dayOfWeek ===
                null ||
            timePicker.field === null
        ) {
            return;
        }

        setWorkingHours(
            (current) =>
                current.map((item) =>
                    item.dayOfWeek ===
                    timePicker.dayOfWeek
                        ? {
                            ...item,
                            [timePicker.field!]:
                                timePicker.value,
                        }
                        : item,
                ),
        );

        setTimePicker(
            (current) => ({
                ...current,
                visible: false,
            }),
        );
    };

    const handleCloseTimePicker = () => {
        setTimePicker(
            (current) => ({
                ...current,
                visible: false,
            }),
        );
    };

    if (loading) {
        return (
            <ProviderLayout>
                <Header
                    onBack={() =>
                        navigation.goBack()
                    }
                />

                <View
                    style={
                        styles.center
                    }
                >
                    <ActivityIndicator
                        size="large"
                        color="#2F416D"
                    />

                    <Text
                        style={
                            styles.loadingText
                        }
                    >
                        Đang tải lịch hoạt động...
                    </Text>
                </View>
            </ProviderLayout>
        );
    }

    if (error) {
        return (
            <ProviderLayout>
                <Header
                    onBack={() =>
                        navigation.goBack()
                    }
                />

                <View
                    style={
                        styles.center
                    }
                >
                    <Text
                        style={
                            styles.errorText
                        }
                    >
                        {error}
                    </Text>
                </View>
            </ProviderLayout>
        );
    }

    return (
        <ProviderLayout>
            <Header
                onBack={() =>
                    navigation.goBack()
                }
            />

            <ScrollView
                style={
                    styles.container
                }
                contentContainerStyle={
                    styles.content
                }
                showsVerticalScrollIndicator={
                    false
                }
            >
                {/* HEADER PAGE */}
                <View
                    style={
                        styles.titleRow
                    }
                >
                    <View
                        style={
                            styles.titleContent
                        }
                    >
                        <Text
                            style={
                                styles.title
                            }
                        >
                            Lịch hoạt động
                        </Text>

                        <Text
                            style={
                                styles.description
                            }
                        >
                            Thiết lập thời gian hoạt động
                            của cửa hàng theo từng ngày.
                        </Text>
                    </View>

                    {!isEditing ? (
                        <Pressable
                            onPress={
                                handleStartEdit
                            }
                            style={
                                styles.editButton
                            }
                        >
                            <Text
                                style={
                                    styles.editButtonText
                                }
                            >
                                Chỉnh sửa
                            </Text>
                        </Pressable>
                    ) : (
                        <View
                            style={
                                styles.actionRow
                            }
                        >
                            <Pressable
                                disabled={saving}
                                onPress={
                                    handleCancelEdit
                                }
                                style={
                                    styles.cancelButton
                                }
                            >
                                <Text
                                    style={
                                        styles.cancelButtonText
                                    }
                                >
                                    Hủy
                                </Text>
                            </Pressable>

                            <Pressable
                                disabled={saving}
                                onPress={() =>
                                    void handleSave()
                                }
                                style={[
                                    styles.saveButton,
                                    saving &&
                                        styles.buttonDisabled,
                                ]}
                            >
                                {saving ? (
                                    <ActivityIndicator
                                        size="small"
                                        color="#FFFFFF"
                                    />
                                ) : (
                                    <Text
                                        style={
                                            styles.saveButtonText
                                        }
                                    >
                                        Lưu
                                    </Text>
                                )}
                            </Pressable>
                        </View>
                    )}
                </View>

                {/* LỊCH TRONG TUẦN */}
                {workingHours.map(
                    (item) => (
                        <View
                            key={
                                item.dayOfWeek
                            }
                            style={
                                styles.card
                            }
                        >
                            <View
                                style={
                                    styles.cardHeader
                                }
                            >
                                <View
                                    style={
                                        styles.dayStatusRow
                                    }
                                >
                                    <Text
                                        style={
                                            styles.day
                                        }
                                    >
                                        {DAY_LABELS[
                                            item.dayOfWeek
                                        ] ??
                                            `Ngày ${item.dayOfWeek}`}
                                    </Text>

                                    <View
                                        style={[
                                            styles.statusBadge,
                                            item.isClosed
                                                ? styles.closedBadge
                                                : styles.openBadge,
                                        ]}
                                    >
                                        {!item.isClosed && (
                                            <View
                                                style={
                                                    styles.statusDot
                                                }
                                            />
                                        )}

                                        <Text
                                            style={[
                                                styles.statusText,
                                                item.isClosed
                                                    ? styles.closedText
                                                    : styles.openText,
                                            ]}
                                        >
                                            {item.isClosed
                                                ? "Nghỉ"
                                                : "Hoạt động"}
                                        </Text>
                                    </View>
                                </View>

                                <Switch
                                    value={
                                        !item.isClosed
                                    }
                                    disabled={
                                        !isEditing
                                    }
                                    onValueChange={() =>
                                        handleToggleDay(
                                            item.dayOfWeek,
                                        )
                                    }
                                    trackColor={{
                                        false: "#CDD5DB",
                                        true: "#4CAF78",
                                    }}
                                    thumbColor="#FFFFFF"
                                    style={{
                                        transform:
                                            [
                                                {
                                                    scaleX:
                                                        0.84,
                                                },
                                                {
                                                    scaleY:
                                                        0.84,
                                                },
                                            ],
                                    }}
                                />
                            </View>

                            {item.isClosed ? (
                                <Text
                                    style={
                                        styles.timeClosedText
                                    }
                                >
                                    Nghỉ cả ngày
                                </Text>
                            ) : (
                                <View
                                    style={
                                        styles.timeEditRow
                                    }
                                >
                                    <Pressable
                                        disabled={
                                            !isEditing
                                        }
                                        onPress={() =>
                                            handleOpenTimePicker(
                                                item.dayOfWeek,
                                                "openTime",
                                                item.openTime,
                                            )
                                        }
                                        style={[
                                            styles.timeButton,
                                            !isEditing &&
                                                styles.timeButtonDisabled,
                                        ]}
                                    >
                                        <Text
                                            style={
                                                styles.timeSmallLabel
                                            }
                                        >
                                            Mở
                                        </Text>

                                        <Text
                                            style={
                                                styles.timeButtonText
                                            }
                                        >
                                            {formatTime(
                                                item.openTime,
                                            )}
                                        </Text>
                                    </Pressable>

                                    <Text
                                        style={
                                            styles.timeArrow
                                        }
                                    >
                                        →
                                    </Text>

                                    <Pressable
                                        disabled={
                                            !isEditing
                                        }
                                        onPress={() =>
                                            handleOpenTimePicker(
                                                item.dayOfWeek,
                                                "closeTime",
                                                item.closeTime,
                                            )
                                        }
                                        style={[
                                            styles.timeButton,
                                            !isEditing &&
                                                styles.timeButtonDisabled,
                                        ]}
                                    >
                                        <Text
                                            style={
                                                styles.timeSmallLabel
                                            }
                                        >
                                            Đóng
                                        </Text>

                                        <Text
                                            style={
                                                styles.timeButtonText
                                            }
                                        >
                                            {formatTime(
                                                item.closeTime,
                                            )}
                                        </Text>
                                    </Pressable>
                                </View>
                            )}
                        </View>
                    ),
                )}

                {workingHours.length ===
                    0 && (
                    <Text
                        style={
                            styles.emptyText
                        }
                    >
                        Chưa có lịch hoạt động.
                    </Text>
                )}
            </ScrollView>

            <Modal
                        visible={
                            timePicker.visible
                        }
                        transparent
                        animationType="slide"
                        onRequestClose={
                            handleCloseTimePicker
                        }
                    >
                        <Pressable
                            style={
                                styles.modalOverlay
                            }
                            onPress={
                                handleCloseTimePicker
                            }
                        >
                            <Pressable
                                style={
                                    styles.modalContent
                                }
                                onPress={(
                                    event,
                                ) =>
                                    event.stopPropagation()
                                }
                            >
                                <View
                                    style={
                                        styles.modalHeader
                                    }
                                >
                                    <Pressable
                                        onPress={
                                            handleCloseTimePicker
                                        }
                                    >
                                        <Text
                                            style={
                                                styles.modalCancel
                                            }
                                        >
                                            Hủy
                                        </Text>
                                    </Pressable>

                                    <Text
                                        style={
                                            styles.modalTitle
                                        }
                                    >
                                        {timePicker.field ===
                                        "openTime"
                                            ? "Giờ mở cửa"
                                            : "Giờ đóng cửa"}
                                    </Text>

                                    <Pressable
                                        onPress={
                                            handleConfirmTime
                                        }
                                    >
                                        <Text
                                            style={
                                                styles.modalDone
                                            }
                                        >
                                            Xong
                                        </Text>
                                    </Pressable>
                                </View>

                                <ScrollView
                                    style={styles.timeList}
                                    showsVerticalScrollIndicator={false}
                                >
                                    {TIME_OPTIONS.map((time) => {
                                        const selected =
                                            timePicker.value === time;

                                        return (
                                            <Pressable
                                                key={time}
                                                onPress={() =>
                                                    setTimePicker(
                                                        (current) => ({
                                                            ...current,
                                                            value: time,
                                                        }),
                                                    )
                                                }
                                                style={[
                                                    styles.timeOption,
                                                    selected &&
                                                        styles.timeOptionSelected,
                                                ]}
                                            >
                                                <Text
                                                    style={[
                                                        styles.timeOptionText,
                                                        selected &&
                                                            styles.timeOptionTextSelected,
                                                    ]}
                                                >
                                                    {time}
                                                </Text>

                                                {selected && (
                                                    <Text
                                                        style={
                                                            styles.selectedMark
                                                        }
                                                    >
                                                        ✓
                                                    </Text>
                                                )}
                                            </Pressable>
                                        );
                                    })}
                                </ScrollView>
                            </Pressable>
                        </Pressable>
                    </Modal>
            
        </ProviderLayout>
    );
}

function Header({
    onBack,
}: {
    onBack: () => void;
}) {
    return (
        <View className="flex-row items-center bg-primary px-4 py-3">
            <Pressable
                onPress={onBack}
                className="h-10 w-10 items-center justify-center rounded-xl bg-white/10"
            >
                <ArrowLeft
                    size={21}
                    color="#FFFFFF"
                />
            </Pressable>

            <View className="ml-3 flex-1">
                <Text className="text-[10px] font-semibold text-[#CBD9E6]">
                    Hồ sơ
                </Text>

                <Text className="mt-0.5 text-[17px] font-black text-white">
                    Lịch hoạt động
                </Text>
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: "#F5EFEB",
    },

    content: {
        paddingHorizontal: 16,
        paddingTop: 15,
        paddingBottom: 26,
    },

    center: {
        flex: 1,
        justifyContent: "center",
        alignItems: "center",
        padding: 20,
        backgroundColor: "#F5EFEB",
    },

    titleRow: {
        flexDirection: "row",
        alignItems: "flex-start",
        justifyContent: "space-between",
        marginBottom: 12,
    },

    titleContent: {
        flex: 1,
        paddingRight: 12,
    },

    title: {
        fontSize: 19,
        fontWeight: "800",
        color: "#2F416D",
    },

    description: {
        marginTop: 4,
        fontSize: 11,
        lineHeight: 16,
        color: "#587C8D",
    },

    editButton: {
        marginTop: 2,
        paddingHorizontal: 12,
        paddingVertical: 7,
        borderRadius: 9,
        borderWidth: 1,
        borderColor: "#CBD9E6",
        backgroundColor: "#FFFFFF",
    },

    editButtonActive: {
        backgroundColor: "#F4F6F8",
    },

    editButtonText: {
        fontSize: 10,
        fontWeight: "700",
        color: "#2F416D",
    },

    editButtonTextActive: {
        color: "#78909C",
    },

    card: {
        backgroundColor: "#FFFFFF",
        borderRadius: 11,
        paddingHorizontal: 13,
        paddingVertical: 10,
        marginBottom: 7,
        borderWidth: 1,
        borderColor: "#D9E6F2",
    },

    cardHeader: {
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
    },

    dayStatusRow: {
        flexDirection: "row",
        alignItems: "center",
        flex: 1,
    },

    day: {
        fontSize: 13,
        fontWeight: "800",
        color: "#172B4D",
    },

    statusBadge: {
        marginLeft: 9,
        flexDirection: "row",
        alignItems: "center",
        paddingHorizontal: 7,
        paddingVertical: 3,
        borderRadius: 20,
    },

    openBadge: {
        backgroundColor: "#ECF9F1",
    },

    closedBadge: {
        backgroundColor: "#FFF4E8",
    },

    statusDot: {
        width: 5,
        height: 5,
        borderRadius: 3,
        marginRight: 4,
        backgroundColor: "#39A96B",
    },

    statusText: {
        fontSize: 9,
        fontWeight: "700",
    },

    openText: {
        color: "#39A96B",
    },

    closedText: {
        color: "#C97A2B",
    },

    timeEditRow: {
        marginTop: 7,
        flexDirection: "row",
        alignItems: "center",
    },

    timeButton: {
        minWidth: 92,
        flexDirection: "row",
        alignItems: "center",
        paddingHorizontal: 10,
        paddingVertical: 7,
        borderRadius: 9,
        borderWidth: 1,
        borderColor: "#CBD9E6",
        backgroundColor: "#FFFFFF",
    },

    timeButtonDisabled: {
        backgroundColor: "#F7F9FB",
        borderColor: "#E3E8EC",
    },

    timeSmallLabel: {
        marginRight: 6,
        fontSize: 9,
        fontWeight: "600",
        color: "#78909C",
    },

    timeButtonText: {
        fontSize: 11,
        fontWeight: "800",
        color: "#2F416D",
    },

    timeArrow: {
        marginHorizontal: 9,
        fontSize: 13,
        fontWeight: "700",
        color: "#78909C",
    },

    timeClosedText: {
        marginTop: 6,
        fontSize: 11,
        fontWeight: "700",
        color: "#B47A3D",
    },

    modalOverlay: {
        flex: 1,
        justifyContent: "flex-end",
        backgroundColor:
            "rgba(0, 0, 0, 0.35)",
    },

    modalContent: {
        backgroundColor: "#FFFFFF",
        borderTopLeftRadius: 20,
        borderTopRightRadius: 20,
        paddingBottom: 18,
    },

    modalHeader: {
        height: 56,
        flexDirection: "row",
        alignItems: "center",
        justifyContent:
            "space-between",
        paddingHorizontal: 18,
        borderBottomWidth: 1,
        borderBottomColor:
            "#E5E9EC",
    },

    modalTitle: {
        fontSize: 13,
        fontWeight: "800",
        color: "#172B4D",
    },

    modalCancel: {
        fontSize: 12,
        fontWeight: "600",
        color: "#78909C",
    },

    modalDone: {
        fontSize: 12,
        fontWeight: "800",
        color: "#2F416D",
    },

    loadingText: {
        marginTop: 10,
        fontSize: 11,
        color: "#587C8D",
    },

    errorText: {
        fontSize: 11,
        color: "#DC2626",
        textAlign: "center",
    },

    emptyText: {
        marginTop: 20,
        textAlign: "center",
        color: "#78909C",
        fontSize: 11,
    },

    timeList: {
        maxHeight: 320,
        paddingHorizontal: 16,
        paddingTop: 8,
    },

    timeOption: {
        height: 44,
        paddingHorizontal: 14,
        marginBottom: 5,
        borderRadius: 10,
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
        backgroundColor: "#F8FAFC",
        borderWidth: 1,
        borderColor: "#E5E9EC",
    },

    timeOptionSelected: {
        backgroundColor: "#EEF5FF",
        borderColor: "#587C8D",
    },

    timeOptionText: {
        fontSize: 13,
        fontWeight: "600",
        color: "#587C8D",
    },

    timeOptionTextSelected: {
        fontWeight: "800",
        color: "#2F416D",
    },

    selectedMark: {
        fontSize: 15,
        fontWeight: "900",
        color: "#2F416D",
    },

    actionRow: {
        flexDirection: "row",
        alignItems: "center",
        gap: 7,
    },

    cancelButton: {
        paddingHorizontal: 11,
        paddingVertical: 7,
        borderRadius: 9,
        borderWidth: 1,
        borderColor: "#CBD9E6",
        backgroundColor: "#FFFFFF",
    },

    cancelButtonText: {
        fontSize: 10,
        fontWeight: "700",
        color: "#587C8D",
    },

    saveButton: {
        minWidth: 52,
        paddingHorizontal: 12,
        paddingVertical: 8,
        borderRadius: 9,
        alignItems: "center",
        justifyContent: "center",
        backgroundColor: "#2F416D",
    },

    saveButtonText: {
        fontSize: 10,
        fontWeight: "800",
        color: "#FFFFFF",
    },

    buttonDisabled: {
        opacity: 0.6,
    },
});