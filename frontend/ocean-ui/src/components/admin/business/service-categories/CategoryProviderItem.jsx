import {
    Building2,
    ChevronRight,
    UserRound,
} from "lucide-react";

import {
    resolveProviderFileUrl,
} from "../../../../api/ProviderApi";

const CategoryProviderItem = ({
    provider,
    onClick,
}) => {
    const organization =
        provider.providerType ===
        "ORGANIZATION";

    const avatar =
        provider.avatarUrl
            ? resolveProviderFileUrl(
                  provider.avatarUrl
              )
            : "/default-avatar.png";

    return (
        <button
            type="button"
            onClick={() =>
                onClick(provider)
            }
            className="
                group
                grid
                w-full
                min-w-0
                grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)_92px_32px]
                items-center
                border-b
                border-[#E2E8F0]
                bg-white
                text-left

                transition-colors
                duration-150

                hover:bg-[#F8FAFC]
            "
        >
            <div
                className="
                    flex
                    min-w-0
                    items-center
                    gap-2
                    border-r
                    border-[#E2E8F0]
                    px-2.5
                    py-2
                "
            >
                <img
                    src={avatar}
                    alt={
                        provider.shopName ||
                        provider.ownerFullName ||
                        "Nhà cung cấp"
                    }
                    onError={(event) => {
                        event.currentTarget.onerror =
                            null;

                        event.currentTarget.src =
                            "/default-avatar.png";
                    }}
                    className="
                        h-8
                        w-8
                        shrink-0
                        rounded-full
                        border
                        border-[#D7E0E8]
                        bg-white
                        object-cover
                    "
                />

                <span
                    className="
                        min-w-0
                        truncate
                        text-[12px]
                        font-medium
                        text-[#172033]
                    "
                >
                    {provider.shopName ||
                        provider.ownerFullName ||
                        "Nhà cung cấp"}
                </span>
            </div>

            <div
                className="
                    min-w-0
                    border-r
                    border-[#E2E8F0]
                    px-2.5
                    py-2.5
                "
            >
                <span
                    className="
                        block
                        truncate
                        text-[12px]
                        text-[#475569]
                    "
                >
                    {provider.ownerFullName ||
                        "—"}
                </span>
            </div>

            <div
                className="
                    min-w-0
                    border-r
                    border-[#E2E8F0]
                    px-2
                    py-2.5
                "
            >
                <span
                    className="
                        inline-flex
                        max-w-full
                        items-center
                        gap-1
                        truncate
                        text-[11px]
                        font-medium
                        text-[#587C8D]
                    "
                >
                    {organization ? (
                        <Building2
                            size={11}
                            className="shrink-0"
                        />
                    ) : (
                        <UserRound
                            size={11}
                            className="shrink-0"
                        />
                    )}

                    <span className="truncate">
                        {organization
                            ? "Tập thể"
                            : "Cá nhân"}
                    </span>
                </span>
            </div>

            <div
                className="
                    flex
                    items-center
                    justify-center
                "
            >
                <ChevronRight
                    size={14}
                    className="
                        text-[#94A3B8]
                        transition-all
                        duration-150
                        group-hover:translate-x-0.5
                        group-hover:text-[#2F416D]
                    "
                />
            </div>
        </button>
    );
};

export default CategoryProviderItem;
