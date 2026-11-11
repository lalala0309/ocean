
import {
    AlertTriangle,
    BarChart3,
    CalendarCheck,
    CalendarClock,
    ChartColumn,
    ChevronRight,
    Clock3,
    Layers3,
    MapPinned,
    Package,
    RefreshCw,
    Star,
    Store,
    Users,
} from "lucide-react-native";

import {
    ActivityIndicator,
    Pressable,
    ScrollView,
    Text,
    View,
} from "react-native";

import {
    useCallback,
    useState,
} from "react";

import type {
    ReactNode,
} from "react";

import {
    useFocusEffect,
    useNavigation,
} from "@react-navigation/native";

import type {
    NativeStackNavigationProp,
} from "@react-navigation/native-stack";

import type {
    ProviderStackParamList,
} from "../../navigation/types";

import {
    getProviderProfile,
} from "../../api/ProviderApi";

import type {
    ProviderProfile,
} from "../../api/ProviderApi";

import {
    getProviderBookings,
} from "../../api/BookingApi";

import {
    getCategoriesByProvider,
    getServicesByCategoryIds,
    getPackagesByService,
} from "../../api/ServiceApi";

import ProviderHeader from "../../components/provider/ProviderHeader";
import ProviderLayout from "../../layouts/ProviderLayout";

import {
    useAuth,
} from "../../hooks/useAuth";

// =====================================================
// COLORS
// =====================================================

const COLORS = {
    primary: "#2F416D",
    secondary: "#587C8D",
    muted: "#8196A0",
    border: "#D9E6F2",
    background: "#F5EFEB",
};

const numberFormat = new Intl.NumberFormat("vi-VN");

// =====================================================
// TYPES
// =====================================================

type DashboardSummary = {
    pendingOrders: number | null;
    todayOrders: number | null;
    averageRating: number | null;
    ratingCount: number | null;
    serviceCount: number | null;
    packageCount: number | null;
};

type DashboardBooking = {
    status?: string;
    scheduledTime?: string | null;
};

type DashboardCategory = {
    id?: number;
    categoryId?: number;
    serviceCategoryId?: number;
};

type DashboardService = {
    id?: number;
    serviceId?: number;
};

type SummaryCardProps = {
    icon: ReactNode;
    value: string;
    label: string;
    hint: string;
    background: string;
};

// =====================================================
// HELPERS
// =====================================================

function normalizeList<T>(
    response: unknown,
): T[] {
    if (Array.isArray(response)) {
        return response as T[];
    }

    if (!response || typeof response !== "object") {
        return [];
    }

    const payload = response as {
        content?: unknown;
        data?: unknown;
    };

    const list =
        payload.content ??
        payload.data ??
        [];

    return Array.isArray(list)
        ? (list as T[])
        : [];
}

function isSameDay(
    value: string | null | undefined,
    target: Date,
) {
    if (!value) return false;

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) {
        return false;
    }

    return (
        date.getFullYear() === target.getFullYear() &&
        date.getMonth() === target.getMonth() &&
        date.getDate() === target.getDate()
    );
}

function displayNumber(
    value: number | null,
) {
    return value === null
        ? "—"
        : numberFormat.format(value);
}

const EMPTY_SUMMARY: DashboardSummary = {
    pendingOrders: null,
    todayOrders: null,
    averageRating: null,
    ratingCount: null,
    serviceCount: null,
    packageCount: null,
};

// =====================================================
// SUMMARY CARD
// =====================================================

function SummaryCard({
    icon,
    value,
    label,
    hint,
    background,
}: SummaryCardProps) {
    return (
        <View
            className="w-[48%] rounded-xl border border-[#D9E6F2] bg-white px-3 py-2.5"
            style={{
                minHeight: 110,
            }}
        >
            <View
                className="h-8 w-8 items-center justify-center rounded-lg"
                style={{
                    backgroundColor: background,
                }}
            >
                {icon}
            </View>

            <Text
                className="mt-2 text-[19px] font-black text-[#2F416D]"
                numberOfLines={1}
                adjustsFontSizeToFit
                minimumFontScale={0.7}
            >
                {value}
            </Text>

            <Text
                className="mt-1 text-[11px] font-semibold text-[#587C8D]"
                numberOfLines={2}
            >
                {label}
            </Text>

            <Text
                className="mt-0.5 text-[10px] text-[#8196A0]"
                numberOfLines={1}
            >
                {hint}
            </Text>
        </View>
    );
}

