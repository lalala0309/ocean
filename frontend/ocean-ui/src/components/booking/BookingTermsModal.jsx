import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Check, FileText, X } from "lucide-react";

function renderInline(text) {
    return text.split(/(\*\*[^*]+\*\*)/g).map((part, index) =>
        part.startsWith("**") && part.endsWith("**") ? (
            <strong
                key={index}
                className="font-semibold text-[#2F416D]"
            >
                {part.slice(2, -2)}
            </strong>
        ) : (
            part
        )
    );
}

function TermsContent({ content }) {
    return content.split(/\r?\n/).map((line, index) => {
        const value = line.trim();

        if (!value) {
            return <div key={index} className="h-3" />;
        }

        if (value === "---") {
            return (
                <hr
                    key={index}
                    className="my-4 border-[#E5EBF1]"
                />
            );
        }

        if (value.startsWith("### ")) {
            return (
                <h3
                    key={index}
                    className="mb-2 mt-4 text-[13px] font-bold text-[#2F416D]"
                >
                    {renderInline(value.slice(4))}
                </h3>
            );
        }

        if (value.startsWith("## ")) {
            return (
                <h2
                    key={index}
                    className="mb-2 mt-4 text-[14px] font-bold text-[#2F416D]"
                >
                    {renderInline(value.slice(3))}
                </h2>
            );
        }

        if (value.startsWith("# ")) {
            return (
                <h2
                    key={index}
                    className="mb-2 text-center text-[15px] font-bold text-[#2F416D]"
                >
                    {renderInline(value.slice(2))}
                </h2>
            );
        }

        return (
            <p
                key={index}
                className="text-[12px] leading-6 text-[#475569]"
            >
                {renderInline(value)}
            </p>
        );
    });
}

export default function BookingTermsModal({
    open,
    terms,
    loading = false,
    error = "",
    accepted = false,
    onClose,
    onAgree,
}) {
    const scrollerRef = useRef(null);
    const onCloseRef = useRef(onClose);

    onCloseRef.current = onClose;

    const [readToEnd, setReadToEnd] = useState(false);

    // =========================================
    // KHÓA CUỘN TRANG VÀ ĐÓNG BẰNG ESC
    // =========================================

    useEffect(() => {
        if (!open) return;

        const previousOverflow = document.body.style.overflow;

        document.body.style.overflow = "hidden";

        const handleEscape = (event) => {
            if (event.key === "Escape") {
                onCloseRef.current?.();
            }
        };

        document.addEventListener("keydown", handleEscape);

        return () => {
            document.body.style.overflow = previousOverflow;
            document.removeEventListener("keydown", handleEscape);
        };
    }, [open]);

    // =========================================
    // RESET VỊ TRÍ CUỘN KHI MỞ MODAL
    // =========================================

    useEffect(() => {
        if (!open) return;

        setReadToEnd(false);

        if (!terms?.content || loading || error) return;

        const frame = requestAnimationFrame(() => {
            const element = scrollerRef.current;

            if (!element) return;

            element.scrollTop = 0;

            // Nếu nội dung ngắn và không cần cuộn
            if (element.scrollHeight <= element.clientHeight + 8) {
                setReadToEnd(true);
            }
        });

        return () => cancelAnimationFrame(frame);
    }, [open, terms?.content, loading, error]);

    // =========================================
    // KIỂM TRA ĐÃ CUỘN ĐẾN CUỐI
    // =========================================

    const handleScroll = (event) => {
        const element = event.currentTarget;

        const reachedBottom =
            element.scrollTop + element.clientHeight >=
            element.scrollHeight - 12;

        if (reachedBottom) {
            setReadToEnd(true);
        }
    };

    if (!open) return null;

    const ready =
        Boolean(terms?.version && terms?.content) &&
        !loading &&
        !error;

    const canAgree = ready && readToEnd;

    return createPortal(
        <div
            className="
                fixed inset-0 z-[9999]
                flex items-center justify-center
                bg-[#14213D]/60 p-3
                backdrop-blur-[3px] sm:p-5
            "
            onMouseDown={(event) => {
                if (event.target === event.currentTarget) {
                    onClose();
                }
            }}
        >
            <div
                role="dialog"
                aria-modal="true"
                aria-label="Điều khoản đặt dịch vụ"
                className="
                    flex h-[min(82vh,670px)]
                    w-full max-w-xl flex-col
                    overflow-hidden rounded-[20px]
                    bg-white shadow-2xl
                "
            >
                {/* HEADER */}

                <div className="flex shrink-0 items-center justify-between border-b border-[#E5EBF1] px-5 py-4">
                    <div className="flex items-center gap-2.5">
                        <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#EEF2F8] text-[#2F416D]">
                            <FileText size={18} />
                        </span>

                        <div>
                            <h2 className="text-[15px] font-bold text-[#2F416D]">
                                Điều khoản đặt dịch vụ
                            </h2>

                            <p className="text-[11px] text-[#587C8D]">
                                Đặt ngay · Phiên bản {terms?.version || "..."}
                            </p>
                        </div>
                    </div>

                    <button
                        type="button"
                        aria-label="Đóng"
                        onClick={onClose}
                        className="flex h-8 w-8 items-center justify-center rounded-full text-slate-500 transition hover:bg-slate-100"
                    >
                        <X size={18} />
                    </button>
                </div>

                {/* NỘI DUNG CÓ THỂ CUỘN */}

                <div
                    ref={scrollerRef}
                    onScroll={handleScroll}
                    className="
                        min-h-0 flex-1 overflow-y-auto
                        overscroll-contain px-5 py-4 sm:px-6
                    "
                >
                    {loading ? (
                        <p className="py-12 text-center text-xs text-slate-500">
                            Đang tải điều khoản...
                        </p>
                    ) : error ? (
                        <p className="py-12 text-center text-xs text-red-600">
                            {error}
                        </p>
                    ) : (
                        <TermsContent content={terms?.content || ""} />
                    )}
                </div>

                {/* FOOTER */}

                <div className="shrink-0 border-t border-[#E5EBF1] bg-white px-5 py-3.5 sm:px-6">
                    {!canAgree && ready ? (
                        <p className="py-2 text-center text-[12px] text-[#587C8D]">
                            Cuộn xuống cuối nội dung để xác nhận đồng ý ↓
                        </p>
                    ) : canAgree && accepted ? (
                        <div className="flex items-center justify-between gap-3">
                            <span className="flex items-center gap-1.5 text-[12px] font-semibold text-emerald-600">
                                <Check size={16} />
                                Bạn đã đồng ý điều khoản
                            </span>

                            <button
                                type="button"
                                onClick={onClose}
                                className="rounded-xl bg-[#2F416D] px-5 py-2.5 text-[12px] font-semibold text-white"
                            >
                                Đóng
                            </button>
                        </div>
                    ) : canAgree ? (
                        <button
                            type="button"
                            onClick={onAgree}
                            className="
                                flex w-full items-center justify-center gap-2
                                rounded-xl bg-[#2F416D] py-3
                                text-[13px] font-semibold text-white
                                transition hover:bg-[#253555]
                            "
                        >
                            <Check size={17} />
                            Tôi đồng ý với điều khoản
                        </button>
                    ) : (
                        <button
                            type="button"
                            onClick={onClose}
                            className="w-full rounded-xl border border-[#D9E6F2] py-2.5 text-[12px] font-semibold text-[#2F416D]"
                        >
                            Đóng
                        </button>
                    )}
                </div>
            </div>
        </div>,
        document.body
    );
}