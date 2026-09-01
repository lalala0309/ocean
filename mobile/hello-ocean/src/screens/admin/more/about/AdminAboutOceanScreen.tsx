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

import AdminAboutBrandCard from "../../../../components/admin/more/about/AdminAboutBrandCard";
import AdminAboutInfoRow from "../../../../components/admin/more/about/AdminAboutInfoRow";

import type {
    AdminStackParamList,
} from "../../../../navigation/types";

type NavigationProp =
    NativeStackNavigationProp<
        AdminStackParamList
    >;

export default function AdminAboutOceanScreen() {
    const navigation =
        useNavigation<NavigationProp>();

    return (
        <AdminLayout>
            <AdminPageHeader
                title="Giới thiệu Ocean"
                subtitle="Thông tin ứng dụng"
                onBack={() => {
                    navigation.goBack();
                }}
            />

            <AdminScreenContainer>
                <AdminAboutBrandCard
                    version="1.0.0"
                />

                <View className="mt-5">
                    <AdminSection
                        title="Ocean"
                    >
                        <View className="rounded-2xl border border-border bg-white p-4">
                            <Text className="text-[11px] leading-5 text-text-secondary">
                                Ocean là nền tảng kết
                                nối người dùng với các
                                nhà cung cấp dịch vụ,
                                hỗ trợ tìm kiếm, đặt
                                dịch vụ, thanh toán,
                                trò chuyện, theo dõi
                                quá trình thực hiện và
                                quản trị vận hành hệ
                                thống.
                            </Text>
                        </View>
                    </AdminSection>
                </View>

                <AdminSection
                    title="Ứng dụng"
                    description="Thông tin bản dựng hiện tại"
                >
                    <View className="overflow-hidden rounded-2xl border border-border bg-white">
                        <AdminAboutInfoRow
                            label="Phiên bản"
                            value="1.0.0"
                        />

                        <AdminAboutInfoRow
                            label="Nền tảng"
                            value="React Native / Expo"
                        />

                        <AdminAboutInfoRow
                            label="Ứng dụng"
                            value="Ocean Admin Mobile"
                        />

                        <AdminAboutInfoRow
                            label="Môi trường"
                            value="Development"
                            showDivider={
                                false
                            }
                        />
                    </View>
                </AdminSection>

                <AdminSection
                    title="Hệ thống"
                    description="Kiến trúc vận hành"
                >
                    <View className="overflow-hidden rounded-2xl border border-border bg-white">
                        <AdminAboutInfoRow
                            label="Kiến trúc"
                            value="Microservices"
                        />

                        <AdminAboutInfoRow
                            label="Gateway"
                            value="API Gateway"
                        />

                        <AdminAboutInfoRow
                            label="Discovery"
                            value="Eureka"
                        />

                        <AdminAboutInfoRow
                            label="Realtime"
                            value="WebSocket / STOMP"
                        />

                        <AdminAboutInfoRow
                            label="Cache"
                            value="Redis"
                            showDivider={
                                false
                            }
                        />
                    </View>
                </AdminSection>

                <AdminSection
                    title="Bản quyền"
                >
                    <View className="rounded-2xl border border-border bg-white p-4">
                        <Text className="text-center text-[10px] leading-5 text-text-secondary">
                            © 2026 Ocean
                        </Text>

                        <Text className="mt-1 text-center text-[10px] text-text-secondary">
                            Ocean Admin Mobile
                        </Text>
                    </View>
                </AdminSection>
            </AdminScreenContainer>
        </AdminLayout>
    );
}
