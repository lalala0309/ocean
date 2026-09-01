import {
    Building2,
    CalendarCheck2,
    MapPin,
    Star,
    Users,
} from "lucide-react";

import ProviderStatusBadge from "./ProviderStatusBadge";

function getInitials(name = "") {
    return name
        .split(" ")
        .filter(Boolean)
        .slice(-2)
        .map((part) => part[0])
        .join("")
        .toUpperCase();
}

export default function ProviderTableRow({
    provider,
    onClick,
}) {
    const isOrganization =
        provider.providerType === "ORGANIZATION";

    return (
        <button
            type="button"
            onClick={onClick}
            className="w-full text-left transition hover:bg-slate-50"
        >
            <div className="grid grid-cols-[minmax(260px,2fr)_minmax(170px,1.2fr)_minmax(150px,1fr)_minmax(130px,.8fr)_minmax(120px,.7fr)] items-center gap-4 px-5 py-4">

                {/* Provider */}
                <div className="flex min-w-0 items-center gap-3">
                    {provider.avatarUrl ? (
                        <img
                            src={provider.avatarUrl}
                            alt={provider.ownerName}
                            className="h-10 w-10 shrink-0 rounded-xl object-cover"
                        />
                    ) : isOrganization ? (
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-sky">
                            <Building2
                                size={19}
                                className="text-primary"
                            />
                        </div>
                    ) : (
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-sky text-sm font-semibold text-primary">
                            {getInitials(provider.ownerName)}
                        </div>
                    )}

                    <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-text">
                            {provider.providerName}
                        </p>

                        <p className="mt-0.5 truncate text-xs text-text-secondary">
                            {provider.ownerName} · NCC{provider.providerId}
                        </p>
                    </div>
                </div>

                {/* Category + location */}
                <div className="min-w-0">
                    <p className="truncate text-sm text-text">
                        {provider.categoryName}
                    </p>

                    <div className="mt-1 flex items-center gap-1.5 text-xs text-text-secondary">
                        <MapPin size={13} />
                        <span className="truncate">
                            {provider.address}
                        </span>
                    </div>
                </div>

                {/* Performance */}
                <div className="flex items-center gap-4">
                    <div>
                        <div className="flex items-center gap-1">
                            <Star
                                size={14}
                                className="fill-amber-400 text-amber-400"
                            />

                            <span className="text-sm font-medium text-text">
                                {provider.rating.toFixed(1)}
                            </span>
                        </div>

                        <p className="mt-0.5 text-xs text-text-secondary">
                            {provider.reviewCount} đánh giá
                        </p>
                    </div>

                    <div>
                        <div className="flex items-center gap-1">
                            <CalendarCheck2
                                size={14}
                                className="text-text-secondary"
                            />

                            <span className="text-sm text-text">
                                {provider.bookingCount}
                            </span>
                        </div>

                        <p className="mt-0.5 text-xs text-text-secondary">
                            lượt đặt
                        </p>
                    </div>
                </div>

                {/* Type */}
                <div>
                    <span className="text-xs text-text-secondary">
                        Loại
                    </span>

                    <p className="mt-1 text-sm text-text">
                        {isOrganization ? "Tổ chức" : "Cá nhân"}
                    </p>

                    {isOrganization && (
                        <div className="mt-1 flex items-center gap-1 text-xs text-text-secondary">
                            <Users size={12} />
                            {provider.staffCount} nhân viên
                        </div>
                    )}
                </div>

                {/* Status */}
                <div className="flex justify-end">
                    <ProviderStatusBadge
                        status={provider.status}
                    />
                </div>
            </div>
        </button>
    );
}
