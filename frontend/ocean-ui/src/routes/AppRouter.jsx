import { BrowserRouter, Routes, Route } from "react-router-dom";

import PublicLayout from "../layouts/PublicLayout";
import UserLayout from "../layouts/UserLayout"
import UserHome from "../pages/user/Home";
import BookingMap from "../pages/user/BookingMap";
import BookingHistory from "../pages/user/BookingHistory";
import ProviderLayout from "../layouts/ProviderLayout";
import AdminLayout from "../layouts/AdminLayout";


import Index from "../pages/public/Index";
import Search from "../pages/public/Search";
import ServiceCatalog from "../pages/public/ServiceCatalog";
import ServiceRegistration from "../pages/public/ServiceRegistration";
import Login from "../pages/public/Login";
import Register from "../pages/public/Register";
import Favorites from "../pages/user/Favorites";
import UserProfile from "../pages/user/UserProfile";
import Chat from "../pages/user/ChatPage";
import ServiceDetail from "../pages/user/ServiceDetail";

import DashboardManagement from "../pages/admin/DashboardManagement";
import UserManagement from "../pages/admin/UserManagement";
import ServiceCategoryManagement from "../pages/admin/ServiceCategoryManagement";
import ProviderApproval from "../pages/admin/ProviderApproval";
import ComplaintManagement from "../pages/admin/ComplaintManagement";

import ProviderDashboard from "../pages/provider/ProviderDashboard";
import OrderConfirmation from "../pages/provider/OrderConfirmation";
import ServicePackages from "../pages/provider/ServicePackages";
import RevenueStatistics from "../pages/provider/RevenueStatistics";
import CompletedOrders from "../pages/provider/CompletedOrders";
import Messages from "../pages/provider/Messages";
import ProviderStaffManagement from "../pages/provider/ProviderStaffManagement";
import ProviderProfile from "../pages/provider/ProviderProfile";
import StaffLayout from "../layouts/StaffLayout";
import StaffDashboard from "../pages/staff/StaffDashboard";
import StaffOrders from "../pages/staff/StaffOrders";
import StaffProfile from "../pages/staff/StaffProfile";
import StaffReviews from "../pages/staff/StaffReviews";
import StaffPackages from "../pages/staff/StaffPackages";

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


                <Route path="/user" element={<UserLayout />}>
                    <Route index element={<UserHome />} />
                    <Route path="booking-map" element={<BookingMap />} />
                    <Route path="booking-history" element={<BookingHistory />} />
                    <Route path="favorites" element={<Favorites />} />
                    <Route path="profile" element={<UserProfile />} />
                    <Route path="chat" element={<Chat />} />
                    <Route path="service/:id" element={<ServiceDetail />} />
                </Route>

                <Route path="/admin" element={<AdminLayout />}>
                    <Route index element={<DashboardManagement />} />
                    <Route path="users" element={<UserManagement />} />
                    <Route path="services" element={<ServiceCategoryManagement />} />
                    <Route path="approvals" element={<ProviderApproval />} />
                    <Route path="complaints" element={<ComplaintManagement />} />
                </Route>

                <Route path="/provider" element={<ProviderLayout />}>
                    <Route index element={<ProviderDashboard />} />
                    <Route path="order-confirmation" element={<OrderConfirmation />} />
                    <Route path="service-packages" element={<ServicePackages />} />
                    <Route path="revenue" element={<RevenueStatistics />} />
                    <Route path="completed-orders" element={<CompletedOrders />} />
                    <Route path="messages" element={<Messages />} />
                    <Route path="/provider/staffs" element={<ProviderStaffManagement />} />
                    <Route path="profile" element={<ProviderProfile />} />
                </Route>

                <Route path="/staff" element={<StaffLayout />}>
                    <Route index element={<StaffDashboard />} />
                    <Route path="orders" element={<StaffOrders />} />
                    <Route path="profile" element={<StaffProfile />} />
                    <Route path="reviews" element={<StaffReviews />} />
                    <Route path="packages" element={<StaffPackages />} />
                </Route>
            </Routes>
        </BrowserRouter>
    );
};

export default AppRouter;