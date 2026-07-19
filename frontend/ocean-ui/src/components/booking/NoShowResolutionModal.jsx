import {
    AlertTriangle,
    Info,
    Phone,
    PhoneMissed,
    X,
} from "lucide-react";
export default function NoShowResolutionModal({
    order,
    resolving,
    warning,
    onClose,
    onConfirm,
}) {
    if (!order) {
        return null;
    }

    return (
        <div className="
            fixed inset-0 z-[70]
            flex items-center justify-center
            bg-black/60 p-4
            backdrop-blur-sm
        ">
            <div className="
                flex max-h-[90vh]
                w-full max-w-lg
                flex-col overflow-hidden
                rounded-2xl bg-white
                shadow-2xl
            ">
                {/* Header */}
                <div className="
                    flex shrink-0
                    items-center justify-between
                    bg-[#2F416D]
                    px-5 py-4 text-white
                ">
                    <div>
                        <p className="text-sm font-extrabold">
                            Kết thúc đơn
                        </p>

                        <p className="mt-0.5 text-[11px] text-white/70">
                            Đơn #{order.booking_id ?? order.bookingId}
                        </p>
                    </div>

                    <button
                        type="button"
                        onClick={onClose}
                        disabled={resolving}
                        className="
                            rounded-lg p-1.5
                            text-white/80 transition
                            hover:bg-white/10
                            hover:text-white
                            disabled:cursor-not-allowed
                            disabled:opacity-50
                        "
                    >
                        <X size={18} />
                    </button>
                </div>

                {/* Content */}
                <div className="
                    flex-1 space-y-4
                    overflow-y-auto p-4
                ">
                    {/* Cảnh báo thiếu bằng chứng */}
                    {warning && (
                        <div className="
                            rounded-xl
                            border border-amber-300
                            bg-amber-50
                            px-4 py-3
                        ">
                            <div className="flex items-start gap-3">
                                <div className="
                                    flex h-9 w-9 shrink-0
                                    items-center justify-center
                                    rounded-full
                                    bg-amber-100
                                    text-amber-700
                                ">
                                    <AlertTriangle size={18} />
                                </div>

                                <div className="min-w-0">
                                    <p className="
                                        text-sm font-extrabold
                                        text-amber-800
                                    ">
                                        Chưa đủ bằng chứng cuộc gọi
                                    </p>

                                    <p className="
                                        mt-1 text-[11px]
                                        leading-relaxed
                                        text-amber-700
                                    ">
                                        {warning}
                                    </p>
                                </div>
                            </div>
                        </div>
                    )}

                    <div className="flex items-start gap-2">
                        <Info
                            size={15}
                            className="mt-0.5 shrink-0 text-blue-500"
                        />

                        <p className="text-[11px] leading-relaxed text-slate-500">
                            Hệ thống sẽ tự đối chiếu thời gian chờ và lịch sử cuộc gọi
                            trước khi xác nhận khách không tiếp nhận dịch vụ.
                        </p>
                    </div>
                    <div
                        className="
                            rounded-xl
                            border
                            border-rose-200
                            bg-rose-50
                            p-4
                        "
                    >
                        <div className="flex items-start gap-3">

                            <div
                                className="
                                    flex h-10 w-10
                                    items-center
                                    justify-center
                                    rounded-full
                                    bg-rose-100
                                    text-rose-700
                                "
                            >
                                <AlertTriangle size={18}/>
                            </div>

                            <div>

                                <p
                                    className="
                                        text-sm
                                        font-extrabold
                                        text-rose-700
                                    "
                                >
                                    Khách hàng không tiếp nhận dịch vụ
                                </p>

                                <p
                                    className="
                                        mt-2
                                        text-[11px]
                                        leading-relaxed
                                        text-slate-600
                                    "
                                >
                                    Bạn muốn xác nhận và kết thúc đơn?

                                    Hệ thống sẽ tự kiểm tra
                                    lịch sử cuộc gọi và
                                    quyết định kết quả BOOM.
                                </p>

                            </div>

                        </div>
                    </div>
                    <div className="flex justify-end gap-2 pt-2">

                        <button
                            type="button"
                            onClick={onClose}
                            disabled={resolving}
                            className="
                                rounded-lg
                                border
                                border-slate-300
                                bg-white
                                px-4
                                py-2
                                text-xs
                                font-bold
                            "
                        >
                            Hủy
                        </button>

                        <button
                            type="button"
                            onClick={onConfirm}
                            disabled={resolving}
                            className="
                                rounded-lg
                                bg-rose-600
                                px-4
                                py-2
                                text-xs
                                font-bold
                                text-white
                            "
                        >
                            {resolving
                                ? "Đang kiểm tra..."
                                : "Đồng ý"}
                        </button>

                    </div>
                </div>
            </div>
        </div>
    );
}