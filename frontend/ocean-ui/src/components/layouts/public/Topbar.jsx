import Logo from "../../../assets/images/logo.png";
import { useNavigate } from "react-router-dom";
import {
    House,
    Search,
    CircleHelp
} from "lucide-react";

import { NavLink } from "react-router-dom";

export default function Topbar() {
    const navigate = useNavigate();

    const navClass = ({ isActive }) =>
        `flex items-center gap-2 px-4 py-2 rounded-xl font-bold text-base
        transition-all duration-300
        
        ${isActive
            ? "bg-white/15 text-beige shadow-lg backdrop-blur scale-105"
            : "text-white hover:bg-white/10 hover:text-beige"}
        `;

    return (

        <header className="w-full border-b border-[#CBD9E6]/30 bg-navy backdrop-blur sticky top-0 z-50 transition-all">

            <div className="max-w-8xl mx-auto flex items-center justify-between px-40 py-1">

                <NavLink
                    to="/"
                    className="text-2xl font-black text-sky italic tracking-tight flex items-center gap-2 cursor-pointer"
                >
                    <img
                        src={Logo}
                        alt="logo"
                        className="w-14 h-14"
                    />

                    Ocean
                </NavLink>

                <nav className="hidden md:flex gap-8 text-sm font-semibold">

                    <NavLink
                        to="/"
                        className={navClass}
                    >
                        <House size={18} />
                        Trang chủ
                    </NavLink>

                    <NavLink
                        to="/search"
                        className={navClass}
                    >
                        <Search size={18} />
                        Tìm kiếm
                    </NavLink>

                    <NavLink
                        to="/service-catalog"
                        className={navClass}
                    >
                        <CircleHelp size={18} />
                        Giới thiệu
                    </NavLink>
                </nav>

                <div className="flex items-center gap-4">

                    <button
                        onClick={() => navigate("/login")}
                        className="text-sm font-semibold text-white hover:text-[#587C8D] transition-colors px-3 py-2"
                    >
                        Đăng nhập
                    </button>

                    <button
                        onClick={() => navigate("/register")}
                        className="rounded-xl bg-[#2F416D] hover:bg-[#587C8D] text-white font-medium px-5 py-2.5 transition-all shadow-md shadow-[#2F416D]/10 hover:shadow-lg hover:-translate-y-0.5"
                    >
                        Đăng ký
                    </button>

                </div>

            </div>

        </header>

    );
}