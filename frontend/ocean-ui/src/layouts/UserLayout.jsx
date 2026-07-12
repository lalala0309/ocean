import { Outlet, useLocation } from "react-router-dom";


import ChatToastContainer from "../components/chat/ChatToastContainer";
import Footer from "../components/layouts/public/Footer";
import Topbar from "../components/layouts/user/Topbar";

const UserLayout = () => {
    const location = useLocation();

    const hideFooter =
        location.pathname === "/user/chat";

    const isChatPage =
        location.pathname === "/user/chat";
    return (
        <div className="min-h-screen overflow-x-clip relative bg-white">


            < Topbar />

            <ChatToastContainer />
            <main>
                <Outlet />
            </main>

            {/* {!isChatPage && <FloatingChatButton />} */}
            {!hideFooter && <Footer />}


        </div >
    );
};

export default UserLayout;
