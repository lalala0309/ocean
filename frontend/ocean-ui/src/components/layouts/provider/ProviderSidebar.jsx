import { NavLink, Link, useNavigate } from "react-router-dom";
import logo from "../../../assets/images/logo.png";
import { logout } from "../../Logout";

import {
    LayoutDashboard,
    ClipboardCheck,
    Package,
    ChartColumn,
    History,
    MessageCircle,
    ChevronLeft,
    Waves,
    Users,
    LogOut,
} from "lucide-react";

const menus = [
    { title: "Trang chủ", path: "/provider", icon: LayoutDashboard },
    { title: "Xác nhận đơn", path: "/provider/order-confirmation", icon: ClipboardCheck },
    { title: "Quản lý gói", path: "/provider/service-packages", icon: Package },
    { title: "Doanh thu", path: "/provider/revenue", icon: ChartColumn },
    { title: "Lịch sử đơn", path: "/provider/completed-orders", icon: History },
    { title: "Nhắn tin", path: "/provider/messages", icon: MessageCircle },
    { title: "Nhân viên", path: "/provider/staffs", icon: Users },
];

export default function ProviderSidebar() {

    const navigate = useNavigate();

    const handleLogout = () => {
        logout();
        navigate("/login");
    };

    return (
        <aside
            className="
            w-[230px]
            h-screen
            sticky
            top-0
            bg-navy
            text-white
            flex
            flex-col
            shrink-0
            overflow-hidden"
        >

            {/* LOGO */}
            <div className="h-[72px] px-5 flex items-center justify-between border-b border-white/10">
                <Link
                    to="/provider"
                    className="flex items-center gap-3"
                >
                    <div className="w-10 h-10 rounded-2xl flex items-center justify-center overflow-hidden shrink-0">
                        <img
                            src={logo}
                            alt="Ocean Logo"
                            className="w-10 h-10 object-contain -translate-y-[4px]"
                        />
                    </div>

                    <div>
                        <h1 className="font-extrabold text-[18px] leading-none">
                            Ocean
                        </h1>

                        <p className="text-[10px] text-[#C8D9E6]/80 mt-1">
                            Provider Center
                        </p>
                    </div>
                </Link>
            </div>

            {/* MENU */}
            <nav className="flex-1 px-3 py-5 space-y-1.5">

                {menus.map((item) => {
                    const Icon = item.icon;

                    return (
                        <NavLink
                            key={item.path}
                            to={item.path}
                            end={item.path === "/provider"}
                            className={({ isActive }) =>
                                `
                                flex
                                items-center
                                gap-3

                                rounded-xl
                                px-4
                                py-[13px]

                                text-[14px]
                                font-semibold

                                transition-all

                                ${isActive
                                    ? `
                                        bg-[#F5EFEB]
                                        text-[#44598A]
                                        shadow-sm
                                        `
                                    : `
                                        text-[#C8D9E6]
                                        hover:bg-white/10
                                        hover:text-white
                                        `
                                }
                                `
                            }
                        >
                            <Icon size={18} />

                            <span>
                                {item.title}
                            </span>
                        </NavLink>
                    );
                })}

            </nav>

            {/* LOGOUT */}
            <div className="px-4 pb-4">

                <button
                    onClick={handleLogout}
                    className="
                        group
                        w-full

                        rounded-[18px]

                        bg-gradient-to-r
                        from-[#44598A]
                        to-[#50669B]

                        hover:from-[#50669B]
                        hover:to-[#5C73A7]

                        border
                        border-white/10

                        px-5
                        py-4

                        shadow-[0_10px_25px_rgba(0,0,0,0.12)]

                        transition-all
                        duration-300

                        hover:-translate-y-[1px]

                        flex
                        items-center
                        justify-between
                    "
                >

                    <div className="flex items-center gap-3">

                        <div className="flex items-center justify-center">
                            <LogOut
                                size={18}
                                className="
                                    text-white
                                    group-hover:-translate-x-[2px]
                                    transition"
                            />
                        </div>

                        <div className="text-left">
                            <p className="text-white text-[14px] font-bold">
                                Đăng xuất
                            </p>

                        </div>

                    </div>

                </button>

            </div>

        </aside>
    );
}