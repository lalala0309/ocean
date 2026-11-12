import {
    MapPinned,
    Star,
    Store,
} from "lucide-react";
import { useNavigate } from "react-router-dom";

import {
    resolveApiUrl,
} from "../../../api/apiClient";


const formatMoney = (value) => {
    if (
        value === null
        || value === undefined
    ) {
        return "Chưa có giá";
    }

    return (
        Number(value).toLocaleString("vi-VN")
        + "đ"
    );
};


export default function MapProviderCard({
    item,
    onCloseChat,
}) {
    const navigate = useNavigate();

    if (!item) {
        return null;
    }

    const providerId =
        item.providerId
        || item.profileId
        || item.id;

    const avatarUrl =
        item.avatarUrl
            ? resolveApiUrl(item.avatarUrl)
            : null;

    const shopName =
        item.shopName
        || "Nhà cung cấp";


    const handleViewDetail = () => {
        if (!providerId) {
            return;
        }

        onCloseChat?.();

        navigate(
            `/user/provider-store/${providerId}`
        );
    };


    const handleOpenMap = () => {
        if (
            !item.latitude
            || !item.longitude
        ) {
            return;
        }

        window.open(
            `https://www.google.com/maps?q=${item.latitude},${item.longitude}`,
            "_blank"
        );
    };


    return (
        <div className="rounded-2xl border border-slate-200 bg-white p-3 shadow-sm">
            <div className="flex gap-3">
                <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-slate-100">
                    {avatarUrl ? (
                        <img
                            src={avatarUrl}
                            alt={shopName}
                            className="h-full w-full object-cover"
                        />
                    ) : (
                        <Store
                            size={24}
                            className="text-slate-400"
                        />
                    )}
                </div>

                <div className="min-w-0 flex-1">
                    <h4 className="truncate text-sm font-bold text-[#21386A]">
                        {shopName}
                    </h4>

                    <p className="mt-1 text-xs text-slate-600">
                        {item.distanceKm != null
                            ? `${item.distanceKm} km`
                            : "Không rõ khoảng cách"}

                        {" · "}

                        từ {formatMoney(item.minPrice)}
                    </p>

                    <p className="mt-1 flex items-center gap-1 text-xs text-slate-600">
                        <Star
                            size={12}
                            className="text-amber-500"
                        />

                        {item.ratingAvg ?? 0}

                        {" · "}

                        {item.isOpen
                            ? "Đang mở cửa"
                            : "Đang đóng cửa"}
                    </p>

                    <div className="mt-3 flex gap-2">
                        <button
                            type="button"
                            onClick={handleViewDetail}
                            className="flex flex-1 items-center justify-center rounded-lg border border-[#2F416D]/30 px-3 py-2 text-xs font-semibold text-[#2F416D]"
                        >
                            Chi tiết
                        </button>

                        <button
                            type="button"
                            onClick={handleOpenMap}
                            className="flex flex-1 items-center justify-center gap-1 rounded-lg bg-[#2F416D] px-3 py-2 text-xs font-semibold text-white"
                        >
                            <MapPinned size={14} />
                            Vị trí
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
}
