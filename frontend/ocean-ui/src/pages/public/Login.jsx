import { GoogleLogin, GoogleOAuthProvider } from "@react-oauth/google";
import { ChevronLeft, Lock, Mail } from "lucide-react";
import { useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { login as loginApi, loginWithGoogle } from "../../api/AuthApi";
import logo from "../../assets/images/logo.png";
import wave from "../../assets/images/ocean-wave.png";
import { useAuth } from "../../context/AuthContext";
export default function Login() {
    const navigate = useNavigate();
    const { login } = useAuth();
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [errorMsg, setErrorMsg] = useState("");
    const [isLoading, setIsLoading] = useState(false);
    // Khóa đồng bộ hai luồng đăng nhập, không phụ thuộc thời điểm React render.
    const loginInFlight = useRef(false);
    const userLocation = useRef(null);

    // Giữ nguyên yêu cầu lấy vị trí và cấu hình độ chính xác hiện tại.
    const getLocationAsync = () => {
        if (userLocation.current) {
            return Promise.resolve(userLocation.current);
        }

        setErrorMsg("Đang xác định vị trí hiện tại...");

        return new Promise((resolve) => {
            if (!navigator.geolocation) {
                setErrorMsg("Trình duyệt không hỗ trợ lấy vị trí!");
                resolve(null);
                return;
            }

            const tryGetLocation = (attempt = 1) => {
                navigator.geolocation.getCurrentPosition(
                    (position) => {
                        const location = {
                            latitude: position.coords.latitude,
                            longitude: position.coords.longitude,
                        };

                        userLocation.current = location;
                        setErrorMsg("");
                        resolve(location);
                    },
                    (error) => {
                        // Không thử lại khi người dùng đã từ chối quyền vị trí.
                        if (error.code !== 1 && attempt < 2) {
                            setTimeout(() => tryGetLocation(attempt + 1), 800);
                            return;
                        }

                        userLocation.current = null;
                        setErrorMsg("Không thể xác định vị trí hiện tại!");
                        resolve(null);
                    },
                    {
                        enableHighAccuracy: true,
                        timeout: 15000,
                        maximumAge: 60000,
                    }
                );
            };

            tryGetLocation();
        });
    };

    // Điều hướng thống nhất cho đăng nhập thường và Google.
    const redirectByRole = (role) => {
        if (role === "ADMIN") {
            navigate("/admin");
        } else if (
            role === "SERVICE_PROVIDER_INDIVIDUAL" ||
            role === "SERVICE_PROVIDER_ORGANIZATION"
        ) {
            navigate("/provider");
        } else if (role === "STAFF") {
            navigate("/staff");
        } else {
            navigate("/user/booking-map");
        }
    };

    // Chia sẻ luồng lấy vị trí, gửi request và cập nhật phiên đăng nhập.
    const executeLogin = async (requestLogin, isGoogle = false) => {
        if (loginInFlight.current) {
            return;
        }

        loginInFlight.current = true;
        setErrorMsg("");
        setIsLoading(true);

        try {
            const location = await getLocationAsync();

            if (!location) {
                return;
            }

            // Giữ dữ liệu vị trí mà các trang hiện tại đang sử dụng.
            // Chỉ ghi một lần trong mỗi lần đăng nhập.
            try {
                localStorage.setItem("userLocation", JSON.stringify(location));
            } catch {
                // Lỗi lưu localStorage không chặn request đăng nhập.
            }

            const data = await requestLogin(location);

            login(data, location);
            redirectByRole(data.roleName);
        } catch (error) {
            const responseData = error.response?.data;
            setErrorMsg(
                responseData?.message ||
                responseData?.error ||
                (typeof responseData === "string" ? responseData : null) ||
                error.message ||
                (isGoogle
                    ? "Xác thực tài khoản Google với hệ thống thất bại!"
                    : "Không thể kết nối server!")
            );
        } finally {
            loginInFlight.current = false;
            setIsLoading(false);
        }
    };

    // Đăng nhập bằng email và mật khẩu.
    const handleSubmit = (event) => {
        event.preventDefault();

        return executeLogin((location) => loginApi({
            email,
            password,
            latitude: location.latitude,
            longitude: location.longitude,
        }));
    };

    // Giữ nguyên Google OAuth và payload idToken.
    const handleGoogleSuccess = (credentialResponse) => {
        return executeLogin((location) => loginWithGoogle({
            idToken: credentialResponse.credential,
            latitude: location.latitude,
            longitude: location.longitude,
        }), true);
    };

    const handleGoogleError = () => {
        if (!loginInFlight.current) {
            setErrorMsg("Đăng nhập bằng tài khoản Google thất bại. Vui lòng thử lại!");
        }
    };

    return (
        <GoogleOAuthProvider clientId={import.meta.env.VITE_GOOGLE_CLIENT_ID}>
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
                                <img src={logo} alt="Ocean Logo" className="h-[52px] object-contain" />
                            ) : null}
                        </div>

                        <h1 className="text-[40px] font-bold leading-tight">
                            Chào mừng đến với
                            <br />
                            <span className="text-cyan-400">Nền tảng Ocean</span>
                        </h1>

                        <p className="mt-5 text-gray-200 text-[16px] leading-7 max-w-[420px]">
                            Giải pháp toàn diện để quản lý dịch vụ, đặt chỗ và trải nghiệm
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
                            Đăng nhập
                        </h2>

                        <p className="text-center text-gray-400 mt-1 mb-4 text-[13px]">
                            Đăng nhập để tiếp tục sử dụng hệ thống
                        </p>

                        <form onSubmit={handleSubmit} className="w-full flex flex-col gap-2">
                            <div>
                                <label className="block text-[13px] font-medium text-gray-700 mb-2">
                                    Email
                                </label>

                                <div className="h-[42px] border border-[#E5E7EB] rounded-2xl flex items-center px-3">
                                    <Mail size={16} strokeWidth={1.8} className="mr-3 text-[#98A2B3]" />
                                    <input
                                        type="email"
                                        required
                                        value={email}
                                        onChange={(e) => setEmail(e.target.value)}
                                        placeholder="Nhập email"
                                        className="flex-1 outline-none text-[14px]"
                                    />
                                </div>
                            </div>

                            <div>
                                <label className="block text-[13px] font-medium text-gray-700 mb-2">
                                    Mật khẩu
                                </label>

                                <div className="h-[42px] border border-[#E5E7EB] rounded-2xl flex items-center px-3">
                                    <Lock size={16} strokeWidth={1.8} className="mr-3 text-[#98A2B3]" />
                                    <input
                                        type="password"
                                        required
                                        value={password}
                                        onChange={(e) => setPassword(e.target.value)}
                                        placeholder="Nhập mật khẩu"
                                        className="flex-1 outline-none text-[14px]"
                                    />
                                </div>

                                <div className="text-right mt-2">
                                    <Link
                                        to="/forgot-password"
                                        className="text-[#456EFF] text-sm hover:underline"
                                    >
                                        Quên mật khẩu?
                                    </Link>
                                </div>
                            </div>

                            <div className="text-[#334155] text-sm text-center py-3 px-4 rounded-2xl border border-[#E5E7EB] bg-[#F8FAFC]">
                                Vị trí sẽ tự động được lấy khi đăng nhập
                            </div>

                            {errorMsg && (
                                <span className="text-yellow-600 text-xs font-medium text-center block mt-1">
                                    {errorMsg}
                                </span>
                            )}

                            <button
                                type="submit"
                                disabled={isLoading}
                                className="
                  w-full h-[40px] rounded-2xl
                  bg-gradient-to-r from-[#17338B] to-[#0F2466]
                  text-white font-semibold shadow-lg mt-1
                  transition-all duration-300
                  hover:from-[#2143A4] hover:to-[#17338B]
                  disabled:opacity-60 disabled:cursor-not-allowed
                "
                            >
                                {isLoading ? "Đang đăng nhập..." : "Đăng nhập"}
                            </button>

                            <div className="flex items-center gap-4">
                                <div className="flex-1 h-[1px] bg-gray-200" />
                                <span className="text-gray-400 text-sm">hoặc</span>
                                <div className="flex-1 h-[1px] bg-gray-200" />
                            </div>

                            <div className="w-full flex justify-center GoogleButtonWrapper">
                                <GoogleLogin
                                    onSuccess={handleGoogleSuccess}
                                    onError={handleGoogleError}
                                    theme="outline"
                                    size="large"
                                    shape="circle"
                                    width="350px"
                                    locale="vi"
                                />
                            </div>
                        </form>

                        <div className="mt-4 w-full flex justify-between items-center text-sm">
                            <p className="text-gray-500">
                                Chưa có tài khoản?
                                <Link to="/register" className="ml-2 text-[#456EFF] font-semibold">
                                    Đăng ký
                                </Link>
                            </p>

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
        </GoogleOAuthProvider>
    );
}
