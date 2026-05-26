import { NavLink } from "react-router-dom";
import logo from "../../../assets/images/logo.png";

import {
    LayoutDashboard,
    ClipboardCheck,
    Package,
    ChartColumn,
    History,
    MessageCircle,
    ChevronLeft,
    Waves,
} from "lucide-react";

const menus = [
    { title: "Trang chủ", path: "/provider", icon: LayoutDashboard },
    { title: "Xác nhận đơn", path: "/provider/order-confirmation", icon: ClipboardCheck },
    { title: "Quản lý gói", path: "/provider/service-packages", icon: Package },
    { title: "Doanh thu", path: "/provider/revenue", icon: ChartColumn },
    { title: "Lịch sử đơn", path: "/provider/completed-orders", icon: History },
    { title: "Nhắn tin", path: "/provider/messages", icon: MessageCircle },
];

export default function ProviderSidebar() {
    return (
        <aside
            className="
                w-[230px]
                min-h-screen
                bg-navy
                text-white
                flex
                flex-col
                shrink-0
            "
        >

            {/* LOGO */}
            <div className="h-[72px] px-5 flex items-center justify-between border-b border-white/10">
                <div className="flex items-center gap-3">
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

                </div>

                <ChevronLeft
                    size={16}
                    className="text-[#C8D9E6]"
                />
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

            {/* ACCOUNT */}
            <div className="p-3">

                <div className="rounded-2xl bg-white/10 border border-white/10 p-4">

                    <p className="text-[11px] text-[#C8D9E6]">
                        Tài khoản nhà cung cấp
                    </p>

                    <p className="mt-1 text-[13px] font-bold">
                        Hoàng Trâm
                    </p>

                </div>

            </div>

        </aside>
    );
}