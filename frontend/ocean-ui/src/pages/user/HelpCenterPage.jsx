import {
    useEffect,
    useRef,
    useState,
} from "react";

import {
    Link,
    Navigate,
    useLocation,
    useParams,
} from "react-router-dom";

import {
    House,
    ChevronRight,
    LoaderCircle,
    AlertCircle,
    RefreshCw,
    FileText,
} from "lucide-react";

import {
    getHelpDocuments,
    getHelpDocument,
} from "../../api/DocumentApi";

import {
    DEFAULT_HELP_SLUG,
    HELP_LINKS,
    getHelpPath,
} from "../../config/helpLinks";

import HelpSidebar from "../../components/help/HelpSidebar";
import HelpArticle from "../../components/help/HelpArticle";

// =====================================================
// SHARED CARD
// =====================================================

const cardClass =
    "rounded-[14px] " +
    "border border-[#CBD9E6]/70 " +
    "bg-white";

// =====================================================
// LOADING STATE
// =====================================================

function LoadingState() {
    return (
        <div
            className={`
                ${cardClass}
                flex min-h-[420px]
                flex-col items-center
                justify-center gap-3 p-6
            `}
        >
            <LoaderCircle
                size={28}
                strokeWidth={1.8}
                className="animate-spin text-[#587C8D]"
            />

            <p className="text-[13px] text-[#587C8D]">
                Đang tải tài liệu...
            </p>
        </div>
    );
}

// =====================================================
// ERROR STATE
// =====================================================

