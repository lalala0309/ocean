import { Outlet, NavLink, useLocation } from "react-router-dom";
import {
    Activity
} from "lucide-react";


const AdminLayout = () => {
    return (
        <div >
            <aside>

                <nav >
                    <NavLink to="/admin/dashboard">
                        {({ isActive }) => (
                            <>
                                <Activity size={18} strokeWidth={isActive ? 2.5 : 2} />
                                <span className="text-[13px] whitespace-nowrap">Trang chủ</span>
                            </>
                        )}
                    </NavLink>

                    <NavLink to="/admin/management-user">
                        {({ isActive }) => (
                            <>
                                <Activity size={18} strokeWidth={isActive ? 2.5 : 2} />
                                <span className="text-[13px] whitespace-nowrap">Quản lý thành viên</span>
                            </>
                        )}
                    </NavLink>

                    <NavLink to="/admin/profile">
                        {({ isActive }) => (
                            <>
                                <Activity size={18} strokeWidth={isActive ? 2.5 : 2} />
                                <span className="text-[13px] whitespace-nowrap">Trang cá nhân</span>
                            </>
                        )}
                    </NavLink>


                </nav>
            </aside>

            {/* MAIN */}
            <main>
                <div className="flex-1">
                    <Outlet />
                </div>

            </main>
        </div>
    );
};

export default AdminLayout;