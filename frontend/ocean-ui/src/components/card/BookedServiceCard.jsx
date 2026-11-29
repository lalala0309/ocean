
import {
    ArrowUpRight,
    ImageOff,
    RefreshCw,
    Store,
} from "lucide-react";

import { useNavigate } from "react-router-dom";
import { resolveApiUrl } from "../../utils/apiUrl";

export default function BookedServiceCard({ booking }) {
    const navigate = useNavigate();

    // THÔNG TIN DỊCH VỤ
    const serviceId =
        booking?.serviceId ??
        booking?.service?.serviceId;

    const serviceName =
        booking?.serviceName ??
        booking?.service?.name ??
        "Dịch vụ";

    // THÔNG TIN GÓI
    const packageName =
        booking?.packageName ??
        booking?.servicePackageName ??
        booking?.package?.name ??
        booking?.servicePackage?.name ??
        "";

    // NHÀ CUNG CẤP
    const providerName =
        booking?.providerName ??
        booking?.provider?.shopName ??
        booking?.provider?.name ??
        "";

    const providerAvatar = resolveApiUrl(
        booking?.providerAvatarUrl ??
        booking?.providerAvatar ??
        booking?.provider?.avatarUrl ??
        booking?.provider?.avatar
    );

    // ẢNH DỊCH VỤ
    const serviceImage = resolveApiUrl(
        booking?.serviceImage ??
        booking?.serviceImageUrl ??
        booking?.imageUrl ??
        booking?.service?.imageUrl
    );

    const handleRebook = () => {
        if (serviceId == null) return;

        navigate(`/user/service/${serviceId}`);
    };

    return (
        <article
            className="
                group relative flex h-[104px] w-full min-w-0
                items-center gap-3 overflow-hidden
                rounded-[16px]
                border border-[#DDE5EC]
                bg-white p-2

                shadow-[0_3px_12px_rgba(47,65,109,0.04)]
                transition-all duration-300 ease-out

                hover:-translate-y-0.5
                hover:border-[#A7C0CF]
                hover:shadow-[0_10px_26px_rgba(47,65,109,0.11)]
            "
        >
            {/* ẢNH DỊCH VỤ */}
            <div
                className="
                    relative h-[86px] w-[86px] shrink-0
                    overflow-hidden rounded-[12px]
                    bg-[#EAF1F5]
                "
            >
                {serviceImage ? (
                    <img
                        src={serviceImage}
                        alt={serviceName}
                        loading="lazy"
                        className="
                            h-full w-full object-cover
                            transition-transform duration-500
                            group-hover:scale-[1.07]
                        "
                    />
                ) : (
                    <div className="flex h-full w-full items-center justify-center">
                        <ImageOff
                            size={23}
                            className="text-[#A7BBCB]"
                        />
                    </div>
                )}

                {/* Viền sáng nhẹ trên hình */}
                <div className="pointer-events-none absolute inset-0 rounded-[12px] ring-1 ring-inset ring-white/20" />
            </div>

            {/* NỘI DUNG */}
            <div className="flex h-full min-w-0 flex-1 flex-col justify-between py-1">

                {/* TÊN DỊCH VỤ + GÓI */}
                <div className="min-w-0">
                    <h3
                        title={serviceName}
                        className="
                            truncate text-[14px] font-bold
                            leading-[19px] tracking-[-0.01em]
                            text-[#2F416D]
                            transition-colors duration-200
                            group-hover:text-[#587C8D]
                        "
                    >
                        {serviceName}
                    </h3>

                    {packageName && (
                        <div className="mt-1.5 flex min-w-0">
                            <span
                                title={packageName}
                                className="
                                    inline-block max-w-full truncate
                                    rounded-full bg-[#EAF1F5]
                                    px-2 py-[3px]
                                    text-[10px] font-medium
                                    leading-[14px] text-[#587C8D]
                                "
                            >
                                {packageName}
                            </span>
                        </div>
                    )}
                </div>

                {/* NHÀ CUNG CẤP + ĐẶT LẠI */}
                <div className="flex min-w-0 items-center justify-between gap-2">

                    {/* NHÀ CUNG CẤP */}
                    <div className="flex min-w-0 flex-1 items-center gap-1.5">
                        <div
                            className="
                                flex h-[25px] w-[25px] shrink-0
                                items-center justify-center
                                overflow-hidden rounded-full
                                border-2 border-white
                                bg-[#EAF1F5]
                                shadow-[0_1px_5px_rgba(47,65,109,0.13)]
                            "
                        >
                            {providerAvatar ? (
                                <img
                                    src={providerAvatar}
                                    alt={providerName || "Nhà cung cấp"}
                                    loading="lazy"
                                    className="h-full w-full object-cover"
                                />
                            ) : (
                                <Store
                                    size={12}
                                    className="text-[#587C8D]"
                                />
                            )}
                        </div>

                        <span
                            title={providerName}
                            className="
                                min-w-0 truncate
                                text-[11px] font-medium
                                text-[#718096]
                            "
                        >
                            {providerName || "Nhà cung cấp"}
                        </span>
                    </div>

                    {/* NÚT ĐẶT LẠI */}
                    <button
                        type="button"
                        onClick={handleRebook}
                        disabled={serviceId == null}
                        aria-label={`Đặt lại dịch vụ ${serviceName}`}
                        className="
                            group/rebook inline-flex h-[31px]
                            shrink-0 items-center justify-center
                            gap-1.5 rounded-full
                            bg-[#2F416D] px-3

                            text-[10px] font-semibold
                            text-white

                            shadow-[0_3px_8px_rgba(47,65,109,0.16)]
                            transition-all duration-300

                            hover:bg-[#587C8D]
                            hover:shadow-[0_5px_12px_rgba(88,124,141,0.25)]

                            active:scale-95

                            disabled:cursor-not-allowed
                            disabled:opacity-40
                        "
                    >
                        <RefreshCw
                            size={12}
                            strokeWidth={2}
                            className="
                                transition-transform duration-300
                                group-hover/rebook:rotate-45
                            "
                        />

                        <span>Đặt lại</span>

                    </button>
                </div>
            </div>
        </article>
    );
}
