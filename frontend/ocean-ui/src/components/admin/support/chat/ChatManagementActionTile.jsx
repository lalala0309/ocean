import { ChevronRight } from "lucide-react";

const TONES = {
    rose: {
        iconBox: "bg-rose-50 text-rose-700 ring-1 ring-inset ring-rose-100",
        count: "text-rose-700",
    },
    teal: {
        iconBox: "bg-[#EDF4F7] text-[#587C8D] ring-1 ring-inset ring-[#DCE8ED]",
        count: "text-[#587C8D]",
    },
    amber: {
        iconBox: "bg-amber-50 text-amber-700 ring-1 ring-inset ring-amber-100",
        count: "text-amber-700",
    },
};

export default function ChatManagementActionTile({
    icon: Icon,
    title,
    description,
    meta,
    tone = "teal",
    onClick,
}) {
    const palette = TONES[tone] ?? TONES.teal;

    return (
        <button
            type="button"
            onClick={onClick}
            className="group flex w-full items-center gap-3 rounded-lg border border-[#E2E8F0] bg-white px-3.5 py-3 text-left transition-colors hover:border-[#CBD5E1] hover:bg-[#FBFCFE] focus:outline-none focus:ring-2 focus:ring-[#CBD9E6]"
        >
            <div className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${palette.iconBox}`}>
                <Icon className="h-[18px] w-[18px]" />
            </div>

            <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                    <p className="truncate text-[13px] font-semibold text-[#172033]">{title}</p>
                    {meta ? (
                        <span className={`text-xs font-semibold ${palette.count}`}>{meta}</span>
                    ) : null}
                </div>
                <p className="mt-0.5 truncate text-xs text-[#64748B]">{description}</p>
            </div>

            <ChevronRight className="h-4 w-4 shrink-0 text-slate-400 transition-transform group-hover:translate-x-0.5 group-hover:text-[#587C8D]" />
        </button>
    );
}
