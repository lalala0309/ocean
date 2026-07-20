import { Outlet, useLocation } from "react-router-dom";

import AiChatWidget from "../components/ai/AiChatWidget";
import ChatToastContainer from "../components/chat/ChatToastContainer";
import FloatingChatButton from "../components/chat/FloatingChatButton";
import Footer from "../components/layouts/public/Footer";
import Topbar from "../components/layouts/user/Topbar";

const UserLayout = () => {
    const location = useLocation();

    const isChatPage = location.pathname === "/user/chat";
    const hideFooter = isChatPage;

    return (
        <div className="relative min-h-screen overflow-x-clip bg-white">
            <Topbar />

            <main>
                <Outlet />
            </main>

            <ChatToastContainer />

            {!isChatPage && <FloatingChatButton />}

            {!isChatPage && <AiChatWidget mode="user" />}

            {!hideFooter && <Footer />}
        </div>
    );
};

export default UserLayout;
