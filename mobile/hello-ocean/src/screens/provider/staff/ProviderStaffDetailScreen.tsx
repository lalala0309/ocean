import {
    ActivityIndicator,
    Alert,
    Image,
    Pressable,
    ScrollView,
    Text,
    View,
} from "react-native";

import {
    useCallback,
    useState,
} from "react";

import {
    ArrowLeft,
    CalendarDays,
    Clock,
    Lock,
    Mail,
    Pencil,
    Phone,
    Trash2,
    Unlock,
    UserRound,
} from "lucide-react-native";

import {
    useFocusEffect,
} from "@react-navigation/native";

import type {
    NativeStackScreenProps,
} from "@react-navigation/native-stack";

import type {
    ProviderStackParamList,
} from "../../../navigation/types";

import ProviderLayout from "../../../layouts/ProviderLayout";

import {
    deleteProviderEmployee,
    getProviderEmployees,
    toggleProviderEmployeeStatus,
    type ProviderEmployee,
} from "../../../api/ProviderApi";

import {
    useAuth,
} from "../../../hooks/useAuth";

type Props =
    NativeStackScreenProps<
        ProviderStackParamList,
        "ProviderStaffDetail"
    >;

export default function ProviderStaffDetailScreen({
    navigation,
    route,
}: Props) {
    const {
        user,
    } = useAuth();

    const {
        employeeId,
    } = route.params;

    const [
        employee,
        setEmployee,
    ] = useState<ProviderEmployee | null>(
        null,
    );

    const [
        loading,
        setLoading,
    ] = useState(true);

    const [
        changingStatus,
        setChangingStatus,
    ] = useState(false);

    const loadEmployee =
        useCallback(async () => {
            const providerUserId =
                user?.authId;

            if (!providerUserId) {
                setLoading(false);
                return;
            }

            try {
                setLoading(true);

                const employees =
                    await getProviderEmployees(
                        providerUserId,
                    );

                const selected =
                    employees.find(
                        (item) =>
                            item.employeeId ===
                            employeeId,
                    ) ?? null;

                setEmployee(
                    selected,
                );
            } catch (error) {
                console.error(
                    "LOAD EMPLOYEE DETAIL ERROR:",
                    error,
                );

                Alert.alert(
                    "Không thể tải dữ liệu",
                    "Không thể tải thông tin nhân viên.",
                );
            } finally {
                setLoading(false);
            }
        }, [
            employeeId,
            user?.authId,
        ]);

    useFocusEffect(
        useCallback(() => {
            void loadEmployee();
        }, [loadEmployee]),
    );

    const handleToggleStatus = () => {
        if (!employee) {
            return;
        }

        const isActive =
            employee.isActive === true;

        Alert.alert(
            isActive
                ? "Tạm khóa nhân viên"
                : "Mở khóa nhân viên",
            isActive
                ? "Bạn có chắc muốn tạm khóa tài khoản nhân viên này không?"
                : "Bạn có chắc muốn mở khóa tài khoản nhân viên này không?",
            [
                {
                    text: "Hủy",
                    style: "cancel",
                },
                {
                    text: "Xác nhận",
                    onPress: async () => {
                        try {
                            setChangingStatus(
                                true,
                            );

                            const updated =
                                await toggleProviderEmployeeStatus(
                                    employee.employeeId,
                                );

                            setEmployee(
                                updated,
                            );
                        } catch (error: any) {
                            console.error(
                                "TOGGLE EMPLOYEE STATUS ERROR:",
                                error,
                            );

                            Alert.alert(
                                "Không thể cập nhật",
                                error?.response?.data
                                    ?.message ??
                                    error?.response?.data
                                        ?.error ??
                                    "Không thể đổi trạng thái nhân viên.",
                            );
                        } finally {
                            setChangingStatus(
                                false,
                            );
                        }
                    },
                },
            ],
        );
    };

    const handleDelete = () => {
        if (!employee) {
            return;
        }

        Alert.alert(
            "Xóa nhân viên",
            "Bạn có chắc muốn xóa nhân viên này không?",
            [
                {
                    text: "Hủy",
                    style: "cancel",
                },
                {
                    text: "Xóa",
                    style: "destructive",
                    onPress: async () => {
                        try {
                            await deleteProviderEmployee(
                                employee.employeeId,
                            );

                            Alert.alert(
                                "Thành công",
                                "Đã xóa nhân viên.",
                                [
                                    {
                                        text: "OK",
                                        onPress: () =>
                                            navigation.goBack(),
                                    },
                                ],
                            );
                        } catch (error: any) {
                            console.error(
                                "DELETE EMPLOYEE ERROR:",
                                error,
                            );

                            Alert.alert(
                                "Không thể xóa",
                                error?.response?.data
                                    ?.message ??
                                    error?.response?.data
                                        ?.error ??
                                    "Không thể xóa nhân viên.",
                            );
                        }
                    },
                },
            ],
        );
    };

    if (loading) {
        return (
            <ProviderLayout>
                <View className="flex-1 items-center justify-center bg-[#F5EFEB]">
                    <ActivityIndicator
                        size="large"
                        color="#2F416D"
                    />

                    <Text className="mt-3 text-[12px] text-[#587C8D]">
                        Đang tải thông tin nhân viên...
                    </Text>
                </View>
            </ProviderLayout>
        );
    }

    if (!employee) {
        return (
            <ProviderLayout>
                <View className="flex-1 bg-[#F5EFEB]">
                    <DetailHeader
                        title="Chi tiết nhân viên"
                        onBack={() =>
                            navigation.goBack()
                        }
                    />

                    <View className="flex-1 items-center justify-center px-5">
                        <UserRound
                            size={30}
                            color="#94A3B8"
                        />

                        <Text className="mt-3 text-[14px] font-bold text-[#2F416D]">
                            Không tìm thấy nhân viên
                        </Text>

                        <Pressable
                            onPress={() =>
                                navigation.goBack()
                            }
                            className="mt-4 rounded-xl bg-[#2F416D] px-5 py-3"
                        >
                            <Text className="text-[11px] font-bold text-white">
                                Quay lại danh sách
                            </Text>
                        </Pressable>
                    </View>
                </View>
            </ProviderLayout>
        );
    }

    const name =
        employee.fullName ??
        employee.displayName ??
        employee.name ??
        "Chưa cập nhật";

    return (
        <ProviderLayout>
            <View className="flex-1 bg-[#F5EFEB]">
                <DetailHeader
                    title="Chi tiết nhân viên"
                    onBack={() =>
                        navigation.goBack()
                    }
                />

                <ScrollView
                    showsVerticalScrollIndicator={
                        false
                    }
                    contentContainerStyle={{
                        padding: 20,
                        paddingBottom: 40,
                    }}
                >
                    {/* PROFILE */}
                    <View className="items-center rounded-2xl border border-[#DDE5EC] bg-white px-5 py-6">
                        <EmployeeAvatar
                            employee={
                                employee
                            }
                        />

                        <Text className="mt-4 text-center text-[18px] font-black text-[#2F416D]">
                            {name}
                        </Text>

                        <Text className="mt-1 text-[11px] font-semibold text-[#587C8D]">
                            NV
                            {String(
                                employee.employeeId,
                            ).padStart(
                                3,
                                "0",
                            )}
                        </Text>

                        <View className="mt-3">
                            <StatusBadge
                                active={
                                    employee.isActive ===
                                    true
                                }
                            />
                        </View>
                    </View>

                    {/* INFORMATION */}
                    <View className="mt-4 overflow-hidden rounded-2xl border border-[#DDE5EC] bg-white">
                        <View className="border-b border-[#E7EDF2] bg-[#F3F6FA] px-4 py-3.5">
                            <Text className="text-[14px] font-bold text-[#2F416D]">
                                Thông tin nhân viên
                            </Text>
                        </View>

                        <View className="px-4">
                            <InfoRow
                                icon={Mail}
                                label="Email"
                                value={
                                    employee.email
                                }
                            />

                            <InfoRow
                                icon={Phone}
                                label="Số điện thoại"
                                value={
                                    employee.phone
                                }
                            />

                            <InfoRow
                                icon={UserRound}
                                label="Giới tính"
                                value={
                                    employee.gender
                                }
                            />

                            <InfoRow
                                icon={CalendarDays}
                                label="Ngày sinh"
                                value={formatDate(
                                    employee.dateOfBirth,
                                )}
                            />

                            <InfoRow
                                icon={CalendarDays}
                                label="Ngày vào làm"
                                value={formatDate(
                                    employee.joinedAt,
                                )}
                            />

                            <InfoRow
                                icon={Clock}
                                label="Đăng nhập gần nhất"
                                value={formatDateTime(
                                    employee.lastLoginAt,
                                )}
                            />

                            <InfoRow
                                icon={Clock}
                                label="Cập nhật lần cuối"
                                value={formatDateTime(
                                    employee.updatedAt,
                                )}
                                last
                            />
                        </View>
                    </View>

                    {/* ACTIONS */}
                    <View className="mt-4 rounded-2xl border border-[#DDE5EC] bg-white p-4">
                        <Text className="mb-3 text-[13px] font-bold text-[#2F416D]">
                            Thao tác
                        </Text>

                        <View className="flex-row gap-2">
                            {/* SỬA */}
                            <Pressable
                                onPress={() =>
                                    navigation.navigate(
                                        "ProviderStaffForm",
                                        {
                                            mode: "edit",
                                            employeeId:
                                                employee.employeeId,
                                        },
                                    )
                                }
                                className="h-11 flex-1 flex-row items-center justify-center rounded-xl bg-[#2F416D] active:opacity-80"
                            >
                                <Pencil
                                    size={15}
                                    color="#FFFFFF"
                                />

                                <Text className="ml-1.5 text-[10px] font-bold text-white">
                                    Sửa
                                </Text>
                            </Pressable>

                            {/* KHÓA / MỞ */}
                            <Pressable
                                disabled={changingStatus}
                                onPress={handleToggleStatus}
                                className="h-11 flex-1 flex-row items-center justify-center rounded-xl border border-[#D7E0E8] bg-white active:bg-slate-50"
                            >
                                {changingStatus ? (
                                    <ActivityIndicator
                                        size="small"
                                        color="#2F416D"
                                    />
                                ) : (
                                    <>
                                        {employee.isActive ? (
                                            <Lock
                                                size={15}
                                                color="#2F416D"
                                            />
                                        ) : (
                                            <Unlock
                                                size={15}
                                                color="#2F416D"
                                            />
                                        )}

                                        <Text className="ml-1.5 text-[10px] font-bold text-[#2F416D]">
                                            {employee.isActive
                                                ? "Khóa"
                                                : "Mở"}
                                        </Text>
                                    </>
                                )}
                            </Pressable>

                            {/* XÓA */}
                            <Pressable
                                onPress={handleDelete}
                                className="h-11 flex-1 flex-row items-center justify-center rounded-xl bg-red-50 active:opacity-70"
                            >
                                <Trash2
                                    size={15}
                                    color="#EF4444"
                                />

                                <Text className="ml-1.5 text-[10px] font-bold text-red-500">
                                    Xóa
                                </Text>
                            </Pressable>
                        </View>
                    </View>
                </ScrollView>
            </View>
        </ProviderLayout>
    );
}