// =====================================================
// MENU COMPONENT
// =====================================================


type QuickActionProps = {
    icon: ReactNode;
    title: string;
    onPress: () => void;
    iconBackground: string;
};

function QuickAction({
    icon,
    title,
    onPress,
    iconBackground,
}: QuickActionProps) {
    return (
        <Pressable
            onPress={onPress}
            accessibilityRole="button"
            accessibilityLabel={title}
            className="w-1/3 items-center px-1 py-3 active:opacity-70"
            style={{
                minHeight: 110,
            }}
        >
            {/* ICON */}
            <View
                className="h-[54px] w-[54px] items-center justify-center rounded-2xl"
                style={{
                    backgroundColor: iconBackground,
                }}
            >
                {icon}
            </View>

            {/* TÊN CHỨC NĂNG */}
            <Text
                className="mt-2 text-center text-[11px] font-semibold leading-[16px] text-[#2F416D]"
                numberOfLines={2}
            >
                {title}
            </Text>
        </Pressable>
    );
}

// =====================================================
// SECTION TITLE
// =====================================================

function SectionTitle({
    title,
    subtitle,
}: {
    title: string;
    subtitle?: string;
}) {
    return (
        <View className="mb-3">
            <Text className="text-[16px] font-bold text-[#2F416D]">
                {title}
            </Text>

            {!!subtitle && (
                <Text className="mt-0.5 text-[11px] text-[#8196A0]">
                    {subtitle}
                </Text>
            )}
        </View>
    );
}

// =====================================================
// MAIN SCREEN
// =====================================================

