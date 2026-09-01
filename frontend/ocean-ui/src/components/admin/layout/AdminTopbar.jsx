import {
    Menu,
    Search,
} from "lucide-react";

import Logo from "../../../assets/images/logo.png";

import AdminAccountMenu from "./AdminAccountMenu";
import AdminNotificationBell from "./AdminNotificationBell";

const AdminTopbar = ({
    sidebarCollapsed,
    onToggleSidebar,
}) => {
    return (
        <header
            className="
                relative z-40
                flex h-14
                shrink-0
                items-center
                border-b
                border-white/10
                bg-navy
                px-3
            "
        >
            {/* =====================
                BRAND
            ====================== */}

            <div
                className="
                    flex w-[240px]
                    shrink-0
                    items-center
                "
            >
                <button
                    type="button"
                    onClick={
                        onToggleSidebar
                    }
                    aria-label={
                        sidebarCollapsed
                            ? "Mở thanh điều hướng"
                            : "Thu gọn thanh điều hướng"
                    }
                    className="
                        mr-2
                        flex h-9 w-9
                        shrink-0
                        items-center
                        justify-center
                        rounded-lg

                        text-sky

                        transition-colors
                        duration-150

                        hover:bg-white/10
                        hover:text-white
                    "
                >
                    <Menu
                        size={19}
                        strokeWidth={1.9}
                    />
                </button>

                {/* Logo + tên luôn hiển thị */}
                <div className="ml-2 flex min-w-0 items-center">
                    <img
                        src={Logo}
                        alt="Ocean"
                        className="
                            h-11 w-11
                            shrink-0
                            object-contain
                        "
                    />

                    <div className="min-w-0">
                        <div
                            className="
                                truncate
                                text-[18px]
                                font-bold
                                tracking-tight
                                text-white
                            "
                        >
                            Ocean
                        </div>

                        <div
                            className="
                                -mt-0.5
                                text-[9px]
                                font-medium
                                uppercase
                                tracking-[0.08em]
                                text-sky/70
                            "
                        >
                            Admin
                        </div>
                    </div>
                </div>
            </div>

            {/* =====================
                SEARCH
            ====================== */}

            <div
                className="
                    flex min-w-0
                    flex-1
                    justify-center
                    px-4
                "
            >
                <div
                    className="
                        flex h-9
                        w-full
                        max-w-[620px]
                        items-center
                        gap-2

                        rounded-lg

                        border
                        border-white/15

                        bg-white/10

                        px-3

                        transition-colors
                        duration-150

                        hover:bg-white/[0.13]

                        focus-within:border-sky/50
                        focus-within:bg-white/[0.14]
                    "
                >
                    <Search
                        size={17}
                        strokeWidth={1.8}
                        className="
                            shrink-0
                            text-sky/70
                        "
                    />

                    <input
                        type="text"
                        placeholder="Tìm kiếm trong Ocean Admin"
                        className="
                            min-w-0
                            flex-1

                            bg-transparent

                            text-[13px]
                            text-white

                            outline-none

                            placeholder:text-sky/60
                        "
                    />

                    <div
                        className="
                            hidden
                            items-center
                            gap-1

                            text-[10px]
                            text-sky/60

                            lg:flex
                        "
                    >
                        <kbd
                            className="
                                rounded
                                border
                                border-white/15
                                bg-white/10
                                px-1.5
                                py-0.5
                                text-sky/80
                            "
                        >
                            Ctrl
                        </kbd>

                        <kbd
                            className="
                                rounded
                                border
                                border-white/15
                                bg-white/10
                                px-1.5
                                py-0.5
                                text-sky/80
                            "
                        >
                            K
                        </kbd>
                    </div>
                </div>
            </div>

            {/* =====================
                RIGHT ACTIONS
            ====================== */}

            <div
                className="
                    flex
                    shrink-0
                    items-center
                    gap-1
                "
            >
                <AdminNotificationBell />

                <div
                    className="
                        mx-2
                        h-6
                        w-px
                        bg-white/15
                    "
                />

                <AdminAccountMenu />
            </div>
        </header>
    );
};

export default AdminTopbar;
