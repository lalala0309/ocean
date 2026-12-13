import { useEffect, useRef, useState } from "react";
import { Text, View } from "react-native";
import { LockKeyhole, ShieldAlert, Trash2 } from "lucide-react-native";
import { getAccountDeletionEligibility, deleteCustomerAccount, type DeletionEligibility } from "../../api/AuthApi";
import { useAuth } from "../../hooks/useAuth";
import { getAuthSession } from "../../storage/authStorage";
import { PasswordInput } from "./ChangePasswordSection";
import { Button, Notice, TEAL, accountError } from "./ProfileUi";

type Step = "intro" | "checking" | "blocked" | "confirm" | "deleting" | "deleted";
type Blocker = NonNullable<DeletionEligibility["blockers"]>[number];

function blockerMessage(b: Blocker) {
    if (typeof b === "string") return b;
    if (!b || typeof b !== "object") return "Tài khoản còn điều kiện chưa đáp ứng.";
    return (b.message || b.description || b.reason || b.label || "Tài khoản còn điều kiện chưa đáp ứng.") + (typeof b.count === "number" && b.count > 0 ? ` (${b.count})` : "");
}

export default function DeleteAccountSection({ onBusyChange }: {
    onBusyChange?: (busy: boolean) => void;
}) {
    const { accessToken, logout } = useAuth();
    const [step, setStep] = useState<Step>("intro");
    const [password, setPassword] = useState("");
    const [show, setShow] = useState(false);
    const [blockers, setBlockers] = useState<Blocker[]>([]);
    const [error, setError] = useState("");
    const lock = useRef(false);
    const tokenRef = useRef(accessToken);
    tokenRef.current = accessToken;
    const mounted = useRef(true);
    const generation = useRef(0);
    const busy = step === "checking" || step === "deleting";
    const reset = () => {
        if (lock.current) return;
        setStep("intro");
        setPassword("");
        setShow(false);
        setBlockers([]);
        setError("");
    };
    const setLocked = (value: boolean) => {
        lock.current = value;
        onBusyChange?.(value);
    };

    useEffect(() => {
        mounted.current = true;
        return () => { mounted.current = false; generation.current++; };
    }, []);

    useEffect(() => {
        generation.current++;
        setLocked(false);
        reset();
        // Discard confirmations and credentials when the session changes.
    }, [accessToken]);

    const check = async () => {
        if (lock.current) return;
        const token = accessToken;
        if (!token) { setError("Phiên đăng nhập không hợp lệ."); return; }
        const version = ++generation.current;
        const active = () => mounted.current && tokenRef.current === token && generation.current === version;
        setLocked(true);
        setStep("checking");
        setError("");
        setPassword("");
        setShow(false);
        setBlockers([]);
        try {
            const result = await getAccountDeletionEligibility(token);
            if (!active()) return;
            if (!result.eligible) {
                setBlockers(Array.isArray(result.blockers) ? result.blockers : []);
                setStep("blocked");
            } else setStep("confirm");
        } catch (e: any) {
            if (!active()) return;
            const code = e?.response?.status;
            setError(code === 503 ? "Hệ thống chưa thể kiểm tra đầy đủ đơn dịch vụ, khiếu nại hoặc thanh toán. Vui lòng thử lại sau." : code === 401 || code === 403 ? "Phiên đăng nhập không hợp lệ hoặc bạn không có quyền thực hiện yêu cầu." : accountError(e, "Không thể kiểm tra điều kiện xóa tài khoản."));
            setStep("intro");
        } finally {
            if (active()) setLocked(false);
        }
    };

    const remove = async () => {
        const token = accessToken;
        if (lock.current || step !== "confirm" || !token) return;
        if (!password.trim()) { setError("Vui lòng nhập mật khẩu hiện tại."); return; }
        const version = ++generation.current;
        const active = () => mounted.current && tokenRef.current === token && generation.current === version;
        setLocked(true);
        setStep("deleting");
        setError("");
        try {
            try {
                // Backend rechecks eligibility and password before deletion.
                await deleteCustomerAccount(token, password);
            } catch (e: any) {
                if (!active()) return;
                const code = e?.response?.status;
                setPassword("");
                setShow(false);
                if (code === 409) {
                    try {
                        const latest = await getAccountDeletionEligibility(token);
                        if (!active()) return;
                        if (!latest.eligible) {
                            setBlockers(Array.isArray(latest.blockers) ? latest.blockers : []);
                            setStep("blocked");
                            return;
                        }
                    } catch { /* Keep original error. */ }
                    if (!active()) return;
                    setError(accountError(e, "Tài khoản không còn đủ điều kiện xóa. Vui lòng kiểm tra lại."));
                    setStep("intro");
                    return;
                }
                if (code === 400 || code === 401) {
                    setError(accountError(e, "Mật khẩu không chính xác. Vui lòng thử lại."));
                    setStep("confirm");
                    return;
                }
                setError(code === 503 ? "Hệ thống chưa thể xác minh điều kiện xóa. Vui lòng thử lại sau." : accountError(e, "Không thể hoàn tất yêu cầu xóa tài khoản. Vui lòng kiểm tra trạng thái tài khoản."));
                setStep("intro");
                return;
            }
            if (active()) {
                setPassword("");
                setShow(false);
                setStep("deleted");
            }
            // Only sign out the session for which deletion was confirmed.
            // Also check persisted session in case the screen has unmounted.
            try {
                const session = await getAuthSession();
                if (session?.accessToken === token && tokenRef.current === token) {
                    await logout();
                }
            } catch {
                if (active()) setError("Tài khoản đã được xóa nhưng chưa thể đăng xuất. Vui lòng thử đăng xuất lại.");
            }
        } finally {
            if (active()) setLocked(false);
        }
    };

    const retryLogout = async () => {
        const token = accessToken;
        if (!token || lock.current || step !== "deleted") return;
        const version = ++generation.current;
        const active = () => mounted.current && tokenRef.current === token && generation.current === version;
        setLocked(true);
        try {
            const session = await getAuthSession();
            if (active() && session?.accessToken === token) await logout();
        } catch {
            if (active()) setError("Chưa thể đăng xuất. Vui lòng thử lại.");
        } finally {
            if (active()) setLocked(false);
        }
    };

    return (
        <View className="gap-2.5 rounded-lg border border-[#DCE5F1] bg-[#F8FAFC] p-3">
            {step === "blocked" ? (
                <>
                    <Notice tone="warning">Tài khoản chưa đủ điều kiện xóa. Bạn cần hoàn tất các vấn đề sau trước khi có thể xóa tài khoản.</Notice>
                    <View className="gap-1.5">
                        {blockers.length ? blockers.map((b, i) => (
                            <Text key={i} className="text-[12px] leading-[18px] text-amber-800">• {blockerMessage(b)}</Text>
                        )) : (
                            <Text className="text-[12px] text-amber-800">Vui lòng kiểm tra đơn dịch vụ, khiếu nại và hoàn tiền đang xử lý.</Text>
                        )}
                    </View>
                    <Button secondary label="Quay lại" onPress={reset} />
                </>
            ) : step === "confirm" || step === "deleting" ? (
                <>
                    <Notice tone="success">Tài khoản đủ điều kiện xóa. Vui lòng nhập mật khẩu hiện tại để xác nhận.</Notice>
                    <PasswordInput
                        label="Mật khẩu hiện tại"
                        placeholder="Nhập mật khẩu hiện tại"
                        value={password}
                        onChange={v => { setPassword(v); setError(""); }}
                        visible={show}
                        onToggle={() => setShow(v => !v)}
                        disabled={busy}
                        current
                    />
                    <View className="flex-row items-start gap-2 rounded-md bg-red-50 p-2.5">
                        <ShieldAlert size={17} color="#DC2626" />
                        <Text className="flex-1 text-[12px] leading-[18px] text-red-700">Hành động xóa tài khoản không thể tự hoàn tác.</Text>
                    </View>
                    {!!error && <Notice>{error}</Notice>}
                    <View className="flex-row gap-2">
                        <View className="flex-1">
                            <Button secondary label="Hủy" disabled={busy} onPress={reset} />
                        </View>
                        <View className="flex-[2]">
                            <Button danger icon={Trash2} label={busy ? "Đang xóa..." : "Xác nhận xóa tài khoản"} busy={busy} disabled={!password.trim()} onPress={() => void remove()} />
                        </View>
                    </View>
                </>
            ) : step === "deleted" ? (
                <>
                    <Notice tone="success">Tài khoản đã được xóa thành công.</Notice>
                    {!!error && (
                        <>
                            <Notice>{error}</Notice>
                            <Button label="Đăng xuất lại" onPress={() => void retryLogout()} />
                        </>
                    )}
                </>
            ) : (
                <>
                    <View className="flex-row items-start gap-2 rounded-md bg-[#F5EFEB] p-2.5">
                        <LockKeyhole size={18} color={TEAL} />
                        <View className="flex-1 gap-1">
                            <Text className="text-[13px] font-semibold text-[#2F416D]">Yêu cầu xóa tài khoản</Text>
                            <Text className="text-[12px] leading-[18px] text-[#587C8D]">Hệ thống sẽ kiểm tra các đơn dịch vụ, khiếu nại, thanh toán và hoàn tiền trước khi cho phép xóa tài khoản.</Text>
                        </View>
                    </View>
                    {!!error && <Notice>{error}</Notice>}
                    <Button danger icon={Trash2} label={busy ? "Đang kiểm tra điều kiện..." : "Kiểm tra điều kiện xóa"} busy={busy} onPress={() => void check()} />
                </>
            )}
        </View>
    );
}
