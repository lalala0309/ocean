import { useNavigate } from "react-router-dom";

import {
    resolveApiUrl,
} from "../../../api/apiClient";


export default function GuestServiceCard({
    item,
    onCloseChat,
}) {
    const navigate = useNavigate();

    const goToLogin = () => {
        onCloseChat?.();
        navigate("/login");
    };

    const rawImageUrl =
        item.imageUrl
        || item.serviceImageUrl;

    const imageUrl =
        rawImageUrl
            ? resolveApiUrl(rawImageUrl)
            : null;

    return (
        <div className="mt-2 overflow-hidden rounded-xl border border-sky/40 bg-white p-2.5 shadow-xs">
            <div className="flex gap-2.5">
                {/* Khối ảnh nhỏ gọn 1:1 */}
                <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-lg bg-beige/30 border border-sky/10">
                    {imageUrl ? (
                        <img
                            src={imageUrl}
                            alt={
                                item.serviceName
                                || item.name
                                || "Dịch vụ"
                            }
                            className="h-full w-full object-cover"
                        />
                    ) : (
                        <div className="flex h-full w-full items-center justify-center text-base bg-sky/20">
                            🧰
                        </div>
                    )}
                </div>

                {/* Khối thông tin thu nhỏ */}
                <div className="flex min-w-0 flex-1 flex-col justify-between">
                    <div>
                        <h4 className="truncate text-xs font-bold text-navy leading-snug">
                            {item.serviceName
                                || item.name
                                || "Dịch vụ phù hợp"}
                        </h4>

                        {item.name
                            && item.serviceName && (
                                <p className="mt-0.5 truncate text-[10px] font-medium text-teal">
                                    {item.name}
                                </p>
                            )}

                        {item.categoryName && (
                            <div className="mt-1">
                                <span className="inline-flex items-center rounded bg-beige px-1 py-0.2 text-[9px] font-bold text-navy border border-sky/20">
                                    {item.categoryName}
                                </span>
                            </div>
                        )}

                        {item.description && (
                            <p className="mt-1 line-clamp-1 text-[10px] text-teal/70">
                                {item.description}
                            </p>
                        )}
                    </div>

                    {/* Khối nút bấm thu nhỏ chiều cao */}
                    <div className="mt-2 flex gap-1.5">
                        <button
                            onClick={goToLogin}
                            className="flex-1 rounded-md border border-sky px-1.5 py-1 text-[10px] font-semibold text-navy bg-white transition-colors hover:bg-beige/40"
                        >
                            Chi tiết
                        </button>

                        <button
                            onClick={goToLogin}
                            className="flex-1 rounded-md bg-navy px-1.5 py-1 text-[10px] font-semibold text-white transition-all hover:opacity-90"
                        >
                            Đặt lịch
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
}
