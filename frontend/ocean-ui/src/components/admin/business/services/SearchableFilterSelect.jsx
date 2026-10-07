import {
    Check,
    ChevronDown,
    Search,
    X,
} from "lucide-react";

import {
    useEffect,
    useMemo,
    useRef,
    useState,
} from "react";

const SearchableFilterSelect = ({
    label,
    value = "",
    options = [],
    placeholder = "Chọn...",
    searchPlaceholder = "Tìm...",
    disabled = false,
    emptyText = "Không tìm thấy dữ liệu",
    onChange,
}) => {
    const rootRef =
        useRef(null);

    const [
        open,
        setOpen,
    ] = useState(false);

    const [
        openUpward,
        setOpenUpward,
    ] = useState(false);

    const [
        query,
        setQuery,
    ] = useState("");

    const selected =
        useMemo(
            () =>
                options.find(
                    (option) =>
                        String(
                            option.value
                        ) ===
                        String(value)
                ) ?? null,
            [
                options,
                value,
            ]
        );

    const filteredOptions =
        useMemo(() => {
            const normalized =
                query
                    .trim()
                    .toLowerCase();

            if (!normalized) {
                return options;
            }

            return options.filter(
                (option) =>
                    String(
                        option.label ?? ""
                    )
                        .toLowerCase()
                        .includes(
                            normalized
                        )
            );
        }, [
            options,
            query,
        ]);

    useEffect(() => {
        const handleMouseDown =
            (event) => {
                if (
                    rootRef.current &&
                    !rootRef.current.contains(
                        event.target
                    )
                ) {
                    setOpen(false);
                    setQuery("");
                }
            };

        document.addEventListener(
            "mousedown",
            handleMouseDown
        );

        return () => {
            document.removeEventListener(
                "mousedown",
                handleMouseDown
            );
        };
    }, []);

    const close = () => {
        setOpen(false);
        setQuery("");
    };

    const handleToggle = () => {
        if (disabled) {
            return;
        }

        if (open) {
            close();
            return;
        }

        const rect =
            rootRef.current
                ?.getBoundingClientRect();

        if (rect) {
            const spaceBelow =
                window.innerHeight -
                rect.bottom;

            const spaceAbove =
                rect.top;

            /*
             * Nếu phía dưới còn ít chỗ
             * và phía trên rộng hơn
             * thì dropdown xổ lên.
             */
            setOpenUpward(
                spaceBelow < 260 &&
                spaceAbove > spaceBelow
            );
        } else {
            setOpenUpward(false);
        }

        setOpen(true);
    };

    const handleSelect =
        (option) => {
            onChange(
                option.value
            );

            close();
        };

    const handleClear =
        (event) => {
            event.preventDefault();
            event.stopPropagation();

            onChange("");

            close();
        };

    return (
        <div
            ref={rootRef}
            className="
                relative
                min-w-0
            "
        >
            <label
                className="
                    mb-1.5
                    block
                    text-[12px]
                    font-medium
                    text-[#475569]
                "
            >
                {label}
            </label>

            <button
                type="button"
                disabled={disabled}
                onClick={
                    handleToggle
                }
                className={`
                    flex
                    h-10
                    w-full
                    min-w-0
                    items-center
                    gap-2
                    rounded-lg
                    border
                    px-3
                    text-left
                    text-[13px]

                    transition
                    duration-150

                    ${disabled
                        ? `
                                cursor-not-allowed
                                border-[#E2E8F0]
                                bg-[#F8FAFC]
                                text-[#94A3B8]
                            `
                        : open
                            ? `
                                    border-[#587C8D]
                                    bg-white
                                    ring-2
                                    ring-[#587C8D]/10
                                `
                            : `
                                    border-[#CBD9E6]
                                    bg-white
                                    text-[#172033]

                                    hover:border-[#9FB6C5]
                                `
                    }
                `}
            >
                <span
                    className={`
                        min-w-0
                        flex-1
                        truncate

                        ${selected
                            ? "text-[#172033]"
                            : "text-[#94A3B8]"
                        }
                    `}
                >
                    {selected?.label ??
                        placeholder}
                </span>

                {value &&
                    !disabled ? (
                    <span
                        role="button"
                        tabIndex={0}
                        onClick={
                            handleClear
                        }
                        className="
                            flex
                            h-6
                            w-6
                            shrink-0
                            items-center
                            justify-center
                            rounded-md
                            text-[#94A3B8]

                            transition

                            hover:bg-[#F1F5F9]
                            hover:text-[#2F416D]
                        "
                    >
                        <X
                            size={13}
                        />
                    </span>
                ) : (
                    <ChevronDown
                        size={14}
                        className={`
                            shrink-0
                            text-[#94A3B8]

                            transition-transform
                            duration-150

                            ${open
                                ? "rotate-180"
                                : ""
                            }
                        `}
                    />
                )}
            </button>

            {open &&
                !disabled && (
                    <div
                        className={`
                            absolute
                            left-0
                            right-0
                            z-[80]
                            overflow-hidden
                            rounded-xl
                            border
                            border-[#CBD9E6]
                            bg-white

                            shadow-[0_14px_32px_rgba(15,23,42,0.14)]

                            ${openUpward
                                ? "bottom-[calc(100%+6px)]"
                                : "top-[calc(100%+6px)]"
                            }
                        `}
                    >
                        <div
                            className="
                                border-b
                                border-[#E2E8F0]
                                bg-[#F8FAFC]
                                p-2
                            "
                        >
                            <div
                                className="
                                    relative
                                "
                            >
                                <Search
                                    size={14}
                                    className="
                                        pointer-events-none
                                        absolute
                                        left-3
                                        top-1/2
                                        -translate-y-1/2
                                        text-[#94A3B8]
                                    "
                                />

                                <input
                                    autoFocus
                                    value={
                                        query
                                    }
                                    onChange={(
                                        event
                                    ) =>
                                        setQuery(
                                            event
                                                .target
                                                .value
                                        )
                                    }
                                    placeholder={
                                        searchPlaceholder
                                    }
                                    className="
                                        h-9
                                        w-full
                                        rounded-lg
                                        border
                                        border-[#CBD9E6]
                                        bg-white
                                        pl-9
                                        pr-3
                                        text-[13px]
                                        text-[#172033]
                                        outline-none

                                        placeholder:text-[#94A3B8]

                                        focus:border-[#587C8D]
                                        focus:ring-2
                                        focus:ring-[#587C8D]/10
                                    "
                                />
                            </div>
                        </div>

                        <div
                            className="
                                max-h-48
                                overflow-y-auto
                                overscroll-contain
                                py-1

                                [scrollbar-width:thin]
                                [scrollbar-color:#CBD9E6_transparent]
                            "
                        >
                            {filteredOptions.length ===
                                0 ? (
                                <div
                                    className="
                                        px-3
                                        py-5
                                        text-center
                                        text-[13px]
                                        text-[#94A3B8]
                                    "
                                >
                                    {emptyText}
                                </div>
                            ) : (
                                filteredOptions.map(
                                    (
                                        option
                                    ) => {
                                        const active =
                                            String(
                                                option.value
                                            ) ===
                                            String(
                                                value
                                            );

                                        return (
                                            <button
                                                key={
                                                    option.value
                                                }
                                                type="button"
                                                onClick={() =>
                                                    handleSelect(
                                                        option
                                                    )
                                                }
                                                className={`
                                                    flex
                                                    w-full
                                                    items-center
                                                    gap-2
                                                    px-3
                                                    py-2.5
                                                    text-left
                                                    text-[13px]

                                                    transition-colors
                                                    duration-100

                                                    ${active
                                                        ? `
                                                                bg-[#EDF3F8]
                                                                font-medium
                                                                text-[#2F416D]
                                                            `
                                                        : `
                                                                text-[#334155]

                                                                hover:bg-[#F8FAFC]
                                                            `
                                                    }
                                                `}
                                            >
                                                <span
                                                    className="
                                                        min-w-0
                                                        flex-1
                                                        truncate
                                                    "
                                                >
                                                    {
                                                        option.label
                                                    }
                                                </span>

                                                {active && (
                                                    <Check
                                                        size={13}
                                                        className="
                                                            shrink-0
                                                            text-[#587C8D]
                                                        "
                                                    />
                                                )}
                                            </button>
                                        );
                                    }
                                )
                            )}
                        </div>
                    </div>
                )}
        </div>
    );
};

export default SearchableFilterSelect;
