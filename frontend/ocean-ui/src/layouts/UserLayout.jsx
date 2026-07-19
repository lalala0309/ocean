import { Outlet, useLocation } from "react-router-dom";

import Topbar from "../components/layouts/user/Topbar";
import Footer from "../components/layouts/public/Footer";
import FloatingChatButton from "../components/chat/FloatingChatButton";
import AiChatWidget from "../components/ai/AiChatWidget";

const UserLayout = () => {
  const location = useLocation();

  const hideFooter = location.pathname === "/user/chat";
  const isChatPage = location.pathname === "/user/chat";

  return (
    <div className="relative min-h-screen overflow-x-clip bg-white">
      <Topbar />

      <main>
        <Outlet />
      </main>

      {!isChatPage && <FloatingChatButton />}

      {!isChatPage && <AiChatWidget mode="user" />}

      {!hideFooter && <Footer />}
    </div>
  );
};

export default UserLayout;