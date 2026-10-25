import type { RouteProp } from "@react-navigation/native";
import {
    useEffect,
    useState,
} from "react";

import {
    useNavigation,
    useRoute,
} from "@react-navigation/native";

import type { NativeStackNavigationProp } from "@react-navigation/native-stack";

import {
    Alert,
    Pressable,
    Text,
    View,
} from "react-native";

import AdminLayout from "../../../../layouts/AdminLayout";

import AdminScreenContainer from "../../../../components/admin/AdminScreenContainer";
import AdminSection from "../../../../components/admin/AdminSection";
import AdminPageHeader from "../../../../components/admin/common/AdminPageHeader";

import AdminSystemNotificationFormField from "../../../../components/admin/more/system-notifications/AdminSystemNotificationFormField";

import AdminSystemNotificationAudienceSelector from "../../../../components/admin/more/system-notifications/AdminSystemNotificationAudienceSelector";

import type {
    SystemNotificationAudience,
} from "../../../../components/admin/more/system-notifications/AdminSystemNotificationItem";

import type {
    AdminStackParamList,
} from "../../../../navigation/types";

type NavigationProp =
    NativeStackNavigationProp<
        AdminStackParamList
    >;

type FormRoute =
    RouteProp<
        AdminStackParamList,
        "AdminSystemNotificationForm"
    >;

const EDIT_DATA = {
    "notification-03": {
        title:
            "Hướng dẫn cập nhật hồ sơ nhà cung cấp",

        content:
            "Nhà cung cấp vui lòng cập nhật đầy đủ hồ sơ và thông tin dịch vụ.",

        audience:
            "PROVIDER" as SystemNotificationAudience,
    },

    "notification-01": {
        title:
            "Bảo trì hệ thống Ocean",

        content:
            "Ocean sẽ tiến hành bảo trì một số dịch vụ trong khoảng thời gian từ 01:00 đến 02:00.",

        audience:
            "ALL" as SystemNotificationAudience,
    },
};

export default function AdminSystemNotificationFormScreen() {
    const navigation =
        useNavigation<NavigationProp>();

    const route =
        useRoute<FormRoute>();

    const notificationId =
        route.params
            ?.notificationId;

    const editing =
        Boolean(
            notificationId,
        );

    const [
        title,
        setTitle,
    ] = useState("");

    const [
        content,
        setContent,
    ] = useState("");

    const [
        audience,
        setAudience,
    ] =
        useState<SystemNotificationAudience>(
            "ALL",
        );

    const [
        saving,
        setSaving,
    ] =
        useState(false);

    useEffect(() => {
        if (
            !notificationId
        ) {
            return;
        }

        const data =
            EDIT_DATA[
            notificationId as keyof typeof EDIT_DATA
            ];

        if (!data) {
            return;
        }

        setTitle(
            data.title,
        );

        setContent(
            data.content,
        );

        setAudience(
            data.audience,
        );
    }, [
        notificationId,
    ]);

    const validate =
        () => {
            if (
                !title.trim()
            ) {
                Alert.alert(
                    "Thiếu tiêu đề",
                    "Vui lòng nhập tiêu đề thông báo.",
                );

                return false;
            }

            if (
                !content.trim()
            ) {
                Alert.alert(
                    "Thiếu nội dung",
                    "Vui lòng nhập nội dung thông báo.",
                );

                return false;
            }

            return true;
        };

    const handleSaveDraft =
        async () => {
            if (!validate()) {
                return;
            }

            setSaving(true);

            console.log(
                "SAVE NOTIFICATION DRAFT:",
                {
                    notificationId,
                    title,
                    content,
                    audience,
                },
            );

            setSaving(false);

            navigation.goBack();
        };

    const handleSendNow =
        () => {
            if (!validate()) {
                return;
            }

            Alert.alert(
                "Gửi thông báo",
                "Gửi thông báo này ngay bây giờ?",
                [
                    {
                        text: "Hủy",
                        style: "cancel",
                    },
                    {
                        text: "Gửi",
                        onPress:
                            () => {
                                console.log(
                                    "SEND NOTIFICATION:",
                                    {
                                        title,
                                        content,
                                        audience,
                                    },
                                );

                                navigation.goBack();
                            },
                    },
                ],
            );
        };

    return (
        <AdminLayout>
            <AdminPageHeader
                title={
                    editing
                        ? "Chỉnh sửa thông báo"
                        : "Tạo thông báo"
                }
                subtitle="Thông báo hệ thống Ocean"
                onBack={() => {
                    navigation.goBack();
                }}
            />

            <AdminScreenContainer>
                <AdminSection
                    title="Nội dung"
                    description="Thông tin hiển thị cho người nhận"
                >
                    <View className="gap-4">
                        <AdminSystemNotificationFormField
                            label="Tiêu đề"
                            required
                            value={
                                title
                            }
                            placeholder="Nhập tiêu đề thông báo"
                            onChangeText={
                                setTitle
                            }
                        />

                        <AdminSystemNotificationFormField
                            label="Nội dung"
                            required
                            value={
                                content
                            }
                            multiline
                            placeholder="Nhập nội dung thông báo..."
                            onChangeText={
                                setContent
                            }
                            helper="Nên viết ngắn gọn, rõ ràng và tránh đưa dữ liệu nhạy cảm."
                        />
                    </View>
                </AdminSection>

                <AdminSection
                    title="Đối tượng nhận"
                    description="Chọn nhóm tài khoản sẽ nhận thông báo"
                >
                    <AdminSystemNotificationAudienceSelector
                        value={
                            audience
                        }
                        onChange={
                            setAudience
                        }
                    />
                </AdminSection>

                <AdminSection
                    title="Gửi thông báo"
                >
                    <View className="gap-2">
                        <Pressable
                            disabled={
                                saving
                            }
                            onPress={() => {
                                void handleSaveDraft();
                            }}
                            className="items-center rounded-xl border border-border bg-white px-4 py-3.5 active:bg-cream"
                        >
                            <Text className="text-sm font-medium text-primary">
                                {saving
                                    ? "Đang lưu..."
                                    : "Lưu bản nháp"}
                            </Text>
                        </Pressable>

                        <Pressable
                            disabled={
                                saving
                            }
                            onPress={
                                handleSendNow
                            }
                            className="items-center rounded-xl bg-primary px-4 py-3.5 active:opacity-80"
                        >
                            <Text className="text-sm font-semibold text-white">
                                Gửi ngay
                            </Text>
                        </Pressable>
                    </View>
                </AdminSection>
            </AdminScreenContainer>
        </AdminLayout>
    );
}
