import {
    AlertTriangle,
    Loader2,
    RefreshCw,
    Users,
} from "lucide-react";
import {
    useEffect,
    useMemo,
    useState,
} from "react";

import UserTableRow from "./UserTableRow";

const LOAD_SIZE = 20;
const LOAD_MORE_DISTANCE = 120;

const UserTable = ({
    users = [],
    loading = false,
    error = "",
    onRetry,
    onView,
}) => {
    const safeUsers = useMemo(() => {
        if (!Array.isArray(users)) {
            return [];
        }

        return users.filter(Boolean);
    }, [users]);

    const [
        visibleCount,
        setVisibleCount,
    ] = useState(LOAD_SIZE);

    const [
        loadingMore,
        setLoadingMore,
    ] = useState(false);

    /*
     * Khi search/filter thay đổi,
     * quay lại batch đầu tiên.
     */
    useEffect(() => {
        setVisibleCount(LOAD_SIZE);
        setLoadingMore(false);
    }, [safeUsers]);

    const visibleUsers =
        safeUsers.slice(
            0,
            visibleCount
        );

    const hasMore =
        visibleCount <
        safeUsers.length;

    const loadMore = () => {
        if (
            !hasMore ||
            loadingMore
        ) {
            return;
        }

        setLoadingMore(true);

        /*
         * Delay rất nhỏ để UI có cảm giác
         * đang tải thêm dữ liệu.
         *
         * Khi backend có pagination thật
         * thì thay đoạn này bằng API call.
         */
        window.setTimeout(() => {
            setVisibleCount(
                (current) =>
                    Math.min(
                        current +
                        LOAD_SIZE,
                        safeUsers.length
                    )
            );

            setLoadingMore(false);
        }, 250);
    };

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
            LOAD_MORE_DISTANCE
        ) {
            loadMore();
        }
    };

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
            {/* =================================================
                TABLE SCROLL AREA
            ================================================== */}

            <div
                onScroll={
                    handleScroll
                }
                className="
                    max-h-[560px]
                    overflow-auto
                "
            >
                <table className="w-full min-w-[1150px] border-collapse text-left">
                    {/* =========================================
                        STICKY HEADER
                    ========================================== */}

                    <thead className="sticky top-0 z-10 bg-slate-50">
                        <tr className="border-b border-slate-200">
                            <th className="w-[100px] px-4 py-3 text-xs font-semibold text-[#587C8D]">
                                Mã số
                            </th>

                            <th className="min-w-[260px] px-4 py-3 text-xs font-semibold text-[#587C8D]">
                                Người dùng
                            </th>

                            <th className="min-w-[250px] px-4 py-3 text-xs font-semibold text-[#587C8D]">
                                Email
                            </th>

                            <th className="w-[180px] px-4 py-3 text-xs font-semibold text-[#587C8D]">
                                Số điện thoại
                            </th>

                            <th className="w-[160px] px-4 py-3 text-xs font-semibold text-[#587C8D]">
                                Ngày tham gia
                            </th>

                            <th className="w-[170px] px-4 py-3 text-xs font-semibold text-[#587C8D]">
                                Trạng thái
                            </th>

                            <th className="w-[48px] px-3 py-3" />
                        </tr>
                    </thead>

                    {/* =========================================
                        BODY
                    ========================================== */}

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
                        ) : visibleUsers.length ===
                            0 ? (
                            <EmptyRow />
                        ) : (
                            visibleUsers.map(
                                (
                                    user,
                                    index
                                ) => (
                                    <UserTableRow
                                        key={
                                            user.authId ??
                                            user.id ??
                                            index
                                        }
                                        user={
                                            user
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

                {/* =============================================
                    LOAD MORE
                ============================================== */}

                {!loading &&
                    !error &&
                    visibleUsers.length >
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
                                    Đã hiển thị toàn bộ người dùng
                                </p>
                            )}
                        </div>
                    )}
            </div>

            {/* =================================================
                TABLE FOOTER
            ================================================== */}

            {!loading &&
                !error &&
                safeUsers.length >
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
                                    visibleUsers.length
                                }
                            </span>{" "}
                            /{" "}
                            <span className="font-semibold text-slate-600">
                                {
                                    safeUsers.length
                                }
                            </span>{" "}
                            người dùng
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
                colSpan={7}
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
                colSpan={7}
                className="px-4 py-14 text-center"
            >
                <Users
                    size={30}
                    strokeWidth={
                        1.5
                    }
                    className="mx-auto text-slate-300"
                />

                <p className="mt-3 text-sm font-medium text-slate-600">
                    Không tìm thấy người dùng
                </p>

                <p className="mt-1 text-xs text-slate-400">
                    Thử thay đổi từ khóa
                    hoặc trạng thái lọc.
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
                colSpan={7}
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
                    Không thể tải danh sách người dùng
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

export default UserTable;