function DetailHeader({
    title,
    onBack,
}: {
    title: string;
    onBack: () => void;
}) {
    return (
        <View className="flex-row items-center bg-[#2F416D] px-4 py-3">
            <Pressable
                onPress={onBack}
                className="h-10 w-10 items-center justify-center rounded-xl bg-white/10"
            >
                <ArrowLeft
                    size={20}
                    color="#FFFFFF"
                />
            </Pressable>

            <Text className="ml-3 text-[16px] font-bold text-white">
                {title}
            </Text>
        </View>
    );
}

function InfoRow({
    icon: Icon,
    label,
    value,
    last = false,
}: {
    icon: any;
    label: string;
    value?: string | null;
    last?: boolean;
}) {
    return (
        <View
            className={`flex-row items-center py-4 ${
                last
                    ? ""
                    : "border-b border-[#EDF1F4]"
            }`}
        >
            <View className="h-9 w-9 items-center justify-center rounded-xl bg-[#EEF2F7]">
                <Icon
                    size={16}
                    color="#587C8D"
                />
            </View>

            <View className="ml-3 flex-1">
                <Text className="text-[10px] font-semibold text-[#587C8D]">
                    {label}
                </Text>

                <Text className="mt-1 text-[12px] font-bold text-[#1E293B]">
                    {value ||
                        "Chưa cập nhật"}
                </Text>
            </View>
        </View>
    );
}

