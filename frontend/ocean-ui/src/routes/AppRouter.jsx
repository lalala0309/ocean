import { BrowserRouter, Routes, Route } from "react-router-dom";
import PublicLayout from "../layouts/PublicLayout";
import Index from "../pages/public/Index";
import Search from "../pages/public/Search";
import ServiceCatalog from "../pages/public/ServiceCatalog";
import ServiceRegistration from "../pages/public/ServiceRegistration";
import Login from "../pages/public/Login";
import Register from "../pages/public/Register";
import AdminLayout from "../layouts/AdminLayout";
import DashboardManagement from "../pages/public/DashboardManagement";
import UserManagement from "../pages/public/UserManagement";
import ServiceCategoryManagement from "../pages/public/ServiceCategoryManagement";
import ComplaintManagement from "../pages/public/ComplaintManagement";

const AppRouter = () => {
    return (
        <BrowserRouter>

            <Routes>
                <Route path="/login" element={<Login />} />
                <Route path="/register" element={<Register />} />
                <Route element={<PublicLayout />}>
                    <Route path="/" element={<Index />} />
                    <Route path="/search" element={<Search />} />
                    <Route path="/service-catalog" element={<ServiceCatalog />} />
                    <Route path="/service-registration" element={<ServiceRegistration />} />
                </Route>

                <Route path="/admin" element={<AdminLayout />}>
                    <Route path="dashboard" element={<DashboardManagement />} />
                    <Route path="users" element={<UserManagement />} />
                    <Route path="services" element={<ServiceCategoryManagement />} />
                    <Route path="complaints" element={<ComplaintManagement />} />
                </Route>
            </Routes>

        </BrowserRouter>
    );
}

export default AppRouter;