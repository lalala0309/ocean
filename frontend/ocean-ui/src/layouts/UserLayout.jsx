import { Outlet } from "react-router-dom";

import Topbar from "../components/layouts/user/Topbar";
import Footer from "../components/layouts/public/Footer";

const UserLayout = () => {
    return (
        <div className="min-h-screen bg-white text-slate-800 font-sans">

            <Topbar />

            <main>
                <Outlet />
            </main>

            <Footer />

        </div>
    );
};

export default UserLayout;