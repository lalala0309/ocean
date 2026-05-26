import { BrowserRouter, Routes, Route } from "react-router-dom";
import PublicLayout from "../layouts/PublicLayout";
import UserLayout from "../layouts/UserLayout"
import UserHome from "../pages/user/Home";
import BookingMap from "../pages/user/BookingMap";
import BookingHistory from "../pages/user/BookingHistory";
import Index from "../pages/public/Index";
import Search from "../pages/public/Search";
import ServiceCatalog from "../pages/public/ServiceCatalog";
import ServiceRegistration from "../pages/public/ServiceRegistration";
import Login from "../pages/public/Login";
import Register from "../pages/public/Register";
import Favorites from "../pages/user/Favorites";
import UserProfile from "../pages/user/UserProfile";

import AdminLayout from "../layouts/AdminLayout";
import DashboardManagement from "../pages/admin/DashboardManagement";
import UserManagement from "../pages/admin/UserManagement";
import ServiceCategoryManagement from "../pages/admin/ServiceCategoryManagement";
import ComplaintManagement from "../pages/admin/ComplaintManagement";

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
                </Route>

                <Route path="/admin" element={<AdminLayout />}>
                    <Route path="dashboard" element={<DashboardManagement />} />
                    <Route path="users" element={<UserManagement />} />
                    <Route path="services" element={<ServiceCategoryManagement />} />
                    <Route path="complaints" element={<ComplaintManagement />} />
                </Route>
            </Routes>
        </BrowserRouter >
    );
}

export default AppRouter;