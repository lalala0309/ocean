import {
    Navigate,
    Outlet,
    useLocation,
} from "react-router-dom";

import ChatToastContainer from "../components/chat/ChatToastContainer";

import ProviderSidebar from "../components/layouts/provider/ProviderSidebar";
import ProviderTopbar from "../components/layouts/provider/ProviderTopbar";

import { useAuth } from "../context/AuthContext";
import { isChatPath } from "../utils/chatPaths";

export default function ProviderLayout() {
    const { user, token } = useAuth();
    const { pathname } = useLocation();

    const role = user?.role;

    const isProvider =
        role === "SERVICE_PROVIDER_INDIVIDUAL" ||
        role === "SERVICE_PROVIDER_ORGANIZATION";

    if (!token || !isProvider) {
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
            <ProviderSidebar />

            <div className="flex flex-1 min-w-0 min-h-0 flex-col">
                <ProviderTopbar />

                <main
                    className={`flex-1 min-w-0 min-h-0 ${isChat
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
