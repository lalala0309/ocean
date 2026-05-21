import { Outlet } from "react-router-dom";

import Topbar from "../components/layouts/public/Topbar";
import Footer from "../components/layouts/public/Footer";

const PublicLayout = () => {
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

export default PublicLayout;