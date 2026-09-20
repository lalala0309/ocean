import {
    ArrowLeft,
    RefreshCw,
} from "lucide-react";

import ProviderAvatar from "../shared/ProviderAvatar";
import ProviderStatusBadge from "../shared/ProviderStatusBadge";
import ProviderTypeBadge from "../shared/ProviderTypeBadge";

const ProviderDetailHeader = ({
    provider,
    onBack,
    onRefresh,
    loading = false,
}) => {
    if (!provider) {
        return null;
    }

    return (
        <header className="flex flex-col gap-3 border-b border-slate-200 pb-4 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex items-center gap-3">
                <button
                    type="button"
                    onClick={
                        onBack
                    }
                    aria-label="Quay lại"
                    className="flex h-9 w-9 items-center justify-center rounded-md border border-slate-200 bg-white text-slate-500 hover:bg-slate-50"
                >
                    <ArrowLeft
                        size={16}
                    />
                </button>

                <ProviderAvatar
                    avatarUrl={
                        provider.avatarUrl
                    }
                    name={
                        provider.brandName
                    }
                    size="lg"
                />

                <div>
                    <p className="text-xs text-[#587C8D]">
                        {provider.id}
                    </p>

                    <h1 className="text-xl font-semibold text-[#172033]">
                        {provider.brandName}
                    </h1>

                    <div className="mt-1 flex flex-wrap items-center gap-2">
                        <ProviderTypeBadge
                            type={
                                provider.type
                            }
                        />

                        <ProviderStatusBadge
                            status={
                                provider.status
                            }
                        />
                    </div>
                </div>
            </div>

            {onRefresh && (
                <button
                    type="button"
                    onClick={
                        onRefresh
                    }
                    disabled={
                        loading
                    }
                    className="flex h-9 items-center gap-2 rounded-md border border-slate-200 bg-white px-3 text-xs font-medium text-slate-600 hover:bg-slate-50"
                >
                    <RefreshCw
                        size={14}
                        className={
                            loading
                                ? "animate-spin"
                                : ""
                        }
                    />

                    Làm mới
                </button>
            )}
        </header>
    );
};

export default ProviderDetailHeader;
