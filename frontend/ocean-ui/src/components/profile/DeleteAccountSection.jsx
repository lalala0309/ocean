
import { useRef, useState } from "react";
import {
    AlertCircle,
    ArrowLeft,
    CheckCircle2,
    Eye,
    EyeOff,
    LoaderCircle,
    LockKeyhole,
    ShieldAlert,
    Trash2,
} from "lucide-react";

import {
    getAccountDeletionEligibility,
    deleteCustomerAccount,
} from "../../api/AuthApi";

const inputClass =
    "w-full rounded-lg border border-[#CBD9E6] bg-white " +
    "px-3 py-2.5 text-[12px] text-[#2F416D] outline-none " +
    "focus:border-[#587C8D] focus:ring-2 focus:ring-[#587C8D]/15";

// =====================================================
// HELPERS
// =====================================================

function getErrorMessage(error, fallback) {
    const data = error?.response?.data;

    if (
        typeof data?.message === "string" &&
        data.message.trim()
    ) {
        return data.message;
    }

    if (
        typeof data?.detail === "string" &&
        data.detail.trim()
    ) {
        return data.detail;
    }

    return fallback;
}

function getBlockerMessage(blocker) {
    if (typeof blocker === "string") {
        return blocker;
    }

    if (!blocker || typeof blocker !== "object") {
        return "Tài khoản còn điều kiện chưa đáp ứng.";
    }

    return (
        blocker.message ||
        blocker.description ||
        blocker.reason ||
        blocker.label ||
        "Tài khoản còn điều kiện chưa đáp ứng."
    );
}

// =====================================================
// DELETE ACCOUNT SECTION
// =====================================================

