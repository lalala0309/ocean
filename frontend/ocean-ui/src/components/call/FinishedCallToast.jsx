const FINISHED_LABELS = {
    REJECTED:
        "Người nhận đã từ chối cuộc gọi",

    MISSED:
        "Cuộc gọi nhỡ",

    CANCELLED:
        "Người gọi đã hủy cuộc gọi",

    ENDED:
        "Cuộc gọi đã kết thúc",
};

const FinishedCallToast = ({
    finishedCall,
}) => {
    if (!finishedCall) {
        return null;
    }

    const label =
        FINISHED_LABELS[
            finishedCall.status
        ]
        || "Cuộc gọi đã đóng";

    return (
        <div className="
            fixed bottom-5
            left-1/2 z-[9999]
            -translate-x-1/2
            rounded-xl
            bg-slate-900
            px-5 py-3
            text-sm font-semibold
            text-white
            shadow-2xl
        ">
            {label}
        </div>
    );
};

export default FinishedCallToast;