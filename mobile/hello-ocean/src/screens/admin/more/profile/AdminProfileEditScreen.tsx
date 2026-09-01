import {
    useEffect,
    useState,
} from "react";

import {
    useNavigation,
} from "@react-navigation/native";

import type {
    NativeStackNavigationProp,
} from "@react-navigation/native-stack";

import * as ImagePicker from "expo-image-picker";

import {
    Alert,
    KeyboardAvoidingView,
    Platform,
    Pressable,
    Text,
    View,
} from "react-native";

import AdminLayout from "../../../../layouts/AdminLayout";

import AdminScreenContainer from "../../../../components/admin/AdminScreenContainer";
import AdminSection from "../../../../components/admin/AdminSection";
import AdminPageHeader from "../../../../components/admin/common/AdminPageHeader";

import AdminProfileAvatarPicker from "../../../../components/admin/more/profile/AdminProfileAvatarPicker";
import AdminProfileField from "../../../../components/admin/more/profile/AdminProfileField";
import AdminProfileReadOnlyRow from "../../../../components/admin/more/profile/AdminProfileReadOnlyRow";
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

type SelectedAvatar = {
    uri: string;
    name: string;
    type: string;
};

export default function AdminProfileEditScreen() {
    const navigation =
        useNavigation<NavigationProp>();

    const {
        user,
    } = useAuth();

    const [
        fullName,
        setFullName,
    ] = useState("");

    const [
        email,
        setEmail,
    ] = useState("");

    const [
        phone,
        setPhone,
    ] = useState("");

    const [
        avatarPreview,
        setAvatarPreview,
    ] =
        useState<string | null>(
            null,
        );

    const [
        selectedAvatar,
        setSelectedAvatar,
    ] =
        useState<SelectedAvatar | null>(
            null,
        );

    const [
        saving,
        setSaving,
    ] =
        useState(false);

    useEffect(() => {
        setFullName(
            user?.fullName ??
            "",
        );

        setEmail(
            user?.email ??
            "",
        );

        setPhone(
            user?.phone ??
            "",
        );

        setAvatarPreview(
            user?.avatarUrl ??
            null,
        );
    }, [
        user,
    ]);

    const handlePickAvatar =
        async () => {
            const permission =
                await ImagePicker.requestMediaLibraryPermissionsAsync();

            if (
                !permission.granted
            ) {
                Alert.alert(
                    "Chưa cấp quyền",
                    "Vui lòng cho phép Ocean truy cập thư viện ảnh.",
                );

                return;
            }

            const result =
                await ImagePicker.launchImageLibraryAsync(
                    {
                        mediaTypes:
                            ["images"],

                        allowsEditing:
                            true,

                        aspect:
                            [
                                1,
                                1,
                            ],

                        quality:
                            0.85,
                    },
                );

            if (
                result.canceled ||
                !result.assets.length
            ) {
                return;
            }

            const asset =
                result.assets[0];

            const fileName =
                asset.fileName ??
                `admin-avatar-${Date.now()}.jpg`;

            const mimeType =
                asset.mimeType ??
                "image/jpeg";

            setAvatarPreview(
                asset.uri,
            );

            setSelectedAvatar(
                {
                    uri:
                        asset.uri,

                    name:
                        fileName,

                    type:
                        mimeType,
                },
            );
        };

    const handleSave =
        async () => {
            if (
                !fullName.trim()
            ) {
                Alert.alert(
                    "Thiếu thông tin",
                    "Vui lòng nhập họ và tên.",
                );

                return;
            }

            if (
                !email.trim()
            ) {
                Alert.alert(
                    "Thiếu thông tin",
                    "Vui lòng nhập email.",
                );

                return;
            }

            try {
                setSaving(
                    true,
                );

                const payload = {
                    fullName:
                        fullName.trim(),

                    email:
                        email.trim(),

                    phone:
                        phone.trim(),
                };

                console.log(
                    "UPDATE ADMIN PROFILE:",
                    payload,
                );

                if (
                    selectedAvatar
                ) {
                    console.log(
                        "NEW ADMIN AVATAR:",
                        selectedAvatar,
                    );
                }

                /*
                 * BƯỚC NỐI API:
                 *
                 * await updateProfile(
                 *     token,
                 *     payload,
                 * );
                 *
                 * if (selectedAvatar) {
                 *     await uploadAvatar(
                 *         token,
                 *         selectedAvatar,
                 *     );
                 * }
                 */

                Alert.alert(
                    "Đã lưu",
                    selectedAvatar
                        ? "Thông tin và ảnh đại diện đã được cập nhật."
                        : "Thông tin quản trị viên đã được cập nhật.",
                    [
                        {
                            text:
                                "OK",

                            onPress:
                                () => {
                                    navigation.goBack();
                                },
                        },
                    ],
                );
            } catch (
            error
            ) {
                console.error(
                    "UPDATE ADMIN PROFILE ERROR:",
                    error,
                );

                Alert.alert(
                    "Không thể cập nhật",
                    "Đã xảy ra lỗi khi lưu thông tin.",
                );
            } finally {
                setSaving(
                    false,
                );
            }
        };

    return (
        <AdminLayout>
            <AdminPageHeader
                title="Chỉnh sửa hồ sơ"
                subtitle="Cập nhật thông tin quản trị viên"
                onBack={() => {
                    navigation.goBack();
                }}
            />

            <KeyboardAvoidingView
                behavior={
                    Platform.OS ===
                        "ios"
                        ? "padding"
                        : undefined
                }
                className="flex-1"
            >
                <AdminScreenContainer>
                    {/* Avatar */}
                    <AdminSection
                        title="Ảnh đại diện"
                        description="Ảnh hiển thị trên tài khoản quản trị viên"
                    >
                        <View className="rounded-2xl border border-border bg-white px-4 py-5">
                            <AdminProfileAvatarPicker
                                avatarUrl={
                                    avatarPreview
                                }
                                disabled={
                                    saving
                                }
                                onPress={() => {
                                    void handlePickAvatar();
                                }}
                            />
                        </View>
                    </AdminSection>

                    {/* Personal */}
                    <AdminSection
                        title="Thông tin cá nhân"
                        description="Thông tin hiển thị trên tài khoản quản trị"
                    >
                        <AdminProfileSectionCard>
                            <AdminProfileField
                                label="Họ và tên"
                                value={
                                    fullName
                                }
                                placeholder="Nhập họ và tên"
                                onChangeText={
                                    setFullName
                                }
                            />

                            <AdminProfileField
                                label="Email"
                                value={
                                    email
                                }
                                placeholder="Nhập email"
                                keyboardType="email-address"
                                autoCapitalize="none"
                                onChangeText={
                                    setEmail
                                }
                            />

                            <AdminProfileField
                                label="Số điện thoại"
                                value={
                                    phone
                                }
                                placeholder="Nhập số điện thoại"
                                keyboardType="phone-pad"
                                showDivider={
                                    false
                                }
                                onChangeText={
                                    setPhone
                                }
                            />
                        </AdminProfileSectionCard>
                    </AdminSection>

                    {/* System */}
                    <AdminSection
                        title="Thông tin hệ thống"
                        description="Các thuộc tính này không chỉnh sửa tại đây"
                    >
                        <AdminProfileSectionCard>
                            <AdminProfileReadOnlyRow
                                label="Vai trò"
                                value={String(
                                    user?.role ??
                                    "ADMIN",
                                )}
                            />

                            <AdminProfileReadOnlyRow
                                label="Trạng thái"
                                value="Đang hoạt động"
                            />

                            <AdminProfileReadOnlyRow
                                label="Loại tài khoản"
                                value="Administrator"
                                showDivider={
                                    false
                                }
                            />
                        </AdminProfileSectionCard>
                    </AdminSection>

                    {/* Save */}
                    <AdminSection
                        title="Lưu thay đổi"
                    >
                        <View className="flex-row gap-3">
                            <Pressable
                                disabled={
                                    saving
                                }
                                onPress={() => {
                                    navigation.goBack();
                                }}
                                className="h-[48px] flex-1 items-center justify-center rounded-xl border border-border bg-white active:bg-cream"
                            >
                                <Text className="text-sm font-medium text-text-secondary">
                                    Hủy
                                </Text>
                            </Pressable>

                            <Pressable
                                disabled={
                                    saving
                                }
                                onPress={() => {
                                    void handleSave();
                                }}
                                className={`h-[48px] flex-[1.4] items-center justify-center rounded-xl ${saving
                                    ? "bg-slate-300"
                                    : "bg-primary active:opacity-80"
                                    }`}
                            >
                                <Text className="text-sm font-semibold text-white">
                                    {saving
                                        ? "Đang lưu..."
                                        : "Lưu thay đổi"}
                                </Text>
                            </Pressable>
                        </View>
                    </AdminSection>
                </AdminScreenContainer>
            </KeyboardAvoidingView>
        </AdminLayout>
    );
}
