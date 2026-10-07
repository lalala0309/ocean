import {
    Ban,
    CircleCheckBig,
    LockKeyhole,
    ShieldCheck,
    TriangleAlert,
    UserRoundX,
} from "lucide-react";
import { useMemo, useState } from "react";

const ICONS = {
    SHIELD_CHECK: ShieldCheck,
    LOCK_KEYHOLE: LockKeyhole,
    BAN: Ban,
    TRIANGLE_ALERT: TriangleAlert,
    CIRCLE_CHECK_BIG: CircleCheckBig,
};

export default function ChatReportDecisionForm({
    report,
    actions = [],
    onSubmit,
}) {
    const defaultAction = useMemo(
        () => (report?.status === "RESOLVED" ? "" : actions[0]?.value ?? ""),
        [actions, report?.status],
    );

    const [action, setAction] = useState(defaultAction);
    const [note, setNote] = useState("");
    const [duration, setDuration] = useState("24");
    const disabled = report?.status === "RESOLVED";

    const handleSubmit = (event) => {
        event.preventDefault();
        if (!action || !note.trim()) return;

        onSubmit?.({
            action,
            note: note.trim(),
            duration: action === "LOCK_ROOM" ? duration : null,
        });
    };

    return (
        <form onSubmit={handleSubmit} className="rounded-lg border border-[#E2E8F0] bg-white">
            <div className="flex items-start gap-2 border-b border-[#E2E8F0] px-4 py-3">
                <div className="flex h-8 w-8 items-center justify-center rounded-md bg-[#F8FAFC] text-[#587C8D]">
                    <UserRoundX className="h-4 w-4" />
                </div>
                <div>
                    <h2 className="text-sm font-semibold text-[#172033]">Giải quyết báo cáo</h2>
                    <p className="mt-0.5 text-xs text-[#64748B]">
                        Mọi quyết định phải có ghi chú và được ghi nhận vào lịch sử xử lý.
                    </p>
                </div>
            </div>

            <div className="grid gap-2 p-4">
                <div className="grid gap-2 md:grid-cols-2">
                    {actions.map((item) => {
                        const Icon = ICONS[item.icon] ?? ShieldCheck;
                        const selected = action === item.value;

                        return (
                            <button
                                key={item.value}
                                type="button"
                                disabled={disabled}
                                onClick={() => setAction(item.value)}
                                className={`flex items-start gap-3 rounded-md border p-3 text-left transition-colors ${
                                    selected
                                        ? "border-[#2F416D] bg-[#F8FAFC]"
                                        : "border-[#E2E8F0] bg-white hover:bg-[#F8FAFC]"
                                } disabled:cursor-not-allowed disabled:opacity-50`}
                            >
                                <Icon className="mt-0.5 h-4 w-4 shrink-0 text-[#587C8D]" />
                                <div>
                                    <p className="text-sm font-medium text-[#172033]">{item.label}</p>
                                    <p className="mt-0.5 text-xs leading-5 text-[#64748B]">{item.description}</p>
                                </div>
                            </button>
                        );
                    })}
                </div>

                {action === "LOCK_ROOM" ? (
                    <div>
                        <label className="text-xs font-medium text-[#475569]">Thời hạn khóa</label>
                        <select
                            value={duration}
                            onChange={(event) => setDuration(event.target.value)}
                            className="mt-1 h-9 w-full rounded-md border border-[#DDE3EA] bg-white px-3 text-sm text-[#172033] outline-none"
                        >
                            <option value="12">12 giờ</option>
                            <option value="24">24 giờ</option>
                            <option value="48">48 giờ</option>
                            <option value="72">72 giờ</option>
                        </select>
                    </div>
                ) : null}

                <div>
                    <label className="text-xs font-medium text-[#475569]">Ghi chú quyết định</label>
                    <textarea
                        value={note}
                        disabled={disabled}
                        onChange={(event) => setNote(event.target.value)}
                        rows={4}
                        placeholder="Nhập căn cứ và ghi chú xử lý..."
                        className="mt-1 w-full resize-none rounded-md border border-[#DDE3EA] bg-white px-3 py-2 text-sm text-[#172033] outline-none placeholder:text-slate-400 focus:border-[#94A3B8] disabled:bg-slate-50"
                    />
                </div>

                <div className="flex justify-end">
                    <button
                        type="submit"
                        disabled={disabled || !action || !note.trim()}
                        className="inline-flex h-9 items-center justify-center rounded-md bg-[#2F416D] px-4 text-sm font-medium text-white transition-colors hover:bg-[#26365C] disabled:cursor-not-allowed disabled:opacity-50"
                    >
                        Xác nhận xử lý
                    </button>
                </div>
            </div>
        </form>
    );
}
