import { Ionicons } from "@expo/vector-icons";
import type {
    NativeStackScreenProps,
} from "@react-navigation/native-stack";
import React, {
    useMemo,
    useState,
} from "react";
import {
    Alert,
    Modal,
    Pressable,
    ScrollView,
    Text,
    TextInput,
    View,
} from "react-native";

import PublicLayout from "../../layouts/PublicLayout";
import type { PublicStackParamList } from "../../navigation/types";

type Props = NativeStackScreenProps<
    PublicStackParamList,
    "ServiceRegistration"
>;

type Step = 1 | 2 | 3;

type ProviderType =
    | "individual"
    | "collective";

type ShopData = {
    fullName: string;
    email: string;
    phone: string;
    dateOfBirth: string;
    gender: string;
    password: string;
    confirmPassword: string;

    providerName: string;
    shopPhone: string;
    providerType: ProviderType;
    serviceCategoryId: string;

    identityNumber: string;
    experienceYears: string;
    experienceDescription: string;
    taxCode: string;

    identityFrontFile: string;
    identityBackFile: string;
    certificateFile: string;
    businessLicenseFile: string;
};

type SelectOption = {
    label: string;
    value: string;
};

const serviceCategories: SelectOption[] = [
    {
        label: "Dọn dẹp nhà cửa",
        value: "1",
    },
    {
        label: "Sửa chữa điện nước",
        value: "2",
    },
    {
        label: "Chăm sóc sức khỏe",
        value: "3",
    },
    {
        label: "Giặt ủi",
        value: "4",
    },
    {
        label: "Làm đẹp tại nhà",
        value: "5",
    },
];

const genderOptions: SelectOption[] = [
    {
        label: "Nam",
        value: "Nam",
    },
    {
        label: "Nữ",
        value: "Nữ",
    },
];

const providerTypeOptions: SelectOption[] = [
    {
        label: "Cá nhân tự do",
        value: "individual",
    },
    {
        label: "Cửa tiệm / Công ty / Tổ chức",
        value: "collective",
    },
];

const initialShopData: ShopData = {
    fullName: "",
    email: "",
    phone: "",
    dateOfBirth: "",
    gender: "",
    password: "",
    confirmPassword: "",

    providerName: "",
    shopPhone: "",
    providerType: "individual",
    serviceCategoryId: "",

    identityNumber: "",
    experienceYears: "",
    experienceDescription: "",
    taxCode: "",

    identityFrontFile: "",
    identityBackFile: "",
    certificateFile: "",
    businessLicenseFile: "",
};

