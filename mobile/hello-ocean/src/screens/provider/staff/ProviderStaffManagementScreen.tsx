import {
    ActivityIndicator,
    Alert,
    Image,
    Pressable,
    ScrollView,
    Text,
    TextInput,
    View,
} from "react-native";

import {
    useCallback,
    useEffect,
    useMemo,
    useState,
} from "react";

import {
    ArrowLeft,
    Eye,
    Lock,
    Mail,
    MapPinned,
    Pencil,
    Phone,
    Plus,
    Search,
    Unlock,
    UserRound,
} from "lucide-react-native";

import {
    useNavigation,
    useFocusEffect,
} from "@react-navigation/native";

import type {
    NativeStackNavigationProp,
} from "@react-navigation/native-stack";

import type {
    ProviderStackParamList,
} from "../../../navigation/types";

import ProviderLayout from "../../../layouts/ProviderLayout";
import ProviderHeader from "../../../components/provider/ProviderHeader";

import {
    deleteProviderEmployee,
    getProviderEmployees,
    toggleProviderEmployeeStatus,
    type ProviderEmployee,
} from "../../../api/ProviderApi";

import {
    useAuth,
} from "../../../hooks/useAuth";

type StaffStatus =
    | "ALL"
    | "ACTIVE"
    | "LOCKED";

