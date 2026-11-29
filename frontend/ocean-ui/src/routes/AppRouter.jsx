import {
    BrowserRouter,
    Navigate,
    Route,
    Routes,
    useLocation,
} from "react-router-dom";

import AdminLayout from "../layouts/AdminLayout";
import ProviderLayout from "../layouts/ProviderLayout";
import PublicLayout from "../layouts/PublicLayout";
import StaffLayout from "../layouts/StaffLayout";
import UserLayout from "../layouts/UserLayout";

import ChatReportDetailPage from "../pages/admin/support/chat/ChatReportDetailPage";
import ChatReportsPage from "../pages/admin/support/chat/ChatReportsPage";
import ChatResolutionHistoryPage from "../pages/admin/support/chat/ChatResolutionHistoryPage";
import ChatRoomDetailPage from "../pages/admin/support/chat/ChatRoomDetailPage";
import ChatRoomsPage from "../pages/admin/support/chat/ChatRoomsPage";
// =========================
// USER
// =========================
import BookingHistory from "../pages/user/BookingHistory";
import BookingMap from "../pages/user/BookingMap";
import UserHome from "../pages/user/Home";
import ProviderStore from "../pages/user/ProviderStore";
import CategoryPage from "../pages/user/CategoryPage";
import BookingDetailPage from "../pages/user/BookingDetailPage";
import BookingPage from "../pages/user/BookingPage";
import Chat from "../pages/user/ChatPage";
import Favorites from "../pages/user/Favorites";
import SearchResult from "../pages/user/SearchResult";
import ServiceDetail from "../pages/user/ServiceDetail";
import ServiceGroupPage from "../pages/user/ServiceGroupPage";
import UserProfile from "../pages/user/UserProfile";
import HelpCenterPage from "../pages/user/HelpCenterPage";
import CustomerNotificationRealtimeTest from "../pages/user/CustomerNotificationRealtimeTest";
// =========================
// ADMIN - USERS
// =========================

import UsersPage from "../pages/admin/business/users/UsersPage";
// =========================
// ADMIN - PROVIDERS
// =========================
import ProviderCategoryServicesPage from "../pages/admin/business/providers/ProviderCategoryServicesPage";
import ProviderDetailPage from "../pages/admin/business/providers/ProviderDetailPage";
import ProvidersPage from "../pages/admin/business/providers/ProvidersPage";
import ProviderApproval from "../pages/admin/business/registrations/ProviderApproval";
import ServiceCategoryManagement from "../pages/admin/business/service-categories/ServiceCategoryManagement";
import ServiceDetailPage from "../pages/admin/business/services/ServiceDetailPage";
import ServiceManagement from "../pages/admin/business/services/ServiceManagement";
import DashboardManagement from "../pages/admin/dashboard/DashboardManagement";
import ModerationTest from "../pages/admin/ModerationTest";
import PaymentRefundManagement from "../pages/admin/PaymentRefundManagement";
import ComplaintManagement from "../pages/admin/support/complaints/ComplaintManagement";

// =========================
// PUBLIC
// =========================
import ForgotPassword from "../pages/public/ForgotPassword";
import Index from "../pages/public/Index";
import Login from "../pages/public/Login";
import Register from "../pages/public/Register";
import Search from "../pages/public/Search";
import ServiceCatalog from "../pages/public/ServiceCatalog";
import ServiceRegistration from "../pages/public/ServiceRegistration";

// =========================
// PROVIDER
// =========================
import IndividualMessages from "../pages/provider/IndividualMessages";
import OrderConfirmationIndividual from "../pages/provider/OrderConfirmationIndividual";
import OrderConfirmationOrganization from "../pages/provider/OrderConfirmationOranization";
import OrganizationMessages from "../pages/provider/OrganizationMessages";
import ProviderComplaints from "../pages/provider/ProviderComplaints";
import ProviderDashboard from "../pages/provider/ProviderDashboard";
import ProviderEmployeeTracking from "../pages/provider/ProviderEmployeeTracking";
import ProviderLiveMapPage from "../pages/provider/ProviderLiveMapPage";
import ProviderProfile from "../pages/provider/ProviderProfile";
import ProviderWorkingHours from "../pages/provider/ProviderWorkingHours";
import ProviderStaffManagement from "../pages/provider/ProviderStaffManagement";
import ProviderLeaveRequests from "../pages/provider/ProviderLeaveRequests";
import RevenueStatistics from "../pages/provider/RevenueStatistics";
import EmployeeStatistics from "../pages/provider/EmployeeStatistics";
import ServicePackages from "../pages/provider/ServicePackages";

