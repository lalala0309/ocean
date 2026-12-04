import { useQueryClient } from "@tanstack/react-query";
import { useCallback, useLayoutEffect, useRef } from "react";

import {
    getMyChatRooms,
    getRoomMessagesPage,
    markRoomAsRead,
    searchRoomMessages,
} from "../api/ChatApi";

// =====================================================
// CHAT UTILITIES
// =====================================================

// So sánh ID, hỗ trợ cả kiểu String và Number.
export const sameChatId = (a, b) =>
    a != null &&
    b != null &&
    String(a) === String(b);

// Kiểm tra request có bị hủy hay không.
export const isChatCanceled = (error) =>
    error?.code === "ERR_CANCELED" ||
    error?.name === "AbortError" ||
    error?.name === "CanceledError" ||
    error?.name === "CancelledError";

// =====================================================
// MESSAGE MERGE
// =====================================================

/**
 * FE08 - Realtime Cache Update.
 *
 * Hợp nhất tin nhắn theo messageId.
 * Loại bỏ tin nhắn trùng lặp.
 * Không khôi phục tin nhắn đã thu hồi từ response cũ.
 */
export function mergeChatMessages(...lists) {
    const byId = new Map();

    for (const list of lists) {
        for (const message of list || []) {
            if (message?.messageId != null) {
                const key = String(message.messageId);
                const previous = byId.get(key);

                if (
                    previous?.isDeleted &&
                    !message.isDeleted
                ) {
                    continue;
                }

                byId.set(key, message);
            }
        }
    }

    return Array.from(byId.values()).sort((a, b) => {
        const x = String(a.messageId);
        const y = String(b.messageId);

        if (/^\d+$/.test(x) && /^\d+$/.test(y)) {
            return (
                x.length - y.length ||
                (x < y ? -1 : x > y ? 1 : 0)
            );
        }

        return x.localeCompare(y);
    });
}

// =====================================================
// SHARED CHAT REQUEST HOOK
// =====================================================

/**
 * Hook quản lý API Chat dùng chung.
 *
 * FE01 - Client-side Caching
 * FE02 - Request Deduplication
 * FE05 - Cache Invalidation
 * FE09 - Request Cancellation
 * FE19 - Incremental Loading
 *
 * Không lưu JWT hoặc Axios response vào Query Cache.
 */
