import {
    CalendarDays,
    ChevronRight,
    CircleDollarSign,
    ClipboardList,
    MessageSquareWarning,
    PackageCheck,
    Star,
    Target,
    TrendingUp,
    UserRound,
} from "lucide-react-native";

import {
    Pressable,
    SafeAreaView,
    ScrollView,
    Text,
    View,
} from "react-native";

import StaffHeader from "../../components/staff/StaffHeader";

export default function StaffHomeScreen({
    navigation,
}: any) {
    const quickStats = [
        {
            label: "Đánh giá",
            value: "4.8",
            description: "42 lượt đánh giá",
            icon: Star,
        },
        {
            label: "Hoàn thành",
            value: "128",
            description: "Trong tháng",
            icon: PackageCheck,
        },
        {
            label: "Thu nhập",
            value: "8,45tr",
            description: "Tạm tính tháng",
            icon: CircleDollarSign,
        },
        {
            label: "KPI",
            value: "56%",
            description: "Mục tiêu tháng",
            icon: Target,
        },
    ];

    const agenda = [
        {
            time: "08:00",
            title: "Điểm danh ca sáng",
            subtitle: "Đã hoàn thành",
            active: false,
        },
        {
            time: "08:30",
            title: "Dọn dẹp căn hộ 3PN",
            subtitle: "Đang thực hiện",
            active: true,
        },
        {
            time: "14:00",
            title: "Cắt tạo kiểu",
            subtitle: "Chờ thực hiện",
            active: false,
        },
    ];

    return (
        <SafeAreaView className="flex-1 bg-[#F5EFEB]">
            <StaffHeader />

            <ScrollView
                showsVerticalScrollIndicator={false}
                contentContainerStyle={{
                    paddingBottom: 40,
                }}
            >

                {/* =====================================================
                 * MONTHLY OVERVIEW
                 * =================================================== */}
                <View className="px-5 pt-5">
                    <View className="mb-3">
                        <Text className="text-[14px] font-bold text-[#2F416D]">
                            Tổng quan tháng
                        </Text>

                        <Text className="mt-1 text-[9px] text-[#587C8D]">
                            Hiệu suất và kết quả công việc cá nhân
                        </Text>
                    </View>

                    <View className="flex-row flex-wrap justify-between">
                        {quickStats.map(
                            (item) => {
                                const Icon =
                                    item.icon;

                                return (
                                    <View
                                        key={
                                            item.label
                                        }
                                        className="mb-3 w-[48.5%] rounded-2xl border border-[#DDE5EC] bg-white p-4"
                                    >
                                        <View className="flex-row items-start justify-between">
                                            <View className="flex-1">
                                                <Text className="text-[10px] font-medium text-[#587C8D]">
                                                    {
                                                        item.label
                                                    }
                                                </Text>

                                                <Text className="mt-1 text-[18px] font-bold text-[#2F416D]">
                                                    {
                                                        item.value
                                                    }
                                                </Text>
                                            </View>

                                            <View className="h-9 w-9 items-center justify-center rounded-xl bg-[#EEF2F7]">
                                                <Icon
                                                    size={
                                                        17
                                                    }
                                                    color="#2F416D"
                                                />
                                            </View>
                                        </View>

                                        <Text className="mt-2 text-[9px] text-slate-400">
                                            {
                                                item.description
                                            }
                                        </Text>
                                    </View>
                                );
                            },
                        )}
                    </View>
                </View>

                {/* =====================================================
                 * TODAY AGENDA
                 * =================================================== */}
                <View className="px-5 pt-2">
                    <View className="mb-3 flex-row items-center">
                        <View className="h-8 w-8 items-center justify-center rounded-lg bg-[#EEF2F7]">
                            <CalendarDays
                                size={16}
                                color="#2F416D"
                            />
                        </View>

                        <View className="ml-2">
                            <Text className="text-[14px] font-bold text-[#2F416D]">
                                Lịch trình hôm nay
                            </Text>

                            <Text className="mt-0.5 text-[9px] text-[#587C8D]">
                                Theo dõi ca trực và công việc trong ngày
                            </Text>
                        </View>
                    </View>

                    <View className="overflow-hidden rounded-2xl border border-[#DDE5EC] bg-white px-4">
                        {agenda.map(
                            (
                                item,
                                index,
                            ) => (
                                <View
                                    key={`${item.time}-${item.title}`}
                                    className={`flex-row items-center py-4 ${index <
                                        agenda.length -
                                        1
                                        ? "border-b border-[#EDF1F4]"
                                        : ""
                                        }`}
                                >
                                    <View
                                        className={`h-10 w-10 items-center justify-center rounded-full ${item.active
                                            ? "bg-[#2F416D]"
                                            : "bg-[#EEF2F7]"
                                            }`}
                                    >
                                        <Text
                                            className={`text-[9px] font-bold ${item.active
                                                ? "text-white"
                                                : "text-[#587C8D]"
                                                }`}
                                        >
                                            {
                                                item.time
                                            }
                                        </Text>
                                    </View>

                                    <View className="ml-3 flex-1">
                                        <Text className="text-[12px] font-semibold text-[#1E293B]">
                                            {
                                                item.title
                                            }
                                        </Text>

                                        <Text
                                            className={`mt-1 text-[9px] ${item.active
                                                ? "font-semibold text-[#2F416D]"
                                                : "text-slate-400"
                                                }`}
                                        >
                                            {
                                                item.subtitle
                                            }
                                        </Text>
                                    </View>

                                    {item.active && (
                                        <View className="rounded-full bg-[#EEF2F7] px-2 py-1">
                                            <Text className="text-[8px] font-bold text-[#587C8D]">
                                                Đang làm
                                            </Text>
                                        </View>
                                    )}
                                </View>
                            ),
                        )}
                    </View>
                </View>

                {/* =====================================================
                 * KPI
                 * =================================================== */}
                <View className="px-5 pt-5">
                    <View className="rounded-2xl border border-[#DDE5EC] bg-white p-4">
                        <View className="flex-row items-center justify-between">
                            <View className="flex-row items-center">
                                <View className="h-8 w-8 items-center justify-center rounded-lg bg-[#EEF2F7]">
                                    <TrendingUp
                                        size={16}
                                        color="#2F416D"
                                    />
                                </View>

                                <View className="ml-2">
                                    <Text className="text-[13px] font-bold text-[#2F416D]">
                                        Thu nhập & KPI
                                    </Text>

                                    <Text className="mt-0.5 text-[9px] text-[#587C8D]">
                                        Tiến độ mục tiêu trong tháng
                                    </Text>
                                </View>
                            </View>

                            <View className="rounded-full bg-[#EEF2F7] px-2.5 py-1">
                                <Text className="text-[10px] font-bold text-[#2F416D]">
                                    56%
                                </Text>
                            </View>
                        </View>

                        <View className="mt-4 flex-row items-center justify-between">
                            <View>
                                <Text className="text-[9px] text-[#587C8D]">
                                    Thu nhập tạm tính
                                </Text>

                                <Text className="mt-1 text-[18px] font-bold text-[#2F416D]">
                                    8.450.000đ
                                </Text>
                            </View>

                            <View className="h-11 w-11 items-center justify-center rounded-xl bg-[#F5EFEB]">
                                <Target
                                    size={19}
                                    color="#587C8D"
                                />
                            </View>
                        </View>

                        <View className="mt-4 h-2 overflow-hidden rounded-full bg-[#E7EDF2]">
                            <View className="h-full w-[56%] rounded-full bg-[#587C8D]" />
                        </View>

                        <View className="mt-2 flex-row justify-between">
                            <Text className="text-[9px] text-slate-400">
                                8.450.000đ
                            </Text>

                            <Text className="text-[9px] font-semibold text-[#587C8D]">
                                Mục tiêu 15.000.000đ
                            </Text>
                        </View>
                    </View>
                </View>

                {/* =====================================================
                * UTILITIES
                * =================================================== */}
                <View className="px-5 pt-5">
                    <Text className="mb-3 text-[14px] font-bold text-[#2F416D]">
                        Tiện ích
                    </Text>

                    <View className="overflow-hidden rounded-2xl border border-[#DDE5EC] bg-white">
                        {/* ASSIGNED ORDERS */}
                        <Pressable
                            onPress={() =>
                                navigation.navigate("StaffOrders")
                            }
                            className="flex-row items-center border-b border-[#EDF1F4] px-4 py-4 active:bg-slate-50"
                        >
                            <View className="h-10 w-10 items-center justify-center rounded-xl bg-[#EEF2F7]">
                                <ClipboardList
                                    size={18}
                                    color="#2F416D"
                                />
                            </View>

                            <View className="ml-3 flex-1">
                                <View className="flex-row items-center">
                                    <Text className="text-[12px] font-semibold text-[#2F416D]">
                                        Đơn được phân công
                                    </Text>

                                    <View className="ml-2 min-w-[24px] items-center rounded-full bg-[#EEF2F7] px-2 py-0.5">
                                        <Text className="text-[8px] font-bold text-[#2F416D]">
                                            02
                                        </Text>
                                    </View>
                                </View>

                                <Text className="mt-1 text-[9px] text-[#587C8D]">
                                    Xem và cập nhật tiến độ đơn hàng
                                </Text>
                            </View>

                            <ChevronRight
                                size={17}
                                color="#94A3B8"
                            />
                        </Pressable>

                        {/* LEAVE REQUESTS */}
                        <Pressable
                            onPress={() =>
                                navigation.navigate("StaffLeaveRequests")
                            }
                            accessibilityRole="button"
                            accessibilityLabel="Nghỉ phép"
                            className="flex-row items-center border-b border-[#EDF1F4] px-4 py-4 active:bg-slate-50"
                        >
                            <View className="h-10 w-10 items-center justify-center rounded-xl bg-[#F1EDFA]">
                                <CalendarDays
                                    size={18}
                                    color="#7C62A8"
                                />
                            </View>

                            <View className="ml-3 flex-1">
                                <Text className="text-[12px] font-semibold text-[#2F416D]">
                                    Nghỉ phép
                                </Text>

                                <Text className="mt-1 text-[9px] text-[#587C8D]">
                                    Gửi đơn và theo dõi trạng thái xét duyệt
                                </Text>
                            </View>

                            <ChevronRight
                                size={17}
                                color="#94A3B8"
                            />
                        </Pressable>

                        {/* COMPLAINTS */}
                        <Pressable
                            onPress={() =>
                                navigation.navigate("StaffComplaints")
                            }
                            className="flex-row items-center border-b border-[#EDF1F4] px-4 py-4 active:bg-slate-50"
                        >
                            <View className="h-10 w-10 items-center justify-center rounded-xl bg-[#FFF4E8]">
                                <MessageSquareWarning
                                    size={18}
                                    color="#D97706"
                                />
                            </View>

                            <View className="ml-3 flex-1">
                                <View className="flex-row items-center">
                                    <Text className="text-[12px] font-semibold text-[#2F416D]">
                                        Khiếu nại được giao
                                    </Text>

                                    <View className="ml-2 min-w-[24px] items-center rounded-full bg-[#FFF4E8] px-2 py-0.5">
                                        <Text className="text-[8px] font-bold text-[#D97706]">
                                            01
                                        </Text>
                                    </View>
                                </View>

                                <Text className="mt-1 text-[9px] text-[#587C8D]">
                                    Kiểm tra và gửi phản hồi khiếu nại
                                </Text>
                            </View>

                            <ChevronRight
                                size={17}
                                color="#94A3B8"
                            />
                        </Pressable>

                        {/* REVIEWS */}
                        <Pressable
                            onPress={() =>
                                navigation.navigate("StaffReviews")
                            }
                            className="flex-row items-center border-b border-[#EDF1F4] px-4 py-4 active:bg-slate-50"
                        >
                            <View className="h-10 w-10 items-center justify-center rounded-xl bg-[#FFF8E7]">
                                <Star
                                    size={18}
                                    color="#D59A22"
                                />
                            </View>

                            <View className="ml-3 flex-1">
                                <Text className="text-[12px] font-semibold text-[#2F416D]">
                                    Đánh giá khách hàng
                                </Text>

                                <Text className="mt-1 text-[9px] text-[#587C8D]">
                                    Xem nhận xét và điểm đánh giá
                                </Text>
                            </View>

                            <ChevronRight
                                size={17}
                                color="#94A3B8"
                            />
                        </Pressable>

                        {/* PACKAGES */}
                        <Pressable
                            onPress={() => {
                                // Sau này nối StaffPackages
                            }}
                            className="flex-row items-center border-b border-[#EDF1F4] px-4 py-4 active:bg-slate-50"
                        >
                            <View className="h-10 w-10 items-center justify-center rounded-xl bg-[#EEF7F2]">
                                <PackageCheck
                                    size={18}
                                    color="#48836B"
                                />
                            </View>

                            <View className="ml-3 flex-1">
                                <Text className="text-[12px] font-semibold text-[#2F416D]">
                                    Gói dịch vụ
                                </Text>

                                <Text className="mt-1 text-[9px] text-[#587C8D]">
                                    Theo dõi các gói dịch vụ được phân công
                                </Text>
                            </View>

                            <ChevronRight
                                size={17}
                                color="#94A3B8"
                            />
                        </Pressable>

                        {/* PROFILE */}
                        <Pressable
                            onPress={() =>
                                navigation.navigate("StaffProfile")
                            }
                            className="flex-row items-center px-4 py-4 active:bg-slate-50"
                        >
                            <View className="h-10 w-10 items-center justify-center rounded-xl bg-[#EEF2F7]">
                                <UserRound
                                    size={18}
                                    color="#2F416D"
                                />
                            </View>

                            <View className="ml-3 flex-1">
                                <Text className="text-[12px] font-semibold text-[#2F416D]">
                                    Hồ sơ & ca làm việc
                                </Text>

                                <Text className="mt-1 text-[9px] text-[#587C8D]">
                                    Thông tin cá nhân và lịch làm việc
                                </Text>
                            </View>

                            <ChevronRight
                                size={17}
                                color="#94A3B8"
                            />
                        </Pressable>
                    </View>
                </View>
            </ScrollView>
        </SafeAreaView>
    );
}
