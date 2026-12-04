import {
    AlertTriangle,
    RefreshCw,
    Users,
} from "lucide-react";
import {
    useMemo,
} from "react";

import UserTableRow from "./UserTableRow";

const UserTable = ({
    users = [],
    loading = false,
    error = "",
    onRetry,
    onView,
    page = 0,
    totalPages = 1,
    totalElements = 0,
    onPageChange,
}) => {
    const safeUsers = useMemo(() => {
        if (!Array.isArray(users)) {
            return [];
        }

        return users.filter(Boolean);
    }, [users]);

    // Server đã phân trang, hiển thị đúng dữ liệu của trang
    const visibleUsers = safeUsers;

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

            </div>

            {/* =================================================
                TABLE FOOTER
            ================================================== */}

            {!loading && !error && totalElements > 0 && (
                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 bg-white px-4 py-3">
                    <p className="text-xs text-slate-400">
                        Đang hiển thị{" "}
                        <span className="font-semibold text-slate-600">
                            {visibleUsers.length}
                        </span>{" "}
                        /{" "}
                        <span className="font-semibold text-slate-600">
                            {totalElements}
                        </span>{" "}
                        người dùng
                    </p>

                    <div className="flex items-center gap-2">
                            <button
                                type="button"
                                disabled={page <= 0}
                                onClick={() => onPageChange?.(page - 1)}
                                className="h-9 rounded-md border border-slate-200 bg-white px-3 text-xs font-medium text-slate-600 transition-colors hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
                            >
                                ‹ Trước
                            </button>

                            <span className="px-2 text-xs font-medium text-slate-600">
                                Trang {page + 1}/{totalPages}
                            </span>

                            <button
                                type="button"
                                disabled={page + 1 >= totalPages}
                                onClick={() => onPageChange?.(page + 1)}
                                className="h-9 rounded-md border border-slate-200 bg-white px-3 text-xs font-medium text-slate-600 transition-colors hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
                            >
                                Sau ›
                            </button>
                    </div>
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