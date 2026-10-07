import { MessageCircleMore } from "lucide-react";

export default function ChatPageHeader({ title, description, actions }) {
    return (
        <div className="mb-4 flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
            <div className="flex items-start gap-3">
                <div className="mt-0.5 flex h-9 w-9 items-center justify-center rounded-lg border border-[#E2E8F0] bg-white text-[#2F416D]">
                    <MessageCircleMore className="h-[18px] w-[18px]" />
                </div>

                <div>
                    <h1 className="text-xl font-semibold tracking-tight text-[#172033]">{title}</h1>
                    {description ? (
                        <p className="mt-1 max-w-3xl text-sm leading-5 text-[#64748B]">{description}</p>
                    ) : null}
                </div>
            </div>

            {actions ? <div className="flex items-center gap-2">{actions}</div> : null}
        </div>
    );
}
