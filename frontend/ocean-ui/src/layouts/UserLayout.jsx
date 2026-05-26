import { Outlet, useLocation } from "react-router-dom";


import Topbar from "../components/layouts/user/Topbar";
import Footer from "../components/layouts/public/Footer";
import FloatingChatButton from "../components/chat/FloatingChatButton"; // Import component vừa tách vào đây

const UserLayout = () => {
    const location = useLocation();

    const hideFooter =
        location.pathname === "/user/chat";

    const isChatPage =
        location.pathname === "/user/chat";
    return (
        <div className="min-h-screen overflow-x-clip relative bg-white">


            < Topbar />

            <main>
                <Outlet />
            </main>

            {!isChatPage && <FloatingChatButton />}
            {!hideFooter && <Footer />}


        </div >
    );
};

export default UserLayout;