// =========================
// STAFF
// =========================
import StaffComplaints from "../pages/staff/StaffComplaints";
import StaffDashboard from "../pages/staff/StaffDashboard";
import StaffLeaveRequests from "../pages/staff/StaffLeaveRequests";
import StaffMessages from "../pages/staff/StaffMessages";
import StaffOrders from "../pages/staff/StaffOrders";
import StaffPackages from "../pages/staff/StaffPackages";
import StaffProfile from "../pages/staff/StaffProfile";
import StaffReviews from "../pages/staff/StaffReviews";

// =========================
// LEGACY SUPPORT REDIRECT
// =========================

function LegacySupportRedirect() {
    const location = useLocation();

    const routes = {
        "#faq": "/help/faq",

        "#huong-dan": "/help/guide#booking",

        "#huy-hoan-tien": "/help/cancellation-refund",

        "#khieu-nai": "/help/regulations#complaints",
    };

    return (
        <Navigate
            to={routes[location.hash] || "/help"}
            replace
        />
    );
}
// =========================
// TEST
// =========================

const AppRouter = () => {
    return (
        <BrowserRouter>
            <Routes>
                {/* =========================
                    AUTH
                ========================= */}

                <Route
                    path="/login"
                    element={<Login />}
                />

                <Route
                    path="/register"
                    element={<Register />}
                />

                <Route
                    path="/forgot-password"
                    element={<ForgotPassword />}
                />

                {/* =========================
                    PUBLIC
                ========================= */}

                <Route element={<PublicLayout />}>

                    <Route
                        path="/"
                        element={<Index />}
                    />

                    <Route
                        path="/search"
                        element={<Search />}
                    />

                    <Route
                        path="/service-catalog"
                        element={<ServiceCatalog />}
                    />

                    <Route
                        path="/service-registration"
                        element={<ServiceRegistration />}
                    />

                    {/* =========================
                        HELP CENTER
                    ========================= */}

                    <Route
                        path="/help"
                        element={<HelpCenterPage />}
                    />

                    <Route
                        path="/help/:slug"
                        element={<HelpCenterPage />}
                    />

                    {/* =========================
                        LEGACY HELP ROUTES
                    ========================= */}

                    <Route
                        path="/support"
                        element={<LegacySupportRedirect />}
                    />

                    <Route
                        path="/terms"
                        element={
                            <Navigate
                                to="/help/terms"
                                replace
                            />
                        }
                    />

                    <Route
                        path="/privacy"
                        element={
                            <Navigate
                                to="/help/privacy"
                                replace
                            />
                        }
                    />

                    <Route
                        path="/regulations"
                        element={
                            <Navigate
                                to="/help/regulations"
                                replace
                            />
                        }
                    />

                </Route>

                {/* =========================
                    USER
                ========================= */}

                <Route
                    path="/user"
                    element={<UserLayout />}
                >
                    <Route
                        index
                        element={<UserHome />}
                    />

                    {/* TRANG DỊCH VỤ THEO DANH MỤC */}
                    <Route
                        path="categories/:categoryId"
                        element={<CategoryPage />}
                    />

                    {/* XEM TẤT CẢ THEO NHÓM */}
                    <Route
                        path="services/group/:categoryKey"
                        element={<ServiceGroupPage />}
                    />

                    <Route
                        path="booking-map"
                        element={<BookingMap />}
                    />

                    <Route
                        path="booking-history"
                        element={<BookingHistory />}
                    />

                    <Route
                        path="favorites"
                        element={<Favorites />}
                    />

                    <Route
                        path="profile"
                        element={<UserProfile />}
                    />

                    <Route
                        path="chat"
                        element={<Chat />}
                    />

                    <Route
                        path="service/:id"
                        element={<ServiceDetail />}
                    />

                    <Route
                        path="search-result"
                        element={<SearchResult />}
                    />

                    <Route
                        path="provider-store/:profileId"
                        element={<ProviderStore />}
                    />

                    <Route
                        path="booking/:id"
                        element={<BookingPage />}
                    />

                    <Route
                        path="booking-detail/:bookingId"
                        element={<BookingDetailPage />}
                    />

                    <Route
                        path="provider-store/:profileId/service/:serviceId"
                        element={<ServiceDetail />}
                    />
{/* CUSTOMER NOTIFICATION REALTIME TEST */}
<Route
    path="notification-realtime-test"
    element={<CustomerNotificationRealtimeTest />}
/>
                </Route>

                {/* =========================
                    ADMIN
                ========================= */}

                <Route
                    path="/admin"
                    element={<AdminLayout />}
                >
                    {/* DASHBOARD */}
                    <Route
                        index
                        element={<DashboardManagement />}
                    />

                    {/* =========================
                        NGƯỜI DÙNG
                    ========================= */}

                    <Route
                        path="users"
                        element={<UsersPage />}
                    />

                    {/* =========================
                        NHÀ CUNG CẤP
                    ========================= */}

                    <Route
                        path="providers"
                        element={<ProvidersPage />}
                    />

                    <Route
                        path="business/providers/:providerId"
                        element={<ProviderDetailPage />}
                    />

                    <Route
                        path="business/providers/:providerId/categories/:categoryId"
                        element={<ProviderCategoryServicesPage />}
                    />

                    <Route
                        path="business/providers/:providerId/services/:serviceId"
                        element={<ServiceDetailPage />}
                    />

                    {/* =========================
                        DỊCH VỤ
                    ========================= */}

                    <Route
                        path="business/service-categories"
                        element={<ServiceCategoryManagement />}
                    />


                    <Route
                        path="business/services"
                        element={<ServiceManagement />}
                    />
                    {/* =========================
                        ĐĂNG KÝ KINH DOANH
                    ========================= */}

                    <Route
                        path="business/registrations"
                        element={<ProviderApproval />}
                    />

                    {/* =========================
                        KHIẾU NẠI
                    ========================= */}

                    <Route
                        path="complaints"
                        element={<ComplaintManagement />}
                    />
                    {/* =========================
                        MODERATION
                    ========================= */}

                    <Route
                        path="moderation-test"
                        element={<ModerationTest />}
                    />

                    {/* =========================
                        HOÀN TIỀN
                    ========================= */}

                    <Route
                        path="refunds"
                        element={<PaymentRefundManagement />}
                    />

                    {/* =========================
                        CHAT
                    ========================= */}
                    <Route path="support/chat/rooms" element={<ChatRoomsPage />} />
                    <Route path="support/chat/rooms/:roomId" element={<ChatRoomDetailPage />} />
                    <Route path="support/chat/reports" element={<ChatReportsPage />} />
                    <Route path="support/chat/reports/:reportId" element={<ChatReportDetailPage />} />
                    <Route path="support/chat/history" element={<ChatResolutionHistoryPage />} />
                </Route>

                {/* =========================
                    PROVIDER
                ========================= */}

                <Route
                    path="/provider"
                    element={<ProviderLayout />}
                >
                    <Route
                        index
                        element={<ProviderDashboard />}
                    />

                    <Route
                        path="order-individual"
                        element={<OrderConfirmationIndividual />}
                    />

                    <Route
                        path="order-organization"
                        element={<OrderConfirmationOrganization />}
                    />

                    <Route
                        path="live-map/:bookingId"
                        element={<ProviderLiveMapPage />}
                    />

                    <Route
                        path="service-packages"
                        element={<ServicePackages />}
                    />

                    <Route
                        path="revenue"
                        element={<RevenueStatistics />}
                    />

                    <Route
                        path="employee-statistics"
                        element={<EmployeeStatistics />}
                    />

                    <Route
                        path="messages"
                        element={<OrganizationMessages />}
                    />

                    <Route
                        path="messages-individual"
                        element={<IndividualMessages />}
                    />

                    <Route
                        path="complaints"
                        element={<ProviderComplaints />}
                    />

                    <Route
                        path="staffs"
                        element={<ProviderStaffManagement />}
                    />

                    <Route
                        path="leave-requests"
                        element={<ProviderLeaveRequests />}
                    />

                    <Route
                        path="employee-tracking"
                        element={<ProviderEmployeeTracking />}
                    />

                    <Route
                        path="profile"
                        element={<ProviderProfile />}
                    />

                    <Route
                        path="working-hours"
                        element={<ProviderWorkingHours />}
                    />
                </Route>

                {/* =========================
                    STAFF
                ========================= */}

                <Route
                    path="/staff"
                    element={<StaffLayout />}
                >
                    <Route
                        index
                        element={<StaffDashboard />}
                    />

                    <Route
                        path="orders"
                        element={<StaffOrders />}
                    />

                    <Route
                        path="leave-requests"
                        element={<StaffLeaveRequests />}
                    />

                    <Route
                        path="complaints"
                        element={<StaffComplaints />}
                    />

                    <Route
                        path="profile"
                        element={<StaffProfile />}
                    />

                    <Route
                        path="reviews"
                        element={<StaffReviews />}
                    />

                    <Route
                        path="packages"
                        element={<StaffPackages />}
                    />

                    <Route
                        path="messages"
                        element={<StaffMessages />}
                    />
                </Route>
            </Routes>
        </BrowserRouter>
    );
};

export default AppRouter;
