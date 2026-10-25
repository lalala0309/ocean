import type { RouteProp } from "@react-navigation/native";
import {
    useNavigation,
    useRoute,
} from "@react-navigation/native";

import type { NativeStackNavigationProp } from "@react-navigation/native-stack";

import {
    Pressable,
    Text,
    View,
} from "react-native";

import AdminLayout from "../../../../layouts/AdminLayout";

import AdminScreenContainer from "../../../../components/admin/AdminScreenContainer";
import AdminSection from "../../../../components/admin/AdminSection";
import AdminPageHeader from "../../../../components/admin/common/AdminPageHeader";

import AdminLoginInfoRow from "../../../../components/admin/more/login-activity/AdminLoginInfoRow";

import AdminLoginStatusBadge, {
    type AdminLoginStatus,
} from "../../../../components/admin/more/login-activity/AdminLoginStatusBadge";

import AdminLoginRiskBadge, {
    type AdminLoginRisk,
} from "../../../../components/admin/more/login-activity/AdminLoginRiskBadge";

import type {
    AdminStackParamList,
} from "../../../../navigation/types";

type NavigationProp =
    NativeStackNavigationProp<
        AdminStackParamList
    >;

type DetailRoute =
    RouteProp<
        AdminStackParamList,
        "AdminLoginActivityDetail"
    >;

type LoginActivityDetail = {
    id: string;

    status:
    AdminLoginStatus;

    risk:
    AdminLoginRisk;

    date: string;

    time: string;

    ip: string;

    device: string;

    platform: string;

    browser: string;

    userAgent: string;

    location: string;

    authService: string;

    failureReason?: string;

    securityEventId?: string;
};

const ACTIVITY_DETAILS: Record<
    string,
    LoginActivityDetail
> = {
    "login-activity-01": {
        id:
            "login-activity-01",

        status:
            "SUCCESS",

        risk:
            "NORMAL",

        date:
            "16/08/2026",

        time:
            "04:40",

        ip:
            "172.20.10.2",

        device:
            "Máy tính cá nhân",

        platform:
            "Windows 11",

        browser:
            "Chrome",

        userAgent:
            "Mozilla/5.0 Chrome/151",

        location:
            "Cần Thơ, Việt Nam",

        authService:
            "AUTH-SERVICE",
    },

    "login-activity-02": {
        id:
            "login-activity-02",

        status:
            "SUCCESS",

        risk:
            "NORMAL",

        date:
            "15/08/2026",

        time:
            "14:32",

        ip:
            "172.20.10.3",

        device:
            "Điện thoại",

        platform:
            "Android",

        browser:
            "Ocean Mobile",

        userAgent:
            "Expo/54 React Native",

        location:
            "Cần Thơ, Việt Nam",

        authService:
            "AUTH-SERVICE",
    },

    "login-activity-03": {
        id:
            "login-activity-03",

        status:
            "FAILED",

        risk:
            "SUSPICIOUS",

        date:
            "15/08/2026",

        time:
            "03:14",

        ip:
            "172.20.10.77",

        device:
            "Máy tính",

        platform:
            "Windows",

        browser:
            "Chrome",

        userAgent:
            "Mozilla/5.0 Chrome",

        location:
            "Không xác định",

        authService:
            "AUTH-SERVICE",

        failureReason:
            "Mật khẩu không hợp lệ",

        securityEventId:
            "security-event-01",
    },

    "login-activity-04": {
        id:
            "login-activity-04",

        status:
            "FAILED",

        risk:
            "SUSPICIOUS",

        date:
            "15/08/2026",

        time:
            "03:13",

        ip:
            "172.20.10.77",

        device:
            "Máy tính",

        platform:
            "Windows",

        browser:
            "Chrome",

        userAgent:
            "Mozilla/5.0 Chrome",

        location:
            "Không xác định",

        authService:
            "AUTH-SERVICE",

        failureReason:
            "Mật khẩu không hợp lệ",

        securityEventId:
            "security-event-01",
    },

    "login-activity-05": {
        id:
            "login-activity-05",

        status:
            "SUCCESS",

        risk:
            "NORMAL",

        date:
            "14/08/2026",

        time:
            "22:18",

        ip:
            "192.168.1.7",

        device:
            "Điện thoại",

        platform:
            "iOS",

        browser:
            "Ocean Mobile",

        userAgent:
            "Expo/54 React Native",

        location:
            "Cần Thơ, Việt Nam",

        authService:
            "AUTH-SERVICE",
    },
};

