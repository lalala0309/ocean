import {
    useCallback,
    useEffect,
    useRef,
    useState,
} from "react";

const HIDE_DELAY = 650;
const MIN_THUMB_HEIGHT = 38;

const AutoHideScrollArea = ({
    children,
    className = "",
    contentClassName = "",
}) => {
    const scrollRef = useRef(null);
    const hideTimerRef = useRef(null);

    const dragRef = useRef({
        startY: 0,
        startScrollTop: 0,
    });

    const [dragging, setDragging] =
        useState(false);

    const [hovering, setHovering] =
        useState(false);

    const [scrollbar, setScrollbar] =
        useState({
            visible: false,
            top: 0,
            height: 0,
        });

    const updateScrollbar =
        useCallback(() => {
            const element =
                scrollRef.current;

            if (!element) {
                return;
            }

            const {
                scrollTop,
                scrollHeight,
                clientHeight,
            } = element;

            if (
                scrollHeight <=
                clientHeight
            ) {
                setScrollbar(
                    (prev) => ({
                        ...prev,
                        top: 0,
                        height: 0,
                    })
                );
                return;
            }

            const height = Math.max(
                MIN_THUMB_HEIGHT,
                (clientHeight /
                    scrollHeight) *
                    clientHeight
            );

            const maxThumbTop =
                clientHeight - height;

            const maxScrollTop =
                scrollHeight -
                clientHeight;

            const top =
                maxScrollTop > 0
                    ? (scrollTop /
                          maxScrollTop) *
                      maxThumbTop
                    : 0;

            setScrollbar(
                (prev) => ({
                    ...prev,
                    top,
                    height,
                })
            );
        }, []);

    const hideScrollbar =
        useCallback(() => {
            if (
                hideTimerRef.current
            ) {
                clearTimeout(
                    hideTimerRef.current
                );
            }

            hideTimerRef.current =
                setTimeout(() => {
                    if (
                        !dragging &&
                        !hovering
                    ) {
                        setScrollbar(
                            (prev) => ({
                                ...prev,
                                visible:
                                    false,
                            })
                        );
                    }
                }, HIDE_DELAY);
        }, [
            dragging,
            hovering,
        ]);

    const showScrollbar = () => {
        updateScrollbar();

        setScrollbar(
            (prev) => ({
                ...prev,
                visible: true,
            })
        );
    };

    const handleScroll = () => {
        showScrollbar();
        hideScrollbar();
    };

    const handleMouseEnter = () => {
        setHovering(true);
        showScrollbar();

        if (
            hideTimerRef.current
        ) {
            clearTimeout(
                hideTimerRef.current
            );
        }
    };

    const handleMouseLeave = () => {
        setHovering(false);

        if (!dragging) {
            if (
                hideTimerRef.current
            ) {
                clearTimeout(
                    hideTimerRef.current
                );
            }

            hideTimerRef.current =
                setTimeout(() => {
                    setScrollbar(
                        (prev) => ({
                            ...prev,
                            visible:
                                false,
                        })
                    );
                }, HIDE_DELAY);
        }
    };

    const handleThumbMouseDown = (
        event
    ) => {
        event.preventDefault();
        event.stopPropagation();

        const element =
            scrollRef.current;

        if (!element) {
            return;
        }

        if (
            hideTimerRef.current
        ) {
            clearTimeout(
                hideTimerRef.current
            );
        }

        dragRef.current = {
            startY: event.clientY,
            startScrollTop:
                element.scrollTop,
        };

        setDragging(true);
        showScrollbar();
    };

    useEffect(() => {
        const handleMouseMove = (
            event
        ) => {
            if (!dragging) {
                return;
            }

            const element =
                scrollRef.current;

            if (!element) {
                return;
            }

            const maxScrollTop =
                element.scrollHeight -
                element.clientHeight;

            const maxThumbTop =
                element.clientHeight -
                scrollbar.height;

            if (
                maxThumbTop <= 0
            ) {
                return;
            }

            const deltaY =
                event.clientY -
                dragRef.current
                    .startY;

            const scrollDelta =
                (deltaY /
                    maxThumbTop) *
                maxScrollTop;

            element.scrollTop =
                dragRef.current
                    .startScrollTop +
                scrollDelta;
        };

        const handleMouseUp = () => {
            if (!dragging) {
                return;
            }

            setDragging(false);

            if (!hovering) {
                hideScrollbar();
            }
        };

        window.addEventListener(
            "mousemove",
            handleMouseMove
        );

        window.addEventListener(
            "mouseup",
            handleMouseUp
        );

        return () => {
            window.removeEventListener(
                "mousemove",
                handleMouseMove
            );

            window.removeEventListener(
                "mouseup",
                handleMouseUp
            );
        };
    }, [
        dragging,
        hovering,
        scrollbar.height,
        hideScrollbar,
    ]);

    useEffect(() => {
        const element =
            scrollRef.current;

        if (!element) {
            return;
        }

        updateScrollbar();

        let observer = null;

        if (
            typeof ResizeObserver !==
            "undefined"
        ) {
            observer =
                new ResizeObserver(
                    updateScrollbar
                );

            observer.observe(
                element
            );

            if (
                element
                    .firstElementChild
            ) {
                observer.observe(
                    element
                        .firstElementChild
                );
            }
        }

        window.addEventListener(
            "resize",
            updateScrollbar
        );

        return () => {
            observer?.disconnect();

            window.removeEventListener(
                "resize",
                updateScrollbar
            );

            if (
                hideTimerRef.current
            ) {
                clearTimeout(
                    hideTimerRef.current
                );
            }
        };
    }, [updateScrollbar]);

    return (
        <div
            onMouseEnter={
                handleMouseEnter
            }
            onMouseLeave={
                handleMouseLeave
            }
            className={`
                relative
                min-h-0
                ${className}
            `}
        >
            <div
                ref={scrollRef}
                onScroll={
                    handleScroll
                }
                className={`
                    h-full
                    overflow-y-auto
                    overflow-x-hidden
                    overscroll-contain

                    [scrollbar-width:none]
                    [-ms-overflow-style:none]
                    [&::-webkit-scrollbar]:hidden

                    ${contentClassName}
                `}
            >
                {children}
            </div>

            {scrollbar.height >
                0 && (
                <div
                    className={`
                        pointer-events-none
                        absolute
                        inset-y-1
                        right-[3px]
                        z-30
                        w-[6px]

                        transition-opacity
                        duration-150
                        ease-out

                        ${
                            scrollbar.visible ||
                            dragging ||
                            hovering
                                ? "opacity-100"
                                : "opacity-0"
                        }
                    `}
                >
                    <div
                        onMouseDown={
                            handleThumbMouseDown
                        }
                        className={`
                            pointer-events-auto
                            absolute
                            right-0
                            w-[5px]
                            rounded-full

                            transition-colors
                            duration-150

                            ${
                                dragging
                                    ? "cursor-grabbing bg-[#587C8D]"
                                    : hovering
                                      ? "cursor-grab bg-[#CBD9E6] hover:bg-[#9FB6C5]"
                                      : "cursor-default bg-transparent"
                            }
                        `}
                        style={{
                            top:
                                scrollbar.top,
                            height:
                                scrollbar.height,
                        }}
                    />
                </div>
            )}
        </div>
    );
};

export default AutoHideScrollArea;
