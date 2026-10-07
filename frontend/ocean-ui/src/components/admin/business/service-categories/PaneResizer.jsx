const PaneResizer = ({
    active = false,
    onMouseDown,
    label = "Kéo để thay đổi kích thước",
}) => {
    return (
        <div
            role="separator"
            aria-orientation="vertical"
            aria-label={label}
            title={label}
            onMouseDown={onMouseDown}
            className={`
                group
                relative
                z-20
                h-full
                w-[7px]
                shrink-0
                cursor-col-resize
                select-none

                transition-colors
                duration-150

                ${
                    active
                        ? "bg-[#EAF0F7]"
                        : "bg-transparent hover:bg-[#EEF3F7]"
                }
            `}
        >
            <span
                className={`
                    absolute
                    bottom-0
                    left-1/2
                    top-0
                    w-px
                    -translate-x-1/2

                    transition-colors
                    duration-150

                    ${
                        active
                            ? "bg-[#587C8D]"
                            : "bg-[#D7E0E8] group-hover:bg-[#9FB6C5]"
                    }
                `}
            />

            <span
                className={`
                    absolute
                    left-1/2
                    top-1/2
                    h-8
                    w-[3px]
                    -translate-x-1/2
                    -translate-y-1/2
                    rounded-full

                    transition-all
                    duration-150

                    ${
                        active
                            ? "bg-[#587C8D] opacity-100"
                            : "bg-[#9FB6C5] opacity-0 group-hover:opacity-100"
                    }
                `}
            />
        </div>
    );
};

export default PaneResizer;
