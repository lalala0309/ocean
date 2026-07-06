import { BrowserRouter, Route, Routes } from "react-router-dom";

import AdminLayout from "../layouts/AdminLayout";
import ProviderLayout from "../layouts/ProviderLayout";
import PublicLayout from "../layouts/PublicLayout";
import UserLayout from "../layouts/UserLayout";
import BookingHistory from "../pages/user/BookingHistory";
import BookingMap from "../pages/user/BookingMap";
import UserHome from "../pages/user/Home";
import ProviderStore from "../pages/user/ProviderStore";


import ForgotPassword from "../pages/public/ForgotPassword";
import Index from "../pages/public/Index";
import Login from "../pages/public/Login";
import Register from "../pages/public/Register";
import Search from "../pages/public/Search";
import ServiceCatalog from "../pages/public/ServiceCatalog";
import ServiceRegistration from "../pages/public/ServiceRegistration";
import BookingDetailPage from "../pages/user/BookingDetailPage";
import BookingPage from "../pages/user/BookingPage";
import Chat from "../pages/user/ChatPage";
import Favorites from "../pages/user/Favorites";
import SearchResult from "../pages/user/SearchResult";
import ServiceDetail from "../pages/user/ServiceDetail";
import UserProfile from "../pages/user/UserProfile";

import ComplaintManagement from "../pages/admin/ComplaintManagement";
import DashboardManagement from "../pages/admin/DashboardManagement";
import ProviderApproval from "../pages/admin/ProviderApproval";
import ServiceCategoryManagement from "../pages/admin/ServiceCategoryManagement";
import UserManagement from "../pages/admin/UserManagement";

import StaffLayout from "../layouts/StaffLayout";
import CompletedOrders from "../pages/provider/CompletedOrders";
import Messages from "../pages/provider/Messages";
import OrderConfirmationIndividual from "../pages/provider/OrderConfirmationIndividual";
import OrderConfirmationOrganization from "../pages/provider/OrderConfirmationOranization";
import ProviderDashboard from "../pages/provider/ProviderDashboard";
import ProviderProfile from "../pages/provider/ProviderProfile";
import ProviderStaffManagement from "../pages/provider/ProviderStaffManagement";
import RevenueStatistics from "../pages/provider/RevenueStatistics";
import ServicePackages from "../pages/provider/ServicePackages";
import StaffDashboard from "../pages/staff/StaffDashboard";
import StaffOrders from "../pages/staff/StaffOrders";
import StaffPackages from "../pages/staff/StaffPackages";
import StaffProfile from "../pages/staff/StaffProfile";
import StaffReviews from "../pages/staff/StaffReviews";
import RouteTestPage from "../pages/RouteTestPage";
import ProviderLiveTracking from "../pages/provider/ProviderLiveTracking";
import CustomerLiveMapTest from "../pages/user/CustomerLiveMapTest";
import CustomerLiveMapPage from "../pages/user/CustomerLiveMapPage";
import ProviderLiveMapPage from "../pages/provider/ProviderLiveMapPage";
const AppRouter = () => {
    return (
        <BrowserRouter>
            <Routes>
                <Route path="/login" element={<Login />} />
                <Route path="/register" element={<Register />} />
                <Route path="/forgot-password" element={<ForgotPassword />} />
                <Route path="route-test" element={<RouteTestPage />} />
                {/* <Route
                    path="/user/live-map-real-test"
                    element={<CustomerLiveMapPage />}
                />

                <Route
                    path="/provider/live-map-real-test"
                    element={<ProviderLiveMapPage />}
                /> */}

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
                    <Route path="search-result" element={<SearchResult />} />
                    <Route path="provider-store/:profileId" element={<ProviderStore />} />
                    <Route path="booking/:id" element={<BookingPage />} />
                    <Route path="booking-detail/:bookingId" element={<BookingDetailPage />} />
                    <Route path="provider-store/:profileId/service/:serviceId" element={<ServiceDetail />} />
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
                    <Route path="order-individual" element={<OrderConfirmationIndividual />} />
                    <Route path="order-organization" element={<OrderConfirmationOrganization />} />
                    <Route path="service-packages" element={<ServicePackages />} />
                    <Route path="revenue" element={<RevenueStatistics />} />
                    <Route path="completed-orders" element={<CompletedOrders />} />
                    <Route path="messages" element={<Messages />} />
                    <Route path="staffs" element={<ProviderStaffManagement />} />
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
