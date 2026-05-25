import {
    Bell,
    Search,
    UserRound,
    CalendarDays,
    ChevronDown,
} from "lucide-react";

export default function ProviderTopbar() {
    return (
        <header
            className="
                h-[64px]
                px-7
                bg-[#F5EFEB]/80
                border-b
                border-[#C8D9E6]
                flex
                items-center
                justify-between
                sticky
                top-0
                z-30
                backdrop-blur
            "
        >

            {/* LEFT */}
            <div>

                <p className="text-[11px] font-semibold text-[#567C8D]">
                    Provider Center
                </p>

            </div>

            {/* RIGHT */}
            <div className="flex items-center gap-2.5">

                {/* DATE */}
                <div
                    className="
                        hidden
                        xl:flex
                        items-center
                        gap-2
                        px-3.5
                        h-[42px]

                        rounded-xl
                        bg-white
                        border
                        border-[#C8D9E6]
                        shadow-sm
                    "
                >
                    <CalendarDays
                        size={16}
                        className="text-[#567C8D]"
                    />

                    <span className="text-[13px] font-semibold text-[#2F4156]">
                        Hôm nay
                    </span>

                </div>

                {/* SEARCH */}
                <div
                    className="
                        hidden
                        lg:flex
                        items-center
                        gap-3

                        px-4
                        h-[42px]

                        rounded-xl
                        bg-white
                        border
                        border-[#C8D9E6]
                        shadow-sm
                    "
                >

                    <Search
                        size={16}
                        className="text-[#567C8D]"
                    />

                    <input
                        type="text"
                        placeholder="Tìm kiếm..."
                        className="
                            w-[180px]
                            text-[13px]
                            bg-transparent
                            outline-none
                            placeholder:text-[#567C8D]
                        "
                    />

                </div>

                {/* NOTIFICATION */}
                <button
                    className="
                        relative

                        w-[42px]
                        h-[42px]

                        rounded-xl
                        bg-white
                        border
                        border-[#C8D9E6]

                        shadow-sm

                        flex
                        items-center
                        justify-center

                        hover:bg-[#C8D9E6]/20
                        transition
                    "
                >

                    <Bell
                        size={17}
                        className="text-[#2F4156]"
                    />

                    <span
                        className="
                            absolute
                            -top-1
                            -right-1

                            w-4
                            h-4

                            rounded-full

                            bg-red-500

                            text-white
                            text-[9px]

                            flex
                            items-center
                            justify-center
                        "
                    >
                        3
                    </span>

                </button>

                {/* USER */}
                <div
                    className="
                        px-3
                        h-[48px]

                        rounded-xl

                        bg-white
                        border
                        border-[#C8D9E6]

                        shadow-sm

                        flex
                        items-center
                        gap-3
                    "
                >

                    <div
                        className="
                            w-9
                            h-9

                            rounded-full

                            bg-[#C8D9E6]

                            flex
                            items-center
                            justify-center
                        "
                    >

                        <UserRound
                            size={17}
                            className="text-[#2F4156]"
                        />

                    </div>

                    <div>

                        <div className="text-[13px] font-bold text-[#2F4156] leading-none">
                            Hoàng Trâm
                        </div>

                        <div className="text-[11px] text-[#567C8D] mt-1">
                            Nhà cung cấp
                        </div>

                    </div>

                    <ChevronDown
                        size={15}
                        className="text-[#567C8D]"
                    />

                </div>

            </div>

        </header>
    );
}