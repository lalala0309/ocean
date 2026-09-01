import {
    useEffect,
    useState,
} from "react";

import {
    ActivityIndicator,
    Alert,
    ScrollView,
    Text,
    TextInput,
    TouchableOpacity,
    View,
} from "react-native";

import type {
    NativeStackScreenProps,
} from "@react-navigation/native-stack";

import {
    getRefundAccount,
    updateRefundAccount,
} from "../../api/UserApi";

import UserNotificationModal from "../../components/user/UserNotificationModal";

import UserScreenHeader from "../../components/user/header/UserScreenHeader";

import {
    useAuth,
} from "../../hooks/useAuth";

import UserLayout from "../../layouts/UserLayout";

import type {
    UserStackParamList,
} from "../../navigation/types";

// =====================================================
// TYPES
// =====================================================

type Props =
    NativeStackScreenProps<
        UserStackParamList,
        "UserRefunds"
    >;

// =====================================================
// SCREEN
// =====================================================

export default function UserRefundsScreen({
    navigation,
}: Props) {
    const {
        user,
        accessToken,
        logout,
    } = useAuth();

    const authUser =
        user as any;

    // =================================================
    // LOADING
    // =================================================

    const [
        loading,
        setLoading,
    ] =
        useState(true);

    const [
        saving,
        setSaving,
    ] =
        useState(false);

    // =================================================
    // FORM
    // =================================================

    const [
        form,
        setForm,
    ] =
        useState({
            bankCode:
                "",

            accountNumber:
                "",

            accountName:
                "",
        });

    // =================================================
    // NOTIFICATION
    // =================================================

    const [
        notificationVisible,
        setNotificationVisible,
    ] =
        useState(false);

    const notificationSections:
        any[] = [];

    // =================================================
    // INITIAL LOAD
    // =================================================

    useEffect(() => {
        if (
            !accessToken
        ) {
            setLoading(
                false,
            );

            return;
        }

        void loadData();
    }, [
        accessToken,
    ]);

    // =================================================
    // LOAD REFUND ACCOUNT
    // =================================================

    const loadData =
        async () => {
            try {
                if (
                    !accessToken
                ) {
                    return;
                }

                const authId =
                    authUser
                        ?.authId ??
                    authUser
                        ?.id;

                if (
                    !authId
                ) {
                    setLoading(
                        false,
                    );

                    return;
                }

                setLoading(
                    true,
                );

                const data =
                    await getRefundAccount(
                        accessToken,
                        Number(
                            authId,
                        ),
                    );

                if (
                    data
                ) {
                    setForm({
                        bankCode:
                            data
                                ?.bankCode ||
                            "",

                        accountNumber:
                            data
                                ?.accountNumber ||
                            "",

                        accountName:
                            data
                                ?.accountName ||
                            "",
                    });
                }
            } catch (
                error: any
            ) {
                if (
                    error
                        ?.response
                        ?.status ===
                        401 ||
                    error
                        ?.response
                        ?.status ===
                        403
                ) {
                    await logout();

                    return;
                }

                console.log(
                    "LOAD REFUND ERROR:",
                    error
                        ?.response
                        ?.data ||
                        error
                            ?.message,
                );
            } finally {
                setLoading(
                    false,
                );
            }
        };

    // =================================================
    // SAVE
    // =================================================

    const handleSave =
        async () => {
            if (
                !form
                    .bankCode
                    .trim() ||
                !form
                    .accountNumber
                    .trim() ||
                !form
                    .accountName
                    .trim()
            ) {
                Alert.alert(
                    "Thiếu thông tin",
                    "Vui lòng nhập đầy đủ thông tin tài khoản hoàn tiền.",
                );

                return;
            }

            try {
                if (
                    !accessToken
                ) {
                    return;
                }

                setSaving(
                    true,
                );

                await updateRefundAccount(
                    accessToken,
                    {
                        bankCode:
                            form
                                .bankCode
                                .trim(),

                        accountNumber:
                            form
                                .accountNumber
                                .trim(),

                        accountName:
                            form
                                .accountName
                                .trim()
                                .toUpperCase(),
                    },
                );

                Alert.alert(
                    "Thành công",
                    "Đã cập nhật tài khoản hoàn tiền.",
                );
            } catch (
                error: any
            ) {
                if (
                    error
                        ?.response
                        ?.status ===
                        401 ||
                    error
                        ?.response
                        ?.status ===
                        403
                ) {
                    await logout();

                    return;
                }

                Alert.alert(
                    "Lỗi",
                    error
                        ?.response
                        ?.data
                        ?.message ||
                        "Cập nhật thất bại.",
                );
            } finally {
                setSaving(
                    false,
                );
            }
        };

    // =================================================
    // HEADER ACTIONS
    // =================================================

    const handleBack =
        () => {
            navigation.navigate(
                "UserTabs",
                {
                    openProfileDrawer:
                        true,
                },
            );
        };

    const handleFavorite =
        () => {
            navigation.navigate(
                "UserFavorites",
            );
        };

    const handleNotification =
        () => {
            setNotificationVisible(
                true,
            );
        };

    // =================================================
    // RENDER
    // =================================================

    return (
        <UserLayout
            backgroundColor="#F8FAFC"
        >
            <View className="flex-1 bg-[#F8FAFC]">
                {/* ================================= */}
                {/* COMMON HEADER */}
                {/* ================================= */}

                <UserScreenHeader
                    title="Hoàn tiền"
                    onBack={handleBack}
                    onFavoritePress={handleFavorite}
                    onNotificationPress={handleNotification}
                />

                {/* ================================= */}
                {/* CONTENT */}
                {/* ================================= */}

                {loading ? (
                    <View className="flex-1 items-center justify-center">
                        <ActivityIndicator
                            size="large"
                            color="#2F416D"
                        />

                        <Text className="mt-3 text-[11px] text-[#64748B]">
                            Đang tải tài khoản hoàn tiền...
                        </Text>
                    </View>
                ) : (
                    <ScrollView
                        showsVerticalScrollIndicator={
                            false
                        }
                        keyboardShouldPersistTaps="handled"
                        contentContainerStyle={{
                            padding:
                                16,

                            paddingBottom:
                                30,
                        }}
                    >
                        {/* ================================= */}
                        {/* REFUND ACCOUNT CARD */}
                        {/* ================================= */}

                        <View className="rounded-2xl border border-[#E2E8F0] bg-white p-4">
                            <Text className="text-[16px] font-bold text-[#172033]">
                                Tài khoản nhận hoàn tiền
                            </Text>

                            <Text className="mt-1 text-[11px] leading-5 text-[#64748B]">
                                Ocean sử dụng tài khoản này khi hoàn tiền cho đơn thanh toán trực tuyến.
                            </Text>

                            {/* BANK */}

                            <FormInput
                                title="Ngân hàng"
                                value={
                                    form.bankCode
                                }
                                placeholder="Ví dụ: BIDV"
                                autoCapitalize="characters"
                                onChangeText={(
                                    value:
                                        string,
                                ) =>
                                    setForm(
                                        (
                                            current,
                                        ) => ({
                                            ...current,

                                            bankCode:
                                                value.toUpperCase(),
                                        }),
                                    )
                                }
                            />

                            {/* ACCOUNT NUMBER */}

                            <FormInput
                                title="Số tài khoản"
                                value={
                                    form.accountNumber
                                }
                                placeholder="Nhập số tài khoản"
                                keyboardType="numeric"
                                onChangeText={(
                                    value:
                                        string,
                                ) =>
                                    setForm(
                                        (
                                            current,
                                        ) => ({
                                            ...current,

                                            accountNumber:
                                                value,
                                        }),
                                    )
                                }
                            />

                            {/* ACCOUNT NAME */}

                            <FormInput
                                title="Tên chủ tài khoản"
                                value={
                                    form.accountName
                                }
                                placeholder="NGUYEN VAN A"
                                autoCapitalize="characters"
                                onChangeText={(
                                    value:
                                        string,
                                ) =>
                                    setForm(
                                        (
                                            current,
                                        ) => ({
                                            ...current,

                                            accountName:
                                                value.toUpperCase(),
                                        }),
                                    )
                                }
                            />

                            {/* SAVE */}

                            <TouchableOpacity
                                disabled={
                                    saving
                                }
                                onPress={() =>
                                    void handleSave()
                                }
                                activeOpacity={
                                    0.8
                                }
                                className={`mt-5 flex-row items-center justify-center rounded-xl bg-[#2F416D] py-3 ${
                                    saving
                                        ? "opacity-70"
                                        : ""
                                }`}
                            >
                                {saving && (
                                    <ActivityIndicator
                                        size="small"
                                        color="#FFFFFF"
                                    />
                                )}

                                <Text
                                    className={`text-[12px] font-bold text-white ${
                                        saving
                                            ? "ml-2"
                                            : ""
                                    }`}
                                >
                                    {saving
                                        ? "Đang lưu..."
                                        : "Lưu tài khoản"}
                                </Text>
                            </TouchableOpacity>
                        </View>
                    </ScrollView>
                )}

                {/* ================================= */}
                {/* NOTIFICATION MODAL */}
                {/* ================================= */}

                <UserNotificationModal
                    visible={
                        notificationVisible
                    }
                    onClose={() =>
                        setNotificationVisible(
                            false,
                        )
                    }
                    sections={
                        notificationSections
                    }
                />
            </View>
        </UserLayout>
    );
}

// =====================================================
// FORM INPUT
// =====================================================

function FormInput({
    title,
    ...props
}: any) {
    return (
        <View className="mt-4">
            <Text className="mb-2 text-[11px] font-semibold text-[#587C8D]">
                {title}
            </Text>

            <TextInput
                {...props}
                placeholderTextColor="#94A3B8"
                className="h-11 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3 text-[13px] text-[#172033]"
            />
        </View>
    );
}