export default function AdminLoginActivityDetailScreen() {
    const navigation =
        useNavigation<NavigationProp>();

    const route =
        useRoute<DetailRoute>();

    const {
        activityId,
    } = route.params;

    const activity =
        ACTIVITY_DETAILS[
        activityId
        ];

    if (!activity) {
        return (
            <AdminLayout>
                <AdminPageHeader
                    title="Chi tiết đăng nhập"
                    subtitle={
                        activityId
                    }
                    onBack={() => {
                        navigation.goBack();
                    }}
                />

                <AdminScreenContainer>
                    <View className="rounded-2xl border border-border bg-white p-4">
                        <Text className="text-sm font-medium text-text">
                            Không tìm thấy hoạt động đăng nhập.
                        </Text>
                    </View>
                </AdminScreenContainer>
            </AdminLayout>
        );
    }

    return (
        <AdminLayout>
            <AdminPageHeader
                title="Chi tiết đăng nhập"
                subtitle={
                    activity.date
                }
                onBack={() => {
                    navigation.goBack();
                }}
            />

            <AdminScreenContainer>
                <View className="mb-5 rounded-2xl border border-border bg-white p-4">
                    <View className="flex-row items-start justify-between gap-3">
                        <View className="flex-1">
                            <Text className="text-base font-semibold text-text">
                                {
                                    activity.device
                                }
                            </Text>

                            <Text className="mt-1 text-xs text-text-secondary">
                                {
                                    activity.platform
                                }
                                {" · "}
                                {
                                    activity.browser
                                }
                            </Text>
                        </View>

                        <AdminLoginStatusBadge
                            status={
                                activity.status
                            }
                        />
                    </View>

                    <View className="mt-3 flex-row">
                        <AdminLoginRiskBadge
                            risk={
                                activity.risk
                            }
                        />
                    </View>
                </View>

                <AdminSection
                    title="Thời gian"
                >
                    <View className="overflow-hidden rounded-2xl border border-border bg-white">
                        <AdminLoginInfoRow
                            label="Ngày"
                            value={
                                activity.date
                            }
                        />

                        <AdminLoginInfoRow
                            label="Thời gian"
                            value={
                                activity.time
                            }
                            showDivider={
                                false
                            }
                        />
                    </View>
                </AdminSection>

                <AdminSection
                    title="Kết nối"
                    description="Thông tin mạng ghi nhận khi xác thực"
                >
                    <View className="overflow-hidden rounded-2xl border border-border bg-white">
                        <AdminLoginInfoRow
                            label="IP"
                            value={
                                activity.ip
                            }
                            selectable
                        />

                        <AdminLoginInfoRow
                            label="Khu vực"
                            value={
                                activity.location
                            }
                            warning={
                                activity.location ===
                                "Không xác định"
                            }
                            showDivider={
                                false
                            }
                        />
                    </View>
                </AdminSection>

                <AdminSection
                    title="Thiết bị"
                >
                    <View className="overflow-hidden rounded-2xl border border-border bg-white">
                        <AdminLoginInfoRow
                            label="Thiết bị"
                            value={
                                activity.device
                            }
                        />

                        <AdminLoginInfoRow
                            label="Nền tảng"
                            value={
                                activity.platform
                            }
                        />

                        <AdminLoginInfoRow
                            label="Client"
                            value={
                                activity.browser
                            }
                        />

                        <AdminLoginInfoRow
                            label="User-Agent"
                            value={
                                activity.userAgent
                            }
                            showDivider={
                                false
                            }
                        />
                    </View>
                </AdminSection>

                <AdminSection
                    title="Xác thực"
                >
                    <View className="overflow-hidden rounded-2xl border border-border bg-white">
                        <AdminLoginInfoRow
                            label="Nguồn"
                            value={
                                activity.authService
                            }
                        />

                        {activity.failureReason ? (
                            <AdminLoginInfoRow
                                label="Lý do thất bại"
                                value={
                                    activity.failureReason
                                }
                                warning
                            />
                        ) : null}

                        <AdminLoginInfoRow
                            label="Đánh giá"
                            value={
                                activity.risk ===
                                    "SUSPICIOUS"
                                    ? "Cần kiểm tra"
                                    : "Bình thường"
                            }
                            warning={
                                activity.risk ===
                                "SUSPICIOUS"
                            }
                            showDivider={
                                false
                            }
                        />
                    </View>
                </AdminSection>

                {activity.securityEventId ? (
                    <AdminSection
                        title="Bảo mật liên quan"
                        description="Security Center đã tạo sự kiện liên quan"
                    >
                        <Pressable
                            onPress={() => {
                                navigation.navigate(
                                    "AdminSecurityEventDetail",
                                    {
                                        eventId:
                                            activity.securityEventId!,
                                    },
                                );
                            }}
                            className="rounded-2xl border border-border bg-white px-4 py-4 active:bg-cream"
                        >
                            <Text className="text-sm font-medium text-primary">
                                Mở Security Event
                            </Text>

                            <Text className="mt-1 text-[10px] text-text-secondary">
                                {
                                    activity.securityEventId
                                }
                            </Text>
                        </Pressable>
                    </AdminSection>
                ) : null}

                <AdminSection
                    title="Lưu ý"
                >
                    <View className="rounded-2xl border border-border bg-white p-4">
                        <Text className="text-[10px] leading-5 text-text-secondary">
                            Ocean chỉ lưu thông tin
                            phục vụ audit và phát hiện
                            bất thường. Mật khẩu,
                            access token và refresh
                            token không được hiển thị
                            tại đây.
                        </Text>
                    </View>
                </AdminSection>
            </AdminScreenContainer>
        </AdminLayout>
    );
}
