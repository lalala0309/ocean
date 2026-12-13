import { useEffect, useState } from "react";

import { Image, Platform, Pressable, Text, TextInput, View } from "react-native";

import DateTimePicker from "@react-native-community/datetimepicker";

import * as ImagePicker from "expo-image-picker";

import {
    BadgeCheck,
    CalendarDays,
    Check,
    ChevronLeft,
    ChevronRight,
    CreditCard,
    KeyRound,
    Mail,
    ShieldCheck,
    Upload,
} from "lucide-react-native";

import {
    completeOceanPayActivation,
    getOceanPayErrorMessage,
    sendOceanPayOtp,
    verifyOceanPayOtp,
} from "../../api/OceanPayApi";

import type { OceanPickedImage } from "../../api/OceanPayApi";

import { MessageBox, OceanPaySheet, OP_COLORS, PrimaryButton } from "./oceanPayUi";

// Kích hoạt ví OceanPay, 3 bước (giống OceanPayActivationModal của web):
// 1. Gửi và nhập OTP email  2. Họ tên, ngày sinh, số CCCD, ảnh 2 mặt CCCD  3. Tạo PIN 6 số.

const STEPS = [
    { id: 1, label: "Email", Icon: Mail },
    { id: 2, label: "Thông tin", Icon: CreditCard },
    { id: 3, label: "Mã PIN", Icon: KeyRound },
];

const pad = (value: number) => String(value).padStart(2, "0");

