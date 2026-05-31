import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Mail, Lock, ChevronLeft } from "lucide-react";
import logo from "../../assets/images/logo.png";
import wave from "../../assets/images/ocean-wave.png";
import { GoogleOAuthProvider, GoogleLogin } from "@react-oauth/google";
import axios from "axios";


export default function Login() {
  const navigate = useNavigate();

  // Khai báo state lưu giá trị input và thông báo lỗi
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [errorMsg, setErrorMsg] = useState("");

  // Hàm xử lý khi bấm nút Đăng nhập
  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg("");

    try {
      const response = await fetch("http://localhost:8081/api/auth/login", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          email: email,
          password: password,
        }),
      });

      if (!response.ok) {
        setErrorMsg("Email hoặc mật khẩu không đúng!");
        return;
      }

      const data = await response.json();

      localStorage.setItem("token", data.token);
      localStorage.setItem("authId", data.authId);
      localStorage.setItem("fullName", data.fullName);
      localStorage.setItem("email", data.email);
      localStorage.setItem("role", data.role);
      localStorage.setItem("roleName", data.roleName);
      localStorage.setItem("roleDisplay", data.roleDisplay);

      localStorage.setItem("userName",    data.fullName);
      localStorage.setItem("userEmail",   data.email);
      localStorage.setItem("userAvatar",  data.avatarUrl || "");

      if (data.role === "ADMIN") {
        navigate("/admin/dashboard");
      } else if (
        data.role === "SERVICE_PROVIDER_INDIVIDUAL" ||
        data.role === "SERVICE_PROVIDER_ORGANIZATION"
      ) {
        navigate("/provider/dashboard");
      } else {
        navigate("/user");
      }

    } catch (error) {
      setErrorMsg("Không thể kết nối server!");
    }
  };

  const handleGoogleSuccess = async (credentialResponse) => {
    setErrorMsg("");

    const idToken = credentialResponse.credential;

    try {
      const response = await axios.post(
        "http://localhost:8081/api/auth/google",
        { idToken: idToken }
      );

      // Lưu token
      localStorage.setItem("token", response.data.token);
      localStorage.setItem("authId", response.data.authId);
      localStorage.setItem("fullName", response.data.fullName);
      localStorage.setItem("email", response.data.email);
      localStorage.setItem("avatarUrl", response.data.avatarUrl);
      localStorage.setItem("userName", response.data.fullName);
      localStorage.setItem("userEmail", response.data.email);
      localStorage.setItem("userAvatar", response.data.avatarUrl);

      // ← THÊM: lưu role từ DB
      localStorage.setItem("role", response.data.role);
      localStorage.setItem("roleName", response.data.roleName);
      localStorage.setItem("roleDisplay", response.data.roleDisplay);

      // ← ĐỔI: điều hướng theo role từ DB
      const role = response.data.roleName;
      if (role === "ADMIN") navigate("/admin");
      else if (role === "SERVICE_PROVIDER_INDIVIDUAL" ||
        role === "SERVICE_PROVIDER_ORGANIZATION") navigate("/provider");
      else if (role === "STAFF") navigate("/staff");
      else navigate("/user"); // CUSTOMER

    } catch (error) {
      console.error("Google Login Error:", error);
      setErrorMsg("Xác thực tài khoản Google với hệ thống thất bại!");
    }
  };
  const handleGoogleError = () => {
    setErrorMsg("Đăng nhập bằng tài khoản Google thất bại. Vui lòng thử lại!");
  };

  return (

    <GoogleOAuthProvider clientId={import.meta.env.VITE_GOOGLE_CLIENT_ID}>
      <div className="min-h-screen flex">

        {/* LEFT SIDE */}
        <div className="hidden lg:flex w-1/2 bg-[#2F416D] relative px-10 overflow-hidden">

          {/* GLOW */}
          <div className="absolute w-[420px] h-[420px] bg-blue-500/20 rounded-full blur-3xl top-[-120px] left-[-120px]" />

          <div className="absolute w-[360px] h-[360px] bg-cyan-500/20 rounded-full blur-3xl bottom-[-120px] right-[-120px]" />

          {/* OCEAN WAVE */}
          <img
            src={wave}
            alt="Ocean wave"
            className="absolute bottom-[-180px] left-0 w-full h-[70%] object-cover object-bottom opacity-20 pointer-events-none select-none"
          />

          {/* DARK OVERLAY */}
          <div className="absolute inset-0 bg-[#2F416D]/20 pointer-events-none" />

          {/* CONTENT */}
          <div className="absolute z-10 text-white max-w-[500px] w-full left-1/2 top-[31%] -translate-x-1/2 -translate-y-1/2">
            {/* LOGO */}
            <div className="mb-8">
              <img src={logo} alt="Ocean Logo" className="h-[52px] object-contain" />
            </div>

            {/* TITLE */}
            <h1 className="text-[40px] font-bold leading-tight">
              Chào mừng đến với
              <br />

              <span className="text-cyan-400">
                Nền tảng Ocean
              </span>
            </h1>

            {/* DESCRIPTION */}
            <p className="mt-5 text-gray-200 text-[16px] leading-7 max-w-[420px]">
              Giải pháp toàn diện để quản lý dịch vụ,
              đặt chỗ và trải nghiệm
            </p>

            {/* DOTS */}
            <div className="flex gap-2 mt-8">

              <span className="w-10 h-1 bg-cyan-400 rounded-full"></span>

              <span className="w-3 h-1 bg-white/30 rounded-full"></span>

              <span className="w-3 h-1 bg-white/30 rounded-full"></span>

            </div>

          </div>

        </div>

        {/* RIGHT SIDE */}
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
                  <button
                    type="button"
                    className="text-[#456EFF] text-sm hover:underline"
                  >
                    Quên mật khẩu?
                  </button>
                </div>
              </div>

              {/* HIỂN THỊ BÁO LỖI NẾU ĐĂNG NHẬP SAI */}
              {errorMsg && (
                <span className="text-red-500 text-xs font-medium text-center block mt-1">
                  {errorMsg}
                </span>
              )}

              <button type="submit"
                className="
                w-full
                h-[40px]
                rounded-2xl
                bg-gradient-to-r
                from-[#17338B]
                to-[#0F2466]
                text-white
                font-semibold
                shadow-lg
                mt-1
                transition-all
                duration-300
                hover:from-[#2143A4]
                hover:to-[#17338B]
                "
              >
                Đăng nhập
              </button>

              <div className="flex items-center gap-4">
                <div className="flex-1 h-[1px] bg-gray-200" />
                <span className="text-gray-400 text-sm">hoặc</span>
                <div className="flex-1 h-[1px] bg-gray-200" />
              </div>

              <div className="w-full flex justify-center GoogleButtonWrapper">
                <GoogleLogin
                  onSuccess={handleGoogleSuccess} // Hàm xử lý khi đăng nhập thành công
                  onError={handleGoogleError}     // Hàm xử lý khi đăng nhập thất bại
                  theme="outline"
                  size="large"
                  shape="circle"
                  width="350px" // Chiều rộng bằng đúng với form nhập liệu của bạn
                  locale="vi"   // Ép nút hiển thị tiếng Việt chữ "Đăng nhập bằng Google"
                />
              </div>
            </form>

            <div className="mt-4 w-full flex justify-between items-center text-sm">

              <p className="text-gray-500">
                Chưa có tài khoản?
                <Link
                  to="/register"
                  className="ml-2 text-[#456EFF] font-semibold"
                >
                  Đăng ký
                </Link>

              </p>
              <button
                type="button"
                onClick={() => navigate("/")}
                className="
                  flex
                  items-center
                  gap-1
                  text-[#64748B]
                  hover:text-[#17338B]
                  transition
                "
              >

                <ChevronLeft size={16} />

                <span className="text-sm">
                  Quay lại trang chủ
                </span>

              </button>

            </div>

          </div>
        </div>

      </div>
    </GoogleOAuthProvider>
  );
}