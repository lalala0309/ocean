import { Navigate, Outlet } from "react-router-dom";
import ChatToastContainer from "../components/chat/ChatToastContainer";
import ProviderSidebar from "../components/layouts/provider/ProviderSidebar";
import ProviderTopbar from "../components/layouts/provider/ProviderTopbar";

export default function ProviderLayout() {
    const token = localStorage.getItem("token");
    const role = localStorage.getItem("role");

    const isProvider =
        role === "SERVICE_PROVIDER_INDIVIDUAL" ||
        role === "SERVICE_PROVIDER_ORGANIZATION";

    if (!token || !isProvider) {
        return <Navigate to="/login" replace />;
    }

    return (
        <div className="min-h-screen flex bg-[#F5EFEB]">
            <ProviderSidebar />

            <div className="flex-1 flex flex-col min-w-0">
                <ProviderTopbar />

                <main className="flex-1 overflow-y-auto">
                    <Outlet />
                </main>
            </div>

            <ChatToastContainer />
        </div>
    );
}