// Backend nhận dạng yyyy-MM-dd.
const toIsoDate = (date: Date) =>
    `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;

const toViDate = (iso: string) => {
    const [y, m, d] = iso.split("-");
    return y && m && d ? `${d}/${m}/${y}` : iso;
};

const parseIsoDate = (iso: string) => {
    const date = new Date(`${iso}T00:00:00`);
    return Number.isNaN(date.getTime()) ? new Date(2000, 0, 1) : date;
};

const inputClass =
    "rounded-xl border border-[#D9E6F2] bg-[#F8FAFC] px-4 py-3 text-[13px] font-semibold text-[#2F416D]";

export default function OceanPayActivationModal({
    visible,
    email,
    defaultFullName,
    onClose,
    onActivated,
}: {
    visible: boolean;
    email?: string | null;
    defaultFullName?: string | null;
    onClose: () => void;
    onActivated: () => void | Promise<void>;
}) {
    const [step, setStep] = useState(1);

    const [otp, setOtp] = useState("");
    const [otpSent, setOtpSent] = useState(false);
    const [emailVerified, setEmailVerified] = useState(false);

    const [fullName, setFullName] = useState("");
    const [dateOfBirth, setDateOfBirth] = useState("");
    const [showDatePicker, setShowDatePicker] = useState(false);
    const [identificationNumber, setIdentificationNumber] = useState("");
    const [frontImage, setFrontImage] = useState<OceanPickedImage | null>(null);
    const [backImage, setBackImage] = useState<OceanPickedImage | null>(null);

    const [pin, setPin] = useState("");
    const [confirmPin, setConfirmPin] = useState("");

    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");
    const [successMessage, setSuccessMessage] = useState("");

    useEffect(() => {
        if (!visible) return;

        setStep(1);
        setOtp("");
        setOtpSent(false);
        setEmailVerified(false);
        setFullName(defaultFullName || "");
        setDateOfBirth("");
        setShowDatePicker(false);
        setIdentificationNumber("");
        setFrontImage(null);
        setBackImage(null);
        setPin("");
        setConfirmPin("");
        setLoading(false);
        setError("");
        setSuccessMessage("");
    }, [visible, defaultFullName]);

    const clearMessages = () => {
        setError("");
        setSuccessMessage("");
    };

    const handleSendOtp = async () => {
        try {
            setLoading(true);
            clearMessages();
            await sendOceanPayOtp();
            setOtpSent(true);
            setSuccessMessage("Mã OTP đã được gửi đến email của bạn.");
        } catch (caught) {
            setError(getOceanPayErrorMessage(caught, "Không thể gửi mã OTP."));
        } finally {
            setLoading(false);
        }
    };

    const handleVerifyOtp = async () => {
        if (!/^\d{6}$/.test(otp)) {
            setError("Mã OTP phải gồm đúng 6 chữ số.");
            return;
        }

        try {
            setLoading(true);
            clearMessages();
            await verifyOceanPayOtp(otp);
            setEmailVerified(true);
            setSuccessMessage("Xác minh email thành công.");
        } catch (caught) {
            setEmailVerified(false);
            setError(getOceanPayErrorMessage(caught, "Mã OTP không đúng hoặc đã hết hạn."));
        } finally {
            setLoading(false);
        }
    };

    const pickImage = async (side: "front" | "back") => {
        clearMessages();

        const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();

        if (!permission.granted) {
            setError("Cần quyền truy cập thư viện ảnh để chọn ảnh CCCD.");
            return;
        }

        const result = await ImagePicker.launchImageLibraryAsync({
            mediaTypes: ["images"],
            quality: 0.8,
        });

        if (result.canceled || !result.assets?.[0]) return;

        const asset = result.assets[0];
        const fallbackName = `cccd-${side}.jpg`;

        const picked: OceanPickedImage = {
            uri: asset.uri,
            name: asset.fileName || fallbackName,
            type: asset.mimeType || "image/jpeg",
        };

        if (side === "front") {
            setFrontImage(picked);
        } else {
            setBackImage(picked);
        }
    };

    const validateInformation = () => {
        if (!fullName.trim()) return setError("Vui lòng nhập họ và tên."), false;
        if (!dateOfBirth) return setError("Vui lòng chọn ngày sinh."), false;
        if (!/^\d{12}$/.test(identificationNumber)) return setError("Số CCCD phải gồm đúng 12 chữ số."), false;
        if (!frontImage) return setError("Vui lòng chọn ảnh CCCD mặt trước."), false;
        if (!backImage) return setError("Vui lòng chọn ảnh CCCD mặt sau."), false;
        return true;
    };

    const validatePin = () => {
        if (!/^\d{6}$/.test(pin)) return setError("Mã PIN phải gồm đúng 6 chữ số."), false;
        if (pin !== confirmPin) return setError("Mã PIN xác nhận không khớp."), false;
        return true;
    };

    const handleNext = () => {
        clearMessages();

        if (step === 1) {
            if (!emailVerified) {
                setError("Vui lòng xác minh email trước.");
                return;
            }
            setStep(2);
            return;
        }

        if (step === 2 && validateInformation()) {
            setStep(3);
        }
    };

    const handleBack = () => {
        clearMessages();

        if (step === 1) {
            onClose();
            return;
        }

        setStep((current) => current - 1);
    };

    const handleComplete = async () => {
        clearMessages();

        if (!validatePin() || !frontImage || !backImage) return;

        try {
            setLoading(true);

            await completeOceanPayActivation({
                fullName: fullName.trim(),
                identificationNumber: identificationNumber.trim(),
                dateOfBirth,
                pin,
                confirmPin,
                cccdFront: frontImage,
                cccdBack: backImage,
            });

            await onActivated();
        } catch (caught) {
            setError(getOceanPayErrorMessage(caught, "Không thể kích hoạt OceanPay."));
        } finally {
            setLoading(false);
        }
    };

    return (
        <OceanPaySheet
            visible={visible}
            title="Kích hoạt OceanPay"
            subtitle="Xác minh thông tin và tạo mã PIN để sử dụng đầy đủ các chức năng của ví."
            onClose={loading ? undefined : onClose}
        >
            {/* THANH BƯỚC */}
            <View className="mb-4 flex-row items-center justify-between">
                {STEPS.map(({ id, label, Icon }) => {
                    const active = step === id;
                    const done = step > id;

                    return (
                        <View key={id} className="flex-1 items-center">
                            <View
                                className="h-9 w-9 items-center justify-center rounded-full"
                                style={{
                                    backgroundColor: done ? OP_COLORS.success : active ? OP_COLORS.primary : "#EEF3F6",
                                }}
                            >
                                {done ? (
                                    <Check size={15} color="#FFFFFF" />
                                ) : (
                                    <Icon size={15} color={active ? "#FFFFFF" : OP_COLORS.secondary} />
                                )}
                            </View>

                            <Text
                                className="mt-1 text-[10px] font-bold"
                                style={{ color: active ? OP_COLORS.primary : "#8196A0" }}
                            >
                                {label}
                            </Text>
                        </View>
                    );
                })}
            </View>

            <MessageBox text={error} error />
            <MessageBox text={successMessage} />

            {/* BƯỚC 1: EMAIL */}
            {step === 1 && (
                <View>
                    <StepIntro
                        title="Xác minh email"
                        description="OceanPay sẽ gửi mã OTP đến email của tài khoản đang đăng nhập."
                    />

                    <View className="mb-3 flex-row items-center gap-2 rounded-xl bg-[#F7FAFC] px-4 py-3">
                        <Mail size={15} color={OP_COLORS.secondary} />
                        <Text className="flex-1 text-[12px] font-semibold text-[#2F416D]">
                            {email || "Email tài khoản"}
                        </Text>
                    </View>

                    {!otpSent ? (
                        <PrimaryButton title="Gửi mã OTP" loading={loading} onPress={() => void handleSendOtp()} />
                    ) : (
                        <>
                            <View className="mb-2 flex-row items-center justify-between">
                                <Text className="text-[12px] font-bold text-[#2F416D]">Mã OTP</Text>

                                <Pressable disabled={loading} onPress={() => void handleSendOtp()}>
                                    <Text className="text-[11px] font-bold text-[#587C8D]">Gửi lại</Text>
                                </Pressable>
                            </View>

                            <TextInput
                                value={otp}
                                onChangeText={(text) => setOtp(text.replace(/\D/g, "").slice(0, 6))}
                                keyboardType="number-pad"
                                maxLength={6}
                                placeholder="Nhập 6 số OTP"
                                placeholderTextColor="#A8B8C2"
                                className={`${inputClass} mb-3 text-center tracking-[6px]`}
                            />

                            {!emailVerified ? (
                                <PrimaryButton
                                    title="Xác minh"
                                    loading={loading}
                                    disabled={otp.length !== 6}
                                    onPress={() => void handleVerifyOtp()}
                                />
                            ) : (
                                <View className="flex-row items-center justify-center gap-2 rounded-xl bg-[#ECF8F2] py-3">
                                    <BadgeCheck size={16} color={OP_COLORS.success} />
                                    <Text className="text-[12px] font-bold text-[#047857]">
                                        Email đã được xác minh
                                    </Text>
                                </View>
                            )}
                        </>
                    )}
                </View>
            )}

            {/* BƯỚC 2: THÔNG TIN */}
            {step === 2 && (
                <View>
                    <StepIntro
                        title="Thông tin xác minh"
                        description="Thông tin này được sử dụng để xác định chủ ví OceanPay."
                    />

                    <Label text="Họ và tên" />
                    <TextInput
                        value={fullName}
                        onChangeText={setFullName}
                        placeholder="Nguyễn Văn A"
                        placeholderTextColor="#A8B8C2"
                        className={`${inputClass} mb-3`}
                    />

                    <Label text="Ngày sinh" />
                    <Pressable
                        onPress={() => setShowDatePicker(true)}
                        className="mb-3 flex-row items-center justify-between rounded-xl border border-[#D9E6F2] bg-[#F8FAFC] px-4 py-3"
                    >
                        <Text
                            className="text-[13px] font-semibold"
                            style={{ color: dateOfBirth ? OP_COLORS.primary : "#A8B8C2" }}
                        >
                            {dateOfBirth ? toViDate(dateOfBirth) : "Chọn ngày sinh"}
                        </Text>
                        <CalendarDays size={16} color={OP_COLORS.secondary} />
                    </Pressable>

                    {showDatePicker && (
                        <DateTimePicker
                            value={dateOfBirth ? parseIsoDate(dateOfBirth) : new Date(2000, 0, 1)}
                            mode="date"
                            display={Platform.OS === "ios" ? "spinner" : "default"}
                            maximumDate={new Date()}
                            onChange={(event, date) => {
                                if (Platform.OS === "android") setShowDatePicker(false);
                                if (event.type === "set" && date) setDateOfBirth(toIsoDate(date));
                            }}
                        />
                    )}

                    {showDatePicker && Platform.OS === "ios" && (
                        <Pressable
                            onPress={() => setShowDatePicker(false)}
                            className="mb-3 items-center rounded-xl bg-[#2F416D] py-2"
                        >
                            <Text className="text-[12px] font-bold text-white">Xong</Text>
                        </Pressable>
                    )}

                    <Label text="Số CCCD" />
                    <TextInput
                        value={identificationNumber}
                        onChangeText={(text) => setIdentificationNumber(text.replace(/\D/g, "").slice(0, 12))}
                        keyboardType="number-pad"
                        maxLength={12}
                        placeholder="Nhập 12 số CCCD"
                        placeholderTextColor="#A8B8C2"
                        className={`${inputClass} mb-3`}
                    />

                    <View className="flex-row gap-3">
                        <UploadCard title="CCCD mặt trước" image={frontImage} onPress={() => void pickImage("front")} />
                        <UploadCard title="CCCD mặt sau" image={backImage} onPress={() => void pickImage("back")} />
                    </View>

                    <View className="mt-3 flex-row gap-2 rounded-xl bg-[#F7FAFC] p-3">
                        <ShieldCheck size={15} color={OP_COLORS.secondary} />
                        <Text className="flex-1 text-[10px] leading-4 text-[#587C8D]">
                            Phiên bản hiện tại lưu thông tin và ảnh CCCD phục vụ hồ sơ xác minh. Chưa thực hiện OCR
                            hoặc nhận diện khuôn mặt tự động.
                        </Text>
                    </View>
                </View>
            )}

            {/* BƯỚC 3: PIN */}
            {step === 3 && (
                <View>
                    <StepIntro
                        title="Tạo mã PIN"
                        description="Mã PIN gồm 6 chữ số dùng để bảo vệ các thao tác quan trọng như rút tiền."
                    />

                    <Label text="Mã PIN" />
                    <TextInput
                        value={pin}
                        onChangeText={(text) => setPin(text.replace(/\D/g, "").slice(0, 6))}
                        keyboardType="number-pad"
                        secureTextEntry
                        maxLength={6}
                        placeholder="••••••"
                        placeholderTextColor="#A8B8C2"
                        className={`${inputClass} mb-3 text-center tracking-[8px]`}
                    />

                    <Label text="Xác nhận mã PIN" />
                    <TextInput
                        value={confirmPin}
                        onChangeText={(text) => setConfirmPin(text.replace(/\D/g, "").slice(0, 6))}
                        keyboardType="number-pad"
                        secureTextEntry
                        maxLength={6}
                        placeholder="••••••"
                        placeholderTextColor="#A8B8C2"
                        className={`${inputClass} mb-3 text-center tracking-[8px]`}
                    />

                    <View className="rounded-xl bg-[#F7FAFC] px-3">
                        <SummaryRow label="Họ và tên" value={fullName} />
                        <SummaryRow label="Ngày sinh" value={dateOfBirth ? toViDate(dateOfBirth) : ""} />
                        <SummaryRow label="Số CCCD" value={identificationNumber} />
                    </View>
                </View>
            )}

            {/* NÚT DƯỚI */}
            <View className="mt-5 flex-row gap-3">
                <View className="flex-1">
                    <PrimaryButton
                        title={step === 1 ? "Đóng" : "Quay lại"}
                        variant="outline"
                        disabled={loading}
                        onPress={handleBack}
                        icon={<ChevronLeft size={15} color={OP_COLORS.primary} />}
                    />
                </View>

                <View className="flex-1">
                    {step < 3 ? (
                        <PrimaryButton
                            title="Tiếp tục"
                            disabled={loading || (step === 1 && !emailVerified)}
                            onPress={handleNext}
                            icon={<ChevronRight size={15} color="#FFFFFF" />}
                        />
                    ) : (
                        <PrimaryButton
                            title="Kích hoạt ví"
                            loading={loading}
                            onPress={() => void handleComplete()}
                            icon={<Check size={15} color="#FFFFFF" />}
                        />
                    )}
                </View>
            </View>
        </OceanPaySheet>
    );
}

function StepIntro({ title, description }: { title: string; description: string }) {
    return (
        <View className="mb-4">
            <Text className="text-[15px] font-black text-[#2F416D]">{title}</Text>
            <Text className="mt-1 text-[11px] leading-4 text-[#587C8D]">{description}</Text>
        </View>
    );
}

function Label({ text }: { text: string }) {
    return <Text className="mb-1.5 text-[12px] font-bold text-[#2F416D]">{text}</Text>;
}

function UploadCard({
    title,
    image,
    onPress,
}: {
    title: string;
    image: OceanPickedImage | null;
    onPress: () => void;
}) {
    return (
        <Pressable
            onPress={onPress}
            className="flex-1 items-center overflow-hidden rounded-xl border border-dashed border-[#B8CCDA] bg-[#F8FAFC] p-3"
        >
            {image ? (
                <Image source={{ uri: image.uri }} style={{ width: "100%", height: 80, borderRadius: 8 }} resizeMode="cover" />
            ) : (
                <View className="h-[80px] items-center justify-center">
                    <Upload size={20} color={OP_COLORS.secondary} />
                </View>
            )}

            <Text className="mt-2 text-[11px] font-bold text-[#2F416D]">{title}</Text>
            <Text className="mt-0.5 text-[10px] text-[#8196A0]">
                {image ? "Nhấn để chọn lại" : "Nhấn để chọn ảnh"}
            </Text>
        </Pressable>
    );
}

function SummaryRow({ label, value }: { label: string; value: string }) {
    return (
        <View className="flex-row justify-between border-b border-[#EEF3F6] py-2.5">
            <Text className="text-[11px] text-[#8196A0]">{label}</Text>
            <Text className="text-[12px] font-bold text-[#2F416D]">{value || "--"}</Text>
        </View>
    );
}
