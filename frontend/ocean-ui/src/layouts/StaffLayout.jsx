import {
    Navigate,
    Outlet,
    useLocation,
} from "react-router-dom";

import ChatToastContainer from "../components/chat/ChatToastContainer";

import StaffSidebar from "../components/layouts/staff/StaffSidebar";
import StaffTopbar from "../components/layouts/staff/StaffTopbar";

import { useAuth } from "../context/AuthContext";
import { isChatPath } from "../utils/chatPaths";

export default function StaffLayout() {
    const { user, token } = useAuth();
    const { pathname } = useLocation();

    if (!token || user?.role !== "STAFF") {
        return <Navigate to="/login" replace />;
    }

    const isChat = isChatPath(pathname);

    return (
        <div
            className={`flex min-w-0 bg-[#F5EFEB] ${isChat
                ? "h-dvh overflow-hidden"
                : "min-h-screen"
                }`}
        >
            <StaffSidebar />

            <div className="flex flex-1 min-w-0 min-h-0 flex-col">
                <StaffTopbar />

                <main
                    className={`flex-1 min-w-0 min-h-0 p-3 ${isChat
                        ? "overflow-hidden"
                        : "overflow-y-auto"
                        }`}
                >
                    <Outlet key={user?.authId} />
                </main>
            </div>

            <ChatToastContainer />
        </div>
    );
}
