import {
    Ban,
    CheckCircle2,
    Lock,
} from "lucide-react";

const UserStatusBadge = ({
    status,
}) => {
    const configs = {
        "Đang hoạt động": {
            label: "Hoạt động",
            icon: CheckCircle2,
            className:
                "border-emerald-200 bg-emerald-50 text-emerald-700",
        },

        "Tạm khóa": {
            label: "Tạm khóa",
            icon: Lock,
            className:
                "border-amber-200 bg-amber-50 text-amber-700",
        },

        "Khóa vĩnh viễn": {
            label: "Khóa vĩnh viễn",
            icon: Ban,
            className:
                "border-rose-200 bg-rose-50 text-rose-700",
        },
    };

    const config =
        configs[status] ||
        configs["Đang hoạt động"];

    const Icon = config.icon;

    return (
        <span
            className={`
                inline-flex
                min-w-[116px]
                items-center
                justify-center
                gap-1.5
                rounded-md
                border
                px-2.5
                py-1
                text-xs
                font-medium
                ${config.className}
            `}
        >
            <Icon
                size={13}
                strokeWidth={1.8}
            />

            {config.label}
        </span>
    );
};

export default UserStatusBadge;
