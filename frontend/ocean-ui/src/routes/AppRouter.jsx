import { BrowserRouter, Routes, Route } from "react-router-dom";

import PublicLayout from "../layouts/PublicLayout";
import ProviderLayout from "../layouts/ProviderLayout";
import AdminLayout from "../layouts/AdminLayout";

import Index from "../pages/public/Index";
import Search from "../pages/public/Search";
import ServiceCatalog from "../pages/public/ServiceCatalog";
import ServiceRegistration from "../pages/public/ServiceRegistration";
import Login from "../pages/public/Login";
import Register from "../pages/public/Register";

import DashboardManagement from "../pages/public/DashboardManagement";
import UserManagement from "../pages/public/UserManagement";
import ServiceCategoryManagement from "../pages/public/ServiceCategoryManagement";
import ComplaintManagement from "../pages/public/ComplaintManagement";

import ProviderDashboard from "../pages/provider/ProviderDashboard";
import OrderConfirmation from "../pages/provider/OrderConfirmation";
import ServicePackages from "../pages/provider/ServicePackages";
import RevenueStatistics from "../pages/provider/RevenueStatistics";
import CompletedOrders from "../pages/provider/CompletedOrders";
import Messages from "../pages/provider/Messages";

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

                <Route path="/provider" element={<ProviderLayout />}>
                    <Route path="dashboard" element={<ProviderDashboard />} />
                    <Route path="order-confirmation" element={<OrderConfirmation />} />
                    <Route path="service-packages" element={<ServicePackages />} />
                    <Route path="revenue" element={<RevenueStatistics />} />
                    <Route path="completed-orders" element={<CompletedOrders />} />
                    <Route path="messages" element={<Messages />} />
                </Route>
            </Routes>
        </BrowserRouter>
    );
};

export default AppRouter;