export default function ServiceRegistrationScreen({
    navigation,
}: Props) {
    const [currentStep, setCurrentStep] =
        useState<Step>(1);

    const [shopData, setShopData] =
        useState<ShopData>(initialShopData);

    const [message, setMessage] =
        useState("");

    const updateField = <K extends keyof ShopData>(
        field: K,
        value: ShopData[K],
    ) => {
        setShopData((previous) => ({
            ...previous,
            [field]: value,
        }));

        if (message) {
            setMessage("");
        }
    };

    const validateStepOne = () => {
        if (
            !shopData.fullName.trim() ||
            !shopData.email.trim() ||
            !shopData.phone.trim()
        ) {
            setMessage(
                "Vui lòng nhập đầy đủ họ tên, email và số điện thoại.",
            );
            return false;
        }

        if (
            !shopData.dateOfBirth.trim() ||
            !shopData.gender
        ) {
            setMessage(
                "Vui lòng nhập ngày sinh và giới tính.",
            );
            return false;
        }

        if (
            !shopData.password ||
            !shopData.confirmPassword
        ) {
            setMessage(
                "Vui lòng nhập mật khẩu và xác nhận mật khẩu.",
            );
            return false;
        }

        if (
            shopData.password !==
            shopData.confirmPassword
        ) {
            setMessage(
                "Mật khẩu xác nhận không khớp.",
            );
            return false;
        }

        setMessage("");
        return true;
    };

    const validateStepTwo = () => {
        if (
            !shopData.providerName.trim() ||
            !shopData.shopPhone.trim()
        ) {
            setMessage(
                "Vui lòng nhập tên cửa hàng và số điện thoại cơ sở.",
            );
            return false;
        }

        if (!shopData.serviceCategoryId) {
            setMessage(
                "Vui lòng chọn lĩnh vực kinh doanh chính.",
            );
            return false;
        }

        if (!shopData.identityNumber.trim()) {
            setMessage(
                "Vui lòng nhập số CCCD.",
            );
            return false;
        }

        if (
            !shopData.identityFrontFile ||
            !shopData.identityBackFile
        ) {
            setMessage(
                "Vui lòng chọn ảnh CCCD mặt trước và mặt sau.",
            );
            return false;
        }

        if (
            shopData.providerType ===
            "individual"
        ) {
            const experienceYears = Number(
                shopData.experienceYears,
            );

            if (
                shopData.experienceYears === "" ||
                Number.isNaN(experienceYears) ||
                experienceYears < 0
            ) {
                setMessage(
                    "Vui lòng nhập số năm kinh nghiệm hợp lệ.",
                );
                return false;
            }
        }

        if (
            shopData.providerType ===
            "collective"
        ) {
            if (!shopData.taxCode.trim()) {
                setMessage(
                    "Vui lòng nhập mã số thuế.",
                );
                return false;
            }

            if (
                !shopData.businessLicenseFile
            ) {
                setMessage(
                    "Vui lòng chọn giấy chứng nhận đăng ký kinh doanh.",
                );
                return false;
            }
        }

        setMessage("");
        return true;
    };

    const goToStepTwo = () => {
        if (!validateStepOne()) {
            return;
        }

        setCurrentStep(2);
    };

    const handleSubmit = () => {
        if (!validateStepTwo()) {
            return;
        }

        setCurrentStep(3);
    };

    const handleBack = () => {
        if (currentStep === 2) {
            setMessage("");
            setCurrentStep(1);
            return;
        }

        navigation.goBack();
    };

    const handleFinish = () => {
        setShopData(initialShopData);
        setCurrentStep(1);
        navigation.navigate("Login");
    };

    return (
        <PublicLayout
            navigation={navigation}
            showHeader={false}
            showFooter={false}
            keyboardAvoiding
            contentContainerClassName="flex-grow"
        >
            <View className="flex-1 mt-10 bg-slate-50">
                <View className="flex-row items-center px-4 pb-3 pt-3">
                    {currentStep !== 3 ? (
                        <Pressable
                            onPress={handleBack}
                            className="h-10 w-10 items-center justify-center rounded-full bg-white"
                        >
                            <Ionicons
                                name="arrow-back"
                                size={22}
                                color="#111827"
                            />
                        </Pressable>
                    ) : (
                        <View className="h-10 w-10" />
                    )}

                    <Text className="flex-1 text-center text-[17px] font-extrabold text-slate-900">
                        Đăng ký nhà cung cấp
                    </Text>

                    <View className="h-10 w-10" />
                </View>

                <ScrollView
                    keyboardShouldPersistTaps="handled"
                    showsVerticalScrollIndicator={false}
                    contentContainerStyle={{
                        paddingHorizontal: 16,
                        paddingBottom: 40,
                    }}
                >
                    <RegistrationSteps
                        currentStep={currentStep}
                    />

                    {message &&
                        currentStep !== 3 ? (
                        <View className="mt-4 flex-row items-start rounded-2xl border border-red-100 bg-red-50 px-4 py-3">
                            <Ionicons
                                name="alert-circle-outline"
                                size={19}
                                color="#DC2626"
                            />

                            <Text className="ml-2 flex-1 text-[12px] font-medium leading-5 text-red-600">
                                {message}
                            </Text>
                        </View>
                    ) : null}

                    {currentStep === 1 ? (
                        <PersonalInformationStep
                            shopData={shopData}
                            updateField={updateField}
                            onContinue={
                                goToStepTwo
                            }
                        />
                    ) : null}

                    {currentStep === 2 ? (
                        <ProviderInformationStep
                            shopData={shopData}
                            updateField={updateField}
                            onBack={() => {
                                setMessage("");
                                setCurrentStep(1);
                            }}
                            onSubmit={
                                handleSubmit
                            }
                        />
                    ) : null}

                    {currentStep === 3 ? (
                        <SuccessStep
                            onFinish={handleFinish}
                        />
                    ) : null}
                </ScrollView>
            </View>
        </PublicLayout>
    );
}

