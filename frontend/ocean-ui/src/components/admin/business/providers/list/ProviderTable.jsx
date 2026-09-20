import {
    AlertTriangle,
    Loader2,
    RefreshCw,
    Store,
} from "lucide-react";

import {
    useEffect,
    useMemo,
    useRef,
    useState,
} from "react";

import ProviderTableRow from "./ProviderTableRow";

const LOAD_SIZE = 20;
const LOAD_DISTANCE = 120;

const ProviderTable = ({
    providers = [],
    loading = false,
    error = "",
    onRetry,
    onView,
}) => {
    const safeProviders = useMemo(() => {
        if (!Array.isArray(providers)) {
            return [];
        }

        return providers.filter(Boolean);
    }, [providers]);

    const [
        visibleCount,
        setVisibleCount,
    ] = useState(LOAD_SIZE);

    const [
        loadingMore,
        setLoadingMore,
    ] = useState(false);

    const loadingMoreRef =
        useRef(false);

    /*
     * =====================================================
     * RESET VISIBLE LIST
     * =====================================================
     *
     * Khi search hoặc filter thay đổi,
     * quay lại batch đầu tiên.
     */

    useEffect(() => {
        setVisibleCount(
            LOAD_SIZE
        );

        setLoadingMore(
            false
        );

        loadingMoreRef.current =
            false;
    }, [safeProviders]);

    /*
     * =====================================================
     * VISIBLE PROVIDERS
     * =====================================================
     */

    const visibleProviders =
        safeProviders.slice(
            0,
            visibleCount
        );

    const hasMore =
        visibleCount <
        safeProviders.length;

    /*
     * =====================================================
     * LOAD MORE
     * =====================================================
     */

    const loadMore = () => {
        if (
            !hasMore ||
            loadingMoreRef.current
        ) {
            return;
        }

        loadingMoreRef.current =
            true;

        setLoadingMore(
            true
        );

        window.setTimeout(
            () => {
                setVisibleCount(
                    (current) =>
                        Math.min(
                            current +
                            LOAD_SIZE,
                            safeProviders.length
                        )
                );

                setLoadingMore(
                    false
                );

                loadingMoreRef.current =
                    false;
            },
            180
        );
    };

    /*
     * =====================================================
     * SCROLL
     * =====================================================
     */

    const handleScroll = (
        event
    ) => {
        const element =
            event.currentTarget;

        const distanceToBottom =
            element.scrollHeight -
            element.scrollTop -
            element.clientHeight;

        if (
            distanceToBottom <=
            LOAD_DISTANCE
        ) {
            loadMore();
        }
    };

    /*
     * =====================================================
     * RENDER
     * =====================================================
     */

    return (
        <section
            className="
                overflow-hidden
                rounded-lg
                border
                border-slate-200
                bg-white
            "
        >
            <div
                onScroll={
                    handleScroll
                }
                className="
                    max-h-[560px]
                    overflow-auto
                "
            >
                <table className="w-full min-w-[1320px] border-collapse text-left">
                    <thead className="sticky top-0 z-10 bg-slate-50">
                        <tr className="border-b border-slate-200">
                            {/* MÃ NCC */}

                            <th className="w-[110px] px-4 py-3 text-xs font-semibold text-[#587C8D]">
                                Mã NCC
                            </th>

                            {/* NHÀ CUNG CẤP */}

                            <th className="min-w-[250px] px-4 py-3 text-xs font-semibold text-[#587C8D]">
                                Nhà cung cấp
                            </th>

                            {/* MÔ HÌNH KINH DOANH */}

                            <th className="w-[175px] px-4 py-3 text-xs font-semibold text-[#587C8D]">
                                Mô hình kinh doanh
                            </th>

                            {/* EMAIL */}

                            <th className="min-w-[250px] px-4 py-3 text-xs font-semibold text-[#587C8D]">
                                Email
                            </th>

                            {/* SỐ ĐIỆN THOẠI */}

                            <th className="w-[180px] px-4 py-3 text-xs font-semibold text-[#587C8D]">
                                Số điện thoại
                            </th>

                            {/* NGÀY THAM GIA */}

                            <th className="w-[160px] px-4 py-3 text-xs font-semibold text-[#587C8D]">
                                Ngày tham gia
                            </th>

                            {/* TRẠNG THÁI */}

                            <th className="w-[170px] px-4 py-3 text-xs font-semibold text-[#587C8D]">
                                Trạng thái
                            </th>

                            {/* ACTION */}

                            <th className="w-[48px] px-3 py-3" />
                        </tr>
                    </thead>

                    <tbody>
                        {loading ? (
                            <LoadingRows />
                        ) : error ? (
                            <ErrorRow
                                error={
                                    error
                                }
                                onRetry={
                                    onRetry
                                }
                            />
                        ) : visibleProviders.length ===
                            0 ? (
                            <EmptyRow />
                        ) : (
                            visibleProviders.map(
                                (
                                    provider,
                                    index
                                ) => (
                                    <ProviderTableRow
                                        key={
                                            provider.profileId ??
                                            provider.authId ??
                                            provider.id ??
                                            index
                                        }
                                        provider={
                                            provider
                                        }
                                        onView={
                                            onView
                                        }
                                    />
                                )
                            )
                        )}
                    </tbody>
                </table>

                {/* =========================================
                    LOAD MORE STATUS
                ========================================== */}

                {!loading &&
                    !error &&
                    visibleProviders.length >
                    0 && (
                        <div className="border-t border-slate-100 bg-white px-4 py-3">
                            {loadingMore ? (
                                <div className="flex items-center justify-center gap-2 text-xs text-slate-500">
                                    <Loader2
                                        size={
                                            14
                                        }
                                        className="animate-spin"
                                    />

                                    Đang tải thêm...
                                </div>
                            ) : hasMore ? (
                                <p className="text-center text-xs text-slate-400">
                                    Cuộn xuống để xem thêm
                                </p>
                            ) : (
                                <p className="text-center text-xs text-slate-400">
                                    Đã hiển thị toàn bộ nhà cung cấp
                                </p>
                            )}
                        </div>
                    )}
            </div>

            {/* =========================================
                TABLE FOOTER
            ========================================== */}

            {!loading &&
                !error &&
                safeProviders.length >
                0 && (
                    <div
                        className="
                            flex
                            items-center
                            justify-between
                            border-t
                            border-slate-200
                            bg-white
                            px-4
                            py-3
                        "
                    >
                        <p className="text-xs text-slate-400">
                            Đang hiển thị{" "}
                            <span className="font-semibold text-slate-600">
                                {
                                    visibleProviders.length
                                }
                            </span>{" "}
                            /{" "}
                            <span className="font-semibold text-slate-600">
                                {
                                    safeProviders.length
                                }
                            </span>{" "}
                            nhà cung cấp
                        </p>
                    </div>
                )}
        </section>
    );
};

