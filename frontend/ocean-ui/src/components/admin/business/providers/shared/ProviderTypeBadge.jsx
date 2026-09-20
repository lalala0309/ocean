import {
    Building2,
    UserRound,
} from "lucide-react";

const ProviderTypeBadge = ({
    type,
}) => {
    /*
     * =====================================================
     * ORGANIZATION
     * =====================================================
     */

    if (
        type === "Tập thể"
    ) {
        return (
            <span
                className="
                    inline-flex
                    min-w-[92px]
                    items-center
                    justify-center
                    gap-1.5
                    rounded-md
                    border
                    border-[#CBD9E6]
                    bg-[#F5F8FA]
                    px-2.5
                    py-1
                    text-xs
                    font-medium
                    text-[#2F416D]
                "
            >
                <Building2
                    size={13}
                    strokeWidth={
                        1.8
                    }
                />

                Tập thể
            </span>
        );
    }

    /*
     * =====================================================
     * INDIVIDUAL
     * =====================================================
     */

    if (
        type === "Cá nhân"
    ) {
        return (
            <span
                className="
                    inline-flex
                    min-w-[92px]
                    items-center
                    justify-center
                    gap-1.5
                    rounded-md
                    border
                    border-slate-200
                    bg-slate-50
                    px-2.5
                    py-1
                    text-xs
                    font-medium
                    text-slate-600
                "
            >
                <UserRound
                    size={13}
                    strokeWidth={
                        1.8
                    }
                />

                Cá nhân
            </span>
        );
    }

    /*
     * =====================================================
     * UNKNOWN
     * =====================================================
     */

    return (
        <span
            className="
                inline-flex
                min-w-[92px]
                items-center
                justify-center
                rounded-md
                border
                border-slate-200
                bg-slate-50
                px-2.5
                py-1
                text-xs
                font-medium
                text-slate-400
            "
        >
            Chưa xác định
        </span>
    );
};

export default ProviderTypeBadge;
