import {
    CalendarCheck2,
    FileCheck2,
    LayoutDashboard,
    MessageCircleMore,
    MessageSquareWarning,
    Percent,
    ReceiptText,
    Store,
    Tags,
    Users,
} from "lucide-react";

import {
    useEffect,
    useRef,
    useState,
} from "react";

import AdminSidebarGroup from "./AdminSidebarGroup";
import AdminSidebarItem from "./AdminSidebarItem";

const EXPANDED_WIDTH = 285;
const COLLAPSED_WIDTH = 64;

const AdminSidebar = ({
    collapsed = false,
}) => {
    const [
        openGroups,
        setOpenGroups,
    ] = useState({
        services: true,
    });

    /*
     * =====================================================
     * HOVER EXPAND
     * =====================================================
     *
     * collapsed = trạng thái do nút menu điều khiển.
     *
     * hoverExpanded = sidebar đang collapsed
     * nhưng user đang rê chuột vào.
     */
    const [
        hoverExpanded,
        setHoverExpanded,
    ] = useState(false);

    /*
     * Đây là trạng thái hiển thị thực tế.
     *
     * collapsed = true
     * hoverExpanded = false
     * => chỉ icon.
     *
     * collapsed = true
     * hoverExpanded = true
     * => bung sidebar đầy đủ.
     */
    const visualCollapsed =
        collapsed &&
        !hoverExpanded;

    /*
     * =====================================================
     * CUSTOM SCROLLBAR
     * =====================================================
     */

    const scrollRef =
        useRef(null);

    const hideTimerRef =
        useRef(null);

    const [
        scrollState,
        setScrollState,
    ] = useState({
        visible: false,
        thumbTop: 0,
        thumbHeight: 0,
    });

    const [
        dragging,
        setDragging,
    ] = useState(false);

    const dragStateRef =
        useRef({
            startY: 0,
            startScrollTop: 0,
        });

    /*
     * =====================================================
     * MENU GROUP
     * =====================================================
     */

    const toggleGroup = (
        key,
    ) => {
        /*
         * Chỉ cấm mở submenu khi sidebar
         * thực sự đang hiển thị collapsed.
         *
         * Nếu collapsed nhưng đang hover-expanded
         * thì vẫn mở submenu bình thường.
         */
        if (visualCollapsed) {
            return;
        }

        setOpenGroups(
            (prev) => ({
                ...prev,

                [key]:
                    !prev[key],
            }),
        );
    };

    /*
     * =====================================================
     * SCROLLBAR POSITION
     * =====================================================
     */

    const updateScrollbar =
        () => {
            const element =
                scrollRef.current;

            if (!element) {
                return;
            }

            const {
                scrollTop,
                scrollHeight,
                clientHeight,
            } = element;

            /*
             * Không cần scrollbar.
             */
            if (
                scrollHeight <=
                clientHeight
            ) {
                setScrollState(
                    (prev) => ({
                        ...prev,

                        thumbTop: 0,
                        thumbHeight: 0,
                    }),
                );

                return;
            }

            const minThumbHeight =
                40;

            const thumbHeight =
                Math.max(
                    minThumbHeight,

                    (
                        clientHeight /
                        scrollHeight
                    ) *
                    clientHeight,
                );

            const maxThumbTop =
                clientHeight -
                thumbHeight;

            const maxScrollTop =
                scrollHeight -
                clientHeight;

            const thumbTop =
                maxScrollTop > 0
                    ? (
                        scrollTop /
                        maxScrollTop
                    ) *
                    maxThumbTop
                    : 0;

            setScrollState(
                (prev) => ({
                    ...prev,

                    thumbTop,
                    thumbHeight,
                }),
            );
        };

    /*
     * =====================================================
     * SCROLLBAR SHOW / HIDE
     * =====================================================
     */

    const showScrollbar =
        () => {
            if (
                hideTimerRef.current
            ) {
                clearTimeout(
                    hideTimerRef.current,
                );

                hideTimerRef.current =
                    null;
            }

            setScrollState(
                (prev) => ({
                    ...prev,

                    visible: true,
                }),
            );
        };

    const scheduleHideScrollbar =
        () => {
            if (
                hideTimerRef.current
            ) {
                clearTimeout(
                    hideTimerRef.current,
                );
            }

            hideTimerRef.current =
                setTimeout(() => {
                    if (!dragging) {
                        setScrollState(
                            (prev) => ({
                                ...prev,

                                visible:
                                    false,
                            }),
                        );
                    }
                }, 500);
        };

    /*
     * Chỉ khi cuộn mới hiện scrollbar.
     */
    const handleScroll =
        () => {
            updateScrollbar();

            showScrollbar();

            scheduleHideScrollbar();
        };

    /*
     * =====================================================
     * SIDEBAR HOVER
     * =====================================================
     */

    const handleMouseEnter =
        () => {
            /*
             * Chỉ bung bằng hover
             * nếu user đã bấm collapse.
             */
            if (collapsed) {
                setHoverExpanded(
                    true,
                );
            }

            /*
             * Chỉ cập nhật vị trí scrollbar,
             * KHÔNG show scrollbar.
             */
            requestAnimationFrame(
                () => {
                    updateScrollbar();
                },
            );
        };

    const handleMouseLeave =
        () => {
            /*
             * Rời sidebar:
             * nếu đang collapsed thì thu lại ngay.
             */
            if (collapsed) {
                setHoverExpanded(
                    false,
                );
            }

            /*
             * Scrollbar cũng tắt ngay.
             */
            if (
                hideTimerRef.current
            ) {
                clearTimeout(
                    hideTimerRef.current,
                );

                hideTimerRef.current =
                    null;
            }

            if (!dragging) {
                setScrollState(
                    (prev) => ({
                        ...prev,

                        visible:
                            false,
                    }),
                );
            }
        };

    /*
     * =====================================================
     * DRAG CUSTOM SCROLLBAR
     * =====================================================
     */

    const handleThumbMouseDown =
        (event) => {
            event.preventDefault();
            event.stopPropagation();

            const element =
                scrollRef.current;

            if (!element) {
                return;
            }

            setDragging(true);

            showScrollbar();

            dragStateRef.current = {
                startY:
                    event.clientY,

                startScrollTop:
                    element.scrollTop,
            };
        };

    useEffect(() => {
        const handleMouseMove =
            (event) => {
                if (!dragging) {
                    return;
                }

                const element =
                    scrollRef.current;

                if (!element) {
                    return;
                }

                const {
                    scrollHeight,
                    clientHeight,
                } = element;

                const maxScrollTop =
                    scrollHeight -
                    clientHeight;

                const trackHeight =
                    clientHeight;

                const maxThumbTop =
                    trackHeight -
                    scrollState.thumbHeight;

                if (
                    maxThumbTop <= 0
                ) {
                    return;
                }

                const deltaY =
                    event.clientY -
                    dragStateRef.current
                        .startY;

                const scrollDelta =
                    (
                        deltaY /
                        maxThumbTop
                    ) *
                    maxScrollTop;

                element.scrollTop =
                    dragStateRef.current
                        .startScrollTop +
                    scrollDelta;
            };

        const handleMouseUp =
            () => {
                if (!dragging) {
                    return;
                }

                setDragging(false);

                scheduleHideScrollbar();
            };

        window.addEventListener(
            "mousemove",
            handleMouseMove,
        );

        window.addEventListener(
            "mouseup",
            handleMouseUp,
        );

        return () => {
            window.removeEventListener(
                "mousemove",
                handleMouseMove,
            );

            window.removeEventListener(
                "mouseup",
                handleMouseUp,
            );
        };
    }, [
        dragging,
        scrollState.thumbHeight,
    ]);

    /*
     * Khi width hoặc submenu thay đổi,
     * tính lại scrollbar.
     */
    useEffect(() => {
        const frame =
            requestAnimationFrame(
                () => {
                    updateScrollbar();
                },
            );

        return () => {
            cancelAnimationFrame(
                frame,
            );
        };
    }, [
        visualCollapsed,
        openGroups.services,
    ]);

    /*
     * Resize browser.
     */
    useEffect(() => {
        const handleResize =
            () => {
                updateScrollbar();
            };

        window.addEventListener(
            "resize",
            handleResize,
        );

        return () => {
            window.removeEventListener(
                "resize",
                handleResize,
            );

            if (
                hideTimerRef.current
            ) {
                clearTimeout(
                    hideTimerRef.current,
                );
            }
        };
    }, []);

    /*
     * Nếu user mở sidebar bằng nút Menu,
     * reset hover state.
     */
    useEffect(() => {
        if (!collapsed) {
            setHoverExpanded(
                false,
            );
        }
    }, [collapsed]);

    return (
        /*
         * =================================================
         * OUTER SHELL
         * =================================================
         *
         * Quan trọng:
         *
         * Khi collapsed:
         * outer chỉ giữ 64px trong layout.
         *
         * Khi hover:
         * inner panel bung ra 285px bằng absolute.
         *
         * => CONTENT KHÔNG BỊ ĐẨY.
         */
        <aside
            className={`
                relative
                shrink-0

                transition-[width]
                duration-200
                ease-out

             ${collapsed
                    ? "w-[64px]"
                    : "w-[265px]"
                }
            `}
            onMouseEnter={
                handleMouseEnter
            }
            onMouseLeave={
                handleMouseLeave
            }
        >
            {/* =============================================
                SIDEBAR PANEL
            ============================================== */}

            <div
                className={`
                    absolute
                    inset-y-0
                    left-0

                    z-30

                    flex
                    h-full
                    min-h-0
                    flex-col

                    border-r
                    border-[#E5E5E5]

                    bg-white

                    transition-[width,box-shadow]
                    duration-200
                    ease-out

                 ${visualCollapsed
                        ? "w-[64px] shadow-none"
                        : collapsed
                            ? "w-[265px] shadow-[8px_0_24px_rgba(15,23,42,0.08)]"
                            : "w-[265px] shadow-none"
                    }
                `}
                style={{
                    /*
                     * Giúp animation width
                     * mượt hơn trên Chrome.
                     */
                    willChange:
                        "width",
                }}
            >
                {/* =========================================
                    SCROLLABLE MENU
                ========================================== */}

                <nav
                    ref={
                        scrollRef
                    }
                    onScroll={
                        handleScroll
                    }
                    className="
                        min-h-0
                        flex-1

                        overflow-x-hidden
                        overflow-y-scroll

                        py-[14px]

                        [scrollbar-width:none]
                        [-ms-overflow-style:none]
                        [&::-webkit-scrollbar]:hidden
                    "
                >
                    {/* =====================
                        TỔNG QUAN
                    ====================== */}

                    <AdminSidebarGroup
                        collapsed={
                            visualCollapsed
                        }
                    >
                        <AdminSidebarItem
                            to="/admin"
                            end
                            label="Tổng quan"
                            icon={
                                LayoutDashboard
                            }
                            collapsed={
                                visualCollapsed
                            }
                        />
                    </AdminSidebarGroup>

                    {/* =====================
                        NGHIỆP VỤ
                    ====================== */}

                    <AdminSidebarGroup
                        title="Nghiệp vụ"
                        collapsed={
                            visualCollapsed
                        }
                    >
                        <AdminSidebarItem
                            to="/admin/users"
                            label="Người dùng"
                            icon={
                                Users
                            }
                            collapsed={
                                visualCollapsed
                            }
                        />

                        <AdminSidebarItem
                            to="/admin/business/registrations"
                            label="Hồ sơ đăng ký"
                            icon={FileCheck2}
                            collapsed={visualCollapsed}
                        />

                        <AdminSidebarItem
                            to="/admin/providers"
                            label="Nhà cung cấp"
                            icon={Store}
                            collapsed={visualCollapsed}
                        />

                        {/* =================
                            DỊCH VỤ
                        ================== */}

                        <AdminSidebarItem
                            label="Dịch vụ"
                            icon={
                                Tags
                            }
                            collapsed={
                                visualCollapsed
                            }
                            hasChildren
                            expanded={
                                openGroups.services
                            }
                            onClick={() => {
                                toggleGroup(
                                    "services",
                                );
                            }}
                        />

                        {!visualCollapsed &&
                            openGroups.services ? (
                            <SubMenuContainer>
                                <AdminSidebarItem
                                    to="/admin/business/service-categories"
                                    label="Loại hình kinh doanh"
                                    isSubItem
                                />

                                <AdminSidebarItem
                                    to="/admin/business/services"
                                    label="Danh sách dịch vụ"
                                    isSubItem
                                />

                            </SubMenuContainer>
                        ) : null}

                        <AdminSidebarItem
                            to="/admin/bookings"
                            label="Booking"
                            icon={
                                CalendarCheck2
                            }
                            collapsed={
                                visualCollapsed
                            }
                        />
                    </AdminSidebarGroup>

                    {/* =====================
                        TÀI CHÍNH
                    ====================== */}

                    <AdminSidebarGroup
                        title="Tài chính"
                        collapsed={
                            visualCollapsed
                        }
                    >

                        <AdminSidebarItem
                            to="/admin/refunds"
                            label="Hoàn tiền"
                            icon={
                                ReceiptText
                            }
                            collapsed={
                                visualCollapsed
                            }
                        />

                        <AdminSidebarItem
                            to="/admin/platform-fee"
                            label="Phí sàn"
                            icon={
                                Percent
                            }
                            collapsed={
                                visualCollapsed
                            }
                        />

                    </AdminSidebarGroup>

                    {/* =====================
                        NỘI DUNG & HỖ TRỢ
                    ====================== */}

                    <AdminSidebarGroup
                        title="Nội dung & hỗ trợ"
                        collapsed={
                            visualCollapsed
                        }
                    >
                        <AdminSidebarItem
                            to="/admin/support/chat/rooms"
                            label="Chat"
                            icon={MessageCircleMore}
                            collapsed={visualCollapsed}
                        />

                        <AdminSidebarItem
                            to="/admin/complaints"
                            label="Khiếu nại"
                            icon={
                                MessageSquareWarning
                            }
                            collapsed={
                                visualCollapsed
                            }
                        />

                    </AdminSidebarGroup>

                </nav>

                {/* =========================================
                    CUSTOM SCROLLBAR
                ========================================== */}

                {scrollState.thumbHeight >
                    0 && (
                        <div
                            className={`
                            pointer-events-none

                            absolute

                            bottom-1
                            right-[2px]
                            top-1

                            w-[6px]

                            transition-opacity
                            duration-150

                            ${scrollState.visible ||
                                    dragging
                                    ? "opacity-100"
                                    : "opacity-0"
                                }
                        `}
                        >
                            <div
                                onMouseDown={
                                    handleThumbMouseDown
                                }
                                className={`
                                pointer-events-auto

                                absolute
                                right-0

                                w-[5px]

                                cursor-pointer

                                rounded-full

                                transition-colors
                                duration-150

                                ${dragging
                                        ? "bg-slate-400"
                                        : "bg-slate-300 hover:bg-slate-400"
                                    }
                            `}
                                style={{
                                    top:
                                        scrollState.thumbTop,

                                    height:
                                        scrollState.thumbHeight,
                                }}
                            />
                        </div>
                    )}
            </div>
        </aside>
    );
};

function SubMenuContainer({
    children,
}) {
    return (
        <div
            className="
                ml-[41px]
                mr-[7px]

                border-l
                border-[#DDDDDD]

                pl-[26px]
            "
        >
            {children}
        </div>
    );
}

export default AdminSidebar;
