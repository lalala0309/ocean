import { Link, useNavigate } from "react-router-dom";
import { User, Mail, Lock, KeyRound, ChevronLeft } from "lucide-react";
import logo from "../../assets/images/logo.png";
import wave from "../../assets/images/ocean-wave.png";

export default function Register() {

  const navigate = useNavigate();

  return (
    <div className="min-h-screen flex">

      {/* LEFT SIDE - FORM */}
      <div className="w-full lg:w-1/2 bg-white flex items-center justify-center px-6 py-8">

        <div className="w-full max-w-[350px] flex flex-col items-center">

          <h2 className="text-[32px] font-bold text-[#111827]">
            Đăng ký
          </h2>

          <p className="text-gray-400 mt-1 mb-4 text-center text-[13px]">
            Tạo tài khoản để bắt đầu sử dụng hệ thống
          </p>

          <form className="w-full flex flex-col gap-2">

            <div>
              <label className="block mb-2 text-[13px] font-medium">
                Họ và tên
              </label>

              <div className="h-[42px] border border-[#E5E7EB] rounded-2xl flex items-center px-3">

                <User
                  size={16}
                  strokeWidth={1.8}
                  className="mr-3 text-[#98A2B3]"
                />

                <input
                  type="text"
                  placeholder="Nhập họ tên"
                  className="flex-1 outline-none text-[14px]"
                />

              </div>
            </div>

            <div>
              <label className="block mb-2 text-[13px] font-medium">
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
                  placeholder="Nhập email"
                  className="flex-1 outline-none text-[14px]"
                />

              </div>
            </div>

            <div>
              <label className="block mb-2 text-[13px] font-medium">
                Mật khẩu
              </label>

              <div className="h-[42px] border border-[#E5E7EB] rounded-2xl flex items-center px-3">

                <Lock
                  size={16}
                  strokeWidth={1.8}
                  className="mr-3 text-[#98A2B3]"
                />

                <input
                  type="password"
                  placeholder="Nhập mật khẩu"
                  className="flex-1 outline-none text-[14px]"
                />

              </div>
            </div>

            <div>
              <label className="block mb-2 text-[13px] font-medium">
                Xác nhận mật khẩu
              </label>

              <div className="h-[42px] border border-[#E5E7EB] rounded-2xl flex items-center px-3">

                <KeyRound
                  size={16}
                  strokeWidth={1.8}
                  className="mr-3 text-[#98A2B3]"
                />

                <input
                  type="password"
                  placeholder="Nhập lại mật khẩu"
                  className="flex-1 outline-none text-[14px]"
                />

              </div>
            </div>

            <button
              type="submit"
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
              Tạo tài khoản
            </button>

            <div className="flex items-center gap-4">

              <div className="flex-1 h-[1px] bg-gray-200"></div>

              <span className="text-gray-400 text-sm">
                hoặc
              </span>

              <div className="flex-1 h-[1px] bg-gray-200"></div>

            </div>

            <button
              type="button"
              className="
              w-full
              h-[40px]
              border
              border-[#E5E7EB]
              rounded-2xl
              flex
              items-center
              justify-center
              gap-3
              font-medium
              transition-all
              duration-300
              hover:bg-[#F8FAFC]
              hover:border-[#D0D5DD]
              "
            >

              <img
                src="https://www.google.com/favicon.ico"
                className="w-5"
              />

              Đăng ký với Google

            </button>

          </form>

          <div className="mt-4 w-full flex justify-between items-center text-sm">

            <p className="text-gray-500">

              Đã có tài khoản?

              <Link
                to="/login"
                className="ml-2 text-[#456EFF] font-semibold"
              >
                Đăng nhập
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

      {/* RIGHT SIDE */}
      <div className="hidden lg:flex w-1/2 bg-[#2F416D] relative px-10 overflow-hidden">

        <img
          src={wave}
          alt=""
          className="absolute bottom-[-180px] left-0 w-full h-[70%] object-cover opacity-20"
        />

        <div className="absolute inset-0 bg-[#2F416D]/20"></div>

        <div className="absolute z-10 text-white max-w-[500px] left-1/2 top-[31%] -translate-x-1/2 -translate-y-1/2">

          <div className="mb-8">
            <img src={logo} className="h-[52px]" />
          </div>

          <h1 className="text-[40px] font-bold leading-tight">
            Tham gia cùng
            <br />

            <span className="text-cyan-400">
              Nền tảng Ocean
            </span>

          </h1>

          <p className="mt-5 text-[16px] text-gray-200 leading-7">
            Tạo tài khoản để bắt đầu hành trình trải nghiệm dịch vụ
          </p>

          <div className="flex gap-2 mt-8">

            <span className="w-10 h-1 bg-cyan-400 rounded-full"></span>

            <span className="w-3 h-1 bg-white/30 rounded-full"></span>

            <span className="w-3 h-1 bg-white/30 rounded-full"></span>

          </div>

        </div>

      </div>

    </div>
  );
}