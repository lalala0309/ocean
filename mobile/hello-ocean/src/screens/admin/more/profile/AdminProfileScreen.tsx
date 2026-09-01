import {
    useNavigation,
} from "@react-navigation/native";

import type {
    NativeStackNavigationProp,
} from "@react-navigation/native-stack";

import {
    Pressable,
    Text,
    View,
} from "react-native";

import AdminLayout from "../../../../layouts/AdminLayout";

import AdminScreenContainer from "../../../../components/admin/AdminScreenContainer";
import AdminSection from "../../../../components/admin/AdminSection";
import AdminPageHeader from "../../../../components/admin/common/AdminPageHeader";

import AdminProfileHeaderCard from "../../../../components/admin/more/profile/AdminProfileHeaderCard";
import AdminProfileInfoRow from "../../../../components/admin/more/profile/AdminProfileInfoRow";
import AdminProfileSectionCard from "../../../../components/admin/more/profile/AdminProfileSectionCard";

import {
    useAuth,
} from "../../../../hooks/useAuth";

import type {
    AdminStackParamList,
} from "../../../../navigation/types";

type NavigationProp =
    NativeStackNavigationProp<
        AdminStackParamList
    >;

export default function AdminProfileScreen() {
    const navigation =
        useNavigation<NavigationProp>();

    const {
        user,
    } = useAuth();

    const fullName =
        user?.fullName ??
        "Quản trị viên";

    const email =
        user?.email ??
        "Chưa cập nhật";

    const phone =
        user?.phone ??
        "Chưa cập nhật";

    const role =
        user?.role ??
        "ADMIN";

    return (
        <AdminLayout>
            <AdminPageHeader
                title="Hồ sơ quản trị viên"
                subtitle="Thông tin tài khoản Admin"
                onBack={() => {
                    navigation.goBack();
                }}
            />

            <AdminScreenContainer>
                <AdminProfileHeaderCard
                    fullName={fullName}
                    email={email}
                    avatarUrl={user?.avatarUrl}
                    roleLabel="Ocean Admin"
                />

                <View className="mt-5">
                    <AdminSection
                        title="Thông tin cá nhân"
                        description="Thông tin nhận diện của tài khoản quản trị"
                    >
                        <AdminProfileSectionCard>
                            <AdminProfileInfoRow
                                label="Họ và tên"
                                value={
                                    fullName
                                }
                            />

                            <AdminProfileInfoRow
                                label="Email"
                                value={
                                    email
                                }
                                selectable
                            />

                            <AdminProfileInfoRow
                                label="Số điện thoại"
                                value={
                                    phone
                                }
                                selectable
                            />

                            <AdminProfileInfoRow
                                label="Vai trò"
                                value={
                                    String(
                                        role,
                                    )
                                }
                                showDivider={
                                    false
                                }
                            />
                        </AdminProfileSectionCard>
                    </AdminSection>
                </View>

                <AdminSection
                    title="Tài khoản"
                    description="Trạng thái và thông tin quản trị"
                >
                    <AdminProfileSectionCard>
                        <AdminProfileInfoRow
                            label="Trạng thái"
                            value="Đang hoạt động"
                        />

                        <AdminProfileInfoRow
                            label="Loại tài khoản"
                            value="Administrator"
                        />

                        <AdminProfileInfoRow
                            label="Xác thực"
                            value="Đã xác thực"
                            showDivider={
                                false
                            }
                        />
                    </AdminProfileSectionCard>
                </AdminSection>

                <AdminSection
                    title="Chỉnh sửa"
                >
                    <Pressable
                        onPress={() => {
                            navigation.navigate(
                                "AdminProfileEdit",
                            );
                        }}
                        className="items-center justify-center rounded-xl bg-primary px-4 py-3.5 active:opacity-80"
                    >
                        <Text className="text-sm font-semibold text-white">
                            Chỉnh sửa thông tin
                        </Text>
                    </Pressable>
                </AdminSection>
            </AdminScreenContainer>
        </AdminLayout>
    );
}