export default function ProviderStaffManagementScreen() {
    const {
        user,
    } = useAuth();

    const navigation =
        useNavigation<
            NativeStackNavigationProp<
                ProviderStackParamList
            >
        >();

    const [
        employees,
        setEmployees,
    ] = useState<ProviderEmployee[]>([]);

    const [
        loading,
        setLoading,
    ] = useState(true);

    const [
        search,
        setSearch,
    ] = useState("");

    const [
        statusFilter,
        setStatusFilter,
    ] = useState<StaffStatus>("ALL");

    const loadEmployees =
        async () => {
            if (!user?.authId) {
                return;
            }

            try {
                setLoading(true);

                const data =
                    await getProviderEmployees(
                        user.authId,
                    );

                setEmployees(
                    data ?? [],
                );
            } catch (error) {
                console.error(
                    "LOAD PROVIDER EMPLOYEES ERROR:",
                    error,
                );

                setEmployees([]);
            } finally {
                setLoading(false);
            }
        };

    useFocusEffect(
        useCallback(() => {
            void loadEmployees();
        }, [user?.authId]),
    );

    const filteredEmployees =
        useMemo(() => {
            const keyword =
                search.trim().toLowerCase();

            return employees.filter(
                (employee) => {
                    const matchStatus =
                        statusFilter === "ALL"
                            ? true
                            : statusFilter === "ACTIVE"
                              ? employee.isActive === true
                              : employee.isActive === false;

                    const name =
                        (
                            employee.fullName ??
                            employee.displayName ??
                            employee.name ??
                            ""
                        ).toLowerCase();

                    const phone =
                        (
                            employee.phone ??
                            ""
                        ).toLowerCase();

                    const email =
                        (
                            employee.email ??
                            ""
                        ).toLowerCase();

                    const matchSearch =
                        !keyword ||
                        name.includes(keyword) ||
                        phone.includes(keyword) ||
                        email.includes(keyword);

                    return (
                        matchStatus &&
                        matchSearch
                    );
                },
            );
        }, [
            employees,
            search,
            statusFilter,
        ]);

    const activeCount =
        employees.filter(
            (item) =>
                item.isActive === true,
        ).length;

    const lockedCount =
        employees.filter(
            (item) =>
                item.isActive === false,
        ).length;

    const handleToggleStatus = (
        employee: ProviderEmployee,
    ) => {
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
                            const updated =
                                await toggleProviderEmployeeStatus(
                                    employee.employeeId,
                                );

                            setEmployees(
                                (previous) =>
                                    previous.map(
                                        (item) =>
                                            item.employeeId ===
                                            employee.employeeId
                                                ? updated
                                                : item,
                                    ),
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
                                    "Không thể đổi trạng thái nhân viên.",
                            );
                        }
                    },
                },
            ],
        );
    };

    const handleDelete = (
        employee: ProviderEmployee,
    ) => {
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

                            setEmployees(
                                (previous) =>
                                    previous.filter(
                                        (item) =>
                                            item.employeeId !==
                                            employee.employeeId,
                                    ),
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
                                    "Không thể xóa nhân viên.",
                            );
                        }
                    },
                },
            ],
        );
    };

    return (
        <ProviderLayout>
            <ProviderHeader />

            <View className="flex-1 bg-[#F5EFEB]">
                <ScrollView
                    showsVerticalScrollIndicator={
                        false
                    }
                    contentContainerStyle={{
                        paddingBottom: 40,
                    }}
                >
                    {/* HEADER */}
                    <View className="px-5 pb-4 pt-6">
                        <View className="flex-row items-start">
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
                                    border-[#DDE5EC]
                                    bg-white
                                    active:opacity-70
                                "
                            >
                                <ArrowLeft
                                    size={22}
                                    color="#2F416D"
                                />
                            </Pressable>

                            <View className="flex-1 pr-3">
                                <Text className="text-[24px] font-black text-[#2F416D]">
                                    Quản lý nhân viên
                                </Text>

                                <Text className="mt-1.5 text-[12px] leading-5 text-[#587C8D]">
                                    Danh sách nhân viên, trạng thái hoạt động và thông tin liên hệ.
                                </Text>
                            </View>

                            <Pressable
                                onPress={() =>
                                    navigation.navigate(
                                        "ProviderStaffForm",
                                        {
                                            mode: "create",
                                        },
                                    )
                                }
                                className="mt-0.5 h-10 flex-row items-center rounded-xl bg-[#2F416D] px-3 active:opacity-80"
                            >
                                <Plus
                                    size={16}
                                    color="#FFFFFF"
                                />

                                <Text className="ml-1.5 text-[10px] font-bold text-white">
                                    Thêm
                                </Text>
                            </Pressable>
                        </View>
                    </View>

                    {/* THEO DÕI VỊ TRÍ NHÂN VIÊN */}
                    <View className="flex-row justify-end px-5 pb-3">
                        <Pressable
                            onPress={() =>
                                navigation.navigate(
                                    "ProviderEmployeeTracking",
                                )
                            }
                            className="
                                h-9
                                flex-row
                                items-center
                                rounded-xl
                                border
                                border-[#DDE5EC]
                                bg-white
                                px-3
                                active:bg-slate-50
                            "
                        >
                            <MapPinned
                                size={14}
                                color="#2F416D"
                            />

                            <Text className="ml-1.5 text-[10px] font-bold text-[#2F416D]">
                                Theo dõi vị trí
                            </Text>
                        </Pressable>
                    </View>

                    {/* FILTER */}
                    <ScrollView
                        horizontal
                        showsHorizontalScrollIndicator={
                            false
                        }
                        contentContainerStyle={{
                            paddingHorizontal: 20,
                            gap: 8,
                        }}
                    >
                        <FilterButton
                            label="Tất cả"
                            count={
                                employees.length
                            }
                            active={
                                statusFilter ===
                                "ALL"
                            }
                            onPress={() =>
                                setStatusFilter(
                                    "ALL",
                                )
                            }
                        />

                        <FilterButton
                            label="Đang hoạt động"
                            count={
                                activeCount
                            }
                            active={
                                statusFilter ===
                                "ACTIVE"
                            }
                            onPress={() =>
                                setStatusFilter(
                                    "ACTIVE",
                                )
                            }
                        />

                        <FilterButton
                            label="Tạm khóa"
                            count={
                                lockedCount
                            }
                            active={
                                statusFilter ===
                                "LOCKED"
                            }
                            onPress={() =>
                                setStatusFilter(
                                    "LOCKED",
                                )
                            }
                        />
                    </ScrollView>

                    {/* SEARCH */}
                    <View className="px-5 pt-4">
                        <View className="flex-row items-center rounded-xl border border-[#DDE5EC] bg-white px-3">
                            <Search
                                size={16}
                                color="#587C8D"
                            />

                            <TextInput
                                value={search}
                                onChangeText={
                                    setSearch
                                }
                                placeholder="Tìm tên, số điện thoại, email..."
                                placeholderTextColor="#94A3B8"
                                className="ml-2 h-11 flex-1 text-[12px] text-[#1E293B]"
                            />
                        </View>
                    </View>

                    {/* CONTENT */}
                    {loading ? (
                        <View className="items-center px-5 py-12">
                            <ActivityIndicator
                                size="large"
                                color="#2F416D"
                            />

                            <Text className="mt-3 text-[12px] text-[#587C8D]">
                                Đang tải danh sách nhân viên...
                            </Text>
                        </View>
                    ) : filteredEmployees.length ===
                      0 ? (
                        <View className="mx-5 mt-6 items-center rounded-2xl border border-[#DDE5EC] bg-white px-5 py-10">
                            <UserRound
                                size={26}
                                color="#94A3B8"
                            />

                            <Text className="mt-3 text-[13px] font-bold text-[#1E293B]">
                                Không có nhân viên
                            </Text>

                            <Text className="mt-1 text-center text-[11px] leading-5 text-[#587C8D]">
                                Không tìm thấy nhân viên phù hợp với bộ lọc hiện tại.
                            </Text>
                        </View>
                    ) : (
                        <View className="mt-5 gap-3 px-5">
                            {filteredEmployees.map(
                                (
                                    employee,
                                ) => (
                                    <EmployeeCard
                                        key={
                                            employee.employeeId
                                        }
                                        employee={
                                            employee
                                        }
                                        onView={() => {
                                            navigation.navigate(
                                                "ProviderStaffDetail",
                                                {
                                                    employeeId:
                                                        employee.employeeId,
                                                },
                                            );
                                        }}
                                        onEdit={() => {
                                            navigation.navigate(
                                                "ProviderStaffForm",
                                                {
                                                    mode: "edit",
                                                    employeeId:
                                                        employee.employeeId,
                                                },
                                            );
                                        }}
                                        onToggle={() =>
                                            handleToggleStatus(
                                                employee,
                                            )
                                        }
                                        onDelete={() =>
                                            handleDelete(
                                                employee,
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

function FilterButton({
    label,
    count,
    active,
    onPress,
}: {
    label: string;
    count: number;
    active: boolean;
    onPress: () => void;
}) {
    return (
        <Pressable
            onPress={onPress}
            className={`rounded-full border px-3.5 py-2 ${
                active
                    ? "border-[#2F416D] bg-[#2F416D]"
                    : "border-[#DDE5EC] bg-white"
            }`}
        >
            <Text
                className={`text-[11px] font-bold ${
                    active
                        ? "text-white"
                        : "text-[#587C8D]"
                }`}
            >
                {label} ({count})
            </Text>
        </Pressable>
    );
}

function EmployeeCard({
    employee,
    onView,
    onEdit,
    onToggle,
    onDelete,
}: {
    employee: ProviderEmployee;
    onView: () => void;
    onEdit: () => void;
    onToggle: () => void;
    onDelete: () => void;
}) {
    const name =
        employee.fullName ??
        employee.displayName ??
        employee.name ??
        "Chưa cập nhật";

    return (
        <View className="overflow-hidden rounded-2xl border border-[#DDE5EC] bg-white">
            <View className="flex-row items-center px-4 py-4">
                <EmployeeAvatar
                    employee={
                        employee
                    }
                />

                <View className="ml-3 flex-1">
                    <View className="flex-row items-center justify-between">
                        <Text
                            numberOfLines={1}
                            className="flex-1 pr-2 text-[14px] font-bold text-[#1E293B]"
                        >
                            {name}
                        </Text>

                        <EmployeeStatusBadge
                            active={
                                employee.isActive ===
                                true
                            }
                        />
                    </View>

                    <Text className="mt-1 text-[10px] font-semibold text-[#587C8D]">
                        NV
                        {String(
                            employee.employeeId,
                        ).padStart(
                            3,
                            "0",
                        )}
                    </Text>
                </View>
            </View>

            <View className="border-t border-[#EDF1F4] px-4 py-3">
                <View className="flex-row items-center">
                    <Phone
                        size={14}
                        color="#587C8D"
                    />

                    <Text className="ml-2 text-[11px] text-[#1E293B]">
                        {employee.phone ??
                            "Chưa cập nhật"}
                    </Text>
                </View>

                <View className="mt-2 flex-row items-center">
                    <Mail
                        size={14}
                        color="#587C8D"
                    />

                    <Text
                        numberOfLines={1}
                        className="ml-2 flex-1 text-[11px] text-[#587C8D]"
                    >
                        {employee.email ??
                            "Chưa cập nhật"}
                    </Text>
                </View>
            </View>

            <View className="flex-row border-t border-[#EDF1F4] bg-[#FAFBFC] px-3 py-3">
                <ActionButton
                    icon={Eye}
                    label="Xem"
                    onPress={
                        onView
                    }
                />

                <ActionButton
                    icon={Pencil}
                    label="Sửa"
                    onPress={
                        onEdit
                    }
                />

                <ActionButton
                    icon={
                        employee.isActive
                            ? Lock
                            : Unlock
                    }
                    label={
                        employee.isActive
                            ? "Khóa"
                            : "Mở"
                    }
                    onPress={
                        onToggle
                    }
                />

                <Pressable
                    onPress={
                        onDelete
                    }
                    className="ml-2 h-9 flex-1 items-center justify-center rounded-lg bg-red-50 active:opacity-70"
                >
                    <Text className="text-[9px] font-bold text-red-500">
                        Xóa
                    </Text>
                </Pressable>
            </View>
        </View>
    );
}

function ActionButton({
    icon: Icon,
    label,
    onPress,
}: {
    icon: any;
    label: string;
    onPress: () => void;
}) {
    return (
        <Pressable
            onPress={onPress}
            className="mr-2 h-9 flex-1 flex-row items-center justify-center rounded-lg border border-[#DDE5EC] bg-white active:bg-slate-50"
        >
            <Icon
                size={13}
                color="#2F416D"
            />

            <Text className="ml-1 text-[9px] font-bold text-[#2F416D]">
                {label}
            </Text>
        </Pressable>
    );
}

function EmployeeStatusBadge({
    active,
}: {
    active: boolean;
}) {
    return (
        <View
            className={`rounded-full px-2.5 py-1 ${
                active
                    ? "bg-emerald-50"
                    : "bg-orange-50"
            }`}
        >
            <Text
                className={`text-[9px] font-bold ${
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
                className="h-12 w-12 rounded-full bg-[#EEF2F7]"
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
        <View className="h-12 w-12 items-center justify-center rounded-full bg-[#EEF5FB]">
            <Text className="text-[13px] font-black text-[#2F416D]">
                {initials}
            </Text>
        </View>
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