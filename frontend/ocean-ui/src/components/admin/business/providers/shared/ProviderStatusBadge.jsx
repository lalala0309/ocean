import {
    Ban,
    CheckCircle2,
    Lock,
} from "lucide-react";

const ProviderStatusBadge = ({
    status,
}) => {
    if (
        status ===
        "Đang hoạt động"
    ) {
        return (
            <span className="inline-flex min-w-[108px] items-center justify-center gap-1.5 rounded-md border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-xs font-medium text-emerald-700">
                <CheckCircle2
                    size={13}
                />

                Hoạt động
            </span>
        );
    }

    if (
        status === "Tạm khóa"
    ) {
        return (
            <span className="inline-flex min-w-[108px] items-center justify-center gap-1.5 rounded-md border border-amber-200 bg-amber-50 px-2.5 py-1 text-xs font-medium text-amber-700">
                <Lock
                    size={13}
                />

                Tạm khóa
            </span>
        );
    }

    if (
        status ===
        "Khóa vĩnh viễn"
    ) {
        return (
            <span className="inline-flex min-w-[108px] items-center justify-center gap-1.5 rounded-md border border-rose-200 bg-rose-50 px-2.5 py-1 text-xs font-medium text-rose-700">
                <Ban
                    size={13}
                />

                Khóa vĩnh viễn
            </span>
        );
    }

    return (
        <span className="text-xs text-slate-400">
            Chưa xác định
        </span>
    );
};

export default ProviderStatusBadge;
