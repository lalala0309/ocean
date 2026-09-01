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

import AdminHelpSearchBar from "../../../../components/admin/more/help/AdminHelpSearchBar";

import AdminHelpTopicItem, {
    type AdminHelpTopicData,
} from "../../../../components/admin/more/help/AdminHelpTopicItem";

import type {
    AdminStackParamList,
} from "../../../../navigation/types";

type NavigationProp =
    NativeStackNavigationProp<
        AdminStackParamList
    >;

const HELP_TOPICS: AdminHelpTopicData[] = [
    {
        id: "dashboard",

        title: "Dashboard và nghiệp vụ",

        description:
            "Theo dõi tổng quan, User, Provider, Booking và thanh toán.",

        articleCount: 6,
    },

    {
        id: "monitoring",

        title: "Giám sát hệ thống",

        description:
            "Microservice, Gateway, API Traffic, Database, Redis và Network.",

        articleCount: 8,
    },

    {
        id: "security",

        title: "Bảo mật và cảnh báo",

        description:
            "Security Center, Gateway Security và quy trình xử lý cảnh báo.",

        articleCount: 5,
    },

    {
        id: "moderation",

        title: "Chat và kiểm duyệt",

        description:
            "Quản lý Chat Room, Report, Restriction và nội dung vi phạm.",

        articleCount: 4,
    },

    {
        id: "operation",

        title: "Điều hành hệ thống",

        description:
            "Thông báo hệ thống, bảo trì, Audit Log và cấu hình.",

        articleCount: 5,
    },
];

export default function AdminHelpScreen() {
    const navigation =
        useNavigation<NavigationProp>();

    const [
        keyword,
        setKeyword,
    ] = useState("");

    const filtered =
        useMemo(() => {
            const query =
                keyword
                    .trim()
                    .toLowerCase();

            if (!query) {
                return HELP_TOPICS;
            }

            return HELP_TOPICS.filter(
                (item) =>
                    item.title
                        .toLowerCase()
                        .includes(query) ||
                    item.description
                        .toLowerCase()
                        .includes(query),
            );
        }, [
            keyword,
        ]);

    return (
        <AdminLayout>
            <AdminPageHeader
                title="Hướng dẫn sử dụng"
                subtitle="Trợ giúp dành cho Ocean Admin"
                onBack={() => {
                    navigation.goBack();
                }}
            />

            <AdminScreenContainer>
                <AdminSection
                    title="Bạn cần hỗ trợ gì?"
                    description="Tìm chức năng hoặc chọn một nhóm bên dưới"
                >
                    <AdminHelpSearchBar
                        value={keyword}
                        onChangeText={
                            setKeyword
                        }
                    />
                </AdminSection>

                <AdminSection
                    title="Chủ đề"
                    description={`${filtered.length} nhóm hướng dẫn`}
                >
                    {filtered.length > 0 ? (
                        <View className="overflow-hidden rounded-2xl border border-border bg-white">
                            {filtered.map(
                                (
                                    item,
                                    index,
                                ) => (
                                    <AdminHelpTopicItem
                                        key={
                                            item.id
                                        }
                                        item={
                                            item
                                        }
                                        showDivider={
                                            index !==
                                            filtered.length -
                                            1
                                        }
                                        onPress={() => {
                                            navigation.navigate(
                                                "AdminHelpDetail",
                                                {
                                                    topicId:
                                                        item.id,
                                                },
                                            );
                                        }}
                                    />
                                ),
                            )}
                        </View>
                    ) : (
                        <View className="rounded-2xl border border-border bg-white p-4">
                            <Text className="text-sm font-medium text-text">
                                Không tìm thấy hướng dẫn
                            </Text>

                            <Text className="mt-1 text-[10px] text-text-secondary">
                                Thử tìm bằng từ khóa khác.
                            </Text>
                        </View>
                    )}
                </AdminSection>

                <AdminSection
                    title="Gợi ý"
                >
                    <View className="rounded-2xl border border-border bg-white p-4">
                        <Text className="text-[10px] leading-5 text-text-secondary">
                            Với sự cố hệ thống, hãy kiểm tra
                            Cảnh báo, Service Health và
                            Security Center trước khi thay
                            đổi cấu hình vận hành.
                        </Text>
                    </View>
                </AdminSection>
            </AdminScreenContainer>
        </AdminLayout>
    );
}
