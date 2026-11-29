import { useMemo } from "react";

import {
    Link,
    useLocation,
} from "react-router-dom";

import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

import {
    ChevronLeft,
    ChevronRight,
    ListTree,
    Link2,
} from "lucide-react";

import {
    getHelpPath,
} from "../../config/helpLinks";

// =====================================================
// PARSE MARKDOWN DOCUMENT
// =====================================================

function parseDocument(content) {
    const lines = String(content || "")
        .replace(/\r\n/g, "\n")
        .split("\n");

    const introduction = [];
    const sections = [];

    let currentSection = null;
    let fence = null;

    const headingPattern =
        /^##\s+(.+?)\s+\{#([a-zA-Z0-9_-]+)\}\s*$/;

    for (const line of lines) {
        const fenceMatch = line.match(
            /^\s*(`{3,}|~{3,})(.*)$/
        );

        if (fenceMatch) {
            const marker = fenceMatch[1];

            if (!fence) {
                fence = {
                    character: marker[0],
                    length: marker.length,
                };
            } else if (
                marker[0] === fence.character &&
                marker.length >= fence.length &&
                !fenceMatch[2].trim()
            ) {
                fence = null;
            }

            if (currentSection) {
                currentSection.lines.push(line);
            } else {
                introduction.push(line);
            }

            continue;
        }

        const heading = !fence
            ? line.match(headingPattern)
            : null;

        if (heading) {
            currentSection = {
                title: heading[1],
                id: heading[2],
                lines: [],
            };

            sections.push(currentSection);

            continue;
        }

        if (currentSection) {
            currentSection.lines.push(line);
        } else {
            introduction.push(line);
        }
    }

    return {
        introduction: introduction.join("\n").trim(),

        sections: sections.map((section) => ({
            id: section.id,
            title: section.title,
            content: section.lines.join("\n").trim(),
        })),
    };
}

// =====================================================
// MARKDOWN STYLES
// =====================================================

const markdownComponents = {
    h1: ({ children }) => (
        <h2
            className="
                mb-3 mt-5 text-[20px]
                font-bold text-[#2F416D]
            "
        >
            {children}
        </h2>
    ),

    h2: ({ children }) => (
        <h3
            className="
                mb-2 mt-5 text-[17px]
                font-semibold text-[#2F416D]
            "
        >
            {children}
        </h3>
    ),

    h3: ({ children }) => (
        <h3
            className="
                mb-2 mt-4 text-[15px]
                font-semibold leading-6
                text-[#2F416D]
            "
        >
            {children}
        </h3>
    ),

    h4: ({ children }) => (
        <h4
            className="
                mb-2 mt-3 text-[14px]
                font-semibold text-[#2F416D]
            "
        >
            {children}
        </h4>
    ),

    p: ({ children }) => (
        <p
            className="
                mb-3 break-words
                text-[14px] leading-[1.85]
                text-[#2F416D]/85
                last:mb-0
            "
        >
            {children}
        </p>
    ),

    ul: ({ children }) => (
        <ul
            className="
                mb-3 list-disc
                space-y-1 pl-5
                text-[14px] leading-7
                text-[#2F416D]/85
                marker:text-[#587C8D]
            "
        >
            {children}
        </ul>
    ),

    ol: ({ children, start }) => (
        <ol
            start={start}
            className="
                mb-3 list-decimal
                space-y-1 pl-5
                text-[14px] leading-7
                text-[#2F416D]/85
                marker:text-[#587C8D]
            "
        >
            {children}
        </ol>
    ),

    li: ({ children }) => (
        <li className="pl-0.5">
            {children}
        </li>
    ),

    strong: ({ children }) => (
        <strong className="font-semibold text-[#2F416D]">
            {children}
        </strong>
    ),

    blockquote: ({ children }) => (
        <blockquote
            className="
                my-3 rounded-r-lg
                border-l-[3px] border-[#587C8D]
                bg-[#F5EFEB]/70
                px-4 py-3
            "
        >
            {children}
        </blockquote>
    ),

    hr: () => (
        <hr className="my-5 border-[#CBD9E6]/70" />
    ),

    table: ({ children }) => (
        <div
            className="
                my-4 w-full overflow-x-auto
                rounded-lg
                border border-[#CBD9E6]/80
            "
        >
            <table
                className="
                    w-full border-collapse
                    text-left text-[13px]
                    leading-6
                "
            >
                {children}
            </table>
        </div>
    ),

    thead: ({ children }) => (
        <thead className="bg-[#CBD9E6]/45">
            {children}
        </thead>
    ),

    th: ({ children }) => (
        <th
            className="
                border-b border-[#CBD9E6]
                px-3 py-2.5 font-semibold
                text-[#2F416D]
            "
        >
            {children}
        </th>
    ),

    td: ({ children }) => (
        <td
            className="
                border-b border-[#CBD9E6]/50
                px-3 py-2.5 align-top
                text-[#2F416D]/85
            "
        >
            {children}
        </td>
    ),

    tr: ({ children }) => (
        <tr className="hover:bg-[#F5EFEB]/35">
            {children}
        </tr>
    ),

    code: ({ children }) => (
        <code
            className="
                rounded bg-[#CBD9E6]/35
                px-1 py-0.5 font-mono
                text-[12px] text-[#2F416D]
            "
        >
            {children}
        </code>
    ),

    pre: ({ children }) => (
        <pre
            className="
                my-3 overflow-x-auto
                rounded-lg bg-[#F5EFEB]
                p-3
            "
        >
            {children}
        </pre>
    ),

    img: ({ src, alt }) => (
        <img
            src={src}
            alt={alt || ""}
            loading="lazy"
            className="
                my-4 h-auto max-w-full
                rounded-xl
                border border-[#CBD9E6]/60
            "
        />
    ),

    a: ({ href, children }) => {
        const className = [
            "break-words font-medium",
            "text-[#587C8D] underline",
            "underline-offset-2",
            "hover:text-[#2F416D]",
        ].join(" ");

        if (!href) {
            return <span>{children}</span>;
        }

        const internalLink =
            (
                href.startsWith("/") &&
                !href.startsWith("//")
            ) ||
            href.startsWith("#");

        if (internalLink) {
            return (
                <Link
                    to={href}
                    className={className}
                >
                    {children}
                </Link>
            );
        }

        return (
            <a
                href={href}
                target="_blank"
                rel="noopener noreferrer"
                className={className}
            >
                {children}
            </a>
        );
    },
};

// =====================================================
// MARKDOWN CONTENT
// =====================================================

function MarkdownContent({ content }) {
    return (
        <ReactMarkdown
            remarkPlugins={[remarkGfm]}
            components={markdownComponents}
            skipHtml
        >
            {content}
        </ReactMarkdown>
    );
}

// =====================================================
// ARTICLE NAVIGATION
// =====================================================

function ArticleNavigation({
    previous,
    next,
}) {
    return (
        <div
            className="
                mt-7 grid grid-cols-1 gap-2
                border-t border-[#CBD9E6]/70
                pt-4 sm:grid-cols-2
            "
        >
            <div>
                {previous && (
                    <Link
                        to={getHelpPath(previous.slug)}
                        className="
                            flex h-full items-center
                            gap-3 rounded-lg
                            border border-[#CBD9E6]/70
                            px-3 py-3
                            transition-colors
                            hover:bg-[#F5EFEB]/60
                        "
                    >
                        <ChevronLeft
                            size={18}
                            className="shrink-0 text-[#587C8D]"
                        />

                        <div className="min-w-0">
                            <p className="text-[11px] text-[#587C8D]">
                                Tài liệu trước
                            </p>

                            <p
                                className="
                                    text-[13px]
                                    font-semibold
                                    text-[#2F416D]
                                "
                            >
                                {previous.title}
                            </p>
                        </div>
                    </Link>
                )}
            </div>

            <div>
                {next && (
                    <Link
                        to={getHelpPath(next.slug)}
                        className="
                            flex h-full items-center
                            justify-end gap-3
                            rounded-lg
                            border border-[#CBD9E6]/70
                            px-3 py-3 text-right
                            transition-colors
                            hover:bg-[#F5EFEB]/60
                        "
                    >
                        <div className="min-w-0">
                            <p className="text-[11px] text-[#587C8D]">
                                Tài liệu tiếp theo
                            </p>

                            <p
                                className="
                                    text-[13px]
                                    font-semibold
                                    text-[#2F416D]
                                "
                            >
                                {next.title}
                            </p>
                        </div>

                        <ChevronRight
                            size={18}
                            className="shrink-0 text-[#587C8D]"
                        />
                    </Link>
                )}
            </div>
        </div>
    );
}

// =====================================================
// MAIN ARTICLE COMPONENT
// =====================================================

export default function HelpArticle({
    document,
    previous,
    next,
}) {
    const location = useLocation();

    const article = useMemo(
        () => parseDocument(document.content),
        [document.content]
    );

    const activeSection = location.hash.slice(1);

    return (
        <article
            className="
                min-w-0 w-full
                rounded-[14px]
                border border-[#CBD9E6]/70
                bg-white
                px-5 py-5
                sm:px-7 sm:py-6
                lg:px-9
            "
        >
            {/* ARTICLE HEADER */}

            <header
                className="
                    mb-5 border-b
                    border-[#CBD9E6]/60
                    pb-4
                "
            >
                <h1
                    className="
                        text-[24px] font-bold
                        leading-tight tracking-tight
                        text-[#2F416D]
                        sm:text-[28px]
                    "
                >
                    {document.title}
                </h1>

                {document.description && (
                    <p
                        className="
                            mt-2 text-[13px]
                            leading-6 text-[#587C8D]
                        "
                    >
                        {document.description}
                    </p>
                )}

                {document.version && (
                    <p
                        className="
                            mt-2 text-[11px]
                            text-[#587C8D]
                        "
                    >
                        Phiên bản tài liệu: {document.version}
                    </p>
                )}
            </header>

            {/* INTRODUCTION */}

            {article.introduction && (
                <div className="mb-5">
                    <MarkdownContent
                        content={article.introduction}
                    />
                </div>
            )}

            {/* TABLE OF CONTENTS */}

            {article.sections.length > 0 && (
                <nav
                    aria-label="Mục lục tài liệu"
                    className="
                        mb-7 rounded-xl
                        border border-[#CBD9E6]/60
                        bg-[#F5EFEB]/65
                        px-4 py-3.5
                    "
                >
                    <div className="mb-2 flex items-center gap-2">
                        <ListTree
                            size={17}
                            className="text-[#587C8D]"
                        />

                        <h2
                            className="
                                text-[14px] font-semibold
                                text-[#2F416D]
                            "
                        >
                            Mục lục
                        </h2>
                    </div>

                    <div className="space-y-0.5">
                        {article.sections.map((section) => (
                            <Link
                                key={section.id}
                                to={getHelpPath(
                                    document.slug,
                                    section.id
                                )}
                                aria-current={
                                    activeSection === section.id
                                        ? "location"
                                        : undefined
                                }
                                className={[
                                    "flex items-center gap-2",
                                    "rounded-md px-1 py-1",
                                    "text-[13px] leading-6",
                                    "transition-colors",

                                    activeSection === section.id
                                        ? "font-semibold text-[#2F416D]"
                                        : "text-[#587C8D] hover:text-[#2F416D]",
                                ].join(" ")}
                            >
                                <ChevronRight
                                    size={12}
                                    className="shrink-0"
                                />

                                <span>
                                    {section.title}
                                </span>
                            </Link>
                        ))}
                    </div>
                </nav>
            )}

            {/* ARTICLE SECTIONS */}

            <div className="space-y-7">
                {article.sections.map((section) => (
                    <section
                        key={section.id}
                        id={section.id}
                        className="min-w-0 scroll-mt-[115px]"
                    >
                        <div
                            className="
                                group mb-3 flex
                                items-start gap-2
                            "
                        >
                            <h2
                                className="
                                    text-[18px] font-semibold
                                    leading-7 text-[#2F416D]
                                "
                            >
                                {section.title}
                            </h2>

                            <Link
                                to={getHelpPath(
                                    document.slug,
                                    section.id
                                )}
                                aria-label={`Liên kết đến ${section.title}`}
                                className="
                                    mt-1.5 shrink-0
                                    text-[#587C8D]
                                    opacity-60
                                    transition-opacity
                                    hover:opacity-100
                                    focus-visible:opacity-100
                                    lg:opacity-0
                                    lg:group-hover:opacity-100
                                "
                            >
                                <Link2 size={15} />
                            </Link>
                        </div>

                        <MarkdownContent
                            content={section.content}
                        />
                    </section>
                ))}
            </div>

            {/* PREVIOUS / NEXT DOCUMENT */}

            <ArticleNavigation
                previous={previous}
                next={next}
            />
        </article>
    );
}