type RegistrationStepsProps = {
    currentStep: Step;
};

function RegistrationSteps({
    currentStep,
}: RegistrationStepsProps) {
    return (
        <View className="mt-2 rounded-3xl border border-slate-100 bg-white px-3 py-5 shadow-sm">
            <View className="flex-row items-start">
                <StepItem
                    step={1}
                    label="Cá nhân"
                    currentStep={currentStep}
                />

                <StepLine
                    completed={
                        currentStep >= 2
                    }
                />

                <StepItem
                    step={2}
                    label="Cửa hàng"
                    currentStep={currentStep}
                />

                <StepLine
                    completed={
                        currentStep >= 3
                    }
                />

                <StepItem
                    step={3}
                    label="Xét duyệt"
                    currentStep={currentStep}
                />
            </View>
        </View>
    );
}

type StepItemProps = {
    step: Step;
    label: string;
    currentStep: Step;
};

function StepItem({
    step,
    label,
    currentStep,
}: StepItemProps) {
    const completed = currentStep > step;
    const active = currentStep === step;

    return (
        <View className="w-[76px] items-center">
            <View
                className={`h-8 w-8 items-center justify-center rounded-full ${active || completed
                    ? "bg-[#17338B]"
                    : "border border-slate-200 bg-white"
                    }`}
            >
                {completed ? (
                    <Ionicons
                        name="checkmark"
                        size={17}
                        color="#FFFFFF"
                    />
                ) : (
                    <Text
                        className={`text-xs font-extrabold ${active
                            ? "text-white"
                            : "text-slate-400"
                            }`}
                    >
                        {step}
                    </Text>
                )}
            </View>

            <Text
                className={`mt-2 text-center text-[10px] font-bold ${active
                    ? "text-slate-900"
                    : completed
                        ? "text-[#17338B]"
                        : "text-slate-400"
                    }`}
            >
                {label}
            </Text>
        </View>
    );
}

function StepLine({
    completed,
}: {
    completed: boolean;
}) {
    return (
        <View
            className={`mt-[15px] h-[2px] flex-1 ${completed
                ? "bg-[#17338B]"
                : "bg-slate-100"
                }`}
        />
    );
}

type StepProps = {
    shopData: ShopData;
    updateField: <
        K extends keyof ShopData,
    >(
        field: K,
        value: ShopData[K],
    ) => void;
};

type PersonalInformationStepProps =
    StepProps & {
        onContinue: () => void;
    };