function ErrorState({
    error,
    onRetry,
}) {
    const notFound = error?.status === 404;

    const Icon = notFound
        ? FileText
        : AlertCircle;

    return (
        <div
            className={`
                ${cardClass}
                flex min-h-[420px]
                flex-col items-center
                justify-center p-6 text-center
            `}
        >
            <div
                className="
                    mb-3 flex h-12 w-12
                    items-center justify-center
                    rounded-full
                    bg-[#CBD9E6]/50
                    text-[#587C8D]
                "
            >
                <Icon
                    size={23}
                    strokeWidth={1.8}
                />
            </div>

            <h2
                className="
                    text-[16px] font-semibold
                    text-[#2F416D]
                "
            >
                {notFound
                    ? "Không tìm thấy tài liệu"
                    : "Không thể tải tài liệu"}
            </h2>

            <p
                className="
                    mt-1 max-w-[360px]
                    text-[13px] leading-6
                    text-[#587C8D]
                "
            >
                {error?.message ||
                    "Vui lòng thử lại sau."}
            </p>

            {notFound ? (
                <Link
                    to={HELP_LINKS.about}
                    className="
                        mt-4 rounded-lg
                        bg-[#587C8D]
                        px-4 py-2
                        text-[12px] font-semibold
                        text-white
                        hover:bg-[#2F416D]
                    "
                >
                    Về trung tâm trợ giúp
                </Link>
            ) : (
                <button
                    type="button"
                    onClick={onRetry}
                    className="
                        mt-4 flex items-center
                        gap-2 rounded-lg
                        bg-[#587C8D] px-4 py-2
                        text-[12px] font-semibold
                        text-white
                        hover:bg-[#2F416D]
                    "
                >
                    <RefreshCw size={14} />

                    Thử lại
                </button>
            )}
        </div>
    );
}

// =====================================================
// HELP CENTER PAGE
// =====================================================

export default function HelpCenterPage() {
    const { slug } = useParams();
    const location = useLocation();
    const isLoggedIn = Boolean(
        localStorage.getItem("token")
    );

    const homePath = isLoggedIn
        ? "/user/booking-map"
        : "/";

    const activeSlug = slug || DEFAULT_HELP_SLUG;

    const articleContainerRef = useRef(null);
    const documentCacheRef = useRef(new Map());

    // =================================================
    // STATE
    // =================================================

    const [documents, setDocuments] = useState([]);

    const [document, setDocument] = useState(null);

    const [listLoading, setListLoading] = useState(true);

    const [documentLoading, setDocumentLoading] =
        useState(true);

    const [listError, setListError] = useState("");

    const [documentError, setDocumentError] =
        useState(null);

    const [listRetry, setListRetry] = useState(0);

    const [documentRetry, setDocumentRetry] =
        useState(0);

    // =================================================
    // LOAD DOCUMENT LIST
    // =================================================

    useEffect(() => {
        const controller = new AbortController();

        let active = true;

        async function loadDocuments() {
            try {
                setListLoading(true);
                setListError("");

                const response = await getHelpDocuments(
                    controller.signal
                );

                if (!active) {
                    return;
                }

                if (!Array.isArray(response)) {
                    throw new Error(
                        "Danh mục tài liệu không hợp lệ."
                    );
                }

                const sortedDocuments =
                    [...response].sort(
                        (first, second) =>
                            first.order - second.order
                    );

                setDocuments(sortedDocuments);
            } catch (error) {
                if (
                    !active ||
                    error.name === "AbortError"
                ) {
                    return;
                }

                setListError(
                    error.message ||
                    "Không thể tải danh mục tài liệu."
                );

                console.error(
                    "LOAD DOCUMENT LIST ERROR",
                    error
                );
            } finally {
                if (active) {
                    setListLoading(false);
                }
            }
        }

        loadDocuments();

        return () => {
            active = false;
            controller.abort();
        };
    }, [listRetry]);

    // =================================================
    // LOAD DOCUMENT DETAIL
    // =================================================

    useEffect(() => {
        if (!slug) {
            return;
        }

        const controller = new AbortController();

        let active = true;

        async function loadDocument() {
            setDocumentError(null);

            const cachedDocument =
                documentCacheRef.current.get(activeSlug);

            if (cachedDocument) {
                setDocument(cachedDocument);
                setDocumentLoading(false);

                return;
            }

            try {
                setDocumentLoading(true);
                setDocument(null);

                const response = await getHelpDocument(
                    activeSlug,
                    controller.signal
                );

                if (!active) {
                    return;
                }

                if (
                    response?.slug !== activeSlug ||
                    typeof response?.content !== "string"
                ) {
                    throw new Error(
                        "Nội dung tài liệu không hợp lệ."
                    );
                }

                documentCacheRef.current.set(
                    activeSlug,
                    response
                );

                setDocument(response);
            } catch (error) {
                if (
                    !active ||
                    error.name === "AbortError"
                ) {
                    return;
                }

                setDocumentError({
                    slug: activeSlug,
                    status: error.status || 500,
                    message:
                        error.message ||
                        "Không thể tải nội dung tài liệu.",
                });

                console.error(
                    "LOAD DOCUMENT DETAIL ERROR",
                    error
                );
            } finally {
                if (active) {
                    setDocumentLoading(false);
                }
            }
        }

        loadDocument();

        return () => {
            active = false;
            controller.abort();
        };
    }, [
        slug,
        activeSlug,
        documentRetry,
    ]);

    // =================================================
    // CURRENT DOCUMENT
    // =================================================

    const currentDocument =
        document?.slug === activeSlug
            ? document
            : null;

    const currentError =
        documentError?.slug === activeSlug
            ? documentError
            : null;

    // =================================================
    // SCROLL TO DOCUMENT SECTION
    // =================================================

    useEffect(() => {
        if (
            documentLoading ||
            !currentDocument
        ) {
            return;
        }

        const frame = window.requestAnimationFrame(() => {
            let sectionId = location.hash.slice(1);

            if (sectionId) {
                try {
                    sectionId = decodeURIComponent(sectionId);
                } catch {
                    // Giữ nguyên ID nếu hash không hợp lệ.
                }

                const sections =
                    articleContainerRef.current
                        ?.querySelectorAll("section[id]");

                const target = sections
                    ? Array.from(sections).find(
                        (item) => item.id === sectionId
                    )
                    : null;

                if (target) {
                    target.scrollIntoView({
                        behavior: "auto",
                        block: "start",
                    });

                    return;
                }
            }

            window.scrollTo({
                top: 0,
                left: 0,
                behavior: "auto",
            });
        });

        return () => {
            window.cancelAnimationFrame(frame);
        };
    }, [
        currentDocument,
        documentLoading,
        location.pathname,
        location.hash,
        location.key,
    ]);

    // =================================================
    // BROWSER TITLE
    // =================================================

    useEffect(() => {
        const previousTitle = window.document.title;

        window.document.title = currentDocument
            ? `${currentDocument.title} | Ocean`
            : "Trung tâm trợ giúp | Ocean";

        return () => {
            window.document.title = previousTitle;
        };
    }, [currentDocument]);

    // =================================================
    // ARTICLE NAVIGATION
    // =================================================

    const activeIndex = documents.findIndex(
        (item) => item.slug === activeSlug
    );

    const previousDocument =
        activeIndex > 0
            ? documents[activeIndex - 1]
            : null;

    const nextDocument =
        activeIndex >= 0 &&
        activeIndex < documents.length - 1
            ? documents[activeIndex + 1]
            : null;

    // =================================================
    // DEFAULT ROUTE
    // =================================================

    if (!slug) {
        return (
            <Navigate
                to={getHelpPath(DEFAULT_HELP_SLUG)}
                replace
            />
        );
    }

    // =================================================
    // RENDER
    // =================================================

    return (
        <div
            className="
                min-h-screen
                bg-[#F5EFEB]
                pb-10 text-[#2F416D]
            "
        >
            <div
                className="
                    mx-auto w-full
                    max-w-[1300px]
                    px-3 pt-3 sm:px-4
                "
            >
                {/* BREADCRUMB */}

                <nav
                    aria-label="Đường dẫn điều hướng"
                    className="
                        mb-3 flex flex-wrap
                        items-center gap-1.5
                        text-[12px] leading-5
                        text-[#587C8D]
                    "
                >
                    <Link
                        to={homePath}
                        className="
                            flex items-center gap-1.5
                            transition-colors
                            hover:text-[#2F416D]
                        "
                    >
                        <House size={14} />

                        Trang chủ
                    </Link>

                    <ChevronRight size={12} />

                    <Link
                        to={HELP_LINKS.home}
                        className="hover:text-[#2F416D]"
                    >
                        Trung tâm trợ giúp
                    </Link>

                    {currentDocument && (
                        <>
                            <ChevronRight size={12} />

                            <span
                                aria-current="page"
                                className="
                                    font-medium
                                    text-[#2F416D]
                                "
                            >
                                {currentDocument.title}
                            </span>
                        </>
                    )}
                </nav>

                {/* PAGE HEADING */}

                <div className="mb-3 px-1">
                    <h2
                        className="
                            text-[22px] font-bold
                            tracking-tight
                            text-[#2F416D]
                        "
                    >
                        Trung tâm trợ giúp
                    </h2>

                    <p
                        className="
                            mt-1 text-[13px]
                            leading-6 text-[#587C8D]
                        "
                    >
                        Hướng dẫn sử dụng và các chính sách của Ocean
                    </p>
                </div>

                {/* DOCUMENT LIST ERROR */}

                {listError && (
                    <div
                        className="
                            mb-2 flex flex-wrap
                            items-center justify-between
                            gap-2 rounded-lg
                            border border-[#CBD9E6]/70
                            bg-white px-3 py-2
                        "
                    >
                        <div
                            className="
                                flex items-center gap-2
                                text-[12px]
                                text-[#587C8D]
                            "
                        >
                            <AlertCircle
                                size={15}
                                className="shrink-0"
                            />

                            {listError}
                        </div>

                        <button
                            type="button"
                            onClick={() =>
                                setListRetry(
                                    (previous) => previous + 1
                                )
                            }
                            className="
                                flex items-center gap-1.5
                                rounded-md px-2 py-1
                                text-[12px] font-semibold
                                text-[#587C8D]
                                hover:bg-[#F5EFEB]
                            "
                        >
                            <RefreshCw size={13} />

                            Thử lại
                        </button>
                    </div>
                )}

                {/* MAIN LAYOUT */}

                <div
                    className="
                        flex flex-col
                        items-stretch gap-2
                        lg:flex-row lg:items-start
                    "
                >
                    {/* LEFT SIDEBAR */}

                    <HelpSidebar
                        documents={documents}
                        activeSlug={activeSlug}
                        loading={listLoading}
                    />

                    {/* RIGHT CONTENT */}

                    <main
                        ref={articleContainerRef}
                        className="min-w-0 flex-1"
                    >
                        {currentError ? (
                            <ErrorState
                                error={currentError}
                                onRetry={() => {
                                    documentCacheRef.current.delete(
                                        activeSlug
                                    );

                                    setDocumentRetry(
                                        (previous) =>
                                            previous + 1
                                    );
                                }}
                            />
                        ) : (
                            documentLoading ||
                            !currentDocument
                        ) ? (
                            <LoadingState />
                        ) : (
                            <HelpArticle
                                document={currentDocument}
                                previous={previousDocument}
                                next={nextDocument}
                            />
                        )}
                    </main>
                </div>
            </div>
        </div>
    );
}