export default function DeleteAccountSection({ onDeleted }) {
    // intro | checking | blocked | confirm | deleting | success
    const [step, setStep] = useState("intro");

    const [password, setPassword] = useState("");
    const [showPassword, setShowPassword] = useState(false);

    const [blockers, setBlockers] = useState([]);
    const [error, setError] = useState("");
    const [finishing, setFinishing] = useState(false);

    const processingRef = useRef(false);

    const checking = step === "checking";
    const deleting = step === "deleting";
    const loading = checking || deleting;

    // =====================================================
    // RESET
    // =====================================================

    const reset = () => {
        if (processingRef.current) return;

        setPassword("");
        setShowPassword(false);
        setBlockers([]);
        setError("");
        setStep("intro");
    };

    // =====================================================
    // KIỂM TRA ĐIỀU KIỆN XÓA
    // =====================================================

    const handleCheckEligibility = async () => {
        if (processingRef.current) return;

        processingRef.current = true;

        setStep("checking");
        setError("");
        setBlockers([]);
        setPassword("");

        try {
            const result = await getAccountDeletionEligibility();

            if (
                !result ||
                typeof result.eligible !== "boolean" ||
                result.checksComplete === false
            ) {
                throw new Error(
                    "Không thể xác minh đầy đủ điều kiện xóa tài khoản."
                );
            }

            // CHƯA ĐỦ ĐIỀU KIỆN
            if (!result.eligible) {
                const reasons = Array.isArray(result.blockers)
                    ? result.blockers
                    : [];

                setBlockers(reasons);
                setStep("blocked");
                return;
            }

            // ĐỦ ĐIỀU KIỆN
            // Chỉ lúc này mới cho nhập mật khẩu.
            setStep("confirm");

        } catch (err) {
            const status = err?.response?.status;

            if (status === 503) {
                setError(
                    "Hệ thống chưa thể kiểm tra đầy đủ " +
                    "đơn dịch vụ, khiếu nại hoặc thanh toán. " +
                    "Vui lòng thử lại sau."
                );
            } else if (status === 401 || status === 403) {
                setError(
                    "Phiên đăng nhập không hợp lệ hoặc " +
                    "bạn không có quyền thực hiện yêu cầu."
                );
            } else {
                setError(
                    getErrorMessage(
                        err,
                        err?.message ||
                            "Không thể kiểm tra điều kiện xóa tài khoản."
                    )
                );
            }

            setStep("intro");

        } finally {
            processingRef.current = false;
        }
    };

    // =====================================================
    // XÁC NHẬN XÓA TÀI KHOẢN
    // =====================================================

    const handleDeleteAccount = async (event) => {
        event.preventDefault();

        if (processingRef.current || step !== "confirm") {
            return;
        }

        if (!password.trim()) {
            setError("Vui lòng nhập mật khẩu hiện tại.");
            return;
        }

        processingRef.current = true;
        setStep("deleting");
        setError("");

        try {
            await deleteCustomerAccount(password);

            // Chỉ đăng xuất khi backend xác nhận xóa thành công.
            setPassword("");

            if (onDeleted) {
                await onDeleted();
            } else {
                localStorage.removeItem("token");
                localStorage.removeItem("userName");
                localStorage.removeItem("fullName");
                localStorage.removeItem("userEmail");
                localStorage.removeItem("userAvatar");

                window.location.replace("/login");
            }

            return;

        } catch (err) {
            const status = err?.response?.status;

            if (status === 409) {
                // Điều kiện thay đổi trong lúc xóa.
                // Kiểm tra lại để hiển thị các lý do còn vướng.
                try {
                    const latest =
                        await getAccountDeletionEligibility();

                    if (latest?.eligible === false) {
                        setBlockers(
                            Array.isArray(latest.blockers)
                                ? latest.blockers
                                : []
                        );
                        setPassword("");
                        setStep("blocked");
                        return;
                    }
                } catch {
                    // Giữ thông báo lỗi gốc.
                }

                setError(
                    getErrorMessage(
                        err,
                        "Tài khoản không còn đủ điều kiện xóa. " +
                            "Vui lòng kiểm tra lại."
                    )
                );

                setPassword("");
                setStep("intro");
                return;
            }

            if (status === 400 || status === 401) {
                setError(
                    getErrorMessage(
                        err,
                        "Mật khẩu không chính xác. Vui lòng thử lại."
                    )
                );
                setPassword("");
                setStep("confirm");
                return;
            }

            if (status === 503) {
                setError(
                    "Hệ thống chưa thể xác minh điều kiện xóa. " +
                    "Vui lòng thử lại sau."
                );

                setPassword("");
                setStep("intro");
                return;
            }

            setError(
                getErrorMessage(
                    err,
                    "Không thể hoàn tất yêu cầu xóa tài khoản. " +
                        "Vui lòng kiểm tra trạng thái tài khoản."
                )
            );

            setPassword("");
            setStep("intro");

        } finally {
            processingRef.current = false;
        }
    };

    // =====================================================
    // HOÀN TẤT SAU KHI XÓA
    // =====================================================

    const handleFinish = async () => {
        if (finishing) return;

        setFinishing(true);

        try {
            if (onDeleted) {
                await onDeleted();
            } else {
                localStorage.removeItem("token");
                localStorage.removeItem("userName");
                localStorage.removeItem("fullName");
                localStorage.removeItem("userEmail");
                localStorage.removeItem("userAvatar");

                window.location.replace("/login");
            }
        } catch {
            setFinishing(false);
            setError(
                "Tài khoản đã được xóa nhưng chưa thể " +
                "chuyển về trang đăng nhập."
            );
        }
    };

    // =====================================================
    // 1. XÓA TÀI KHOẢN THÀNH CÔNG
    // =====================================================

    if (step === "success") {
        return (
            <div className="py-5 text-center">
                <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-emerald-50">
                    <CheckCircle2
                        size={27}
                        className="text-emerald-600"
                    />
                </div>

                <h3 className="mt-3 text-[14px] font-semibold text-[#2F416D]">
                    Xóa tài khoản thành công
                </h3>

                <p className="mx-auto mt-2 max-w-[440px] text-[12px] leading-6 text-[#587C8D]">
                    Tài khoản Ocean của bạn đã được xóa
                    thành công. Bạn sẽ không thể tiếp tục
                    sử dụng tài khoản này để đăng nhập.
                </p>

                {error && (
                    <p
                        role="alert"
                        className="mx-auto mt-3 max-w-[440px] rounded-lg bg-red-50 p-3 text-[12px] text-red-700"
                    >
                        {error}
                    </p>
                )}

                <button
                    type="button"
                    onClick={handleFinish}
                    disabled={finishing}
                    className="mt-4 inline-flex items-center justify-center gap-2 rounded-lg bg-[#587C8D] px-5 py-2.5 text-[12px] font-semibold text-white transition-colors hover:bg-[#2F416D] disabled:opacity-60"
                >
                    {finishing && (
                        <LoaderCircle
                            size={15}
                            className="animate-spin"
                        />
                    )}
                    Hoàn tất
                </button>
            </div>
        );
    }

    // =====================================================
    // 2. KHÔNG ĐỦ ĐIỀU KIỆN
    // =====================================================

    if (step === "blocked") {
        return (
            <div className="space-y-3">
                <div
                    role="alert"
                    className="rounded-xl border border-amber-200 bg-amber-50 p-4"
                >
                    <div className="flex items-start gap-2.5">
                        <AlertCircle
                            size={19}
                            className="mt-0.5 shrink-0 text-amber-700"
                        />

                        <div className="min-w-0 flex-1">
                            <h3 className="text-[13px] font-semibold text-amber-900">
                                Tài khoản chưa đủ điều kiện xóa
                            </h3>

                            <p className="mt-1 text-[12px] leading-5 text-amber-800">
                                Bạn cần hoàn tất các vấn đề
                                sau trước khi có thể xóa tài khoản:
                            </p>

                            {blockers.length > 0 ? (
                                <ul className="mt-3 list-disc space-y-1.5 pl-4 text-[12px] leading-5 text-amber-900">
                                    {blockers.map((blocker, index) => (
                                        <li key={index}>
                                            {getBlockerMessage(blocker)}

                                            {typeof blocker?.count ===
                                                "number" &&
                                            blocker.count > 0
                                                ? ` (${blocker.count})`
                                                : ""}
                                        </li>
                                    ))}
                                </ul>
                            ) : (
                                <p className="mt-2 text-[12px] leading-5 text-amber-900">
                                    Tài khoản còn điều kiện
                                    chưa đáp ứng. Vui lòng
                                    kiểm tra các đơn dịch vụ,
                                    khiếu nại và hoàn tiền
                                    đang xử lý.
                                </p>
                            )}
                        </div>
                    </div>
                </div>

                <div className="flex justify-end">
                    <button
                        type="button"
                        onClick={reset}
                        className="inline-flex items-center gap-2 rounded-lg border border-[#CBD9E6] bg-white px-4 py-2 text-[12px] font-semibold text-[#587C8D] hover:bg-[#F5EFEB]"
                    >
                        <ArrowLeft size={15} />
                        Quay lại
                    </button>
                </div>
            </div>
        );
    }

    // =====================================================
    // 3. ĐỦ ĐIỀU KIỆN - NHẬP MẬT KHẨU
    // =====================================================

    if (step === "confirm" || step === "deleting") {
        return (
            <form
                onSubmit={handleDeleteAccount}
                className="space-y-3"
            >
                <div className="flex items-start gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50 p-3.5">
                    <CheckCircle2
                        size={19}
                        className="mt-0.5 shrink-0 text-emerald-600"
                    />

                    <div>
                        <h3 className="text-[13px] font-semibold text-emerald-800">
                            Tài khoản đủ điều kiện xóa
                        </h3>

                        <p className="mt-1 text-[12px] leading-5 text-emerald-800">
                            Hệ thống đã kiểm tra các điều kiện.
                            Vui lòng nhập mật khẩu hiện tại
                            để xác nhận xóa tài khoản.
                        </p>
                    </div>
                </div>

                <div>
                    <label
                        htmlFor="delete-account-password"
                        className="mb-1.5 block text-[12px] font-medium text-[#2F416D]"
                    >
                        Mật khẩu hiện tại
                    </label>

                    <div className="relative">
                        <input
                            id="delete-account-password"
                            type={
                                showPassword
                                    ? "text"
                                    : "password"
                            }
                            autoComplete="current-password"
                            placeholder="Nhập mật khẩu hiện tại"
                            value={password}
                            onChange={(event) =>
                                setPassword(event.target.value)
                            }
                            disabled={deleting}
                            className={`${inputClass} pr-10`}
                            required
                        />

                        <button
                            type="button"
                            onClick={() =>
                                setShowPassword((prev) => !prev)
                            }
                            disabled={deleting}
                            aria-label={
                                showPassword
                                    ? "Ẩn mật khẩu"
                                    : "Hiện mật khẩu"
                            }
                            className="absolute inset-y-0 right-3 flex items-center text-[#587C8D] hover:text-[#2F416D]"
                        >
                            {showPassword ? (
                                <EyeOff size={16} />
                            ) : (
                                <Eye size={16} />
                            )}
                        </button>
                    </div>
                </div>

                <div className="flex items-start gap-2 rounded-lg bg-red-50/70 p-3">
                    <ShieldAlert
                        size={16}
                        className="mt-0.5 shrink-0 text-red-600"
                    />

                    <p className="text-[12px] leading-5 text-red-700">
                        Hành động xóa tài khoản không thể
                        tự hoàn tác. Vui lòng cân nhắc
                        trước khi xác nhận.
                    </p>
                </div>

                {error && (
                    <div
                        role="alert"
                        className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-[12px] leading-5 text-red-700"
                    >
                        <AlertCircle
                            size={16}
                            className="shrink-0"
                        />

                        <span>{error}</span>
                    </div>
                )}

                <div className="flex justify-end gap-2 border-t border-[#CBD9E6]/60 pt-3">
                    <button
                        type="button"
                        onClick={reset}
                        disabled={deleting}
                        className="rounded-lg border border-[#CBD9E6] bg-white px-4 py-2.5 text-[12px] font-semibold text-[#587C8D] hover:bg-[#F5EFEB] disabled:opacity-50"
                    >
                        Hủy
                    </button>

                    <button
                        type="submit"
                        disabled={deleting || !password.trim()}
                        className="inline-flex items-center gap-2 rounded-lg bg-red-600 px-4 py-2.5 text-[12px] font-semibold text-white transition-colors hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                        {deleting ? (
                            <LoaderCircle
                                size={15}
                                className="animate-spin"
                            />
                        ) : (
                            <Trash2 size={15} />
                        )}

                        {deleting
                            ? "Đang xóa tài khoản..."
                            : "Xác nhận xóa tài khoản"}
                    </button>
                </div>
            </form>
        );
    }

    // =====================================================
    // 4. MÀN HÌNH BAN ĐẦU - KIỂM TRA ĐIỀU KIỆN
    // =====================================================

    return (
        <div className="space-y-3">
            <div className="flex items-start gap-3 rounded-xl bg-[#F5EFEB]/70 p-3.5">
                <LockKeyhole
                    size={20}
                    className="mt-0.5 shrink-0 text-[#587C8D]"
                />

                <div>
                    <h3 className="text-[13px] font-semibold text-[#2F416D]">
                        Yêu cầu xóa tài khoản
                    </h3>

                    <p className="mt-1 text-[12px] leading-5 text-[#587C8D]">
                        Hệ thống sẽ kiểm tra các đơn dịch vụ,
                        khiếu nại, thanh toán và hoàn tiền
                        trước khi cho phép xóa tài khoản.
                    </p>
                </div>
            </div>

            {error && (
                <div
                    role="alert"
                    className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-[12px] leading-5 text-red-700"
                >
                    <AlertCircle
                        size={16}
                        className="mt-0.5 shrink-0"
                    />
                    <span>{error}</span>
                </div>
            )}

            <div className="flex justify-end">
                <button
                    type="button"
                    onClick={handleCheckEligibility}
                    disabled={loading}
                    className="inline-flex items-center gap-2 rounded-lg bg-red-600 px-4 py-2.5 text-[12px] font-semibold text-white transition-colors hover:bg-red-700 disabled:opacity-50"
                >
                    {checking ? (
                        <LoaderCircle
                            size={15}
                            className="animate-spin"
                        />
                    ) : (
                        <Trash2 size={15} />
                    )}

                    {checking
                        ? "Đang kiểm tra điều kiện..."
                        : "Kiểm tra điều kiện xóa"}
                </button>
            </div>
        </div>
    );
}
