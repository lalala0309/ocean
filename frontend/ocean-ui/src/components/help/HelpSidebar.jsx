import { useState } from "react";
import { NavLink } from "react-router-dom";

import {
    Info,
    BookOpen,
    FileText,
    ClipboardList,
    ShieldCheck,
    Wallet,
    MessageSquareText,
    ChevronRight,
    ChevronDown,
    List,
    LoaderCircle,
} from "lucide-react";

import {
    getHelpPath,
} from "../../config/helpLinks";

// =====================================================
// DOCUMENT ICONS
// =====================================================

const DOCUMENT_ICONS = {
    about: Info,
    guide: BookOpen,
    terms: FileText,
    regulations: ClipboardList,
    privacy: ShieldCheck,
    "cancellation-refund": Wallet,
    faq: MessageSquareText,
};

// =====================================================
// HELP SIDEBAR
// =====================================================

export default function HelpSidebar({
    documents = [],
    activeSlug,
    loading = false,
}) {
    const [mobileOpen, setMobileOpen] = useState(false);

    const activeDocument = documents.find(
        (item) => item.slug === activeSlug
    );

    return (
        <aside
            className="
                w-full min-w-0 self-start
                rounded-[14px]
                border border-[#CBD9E6]/70
                bg-white p-3
                lg:sticky lg:top-[100px]
                lg:w-[270px] lg:shrink-0
            "
        >
            {/* DESKTOP HEADING */}

            <div
                className="
                    mb-2 hidden
                    border-b border-[#CBD9E6]/60
                    px-2 pb-3 lg:block
                "
            >
                <h2
                    className="
                        text-[12px] font-bold
                        uppercase tracking-wide
                        text-[#587C8D]
                    "
                >
                    Danh mục tài liệu
                </h2>
            </div>

            {/* MOBILE TOGGLE */}

            <button
                type="button"
                aria-expanded={mobileOpen}
                aria-controls="help-sidebar-navigation"
                onClick={() =>
                    setMobileOpen((previous) => !previous)
                }
                className="
                    flex w-full items-center
                    gap-2 rounded-lg px-2 py-2
                    text-left lg:hidden
                "
            >
                <List
                    size={18}
                    className="shrink-0 text-[#587C8D]"
                />

                <div className="min-w-0 flex-1">
                    <p className="text-[11px] text-[#587C8D]">
                        Danh mục tài liệu
                    </p>

                    <p
                        className="
                            truncate text-[13px]
                            font-semibold text-[#2F416D]
                        "
                    >
                        {activeDocument?.title ||
                            "Trung tâm trợ giúp"}
                    </p>
                </div>

                <ChevronDown
                    size={16}
                    className={[
                        "shrink-0 text-[#587C8D]",
                        "transition-transform duration-200",
                        mobileOpen ? "rotate-180" : "",
                    ].join(" ")}
                />
            </button>

            {/* DOCUMENT LIST */}

            <nav
                id="help-sidebar-navigation"
                aria-label="Danh mục tài liệu Ocean"
                className={[
                    "space-y-1",
                    mobileOpen
                        ? "mt-2 block"
                        : "hidden",
                    "lg:mt-0 lg:block",
                ].join(" ")}
            >
                {loading ? (
                    <div
                        className="
                            flex items-center justify-center
                            gap-2 py-6 text-[12px]
                            text-[#587C8D]
                        "
                    >
                        <LoaderCircle
                            size={17}
                            className="animate-spin"
                        />

                        Đang tải...
                    </div>
                ) : (
                    documents.map((item) => {
                        const Icon =
                            DOCUMENT_ICONS[item.slug] ||
                            FileText;

                        const active =
                            item.slug === activeSlug;

                        return (
                            <NavLink
                                key={item.slug}
                                to={getHelpPath(item.slug)}
                                end
                                onClick={() =>
                                    setMobileOpen(false)
                                }
                                className={[
                                    "flex w-full items-center",
                                    "gap-2.5 rounded-lg",
                                    "px-3 py-2.5",
                                    "text-[13px] leading-5",
                                    "transition-colors duration-200",

                                    active
                                        ? "bg-[#587C8D] font-semibold text-white"
                                        : "font-medium text-[#2F416D] hover:bg-[#CBD9E6]/40",
                                ].join(" ")}
                            >
                                <Icon
                                    size={17}
                                    strokeWidth={1.8}
                                    className={[
                                        "shrink-0",
                                        active
                                            ? "text-white"
                                            : "text-[#587C8D]",
                                    ].join(" ")}
                                />

                                <span className="min-w-0 flex-1">
                                    {item.title}
                                </span>

                                {active && (
                                    <ChevronRight
                                        size={14}
                                        className="shrink-0"
                                    />
                                )}
                            </NavLink>
                        );
                    })
                )}
            </nav>
        </aside>
    );
}