/*
 * ============================================================
 * LOADING
 * ============================================================
 */

const LoadingRows = () => {
    return Array.from({
        length: 8,
    }).map((_, index) => (
        <tr
            key={index}
            className="border-b border-slate-100"
        >
            <td
                colSpan={8}
                className="px-4 py-3"
            >
                <div className="h-11 animate-pulse rounded-md bg-slate-100" />
            </td>
        </tr>
    ));
};

/*
 * ============================================================
 * EMPTY
 * ============================================================
 */

const EmptyRow = () => {
    return (
        <tr>
            <td
                colSpan={8}
                className="px-4 py-14 text-center"
            >
                <Store
                    size={30}
                    strokeWidth={
                        1.5
                    }
                    className="mx-auto text-slate-300"
                />

                <p className="mt-3 text-sm font-medium text-slate-600">
                    Không tìm thấy nhà cung cấp
                </p>

                <p className="mt-1 text-xs text-slate-400">
                    Thử thay đổi từ khóa,
                    trạng thái hoặc mô hình.
                </p>
            </td>
        </tr>
    );
};

/*
 * ============================================================
 * ERROR
 * ============================================================
 */

const ErrorRow = ({
    error,
    onRetry,
}) => {
    return (
        <tr>
            <td
                colSpan={8}
                className="px-4 py-14 text-center"
            >
                <AlertTriangle
                    size={30}
                    strokeWidth={
                        1.5
                    }
                    className="mx-auto text-rose-400"
                />

                <p className="mt-3 text-sm font-medium text-slate-700">
                    Không thể tải danh sách nhà cung cấp
                </p>

                <p className="mt-1 text-xs text-slate-400">
                    {error}
                </p>

                {onRetry && (
                    <button
                        type="button"
                        onClick={
                            onRetry
                        }
                        className="
                            mt-4
                            inline-flex
                            h-9
                            items-center
                            gap-2
                            rounded-md
                            border
                            border-slate-200
                            bg-white
                            px-3
                            text-xs
                            font-medium
                            text-slate-600
                            transition-colors
                            hover:bg-slate-50
                        "
                    >
                        <RefreshCw
                            size={
                                14
                            }
                        />

                        Thử lại
                    </button>
                )}
            </td>
        </tr>
    );
};

export default ProviderTable;
