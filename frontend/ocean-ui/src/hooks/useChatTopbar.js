import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useRef } from "react";

import { getMyChatRooms } from "../api/ChatApi";
import { useAuth } from "../context/AuthContext";
import { isChatPath } from "../utils/chatPaths";
import { createChatClient } from "../websocket/chatSocket";

// =====================================================
// SHARED CHAT TOPBAR HOOK
// =====================================================
//
// FE01 - Client-side Caching
// FE02 - Request Deduplication
// FE04 - Background Refetch
// FE05 - Cache Invalidation
// FE08 - Realtime Update
// FE09 - Request Cancellation
// FE11 - Throttle
//
// Sử dụng chung cache với useChatRequests.
// Không lưu JWT vào query key.
// =====================================================

export default function useChatTopbar(buildToast) {
    const { user, token } = useAuth();

    const userId = String(user?.authId ?? "");

    const queryClient = useQueryClient();

    // Giữ callback mới nhất mà không cần kết nối lại socket.
    const toastRef = useRef(buildToast);

    useEffect(() => {
        toastRef.current = buildToast;
    }, [buildToast]);

    // =================================================
    // SHARED QUERY CACHE
    // =================================================

    const key = [
        "chat",
        userId,
        "rooms",
        "legacy",
    ];

    const { data } = useQuery({
        queryKey: key,

        queryFn: async ({ signal }) => {
            const response = await getMyChatRooms(
                token,
                userId,
                signal
            );

            return Array.isArray(response.data)
                ? response.data
                : [];
        },

        enabled: Boolean(token && userId),

        staleTime: 20_000,

        refetchInterval: 15000,

        refetchOnWindowFocus: true,

        refetchOnReconnect: true,

        retry: false,
    });

    // =================================================
    // WEBSOCKET LIFECYCLE
    // =================================================

    useEffect(() => {
        if (!token || !userId) return;

        const queryKey = [
            "chat",
            userId,
            "rooms",
            "legacy",
        ];

        let disposed = false;

        let timer = null;

        let running = false;

        let pending = false;

        let toastEvents = [];

        /*
         * Kiểm tra kết nối có còn thuộc phiên
         * đăng nhập hiện tại hay không.
         */
        const active = () =>
            !disposed &&
            localStorage.getItem("token") === token &&
            String(
                localStorage.getItem("authId")
            ) === userId;

        // =============================================
        // SCHEDULE REFRESH
        // =============================================

        /*
         * FE11 - Throttle.
         *
         * Gom nhiều sự kiện liên tiếp trong 250ms.
         *
         * Không tạo thêm timer nếu đang có request
         * hoặc timer khác xử lý.
         */
        function schedule() {
            if (!active()) return;

            pending = true;

            // Không reset timer mỗi khi có event mới.
            if (!running && timer === null) {
                timer = window.setTimeout(
                    flush,
                    250
                );
            }
        }

        // =============================================
        // REFRESH CHAT DATA
        // =============================================

        /*
         * Đồng bộ số lượng tin nhắn chưa đọc từ server.
         *
         * Chia sẻ cache và request đang chạy với
         * các trang Chat sử dụng TanStack Query.
         */
        async function flush() {
            timer = null;

            if (
                !active() ||
                running ||
                !pending
            ) {
                return;
            }

            pending = false;

            running = true;

            const events = toastEvents;

            toastEvents = [];

            try {
                /*
                 * Nếu query đang chạy, chờ request đó
                 * hoàn thành trước khi đồng bộ lại.
                 */
                if (
                    queryClient.getQueryState(
                        queryKey
                    )?.fetchStatus === "fetching"
                ) {
                    try {
                        await queryClient.fetchQuery({
                            queryKey,

                            queryFn: async ({ signal }) => {
                                const response =
                                    await getMyChatRooms(
                                        token,
                                        userId,
                                        signal
                                    );

                                return Array.isArray(response.data)
                                    ? response.data
                                    : [];
                            },

                            staleTime: 0,

                            retry: false,
                        });
                    } catch {
                        /*
                         * Request cũ có thể bị hủy
                         * khi chuyển trang.
                         */
                    }
                }

                if (!active()) return;

                /*
                 * FE05 - Cache Invalidation.
                 *
                 * Chỉ invalidate query danh sách
                 * phòng chat của tài khoản hiện tại.
                 */
                await queryClient.invalidateQueries({
                    queryKey,

                    exact: true,

                    refetchType: "none",
                });

                if (!active()) return;

                /*
                 * Lấy snapshot mới nhất từ server.
                 */
                const rooms =
                    await queryClient.fetchQuery({
                        queryKey,

                        queryFn: async ({ signal }) => {
                            const response =
                                await getMyChatRooms(
                                    token,
                                    userId,
                                    signal
                                );

                            return Array.isArray(response.data)
                                ? response.data
                                : [];
                        },

                        staleTime: 0,

                        retry: false,
                    });

                /*
                 * Không hiển thị toast nếu người dùng
                 * đang ở trang Chat.
                 */
                if (
                    !active() ||
                    isChatPath(window.location.pathname)
                ) {
                    return;
                }

                // =====================================
                // DISPATCH CHAT TOAST
                // =====================================

                for (const event of events) {
                    const room = rooms.find(
                        (item) =>
                            String(item.roomId) ===
                            String(event.roomId)
                    );

                    window.dispatchEvent(
                        new CustomEvent(
                            "ocean-chat-toast",
                            {
                                detail: toastRef.current(
                                    room,
                                    event
                                ),
                            }
                        )
                    );
                }
            } catch (error) {
                /*
                 * Không ghi log đối với request
                 * đã được chủ động hủy.
                 */
                if (
                    active() &&
                    error?.code !== "ERR_CANCELED" &&
                    error?.name !== "CancelledError"
                ) {
                    console.warn(
                        "Không thể đồng bộ Chat Topbar",
                        error?.message
                    );
                }

                /*
                 * Nếu refresh thất bại, sử dụng
                 * metadata từ cache để hiển thị toast.
                 */
                if (
                    active() &&
                    !isChatPath(
                        window.location.pathname
                    )
                ) {
                    const rooms =
                        queryClient.getQueryData(
                            queryKey
                        ) || [];

                    for (const event of events) {
                        const room = rooms.find(
                            (item) =>
                                String(item.roomId) ===
                                String(event.roomId)
                        );

                        window.dispatchEvent(
                            new CustomEvent(
                                "ocean-chat-toast",
                                {
                                    detail:
                                        toastRef.current(
                                            room,
                                            event
                                        ),
                                }
                            )
                        );
                    }
                }
            } finally {
                running = false;

                /*
                 * Nếu có sự kiện mới trong lúc
                 * request đang chạy thì tiếp tục
                 * đồng bộ sau khi request hoàn tất.
                 */
                if (pending && active()) {
                    schedule();
                }
            }
        }

        // =============================================
        // CREATE STOMP CLIENT
        // =============================================

        const client = createChatClient(userId);

        // =============================================
        // WEBSOCKET CONNECT
        // =============================================

        client.onConnect = () => {
            if (!active()) return;

            /*
             * Theo dõi sự kiện cập nhật danh sách
             * phòng chat của tài khoản hiện tại.
             */
            client.subscribe(
                `/topic/chat/users/${userId}/rooms`,
                (frame) => {
                    if (!active()) return;

                    try {
                        const event =
                            JSON.parse(frame.body);

                        if (!event?.roomId) return;

                        /*
                         * Chỉ hiển thị toast khi:
                         *
                         * - Tin nhắn do người khác gửi.
                         * - Không ở trang Chat.
                         */
                        if (
                            event.senderId != null &&
                            String(event.senderId) !== userId &&
                            !isChatPath(
                                window.location.pathname
                            )
                        ) {
                            toastEvents = [event];
                        }

                        /*
                         * Đồng bộ unread count,
                         * kể cả khi chính mình gửi.
                         */
                        schedule();
                    } catch {
                        // Bỏ qua WebSocket frame không hợp lệ.
                    }
                }
            );

            /*
             * Đồng bộ lại sau reconnect.
             *
             * Lần kết nối đầu cũng đồng bộ nếu
             * đã có snapshot trước subscription.
             */
            schedule();
        };

        // =============================================
        // ACTIVATE CONNECTION
        // =============================================

        client.activate();

        /*
         * Nhận sự kiện đánh dấu phòng đã đọc
         * từ useChatRequests và các trang Chat.
         */
        window.addEventListener(
            "ocean-chat-read",
            schedule
        );

        // =============================================
        // CLEANUP
        // =============================================

        return () => {
            disposed = true;

            if (timer !== null) {
                window.clearTimeout(timer);
            }

            toastEvents = [];

            window.removeEventListener(
                "ocean-chat-read",
                schedule
            );

            void client.deactivate();

            /*
             * Không hủy query toàn cục tại đây,
             * vì trang Chat có thể đang sử dụng
             * cùng query key.
             */
        };
    }, [
        token,
        userId,
        queryClient,
    ]);

    // =================================================
    // TOTAL UNREAD COUNT
    // =================================================

    /*
     * Tính tổng số tin nhắn chưa đọc từ cache.
     *
     * Không cần tạo thêm state unreadChatCount,
     * tránh lưu trữ dữ liệu trùng lặp.
     */
    return token && userId
        ? (data || []).reduce(
            (sum, room) =>
                sum + Math.max(
                    0,
                    Number(room.unreadCount) || 0
                ),
            0
        )
        : 0;
}
