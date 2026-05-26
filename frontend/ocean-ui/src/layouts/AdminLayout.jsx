import { Outlet } from "react-router-dom";
import Sidebar from "../components/layouts/admin/Sidebar";
import TopbarAdmin from "../components/layouts/admin/TopbarAdmin";

const AdminLayout = () => {
  return (
    <div className="flex h-screen w-full bg-slate-50 overflow-hidden font-sans antialiased text-slate-800">
      <Sidebar />

      <div className="flex flex-col flex-1 h-full overflow-hidden">
        <TopbarAdmin />

        <main className="flex-1 overflow-y-auto bg-beige p-6 md:p-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
};

export default AdminLayout;