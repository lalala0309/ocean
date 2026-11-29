
import { useState } from "react";

import { Link, NavLink, useLocation, useNavigate } from "react-router-dom";

import logo from "../../../assets/images/logo.png";
import { useAuth } from "../../../context/AuthContext";
import { logout } from "../../Logout";

import {
    AlertTriangle,
    Banknote,
    BriefcaseBusiness,
    CalendarCheck,
    CalendarClock,
    ChartColumn,
    ChevronDown,
    ClipboardCheck,
    LayoutDashboard,
    LogOut,
    MapPinned,
    MessageCircle,
    MessagesSquare,
    Package,
    Users,
    Wallet,
    WalletCards,
} from "lucide-react";

export default function ProviderSidebar() {
    const navigate = useNavigate();
    const location = useLocation();
    const { user } = useAuth();

    const [openGroups, setOpenGroups] = useState({
        orders: true,
        services: false,
        staff: false,
        finance: false,
        interaction: false,
    });

    const handleLogout = () => {
        logout();
        navigate("/login");
    };

    const toggleGroup = (key) => {
        setOpenGroups((prev) => ({
            ...prev,
            [key]: !prev[key],
        }));
    };

    const isPathActive = (paths) =>
        paths.some((path) => location.pathname.startsWith(path));

    const isOrganization =
        user?.role === "SERVICE_PROVIDER_ORGANIZATION";

    const orderPath =
        user?.role === "SERVICE_PROVIDER_INDIVIDUAL"
            ? "/provider/order-individual"
            : isOrganization
                ? "/provider/order-organization"
                : null;

    return (
        <aside className="sticky top-0 flex h-screen w-[230px] shrink-0 flex-col overflow-hidden bg-navy text-white">

            {/* LOGO */}
            <div className="flex h-[72px] items-center border-b border-white/10 px-5">
                <Link to="/provider" className="flex items-center gap-3">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-2xl">
                        <img
                            src={logo}
                            alt="Ocean Logo"
                            className="h-10 w-10 -translate-y-[4px] object-contain"
                        />
                    </div>

                    <div>
                        <h1 className="text-[18px] font-extrabold leading-none">
                            Ocean
                        </h1>

                        <p className="mt-1 text-[10px] text-[#C8D9E6]/80">
                            Provider Center
                        </p>
                    </div>
                </Link>
            </div>

            {/* MENU */}

            <nav
                className="flex-1 overflow-y-auto px-3 py-4
                    [&::-webkit-scrollbar]:w-[5px]
                    [&::-webkit-scrollbar-track]:bg-transparent
                    [&::-webkit-scrollbar-thumb]:rounded-full
                    [&::-webkit-scrollbar-thumb]:bg-[#587C8D]
                    hover:[&::-webkit-scrollbar-thumb]:bg-[#7899AA]
                    [scrollbar-width:thin]
                    [scrollbar-color:#587C8D_transparent]"
            >
                {/* TRANG CHỦ */}
                <NavLink
                    to="/provider"
                    end
                    className={({ isActive }) =>
                        `mb-2 flex items-center gap-3 rounded-xl px-4 py-[12px] text-[14px] font-semibold transition-all ${
                            isActive
                                ? "bg-[#F5EFEB] text-[#44598A]"
                                : "text-[#C8D9E6] hover:bg-white/10 hover:text-white"
                        }`
                    }
                >
                    <LayoutDashboard size={18} />
                    <span>Trang chủ</span>
                </NavLink>

                {/* ĐƠN HÀNG */}
                {orderPath && (
                    <SidebarGroup
                        title="Đơn hàng"
                        icon={BriefcaseBusiness}
                        open={openGroups.orders}
                        active={isPathActive([
                            "/provider/order-individual",
                            "/provider/order-organization",
                        ])}
                        onToggle={() => toggleGroup("orders")}
                    >
                        <SidebarItem
                            to={orderPath}
                            icon={ClipboardCheck}
                            title="Xác nhận đơn"
                        />
                    </SidebarGroup>
                )}

                {/* DỊCH VỤ */}
                <SidebarGroup
                    title="Dịch vụ"
                    icon={Package}
                    open={openGroups.services}
                    active={isPathActive([
                        "/provider/service-packages",
                        ...(isOrganization
                            ? ["/provider/working-hours"]
                            : []),
                    ])}
                    onToggle={() => toggleGroup("services")}
                >
                    <SidebarItem
                        to="/provider/service-packages"
                        icon={Package}
                        title="Quản lý gói"
                    />

                    {/* CHỈ PROVIDER TẬP THỂ */}
                    {isOrganization && (
                        <SidebarItem
                            to="/provider/working-hours"
                            icon={CalendarClock}
                            title="Lịch hoạt động"
                        />
                    )}
                </SidebarGroup>

                {/* NHÂN VIÊN - CHỈ PROVIDER TẬP THỂ */}
                {isOrganization && (
                    <SidebarGroup
                        title="Nhân viên"
                        icon={Users}
                        open={openGroups.staff}
                        active={isPathActive([
                            "/provider/staffs",
                            "/provider/leave-requests",
                            "/provider/employee-tracking",
                            "/provider/payroll",
                        ])}
                        onToggle={() => toggleGroup("staff")}
                    >
                        <SidebarItem
                            to="/provider/staffs"
                            icon={Users}
                            title="Danh sách"
                        />

                        <SidebarItem
                            to="/provider/leave-requests"
                            icon={CalendarCheck}
                            title="Yêu cầu nghỉ"
                        />

                        <SidebarItem
                            to="/provider/employee-tracking"
                            icon={MapPinned}
                            title="Theo dõi nhân viên"
                        />

                        <SidebarItem
                            to="/provider/payroll"
                            icon={Banknote}
                            title="Bảng lương"
                        />
                    </SidebarGroup>
                )}
                
                {/* THỐNG KÊ */}
                <SidebarGroup
                    title="Thống kê"
                    icon={ChartColumn}
                    open={openGroups.finance}
                    active={isPathActive([
                        "/provider/revenue",
                        "/provider/earnings",
                        ...(isOrganization
                            ? ["/provider/employee-statistics"]
                            : []),
                    ])}
                    onToggle={() => toggleGroup("finance")}
                >
                    <SidebarItem
                        to="/provider/revenue"
                        icon={WalletCards}
                        title="Doanh thu"
                    />

                    <SidebarItem
                        to="/provider/earnings"
                        icon={Banknote}
                        title="Thu nhập"
                    />

                    <SidebarItem
                        to="/provider/wallet"
                        icon={Wallet}
                        title="Ví OceanPay"
                    />

                    {isOrganization && (
                        <SidebarItem
                            to="/provider/employee-statistics"
                            icon={Users}
                            title="Hiệu suất nhân viên"
                        />
                    )}
                </SidebarGroup>

                {/* TƯƠNG TÁC */}
                <SidebarGroup
                    title="Tương tác"
                    icon={MessagesSquare}
                    open={openGroups.interaction}
                    active={isPathActive([
                        "/provider/messages",
                        "/provider/complaints",
                    ])}
                    onToggle={() => toggleGroup("interaction")}
                >
                    <SidebarItem
                        to="/provider/messages"
                        icon={MessageCircle}
                        title="Nhắn tin"
                    />

                    <SidebarItem
                        to="/provider/complaints"
                        icon={AlertTriangle}
                        title="Khiếu nại"
                    />
                </SidebarGroup>
            </nav>

            {/* ĐĂNG XUẤT */}
            <div className="px-4 pb-4">
                <button
                    onClick={handleLogout}
                    className="group flex w-full items-center justify-between rounded-[16px] border border-white/10 bg-white/[0.06] px-4 py-3 transition-all hover:bg-white/10"
                >
                    <div className="flex items-center gap-3">
                        <LogOut
                            size={18}
                            className="text-[#C8D9E6] transition group-hover:-translate-x-[2px] group-hover:text-white"
                        />

                        <span className="text-[13px] font-semibold text-[#C8D9E6] group-hover:text-white">
                            Đăng xuất
                        </span>
                    </div>
                </button>
            </div>
        </aside>
    );
}

function SidebarGroup({
    title,
    icon: Icon,
    open,
    active,
    onToggle,
    children,
}) {
    return (
        <div className="mb-1.5">

            <button
                type="button"
                onClick={onToggle}
                className={`flex w-full items-center justify-between rounded-xl px-4 py-[11px] transition-all ${
                    active
                        ? "bg-white/[0.08] text-white"
                        : "text-[#C8D9E6] hover:bg-white/[0.06] hover:text-white"
                }`}
            >
                <div className="flex items-center gap-3">
                    <Icon size={18} />

                    <span className="text-[13px] font-semibold">
                        {title}
                    </span>
                </div>

                <ChevronDown
                    size={15}
                    className={`transition-transform duration-200 ${
                        open ? "rotate-180" : ""
                    }`}
                />
            </button>

            <div
                className={`grid transition-all duration-200 ${
                    open
                        ? "grid-rows-[1fr] opacity-100"
                        : "grid-rows-[0fr] opacity-0"
                }`}
            >
                <div className="overflow-hidden">
                    <div className="ml-[21px] mt-1 space-y-1 border-l border-white/10 pl-3">
                        {children}
                    </div>
                </div>
            </div>
        </div>
    );
}

function SidebarItem({
    to,
    icon: Icon,
    title,
}) {
    return (
        <NavLink
            to={to}
            className={({ isActive }) =>
                `flex items-center gap-2.5 rounded-lg px-3 py-[9px] text-[12.5px] font-medium transition-all ${
                    isActive
                        ? "bg-[#F5EFEB] text-[#44598A]"
                        : "text-[#AFC4D2] hover:bg-white/[0.07] hover:text-white"
                }`
            }
        >
            <Icon size={15} />
            <span>{title}</span>
        </NavLink>
    );
}