export default function useChatRequests(
    token,
    userId,
    roomId
) {
    const queryClient = useQueryClient();

    // Quản lý vòng đời phiên đăng nhập.
    const session = useRef(null);

    // Quản lý phòng chat hiện tại.
    const room = useRef(null);

    // AbortController cho tìm kiếm tin nhắn.
    const search = useRef(null);

    // Theo dõi các request đánh dấu đã đọc đang chạy.
    const reads = useRef(new Map());

    const userKey = String(userId ?? "");
    const roomKey = String(roomId ?? "");

    // Cache danh sách phòng được phân biệt theo tài khoản.
    const roomListKey = [
        "chat",
        userKey,
        "rooms",
        "legacy",
    ];

    // =================================================
    // SESSION LIFECYCLE
    // =================================================

    useLayoutEffect(() => {
        const current = {
            token,
            userId: userKey,
            active: true,
        };

        session.current = current;

        return () => {
            current.active = false;

            void queryClient.cancelQueries({
                queryKey: [
                    "chat",
                    userKey,
                    "rooms",
                    "legacy",
                ],
                exact: true,
            });

            void queryClient.cancelQueries({
                queryKey: [
                    "chat",
                    userKey,
                    "messages",
                ],
            });

            search.current?.abort();
            reads.current.clear();
        };
    }, [token, userKey, queryClient]);

    // =================================================
    // ROOM LIFECYCLE
    // =================================================

    useLayoutEffect(() => {
        const current = {
            id: roomKey,
            active: true,
        };

        room.current = current;

        return () => {
            current.active = false;

            search.current?.abort();

            if (roomKey) {
                void queryClient.cancelQueries({
                    queryKey: [
                        "chat",
                        userKey,
                        "messages",
                        roomKey,
                    ],
                });
            }
        };
    }, [token, userKey, roomKey, queryClient]);

    // =================================================
    // SESSION VALIDATION
    // =================================================

    /**
     * Kiểm tra request có còn thuộc phiên hiện tại không.
     */
    const isCurrentSession = useCallback(() => {
        const current = session.current;

        return Boolean(
            token &&
            userKey &&
            current?.active &&
            current.token === token &&
            current.userId === userKey
        );
    }, [token, userKey]);

    /**
     * Kiểm tra người dùng còn đang mở đúng phòng không.
     *
     * Ngăn response của phòng cũ ghi đè phòng mới.
     */
    const isCurrentRoom = useCallback(
        (id) =>
            isCurrentSession() &&
            room.current?.active &&
            sameChatId(room.current.id, id),
        [isCurrentSession]
    );

    // =================================================
    // ROOM CACHE
    // =================================================

    /**
     * Đánh dấu cache danh sách phòng cần được đồng bộ.
     * Không tự động gọi lại toàn bộ API ngay lập tức.
     */
    const invalidateRooms = useCallback(() => {
        if (isCurrentSession()) {
            void queryClient.invalidateQueries({
                queryKey: [
                    "chat",
                    userKey,
                    "rooms",
                ],
                refetchType: "none",
            });
        }
    }, [
        isCurrentSession,
        queryClient,
        userKey,
    ]);

    /**
     * Cập nhật danh sách phòng trong cache.
     *
     * Được sử dụng khi nhận sự kiện WebSocket.
     */
    const updateCachedRooms = (updater) => {
        if (isCurrentSession()) {
            queryClient.setQueryData(
                roomListKey,
                (previous) =>
                    Array.isArray(previous)
                        ? updater(previous)
                        : previous
            );
        }
    };

    // =================================================
    // FETCH CHAT ROOMS
    // =================================================

    /**
     * Lấy danh sách phòng chat.
     *
     * Cache có staleTime 20 giây.
     * Chia sẻ request đang chạy thông qua TanStack Query.
     *
     * Tạm thời sử dụng API cũ để giữ nguyên khả năng
     * tìm kiếm và lọc toàn bộ danh sách phòng.
     */
    const fetchRooms = async ({
        force = false,
    } = {}) => {
        const scope = session.current;

        if (!isCurrentSession()) {
            return null;
        }

        if (force) {
            await queryClient.invalidateQueries({
                queryKey: roomListKey,
                exact: true,
                refetchType: "none",
            });

            // Kiểm tra lại phiên đăng nhập sau thao tác bất đồng bộ.
            if (
                !scope?.active ||
                session.current !== scope ||
                !isCurrentSession()
            ) {
                return null;
            }
        }

        const data = await queryClient.fetchQuery({
            queryKey: roomListKey,

            queryFn: async ({ signal }) => {
                const response = await getMyChatRooms(
                    token,
                    userId,
                    signal
                );

                return response.data || [];
            },

            staleTime: 20_000,
            retry: false,
        });

        return (
            scope?.active &&
            session.current === scope
        )
            ? data
            : null;
    };

    // =================================================
    // FETCH MESSAGES
    // =================================================

    /**
     * Lấy tin nhắn theo Cursor Pagination.
     *
     * Mặc định 15 tin nhắn/lần.
     * Hủy request khi chuyển sang phòng khác.
     *
     * staleTime = 0 để tránh dùng lịch sử cũ làm
     * nguồn quyết định trạng thái thu hồi tin nhắn.
     */
    const fetchMessages = async (
        id,
        before = null,
        size = 15
    ) => {
        const scope = session.current;
        const roomScope = room.current;

        if (!isCurrentRoom(id)) {
            return null;
        }

        const data = await queryClient.fetchQuery({
            queryKey: [
                "chat",
                userKey,
                "messages",
                String(id),
                before == null
                    ? "latest"
                    : String(before),
                size,
            ],

            queryFn: async ({ signal }) => {
                const response =
                    await getRoomMessagesPage(
                        token,
                        id,
                        userId,
                        before,
                        size,
                        signal
                    );

                return response.data;
            },

            staleTime: 0,
            gcTime: 60_000,
            retry: false,
        });

        return (
            scope?.active &&
            session.current === scope &&
            roomScope?.active &&
            room.current === roomScope
        )
            ? data
            : null;
    };

    // =================================================
    // MESSAGE SEARCH
    // =================================================

    /**
     * Hủy request tìm kiếm trước đó.
     */
    const cancelSearch = useCallback(() => {
        search.current?.abort();
        search.current = null;
    }, []);

    /**
     * Tìm kiếm tin nhắn trong phòng hiện tại.
     *
     * Không cho response cũ ghi đè kết quả mới.
     */
    const fetchSearch = async (id, keyword) => {
        cancelSearch();

        if (!isCurrentRoom(id)) {
            return null;
        }

        const controller = new AbortController();

        search.current = controller;

        const scope = session.current;
        const roomScope = room.current;

        try {
            const response = await searchRoomMessages(
                token,
                id,
                userId,
                keyword,
                controller.signal
            );

            if (
                controller.signal.aborted ||
                !scope?.active ||
                session.current !== scope ||
                !roomScope?.active ||
                room.current !== roomScope
            ) {
                return null;
            }

            return response.data || [];
        } finally {
            if (search.current === controller) {
                search.current = null;
            }
        }
    };

    // =================================================
    // MARK ROOM AS READ
    // =================================================

    /**
     * FE02 - Request Deduplication.
     *
     * Chỉ cho phép một request đánh dấu đã đọc
     * chạy đồng thời đối với mỗi phòng.
     *
     * Nếu có tin nhắn mới trong khi request đang chạy,
     * thực hiện thêm một lượt sau khi request hoàn tất
     * để không bỏ sót tin nhắn mới.
     */
    const read = async (
        id,
        onSuccess,
        incoming = false
    ) => {
        if (!isCurrentRoom(id)) {
            return;
        }

        const key = String(id);
        const scope = session.current;

        const running = reads.current.get(key);

        if (running) {
            if (incoming) {
                running.trailing = true;
            }

            return running.promise;
        }

        const entry = {
            trailing: false,
            promise: null,
        };

        reads.current.set(key, entry);

        entry.promise = (async () => {
            try {
                do {
                    entry.trailing = false;

                    await markRoomAsRead(
                        token,
                        id,
                        userId
                    );

                    if (
                        !scope?.active ||
                        session.current !== scope
                    ) {
                        return;
                    }

                    invalidateRooms();

                    if (isCurrentRoom(id)) {
                        onSuccess?.(id);
                    }

                    // Thông báo cho Topbar và các component
                    // liên quan cập nhật số tin chưa đọc.
                    window.dispatchEvent(
                        new CustomEvent("ocean-chat-read")
                    );
                } while (
                    entry.trailing &&
                    isCurrentRoom(id)
                );
            } catch (error) {
                if (
                    scope?.active &&
                    !isChatCanceled(error)
                ) {
                    console.warn(
                        "Không thể cập nhật trạng thái đã đọc",
                        error?.message
                    );
                }
            } finally {
                if (
                    reads.current.get(key) === entry
                ) {
                    reads.current.delete(key);
                }
            }
        })();

        return entry.promise;
    };

    // =================================================
    // PUBLIC HOOK API
    // =================================================

    return {
        fetchRooms,
        fetchMessages,
        fetchSearch,
        cancelSearch,
        read,
        invalidateRooms,
        updateCachedRooms,
        isCurrentSession,
        isCurrentRoom,
    };
}
