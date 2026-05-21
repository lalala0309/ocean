import { Link } from "react-router-dom";
import {User, Mail, Lock, KeyRound} from "lucide-react";
import logo from "../../assets/images/logo.png";
import wave from "../../assets/images/ocean-wave.png";

export default function Register() {
  return (
    <div className="min-h-screen flex">

      {/* LEFT SIDE - FORM */}
      <div className="w-full lg:w-1/2 bg-white flex items-center justify-center px-8 py-20">

        <div className="w-full max-w-[460px] flex flex-col items-center">

          <h2 className="text-[44px] font-bold text-[#111827]">
            Đăng ký
          </h2>

          <p className="text-gray-400 mt-4 mb-14 text-center">
            Tạo tài khoản để bắt đầu sử dụng hệ thống
          </p>

          <form className="w-full flex flex-col gap-7">

            {/* HỌ TÊN */}
            <div>
              <label className="block mb-3 text-[15px] font-medium">
                Họ và tên
              </label>

              <div className="h-[56px] border border-[#E5E7EB] rounded-2xl flex items-center px-5">
                <User
                size={18}
                strokeWidth={1.8}
                className="mr-3 text-[#98A2B3]"
                />

                <input
                  type="text"
                  placeholder=" Nhập họ tên"
                  className="flex-1 outline-none"
                />
              </div>
            </div>

            {/* EMAIL */}
            <div>
              <label className="block mb-3 text-[15px] font-medium">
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
                  className="flex-1 outline-none"
                />
              </div>
            </div>

            {/* PASSWORD */}
            <div>
              <label className="block mb-3 text-[15px] font-medium">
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
                  className="flex-1 outline-none"
                />
              </div>
            </div>

            {/* CONFIRM */}
            <div>
              <label className="block mb-3 text-[15px] font-medium">
                Xác nhận mật khẩu
              </label>

              <div className="h-[56px] border border-[#E5E7EB] rounded-2xl flex items-center px-5">
                <KeyRound
                size={18}
                strokeWidth={1.8}
                className="mr-3 text-[#98A2B3]"
                />

                <input
                  type="password"
                  placeholder=" Nhập lại mật khẩu"
                  className="flex-1 outline-none"
                />
              </div>
            </div>

            <button type="submit" className="w-full h-[56px] rounded-2xl bg-gradient-to-r from-[#17338B] to-[#0F2466] text-white font-semibold shadow-lg">
              Tạo tài khoản
            </button>

            <div className="flex items-center gap-5">
              <div className="flex-1 h-[1px] bg-gray-200"></div>

              <span className="text-gray-400">
                hoặc
              </span>

              <div className="flex-1 h-[1px] bg-gray-200"></div>
            </div>

            <button
              type="button"
              className="w-full h-[56px] border border-[#E5E7EB] rounded-2xl flex justify-center items-center gap-3"
            >
              <img
                src="https://www.google.com/favicon.ico"
                className="w-5"
              />

              Đăng ký với Google
            </button>

          </form>

            <br></br>

          <p className="mt-12 text-gray-500">
            Đã có tài khoản?
            <Link to="/login" className="ml-2 text-[#456EFF] font-semibold">
              Đăng nhập
            </Link>
          </p>

        </div>

      </div>

      {/* RIGHT SIDE - BLUE */}
      <div className="hidden lg:flex w-1/2 bg-[#2F416D] relative px-12 overflow-hidden">

        <img
          src={wave}
          alt=""
          className="absolute bottom-[-180px] left-0 w-full h-[70%] object-cover opacity-20"
        />

        <div className="absolute inset-0 bg-[#2F416D]/20"></div>

        <div className="absolute z-10 text-white max-w-lg left-1/2 top-[33%] -translate-x-1/2 -translate-y-1/2">

          <div className="mb-8">
            <img
              src={logo}
              className="h-[62px]"
            />
          </div>

          <h1 className="text-5xl font-bold leading-tight">

            Tham gia cùng

            <br />

            <span className="text-cyan-400">
              Nền tảng Ocean
            </span>

          </h1>

          <p className="mt-6 text-lg text-gray-200 leading-8">

            Tạo tài khoản để bắt đầu
            hành trình trải nghiệm dịch vụ

          </p>

          <div className="flex gap-2 mt-10">

            <span className="w-10 h-1 bg-cyan-400 rounded-full"></span>

            <span className="w-3 h-1 bg-white/30 rounded-full"></span>

            <span className="w-3 h-1 bg-white/30 rounded-full"></span>

          </div>

        </div>

      </div>

    </div>
  );
}