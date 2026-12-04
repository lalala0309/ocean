import { useEffect, useState } from "react";

// =====================================================
// CHAT PANE VISIBILITY
// =====================================================

/**
 * Kiểm tra panel tin nhắn có thực sự được hiển thị.
 *
 * Desktop:
 * Hiển thị danh sách phòng và cuộc trò chuyện.
 *
 * Mobile:
 * Chỉ hiển thị cuộc trò chuyện khi mobileView = "chat".
 *
 * Browser:
 * Không đánh dấu đã đọc nếu tab đang bị ẩn.
 */
export default function useChatPaneVisible(
    mobileView,
    desktopMinWidth = 768
) {
    // Kiểm tra kích thước màn hình hiện tại.
    const [wide, setWide] = useState(() =>
        window.matchMedia(
            `(min-width: ${desktopMinWidth}px)`
        ).matches
    );

    // Kiểm tra trạng thái hiển thị của tab trình duyệt.
    const [visible, setVisible] = useState(
        () => document.visibilityState === "visible"
    );

    useEffect(() => {
        const media = window.matchMedia(
            `(min-width: ${desktopMinWidth}px)`
        );

        // Chỉ cập nhật khi màn hình vượt qua breakpoint.
        const onResize = () => {
            setWide(media.matches);
        };

        // Cập nhật khi người dùng chuyển tab.
        const onVisibility = () => {
            setVisible(
                document.visibilityState === "visible"
            );
        };

        onResize();
        onVisibility();

        media.addEventListener(
            "change",
            onResize
        );

        document.addEventListener(
            "visibilitychange",
            onVisibility
        );

        // Cleanup listener khi component unmount.
        return () => {
            media.removeEventListener(
                "change",
                onResize
            );

            document.removeEventListener(
                "visibilitychange",
                onVisibility
            );
        };
    }, [desktopMinWidth]);

    // Desktop: panel chat luôn được hiển thị.
    // Mobile: chỉ hiển thị khi đã mở cuộc trò chuyện.
    // Tab ẩn: không được xem là đang đọc.
    return visible && (
        wide ||
        mobileView === "chat"
    );
}
