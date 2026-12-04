import { Search, X } from "lucide-react";

import ProviderApprovalDetail from "./ProviderApprovalDetail";

const STATUS_OPTIONS = [
    {
        value: "ALL",
        label: "Tất cả",
    },
    {
        value: "Chờ xét duyệt",
        label: "Chờ",
    },
    {
        value: "Đã phê duyệt",
        label: "Duyệt",
    },
    {
        value: "Đã từ chối",
        label: "Từ chối",
    },
];

export default function ProviderApprovalWorkspace({
    allRequests,
    requests,
    counts,
    page,
    totalPages,
    onPageChange,

    keyword,
    selectedStatus,
    selectedRequest,

    loading,
    error,

    onKeywordChange,
    onStatusChange,
    onSelect,
    onBack,
    onRetry,

    onApprove,
    onReject,

    approvingId,
    rejectingId,
}) {
    const showMobileDetail =
        Boolean(selectedRequest);

    const getCount = (status) => {
        if (counts) {
            return counts[status] ?? 0;
        }
        if (status === "ALL") {
            return allRequests.length;
        }

        return allRequests.filter(
            (item) =>
                item.status === status
        ).length;
    };

    return (
        <div className="flex min-h-0 flex-1 overflow-hidden rounded-md border border-sky bg-white">
            {/* LEFT PANEL */}
            <aside
                className={`
                    min-h-0 w-full flex-col bg-white
                    lg:w-[330px] lg:shrink-0 lg:border-r lg:border-sky
                    ${showMobileDetail ? "hidden lg:flex" : "flex"}
                `}
            >
                {/* SEARCH */}
                <div className="shrink-0 border-b border-sky px-2.5 py-2">
                    <div className="relative">
                        <Search
                            size={14}
                            className="absolute left-2.5 top-1/2 -translate-y-1/2 text-teal"
                        />

                        <input
                            value={keyword}
                            onChange={(event) =>
                                onKeywordChange(
                                    event.target.value
                                )
                            }
                            placeholder="Tìm mã hồ sơ, người đăng ký..."
                            className="h-9 w-full rounded-md border border-sky bg-white pl-8 pr-8 text-[13px] font-medium text-navy outline-none placeholder:text-teal/60 focus:border-teal"
                        />

                        {keyword && (
                            <button
                                type="button"
                                onClick={() =>
                                    onKeywordChange("")
                                }
                                className="absolute right-1.5 top-1/2 flex h-6 w-6 -translate-y-1/2 items-center justify-center rounded text-teal hover:bg-beige hover:text-navy"
                                aria-label="Xóa tìm kiếm"
                            >
                                <X size={13} />
                            </button>
                        )}
                    </div>

                    {/* FILTER */}
                    <div className="mt-2 grid grid-cols-4 overflow-hidden rounded-md border border-sky">
                        {STATUS_OPTIONS.map(
                            (option, index) => {
                                const active =
                                    selectedStatus ===
                                    option.value;

                                return (
                                    <button
                                        key={
                                            option.value
                                        }
                                        type="button"
                                        onClick={() =>
                                            onStatusChange(
                                                option.value
                                            )
                                        }
                                        className={`
                                            relative h-9 px-1 text-[11px] font-semibold transition
                                            ${index <
                                                STATUS_OPTIONS.length -
                                                1
                                                ? "border-r border-sky"
                                                : ""
                                            }
                                            ${active
                                                ? "bg-navy text-white"
                                                : "bg-white text-teal hover:bg-beige/40 hover:text-navy"
                                            }
                                        `}
                                    >
                                        {option.label}

                                        <span
                                            className={`ml-1 text-[10px] ${active
                                                ? "text-white/70"
                                                : "text-teal/60"
                                                }`}
                                        >
                                            {getCount(
                                                option.value
                                            )}
                                        </span>
                                    </button>
                                );
                            }
                        )}
                    </div>
                </div>

                {/* LIST HEADER */}
                <div className="grid h-8 shrink-0 grid-cols-[58px_minmax(0,1fr)] items-center border-b border-sky bg-slate-50/70 px-2.5 text-[11px] font-semibold text-teal">
                    <span>Mã</span>
                    <span>Người đăng ký</span>
                </div>

                {/* LIST */}
                <div className="min-h-0 flex-1 overflow-y-auto">
                    {loading ? (
                        Array.from({
                            length: 8,
                        }).map(
                            (_, index) => (
                                <div
                                    key={
                                        index
                                    }
                                    className="grid h-10 animate-pulse grid-cols-[58px_minmax(0,1fr)] items-center border-b border-sky/40 px-2.5"
                                >
                                    <div className="h-2.5 w-8 bg-slate-200" />
                                    <div className="h-2.5 w-2/3 bg-slate-100" />
                                </div>
                            )
                        )
                    ) : error ? (
                        <div className="p-4 text-center">
                            <p className="text-[12px] font-medium text-rose-600">
                                {error}
                            </p>

                            <button
                                type="button"
                                onClick={onRetry}
                                className="mt-2 h-7 rounded-md border border-sky px-3 text-[11px] font-semibold text-navy hover:bg-beige"
                            >
                                Thử lại
                            </button>
                        </div>
                    ) : requests.length ===
                        0 ? (
                        <div className="p-5 text-center text-[12px] text-teal">
                            Không tìm thấy hồ sơ
                        </div>
                    ) : (
                        requests.map(
                            (item) => {
                                const selected =
                                    Number(
                                        selectedRequest?.id
                                    ) ===
                                    Number(
                                        item.id
                                    );

                                return (
                                    <button
                                        key={
                                            item.id
                                        }
                                        type="button"
                                        onClick={() =>
                                            onSelect(
                                                item.id
                                            )
                                        }
                                        className={`
                                            grid h-[42px] w-full
                                            grid-cols-[58px_minmax(0,1fr)]
                                            items-center border-b border-l-[3px]
                                            border-b-sky/40 px-2 text-left
                                            transition-colors
                                            ${selected
                                                ? "border-l-navy bg-sky/25"
                                                : "border-l-transparent bg-white hover:bg-slate-50"
                                            }
                                        `}
                                    >
                                        <span className="font-mono text-[11px] font-bold text-teal">
                                            HS
                                            {
                                                item.id
                                            }
                                        </span>

                                        <span className="truncate text-[13px] font-semibold text-navy">
                                            {
                                                item.fullName
                                            }
                                        </span>
                                    </button>
                                );
                            }
                        )
                    )}
                </div>

                {/* PAGINATION */}
                {!error && requests.length > 0 && (
                    <div className="flex h-11 shrink-0 items-center justify-between border-t border-sky px-2.5">
                        <button
                            type="button"
                            onClick={() => onPageChange(page - 1)}
                            disabled={loading || page <= 0}
                            className="h-8 rounded-md border border-sky px-3 text-[12px] font-semibold text-navy hover:bg-beige disabled:opacity-40"
                        >
                            ‹ Trước
                        </button>

                        <span className="text-[12px] font-semibold text-teal">
                            Trang {page + 1}/{totalPages}
                        </span>

                        <button
                            type="button"
                            onClick={() => onPageChange(page + 1)}
                            disabled={loading || page + 1 >= totalPages}
                            className="h-8 rounded-md border border-sky px-3 text-[12px] font-semibold text-navy hover:bg-beige disabled:opacity-40"
                        >
                            Sau ›
                        </button>
                    </div>
                )}
            </aside>

            {/* RIGHT PANEL */}
            <main
                className={`
                    min-h-0 min-w-0 flex-1 bg-white
                    ${showMobileDetail ? "block" : "hidden lg:block"}
                `}
            >
                <ProviderApprovalDetail
                    request={
                        selectedRequest
                    }
                    onBack={
                        onBack
                    }
                    onApprove={
                        onApprove
                    }
                    onReject={
                        onReject
                    }
                    approvingId={
                        approvingId
                    }
                    rejectingId={
                        rejectingId
                    }
                />
            </main>
        </div>
    );
}