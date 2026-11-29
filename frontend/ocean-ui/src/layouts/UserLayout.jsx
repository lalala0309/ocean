import { lazy, Suspense } from "react";
import { Outlet, useLocation } from "react-router-dom";

import ChatToastContainer from "../components/chat/ChatToastContainer";
import Footer from "../components/layouts/public/Footer";
import Topbar from "../components/layouts/user/Topbar";

import { useAuth } from "../context/AuthContext";
import { isChatPath } from "../utils/chatPaths";

// Chỉ tải AI Chat Widget khi cần sử dụng.
const AiChatWidget = lazy(
    () => import("../components/ai/AiChatWidget")
);

export default function UserLayout() {
    const { pathname } = useLocation();
    const { user } = useAuth();

    const isChatPage = isChatPath(pathname);

    return (
        <div
            className={`relative bg-white ${isChatPage
                ? "flex h-dvh min-w-0 flex-col overflow-hidden"
                : "min-h-screen overflow-x-clip"
                }`}
        >
            <Topbar />

            <main
                className={
                    isChatPage
                        ? "flex-1 min-w-0 min-h-0 overflow-hidden"
                        : "min-w-0"
                }
            >
                <Outlet key={user?.authId} />
            </main>

            <ChatToastContainer />

            {!isChatPage && (
                <Suspense fallback={null}>
                    <AiChatWidget mode="user" />
                </Suspense>
            )}

            {!isChatPage && <Footer />}
        </div>
    );
}
