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
    PanelLeftClose,
    PanelLeftOpen,
    Users,
    Wallet,
    WalletCards,
} from "lucide-react";
import { useState } from "react";
import { Link, NavLink, useLocation, useNavigate } from "react-router-dom";
import logo from "../../../assets/images/logo.png";
import { useAuth } from "../../../context/AuthContext";
import { getChatPathByRole } from "../../../utils/chatPaths";
import { logout } from "../../Logout";

// ============================================================
// STYLE VÀ ROUTE ACTIVE
// ============================================================
const activeClass = "bg-[#F5EFEB] text-[#44598A]";
const idleClass = "text-[#C8D9E6] hover:bg-white/10 hover:text-white";
const subItemIdleClass = "text-[#AFC4D2] hover:bg-white/[0.07] hover:text-white";

const isPathActive = (pathname, path) =>
    pathname === path || pathname.startsWith(`${path}/`);

// ============================================================
// PROVIDER SIDEBAR: PHÂN QUYỀN MENU VÀ THU GỌN
// ============================================================
export default function ProviderSidebar() {
    const navigate = useNavigate();
    const { pathname } = useLocation();
    const { user } = useAuth();

    // Trạng thái giao diện, không remount trang khi thu gọn.
    const [collapsed, setCollapsed] = useState(false);
    const [openGroups, setOpenGroups] = useState({
        orders: true,
        services: false,
        staff: false,
        finance: false,
        interaction: false,
    });

    // Phân biệt nhà cung cấp cá nhân và tổ chức.
    const isOrganization = user?.role === "SERVICE_PROVIDER_ORGANIZATION";
    const orderPath = user?.role === "SERVICE_PROVIDER_INDIVIDUAL"
        ? "/provider/order-individual"
        : isOrganization
            ? "/provider/order-organization"
            : null;
    const chatPath = getChatPathByRole(user?.role);

    // Nhóm menu: giữ route chat theo vai trò, thêm nghiệp vụ HoangTram.
    const groups = [
        ...(orderPath ? [{
            key: "orders",
            title: "Đơn hàng",
            icon: BriefcaseBusiness,
            items: [
                { to: orderPath, icon: ClipboardCheck, title: "Xác nhận đơn" },
            ],
        }] : []),
        {
            key: "services",
            title: "Dịch vụ",
            icon: Package,
            items: [
                { to: "/provider/service-packages", icon: Package, title: "Quản lý gói" },
                ...(isOrganization ? [{
                    to: "/provider/working-hours",
                    icon: CalendarClock,
                    title: "Lịch hoạt động",
                }] : []),
            ],
        },
        ...(isOrganization ? [{
            key: "staff",
            title: "Nhân viên",
            icon: Users,
            items: [
                { to: "/provider/staffs", icon: Users, title: "Danh sách nhân viên" },
                { to: "/provider/leave-requests", icon: CalendarCheck, title: "Yêu cầu nghỉ" },
                { to: "/provider/employee-tracking", icon: MapPinned, title: "Theo dõi nhân viên" },
                { to: "/provider/payroll", icon: Banknote, title: "Bảng lương" },
            ],
        }] : []),
        {
            key: "finance",
            title: "Thống kê",
            icon: ChartColumn,
            items: [
                { to: "/provider/revenue", icon: WalletCards, title: "Doanh thu" },
                { to: "/provider/earnings", icon: Banknote, title: "Thu nhập" },
                { to: "/provider/wallet", icon: Wallet, title: "Ví OceanPay" },
                ...(isOrganization ? [{
                    to: "/provider/employee-statistics",
                    icon: Users,
                    title: "Hiệu suất nhân viên",
                }] : []),
            ],
        },
        {
            key: "interaction",
            title: "Tương tác",
            icon: MessagesSquare,
            items: [
                ...(chatPath ? [{
                    to: chatPath,
                    icon: MessageCircle,
                    title: "Nhắn tin",
                }] : []),
                { to: "/provider/complaints", icon: AlertTriangle, title: "Khiếu nại" },
            ],
        },
    ];

    // ========================================================
    // TOGGLE GROUP
    // Khi sidebar đang thu gọn, bấm nhóm sẽ mở rộng sidebar
    // và hiển thị các chức năng bên trong.
    // ========================================================

    const toggleGroup = (key) => {

        if (collapsed) {

            setCollapsed(false);

            setOpenGroups((prev) => ({
                ...prev,
                [key]: true,
            }));

            return;
        }

        setOpenGroups((prev) => ({
            ...prev,
            [key]: !prev[key],
        }));
    };


    // ========================================================
    // LOGOUT
    // Giữ nguyên nghiệp vụ đăng xuất hiện tại.
    // ========================================================

    const handleLogout = () => {

        logout();

        navigate("/login");
    };


    return (

        <aside
            className={`
                sticky top-0
                flex h-dvh min-h-0 shrink-0 flex-col
                overflow-hidden bg-navy text-white
                transition-[width] duration-200
                motion-reduce:transition-none
                ${collapsed ? "w-[72px]" : "w-[230px]"}
            `}
        >

            {/* ================================================
                SIDEBAR HEADER
                Logo và nút thu gọn sidebar.
            ================================================ */}

            <div
                className={`
                    flex h-[72px] shrink-0 items-center
                    border-b border-white/10
                    ${collapsed
                        ? "justify-center px-2"
                        : "justify-between px-4"
                    }
                `}
            >

                {!collapsed && (

                    <Link
                        to="/provider"
                        className="flex min-w-0 items-center gap-2"
                    >

                        <img
                            src={logo}
                            alt="Ocean Logo"
                            decoding="async"
                            className="
                                h-10 w-10 shrink-0
                                -translate-y-[4px]
                                object-contain
                            "
                        />

                        <div className="min-w-0">

                            <h1
                                className="
                                    text-[18px]
                                    font-extrabold leading-none
                                "
                            >
                                Ocean
                            </h1>

                            <p
                                className="
                                    mt-1 whitespace-nowrap
                                    text-[10px]
                                    text-[#C8D9E6]/80
                                "
                            >
                                Provider Center
                            </p>

                        </div>

                    </Link>
                )}


                {/* NÚT THU GỌN / MỞ RỘNG */}

                <button
                    type="button"
                    onClick={() =>
                        setCollapsed((prev) => !prev)
                    }
                    aria-expanded={!collapsed}
                    aria-label={
                        collapsed
                            ? "Mở rộng sidebar"
                            : "Thu gọn sidebar"
                    }
                    title={
                        collapsed
                            ? "Mở rộng sidebar"
                            : "Thu gọn sidebar"
                    }
                    className="
                        flex h-9 w-9 shrink-0
                        items-center justify-center
                        rounded-lg text-[#C8D9E6]
                        hover:bg-white/10 hover:text-white
                    "
                >

                    {collapsed ? (
                        <PanelLeftOpen size={20} />
                    ) : (
                        <PanelLeftClose size={20} />
                    )}

                </button>

            </div>


            {/* ================================================
                NAVIGATION
                Chỉ render submenu khi nhóm đang mở.
                Scrollbar nhỏ, không ảnh hưởng header/footer.
            ================================================ */}

            <nav
                className={`
                    min-h-0 flex-1
                    overflow-x-hidden overflow-y-auto
                    py-4
                    [scrollbar-width:thin]
                    [scrollbar-color:#587C8D_transparent]
                    ${collapsed ? "px-2" : "px-3"}
                `}
            >

                {/* TRANG CHỦ */}

                <NavLink
                    to="/provider"
                    end
                    title="Trang chủ"
                    aria-label="Trang chủ"
                    className={({ isActive }) => `
                        mb-2 flex items-center
                        rounded-xl py-3
                        text-[14px] font-semibold
                        transition-colors
                        ${collapsed
                            ? "justify-center"
                            : "gap-3 px-4"
                        }
                        ${isActive
                            ? activeClass
                            : idleClass
                        }
                    `}
                >

                    <LayoutDashboard
                        size={18}
                        className="shrink-0"
                    />

                    {!collapsed && (
                        <span>Trang chủ</span>
                    )}

                </NavLink>


                {/* ============================================
                    MENU GROUPS
                ============================================ */}

                {groups.map(
                    ({
                        key,
                        title,
                        icon: Icon,
                        items,
                    }) => {

                        const active = items.some(({ to }) =>
                            isPathActive(pathname, to)
                        );

                        const open =
                            !collapsed && openGroups[key];

                        return (

                            <div
                                key={key}
                                className="mb-1.5"
                            >

                                {/* GROUP HEADER */}

                                <button
                                    type="button"
                                    onClick={() =>
                                        toggleGroup(key)
                                    }
                                    title={title}
                                    aria-label={title}
                                    aria-expanded={Boolean(open)}
                                    className={`
                                        flex w-full items-center
                                        rounded-xl py-[11px]
                                        transition-colors
                                        ${collapsed
                                            ? "justify-center"
                                            : "justify-between px-4"
                                        }
                                        ${active
                                            ? "bg-white/[0.08] text-white"
                                            : idleClass
                                        }
                                    `}
                                >

                                    <span
                                        className="
                                            flex items-center gap-3
                                        "
                                    >

                                        <Icon
                                            size={18}
                                            className="shrink-0"
                                        />

                                        {!collapsed && (

                                            <span
                                                className="
                                                    text-[13px]
                                                    font-semibold
                                                "
                                            >
                                                {title}
                                            </span>
                                        )}

                                    </span>


                                    {!collapsed && (

                                        <ChevronDown
                                            size={15}
                                            className={`
                                                shrink-0
                                                transition-transform
                                                motion-reduce:transition-none
                                                ${open
                                                    ? "rotate-180"
                                                    : ""
                                                }
                                            `}
                                        />
                                    )}

                                </button>


                                {/* SUBMENU */}

                                {open && (

                                    <div
                                        className="
                                            ml-[21px] mt-1
                                            space-y-1
                                            border-l border-white/10
                                            pl-3
                                        "
                                    >

                                        {items.map(
                                            ({
                                                to,
                                                icon: ItemIcon,
                                                title: itemTitle,
                                            }) => (

                                                <NavLink
                                                    key={to}
                                                    to={to}
                                                    title={itemTitle}
                                                    className={({
                                                        isActive,
                                                    }) => `
                                                        flex items-center
                                                        gap-2.5 rounded-lg
                                                        px-3 py-[9px]
                                                        text-[12.5px]
                                                        font-medium
                                                        transition-colors
                                                        ${isActive
                                                            ? activeClass
                                                            : subItemIdleClass
                                                        }
                                                    `}
                                                >

                                                    <ItemIcon
                                                        size={15}
                                                        className="shrink-0"
                                                    />

                                                    <span>
                                                        {itemTitle}
                                                    </span>

                                                </NavLink>
                                            )
                                        )}

                                    </div>
                                )}

                            </div>
                        );
                    }
                )}

            </nav>


            {/* ================================================
                LOGOUT FOOTER
                Giữ nguyên thao tác đăng xuất.
            ================================================ */}

            <div
                className={`
                    shrink-0 pb-4
                    ${collapsed ? "px-2" : "px-4"}
                `}
            >

                <button
                    type="button"
                    onClick={handleLogout}
                    title="Đăng xuất"
                    aria-label="Đăng xuất"
                    className={`
                        group flex w-full items-center
                        rounded-[16px]
                        border border-white/10
                        bg-white/[0.06] py-3
                        transition-colors
                        hover:bg-white/10
                        ${collapsed
                            ? "justify-center"
                            : "gap-3 px-4"
                        }
                    `}
                >

                    <LogOut
                        size={18}
                        className="
                            shrink-0 text-[#C8D9E6]
                            group-hover:text-white
                        "
                    />

                    {!collapsed && (

                        <span
                            className="
                                text-[13px] font-semibold
                                text-[#C8D9E6]
                                group-hover:text-white
                            "
                        >
                            Đăng xuất
                        </span>
                    )}

                </button>

            </div>

        </aside>
    );
}
