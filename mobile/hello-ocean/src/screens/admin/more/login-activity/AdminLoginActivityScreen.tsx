import {
    useMemo,
    useState,
} from "react";

import {
    useNavigation,
} from "@react-navigation/native";

import type {
    NativeStackNavigationProp,
} from "@react-navigation/native-stack";

import {
    Text,
    View,
} from "react-native";

import AdminLayout from "../../../../layouts/AdminLayout";

import AdminScreenContainer from "../../../../components/admin/AdminScreenContainer";
import AdminSection from "../../../../components/admin/AdminSection";
import AdminPageHeader from "../../../../components/admin/common/AdminPageHeader";

import AdminLoginActivityItem, {
    type AdminLoginActivityData,
} from "../../../../components/admin/more/login-activity/AdminLoginActivityItem";

import type {
    AdminStackParamList,
} from "../../../../navigation/types";

type NavigationProp =
    NativeStackNavigationProp<
        AdminStackParamList
    >;

type LoginFilter =
    | "ALL"
    | "SUCCESS"
    | "FAILED"
    | "SUSPICIOUS";

const LOGIN_ACTIVITIES: AdminLoginActivityData[] = [
    {
        id: "login-activity-01",
        status: "SUCCESS",
        risk: "NORMAL",
        time: "Vừa xong",
        ip: "172.20.10.2",
        device: "Chrome · Windows 11",
        location: "Cần Thơ, Việt Nam",
    },
    {
        id: "login-activity-02",
        status: "SUCCESS",
        risk: "NORMAL",
        time: "Hôm nay · 14:32",
        ip: "172.20.10.3",
        device: "Ocean Mobile · Android",
        location: "Cần Thơ, Việt Nam",
    },
    {
        id: "login-activity-03",
        status: "FAILED",
        risk: "SUSPICIOUS",
        time: "Hôm nay · 03:14",
        ip: "172.20.10.77",
        device: "Chrome · Windows",
        location: "Không xác định",
        failureReason:
            "Mật khẩu không hợp lệ",
    },
    {
        id: "login-activity-04",
        status: "FAILED",
        risk: "SUSPICIOUS",
        time: "Hôm nay · 03:13",
        ip: "172.20.10.77",
        device: "Chrome · Windows",
        location: "Không xác định",
        failureReason:
            "Mật khẩu không hợp lệ",
    },
    {
        id: "login-activity-05",
        status: "SUCCESS",
        risk: "NORMAL",
        time: "Hôm qua · 22:18",
        ip: "192.168.1.7",
        device: "Ocean Mobile · iOS",
        location: "Cần Thơ, Việt Nam",
    },
];

const FILTERS: {
    key: LoginFilter;
    label: string;
}[] = [
        {
            key: "ALL",
            label: "Tất cả",
        },
        {
            key: "SUCCESS",
            label: "Thành công",
        },
        {
            key: "FAILED",
            label: "Thất bại",
        },
        {
            key: "SUSPICIOUS",
            label: "Cần chú ý",
        },
    ];

