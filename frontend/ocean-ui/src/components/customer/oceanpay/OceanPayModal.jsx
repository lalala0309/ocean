import {
    useCallback,
    useEffect,
} from "react";

import {
    createPortal,
} from "react-dom";

import {
    X,
} from "lucide-react";


export default function OceanPayModal({
    open,
    title,
    subtitle,
    children,
    onClose,
    maxWidth = "max-w-lg",

    closeDisabled = false,
    closeOnEscape = true,
    closeOnBackdrop = true,
    showCloseButton = true,
}) {

    /*
     * =========================================================
     * REQUEST CLOSE
     * =========================================================
     *
     * Modal chỉ đóng giao diện.
     *
     * TUYỆT ĐỐI KHÔNG:
     *
     * - xóa transaction
     * - xóa QR
     * - reset countdown
     * - hủy PENDING
     *
     * Transaction do component cha quản lý.
     * =========================================================
     */

    const requestClose =
        useCallback(
            () => {
                if (
                    closeDisabled
                ) {
                    return;
                }

                onClose?.();
            },
            [
                closeDisabled,
                onClose,
            ]
        );


    /*
     * =========================================================
     * BODY SCROLL
     * =========================================================
     */

    useEffect(() => {
        if (!open) {
            return undefined;
        }

        const previousOverflow =
            document.body.style
                .overflow;

        const previousPaddingRight =
            document.body.style
                .paddingRight;

        const scrollbarWidth =
            window.innerWidth -
            document.documentElement
                .clientWidth;

        document.body.style.overflow =
            "hidden";

        if (
            scrollbarWidth > 0
        ) {
            document.body.style.paddingRight =
                `${scrollbarWidth}px`;
        }

        return () => {
            document.body.style.overflow =
                previousOverflow;

            document.body.style.paddingRight =
                previousPaddingRight;
        };
    }, [open]);


    /*
     * =========================================================
     * ESC
     * =========================================================
     */

    useEffect(() => {
        if (
            !open ||
            !closeOnEscape ||
            closeDisabled
        ) {
            return undefined;
        }

        const handleEscape = (
            event
        ) => {
            if (
                event.key !==
                "Escape"
            ) {
                return;
            }

            event.preventDefault();
            event.stopPropagation();

            requestClose();
        };

        window.addEventListener(
            "keydown",
            handleEscape
        );

        return () => {
            window.removeEventListener(
                "keydown",
                handleEscape
            );
        };
    }, [
        open,
        closeOnEscape,
        closeDisabled,
        requestClose,
    ]);


    /*
     * =========================================================
     * CLOSED
     * =========================================================
     */

    if (!open) {
        return null;
    }


    return createPortal(
        <div
            className="
                fixed
                inset-0
                z-[99999]
                flex
                items-center
                justify-center
                overflow-hidden
                bg-[#17233A]/50
                px-3
                py-4
                backdrop-blur-[5px]
                sm:px-4
                sm:py-5
            "
            onMouseDown={(
                event
            ) => {
                if (
                    event.target !==
                    event.currentTarget
                ) {
                    return;
                }

                if (
                    !closeOnBackdrop
                ) {
                    return;
                }

                requestClose();
            }}
        >
            <div
                role="dialog"
                aria-modal="true"
                aria-labelledby={
                    title
                        ? "oceanpay-modal-title"
                        : undefined
                }
                aria-describedby={
                    subtitle
                        ? "oceanpay-modal-subtitle"
                        : undefined
                }
                onMouseDown={(
                    event
                ) => {
                    event.stopPropagation();
                }}
                className={`
                    relative
                    flex
                    max-h-[calc(100dvh-32px)]
                    w-full
                    flex-col
                    overflow-hidden
                    rounded-[20px]
                    border
                    border-[#CBD9E6]/75
                    bg-white
                    shadow-[0_30px_90px_rgba(47,65,109,0.28)]
                    sm:max-h-[calc(100dvh-40px)]
                    sm:rounded-[24px]
                    ${maxWidth}
                `}
            >
                {/* ACCENT */}

                <div
                    className="
                        h-1
                        shrink-0
                        bg-gradient-to-r
                        from-[#2F416D]
                        via-[#587C8D]
                        to-[#CBD9E6]
                    "
                />


                {/* DECORATION */}

                <div
                    className="
                        pointer-events-none
                        absolute
                        -right-16
                        -top-16
                        h-36
                        w-36
                        rounded-full
                        bg-[#CBD9E6]/20
                    "
                />

                <div
                    className="
                        pointer-events-none
                        absolute
                        right-8
                        top-4
                        h-12
                        w-12
                        rounded-full
                        bg-[#F5EFEB]/35
                        blur-xl
                    "
                />


                {/* HEADER */}

                {(
                    title ||
                    subtitle ||
                    showCloseButton
                ) && (
                    <div
                        className="
                            relative
                            z-20
                            flex
                            shrink-0
                            items-start
                            justify-between
                            gap-4
                            border-b
                            border-[#CBD9E6]/45
                            bg-white/95
                            px-5
                            py-4
                            backdrop-blur-sm
                            sm:px-6
                        "
                    >
                        <div className="min-w-0 flex-1">
                            {title && (
                                <h2
                                    id="oceanpay-modal-title"
                                    className="
                                        truncate
                                        text-[15px]
                                        font-extrabold
                                        tracking-tight
                                        text-[#2F416D]
                                        sm:text-[16px]
                                    "
                                >
                                    {title}
                                </h2>
                            )}

                            {subtitle && (
                                <p
                                    id="oceanpay-modal-subtitle"
                                    className="
                                        mt-1
                                        max-w-xl
                                        text-[9px]
                                        leading-4
                                        text-[#587C8D]/65
                                        sm:text-[10px]
                                        sm:leading-5
                                    "
                                >
                                    {subtitle}
                                </p>
                            )}
                        </div>


                        {showCloseButton && (
                            <button
                                type="button"
                                onClick={
                                    requestClose
                                }
                                disabled={
                                    closeDisabled
                                }
                                aria-label="Đóng"
                                title="Đóng"
                                className="
                                    flex
                                    h-9
                                    w-9
                                    shrink-0
                                    items-center
                                    justify-center
                                    rounded-xl
                                    border
                                    border-[#CBD9E6]/70
                                    bg-[#F8FAFC]
                                    text-[#587C8D]
                                    shadow-[0_2px_8px_rgba(47,65,109,0.04)]
                                    transition-all
                                    duration-200
                                    hover:border-[#587C8D]/40
                                    hover:bg-[#F5EFEB]
                                    hover:text-[#2F416D]
                                    active:scale-95
                                    disabled:cursor-not-allowed
                                    disabled:opacity-40
                                "
                            >
                                <X
                                    size={16}
                                />
                            </button>
                        )}
                    </div>
                )}


                {/* CONTENT */}

                <div
                    className="
                        relative
                        min-h-0
                        flex-1
                        overflow-y-auto
                        overscroll-contain
                        scrollbar-thin
                    "
                >
                    {children}
                </div>
            </div>
        </div>,
        document.body
    );
}