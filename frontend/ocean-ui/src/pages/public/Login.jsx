import { Link } from "react-router-dom";
import {User, Mail, Lock, KeyRound} from "lucide-react";
import logo from "../../assets/images/logo.png";
import wave from "../../assets/images/ocean-wave.png";

export default function Login() {
  return (
    <div className="min-h-screen flex">

      {/* LEFT SIDE - DARK */}
      <div className="hidden lg:flex w-1/2 bg-[#2F416D] relative px-12 overflow-hidden">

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
        <div className="absolute z-10 text-white max-w-lg w-full left-1/2 top-[33%] -translate-x-1/2 -translate-y-1/2">
          {/* LOGO */}
          <div className="mb-8">
            <img src={logo} alt="Ocean Logo" className="h-[62px] object-contain" />
          </div>

          {/* TITLE */}
          <h1 className="text-5xl font-bold leading-tight">
            Chào mừng đến với
            <br />

            <span className="text-cyan-400">
              Nền tảng Ocean
            </span>
          </h1>

          {/* DESCRIPTION */}
          <p className="mt-6 text-gray-200 text-lg leading-8 max-w-md">
            Giải pháp toàn diện để quản lý dịch vụ,
            đặt chỗ và trải nghiệm
          </p>

          {/* DOTS */}
          <div className="flex gap-2 mt-10">

            <span className="w-10 h-1 bg-cyan-400 rounded-full"></span>

            <span className="w-3 h-1 bg-white/30 rounded-full"></span>

            <span className="w-3 h-1 bg-white/30 rounded-full"></span>

          </div>

        </div>

      </div>

      {/* RIGHT SIDE */}
      <div className="w-full lg:w-1/2 bg-white flex items-center justify-center px-8 py-20">
        <div className="w-full max-w-[460px] flex flex-col items-center">

          <h2 className="text-[44px] font-bold text-[#111827] text-center">
            Đăng nhập
          </h2>

          <p className="text-center text-gray-400 mt-4 mb-14">
            Đăng nhập để tiếp tục sử dụng hệ thống
          </p>

          <form className="w-full flex flex-col gap-7">
            <div>
              <label className="block text-[15px] font-medium text-gray-700 mb-3">
                Email
              </label>

              <div className="h-[56px] border border-[#E5E7EB] rounded-2xl flex items-center px-5">
                <Mail
                  size={18}
                  strokeWidth={1.8}
                  className="mr-3 text-[#98A2B3]"
                />
                <input
                  type="email"
                  placeholder=" Nhập email"
                  className="flex-1 outline-none text-[15px] placeholder:text-[#B8C0CC]"
                />
              </div>
            </div>

            <div>
              <label className="block text-[15px] font-medium text-gray-700 mb-3">
                Mật khẩu
              </label>

              <div className="h-[56px] border border-[#E5E7EB] rounded-2xl flex items-center px-5">
                <Lock
                  size={18}
                  strokeWidth={1.8}
                  className="mr-3 text-[#98A2B3]"
                />
                <input
                  type="password"
                  placeholder=" Nhập mật khẩu"
                  className="flex-1 outline-none text-[15px] placeholder:text-[#B8C0CC]"
                />
              </div>

              <div className="text-right mt-3">
                <button type="button" className="text-[#456EFF] text-sm hover:underline">
                  Quên mật khẩu?
                </button>
              </div>
            </div>

            <button
              type="submit"
              className="w-full h-[56px] rounded-2xl bg-gradient-to-r from-[#17338B] to-[#0F2466] text-white text-[16px] font-semibold shadow-lg"
            >
              Đăng nhập
            </button>

            <div className="flex items-center gap-5">
              <div className="flex-1 h-[1px] bg-gray-200" />
              <span className="text-gray-400 text-sm">hoặc</span>
              <div className="flex-1 h-[1px] bg-gray-200" />
            </div>

            <button
              type="button"
              className="w-full h-[56px] border border-[#E5E7EB] rounded-2xl flex items-center justify-center gap-3 font-medium text-gray-700"
            >
              <img src="https://www.google.com/favicon.ico" alt="Google" className="w-5 h-5" />
              Đăng nhập với Google
            </button>
          </form>

          <br>
          </br>
          
          <p className="mt-12 text-center text-gray-500">
            Chưa có tài khoản? 
            <Link to="/register" className="ml-2 text-[#456EFF] font-semibold hover:underline">
              Đăng ký
            </Link>
          </p>
        </div>
      </div>

    </div>
  );
}