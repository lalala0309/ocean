import type {
    NativeStackScreenProps,
} from "@react-navigation/native-stack";
import type {
    LucideIcon,
} from "lucide-react-native";
import {
    Ban,
    CalendarCheck2,
    CircleDollarSign,
    Clock3,
    History,
    KeyRound,
    LockKeyhole,
    LogOut,
    Mail,
    MapPin,
    MonitorSmartphone,
    Phone,
    RotateCcw,
    ShieldCheck,
    UserRound
} from "lucide-react-native";
import {
    useMemo,
    useState,
} from "react";
import {
    ScrollView,
    Text,
    View
} from "react-native";

import AdminSection from "../../../components/admin/AdminSection";
import AdminInfoCard from "../../../components/admin/cards/AdminInfoCard";
import AdminAvatar from "../../../components/admin/common/AdminAvatar";
import AdminBadge from "../../../components/admin/common/AdminBadge";
import AdminConfirmDialog from "../../../components/admin/common/AdminConfirmDialog";
import AdminPageHeader from "../../../components/admin/common/AdminPageHeader";
import AdminListItem from "../../../components/admin/list/AdminListItem";
import AdminLayout from "../../../layouts/AdminLayout";
import type {
    AdminStackParamList,
} from "../../../navigation/types";

type Props =
    NativeStackScreenProps<
        AdminStackParamList,
        "AdminUserDetail"
    >;

type ConfirmAction =
    | "LOCK"
    | "UNLOCK"
    | "LOGOUT_ALL"
    | null;

type UserStatus =
    | "ACTIVE"
    | "LOCKED";

type MockUserDetail = {
    id: number;
    fullName: string;
    email: string;
    phone: string;
    avatarUrl: string | null;
    role: string;
    status: UserStatus;
    createdAt: string;
    dateOfBirth: string;
    gender: string;

    totalBookings: number;
    completedBookings: number;
    cancelledBookings: number;
    totalSpent: string;

    lastLoginAt: string;
    lastLoginIp: string;
    lastDevice: string;
    lastLocation: string;
    activeSessions: number;
};

const mockUser: MockUserDetail = {
    id: 6,
    fullName: "Nguyễn Trần Lê Huỳnh",
    email: "nguoidung@gmail.com",
    phone: "094988494",
    avatarUrl: null,
    role: "Khách hàng",
    status: "ACTIVE",
    createdAt: "24/07/2026",
    dateOfBirth: "15/08/2004",
    gender: "Nam",

    totalBookings: 12,
    completedBookings: 9,
    cancelledBookings: 2,
    totalSpent: "3.650.000đ",

    lastLoginAt: "05/08/2026, 07:42",
    lastLoginIp: "192.168.1.3",
    lastDevice: "iPhone • Expo Go",
    lastLocation: "Cần Thơ, Việt Nam",
    activeSessions: 2,
};

