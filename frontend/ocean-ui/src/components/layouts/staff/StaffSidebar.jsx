
import {
    AlertTriangle,
    Banknote,
    BarChart3,
    CalendarOff,
    ClipboardList,
    LayoutDashboard,
    LogOut,
    Package,
    Star,
} from "lucide-react";

import {
    Link,
    NavLink,
    useNavigate,
} from "react-router-dom";

import { logout } from "../../Logout";
import logo from "../../../assets/images/logo.png";

const menus = [
    {
        title: "Trang chủ",
        path: "/staff",
        icon: LayoutDashboard,
    },
    {
        title: "Đơn phân công",
        path: "/staff/orders",
        icon: ClipboardList,
    },
    {
        title: "Nghỉ phép",
        path: "/staff/leave-requests",
        icon: CalendarOff,
    },
    {
        title: "Khiếu nại",
        path: "/staff/complaints",
        icon: AlertTriangle,
    },
    {
        title: "Đánh giá",
        path: "/staff/reviews",
        icon: Star,
    },
    // {
    //     title: "Gói dịch vụ",
    //     path: "/staff/packages",
    //     icon: Package,
    // },
    {
        title: "Lương của tôi",
        path: "/staff/payroll",
        icon: Banknote,
    },
];

export default function StaffSidebar() {
    const navigate = useNavigate();

    const handleLogout = () => {
        logout();
        navigate("/login");
    };

    return (
        <aside className="w-[230px] h-screen sticky top-0 bg-navy text-white flex flex-col shrink-0 overflow-hidden">
            <div className="h-[72px] px-5 flex items-center justify-between border-b border-white/10">
                <Link to="/staff" className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-2xl flex items-center justify-center overflow-hidden shrink-0">
                        <img
                            src={logo}
                            alt="Ocean Logo"
                            className="w-10 h-10 object-contain -translate-y-[4px]"
                        />
                    </div>

                    <h1 className="font-extrabold text-[18px] leading-none">
                        Ocean
                    </h1>
                </Link>
            </div>

            <nav className="flex-1 overflow-y-auto px-3 py-5 space-y-1.5">
                {menus.map((item) => {
                    const Icon = item.icon;

                    return (
                        <NavLink
                            key={item.path}
                            to={item.path}
                            end={item.path === "/staff"}
                            className={({ isActive }) =>
                                `flex items-center gap-3 rounded-xl px-4 py-[13px] text-[14px] font-semibold transition-all ${
                                    isActive
                                        ? "bg-[#F5EFEB] text-[#44598A] shadow-sm"
                                        : "text-[#C8D9E6] hover:bg-white/10 hover:text-white"
                                }`
                            }
                        >
                            <Icon size={18} className="shrink-0" />
                            <span>{item.title}</span>
                        </NavLink>
                    );
                })}
            </nav>

            <div className="px-4 pb-4">
                <button
                    type="button"
                    onClick={handleLogout}
                    className="group w-full rounded-[18px] bg-gradient-to-r from-[#44598A] to-[#50669B] hover:from-[#50669B] hover:to-[#5C73A7] border border-white/10 px-5 py-4 shadow-[0_10px_25px_rgba(0,0,0,0.12)] transition-all duration-300 hover:-translate-y-[1px] flex items-center justify-between"
                >
                    <div className="flex items-center gap-3">
                        <LogOut
                            size={18}
                            className="text-white group-hover:-translate-x-[2px] transition"
                        />

                        <p className="text-white text-[14px] font-bold">
                            Đăng xuất
                        </p>
                    </div>
                </button>
            </div>
        </aside>
    );
}