function StatusBadge({
    active,
}: {
    active: boolean;
}) {
    return (
        <View
            className={`rounded-full px-3 py-1.5 ${
                active
                    ? "bg-emerald-50"
                    : "bg-orange-50"
            }`}
        >
            <Text
                className={`text-[10px] font-bold ${
                    active
                        ? "text-emerald-600"
                        : "text-orange-600"
                }`}
            >
                {active
                    ? "Đang hoạt động"
                    : "Tạm khóa"}
            </Text>
        </View>
    );
}

function EmployeeAvatar({
    employee,
}: {
    employee: ProviderEmployee;
}) {
    const name =
        employee.fullName ??
        employee.displayName ??
        employee.name ??
        "NV";

    const avatarUrl =
        resolveFileUrl(
            employee.avatarUrl,
        );

    if (avatarUrl) {
        return (
            <Image
                source={{
                    uri: avatarUrl,
                }}
                className="h-24 w-24 rounded-full bg-[#EEF2F7]"
                resizeMode="cover"
            />
        );
    }

    const initials =
        name
            .trim()
            .split(/\s+/)
            .map(
                (word) =>
                    word[0],
            )
            .join("")
            .slice(-2)
            .toUpperCase();

    return (
        <View className="h-24 w-24 items-center justify-center rounded-full bg-[#EEF5FB]">
            <Text className="text-[24px] font-black text-[#2F416D]">
                {initials}
            </Text>
        </View>
    );
}

function formatDate(
    value?: string | null,
) {
    if (!value) {
        return "Chưa cập nhật";
    }

    const date =
        new Date(value);

    if (
        Number.isNaN(
            date.getTime(),
        )
    ) {
        return value;
    }

    return date.toLocaleDateString(
        "vi-VN",
    );
}

function formatDateTime(
    value?: string | null,
) {
    if (!value) {
        return "Chưa cập nhật";
    }

    const date =
        new Date(value);

    if (
        Number.isNaN(
            date.getTime(),
        )
    ) {
        return value;
    }

    return date.toLocaleString(
        "vi-VN",
    );
}

const API_ORIGIN =
    (
        process.env.EXPO_PUBLIC_API_URL ??
        "http://192.168.1.7:8080"
    ).replace(
        /\/$/,
        "",
    );

function resolveFileUrl(
    value?: string | null,
) {
    if (!value) {
        return "";
    }

    if (
        value.startsWith(
            "http://",
        ) ||
        value.startsWith(
            "https://",
        )
    ) {
        return value;
    }

    return `${API_ORIGIN}${
        value.startsWith("/")
            ? ""
            : "/"
    }${value}`;
}