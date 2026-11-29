import { useRef, useState } from "react";
import { Pressable, Text, TextInput, View } from "react-native";
import { Eye, EyeOff, LockKeyhole, ShieldCheck } from "lucide-react-native";
import { changeMyPassword, type PasswordPayload } from "../../api/UserApi";
import { useAuth } from "../../hooks/useAuth";
import { Button, Notice, TEAL, accountError } from "./ProfileUi";

const EMPTY: PasswordPayload = { currentPassword: "", newPassword: "", confirmPassword: "" };
const HIDDEN = { currentPassword: false, newPassword: false, confirmPassword: false };
const FIELDS: { key: keyof PasswordPayload; label: string; placeholder: string }[] = [
    { key: "currentPassword", label: "Mật khẩu hiện tại", placeholder: "Nhập mật khẩu hiện tại" },
    { key: "newPassword", label: "Mật khẩu mới", placeholder: "Nhập mật khẩu mới" },
    { key: "confirmPassword", label: "Xác nhận mật khẩu mới", placeholder: "Nhập lại mật khẩu mới" },
];

export function PasswordInput({ label, placeholder, value, onChange, visible, onToggle, disabled = false, current = false }: {
    label: string;
    placeholder: string;
    value: string;
    onChange: (value: string) => void;
    visible: boolean;
    onToggle: () => void;
    disabled?: boolean;
    current?: boolean;
}) {
    return (
        <View className="gap-1.5">
            <Text className="text-[12px] font-semibold text-[#2F416D]">{label}</Text>
            <View className="min-h-[44px] flex-row items-center rounded-md border border-[#CBD9E6] bg-white px-3">
                <TextInput
                    value={value}
                    onChangeText={onChange}
                    placeholder={placeholder}
                    placeholderTextColor="#94A3B8"
                    secureTextEntry={!visible}
                    autoCapitalize="none"
                    autoCorrect={false}
                    autoComplete={current ? "current-password" : "new-password"}
                    editable={!disabled}
                    className="min-w-0 flex-1 py-2 text-[13px] text-[#2F416D]"
                />
                <Pressable onPress={onToggle} disabled={disabled} hitSlop={8} accessibilityLabel={visible ? "Ẩn mật khẩu" : "Hiện mật khẩu"}>
                    {visible ? <EyeOff size={17} color={TEAL} /> : <Eye size={17} color={TEAL} />}
                </Pressable>
            </View>
        </View>
    );
}

export default function ChangePasswordSection() {
    const { accessToken, logout } = useAuth();
    const [form, setForm] = useState<PasswordPayload>({ ...EMPTY });
    const [visible, setVisible] = useState({ ...HIDDEN });
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");
    const lock = useRef(false);

    const submit = async () => {
        if (lock.current) return;
        setError("");
        setSuccess("");
        if (!accessToken) { setError("Phiên đăng nhập không hợp lệ."); return; }
        const { currentPassword, newPassword, confirmPassword } = form;
        if (![currentPassword, newPassword, confirmPassword].every(p => p.trim())) { setError("Vui lòng nhập đầy đủ thông tin mật khẩu."); return; }
        if (newPassword.length < 8) { setError("Mật khẩu mới phải có ít nhất 8 ký tự."); return; }
        if (newPassword !== confirmPassword) { setError("Xác nhận mật khẩu mới không khớp."); return; }
        if (currentPassword === newPassword) { setError("Mật khẩu mới không được trùng mật khẩu hiện tại."); return; }
        lock.current = true;
        setLoading(true);
        try {
            const response = await changeMyPassword(accessToken, form);
            setForm({ ...EMPTY });
            setVisible({ ...HIDDEN });
            setSuccess(response?.message || "Đổi mật khẩu thành công.");
        } catch (e: any) {
            if (e?.response?.status === 401) { await logout(); return; }
            setError(accountError(e, "Không thể đổi mật khẩu. Vui lòng thử lại."));
        } finally { setLoading(false); lock.current = false; }
    };

    return (
        <View className="gap-3">
            <View className="gap-1.5 rounded-lg bg-[#F5EFEB] p-3">
                <View className="flex-row items-center gap-2"><ShieldCheck size={18} color={TEAL} /><Text className="text-[13px] font-semibold text-[#2F416D]">Bảo mật tài khoản</Text></View>
                <Text className="text-[12px] leading-[19px] text-[#587C8D]">Xác nhận mật khẩu hiện tại trước khi đặt mật khẩu mới. Mật khẩu mới cần có ít nhất 8 ký tự.</Text>
            </View>
            {FIELDS.map(field => (
                <PasswordInput key={field.key} label={field.label} placeholder={field.placeholder} value={form[field.key]} visible={visible[field.key]} disabled={loading} current={field.key === "currentPassword"} onToggle={() => setVisible(p => ({ ...p, [field.key]: !p[field.key] }))} onChange={value => { setForm(p => ({ ...p, [field.key]: value })); setError(""); setSuccess(""); }} />
            ))}
            {!!error && <Notice>{error}</Notice>}
            {!!success && <Notice tone="success">{success}</Notice>}
            <Button label={loading ? "Đang cập nhật..." : "Đổi mật khẩu"} icon={LockKeyhole} busy={loading} onPress={() => void submit()} />
        </View>
    );
}
