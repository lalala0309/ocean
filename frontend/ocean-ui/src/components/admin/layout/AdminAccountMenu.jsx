import {
    ChevronDown,
    LogOut,
    UserRound,
} from "lucide-react";

import {
    useEffect,
    useRef,
    useState,
} from "react";

import {
    useNavigate,
} from "react-router-dom";

import {
    logout,
} from "../../Logout";

const AdminAccountMenu = () => {
    const navigate =
        useNavigate();

    const [
        open,
        setOpen,
    ] = useState(false);

    const menuRef =
        useRef(null);

    useEffect(() => {
        const handleOutside = (
            event,
        ) => {
            if (
                menuRef.current &&
                !menuRef.current.contains(
                    event.target,
                )
            ) {
                setOpen(false);
            }
        };

        document.addEventListener(
            "mousedown",
            handleOutside,
        );

        return () => {
            document.removeEventListener(
                "mousedown",
                handleOutside,
            );
        };
    }, []);

    const handleLogout =
        () => {
            logout();

            navigate(
                "/login",
            );
        };

    return (
        <div
            ref={menuRef}
            className="relative"
        >
            {/* =====================
                ACCOUNT TRIGGER
            ====================== */}

            <button
                type="button"
                onClick={() => {
                    setOpen(
                        (prev) =>
                            !prev,
                    );
                }}
                className="
                    flex h-10
                    items-center
                    gap-2.5

                    rounded-lg

                    px-2.5

                    text-left

                    transition-colors
                    duration-150

                    hover:bg-white/10
                "
            >
                <div
                    className="
                        flex h-8 w-8
                        shrink-0
                        items-center
                        justify-center

                        rounded-full

                        border
                        border-white/20

                        bg-white/15

                        text-[11px]
                        font-semibold
                        text-white
                    "
                >
                    AD
                </div>

                <div className="hidden min-w-0 text-left md:block">
                    <div
                        className="
                            max-w-[160px]
                            truncate

                            text-[13px]
                            font-semibold
                            leading-[17px]

                            text-white
                        "
                    >
                        Quản trị viên
                    </div>

                    <div
                        className="
                            mt-[1px]
                            max-w-[160px]
                            truncate

                            text-[11px]
                            font-medium
                            leading-[15px]

                            text-sky/75
                        "
                    >
                        admin@ocean.com
                    </div>
                </div>

                <ChevronDown
                    size={14}
                    strokeWidth={1.8}
                    className={`
                        hidden
                        shrink-0
                        text-sky/70
                        transition-transform
                        duration-150
                        md:block

                        ${open
                            ? "rotate-180"
                            : ""
                        }
                    `}
                />
            </button>

            {/* =====================
                DROPDOWN
            ====================== */}

            {open ? (
                <div
                    className="
                        absolute
                        right-0
                        mt-2

                        w-64

                        overflow-hidden

                        rounded-xl

                        border
                        border-slate-200

                        bg-white

                        p-1.5

                        shadow-xl
                    "
                >
                    <div className="border-b border-slate-100 px-3 py-2.5">
                        <div className="text-sm font-semibold text-slate-800">
                            Quản trị viên
                        </div>

                        <div className="mt-0.5 truncate text-xs text-slate-400">
                            admin@ocean.com
                        </div>
                    </div>

                    <button
                        type="button"
                        onClick={() => {
                            setOpen(false);

                            console.log(
                                "Mở hồ sơ quản trị viên",
                            );
                        }}
                        className="
                            mt-1
                            flex w-full
                            items-center
                            gap-2.5

                            rounded-lg

                            px-3
                            py-2.5

                            text-left
                            text-[13px]
                            font-medium
                            text-slate-600

                            transition-colors

                            hover:bg-slate-50
                            hover:text-slate-900
                        "
                    >
                        <UserRound
                            size={16}
                            strokeWidth={1.8}
                        />

                        Hồ sơ quản trị
                    </button>

                    <button
                        type="button"
                        onClick={
                            handleLogout
                        }
                        className="
                            flex w-full
                            items-center
                            gap-2.5

                            rounded-lg

                            px-3
                            py-2.5

                            text-left
                            text-[13px]
                            font-medium
                            text-rose-600

                            transition-colors

                            hover:bg-rose-50
                        "
                    >
                        <LogOut
                            size={16}
                            strokeWidth={1.8}
                        />

                        Đăng xuất
                    </button>
                </div>
            ) : null}
        </div>
    );
};

export default AdminAccountMenu;
