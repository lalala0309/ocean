import { useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { register } from "../../api/AuthApi";
import logo from "../../assets/images/logo.png";
import wave from "../../assets/images/ocean-wave.png";

import {
    CalendarDays,
    ChevronLeft,
    KeyRound,
    Lock,
    Mail,
    Phone,
    User,
} from "lucide-react";

export default function Register() {

    const navigate = useNavigate();

    const [formData, setFormData] = useState({
        fullName: "",
        email: "",
        phone: "",
        dateOfBirth: "",
        gender: "",
        password: "",
        confirmPassword: "",
    });

    const [message, setMessage] = useState("");
    const [isLoading, setIsLoading] = useState(false);

    // Ngăn gửi nhiều request đăng ký trước khi React cập nhật giao diện.
    const registerInFlight = useRef(false);

    const handleChange = (e) => {
        const { name, value } = e.target;
        setFormData((previous) => ({
            ...previous,
            [name]: value,
        }));
    };

    const handleSubmit = async (e) => {
        e.preventDefault();

        if (registerInFlight.current) {
            return;
        }
        /*
        * Kiểm tra xác nhận mật khẩu
        */
        if (formData.password !== formData.confirmPassword) {
            setMessage("Mật khẩu xác nhận không khớp");
            return;
        }
        /*
        * Dữ liệu gửi backend
        */
        const dataSend = {
            fullName: formData.fullName,
            email: formData.email,
            phone: formData.phone,
            password: formData.password,
            dateOfBirth: formData.dateOfBirth,
            gender: formData.gender,
        };
        // Chỉ khóa sau khi kiểm tra dữ liệu hợp lệ.
        registerInFlight.current = true;
        setIsLoading(true);
        setMessage("");

        try {
            const result = await register(dataSend);
            if (result === "Register success") {
                alert("Đăng ký thành công!");
                navigate("/login");
            } else {
                setMessage(result);
            }
        } catch (error) {
            setMessage("Không thể kết nối server");
        } finally {
            registerInFlight.current = false;
            setIsLoading(false);
        }
    };

    return (
        <div className="min-h-screen flex">

            {/* LEFT SIDE - FORM */}
            <div className="w-full lg:w-1/2 bg-white flex items-center justify-center px-6 py-8">

                <div className="w-full max-w-[380px] flex flex-col items-center">

                    <h2 className="text-[32px] font-bold text-[#111827]">
                        Đăng ký
                    </h2>

                    <p className="text-gray-400 mt-1 mb-5 text-center text-[13px]">
                        Tạo tài khoản để bắt đầu sử dụng hệ thống
                    </p>

                    <form
                        onSubmit={handleSubmit}
                        className="w-full flex flex-col gap-3"
                    >

                        {message && (
                            <p className="text-[13px] text-red-500 text-center">
                                {message}
                            </p>
                        )}

                        {/* HỌ TÊN */}
                        <div>
                            <label className="block mb-2 text-[13px] font-medium">
                                Họ và tên
                            </label>

                            <div
                                className="
                  h-[44px]
                  border border-[#E5E7EB]
                  rounded-2xl
                  flex items-center px-3
                  bg-white
                  transition-all duration-300
                  focus-within:border-[#17338B]
                  focus-within:shadow-[0_0_0_4px_rgba(23,51,139,0.08)]
                "
                            >

                                <User
                                    size={16}
                                    strokeWidth={1.8}
                                    className="mr-3 text-[#98A2B3]"
                                />

                                <input
                                    type="text"
                                    name="fullName"
                                    value={formData.fullName}
                                    onChange={handleChange}
                                    placeholder="Nhập họ tên"
                                    className="flex-1 outline-none text-[14px]"
                                />

                            </div>
                        </div>

                        {/* EMAIL */}
                        <div>
                            <label className="block mb-2 text-[13px] font-medium">
                                Email
                            </label>

                            <div
                                className="
                  h-[44px]
                  border border-[#E5E7EB]
                  rounded-2xl
                  flex items-center px-3
                  bg-white
                  transition-all duration-300
                  focus-within:border-[#17338B]
                  focus-within:shadow-[0_0_0_4px_rgba(23,51,139,0.08)]
                "
                            >

                                <Mail
                                    size={16}
                                    strokeWidth={1.8}
                                    className="mr-3 text-[#98A2B3]"
                                />

                                <input
                                    type="email"
                                    name="email"
                                    value={formData.email}
                                    onChange={handleChange}
                                    placeholder="Nhập email"
                                    className="flex-1 outline-none text-[14px]"
                                />

                            </div>
                        </div>

                        {/* PHONE + BIRTHDAY */}
                        <div className="grid grid-cols-2 gap-3">

                            {/* PHONE */}
                            <div>
                                <label className="block mb-2 text-[13px] font-medium">
                                    Số điện thoại
                                </label>

                                <div
                                    className="
                    h-[44px]
                    border border-[#E5E7EB]
                    rounded-2xl
                    flex items-center px-3
                    bg-white
                    transition-all duration-300
                    focus-within:border-[#17338B]
                    focus-within:shadow-[0_0_0_4px_rgba(23,51,139,0.08)]
                  "
                                >

                                    <Phone
                                        size={16}
                                        strokeWidth={1.8}
                                        className="mr-2 text-[#98A2B3] shrink-0"
                                    />

                                    <input
                                        type="tel"
                                        name="phone"
                                        value={formData.phone}
                                        onChange={handleChange}
                                        placeholder="SĐT"
                                        className="flex-1 outline-none text-[14px] min-w-0"
                                    />

                                </div>
                            </div>

                            {/* BIRTHDAY */}
                            <div>
                                <label className="block mb-2 text-[13px] font-medium">
                                    Ngày sinh
                                </label>

                                <div
                                    className="
                    h-[44px]
                    border border-[#E5E7EB]
                    rounded-2xl
                    flex items-center px-3
                    bg-white
                    transition-all duration-300
                    focus-within:border-[#17338B]
                    focus-within:shadow-[0_0_0_4px_rgba(23,51,139,0.08)]
                  "
                                >

                                    <CalendarDays
                                        size={16}
                                        strokeWidth={1.8}
                                        className="mr-2 text-[#98A2B3]"
                                    />

                                    <input
                                        type="date"
                                        name="dateOfBirth"
                                        value={formData.dateOfBirth}
                                        onChange={handleChange}
                                        className="flex-1 outline-none text-[14px] text-gray-500"
                                    />

                                </div>
                            </div>

                        </div>

                        {/* GIỚI TÍNH */}
                        <div>
                            <label className="block mb-2 text-[13px] font-medium">
                                Giới tính
                            </label>

                            <div
                                className="
                  h-[44px]
                  rounded-2xl
                  bg-[#F5F8FF]
                  border border-[#E5EAF8]
                  flex items-center
                  px-4
                  gap-8
                "
                            >

                                <label className="flex items-center gap-2 cursor-pointer text-[14px] text-[#344054]">
                                    <input
                                        type="radio"
                                        name="gender"
                                        value="Nam"
                                        checked={formData.gender === "Nam"}
                                        onChange={handleChange}
                                        className="accent-[#17338B] w-4 h-4"
                                    />
                                    Nam
                                </label>

                                <label className="flex items-center gap-2 cursor-pointer text-[14px] text-[#344054]">
                                    <input
                                        type="radio"
                                        name="gender"
                                        value="Nữ"
                                        checked={formData.gender === "Nữ"}
                                        onChange={handleChange}
                                        className="accent-[#17338B] w-4 h-4"
                                    />
                                    Nữ
                                </label>

                            </div>
                        </div>

                        {/* PASSWORD */}
                        <div>
                            <label className="block mb-2 text-[13px] font-medium">
                                Mật khẩu
                            </label>

                            <div
                                className="
                  h-[44px]
                  border border-[#E5E7EB]
                  rounded-2xl
                  flex items-center px-3
                  bg-white
                  transition-all duration-300
                  focus-within:border-[#17338B]
                  focus-within:shadow-[0_0_0_4px_rgba(23,51,139,0.08)]
                "
                            >

                                <Lock
                                    size={16}
                                    strokeWidth={1.8}
                                    className="mr-3 text-[#98A2B3]"
                                />

                                <input
                                    type="password"
                                    name="password"
                                    value={formData.password}
                                    onChange={handleChange}
                                    placeholder="Nhập mật khẩu"
                                    className="flex-1 outline-none text-[14px]"
                                />

                            </div>
                        </div>

                        {/* CONFIRM PASSWORD */}
                        <div>
                            <label className="block mb-2 text-[13px] font-medium">
                                Xác nhận mật khẩu
                            </label>

                            <div
                                className="
                  h-[44px]
                  border border-[#E5E7EB]
                  rounded-2xl
                  flex items-center px-3
                  bg-white
                  transition-all duration-300
                  focus-within:border-[#17338B]
                  focus-within:shadow-[0_0_0_4px_rgba(23,51,139,0.08)]
                "
                            >

                                <KeyRound
                                    size={16}
                                    strokeWidth={1.8}
                                    className="mr-3 text-[#98A2B3]"
                                />

                                <input
                                    type="password"
                                    name="confirmPassword"
                                    value={formData.confirmPassword}
                                    onChange={handleChange}
                                    placeholder="Nhập lại mật khẩu"
                                    className="flex-1 outline-none text-[14px]"
                                />

                            </div>
                        </div>

                        {/* BUTTON */}
                        <button
                            type="submit"
                            disabled={isLoading}
                            aria-busy={isLoading}
                            className="
                w-full
                h-[44px]
                rounded-2xl
                bg-gradient-to-r
                from-[#17338B]
                to-[#0F2466]
                text-white
                text-[15px]
                font-semibold
                shadow-lg
                mt-1
                transition-all
                duration-300
                hover:from-[#2143A4]
                hover:to-[#17338B]
                hover:shadow-[0_10px_30px_rgba(23,51,139,0.25)]
                disabled:opacity-60 disabled:cursor-not-allowed
              "
                        >
                            {isLoading ? "Đang tạo tài khoản..." : "Tạo tài khoản"}
                        </button>

                    </form>

                    {/* FOOTER */}
                    <div className="mt-5 w-full flex justify-between items-center text-sm">

                        <p className="text-gray-500">

                            Đã có tài khoản?

                            <Link
                                to="/login"
                                className="ml-2 text-[#456EFF] font-semibold hover:underline"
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
                                Trang chủ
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
