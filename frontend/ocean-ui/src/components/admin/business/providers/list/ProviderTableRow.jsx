import {
    ChevronRight,
    Mail,
    Phone,
} from "lucide-react";

import ProviderAvatar from "../shared/ProviderAvatar";
import ProviderStatusBadge from "../shared/ProviderStatusBadge";
import ProviderTypeBadge from "../shared/ProviderTypeBadge";

const ProviderTableRow = ({
    provider,
    onView,
}) => {
    if (!provider) {
        return null;
    }

    const handleView = () => {
        onView?.(
            provider
        );
    };

    return (
        <tr
            onClick={
                handleView
            }
            className="
                group
                cursor-pointer
                border-b
                border-slate-100
                bg-white
                transition-colors
                last:border-b-0
                hover:bg-[#FAF8F6]
            "
        >
            {/* =========================================
                MÃ NCC
            ========================================== */}

            <td className="whitespace-nowrap px-4 py-3.5">
                <span className="font-mono text-xs font-semibold text-[#587C8D]">
                    {provider.id ||
                        "—"}
                </span>
            </td>

            {/* =========================================
                NHÀ CUNG CẤP
            ========================================== */}

            <td className="px-4 py-3.5">
                <div className="flex min-w-[220px] items-center gap-3">
                    <ProviderAvatar
                        avatarUrl={
                            provider.avatarUrl
                        }
                        name={
                            provider.brandName
                        }
                    />

                    <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-[#172033]">
                            {provider.brandName ||
                                "Chưa cập nhật"}
                        </p>
                    </div>
                </div>
            </td>

            {/* =========================================
                MÔ HÌNH KINH DOANH
            ========================================== */}

            <td className="whitespace-nowrap px-4 py-3.5">
                <ProviderTypeBadge
                    type={
                        provider.type
                    }
                />
            </td>

            {/* =========================================
                EMAIL
            ========================================== */}

            <td className="px-4 py-3.5">
                <div className="flex min-w-[220px] items-center gap-2">
                    <Mail
                        size={14}
                        strokeWidth={
                            1.7
                        }
                        className="shrink-0 text-slate-400"
                    />

                    <span className="truncate text-sm text-slate-600">
                        {provider.email ||
                            "Chưa cập nhật"}
                    </span>
                </div>
            </td>

            {/* =========================================
                SỐ ĐIỆN THOẠI
            ========================================== */}

            <td className="whitespace-nowrap px-4 py-3.5">
                <div className="flex items-center gap-2">
                    <Phone
                        size={14}
                        strokeWidth={
                            1.7
                        }
                        className="shrink-0 text-slate-400"
                    />

                    <span className="text-sm text-slate-600">
                        {provider.phone ||
                            "Chưa cập nhật"}
                    </span>
                </div>
            </td>

            {/* =========================================
                NGÀY THAM GIA
            ========================================== */}

            <td className="whitespace-nowrap px-4 py-3.5">
                <span className="text-sm text-slate-500">
                    {provider.joinDate ||
                        "Chưa cập nhật"}
                </span>
            </td>

            {/* =========================================
                TRẠNG THÁI
            ========================================== */}

            <td className="whitespace-nowrap px-4 py-3.5">
                <ProviderStatusBadge
                    status={
                        provider.status
                    }
                />
            </td>

            {/* =========================================
                XEM CHI TIẾT
            ========================================== */}

            <td className="w-12 px-3 py-3.5 text-right">
                <ChevronRight
                    size={16}
                    strokeWidth={
                        1.7
                    }
                    className="
                        ml-auto
                        text-slate-300
                        transition-all
                        group-hover:translate-x-0.5
                        group-hover:text-[#587C8D]
                    "
                />
            </td>
        </tr>
    );
};

export default ProviderTableRow;
