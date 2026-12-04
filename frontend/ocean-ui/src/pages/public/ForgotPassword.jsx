import { ChevronLeft, Lock, Mail, ShieldCheck } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
    resetPasswordApi,
    sendOtpApi,
    verifyOtpApi,
} from "../../api/ForgotPasswordApi";
import logo from "../../assets/images/logo.png";
import wave from "../../assets/images/ocean-wave.png";

// Nội dung hướng dẫn cố định, không tạo lại mỗi lần render.
const stepText = {
    1: "Nhập email để nhận mã OTP",
    2: "Nhập mã OTP đã gửi đến email",
    3: "Tạo mật khẩu mới cho tài khoản",
};

export default function ForgotPassword() {
    const navigate = useNavigate();

    const [step, setStep] = useState(1);
    const [email, setEmail] = useState("");
    const [otpCode, setOtpCode] = useState("");
    const [resetToken, setResetToken] = useState("");
    const [newPassword, setNewPassword] = useState("");
    const [confirmPassword, setConfirmPassword] = useState("");

    const [loading, setLoading] = useState(false);
    const [message, setMessage] = useState("");
    const [error, setError] = useState("");

    // Khóa đồng bộ chống submit trùng và quản lý vòng đời trang.
    const inFlight = useRef(false);
    const mounted = useRef(false);
    const redirectTimer = useRef(null);
    const [completed, setCompleted] = useState(false);

    useEffect(() => {
        mounted.current = true;
        return () => {
            mounted.current = false;
            clearTimeout(redirectTimer.current);
        };
    }, []);

    // Chỉ cho phép một thao tác OTP hoặc đặt lại mật khẩu tại một thời điểm.
    const execute = async (action, fallback) => {
        if (inFlight.current || completed) return;
        inFlight.current = true;
        setLoading(true);
        setError("");
        setMessage("");

        try {
            await action();
        } catch (err) {
            if (mounted.current) {
                setError(err.response?.data?.message || fallback);
            }
        } finally {
            inFlight.current = false;
            if (mounted.current) setLoading(false);
        }
    };

    // Gửi OTP và giữ nguyên email đã gửi trong suốt luồng xác thực.
    const handleSendOtp = async (e) => {
        e.preventDefault();
        if (step !== 1) return;
        await execute(async () => {
            const res = await sendOtpApi(email);
            if (!mounted.current) return;
            setMessage(res.message);
            setStep(2);
        }, "Gửi OTP thất bại");
    };

    // Xác thực OTP trước khi chuyển sang bước đặt lại mật khẩu.
    const handleVerifyOtp = async (e) => {
        e.preventDefault();
        if (step !== 2) return;
        await execute(async () => {
            const res = await verifyOtpApi(email, otpCode);
            if (!mounted.current) return;
            setResetToken(res.resetToken);
            setMessage(res.message);
            setStep(3);
        }, "Xác thực OTP thất bại");
    };

    // Không gửi lại reset token sau khi đặt lại mật khẩu thành công.
    const handleResetPassword = async (e) => {
        e.preventDefault();
        if (step !== 3 || inFlight.current || completed) return;
        setError("");
        setMessage("");
        if (newPassword !== confirmPassword) {
            setError("Mật khẩu xác nhận không khớp");
            return;
        }
        await execute(async () => {
            const res = await resetPasswordApi(email, resetToken, newPassword);
            if (!mounted.current) return;
            setCompleted(true);
            setResetToken("");
            setNewPassword("");
            setConfirmPassword("");
            setOtpCode("");
            setMessage(res.message);
            redirectTimer.current = setTimeout(() => {
                if (mounted.current) navigate("/login");
            }, 1200);
        }, "Đặt lại mật khẩu thất bại");
    };

    return (
        <div className="min-h-screen flex">
            <div className="hidden lg:flex w-1/2 bg-[#2F416D] relative px-10 overflow-hidden">
                <div className="absolute w-[420px] h-[420px] bg-blue-500/20 rounded-full blur-3xl top-[-120px] left-[-120px]" />
                <div className="absolute w-[360px] h-[360px] bg-cyan-500/20 rounded-full blur-3xl bottom-[-120px] right-[-120px]" />

                {wave ? (
                    <img
                        src={wave}
                        alt="Ocean wave"
                        className="absolute bottom-[-180px] left-0 w-full h-[70%] object-cover object-bottom opacity-20 pointer-events-none select-none"
                    />
                ) : null}

                <div className="absolute inset-0 bg-[#2F416D]/20 pointer-events-none" />

                <div className="absolute z-10 text-white max-w-[500px] w-full left-1/2 top-[31%] -translate-x-1/2 -translate-y-1/2">
                    <div className="mb-8">
                        {logo ? (
                            <img
                                src={logo}
                                alt="Ocean Logo"
                                className="h-[52px] object-contain"
                            />
                        ) : null}
                    </div>

                    <h1 className="text-[40px] font-bold leading-tight">
                        Khôi phục tài khoản
                        <br />
                        <span className="text-cyan-400">Nền tảng Ocean</span>
                    </h1>

                    <p className="mt-5 text-gray-200 text-[16px] leading-7 max-w-[420px]">
                        Nhận mã OTP qua email và tạo lại mật khẩu mới an toàn.
                    </p>

                    <div className="flex gap-2 mt-8">
                        <span className="w-10 h-1 bg-cyan-400 rounded-full"></span>
                        <span className="w-3 h-1 bg-white/30 rounded-full"></span>
                        <span className="w-3 h-1 bg-white/30 rounded-full"></span>
                    </div>
                </div>
            </div>

            <div className="w-full lg:w-1/2 bg-white flex items-center justify-center px-6 py-8">
                <div className="w-full max-w-[350px] flex flex-col items-center">
                    <h2 className="text-[32px] font-bold text-[#111827] text-center">
                        Quên mật khẩu
                    </h2>

                    <p className="text-center text-gray-400 mt-1 mb-4 text-[13px]">
                        {stepText[step]}
                    </p>

                    <div className="w-full flex gap-2 mb-5">
                        {[1, 2, 3].map((item) => (
                            <span
                                key={item}
                                className={`h-1 flex-1 rounded-full ${step >= item ? "bg-[#17338B]" : "bg-gray-200"
                                    }`}
                            />
                        ))}
                    </div>

                    {message && (
                        <div className="mb-3 w-full rounded-2xl bg-green-50 px-4 py-3 text-center text-xs font-medium text-green-700">
                            {message}
                        </div>
                    )}

                    {error && (
                        <div className="mb-3 w-full rounded-2xl bg-red-50 px-4 py-3 text-center text-xs font-medium text-red-700">
                            {error}
                        </div>
                    )}

                    {step === 1 && (
                        <form onSubmit={handleSendOtp} className="w-full flex flex-col gap-3">
                            <div>
                                <label className="block text-[13px] font-medium text-gray-700 mb-2">
                                    Email
                                </label>

                                <div className="h-[42px] border border-[#E5E7EB] rounded-2xl flex items-center px-3">
                                    <Mail
                                        size={16}
                                        strokeWidth={1.8}
                                        className="mr-3 text-[#98A2B3]"
                                    />
                                    <input
                                        type="email"
                                        required
                                        value={email}
                                        disabled={loading}
                                        onChange={(e) => setEmail(e.target.value)}
                                        placeholder="Nhập email tài khoản"
                                        className="flex-1 outline-none text-[14px]"
                                    />
                                </div>
                            </div>

                            <button
                                type="submit"
                                disabled={loading || completed}
                                className="w-full h-[40px] rounded-2xl bg-gradient-to-r from-[#17338B] to-[#0F2466] text-white font-semibold shadow-lg mt-1 transition-all duration-300 hover:from-[#2143A4] hover:to-[#17338B] disabled:opacity-60 disabled:cursor-not-allowed"
                            >
                                {loading ? "Đang gửi..." : "Gửi mã OTP"}
                            </button>
                        </form>
                    )}

                    {step === 2 && (
                        <form onSubmit={handleVerifyOtp} className="w-full flex flex-col gap-3">
                            <div>
                                <label className="block text-[13px] font-medium text-gray-700 mb-2">
                                    Mã OTP
                                </label>

                                <div className="h-[42px] border border-[#E5E7EB] rounded-2xl flex items-center px-3">
                                    <ShieldCheck
                                        size={16}
                                        strokeWidth={1.8}
                                        className="mr-3 text-[#98A2B3]"
                                    />
                                    <input
                                        type="text"
                                        required
                                        maxLength={6}
                                        value={otpCode}
                                        disabled={loading}
                                        onChange={(e) => setOtpCode(e.target.value)}
                                        placeholder="Nhập mã OTP"
                                        className="flex-1 outline-none text-[14px] tracking-[0.25em]"
                                    />
                                </div>
                            </div>

                            <button
                                type="submit"
                                disabled={loading || completed}
                                className="w-full h-[40px] rounded-2xl bg-gradient-to-r from-[#17338B] to-[#0F2466] text-white font-semibold shadow-lg mt-1 transition-all duration-300 hover:from-[#2143A4] hover:to-[#17338B] disabled:opacity-60 disabled:cursor-not-allowed"
                            >
                                {loading ? "Đang xác thực..." : "Xác thực OTP"}
                            </button>
                        </form>
                    )}

                    {step === 3 && (
                        <form
                            onSubmit={handleResetPassword}
                            className="w-full flex flex-col gap-3"
                        >
                            <div>
                                <label className="block text-[13px] font-medium text-gray-700 mb-2">
                                    Mật khẩu mới
                                </label>

                                <div className="h-[42px] border border-[#E5E7EB] rounded-2xl flex items-center px-3">
                                    <Lock
                                        size={16}
                                        strokeWidth={1.8}
                                        className="mr-3 text-[#98A2B3]"
                                    />
                                    <input
                                        type="password"
                                        required
                                        value={newPassword}
                                        disabled={loading || completed}
                                        onChange={(e) => setNewPassword(e.target.value)}
                                        placeholder="Nhập mật khẩu mới"
                                        className="flex-1 outline-none text-[14px]"
                                    />
                                </div>
                            </div>

                            <div>
                                <label className="block text-[13px] font-medium text-gray-700 mb-2">
                                    Xác nhận mật khẩu
                                </label>

                                <div className="h-[42px] border border-[#E5E7EB] rounded-2xl flex items-center px-3">
                                    <Lock
                                        size={16}
                                        strokeWidth={1.8}
                                        className="mr-3 text-[#98A2B3]"
                                    />
                                    <input
                                        type="password"
                                        required
                                        value={confirmPassword}
                                        disabled={loading || completed}
                                        onChange={(e) => setConfirmPassword(e.target.value)}
                                        placeholder="Nhập lại mật khẩu mới"
                                        className="flex-1 outline-none text-[14px]"
                                    />
                                </div>
                            </div>

                            <button
                                type="submit"
                                disabled={loading || completed}
                                className="w-full h-[40px] rounded-2xl bg-gradient-to-r from-[#17338B] to-[#0F2466] text-white font-semibold shadow-lg mt-1 transition-all duration-300 hover:from-[#2143A4] hover:to-[#17338B] disabled:opacity-60 disabled:cursor-not-allowed"
                            >
                                {loading ? "Đang cập nhật..." : "Đặt lại mật khẩu"}
                            </button>
                        </form>
                    )}

                    <div className="mt-4 w-full flex justify-between items-center text-sm">
                        <button
                            type="button"
                            onClick={() => navigate("/login")}
                            className="text-[#456EFF] font-semibold hover:underline"
                        >
                            Quay lại đăng nhập
                        </button>

                        <button
                            type="button"
                            onClick={() => navigate("/")}
                            className="flex items-center gap-1 text-[#64748B] hover:text-[#17338B] transition"
                        >
                            <ChevronLeft size={16} />
                            <span className="text-sm">Trang chủ</span>
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
}
