import { Ionicons } from "@expo/vector-icons";
import type {
    NativeStackScreenProps,
} from "@react-navigation/native-stack";
import React, {
    useMemo,
    useState,
} from "react";
import {
    ActivityIndicator,
    Alert,
    Image,
    Pressable,
    Text,
    TextInput,
    View,
} from "react-native";
import { Dropdown } from "react-native-element-dropdown";

import { register } from "../../api/AuthApi";
import PublicLayout from "../../layouts/PublicLayout";
import type { PublicStackParamList } from "../../navigation/types";
import { colors } from "../../theme/colors";

type Props = NativeStackScreenProps<
    PublicStackParamList,
    "Register"
>;

type Gender = "Nam" | "Nữ" | "";

type RegisterFormData = {
    fullName: string;
    email: string;
    phone: string;
    dateOfBirth: string;
    gender: Gender;
    password: string;
    confirmPassword: string;
};

const INITIAL_FORM: RegisterFormData = {
    fullName: "",
    email: "",
    phone: "",
    dateOfBirth: "",
    gender: "",
    password: "",
    confirmPassword: "",
};

const genderOptions = [
    {
        label: "Nam",
        value: "Nam",
    },
    {
        label: "Nữ",
        value: "Nữ",
    },
];

export default function RegisterScreen({
    navigation,
}: Props) {
    const [formData, setFormData] =
        useState<RegisterFormData>(INITIAL_FORM);

    const [message, setMessage] = useState("");
    const [isSubmitting, setIsSubmitting] =
        useState(false);

    const [showPassword, setShowPassword] =
        useState(false);

    const [
        showConfirmPassword,
        setShowConfirmPassword,
    ] = useState(false);

    const updateField = <
        K extends keyof RegisterFormData,
    >(
        field: K,
        value: RegisterFormData[K],
    ) => {
        setFormData((current) => ({
            ...current,
            [field]: value,
        }));

        if (message) {
            setMessage("");
        }
    };

    const canSubmit = useMemo(() => {
        return (
            formData.fullName.trim().length > 0 &&
            formData.email.trim().length > 0 &&
            formData.phone.trim().length > 0 &&
            formData.dateOfBirth.trim().length > 0 &&
            formData.gender.length > 0 &&
            formData.password.length > 0 &&
            formData.confirmPassword.length > 0 &&
            !isSubmitting
        );
    }, [formData, isSubmitting]);

    const validateForm = (): string | null => {
        const emailPattern =
            /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

        const phonePattern =
            /^(0|\+84)[0-9]{9,10}$/;

        const datePattern =
            /^\d{4}-\d{2}-\d{2}$/;

        if (!formData.fullName.trim()) {
            return "Vui lòng nhập họ và tên.";
        }

        if (!formData.email.trim()) {
            return "Vui lòng nhập email.";
        }

        if (
            !emailPattern.test(
                formData.email.trim(),
            )
        ) {
            return "Email không đúng định dạng.";
        }

        if (!formData.phone.trim()) {
            return "Vui lòng nhập số điện thoại.";
        }

        if (
            !phonePattern.test(
                formData.phone.trim(),
            )
        ) {
            return "Số điện thoại không hợp lệ.";
        }

        if (!formData.dateOfBirth.trim()) {
            return "Vui lòng nhập ngày sinh.";
        }

        if (
            !datePattern.test(
                formData.dateOfBirth.trim(),
            )
        ) {
            return "Ngày sinh phải có định dạng YYYY-MM-DD.";
        }

        if (!formData.gender) {
            return "Vui lòng chọn giới tính.";
        }

        if (!formData.password) {
            return "Vui lòng nhập mật khẩu.";
        }

        if (formData.password.length < 6) {
            return "Mật khẩu phải có ít nhất 6 ký tự.";
        }

        if (!formData.confirmPassword) {
            return "Vui lòng xác nhận mật khẩu.";
        }

        if (
            formData.password !==
            formData.confirmPassword
        ) {
            return "Mật khẩu xác nhận không khớp.";
        }

        return null;
    };

    const handleSubmit = async () => {
        if (isSubmitting) {
            return;
        }

        const validationMessage =
            validateForm();

        if (validationMessage) {
            setMessage(validationMessage);
            return;
        }

        const dataSend = {
            fullName: formData.fullName.trim(),
            email: formData.email
                .trim()
                .toLowerCase(),
            phone: formData.phone.trim(),
            password: formData.password,
            dateOfBirth:
                formData.dateOfBirth.trim(),
            gender: formData.gender,
        };

        try {
            setIsSubmitting(true);
            setMessage("");

            const result = await register(dataSend);

            const success =
                result === "Register success" ||
                (
                    typeof result === "object" &&
                    result !== null &&
                    "message" in result &&
                    result.message ===
                    "Register success"
                );

            if (success) {
                Alert.alert(
                    "Đăng ký thành công",
                    "Tài khoản của bạn đã được tạo.",
                    [
                        {
                            text: "Đăng nhập",
                            onPress: () =>
                                navigation.replace(
                                    "Login",
                                ),
                        },
                    ],
                );

                return;
            }

            if (typeof result === "string") {
                setMessage(result);
                return;
            }

            if (
                typeof result === "object" &&
                result !== null &&
                "message" in result &&
                typeof result.message ===
                "string"
            ) {
                setMessage(result.message);
                return;
            }

            setMessage(
                "Đăng ký không thành công.",
            );
        } catch (error: any) {
            console.error(
                "Register Error:",
                error,
            );

            const serverData =
                error?.response?.data;

            const serverMessage =
                typeof serverData === "string"
                    ? serverData
                    : serverData?.message;

            setMessage(
                serverMessage ||
                "Không thể kết nối đến máy chủ.",
            );
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <PublicLayout
            navigation={navigation}
            showHeader={false}
            showFooter={false}
            keyboardAvoiding
            contentContainerClassName="flex-grow"
        >
            <View className="flex-1 bg-white px-6 pb-10 pt-12">
                <Pressable
                    hitSlop={10}
                    className="self-start flex-row items-center gap-1 active:opacity-70"
                    onPress={() => {
                        if (navigation.canGoBack()) {
                            navigation.goBack();
                            return;
                        }

                        navigation.navigate("Home");
                    }}
                >
                    <Ionicons
                        name="chevron-back"
                        size={22}
                        color={colors.primary}
                    />

                    <Text className="text-sm font-semibold text-primary">
                        Trang chủ
                    </Text>
                </Pressable>

                <View className="mt-[15px] h-[78px] w-[78px] self-center items-center justify-center">
                    <Image
                        source={require("../../assets/images/logo.png")}
                        className="h-[70px] w-[70px]"
                        resizeMode="contain"
                    />
                </View>

                <Text className="text-center text-[32px] font-black text-text">
                    Đăng ký
                </Text>

                <Text className=" text-center text-sm text-slate-400">
                    Tạo tài khoản để bắt đầu sử dụng Ocean
                </Text>

                <View className="mt-3">
                    {message ? (
                        <View className="mb-2 flex-row items-start gap-2 rounded-2xl border border-red-200 bg-red-50 px-4 py-3">
                            <Ionicons
                                name="alert-circle-outline"
                                size={19}
                                color="#EF4444"
                            />

                            <Text className="flex-1 text-[13px] leading-5 text-red-500">
                                {message}
                            </Text>
                        </View>
                    ) : null}

                    <FormLabel text="Họ và tên" />

                    <InputContainer>
                        <Ionicons
                            name="person-outline"
                            size={18}
                            color="#98A2B3"
                        />

                        <TextInput
                            value={formData.fullName}
                            onChangeText={(value) =>
                                updateField(
                                    "fullName",
                                    value,
                                )
                            }
                            placeholder="Nhập họ tên"
                            placeholderTextColor="#98A2B3"
                            autoCapitalize="words"
                            autoCorrect={false}
                            returnKeyType="next"
                            className="h-full flex-1 text-[14px] text-text"
                        />
                    </InputContainer>

                    <FormLabel
                        text="Email"
                        className="mt-4"
                    />

                    <InputContainer>
                        <Ionicons
                            name="mail-outline"
                            size={18}
                            color="#98A2B3"
                        />

                        <TextInput
                            value={formData.email}
                            onChangeText={(value) =>
                                updateField(
                                    "email",
                                    value,
                                )
                            }
                            placeholder="Nhập email"
                            placeholderTextColor="#98A2B3"
                            keyboardType="email-address"
                            autoCapitalize="none"
                            autoCorrect={false}
                            textContentType="emailAddress"
                            returnKeyType="next"
                            className="h-full flex-1 text-[14px] text-text"
                        />
                    </InputContainer>

                    <View className="mt-4 flex-row gap-3">
                        <View className="flex-1">
                            <FormLabel text="Số điện thoại" />

                            <InputContainer>
                                <Ionicons
                                    name="call-outline"
                                    size={17}
                                    color="#98A2B3"
                                />

                                <TextInput
                                    value={formData.phone}
                                    onChangeText={(value) =>
                                        updateField(
                                            "phone",
                                            value,
                                        )
                                    }
                                    placeholder="SĐT"
                                    placeholderTextColor="#98A2B3"
                                    keyboardType="phone-pad"
                                    autoCorrect={false}
                                    returnKeyType="next"
                                    className="h-full flex-1 text-[14px] text-text"
                                />
                            </InputContainer>
                        </View>

                        <View className="flex-1">
                            <FormLabel text="Ngày sinh" />

                            <InputContainer>
                                <Ionicons
                                    name="calendar-outline"
                                    size={17}
                                    color="#98A2B3"
                                />

                                <TextInput
                                    value={
                                        formData.dateOfBirth
                                    }
                                    onChangeText={(value) =>
                                        updateField(
                                            "dateOfBirth",
                                            value,
                                        )
                                    }
                                    placeholder="YYYY-MM-DD"
                                    placeholderTextColor="#98A2B3"
                                    keyboardType="numbers-and-punctuation"
                                    maxLength={10}
                                    returnKeyType="next"
                                    className="h-full flex-1 text-[13px] text-text"
                                />
                            </InputContainer>
                        </View>
                    </View>

                    <FormLabel
                        text="Giới tính"
                        className="mt-4"
                    />

                    <View className="h-[52px] flex-row items-center rounded-2xl border border-slate-200 bg-white px-[14px]">
                        <Ionicons
                            name="people-outline"
                            size={18}
                            color="#98A2B3"
                        />

                        <Dropdown
                            style={{
                                flex: 1,
                                marginLeft: 10,
                            }}
                            placeholderStyle={{
                                color: "#98A2B3",
                                fontSize: 14,
                            }}
                            selectedTextStyle={{
                                color: "#111827",
                                fontSize: 14,
                            }}
                            data={genderOptions}
                            labelField="label"
                            valueField="value"
                            placeholder="Chọn giới tính"
                            value={formData.gender}
                            onChange={(item) =>
                                updateField(
                                    "gender",
                                    item.value as Gender,
                                )
                            }
                        />
                    </View>

                    <FormLabel
                        text="Mật khẩu"
                        className="mt-4"
                    />

                    <InputContainer>
                        <Ionicons
                            name="lock-closed-outline"
                            size={18}
                            color="#98A2B3"
                        />

                        <TextInput
                            value={formData.password}
                            onChangeText={(value) =>
                                updateField(
                                    "password",
                                    value,
                                )
                            }
                            placeholder="Nhập mật khẩu"
                            placeholderTextColor="#98A2B3"
                            secureTextEntry={
                                !showPassword
                            }
                            autoCapitalize="none"
                            autoCorrect={false}
                            textContentType="newPassword"
                            returnKeyType="next"
                            className="h-full flex-1 text-[14px] text-text"
                        />

                        <Pressable
                            hitSlop={8}
                            className="active:opacity-60"
                            onPress={() =>
                                setShowPassword(
                                    (current) =>
                                        !current,
                                )
                            }
                        >
                            <Ionicons
                                name={
                                    showPassword
                                        ? "eye-off-outline"
                                        : "eye-outline"
                                }
                                size={20}
                                color="#98A2B3"
                            />
                        </Pressable>
                    </InputContainer>

                    <FormLabel
                        text="Xác nhận mật khẩu"
                        className="mt-4"
                    />

                    <InputContainer>
                        <Ionicons
                            name="key-outline"
                            size={18}
                            color="#98A2B3"
                        />

                        <TextInput
                            value={
                                formData.confirmPassword
                            }
                            onChangeText={(value) =>
                                updateField(
                                    "confirmPassword",
                                    value,
                                )
                            }
                            placeholder="Nhập lại mật khẩu"
                            placeholderTextColor="#98A2B3"
                            secureTextEntry={
                                !showConfirmPassword
                            }
                            autoCapitalize="none"
                            autoCorrect={false}
                            textContentType="newPassword"
                            returnKeyType="done"
                            onSubmitEditing={
                                handleSubmit
                            }
                            className="h-full flex-1 text-[14px] text-text"
                        />

                        <Pressable
                            hitSlop={8}
                            className="active:opacity-60"
                            onPress={() =>
                                setShowConfirmPassword(
                                    (current) =>
                                        !current,
                                )
                            }
                        >
                            <Ionicons
                                name={
                                    showConfirmPassword
                                        ? "eye-off-outline"
                                        : "eye-outline"
                                }
                                size={20}
                                color="#98A2B3"
                            />
                        </Pressable>
                    </InputContainer>

                    <Pressable
                        disabled={!canSubmit}
                        className={`mt-6 min-h-[54px] items-center justify-center rounded-2xl ${canSubmit
                            ? "bg-primary active:opacity-80"
                            : "bg-slate-300"
                            }`}
                        onPress={handleSubmit}
                    >
                        {isSubmitting ? (
                            <View className="flex-row items-center gap-2">
                                <ActivityIndicator
                                    size="small"
                                    color={colors.white}
                                />

                                <Text className="text-[15px] font-extrabold text-white">
                                    Đang đăng ký...
                                </Text>
                            </View>
                        ) : (
                            <Text className="text-[15px] font-extrabold text-white">
                                Tạo tài khoản
                            </Text>
                        )}
                    </Pressable>

                    <View className="mt-6 flex-row items-center justify-center gap-1.5">
                        <Text className="text-sm text-text-secondary">
                            Đã có tài khoản?
                        </Text>

                        <Pressable
                            className="active:opacity-70"
                            onPress={() =>
                                navigation.replace(
                                    "Login",
                                )
                            }
                        >
                            <Text className="text-sm font-extrabold text-[#456EFF]">
                                Đăng nhập
                            </Text>
                        </Pressable>
                    </View>
                </View>
            </View>
        </PublicLayout>
    );
}

type FormLabelProps = {
    text: string;
    className?: string;
};

function FormLabel({
    text,
    className = "",
}: FormLabelProps) {
    return (
        <Text
            className={`mb-2 text-[13px] font-bold text-slate-700 ${className}`}
        >
            {text}
        </Text>
    );
}

type InputContainerProps = {
    children: React.ReactNode;
};

function InputContainer({
    children,
}: InputContainerProps) {
    return (
        <View className="h-[52px] flex-row items-center gap-3 rounded-2xl border border-slate-200 bg-white px-[14px]">
            {children}
        </View>
    );
}