export default function ProviderHomeScreen() {
    const navigation =
        useNavigation<
            NativeStackNavigationProp<
                ProviderStackParamList
            >
        >();

    const { user } = useAuth();

    const providerUserId = Number(
        user?.authId ?? 0,
    );

    // =================================================
    // STATE
    // =================================================

    const [
        profile,
        setProfile,
    ] = useState<ProviderProfile | null>(
        null,
    );

    const [
        summary,
        setSummary,
    ] = useState<DashboardSummary>(
        EMPTY_SUMMARY,
    );

    const [
        loading,
        setLoading,
    ] = useState(true);

    const [
        refreshing,
        setRefreshing,
    ] = useState(false);

    const [
        error,
        setError,
    ] = useState("");

    const [
        summaryNotice,
        setSummaryNotice,
    ] = useState("");

    // Lấy loại Provider từ hồ sơ thực tế.
    // Role chỉ được dùng khi hồ sơ chưa tải xong.
    const isOrganization =
        profile?.providerType === "ORGANIZATION" ||
        (
            !profile &&
            user?.role ===
                "SERVICE_PROVIDER_ORGANIZATION"
        );

    // =================================================
    // LOAD DASHBOARD
    // =====================================================

    const loadDashboard = useCallback(
        async (
            isRefresh = false,
            isCancelled: () => boolean = () => false,
        ) => {
            if (isRefresh) {
                setRefreshing(true);
            } else {
                setLoading(true);
            }

            setError("");
            setSummaryNotice("");

            try {
                if (!providerUserId) {
                    throw new Error(
                        "Không tìm thấy tài khoản Provider.",
                    );
                }

                const providerProfile =
                    await getProviderProfile(
                        providerUserId,
                    );

                if (isCancelled()) return;

                if (!providerProfile?.profileId) {
                    throw new Error(
                        "Không tìm thấy hồ sơ nhà cung cấp.",
                    );
                }

                setProfile(providerProfile);

                const providerId =
                    providerProfile.profileId;

                // Tải đơn hàng và danh mục độc lập.
                // Một API lỗi không làm mất toàn bộ số liệu.

                const [
                    bookingResult,
                    categoryResult,
                ] = await Promise.allSettled([
                    getProviderBookings(providerId),
                    getCategoriesByProvider(providerId),
                ]);

                if (isCancelled()) return;

                const nextSummary: DashboardSummary = {
                    ...EMPTY_SUMMARY,

                    averageRating: Number(
                        providerProfile.ratingAvg ?? 0,
                    ),

                    ratingCount: Number(
                        (
                            providerProfile as ProviderProfile & {
                                ratingCount?: number;
                            }
                        ).ratingCount ?? 0,
                    ),
                };

                const failedGroups: string[] = [];

                // =================================================
                // BOOKINGS
                // =================================================

                if (
                    bookingResult.status === "fulfilled"
                ) {
                    const bookings =
                        normalizeList<DashboardBooking>(
                            bookingResult.value,
                        );

                    nextSummary.pendingOrders =
                        bookings.filter(
                            (booking) =>
                                booking.status === "PENDING",
                        ).length;

                    const today = new Date();

                    nextSummary.todayOrders =
                        bookings.filter(
                            (booking) =>
                                isSameDay(
                                    booking.scheduledTime,
                                    today,
                                ),
                        ).length;
                } else {
                    failedGroups.push("đơn hàng");
                }

                // =================================================
                // CATEGORIES, SERVICES, PACKAGES
                // =================================================

                if (
                    categoryResult.status === "fulfilled"
                ) {
                    try {
                        const categories =
                            normalizeList<DashboardCategory>(
                                categoryResult.value,
                            );

                        const categoryIds = [
                            ...new Set(
                                categories
                                    .map(
                                        (category) =>
                                            category.id ??
                                            category.categoryId ??
                                            category.serviceCategoryId,
                                    )
                                    .filter(
                                        (id): id is number =>
                                            typeof id === "number" &&
                                            Number.isFinite(id),
                                    ),
                            ),
                        ];

                        const serviceResponse =
                            categoryIds.length > 0
                                ? await getServicesByCategoryIds(
                                    categoryIds,
                                )
                                : [];

                        if (isCancelled()) return;

                        const services =
                            normalizeList<DashboardService>(
                                serviceResponse,
                            );

                        nextSummary.serviceCount =
                            services.length;

                        const packageResults =
                            await Promise.allSettled(
                                services.map(
                                    (service) => {
                                        const serviceId =
                                            service.id ??
                                            service.serviceId;

                                        return serviceId
                                            ? getPackagesByService(
                                                serviceId,
                                            )
                                            : Promise.resolve(
                                                [],
                                            );
                                    },
                                ),
                            );

                        if (isCancelled()) return;

                        const successfulResults =
                            packageResults.filter(
                                (result) =>
                                    result.status ===
                                    "fulfilled",
                            );

                        const hasFailedPackages =
                            packageResults.some(
                                (result) =>
                                    result.status ===
                                    "rejected",
                            );

                        if (!hasFailedPackages) {
                            nextSummary.packageCount =
                                successfulResults.reduce(
                                    (count, result) => {
                                        if (
                                            result.status !==
                                            "fulfilled"
                                        ) {
                                            return count;
                                        }

                                        return (
                                            count +
                                            normalizeList(
                                                result.value,
                                            ).length
                                        );
                                    },
                                    0,
                                );
                        } else {
                            failedGroups.push(
                                "gói dịch vụ",
                            );
                        }
                    } catch {
                        failedGroups.push(
                            "dịch vụ và gói dịch vụ",
                        );
                    }
                } else {
                    failedGroups.push(
                        "dịch vụ và gói dịch vụ",
                    );
                }

                if (isCancelled()) return;

                setSummary(nextSummary);

                if (failedGroups.length > 0) {
                    setSummaryNotice(
                        "Chưa tải đủ dữ liệu: " +
                        failedGroups.join(", ") +
                        ". Bạn có thể làm mới để thử lại.",
                    );
                }
            } catch (caught: any) {
                if (isCancelled()) return;

                const status =
                    caught?.response?.status;

                setSummary(EMPTY_SUMMARY);

                setError(
                    status === 401
                        ? "Phiên đăng nhập đã hết hạn."
                        : status === 403
                        ? "Bạn không có quyền xem Dashboard."
                        : caught?.message ||
                        "Không thể tải trang tổng quan.",
                );
            } finally {
                if (!isCancelled()) {
                    setLoading(false);
                    setRefreshing(false);
                }
            }
        },
        [providerUserId],
    );

    // =================================================
    // REFRESH WHEN RETURNING TO HOME
    // =================================================

    useFocusEffect(
        useCallback(() => {
            let cancelled = false;

            void loadDashboard(
                false,
                () => cancelled,
            );

            return () => {
                cancelled = true;
            };
        }, [loadDashboard]),
    );

    // =================================================
    // NAVIGATION
    // =================================================

    // Chỉ giữ điều hướng đến Hồ sơ
    // cho phần "Vị trí nhà cung cấp".
    // Không hiển thị Hồ sơ trong Quản lý nhanh.

    const goToProfile = () => {
        navigation.navigate(
            "ProviderTabs",
            {
                screen: "ProviderProfile",
            } as never,
        );
    };

    // =================================================
    // DISPLAY
    // =================================================

    const shopName =
        profile?.shopName ||
        "Nhà cung cấp";

    const providerType =
        profile?.providerType === "ORGANIZATION"
            ? "Nhà cung cấp tập thể"
            : profile?.providerType === "INDIVIDUAL"
            ? "Nhà cung cấp cá nhân"
            : "Nhà cung cấp";

    const locationText = [
        profile?.addressDetail,

        profile?.communeCode
            ? `Mã xã/phường: ${profile.communeCode}`
            : null,

        profile?.provinceCode
            ? `Mã tỉnh/thành: ${profile.provinceCode}`
            : null,
    ]
        .filter(Boolean)
        .join(" · ");

    // =================================================
    // RENDER
    // =================================================

    return (
        <ProviderLayout>
            <ProviderHeader />

            <ScrollView
                className="flex-1 bg-[#F5EFEB]"
                showsVerticalScrollIndicator={false}
                contentContainerStyle={{
                    paddingBottom: 32,
                }}
            >
                {/* ===================================
                    WELCOME
                =================================== */}

                <View className="px-5 pb-4 pt-5">
                    <View className="flex-row items-start justify-between gap-3">
                        <View className="flex-1">
                            <Text className="text-[24px] font-black text-[#2F416D]">
                                Trang tổng quan
                            </Text>

                            <Text className="mt-1 text-[12px] text-[#587C8D]">
                                Theo dõi hoạt động kinh doanh
                            </Text>
                        </View>

                        <Pressable
                            onPress={() =>
                                void loadDashboard(true)
                            }
                            disabled={
                                loading ||
                                refreshing
                            }
                            className="h-10 w-10 items-center justify-center rounded-xl border border-[#D9E6F2] bg-white"
                            style={{
                                opacity:
                                    loading || refreshing
                                        ? 0.5
                                        : 1,
                            }}
                        >
                            {refreshing ? (
                                <ActivityIndicator
                                    size="small"
                                    color={COLORS.primary}
                                />
                            ) : (
                                <RefreshCw
                                    size={19}
                                    color={COLORS.secondary}
                                />
                            )}
                        </Pressable>
                    </View>
                </View>

                {/* ===================================
                    PROVIDER OVERVIEW
                =================================== */}

                <View className="px-5">
                    <View className="rounded-2xl border border-[#D9E6F2] bg-white p-4">
                        <View className="flex-row items-center gap-3">
                            <View className="h-11 w-11 items-center justify-center rounded-xl bg-[#EDF3F8]">
                                <Store
                                    size={22}
                                    color={COLORS.primary}
                                />
                            </View>

                            <View className="flex-1">
                                <Text
                                    className="text-[17px] font-bold text-[#2F416D]"
                                    numberOfLines={2}
                                >
                                    {loading && !profile
                                        ? "Đang tải nhà cung cấp..."
                                        : shopName}
                                </Text>

                                <Text className="mt-1 text-[11px] text-[#587C8D]">
                                    {providerType}
                                </Text>
                            </View>
                        </View>

                        {!!error && (
                            <View className="mt-3 rounded-xl bg-red-50 p-3">
                                <Text className="text-[12px] text-red-700">
                                    {error}
                                </Text>
                            </View>
                        )}

                        <View className="mt-4 border-t border-[#EDF2F5] pt-3">
                            <Text className="mb-3 text-[14px] font-bold text-[#2F416D]">
                                Tổng quan hoạt động
                            </Text>

                            {/* FIRST ROW */}

                            <View className="flex-row justify-between">
                                <SummaryCard
                                    icon={
                                        <Clock3
                                            size={17}
                                            color="#B98027"
                                        />
                                    }
                                    value={displayNumber(
                                        summary.pendingOrders,
                                    )}
                                    label="Đơn chờ xử lý"
                                    hint="Cần xác nhận"
                                    background="#FFF5E6"
                                />

                                <SummaryCard
                                    icon={
                                        <CalendarCheck
                                            size={17}
                                            color="#5275A5"
                                        />
                                    }
                                    value={displayNumber(
                                        summary.todayOrders,
                                    )}
                                    label="Đơn hôm nay"
                                    hint="Theo lịch hôm nay"
                                    background="#EDF3FB"
                                />
                            </View>

                            {/* SECOND ROW */}

                            <View className="mt-3 flex-row justify-between">
                                <SummaryCard
                                    icon={
                                        <Star
                                            size={17}
                                            color="#C79B2A"
                                        />
                                    }
                                    value={
                                        summary.averageRating === null
                                            ? "—"
                                            : summary.averageRating.toFixed(
                                                1,
                                            )
                                    }
                                    label="Đánh giá"
                                    hint={
                                        summary.ratingCount === null
                                            ? "Chưa tải đánh giá"
                                            : summary.ratingCount > 0
                                            ? `${summary.ratingCount} lượt đánh giá`
                                            : "Chưa có đánh giá"
                                    }
                                    background="#FFF9E6"
                                />

                                <SummaryCard
                                    icon={
                                        <Layers3
                                            size={17}
                                            color="#269D86"
                                        />
                                    }
                                    value={displayNumber(
                                        summary.serviceCount,
                                    )}
                                    label="Dịch vụ"
                                    hint="Đang cung cấp"
                                    background="#EAF7F1"
                                />
                            </View>

                            {/* PACKAGE SUMMARY */}

                            <View className="mt-3 flex-row items-center rounded-xl border border-[#D9E6F2] bg-[#F7FAFC] px-3 py-3">
                                <View className="h-10 w-10 items-center justify-center rounded-xl bg-[#F1EDFB]">
                                    <Package
                                        size={20}
                                        color="#8063AD"
                                    />
                                </View>

                                <View className="ml-3 flex-1">
                                    <Text className="text-[12px] font-semibold text-[#587C8D]">
                                        Gói dịch vụ
                                    </Text>

                                    <Text className="mt-0.5 text-[10px] text-[#8196A0]">
                                        Tổng số gói đang ghi nhận
                                    </Text>
                                </View>

                                <Text className="text-[21px] font-black text-[#2F416D]">
                                    {displayNumber(
                                        summary.packageCount,
                                    )}
                                </Text>
                            </View>

                            {loading && (
                                <View className="mt-3 flex-row items-center justify-center gap-2">
                                    <ActivityIndicator
                                        size="small"
                                        color={COLORS.secondary}
                                    />

                                    <Text className="text-[11px] text-[#8196A0]">
                                        Đang cập nhật số liệu...
                                    </Text>
                                </View>
                            )}

                            {!!summaryNotice && !loading && (
                                <Text className="mt-3 text-[11px] leading-4 text-amber-700">
                                    {summaryNotice}
                                </Text>
                            )}
                        </View>
                    </View>
                </View>

                {/* ===================================
                    QUICK MANAGEMENT
                =================================== */}

                <View className="mt-6 px-5">
                    <SectionTitle
                        title="Quản lý nhanh"
                        subtitle="Các chức năng thường sử dụng"
                    />

                    <View className="flex-row flex-wrap rounded-2xl border border-[#D9E6F2] bg-white px-2 py-2">

                        {/* DỊCH VỤ */}
                        <QuickAction
                            icon={
                                <Package
                                    size={25}
                                    color="#5275A5"
                                />
                            }
                            iconBackground="#EDF3FB"
                            title="Dịch vụ"
                            onPress={() =>
                                navigation.navigate("ProviderServices")
                            }
                        />

                        {/* DOANH THU */}
                        <QuickAction
                            icon={
                                <ChartColumn
                                    size={25}
                                    color="#269D86"
                                />
                            }
                            iconBackground="#EAF7F1"
                            title="Doanh thu"
                            onPress={() =>
                                navigation.navigate("ProviderRevenue")
                            }
                        />

                        {/* HIỆU SUẤT NHÂN VIÊN */}
                        {isOrganization && (
                            <QuickAction
                                icon={
                                    <BarChart3
                                        size={25}
                                        color="#8063AD"
                                    />
                                }
                                iconBackground="#F1EDFB"
                                title="Hiệu suất nhân viên"
                                onPress={() =>
                                    navigation.navigate(
                                        "ProviderEmployeeStatistics",
                                    )
                                }
                            />
                        )}

                        {/* KHIẾU NẠI */}
                        <QuickAction
                            icon={
                                <AlertTriangle
                                    size={25}
                                    color="#D98A36"
                                />
                            }
                            iconBackground="#FFF5E6"
                            title="Khiếu nại"
                            onPress={() =>
                                navigation.navigate("ProviderComplaints")
                            }
                        />

                        {/* CHỈ PROVIDER TẬP THỂ */}
                        {isOrganization && (
                            <>
                                {/* NHÂN VIÊN */}
                                <QuickAction
                                    icon={
                                        <Users
                                            size={25}
                                            color="#269D86"
                                        />
                                    }
                                    iconBackground="#EAF7F1"
                                    title="Nhân viên"
                                    onPress={() =>
                                        navigation.navigate(
                                            "ProviderStaffManagement",
                                        )
                                    }
                                />

                                {/* YÊU CẦU NGHỈ */}
                                <QuickAction
                                    icon={
                                        <CalendarClock
                                            size={25}
                                            color="#8063AD"
                                        />
                                    }
                                    iconBackground="#F1EDFB"
                                    title="Yêu cầu nghỉ nhân viên"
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

                {/* ===================================
                    LOCATION SUMMARY
                =================================== */}

                <View className="mt-6 px-5">
                    <SectionTitle
                        title="Vị trí nhà cung cấp"
                        subtitle="Địa chỉ khách hàng có thể tìm đến"
                    />

                    <View className="rounded-2xl border border-[#D9E6F2] bg-white p-4">
                        <View className="flex-row items-start gap-3">
                            <View className="h-10 w-10 items-center justify-center rounded-xl bg-[#EDF3FB]">
                                <MapPinned
                                    size={20}
                                    color="#5275A5"
                                />
                            </View>

                            <View className="flex-1">
                                <Text className="text-[13px] font-bold text-[#2F416D]">
                                    Địa chỉ hoạt động
                                </Text>

                                <Text className="mt-1 text-[12px] leading-5 text-[#587C8D]">
                                    {locationText ||
                                        "Chưa có thông tin địa chỉ."}
                                </Text>
                            </View>
                        </View>

                        <Pressable
                            onPress={goToProfile}
                            className="mt-3 flex-row items-center justify-center rounded-xl bg-[#EEF3F8] py-2.5"
                        >
                            <Text className="text-[12px] font-bold text-[#2F416D]">
                                Xem trong hồ sơ
                            </Text>

                            <ChevronRight
                                size={16}
                                color={COLORS.primary}
                            />
                        </Pressable>
                    </View>
                </View>

            </ScrollView>
        </ProviderLayout>
    );
}
