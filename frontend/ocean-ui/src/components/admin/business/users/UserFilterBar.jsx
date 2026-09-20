import {
    RotateCcw,
    Search,
} from "lucide-react";

const UserFilterBar = ({
    keyword,
    selectedStatus,
    statusOptions,
    resultCount,
    onKeywordChange,
    onStatusChange,
    onReset,
}) => {
    return (
        <section className="rounded-lg border border-slate-200 bg-white p-3">
            <div className="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">

                <div className="relative w-full xl:max-w-[430px]">
                    <Search
                        size={16}
                        strokeWidth={1.8}
                        className="
                            pointer-events-none
                            absolute
                            left-3
                            top-1/2
                            -translate-y-1/2
                            text-slate-400
                        "
                    />

                    <input
                        type="text"
                        value={keyword}
                        onChange={(event) =>
                            onKeywordChange(
                                event.target.value
                            )
                        }
                        placeholder="Tìm mã, tên, email hoặc số điện thoại..."
                        className="
                            h-10
                            w-full
                            rounded-md
                            border
                            border-slate-200
                            bg-white
                            pl-9
                            pr-3
                            text-sm
                            text-slate-700
                            outline-none
                            transition-colors
                            placeholder:text-slate-400
                            focus:border-[#587C8D]
                        "
                    />
                </div>

                <div className="flex flex-wrap items-center gap-2">
                    {statusOptions.map(
                        (option) => {
                            const active =
                                selectedStatus ===
                                option.value;

                            return (
                                <button
                                    key={
                                        option.value
                                    }
                                    type="button"
                                    onClick={() =>
                                        onStatusChange(
                                            option.value
                                        )
                                    }
                                    className={`
                                        h-9
                                        rounded-md
                                        border
                                        px-3
                                        text-xs
                                        font-medium
                                        transition-colors
                                        ${active
                                            ? "border-[#587C8D] bg-[#587C8D] text-white"
                                            : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                                        }
                                    `}
                                >
                                    {
                                        option.label
                                    }

                                    <span
                                        className={`
                                            ml-1.5
                                            ${active
                                                ? "text-white/80"
                                                : "text-slate-400"
                                            }
                                        `}
                                    >
                                        {
                                            option.count
                                        }
                                    </span>
                                </button>
                            );
                        }
                    )}

                    <button
                        type="button"
                        onClick={onReset}
                        title="Đặt lại bộ lọc"
                        className="
                            flex
                            h-9
                            w-9
                            items-center
                            justify-center
                            rounded-md
                            border
                            border-slate-200
                            bg-white
                            text-slate-500
                            transition-colors
                            hover:bg-slate-50
                            hover:text-slate-800
                        "
                    >
                        <RotateCcw
                            size={15}
                            strokeWidth={1.8}
                        />
                    </button>
                </div>
            </div>

            {/* <div className="mt-2 text-xs text-slate-400">
                Hiển thị{" "}
                <span className="font-semibold text-slate-600">
                    {resultCount}
                </span>{" "}
                tài khoản khách hàng
            </div> */}
        </section>
    );
};

export default UserFilterBar;