function PersonalInformationStep({
    shopData,
    updateField,
    onContinue,
}: PersonalInformationStepProps) {
    return (
        <View className="mt-5 rounded-3xl border border-slate-100 bg-white p-5 shadow-sm">
            <FormHeader
                title="Thông tin cá nhân"
                description="Nhập thông tin chủ sở hữu tài khoản đối tác Ocean."
                icon="person-outline"
            />

            <View className="mt-5 gap-4">
                <FormInput
                    label="Họ và tên chủ sở hữu"
                    value={shopData.fullName}
                    placeholder="Nhập họ và tên"
                    icon="person-outline"
                    required
                    onChangeText={(value) =>
                        updateField(
                            "fullName",
                            value,
                        )
                    }
                />

                <FormInput
                    label="Email liên hệ"
                    value={shopData.email}
                    placeholder="example@email.com"
                    icon="mail-outline"
                    keyboardType="email-address"
                    autoCapitalize="none"
                    required
                    onChangeText={(value) =>
                        updateField(
                            "email",
                            value,
                        )
                    }
                />

                <FormInput
                    label="Số điện thoại cá nhân"
                    value={shopData.phone}
                    placeholder="Nhập số điện thoại"
                    icon="call-outline"
                    keyboardType="phone-pad"
                    required
                    onChangeText={(value) =>
                        updateField(
                            "phone",
                            value,
                        )
                    }
                />

                <FormInput
                    label="Ngày sinh"
                    value={shopData.dateOfBirth}
                    placeholder="DD/MM/YYYY"
                    icon="calendar-outline"
                    keyboardType="numbers-and-punctuation"
                    required
                    onChangeText={(value) =>
                        updateField(
                            "dateOfBirth",
                            value,
                        )
                    }
                />

                <SelectField
                    label="Giới tính"
                    value={shopData.gender}
                    placeholder="Chọn giới tính"
                    options={genderOptions}
                    icon="people-outline"
                    required
                    onChange={(value) =>
                        updateField(
                            "gender",
                            value,
                        )
                    }
                />

                <FormInput
                    label="Mật khẩu"
                    value={shopData.password}
                    placeholder="Nhập mật khẩu"
                    icon="lock-closed-outline"
                    secureTextEntry
                    required
                    onChangeText={(value) =>
                        updateField(
                            "password",
                            value,
                        )
                    }
                />

                <FormInput
                    label="Xác nhận mật khẩu"
                    value={
                        shopData.confirmPassword
                    }
                    placeholder="Nhập lại mật khẩu"
                    icon="shield-checkmark-outline"
                    secureTextEntry
                    required
                    onChangeText={(value) =>
                        updateField(
                            "confirmPassword",
                            value,
                        )
                    }
                />
            </View>

            <PrimaryButton
                title="Tiếp tục"
                icon="arrow-forward"
                onPress={onContinue}
            />
        </View>
    );
}

type ProviderInformationStepProps =
    StepProps & {
        onBack: () => void;
        onSubmit: () => void;
    };

