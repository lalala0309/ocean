import {
    BarChart3,
    CalendarCheck2,
    CreditCard,
    FileCheck2,
    FileClock,
    FileSpreadsheet,
    Gauge,
    LayoutDashboard,
    MessageCircleMore,
    MessageSquareWarning,
    ReceiptText,
    Settings,
    ShieldCheck,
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
        monitoring: false,
        security: false,
        settings: false,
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
        openGroups.monitoring,
        openGroups.security,
        openGroups.settings,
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
                    : "w-[285px]"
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
                            ? "w-[285px] shadow-[8px_0_24px_rgba(15,23,42,0.08)]"
                            : "w-[285px] shadow-none"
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
                            to="/admin/approvals"
                            label="Đăng ký kinh doanh"
                            icon={
                                FileCheck2
                            }
                            collapsed={
                                visualCollapsed
                            }
                        />

                        <AdminSidebarItem
                            label="Nhà cung cấp"
                            icon={
                                Store
                            }
                            collapsed={
                                visualCollapsed
                            }
                            onClick={() => {
                                console.log(
                                    "Mở quản lý nhà cung cấp",
                                );
                            }}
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
                                    to="/admin/services"
                                    label="Danh mục dịch vụ"
                                    isSubItem
                                />

                                <AdminSidebarItem
                                    label="Dịch vụ"
                                    isSubItem
                                    onClick={() => {
                                        console.log(
                                            "Mở danh sách dịch vụ",
                                        );
                                    }}
                                />

                                <AdminSidebarItem
                                    label="Gói dịch vụ"
                                    isSubItem
                                    onClick={() => {
                                        console.log(
                                            "Mở gói dịch vụ",
                                        );
                                    }}
                                />
                            </SubMenuContainer>
                        ) : null}

                        <AdminSidebarItem
                            label="Booking"
                            icon={
                                CalendarCheck2
                            }
                            collapsed={
                                visualCollapsed
                            }
                            onClick={() => {
                                console.log(
                                    "Mở quản lý Booking",
                                );
                            }}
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
                            label="Thanh toán"
                            icon={
                                CreditCard
                            }
                            collapsed={
                                visualCollapsed
                            }
                            onClick={() => {
                                console.log(
                                    "Mở thanh toán",
                                );
                            }}
                        />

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
                            label="Đối soát"
                            icon={
                                FileSpreadsheet
                            }
                            collapsed={
                                visualCollapsed
                            }
                            onClick={() => {
                                console.log(
                                    "Mở đối soát",
                                );
                            }}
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
                            label="Chat"
                            icon={
                                MessageCircleMore
                            }
                            collapsed={
                                visualCollapsed
                            }
                            onClick={() => {
                                console.log(
                                    "Mở quản lý Chat",
                                );
                            }}
                        />

                        <AdminSidebarItem
                            label="Đánh giá"
                            icon={
                                MessageCircleMore
                            }
                            collapsed={
                                visualCollapsed
                            }
                            onClick={() => {
                                console.log(
                                    "Mở quản lý đánh giá",
                                );
                            }}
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

                        <AdminSidebarItem
                            label="Kiểm duyệt"
                            icon={
                                ShieldCheck
                            }
                            collapsed={
                                visualCollapsed
                            }
                            onClick={() => {
                                console.log(
                                    "Mở kiểm duyệt nội dung",
                                );
                            }}
                        />
                    </AdminSidebarGroup>

                    {/* =====================
                        VẬN HÀNH
                    ====================== */}

                    <AdminSidebarGroup
                        title="Vận hành"
                        collapsed={
                            visualCollapsed
                        }
                    >
                        {/* =================
                            GIÁM SÁT
                        ================== */}

                        <AdminSidebarItem
                            label="Giám sát"
                            icon={
                                Gauge
                            }
                            collapsed={
                                visualCollapsed
                            }
                            hasChildren
                            expanded={
                                openGroups.monitoring
                            }
                            onClick={() => {
                                toggleGroup(
                                    "monitoring",
                                );
                            }}
                        />

                        {!visualCollapsed &&
                            openGroups.monitoring ? (
                            <SubMenuContainer>
                                <AdminSidebarItem
                                    label="Tổng quan"
                                    isSubItem
                                    onClick={() => {
                                        console.log(
                                            "Mở tổng quan giám sát",
                                        );
                                    }}
                                />

                                <AdminSidebarItem
                                    label="Microservices"
                                    isSubItem
                                    onClick={() => {
                                        console.log(
                                            "Mở Microservices",
                                        );
                                    }}
                                />

                                <AdminSidebarItem
                                    label="API Gateway"
                                    isSubItem
                                    onClick={() => {
                                        console.log(
                                            "Mở API Gateway",
                                        );
                                    }}
                                />

                                <AdminSidebarItem
                                    label="API Traffic"
                                    isSubItem
                                    onClick={() => {
                                        console.log(
                                            "Mở API Traffic Analytics",
                                        );
                                    }}
                                />

                                <AdminSidebarItem
                                    label="Tracing"
                                    isSubItem
                                    onClick={() => {
                                        console.log(
                                            "Mở Distributed Tracing",
                                        );
                                    }}
                                />

                                <AdminSidebarItem
                                    label="Topology"
                                    isSubItem
                                    onClick={() => {
                                        console.log(
                                            "Mở Topology",
                                        );
                                    }}
                                />

                                <AdminSidebarItem
                                    label="Database"
                                    isSubItem
                                    onClick={() => {
                                        console.log(
                                            "Mở Database Performance",
                                        );
                                    }}
                                />

                                <AdminSidebarItem
                                    label="Redis"
                                    isSubItem
                                    onClick={() => {
                                        console.log(
                                            "Mở Redis Dashboard",
                                        );
                                    }}
                                />
                            </SubMenuContainer>
                        ) : null}

                        {/* =================
                            BẢO MẬT
                        ================== */}

                        <AdminSidebarItem
                            label="Bảo mật"
                            icon={
                                ShieldCheck
                            }
                            collapsed={
                                visualCollapsed
                            }
                            hasChildren
                            expanded={
                                openGroups.security
                            }
                            onClick={() => {
                                toggleGroup(
                                    "security",
                                );
                            }}
                        />

                        {!visualCollapsed &&
                            openGroups.security ? (
                            <SubMenuContainer>
                                <AdminSidebarItem
                                    label="Security Center"
                                    isSubItem
                                    onClick={() => {
                                        console.log(
                                            "Mở Security Center",
                                        );
                                    }}
                                />

                                <AdminSidebarItem
                                    label="Gateway Security"
                                    isSubItem
                                    onClick={() => {
                                        console.log(
                                            "Mở Gateway Security",
                                        );
                                    }}
                                />

                                <AdminSidebarItem
                                    label="Hoạt động đăng nhập"
                                    isSubItem
                                    onClick={() => {
                                        console.log(
                                            "Mở hoạt động đăng nhập",
                                        );
                                    }}
                                />
                            </SubMenuContainer>
                        ) : null}

                        <AdminSidebarItem
                            label="Audit Log"
                            icon={
                                FileClock
                            }
                            collapsed={
                                visualCollapsed
                            }
                            onClick={() => {
                                console.log(
                                    "Mở Audit Log",
                                );
                            }}
                        />
                    </AdminSidebarGroup>

                    {/* =====================
                        PHÂN TÍCH
                    ====================== */}

                    <AdminSidebarGroup
                        title="Phân tích"
                        collapsed={
                            visualCollapsed
                        }
                    >
                        <AdminSidebarItem
                            label="Báo cáo"
                            icon={
                                BarChart3
                            }
                            collapsed={
                                visualCollapsed
                            }
                            onClick={() => {
                                console.log(
                                    "Mở báo cáo nghiệp vụ",
                                );
                            }}
                        />

                        <AdminSidebarItem
                            label="Xuất dữ liệu"
                            icon={
                                FileSpreadsheet
                            }
                            collapsed={
                                visualCollapsed
                            }
                            onClick={() => {
                                console.log(
                                    "Mở xuất dữ liệu",
                                );
                            }}
                        />
                    </AdminSidebarGroup>
                </nav>

                {/* =========================================
                    CÀI ĐẶT
                ========================================== */}

                <div className="shrink-0 border-t border-[#E5E5E5] bg-white py-1">
                    <AdminSidebarItem
                        label="Cài đặt"
                        icon={
                            Settings
                        }
                        collapsed={
                            visualCollapsed
                        }
                        hasChildren
                        expanded={
                            openGroups.settings
                        }
                        onClick={() => {
                            toggleGroup(
                                "settings",
                            );
                        }}
                    />

                    {!visualCollapsed &&
                        openGroups.settings ? (
                        <SubMenuContainer>
                            <AdminSidebarItem
                                label="Cấu hình nghiệp vụ"
                                isSubItem
                                onClick={() => {
                                    console.log(
                                        "Mở cấu hình nghiệp vụ",
                                    );
                                }}
                            />

                            <AdminSidebarItem
                                label="AI Moderation"
                                isSubItem
                                onClick={() => {
                                    console.log(
                                        "Mở cấu hình AI Moderation",
                                    );
                                }}
                            />

                            <AdminSidebarItem
                                label="Cấu hình bảo mật"
                                isSubItem
                                onClick={() => {
                                    console.log(
                                        "Mở cấu hình bảo mật",
                                    );
                                }}
                            />

                            <AdminSidebarItem
                                label="Feature Flags"
                                isSubItem
                                onClick={() => {
                                    console.log(
                                        "Mở Feature Flags",
                                    );
                                }}
                            />

                            <AdminSidebarItem
                                label="Lịch sử cấu hình"
                                isSubItem
                                onClick={() => {
                                    console.log(
                                        "Mở lịch sử cấu hình",
                                    );
                                }}
                            />
                        </SubMenuContainer>
                    ) : null}
                </div>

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
