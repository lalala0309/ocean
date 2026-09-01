import {
    ChevronDown,
    ChevronRight,
} from "lucide-react";

import {
    NavLink,
} from "react-router-dom";

const AdminSidebarItem = ({
    to,
    label,
    icon: Icon,

    collapsed = false,

    badge,

    end = false,

    hasChildren = false,
    expanded = false,

    isSubItem = false,

    showRightChevron = false,

    onClick,
}) => {
    const renderContent = (
        active = false,
    ) => {
        if (collapsed) {
            return (
                <>
                    {!isSubItem &&
                        Icon ? (
                        <Icon
                            size={18}
                            strokeWidth={
                                active
                                    ? 2
                                    : 1.55
                            }
                            className={
                                active
                                    ? "text-[#26375F]"
                                    : "text-[#8A8A8A]"
                            }
                        />
                    ) : null}
                </>
            );
        }

        /*
         * SUB ITEM
         */
        if (isSubItem) {
            return (
                <>
                    <span
                        className={`
                            min-w-0 flex-1 truncate
                            text-[15px]
                            leading-5

                            ${active
                                ? "font-semibold text-[#252525]"
                                : "font-medium text-[#4B5563]"
                            }
                        `}
                    >
                        {label}
                    </span>

                    {showRightChevron ? (
                        <ChevronRight
                            size={15}
                            strokeWidth={1.5}
                            className="ml-2 shrink-0 text-[#9A9A9A]"
                        />
                    ) : null}
                </>
            );
        }

        /*
         * MAIN ITEM
         */
        return (
            <>
                <div className="flex h-5 w-5 shrink-0 items-center justify-center">
                    {Icon ? (
                        <Icon
                            size={18}
                            strokeWidth={
                                active
                                    ? 2
                                    : 1.55
                            }
                            className={
                                active
                                    ? "text-[#26375F]"
                                    : "text-[#8A8A8A] group-hover:text-[#666666]"
                            }
                        />
                    ) : null}
                </div>

                <span
                    className={`
                        min-w-0 flex-1 truncate
                        text-[15px]
                        leading-5

                        ${active
                            ? "font-semibold text-[#252525]"
                            : "font-semibold text-[#4B5563]"
                        }
                    `}
                >
                    {label}
                </span>

                <div className="flex h-5 w-5 shrink-0 items-center justify-center">
                    {badge !== undefined &&
                        badge > 0 ? (
                        <span className="flex min-w-[20px] items-center justify-center rounded-full bg-rose-500 px-1 text-[9px] font-medium text-white">
                            {badge > 99
                                ? "99+"
                                : badge}
                        </span>
                    ) : hasChildren ? (
                        <ChevronDown
                            size={15}
                            strokeWidth={
                                active
                                    ? 1.9
                                    : 1.45
                            }
                            className={`
                                transition-transform
                                duration-150

                                ${active
                                    ? "text-[#4B5563]"
                                    : "text-[#929292]"
                                }

                                ${expanded
                                    ? "rotate-180"
                                    : ""
                                }
                            `}
                        />
                    ) : showRightChevron ? (
                        <ChevronRight
                            size={15}
                            strokeWidth={
                                active
                                    ? 1.9
                                    : 1.45
                            }
                            className={
                                active
                                    ? "text-[#4B5563]"
                                    : "text-[#929292]"
                            }
                        />
                    ) : null}
                </div>
            </>
        );
    };

    const getClassName = (
        active = false,
    ) => {
        /*
         * COLLAPSED
         */
        if (collapsed) {
            return `
                group
                mx-auto
                flex h-[42px]
                w-[44px]
                items-center
                justify-center
                rounded-[8px]
                transition-colors
                duration-100

                ${active
                    ? "bg-[#F1F1F1]"
                    : "hover:bg-[#F5F5F5]"
                }
            `;
        }

        /*
         * SUB ITEM
         */
        if (isSubItem) {
            return `
                group

                relative
                -ml-[14px]
                flex h-[44px]
                w-[calc(100%+14px)]
                items-center
                rounded-[10px]
                px-[10px]

                text-left
                transition-colors
                duration-100

                ${active
                    ? "bg-[#F1F1F1]"
                    : "hover:bg-[#F5F5F5]"
                }
            `;
        }

        /*
         * MAIN ITEM
         */
        return `
            group

            mx-5
            grid h-[44px]
            w-[calc(100%-40px)]
            grid-cols-[20px_minmax(0,1fr)_20px]

            items-center
            gap-x-[16px]

            rounded-[10px]
            px-[9px]
            text-left
            transition-colors
            duration-100

            ${active
                ? "bg-[#F1F1F1]"
                : "hover:bg-[#F5F5F5]"
            }
        `;
    };

    /*
     * BUTTON / PARENT
     */
    if (
        hasChildren ||
        !to
    ) {
        return (
            <button
                type="button"
                title={
                    collapsed
                        ? label
                        : undefined
                }
                onClick={onClick}
                className={
                    getClassName(
                        false,
                    )
                }
            >
                {renderContent(
                    false,
                )}
            </button>
        );
    }

    /*
     * ROUTE
     */
    return (
        <NavLink
            to={to}
            end={end}
            title={
                collapsed
                    ? label
                    : undefined
            }
            className={({
                isActive,
            }) =>
                getClassName(
                    isActive,
                )
            }
        >
            {({
                isActive,
            }) =>
                renderContent(
                    isActive,
                )
            }
        </NavLink>
    );
};

export default AdminSidebarItem;