function ProviderInformationStep({
    shopData,
    updateField,
    onBack,
    onSubmit,
}: ProviderInformationStepProps) {
    const isIndividual =
        shopData.providerType ===
        "individual";

    return (
        <View className="mt-5 rounded-3xl border border-slate-100 bg-white p-5 shadow-sm">
            <FormHeader
                title="Thông tin nhà cung cấp"
                description="Nhập thông tin kinh doanh và hồ sơ xác minh để quản trị viên xét duyệt."
                icon="storefront-outline"
            />

            <View className="mt-5 gap-4">
                <FormInput
                    label="Tên thương hiệu / Cửa hàng"
                    value={
                        shopData.providerName
                    }
                    placeholder="Nhập tên cửa hàng"
                    icon="storefront-outline"
                    required
                    onChangeText={(value) =>
                        updateField(
                            "providerName",
                            value,
                        )
                    }
                />

                <FormInput
                    label="Số điện thoại cơ sở"
                    value={shopData.shopPhone}
                    placeholder="Nhập số điện thoại"
                    icon="call-outline"
                    keyboardType="phone-pad"
                    required
                    onChangeText={(value) =>
                        updateField(
                            "shopPhone",
                            value,
                        )
                    }
                />

                <SelectField
                    label="Hình thức tổ chức"
                    value={
                        shopData.providerType
                    }
                    placeholder="Chọn hình thức"
                    options={
                        providerTypeOptions
                    }
                    icon="business-outline"
                    required
                    onChange={(value) => {
                        updateField(
                            "providerType",
                            value as ProviderType,
                        );
                    }}
                />

                <SelectField
                    label="Lĩnh vực kinh doanh chính"
                    value={
                        shopData.serviceCategoryId
                    }
                    placeholder="Chọn lĩnh vực"
                    options={
                        serviceCategories
                    }
                    icon="grid-outline"
                    required
                    onChange={(value) =>
                        updateField(
                            "serviceCategoryId",
                            value,
                        )
                    }
                />

                <FormInput
                    label={
                        isIndividual
                            ? "Số CCCD"
                            : "CCCD người đại diện"
                    }
                    value={
                        shopData.identityNumber
                    }
                    placeholder="Nhập số CCCD"
                    icon="card-outline"
                    keyboardType="number-pad"
                    required
                    onChangeText={(value) =>
                        updateField(
                            "identityNumber",
                            value,
                        )
                    }
                />

                <MockFileField
                    label="Ảnh CCCD mặt trước"
                    value={
                        shopData.identityFrontFile
                    }
                    required
                    onSelect={() =>
                        updateField(
                            "identityFrontFile",
                            "cccd-mat-truoc.jpg",
                        )
                    }
                    onRemove={() =>
                        updateField(
                            "identityFrontFile",
                            "",
                        )
                    }
                />

                <MockFileField
                    label="Ảnh CCCD mặt sau"
                    value={
                        shopData.identityBackFile
                    }
                    required
                    onSelect={() =>
                        updateField(
                            "identityBackFile",
                            "cccd-mat-sau.jpg",
                        )
                    }
                    onRemove={() =>
                        updateField(
                            "identityBackFile",
                            "",
                        )
                    }
                />

                {isIndividual ? (
                    <>
                        <FormInput
                            label="Số năm kinh nghiệm"
                            value={
                                shopData.experienceYears
                            }
                            placeholder="Ví dụ: 3"
                            icon="briefcase-outline"
                            keyboardType="number-pad"
                            required
                            onChangeText={(
                                value,
                            ) =>
                                updateField(
                                    "experienceYears",
                                    value,
                                )
                            }
                        />

                        <FormInput
                            label="Mô tả kinh nghiệm"
                            value={
                                shopData.experienceDescription
                            }
                            placeholder="Mô tả kinh nghiệm làm việc của bạn..."
                            icon="document-text-outline"
                            multiline
                            onChangeText={(
                                value,
                            ) =>
                                updateField(
                                    "experienceDescription",
                                    value,
                                )
                            }
                        />

                        <MockFileField
                            label="Chứng chỉ / Bằng cấp"
                            value={
                                shopData.certificateFile
                            }
                            onSelect={() =>
                                updateField(
                                    "certificateFile",
                                    "chung-chi-nghe.pdf",
                                )
                            }
                            onRemove={() =>
                                updateField(
                                    "certificateFile",
                                    "",
                                )
                            }
                        />
                    </>
                ) : (
                    <>
                        <FormInput
                            label="Mã số thuế"
                            value={
                                shopData.taxCode
                            }
                            placeholder="Nhập mã số thuế"
                            icon="receipt-outline"
                            required
                            onChangeText={(
                                value,
                            ) =>
                                updateField(
                                    "taxCode",
                                    value,
                                )
                            }
                        />

                        <MockFileField
                            label="Giấy đăng ký kinh doanh"
                            value={
                                shopData.businessLicenseFile
                            }
                            required
                            onSelect={() =>
                                updateField(
                                    "businessLicenseFile",
                                    "giay-phep-kinh-doanh.pdf",
                                )
                            }
                            onRemove={() =>
                                updateField(
                                    "businessLicenseFile",
                                    "",
                                )
                            }
                        />
                    </>
                )}
            </View>

            <View className="mt-7 flex-row gap-3 border-t border-slate-100 pt-5">
                <Pressable
                    onPress={onBack}
                    className="h-[50px] flex-1 flex-row items-center justify-center rounded-2xl bg-slate-100 active:opacity-80"
                >
                    <Ionicons
                        name="arrow-back"
                        size={18}
                        color="#475569"
                    />

                    <Text className="ml-2 text-sm font-bold text-slate-600">
                        Quay lại
                    </Text>
                </Pressable>

                <Pressable
                    onPress={onSubmit}
                    className="h-[50px] flex-[1.6] flex-row items-center justify-center rounded-2xl bg-[#17338B] active:opacity-80"
                >
                    <Text className="text-sm font-extrabold text-white">
                        Gửi hồ sơ
                    </Text>

                    <Ionicons
                        name="send-outline"
                        size={17}
                        color="#FFFFFF"
                        style={{
                            marginLeft: 8,
                        }}
                    />
                </Pressable>
            </View>
        </View>
    );
}

