import { Outlet } from "react-router-dom";
import StaffSidebar from "../components/layouts/staff/StaffSidebar";
import StaffTopbar from "../components/layouts/staff/StaffTopbar";

export default function StaffLayout() {
    return (
        <div className="min-h-screen flex bg-[#F5EFEB]">
            <StaffSidebar />

            <div className="flex-1 flex flex-col min-w-0">
                <StaffTopbar />

                <main className="flex-1 p-3 overflow-y-auto">
                    <Outlet />
                </main>

            </div>
        </div>
    );
};
