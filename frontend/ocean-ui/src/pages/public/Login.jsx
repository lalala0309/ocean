import { GoogleLogin, GoogleOAuthProvider } from "@react-oauth/google";
import { ChevronLeft, Lock, Mail } from "lucide-react";
import { useState } from "react";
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
    const [userLocation, setUserLocation] = useState(null);

    const getLocationAsync = () => {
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

                        console.log("Lấy vị trí thành công:", location);

                        setUserLocation(location);
                        try {
                            localStorage.setItem("userLocation", JSON.stringify(location));
                        } catch (e) {
                            console.warn("Không lưu được vị trí vào localStorage", e);
                        }
                        setErrorMsg("");

                        resolve(location);
                    },
                    (error) => {
                        console.log(`Lỗi lấy vị trí lần ${attempt}:`, error.message);

                        if (attempt < 2) {
                            setTimeout(() => {
                                tryGetLocation(attempt + 1);
                            }, 800);
                            return;
                        }

                        setUserLocation(null);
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

    const redirectByRole = (role) => {
        if (role === "ADMIN") {
            navigate("/admin");
        } else if (
            role === "SERVICE_PROVIDER_INDIVIDUAL" ||
            role === "SERVICE_PROVIDER_ORGANIZATION"
        ) {
            console.log("Before navigate provider");
            navigate("/provider");
            console.log("After navigate provider");
        } else if (role === "STAFF") {
            navigate("/staff");
        } else {
            navigate("/user/booking-map");
        }
    };


    const handleSubmit = async (e) => {
        e.preventDefault();
        setErrorMsg("");
        setIsLoading(true);

        try {
            const location = userLocation || (await getLocationAsync());

            if (!location) {
                return;
            }

            try {
                localStorage.setItem("userLocation", JSON.stringify(location));
            } catch (e) {
                console.warn("Không lưu được vị trí vào localStorage", e);
            }

            console.log("Latitude gửi:", location.latitude);
            console.log("Longitude gửi:", location.longitude);
            console.log("Vị trí gửi lên backend:", location);

            const data = await loginApi({
                email,
                password,
                latitude: location.latitude,
                longitude: location.longitude,
            });

            login(data, location);

            if (data.roleName === "ADMIN") {
                navigate("/admin");
            } else if (
                data.roleName === "SERVICE_PROVIDER_INDIVIDUAL" ||
                data.roleName === "SERVICE_PROVIDER_ORGANIZATION"
            ) {
                navigate("/provider");
            } else if (data.roleName === "STAFF") {
                navigate("/staff");
            } else {
                navigate("/user/booking-map");
            }

        } catch (error) {
            console.error("Login Error:", error);
            setErrorMsg(
                error.response?.data?.message ||
                error.response?.data?.error ||
                error.response?.data ||
                error.message ||
                "Không thể kết nối server!"
            );
        } finally {
            setIsLoading(false);
        }
    };

    const handleGoogleSuccess = async (credentialResponse) => {
        setErrorMsg("");
        setIsLoading(true);

        try {
            const location = userLocation || (await getLocationAsync());
            if (!location) {
                return;
            }
            try {
                localStorage.setItem("userLocation", JSON.stringify(location));
            } catch (e) {
                console.warn("Không lưu được vị trí vào localStorage", e);
            }

            const data = await loginWithGoogle({
                idToken: credentialResponse.credential,
                latitude: location.latitude,
                longitude: location.longitude,
            });

            login(data, location);
            redirectByRole(data.roleName || data.roleName);
        } catch (error) {
            console.error("Google Login Error:", error);
            setErrorMsg(error.message || "Xác thực tài khoản Google với hệ thống thất bại!");
        } finally {
            setIsLoading(false);
        }
    };

    const handleGoogleError = () => {
        setErrorMsg("Đăng nhập bằng tài khoản Google thất bại. Vui lòng thử lại!");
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