function SuccessStep({
    onFinish,
}: {
    onFinish: () => void;
}) {
    return (
        <View className="mt-8 items-center rounded-3xl border border-slate-100 bg-white px-6 py-10 shadow-sm">
            <View className="h-24 w-24 items-center justify-center rounded-full bg-blue-50">
                <View className="h-16 w-16 items-center justify-center rounded-full bg-blue-600">
                    <Ionicons
                        name="checkmark"
                        size={38}
                        color="#FFFFFF"
                    />
                </View>
            </View>

            <Text className="mt-6 text-center text-lg font-black uppercase tracking-wide text-slate-900">
                Gửi hồ sơ thành công
            </Text>

            <Text className="mt-3 text-center text-[13px] leading-6 text-slate-500">
                Hồ sơ đăng ký nhà cung cấp
                của bạn đã được ghi nhận.
                Vui lòng chờ quản trị viên
                xét duyệt. Kết quả sẽ được
                gửi về email đã đăng ký.
            </Text>

            <View className="mt-6 w-full rounded-2xl bg-blue-50 px-4 py-4">
                <View className="flex-row items-start">
                    <Ionicons
                        name="time-outline"
                        size={20}
                        color="#2563EB"
                    />

                    <View className="ml-3 flex-1">
                        <Text className="text-xs font-extrabold text-blue-800">
                            Thời gian xét duyệt dự kiến
                        </Text>

                        <Text className="mt-1 text-xs leading-5 text-blue-600">
                            Từ 1 đến 3 ngày làm việc.
                        </Text>
                    </View>
                </View>
            </View>

            <PrimaryButton
                title="Về trang đăng nhập"
                icon="log-in-outline"
                onPress={onFinish}
            />
        </View>
    );
}

function FormHeader({
    title,
    description,
    icon,
}: {
    title: string;
    description: string;
    icon: React.ComponentProps<
        typeof Ionicons
    >["name"];
}) {
    return (
        <View className="border-b border-slate-100 pb-5">
            <View className="flex-row items-center">
                <View className="h-10 w-10 items-center justify-center rounded-2xl bg-blue-50">
                    <Ionicons
                        name={icon}
                        size={21}
                        color="#17338B"
                    />
                </View>

                <Text className="ml-3 flex-1 text-lg font-extrabold text-slate-900">
                    {title}
                </Text>
            </View>

            <Text className="mt-3 text-[12px] leading-5 text-slate-400">
                {description}
            </Text>
        </View>
    );
}

type FormInputProps = {
    label: string;
    value: string;
    placeholder: string;
    icon: React.ComponentProps<
        typeof Ionicons
    >["name"];
    required?: boolean;
    secureTextEntry?: boolean;
    multiline?: boolean;
    keyboardType?:
    | "default"
    | "email-address"
    | "phone-pad"
    | "number-pad"
    | "numbers-and-punctuation";
    autoCapitalize?:
    | "none"
    | "sentences"
    | "words"
    | "characters";
    onChangeText: (value: string) => void;
};

