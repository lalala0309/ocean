import {
    ChevronLeft,
} from "lucide-react";


export default function ServiceDetailHeader({
    service,
    onBack,
}) {
    if (!service) {
        return null;
    }

    return (
        <header
            className="
                flex min-h-[58px]
                items-center
                justify-between
                gap-4
                border-b
                border-slate-200
                bg-white
                px-1
            "
        >
            <div
                className="
                    flex min-w-0
                    items-center
                    gap-2

                "
            >
                <button
                    type="button"
                    onClick={onBack}
                    aria-label="Quay lại"
                    className="
                        flex h-9 w-9
                        shrink-0
                        items-center
                        justify-center
                        rounded-md
                        text-slate-500
                        transition
                        hover:bg-slate-100
                        hover:text-[#2F416D]
                    "
                >
                    <ChevronLeft
                        size={24}
                        strokeWidth={2}
                    />
                </button>

                <div className="min-w-0">
                    <h1
                        className="
                            truncate
                            text-lg
                            font-semibold
                            leading-6
                            text-[#172033]
                        "
                    >
                        {service.name}
                    </h1>

                    <div
                        className="
                            flex items-center
                            gap-2
                            text-xs
                            text-slate-500
                        "
                    >
                        <span>
                            Dịch vụ
                        </span>
                        <span>
                            #{service.serviceId}
                        </span>
                    </div>
                </div>
            </div>

            <span
                className={`
                    shrink-0
                    rounded-md
                    px-2.5 py-1.5
                    text-xs
                    font-medium
                    ${service.isActive
                        ? "bg-emerald-50 text-emerald-700"
                        : "bg-slate-100 text-slate-600"
                    }
                `}
            >
                {service.isActive
                    ? "Đang hoạt động"
                    : "Ngừng hoạt động"}
            </span>
        </header>
    );
}
