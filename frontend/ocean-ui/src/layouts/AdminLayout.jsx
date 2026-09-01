import {
    useState,
} from "react";

import {
    Outlet,
} from "react-router-dom";

import AdminSidebar from "../components/admin/layout/AdminSidebar";
import AdminTopbar from "../components/admin/layout/AdminTopbar";

const AdminLayout = () => {
    const [
        sidebarCollapsed,
        setSidebarCollapsed,
    ] = useState(false);

    return (
        <div className="flex h-screen w-full flex-col overflow-hidden bg-slate-50 font-sans text-slate-800 antialiased">
            <AdminTopbar
                sidebarCollapsed={
                    sidebarCollapsed
                }
                onToggleSidebar={() => {
                    setSidebarCollapsed(
                        (prev) => !prev,
                    );
                }}
            />

            <div className="flex min-h-0 flex-1">
                <AdminSidebar
                    collapsed={
                        sidebarCollapsed
                    }
                />

                <main className="min-w-0 flex-1 overflow-y-auto bg-beige">
                    <div className="min-h-full p-4 md:p-5">
                        <Outlet />
                    </div>
                </main>
            </div>
        </div>
    );
};

export default AdminLayout;