function FormInput({
    label,
    value,
    placeholder,
    icon,
    required = false,
    secureTextEntry = false,
    multiline = false,
    keyboardType = "default",
    autoCapitalize = "sentences",
    onChangeText,
}: FormInputProps) {
    const [
        passwordVisible,
        setPasswordVisible,
    ] = useState(false);

    const isPassword = secureTextEntry;

    return (
        <View>
            <FieldLabel
                label={label}
                required={required}
            />

            <View
                className={`flex-row rounded-2xl border border-slate-200 bg-slate-50 px-4 ${multiline
                    ? "min-h-[110px] items-start py-3"
                    : "h-[52px] items-center"
                    }`}
            >
                <Ionicons
                    name={icon}
                    size={18}
                    color="#94A3B8"
                    style={{
                        marginTop: multiline
                            ? 2
                            : 0,
                    }}
                />

                <TextInput
                    value={value}
                    onChangeText={onChangeText}
                    placeholder={placeholder}
                    placeholderTextColor="#94A3B8"
                    keyboardType={keyboardType}
                    autoCapitalize={
                        autoCapitalize
                    }
                    secureTextEntry={
                        isPassword &&
                        !passwordVisible
                    }
                    multiline={multiline}
                    textAlignVertical={
                        multiline
                            ? "top"
                            : "center"
                    }
                    className={`ml-3 flex-1 text-[13px] text-slate-800 ${multiline
                        ? "min-h-[80px]"
                        : "h-full"
                        }`}
                />

                {isPassword ? (
                    <Pressable
                        hitSlop={8}
                        onPress={() =>
                            setPasswordVisible(
                                (previous) =>
                                    !previous,
                            )
                        }
                    >
                        <Ionicons
                            name={
                                passwordVisible
                                    ? "eye-off-outline"
                                    : "eye-outline"
                            }
                            size={19}
                            color="#94A3B8"
                        />
                    </Pressable>
                ) : null}
            </View>
        </View>
    );
}

type SelectFieldProps = {
    label: string;
    value: string;
    placeholder: string;
    icon: React.ComponentProps<
        typeof Ionicons
    >["name"];
    options: SelectOption[];
    required?: boolean;
    onChange: (value: string) => void;
};

function SelectField({
    label,
    value,
    placeholder,
    icon,
    options,
    required = false,
    onChange,
}: SelectFieldProps) {
    const [visible, setVisible] =
        useState(false);

    const selectedLabel = useMemo(
        () =>
            options.find(
                (option) =>
                    option.value === value,
            )?.label,
        [options, value],
    );

    return (
        <View>
            <FieldLabel
                label={label}
                required={required}
            />

            <Pressable
                onPress={() =>
                    setVisible(true)
                }
                className="h-[52px] flex-row items-center rounded-2xl border border-slate-200 bg-slate-50 px-4 active:opacity-80"
            >
                <Ionicons
                    name={icon}
                    size={18}
                    color="#94A3B8"
                />

                <Text
                    className={`ml-3 flex-1 text-[13px] ${selectedLabel
                        ? "text-slate-800"
                        : "text-slate-400"
                        }`}
                >
                    {selectedLabel ??
                        placeholder}
                </Text>

                <Ionicons
                    name="chevron-down"
                    size={18}
                    color="#94A3B8"
                />
            </Pressable>

            <Modal
                visible={visible}
                transparent
                animationType="fade"
                onRequestClose={() =>
                    setVisible(false)
                }
            >
                <Pressable
                    onPress={() =>
                        setVisible(false)
                    }
                    className="flex-1 justify-end bg-black/40"
                >
                    <Pressable
                        onPress={() => undefined}
                        className="rounded-t-[28px] bg-white px-5 pb-8 pt-4"
                    >
                        <View className="mx-auto mb-5 h-1 w-12 rounded-full bg-slate-200" />

                        <Text className="mb-3 text-base font-extrabold text-slate-900">
                            {label}
                        </Text>

                        {options.map(
                            (option) => {
                                const selected =
                                    option.value ===
                                    value;

                                return (
                                    <Pressable
                                        key={
                                            option.value
                                        }
                                        onPress={() => {
                                            onChange(
                                                option.value,
                                            );
                                            setVisible(
                                                false,
                                            );
                                        }}
                                        className={`mb-2 h-[52px] flex-row items-center rounded-2xl border px-4 ${selected
                                            ? "border-[#17338B] bg-blue-50"
                                            : "border-slate-100 bg-slate-50"
                                            }`}
                                    >
                                        <Text
                                            className={`flex-1 text-sm font-semibold ${selected
                                                ? "text-[#17338B]"
                                                : "text-slate-700"
                                                }`}
                                        >
                                            {
                                                option.label
                                            }
                                        </Text>

                                        {selected ? (
                                            <Ionicons
                                                name="checkmark-circle"
                                                size={
                                                    20
                                                }
                                                color="#17338B"
                                            />
                                        ) : null}
                                    </Pressable>
                                );
                            },
                        )}
                    </Pressable>
                </Pressable>
            </Modal>
        </View>
    );
}