export default function AdminUserDetailScreen({
    navigation,
    route,
}: Props) {
    const [
        userStatus,
        setUserStatus,
    ] = useState<UserStatus>(
        mockUser.status,
    );

    const [
        confirmAction,
        setConfirmAction,
    ] = useState<ConfirmAction>(
        null,
    );

    const confirmConfig =
        useMemo(() => {
            switch (confirmAction) {
                case "LOCK":
                    return {
                        title:
                            "Khóa tài khoản",
                        message:
                            "Người dùng sẽ không thể đăng nhập hoặc sử dụng các chức năng của Ocean cho đến khi được mở khóa.",
                        confirmText:
                            "Khóa tài khoản",
                        danger: true,
                    };

                case "UNLOCK":
                    return {
                        title:
                            "Mở khóa tài khoản",
                        message:
                            "Người dùng sẽ được phép đăng nhập và tiếp tục sử dụng Ocean.",
                        confirmText:
                            "Mở khóa",
                        danger: false,
                    };

                case "LOGOUT_ALL":
                    return {
                        title:
                            "Đăng xuất mọi thiết bị",
                        message:
                            "Tất cả phiên đăng nhập hiện tại của người dùng sẽ bị kết thúc.",
                        confirmText:
                            "Đăng xuất",
                        danger: true,
                    };

                default:
                    return {
                        title: "",
                        message: "",
                        confirmText:
                            "Xác nhận",
                        danger: false,
                    };
            }
        }, [confirmAction]);

    const handleConfirm =
        () => {
            if (
                confirmAction === "LOCK"
            ) {
                setUserStatus("LOCKED");
            }

            if (
                confirmAction === "UNLOCK"
            ) {
                setUserStatus("ACTIVE");
            }

            if (
                confirmAction ===
                "LOGOUT_ALL"
            ) {
                console.log(
                    "Đã đăng xuất người dùng khỏi mọi thiết bị",
                );
            }

            setConfirmAction(null);
        };

    return (
        <AdminLayout>
            <AdminPageHeader
                title="Chi tiết người dùng"
                subtitle={`Mã tài khoản #${route.params.userId}`}
                onBack={() => {
                    navigation.goBack();
                }}
            />

            <ScrollView
                className="flex-1 bg-background"
                contentContainerClassName="px-5 pb-10 pt-5"
                showsVerticalScrollIndicator={
                    false
                }
            >
                {/* Hồ sơ chính */}
                <View className="mb-6 rounded-2xl border border-border bg-white p-4">
                    <View className="flex-row items-center gap-4">
                        <AdminAvatar
                            name={
                                mockUser.fullName
                            }
                            imageUrl={
                                mockUser.avatarUrl
                            }
                            size="lg"
                        />

                        <View className="flex-1">
                            <Text
                                numberOfLines={2}
                                className="text-xl font-black text-text"
                            >
                                {
                                    mockUser.fullName
                                }
                            </Text>

                            <Text
                                numberOfLines={1}
                                className="mt-1 text-sm text-text-secondary"
                            >
                                {mockUser.email}
                            </Text>

                            <View className="mt-3 flex-row flex-wrap gap-2">
                                <AdminBadge
                                    label={
                                        mockUser.role
                                    }
                                    variant="info"
                                />

                                <AdminBadge
                                    label={
                                        userStatus ===
                                            "ACTIVE"
                                            ? "Đang hoạt động"
                                            : "Bị khóa"
                                    }
                                    variant={
                                        userStatus ===
                                            "ACTIVE"
                                            ? "success"
                                            : "danger"
                                    }
                                />
                            </View>
                        </View>
                    </View>
                </View>

                {/* Thông tin cá nhân */}
                <AdminSection
                    title="Thông tin cá nhân"
                    description="Thông tin tài khoản đã đăng ký"
                >
                    <View className="overflow-hidden rounded-2xl border border-border bg-white">
                        <InformationRow
                            icon={Mail}
                            label="Email"
                            value={
                                mockUser.email
                            }
                        />

                        <InformationRow
                            icon={Phone}
                            label="Số điện thoại"
                            value={
                                mockUser.phone
                            }
                        />

                        <InformationRow
                            icon={UserRound}
                            label="Giới tính"
                            value={
                                mockUser.gender
                            }
                        />

                        <InformationRow
                            icon={CalendarCheck2}
                            label="Ngày sinh"
                            value={
                                mockUser.dateOfBirth
                            }
                        />

                        <InformationRow
                            icon={Clock3}
                            label="Ngày tạo tài khoản"
                            value={
                                mockUser.createdAt
                            }
                            showDivider={
                                false
                            }
                        />
                    </View>
                </AdminSection>

                {/* Thống kê */}
                <AdminSection
                    title="Hoạt động Booking"
                    description="Tổng hợp hoạt động của người dùng"
                >
                    <View className="overflow-hidden rounded-2xl border border-border bg-white">
                        <View className="flex-row border-b border-border">
                            <UserMetric
                                label="Tổng Booking"
                                value={String(
                                    mockUser.totalBookings,
                                )}
                                icon={
                                    CalendarCheck2
                                }
                            />

                            <UserMetric
                                label="Hoàn thành"
                                value={String(
                                    mockUser.completedBookings,
                                )}
                                icon={
                                    ShieldCheck
                                }
                                showRightDivider
                            />
                        </View>

                        <View className="flex-row">
                            <UserMetric
                                label="Đã hủy"
                                value={String(
                                    mockUser.cancelledBookings,
                                )}
                                icon={Ban}
                            />

                            <UserMetric
                                label="Tổng chi tiêu"
                                value={
                                    mockUser.totalSpent
                                }
                                icon={
                                    CircleDollarSign
                                }
                                showRightDivider
                            />
                        </View>
                    </View>
                </AdminSection>

                {/* Đăng nhập */}
                <AdminSection
                    title="Đăng nhập và bảo mật"
                    description="Thông tin phiên truy cập gần nhất"
                >
                    <AdminInfoCard
                        title="Lần đăng nhập gần nhất"
                        description={
                            mockUser.lastLoginAt
                        }
                        icon={
                            MonitorSmartphone
                        }
                        rightContent={
                            <AdminBadge
                                label={`${mockUser.activeSessions} phiên`}
                                variant="success"
                                compact
                            />
                        }
                    >
                        <View className="gap-3">
                            <LoginInformation
                                icon={KeyRound}
                                label="Địa chỉ IP"
                                value={
                                    mockUser.lastLoginIp
                                }
                            />

                            <LoginInformation
                                icon={
                                    MonitorSmartphone
                                }
                                label="Thiết bị"
                                value={
                                    mockUser.lastDevice
                                }
                            />

                            <LoginInformation
                                icon={MapPin}
                                label="Vị trí"
                                value={
                                    mockUser.lastLocation
                                }
                            />
                        </View>
                    </AdminInfoCard>
                </AdminSection>

                {/* Quản trị */}
                <AdminSection
                    title="Quản trị tài khoản"
                    description="Các thao tác quản trị đối với người dùng"
                >
                    <View className="overflow-hidden rounded-2xl border border-border bg-white">
                        {userStatus ===
                            "ACTIVE" ? (
                            <AdminListItem
                                title="Khóa tài khoản"
                                description="Ngăn người dùng đăng nhập và sử dụng Ocean"
                                leading={
                                    <ActionIcon
                                        icon={
                                            LockKeyhole
                                        }
                                        danger
                                    />
                                }
                                onPress={() => {
                                    setConfirmAction(
                                        "LOCK",
                                    );
                                }}
                            />
                        ) : (
                            <AdminListItem
                                title="Mở khóa tài khoản"
                                description="Cho phép người dùng tiếp tục sử dụng Ocean"
                                leading={
                                    <ActionIcon
                                        icon={
                                            RotateCcw
                                        }
                                    />
                                }
                                onPress={() => {
                                    setConfirmAction(
                                        "UNLOCK",
                                    );
                                }}
                            />
                        )}

                        <AdminListItem
                            title="Đăng xuất mọi thiết bị"
                            description="Kết thúc toàn bộ phiên đăng nhập hiện tại"
                            leading={
                                <ActionIcon
                                    icon={LogOut}
                                    danger
                                />
                            }
                            onPress={() => {
                                setConfirmAction(
                                    "LOGOUT_ALL",
                                );
                            }}
                        />

                        <AdminListItem
                            title="Lịch sử hoạt động"
                            description="Booking, thanh toán và thao tác gần đây"
                            leading={
                                <ActionIcon
                                    icon={History}
                                />
                            }
                            showDivider={
                                false
                            }
                            onPress={() => {
                                console.log(
                                    "Mở lịch sử hoạt động",
                                );
                            }}
                        />
                    </View>
                </AdminSection>
            </ScrollView>

            <AdminConfirmDialog
                visible={
                    confirmAction !== null
                }
                title={
                    confirmConfig.title
                }
                message={
                    confirmConfig.message
                }
                confirmText={
                    confirmConfig.confirmText
                }
                danger={
                    confirmConfig.danger
                }
                onCancel={() => {
                    setConfirmAction(null);
                }}
                onConfirm={
                    handleConfirm
                }
            />
        </AdminLayout>
    );
}

