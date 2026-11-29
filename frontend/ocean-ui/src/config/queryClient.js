import { QueryClient } from "@tanstack/react-query";

/*
 * ============================================================
 * QUERY CLIENT - GLOBAL SERVER STATE MANAGEMENT
 * ============================================================
 *
 * Quản lý cache dữ liệu API dùng chung cho toàn bộ ứng dụng.
 *
 * Chỉ khởi tạo một QueryClient để tránh tạo lại cache
 * mỗi khi React render.
 *
 * FE01 - Client-side Caching
 * FE02 - Request Deduplication
 * FE04 - Background Refetch
 * FE05 - Cache Invalidation
 * FE06 - Prefetching
 */

export const queryClient = new QueryClient({
    defaultOptions: {
        queries: {
            /*
             * Thời gian dữ liệu được xem là còn mới.
             *
             * Mặc định: 30 giây.
             * Các chức năng có thể cấu hình riêng staleTime
             * tùy theo đặc điểm nghiệp vụ.
             */
            staleTime: 30 * 1000,

            /*
             * Thời gian giữ query không còn được sử dụng
             * trong bộ nhớ cache.
             *
             * Mặc định: 5 phút.
             */
            gcTime: 5 * 60 * 1000,

            /*
             * Không tự động retry toàn bộ API.
             * Chỉ cấu hình retry riêng cho các query phù hợp.
             */
            retry: false,

            /*
             * Không tự động tải lại chỉ vì người dùng
             * chuyển tab rồi quay trở lại ứng dụng.
             */
            refetchOnWindowFocus: false,

            /*
             * Đồng bộ lại dữ liệu đã stale khi mạng
             * được kết nối trở lại.
             */
            refetchOnReconnect: true,

            /*
             * Khi component được mount lại:
             * - Dữ liệu còn mới: sử dụng cache.
             * - Dữ liệu đã stale: thực hiện background refetch.
             */
            refetchOnMount: true,

            /*
             * Không bật polling mặc định.
             * Các chức năng realtime sử dụng WebSocket
             * hoặc cấu hình polling riêng khi cần.
             */
            refetchInterval: false,

            /*
             * Giữ lại tham chiếu dữ liệu không thay đổi,
             * hỗ trợ hạn chế re-render không cần thiết.
             */
            structuralSharing: true,
        },

        mutations: {
            /*
             * Không tự động gửi lại request ghi dữ liệu.
             *
             * Tránh gửi tin nhắn, tạo booking, thanh toán
             * hoặc thực hiện nghiệp vụ nhiều lần.
             */
            retry: false,
        },
    },
});
