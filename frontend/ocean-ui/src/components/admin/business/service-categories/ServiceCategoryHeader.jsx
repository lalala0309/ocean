import {
    RefreshCcw,
} from "lucide-react";

const ServiceCategoryHeader = ({
    total = 0,
    loading = false,
    onRefresh,
}) => {
    return (
        <div
            className="
                flex
                shrink-0
                flex-wrap
                items-center
                justify-between
                gap-3
                rounded-lg
                border
                border-[#E2E8F0]
                bg-white
                px-4
                py-3
            "
        >
            <div className="min-w-0">
                <h1
                    className="
                        text-[18px]
                        font-semibold
                        tracking-tight
                        text-[#2F416D]
                    "
                >
                    Loại hình kinh doanh
                </h1>

                <p
                    className="
                        mt-1
                        text-[13px]
                        leading-5
                        text-[#64748B]
                    "
                >
                    Quản lý loại hình kinh doanh và các nhà cung cấp tương ứng.
                </p>
            </div>

            <div
                className="
                    flex
                    shrink-0
                    items-center
                    gap-2
                "
            >
                <span
                    className="
                        rounded-lg
                        border
                        border-[#CBD9E6]
                        bg-[#F8FAFC]
                        px-3
                        py-2
                        text-[12px]
                        font-medium
                        text-[#587C8D]
                    "
                >
                    {total} loại hình
                </span>

                <button
                    type="button"
                    aria-label="Làm mới danh sách"
                    title="Làm mới"
                    disabled={loading}
                    onClick={onRefresh}
                    className="
                        inline-flex
                        h-9
                        w-9
                        items-center
                        justify-center
                        rounded-lg
                        border
                        border-[#CBD9E6]
                        bg-white
                        text-[#587C8D]
                        transition
                        hover:bg-[#F5EFEB]
                        hover:text-[#2F416D]
                        disabled:cursor-not-allowed
                        disabled:opacity-50
                    "
                >
                    <RefreshCcw
                        size={15}
                        className={
                            loading
                                ? "animate-spin"
                                : ""
                        }
                    />
                </button>
            </div>
        </div>
    );
};

export default ServiceCategoryHeader;
