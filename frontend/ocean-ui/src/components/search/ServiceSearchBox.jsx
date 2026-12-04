
import {
    ArrowUpLeft,
    Loader2,
    Search,
    X,
} from "lucide-react";

import {
    useEffect,
    useRef,
    useState,
} from "react";

import {
    getServiceSearchSuggestions,
} from "../../api/SearchApi";

// Nếu file API thực tế tên searchApi.js,
// chỉnh import cho đúng chữ hoa/thường.

export default function ServiceSearchBox({
    initialValue = "",
    onSearch,
    placeholder = "Tìm kiếm dịch vụ...",
}) {

    const [keyword, setKeyword] =
        useState(initialValue);

    const [suggestions, setSuggestions] =
        useState([]);

    const [open, setOpen] =
        useState(false);

    const [loading, setLoading] =
        useState(false);

    const [activeIndex, setActiveIndex] =
        useState(-1);

    const rootRef = useRef(null);
    const inputRef = useRef(null);
    const requestIdRef = useRef(0);
    const suggestionAbortRef = useRef(null);

    const [previousInitialValue, setPreviousInitialValue] =
        useState(initialValue);

    if (previousInitialValue !== initialValue) {

        setPreviousInitialValue(initialValue);

        setKeyword(initialValue);
    }

        // =========================================================
    // SUGGESTION STATE SYNCHRONIZATION
    // =========================================================

    const suggestionKey = JSON.stringify([
        keyword,
        open,
    ]);

    const [previousSuggestionKey, setPreviousSuggestionKey] =
        useState(suggestionKey);

    if (previousSuggestionKey !== suggestionKey) {

        setPreviousSuggestionKey(suggestionKey);

        setSuggestions([]);

        setActiveIndex(-1);

        setLoading(false);
    }

    useEffect(() => {
        const handleOutside = (event) => {
            if (
                rootRef.current &&
                !rootRef.current.contains(event.target)
            ) {
                setOpen(false);
            }
        };

        document.addEventListener(
            "pointerdown",
            handleOutside
        );

        return () => {
            document.removeEventListener(
                "pointerdown",
                handleOutside
            );
        };
    }, []);

     // =========================================================
    // LOAD SEARCH SUGGESTIONS
    // =========================================================

    useEffect(() => {

        const text =
            keyword.trim();

        const requestId =
            ++requestIdRef.current;

        suggestionAbortRef.current?.abort();

        suggestionAbortRef.current =
            null;


        // Không gọi API khi dropdown đóng
        // hoặc từ khóa chưa đủ hai ký tự.

        if (
            !open ||
            text.length < 2
        ) {
            return;
        }


        const controller =
            new AbortController();

        suggestionAbortRef.current =
            controller;


        const timer = setTimeout(async () => {

            if (
                controller.signal.aborted ||
                requestId !== requestIdRef.current
            ) {
                return;
            }

            setLoading(true);

            try {

                const data =
                    await getServiceSearchSuggestions(
                        text,
                        {
                            signal:
                                controller.signal,
                        }
                    );


                // Bỏ qua response đã hết hiệu lực.

                if (
                    controller.signal.aborted ||
                    requestId !== requestIdRef.current
                ) {
                    return;
                }


                setSuggestions(

                    Array.isArray(data)

                        ? data.slice(0, 8)

                        : []
                );

                setActiveIndex(-1);

            } catch (error) {

                if (
                    controller.signal.aborted ||
                    requestId !== requestIdRef.current ||
                    error?.code === "ERR_CANCELED"
                ) {
                    return;
                }

                console.error(
                    "SEARCH SUGGESTIONS ERROR:",
                    error
                );

                setSuggestions([]);

            } finally {

                if (
                    !controller.signal.aborted &&
                    requestId === requestIdRef.current
                ) {

                    setLoading(false);
                }

                if (
                    suggestionAbortRef.current ===
                    controller
                ) {

                    suggestionAbortRef.current =
                        null;
                }
            }

        }, 300);


        // =====================================================
        // CLEANUP
        // =====================================================

        return () => {

            clearTimeout(timer);

            controller.abort();

            if (
                suggestionAbortRef.current ===
                controller
            ) {

                suggestionAbortRef.current =
                    null;
            }

            requestIdRef.current += 1;
        };

    }, [
        keyword,
        open,
    ]);

    const submitSearch = (value) => {
        const text =
            String(value ?? "").trim();

        if (!text) {
            return;
        }

        requestIdRef.current += 1;

        suggestionAbortRef.current?.abort();

        suggestionAbortRef.current = null;

        setKeyword(text);

        setOpen(false);

        setSuggestions([]);

        setActiveIndex(-1);

        setLoading(false);

        // Vẫn thực hiện tìm kiếm chính thức.

        onSearch?.(text);
    };

    const clearSearch = () => {
        requestIdRef.current += 1;

        suggestionAbortRef.current?.abort();

        suggestionAbortRef.current = null;

        setKeyword("");

        setSuggestions([]);

        setActiveIndex(-1);

        setLoading(false);

        setOpen(false);

        inputRef.current?.focus();
    };

    const handleKeyDown = (event) => {
        if (event.key === "Escape") {
            setOpen(false);
            return;
        }

        if (
            event.key === "ArrowDown" &&
            open &&
            suggestions.length > 0
        ) {
            event.preventDefault();

            setActiveIndex((current) =>
                Math.min(
                    current + 1,
                    suggestions.length - 1
                )
            );

            return;
        }

        if (
            event.key === "ArrowUp" &&
            open &&
            suggestions.length > 0
        ) {
            event.preventDefault();

            setActiveIndex((current) =>
                Math.max(current - 1, -1)
            );

            return;
        }

        if (event.key === "Enter") {
            event.preventDefault();

            if (
                open &&
                activeIndex >= 0 &&
                suggestions[activeIndex]
            ) {
                submitSearch(suggestions[activeIndex]);
            } else {
                submitSearch(keyword);
            }
        }
    };

    const showDropdown =
        open &&
        keyword.trim().length >= 2 &&
        (loading || suggestions.length > 0);

    return (
        <div
            ref={rootRef}
            className="relative w-full"
        >
            <div
                className="
                    flex items-center gap-2
                    w-full h-11
                    rounded-xl
                    border border-[#D7E0E8]
                    bg-white px-3
                    focus-within:border-[#587C8D]
                    focus-within:ring-2
                    focus-within:ring-[#587C8D]/10
                    transition-all
                "
            >
                <Search
                    size={18}
                    className="shrink-0 text-[#587C8D]"
                />

                <input
                    ref={inputRef}
                    type="text"
                    value={keyword}
                    placeholder={placeholder}
                    autoComplete="off"
                    aria-label="Tìm kiếm dịch vụ"
                    aria-autocomplete="list"
                    aria-expanded={showDropdown}
                    aria-controls="ocean-service-suggestions"
                    onChange={(event) => {
                        setKeyword(event.target.value);
                        setOpen(true);
                        setActiveIndex(-1);
                    }}
                    onFocus={() => {
                        if (keyword.trim().length >= 2) {
                            setOpen(true);
                        }
                    }}
                    onKeyDown={handleKeyDown}
                    className="
                        flex-1 min-w-0
                        bg-transparent outline-none
                        text-[13px] text-[#2F416D]
                        placeholder:text-gray-400
                    "
                />

                {loading && (
                    <Loader2
                        size={15}
                        className="
                            text-[#587C8D]
                            animate-spin
                        "
                    />
                )}

                {keyword && (
                    <button
                        type="button"
                        onClick={clearSearch}
                        aria-label="Xóa từ khóa"
                        className="
                            text-gray-400
                            hover:text-[#2F416D]
                        "
                    >
                        <X size={16} />
                    </button>
                )}

                <button
                    type="button"
                    onClick={() => submitSearch(keyword)}
                    className="
                        rounded-lg
                        bg-[#2F416D] text-white
                        px-3 py-1.5
                        text-xs font-semibold
                        hover:bg-[#587C8D]
                        transition-colors
                    "
                >
                    Tìm
                </button>
            </div>

            {showDropdown && (
                <div
                    id="ocean-service-suggestions"
                    role="listbox"
                    className="
                        absolute left-0 right-0 top-full
                        mt-2 z-50
                        overflow-hidden rounded-xl
                        border border-[#DDE5EC]
                        bg-white
                        shadow-[0_12px_36px_rgba(47,65,109,0.13)]
                        py-1
                    "
                >
                    {suggestions.map((item, index) => (
                        <button
                            key={`${item}-${index}`}
                            type="button"
                            role="option"
                            aria-selected={
                                activeIndex === index
                            }
                            onPointerDown={(event) => {
                                event.preventDefault();
                            }}
                            onClick={() => {
                                submitSearch(item);
                            }}
                            onMouseEnter={() => {
                                setActiveIndex(index);
                            }}
                            className={`
                                flex items-center
                                w-full gap-3
                                px-4 py-2.5
                                text-left
                                transition-colors
                                ${
                                    activeIndex === index
                                        ? "bg-[#F5EFEB]"
                                        : "hover:bg-[#F5EFEB]"
                                }
                            `}
                        >
                            <Search
                                size={15}
                                className="
                                    shrink-0
                                    text-[#587C8D]
                                "
                            />

                            <span
                                className="
                                    flex-1 min-w-0
                                    truncate
                                    text-[13px]
                                    font-medium
                                    text-[#2F416D]
                                "
                            >
                                {item}
                            </span>

                            <ArrowUpLeft
                                size={13}
                                className="
                                    shrink-0
                                    text-gray-300
                                "
                            />
                        </button>
                    ))}

                    {loading && suggestions.length === 0 && (
                        <div
                            className="
                                px-4 py-3
                                text-xs text-gray-400
                            "
                        >
                            Đang tìm gợi ý...
                        </div>
                    )}
                </div>
            )}
        </div>
    );
}
