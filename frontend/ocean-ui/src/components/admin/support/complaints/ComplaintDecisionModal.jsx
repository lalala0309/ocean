import { X } from "lucide-react";
import { useEffect, useState } from "react";

export default function ComplaintDecisionModal({
    open,
    decision,
    loading,
    onClose,
    onConfirm,
}) {
    const [providerAction, setProviderAction] = useState("RECORD_VIOLATION");
    const [decisionNote, setDecisionNote] = useState("");
    const [suspendDays, setSuspendDays] = useState(7);

    useEffect(() => {
        if (!open) return;

        setProviderAction("RECORD_VIOLATION");
        setDecisionNote("");
        setSuspendDays(7);
    }, [open, decision]);

    if (!open) return null;

    const approved = decision === "APPROVED_COMPLAINT";

    const handleConfirm = () => {
        const note = decisionNote.trim();

        if (!note) {
            window.alert("Vui lòng nhập ghi chú quyết định.");
            return;
        }

        const penaltyTypeMap = {
            RECORD_VIOLATION: "WARNING",
            TEMPORARY_BAN: "TEMPORARY_SUSPENSION",
            PERMANENT_BAN: "PERMANENT_BAN",
        };

        const accountStatus =
            approved && providerAction === "TEMPORARY_BAN"
                ? "SUSPENDED"
                : approved && providerAction === "PERMANENT_BAN"
                    ? "BANNED"
                    : null;

        onConfirm({
            decision,
            penaltyType: approved ? penaltyTypeMap[providerAction] : null,
            accountStatus,
            suspendDays:
                approved && providerAction === "TEMPORARY_BAN"
                    ? Number(suspendDays)
                    : null,
            decisionNote: note,
        });
    };

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-navy/30 p-4">
            <div className="w-full max-w-[500px] overflow-hidden rounded-md border border-sky bg-white shadow-xl">
                <div className="flex h-11 items-center justify-between border-b border-sky px-4">
                    <div>
                        <h2 className="text-[14px] font-bold text-navy">
                            {approved ? "Chấp nhận khiếu nại" : "Từ chối khiếu nại"}
                        </h2>
                    </div>

                    <button
                        type="button"
                        onClick={onClose}
                        className="flex h-7 w-7 items-center justify-center rounded text-teal hover:bg-beige hover:text-navy"
                    >
                        <X size={15} />
                    </button>
                </div>

                <div className="max-h-[75vh] overflow-y-auto p-4">
                    {approved && (
                        <div>
                            <label className="text-[12px] font-semibold text-navy">
                                Biện pháp xử lý nhà cung cấp
                            </label>

                            <div className="mt-2 overflow-hidden rounded-md border border-sky">
                                <label className="flex cursor-pointer items-start gap-2 border-b border-sky px-3 py-2.5 hover:bg-slate-50">
                                    <input
                                        type="radio"
                                        name="providerAction"
                                        checked={providerAction === "RECORD_VIOLATION"}
                                        onChange={() => setProviderAction("RECORD_VIOLATION")}
                                        className="mt-0.5 accent-navy"
                                    />

                                    <div>
                                        <p className="text-[12px] font-semibold text-navy">
                                            Ghi nhận vi phạm
                                        </p>

                                        <p className="mt-0.5 text-[11px] text-teal">
                                            Lưu lịch sử vi phạm, không khóa tài khoản.
                                        </p>
                                    </div>
                                </label>

                                <label className="flex cursor-pointer items-start gap-2 border-b border-sky px-3 py-2.5 hover:bg-slate-50">
                                    <input
                                        type="radio"
                                        name="providerAction"
                                        checked={providerAction === "TEMPORARY_BAN"}
                                        onChange={() => setProviderAction("TEMPORARY_BAN")}
                                        className="mt-0.5 accent-navy"
                                    />

                                    <div className="flex-1">
                                        <p className="text-[12px] font-semibold text-navy">
                                            Tạm khóa nhà cung cấp
                                        </p>

                                        <p className="mt-0.5 text-[11px] text-teal">
                                            Tạm ngừng quyền hoạt động trong thời gian xác định.
                                        </p>
                                    </div>
                                </label>

                                <label className="flex cursor-pointer items-start gap-2 px-3 py-2.5 hover:bg-slate-50">
                                    <input
                                        type="radio"
                                        name="providerAction"
                                        checked={providerAction === "PERMANENT_BAN"}
                                        onChange={() => setProviderAction("PERMANENT_BAN")}
                                        className="mt-0.5 accent-navy"
                                    />

                                    <div>
                                        <p className="text-[12px] font-semibold text-navy">
                                            Khóa vĩnh viễn
                                        </p>

                                        <p className="mt-0.5 text-[11px] text-teal">
                                            Khóa toàn bộ quyền hoạt động của nhà cung cấp.
                                        </p>
                                    </div>
                                </label>
                            </div>

                            {providerAction === "TEMPORARY_BAN" && (
                                <div className="mt-2">
                                    <label className="text-[11px] font-semibold text-navy">
                                        Thời gian tạm khóa
                                    </label>

                                    <select
                                        value={suspendDays}
                                        onChange={(event) => setSuspendDays(event.target.value)}
                                        className="mt-1 h-8 w-full rounded-md border border-sky bg-white px-2.5 text-[12px] font-medium text-navy outline-none focus:border-teal"
                                    >
                                        <option value={3}>3 ngày</option>
                                        <option value={7}>7 ngày</option>
                                        <option value={14}>14 ngày</option>
                                        <option value={30}>30 ngày</option>
                                    </select>
                                </div>
                            )}
                        </div>
                    )}

                    <div className={approved ? "mt-3" : ""}>
                        <div className="flex items-center justify-between">
                            <label className="text-[12px] font-semibold text-navy">
                                Ghi chú quyết định
                            </label>

                            <span className="text-[10px] text-teal">
                                {decisionNote.length}/500
                            </span>
                        </div>

                        <textarea
                            rows={4}
                            maxLength={500}
                            value={decisionNote}
                            onChange={(event) => setDecisionNote(event.target.value)}
                            placeholder="Nhập lý do hoặc ghi chú xử lý..."
                            className="mt-1.5 w-full resize-none rounded-md border border-sky px-3 py-2 text-[12px] leading-5 text-navy outline-none placeholder:text-teal/50 focus:border-teal"
                        />
                    </div>
                </div>

                <div className="flex h-12 items-center justify-end gap-2 border-t border-sky bg-slate-50/50 px-4">
                    <button
                        type="button"
                        onClick={onClose}
                        disabled={loading}
                        className="h-8 rounded-md border border-sky bg-white px-4 text-[11px] font-semibold text-navy hover:bg-beige"
                    >
                        Hủy
                    </button>

                    <button
                        type="button"
                        onClick={handleConfirm}
                        disabled={loading}
                        className={`h-8 rounded-md px-4 text-[11px] font-semibold text-white disabled:opacity-50 ${approved
                            ? "bg-emerald-600 hover:bg-emerald-700"
                            : "bg-rose-600 hover:bg-rose-700"
                            }`}
                    >
                        {loading ? "Đang xử lý..." : "Xác nhận"}
                    </button>
                </div>
            </div>
        </div>
    );
}