function MockFileField({
    label,
    value,
    required = false,
    onSelect,
    onRemove,
}: {
    label: string;
    value: string;
    required?: boolean;
    onSelect: () => void;
    onRemove: () => void;
}) {
    const handleSelect = () => {
        Alert.alert(
            "Dữ liệu giả",
            "Chưa kết nối thư viện ảnh. Ứng dụng sẽ gán một tệp mẫu để kiểm tra giao diện.",
            [
                {
                    text: "Hủy",
                    style: "cancel",
                },
                {
                    text: "Chọn tệp mẫu",
                    onPress: onSelect,
                },
            ],
        );
    };

    return (
        <View>
            <FieldLabel
                label={label}
                required={required}
            />

            {value ? (
                <View className="min-h-[58px] flex-row items-center rounded-2xl border border-emerald-100 bg-emerald-50 px-4">
                    <View className="h-9 w-9 items-center justify-center rounded-xl bg-white">
                        <Ionicons
                            name="document-attach-outline"
                            size={20}
                            color="#059669"
                        />
                    </View>

                    <View className="ml-3 flex-1">
                        <Text
                            numberOfLines={1}
                            className="text-xs font-bold text-emerald-700"
                        >
                            {value}
                        </Text>

                        <Text className="mt-0.5 text-[10px] text-emerald-600">
                            Đã chọn tệp
                        </Text>
                    </View>

                    <Pressable
                        hitSlop={8}
                        onPress={onRemove}
                    >
                        <Ionicons
                            name="close-circle"
                            size={21}
                            color="#EF4444"
                        />
                    </Pressable>
                </View>
            ) : (
                <Pressable
                    onPress={handleSelect}
                    className="min-h-[58px] flex-row items-center rounded-2xl border border-dashed border-slate-300 bg-slate-50 px-4 active:opacity-75"
                >
                    <View className="h-9 w-9 items-center justify-center rounded-xl bg-white">
                        <Ionicons
                            name="cloud-upload-outline"
                            size={20}
                            color="#17338B"
                        />
                    </View>

                    <View className="ml-3 flex-1">
                        <Text className="text-xs font-bold text-slate-700">
                            Chọn ảnh hoặc PDF
                        </Text>

                        <Text className="mt-0.5 text-[10px] text-slate-400">
                            Nhấn để chọn tệp mẫu
                        </Text>
                    </View>

                    <Ionicons
                        name="chevron-forward"
                        size={18}
                        color="#94A3B8"
                    />
                </Pressable>
            )}
        </View>
    );
}

function FieldLabel({
    label,
    required,
}: {
    label: string;
    required: boolean;
}) {
    return (
        <Text className="mb-2 text-[12px] font-semibold text-slate-700">
            {label}
            {required ? (
                <Text className="text-red-500">
                    {" "}
                    *
                </Text>
            ) : null}
        </Text>
    );
}

function PrimaryButton({
    title,
    icon,
    onPress,
}: {
    title: string;
    icon: React.ComponentProps<
        typeof Ionicons
    >["name"];
    onPress: () => void;
}) {
    return (
        <Pressable
            onPress={onPress}
            className="mt-7 h-[52px] flex-row items-center justify-center rounded-2xl bg-[#17338B] active:opacity-80"
        >
            <Text className="text-sm font-extrabold uppercase tracking-wide text-white">
                {title}
            </Text>

            <Ionicons
                name={icon}
                size={18}
                color="#FFFFFF"
                style={{
                    marginLeft: 8,
                }}
            />
        </Pressable>
    );
}