type InformationRowProps = {
    icon: LucideIcon;
    label: string;
    value: string;
    showDivider?: boolean;
};

function InformationRow({
    icon: Icon,
    label,
    value,
    showDivider = true,
}: InformationRowProps) {
    return (
        <View
            className={`flex-row items-center gap-3 px-4 py-3 ${showDivider
                ? "border-b border-border"
                : ""
                }`}
        >
            <View className="h-9 w-9 items-center justify-center rounded-lg bg-sky">
                <Icon
                    size={17}
                    color="#2F416D"
                />
            </View>

            <Text className="flex-1 text-sm text-text-secondary">
                {label}
            </Text>

            <Text
                numberOfLines={1}
                className="max-w-[55%] text-right text-sm font-bold text-text"
            >
                {value}
            </Text>
        </View>
    );
}

type UserMetricProps = {
    label: string;
    value: string;
    icon: LucideIcon;
    showRightDivider?: boolean;
};

function UserMetric({
    label,
    value,
    icon: Icon,
    showRightDivider = false,
}: UserMetricProps) {
    return (
        <View
            className={`flex-1 px-4 py-4 ${!showRightDivider
                ? "border-r border-border"
                : ""
                }`}
        >
            <View className="flex-row items-center gap-3">
                <View className="h-10 w-10 items-center justify-center rounded-xl bg-sky">
                    <Icon
                        size={19}
                        color="#2F416D"
                    />
                </View>

                <View className="flex-1">
                    <Text
                        numberOfLines={1}
                        adjustsFontSizeToFit
                        className="text-lg font-black text-text"
                    >
                        {value}
                    </Text>

                    <Text
                        numberOfLines={1}
                        className="mt-1 text-[11px] text-text-secondary"
                    >
                        {label}
                    </Text>
                </View>
            </View>
        </View>
    );
}

type LoginInformationProps = {
    icon: LucideIcon;
    label: string;
    value: string;
};

function LoginInformation({
    icon: Icon,
    label,
    value,
}: LoginInformationProps) {
    return (
        <View className="flex-row items-center gap-3">
            <Icon
                size={17}
                color="#64748B"
            />

            <Text className="flex-1 text-sm text-text-secondary">
                {label}
            </Text>

            <Text
                numberOfLines={1}
                className="max-w-[55%] text-right text-sm font-bold text-text"
            >
                {value}
            </Text>
        </View>
    );
}

type ActionIconProps = {
    icon: LucideIcon;
    danger?: boolean;
};

function ActionIcon({
    icon: Icon,
    danger = false,
}: ActionIconProps) {
    return (
        <View
            className={`h-11 w-11 items-center justify-center rounded-xl ${danger
                ? "bg-danger/10"
                : "bg-sky"
                }`}
        >
            <Icon
                size={20}
                color={
                    danger
                        ? "#DC2626"
                        : "#2F416D"
                }
            />
        </View>
    );
}