export default function AdminLoginActivityScreen() {
    const navigation =
        useNavigation<NavigationProp>();

    const [
        filter,
        setFilter,
    ] =
        useState<LoginFilter>(
            "ALL",
        );

    const filteredData =
        useMemo(() => {
            if (
                filter === "ALL"
            ) {
                return LOGIN_ACTIVITIES;
            }

            if (
                filter ===
                "SUSPICIOUS"
            ) {
                return LOGIN_ACTIVITIES.filter(
                    (item) =>
                        item.risk ===
                        "SUSPICIOUS",
                );
            }

            return LOGIN_ACTIVITIES.filter(
                (item) =>
                    item.status ===
                    filter,
            );
        }, [
            filter,
        ]);

    const successCount =
        LOGIN_ACTIVITIES.filter(
            (item) =>
                item.status ===
                "SUCCESS",
        ).length;

    const failedCount =
        LOGIN_ACTIVITIES.filter(
            (item) =>
                item.status ===
                "FAILED",
        ).length;

    const suspiciousCount =
        LOGIN_ACTIVITIES.filter(
            (item) =>
                item.risk ===
                "SUSPICIOUS",
        ).length;

    return (
        <AdminLayout>
            <AdminPageHeader
                title="Hoạt động đăng nhập"
                subtitle="Lịch sử truy cập tài khoản Admin"
                onBack={() => {
                    navigation.goBack();
                }}
            />

            <AdminScreenContainer>
                <AdminSection
                    title="Tổng quan"
                    description="Hoạt động đăng nhập gần đây"
                >
                    <View className="overflow-hidden rounded-2xl border border-border bg-white">
                        <View className="flex-row">
                            <View className="flex-1 items-center border-r border-border px-3 py-4">
                                <Text className="text-lg font-semibold text-success">
                                    {successCount}
                                </Text>

                                <Text className="mt-1 text-[10px] text-text-secondary">
                                    Thành công
                                </Text>
                            </View>

                            <View className="flex-1 items-center border-r border-border px-3 py-4">
                                <Text className="text-lg font-semibold text-danger">
                                    {failedCount}
                                </Text>

                                <Text className="mt-1 text-[10px] text-text-secondary">
                                    Thất bại
                                </Text>
                            </View>

                            <View className="flex-1 items-center px-3 py-4">
                                <Text className="text-lg font-semibold text-amber-700">
                                    {
                                        suspiciousCount
                                    }
                                </Text>

                                <Text className="mt-1 text-[10px] text-text-secondary">
                                    Cần chú ý
                                </Text>
                            </View>
                        </View>
                    </View>
                </AdminSection>

                <AdminSection
                    title="Bộ lọc"
                >
                    <View className="flex-row flex-wrap gap-2">
                        {FILTERS.map(
                            (item) => {
                                const active =
                                    filter ===
                                    item.key;

                                return (
                                    <Text
                                        key={
                                            item.key
                                        }
                                        onPress={() => {
                                            setFilter(
                                                item.key,
                                            );
                                        }}
                                        className={`rounded-xl border px-3 py-2 text-xs font-medium ${active
                                            ? "border-primary bg-primary text-white"
                                            : "border-border bg-white text-text-secondary"
                                            }`}
                                    >
                                        {
                                            item.label
                                        }
                                    </Text>
                                );
                            },
                        )}
                    </View>
                </AdminSection>

                <AdminSection
                    title="Lịch sử đăng nhập"
                    description={`${filteredData.length} hoạt động phù hợp`}
                >
                    <View className="overflow-hidden rounded-2xl border border-border bg-white">
                        {filteredData.map(
                            (
                                item,
                                index,
                            ) => (
                                <AdminLoginActivityItem
                                    key={
                                        item.id
                                    }
                                    item={
                                        item
                                    }
                                    showDivider={
                                        index !==
                                        filteredData.length -
                                        1
                                    }
                                    onPress={() => {
                                        navigation.navigate(
                                            "AdminLoginActivityDetail",
                                            {
                                                activityId:
                                                    item.id,
                                            },
                                        );
                                    }}
                                />
                            ),
                        )}
                    </View>
                </AdminSection>

                <AdminSection
                    title="Lưu ý bảo mật"
                >
                    <View className="rounded-2xl border border-border bg-white p-4">
                        <Text className="text-[11px] leading-5 text-text-secondary">
                            Đây là lịch sử xác thực
                            của tài khoản Admin,
                            không phải danh sách
                            session JWT đang hoạt
                            động. Nếu phát hiện hoạt
                            động không phải do bạn
                            thực hiện, cần đổi mật
                            khẩu và kiểm tra Security
                            Center.
                        </Text>
                    </View>
                </AdminSection>
            </AdminScreenContainer>
        </AdminLayout>
    );
}
