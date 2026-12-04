import { Layers, LayoutDashboard, LogOut, ShieldAlert, Store, Users, Wallet } from "lucide-react";
import { Link, NavLink, useLocation, useNavigate } from "react-router-dom";

import Logo from "../../../assets/images/logo.png";
import { logout } from "../../Logout";

const Sidebar = () => {
    const location = useLocation();
    const navigate = useNavigate();

    const handleLogout = () => {
        logout();
        navigate("/login");
    };

    const menuItems = [
        { path: "/admin", label: "Dashboard", icon: <LayoutDashboard size={17} /> },
        { path: "/admin/users", label: "Quản lý người dùng", icon: <Users size={17} /> },
        { path: "/admin/services", label: "Quản lý loại dịch vụ", icon: <Layers size={17} /> },
        { path: "/admin/approvals", label: "Duyệt đối tác", icon: <Store size={17} /> },
        { path: "/admin/complaints", label: "Quản lý khiếu nại", icon: <ShieldAlert size={17} /> },
        { path: "/admin/refunds", label: "Quản lý hoàn tiền", icon: <Wallet size={17} /> },
    ];

    return (
        <aside className="w-64 bg-navy text-white flex flex-col h-full border-r border-[#CBD9E6]/10 z-20 relative select-none">
            <div className="absolute top-0 left-0 w-32 h-32 bg-sky/10 rounded-full blur-3xl pointer-events-none z-0" />

            <div className="h-16 flex items-center px-5 border-b border-[#CBD9E6]/10 relative z-10">
                <NavLink
                    to="/"
                    className="text-xl font-black text-sky italic tracking-tight flex items-center gap-2 cursor-pointer"
                >
                    <img src={Logo} alt="logo" className="w-9 h-9 object-contain" />
                    Ocean
                </NavLink>

                <span className="text-[10px] bg-rose-50 text-rose-600 font-extrabold tracking-wider px-2.5 py-0.5 rounded border border-rose-200 ml-auto not-italic uppercase">
                    Admin
                </span>
            </div>

            <nav className="flex-1 p-4 space-y-1 relative z-10 overflow-y-auto custom-scrollbar">
                {menuItems.map((item) => {
                    const isActive = location.pathname === item.path;

                    return (
                        <Link
                            key={item.path}
                            to={item.path}
                            className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-[13px] font-medium transition-all duration-200 group/link ${isActive
                                    ? "bg-white text-navy font-semibold shadow-sm"
                                    : "text-sky/60 hover:bg-white/5 hover:text-white"
                                }`}
                        >
                            <span
                                className={`transition-colors duration-200 ${isActive
                                        ? "text-teal"
                                        : "text-sky/40 group-hover/link:text-sky/80"
                                    }`}
                            >
                                {item.icon}
                            </span>

                            <span className="tracking-wide">{item.label}</span>
                        </Link>
                    );
                })}
            </nav>

            <div className="p-4 border-t border-[#CBD9E6]/10 relative z-10 bg-navy/40 backdrop-blur-xs">
                <button
                    onClick={handleLogout}
                    className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-[13px] font-medium text-rose-300/80 hover:bg-rose-500/10 hover:text-rose-400 transition-all duration-200 group/btn text-left"
                >
                    <LogOut
                        size={17}
                        className="opacity-50 group-hover/btn:opacity-90 group-hover/btn:translate-x-0.5 transition-all"
                    />
                    <span>Đăng xuất</span>
                </button>
            </div>
        </aside>
    );
};

export default Sidebar;
