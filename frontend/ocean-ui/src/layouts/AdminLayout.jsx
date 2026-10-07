import { useState } from "react";
import { Outlet } from "react-router-dom";
import AdminSidebar from "../components/admin/layout/AdminSidebar";
import AdminTopbar from "../components/admin/layout/AdminTopbar";

const AdminLayout = () => {
    const [sidebarCollapsed, setSidebarCollapsed] = useState(false);

    return (
        <div className="h-screen w-screen overflow-hidden bg-slate-50">
            <div
                className="flex flex-col overflow-hidden bg-slate-50 font-sans text-slate-800 antialiased"
                style={{
                    width: "111.111%",
                    height: "111.111%",
                    transform: "scale(0.9)",
                    transformOrigin: "top left",
                }}
            >
                <AdminTopbar
                    sidebarCollapsed={sidebarCollapsed}
                    onToggleSidebar={() => {
                        setSidebarCollapsed((prev) => !prev);
                    }}
                />

                <div className="flex min-h-0 flex-1">
                    <AdminSidebar collapsed={sidebarCollapsed} />

                    <main className="min-w-0 flex-1 overflow-y-auto bg-[#FAF8F6]">
                        <div className="min-h-full">
                            <Outlet />
                        </div>
                    </main>
                </div>
            </div>
        </div>
    );
};

export default AdminLayout;
