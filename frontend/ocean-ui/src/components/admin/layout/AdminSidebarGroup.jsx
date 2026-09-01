const AdminSidebarGroup = ({
    title,
    collapsed = false,
    children,
}) => {
    return (
        <div className="mb-[20px]">
            {!collapsed &&
                title ? (
                <div
                    className="
                        mb-[5px]
                        px-[32px]
                        text-[15px]
                        font-medium
                        leading-5
                        text-[#737373]
                    "
                >
                    {title}
                </div>
            ) : null}

            <div className="space-y-[1px]">
                {children}
            </div>
        </div>
    );
};

export default AdminSidebarGroup;
