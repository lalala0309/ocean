import {
    AlertTriangle,
    CalendarClock,
    ChartColumn,
    ChevronRight,
    ClipboardCheck,
    Clock3,
    Lightbulb,
    Package,
    Star,
    Users,
} from "lucide-react-native";

import {
    Pressable,
    ScrollView,
    Text,
    View,
} from "react-native";

import {
    useNavigation,
} from "@react-navigation/native";

import type {
    NativeStackNavigationProp,
} from "@react-navigation/native-stack";

import type {
    ProviderStackParamList,
} from "../../navigation/types";

import ProviderHeader from "../../components/provider/ProviderHeader";
import ProviderLayout from "../../layouts/ProviderLayout";

import {
    useAuth,
} from "../../hooks/useAuth";

export default function ProviderHomeScreen() {
    const navigation =
        useNavigation<
            NativeStackNavigationProp<
                ProviderStackParamList
            >
        >();

    const {
        user,
    } = useAuth();

    const isOrganization =
        user?.role ===
        "SERVICE_PROVIDER_ORGANIZATION";

    return (
        <ProviderLayout>
            <ProviderHeader />

            <ScrollView
                className="flex-1 bg-[#F5EFEB]"
                contentContainerStyle={{
                    paddingBottom: 28,
                }}
                showsVerticalScrollIndicator={false}
            >
                {/* WELCOME */}
                <View className="px-5 pb-5 pt-6">
                    <Text className="text-[24px] font-black text-primary">
                        Trang tổng quan
                    </Text>

                    <View className="mt-3 flex-row items-center">
                        <View className="h-2 w-2 rounded-full bg-orange-400" />

                        <Text className="ml-2 text-[12px] font-semibold text-text-secondary">
                            2 đơn đang chờ xác nhận
                        </Text>
                    </View>
                </View>

                {/* STATS */}
                <View className="px-5">
                    <Text className="mb-3 text-[16px] font-bold text-text">
                        Tổng quan hôm nay
                    </Text>

                    <View className="flex-row gap-3">
                        <View className="flex-1 rounded-2xl border border-border bg-white p-4">
                            <View className="mb-3 h-9 w-9 items-center justify-center rounded-xl bg-[#EEF2F7]">
                                <ClipboardCheck
                                    size={19}
                                    color="#2F416D"
                                />
                            </View>

                            <Text className="text-[22px] font-black text-primary">
                                0
                            </Text>

                            <Text className="mt-1 text-[12px] text-text-secondary">
                                Đơn chờ xác nhận
                            </Text>
                        </View>

                        <View className="flex-1 rounded-2xl border border-border bg-white p-4">
                            <View className="mb-3 h-9 w-9 items-center justify-center rounded-xl bg-[#EEF2F7]">
                                <ChartColumn
                                    size={19}
                                    color="#587C8D"
                                />
                            </View>

                            <Text className="text-[22px] font-black text-primary">
                                0đ
                            </Text>

                            <Text className="mt-1 text-[12px] text-text-secondary">
                                Doanh thu hôm nay
                            </Text>
                        </View>
                    </View>

                    <View className="mt-3 flex-row gap-3">
                        <View className="flex-1 rounded-2xl border border-border bg-white p-4">
                            <View className="mb-3 h-9 w-9 items-center justify-center rounded-xl bg-[#EEF2F7]">
                                <Package
                                    size={19}
                                    color="#2F416D"
                                />
                            </View>

                            <Text className="text-[22px] font-black text-primary">
                                0
                            </Text>

                            <Text className="mt-1 text-[12px] text-text-secondary">
                                Gói đang hoạt động
                            </Text>
                        </View>

                        <View className="flex-1 rounded-2xl border border-border bg-white p-4">
                            <View className="mb-3 h-9 w-9 items-center justify-center rounded-xl bg-[#EEF2F7]">
                                <Star
                                    size={19}
                                    color="#587C8D"
                                />
                            </View>

                            <Text className="text-[22px] font-black text-primary">
                                0.0
                            </Text>

                            <Text className="mt-1 text-[12px] text-text-secondary">
                                Đánh giá
                            </Text>
                        </View>
                    </View>
                </View>

                {/* TODO */}
                <View className="mt-7 px-5">
                    <View className="mb-3 flex-row items-center justify-between">
                        <Text className="text-[16px] font-bold text-text">
                            Việc cần làm
                        </Text>

                        <Pressable>
                            <Text className="text-[12px] font-bold text-primary">
                                Xem tất cả
                            </Text>
                        </Pressable>
                    </View>

                    <View className="rounded-2xl border border-border bg-white p-4">
                        <View className="flex-row items-start">
                            <View className="h-10 w-10 items-center justify-center rounded-xl bg-[#EEF2F7]">
                                <Clock3
                                    size={19}
                                    color="#2F416D"
                                />
                            </View>

                            <View className="ml-3 flex-1">
                                <Text className="text-[13px] font-bold text-text">
                                    Vệ sinh căn hộ
                                </Text>

                                <Text className="mt-1 text-[11px] text-text-secondary">
                                    14:00 hôm nay
                                </Text>

                                <Text className="mt-0.5 text-[11px] text-text-secondary">
                                    Nguyễn Văn A
                                </Text>
                            </View>

                            <View className="rounded-full bg-orange-50 px-2.5 py-1">
                                <Text className="text-[10px] font-bold text-orange-500">
                                    Chờ xác nhận
                                </Text>
                            </View>
                        </View>

                        <Pressable className="mt-4 items-center rounded-xl bg-primary py-2.5 active:opacity-80">
                            <Text className="text-[12px] font-bold text-white">
                                Xem đơn
                            </Text>
                        </Pressable>
                    </View>
                </View>

                {/* QUICK MANAGEMENT */}
                <View className="mt-7 px-5">
                    <Text className="mb-3 text-[16px] font-bold text-text">
                        Quản lý nhanh
                    </Text>

                    <View className="overflow-hidden rounded-2xl border border-border bg-white">
                        <MenuItem
                            icon={
                                <Package
                                    size={20}
                                    color="#2F416D"
                                />
                            }
                            title="Dịch vụ"
                            description="Dịch vụ và các gói đang cung cấp"
                            onPress={() =>
                                navigation.navigate(
                                    "ProviderServices",
                                )
                            }
                        />

                        <Divider />

                        <MenuItem
                            icon={
                                <ChartColumn
                                    size={20}
                                    color="#2F416D"
                                />
                            }
                            title="Doanh thu"
                            description="Theo dõi thu nhập và giao dịch"
                        />

                        <Divider />

                        <MenuItem
                            icon={
                                <AlertTriangle
                                    size={20}
                                    color="#2F416D"
                                />
                            }
                            title="Khiếu nại"
                            description="Theo dõi và xử lý khiếu nại"
                            onPress={() =>
                                navigation.navigate(
                                    "ProviderComplaints",
                                )
                            }
                        />

                        {isOrganization && (
                            <>
                                <Divider />

                                <MenuItem
                                    icon={
                                        <Users
                                            size={20}
                                            color="#2F416D"
                                        />
                                    }
                                    title="Nhân viên"
                                    description="Quản lý nhân viên cửa hàng"
                                    onPress={() =>
                                        navigation.navigate(
                                            "ProviderStaffManagement",
                                        )
                                    }
                                />

                                <Divider />

                                <MenuItem
                                    icon={
                                        <CalendarClock
                                            size={20}
                                            color="#7C62A8"
                                        />
                                    }
                                    title="Yêu cầu nghỉ nhân viên"
                                    description="Xem và xử lý đơn xin nghỉ"
                                    onPress={() =>
                                        navigation.navigate(
                                            "ProviderLeaveRequests",
                                        )
                                    }
                                />
                            </>
                        )}
                    </View>
                </View>

                {/* TIP */}
                <View className="mt-7 px-5">
                    <View className="flex-row items-start rounded-2xl border border-[#FDE68A] bg-[#FFFBEB] p-4">
                        <View className="h-10 w-10 items-center justify-center rounded-xl bg-yellow-100">
                            <Lightbulb
                                size={19}
                                color="#D97706"
                            />
                        </View>

                        <View className="ml-3 flex-1">
                            <Text className="text-[13px] font-bold text-text">
                                Gợi ý hôm nay
                            </Text>

                            <Text className="mt-1 text-[11px] leading-5 text-text-secondary">
                                Xử lý sớm các đơn đang chờ để cải thiện tốc độ phản hồi và trải nghiệm khách hàng.
                            </Text>
                        </View>
                    </View>
                </View>
            </ScrollView>
        </ProviderLayout>
    );
}

type MenuItemProps = {
    icon: React.ReactNode;
    title: string;
    description: string;
    onPress?: () => void;
};

function MenuItem({
    icon,
    title,
    description,
    onPress,
}: MenuItemProps) {
    return (
        <Pressable
            onPress={onPress}
            className="flex-row items-center px-4 py-4 active:bg-slate-50"
        >
            <View className="h-10 w-10 items-center justify-center rounded-xl bg-[#EEF2F7]">
                {icon}
            </View>

            <View className="ml-3 flex-1">
                <Text className="text-[14px] font-bold text-text">
                    {title}
                </Text>

                <Text
                    numberOfLines={1}
                    className="mt-0.5 text-[11px] text-text-secondary"
                >
                    {description}
                </Text>
            </View>

            <ChevronRight
                size={18}
                color="#94A3B8"
            />
        </Pressable>
    );
}

function Divider() {
    return (
        <View className="ml-[68px] h-px bg-border" />
    );
}
