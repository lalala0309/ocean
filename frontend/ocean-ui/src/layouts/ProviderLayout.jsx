import { Outlet } from "react-router-dom";
import ProviderSidebar from "../components/layouts/provider/ProviderSidebar";
import ProviderTopbar from "../components/layouts/provider/ProviderTopbar";

export default function ProviderLayout() {
    return (
        <div className="min-h-screen flex bg-[#F5EFEB]">
            <ProviderSidebar />

            <div className="flex-1 flex flex-col min-w-0">
                <ProviderTopbar />

                <main className="flex-1 p-6 overflow-y-auto">
                    <Outlet />
                </main>
            </div>
        </div>
    );
}