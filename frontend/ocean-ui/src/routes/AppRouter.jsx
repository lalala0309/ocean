import { lazy, Suspense } from "react";
import {
    BrowserRouter,
    Navigate,
    Route,
    Routes,
    useLocation,
} from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import AdminLayout from "../layouts/AdminLayout";
import ProviderLayout from "../layouts/ProviderLayout";
import PublicLayout from "../layouts/PublicLayout";
import StaffLayout from "../layouts/StaffLayout";
import UserLayout from "../layouts/UserLayout";

const ChatReportDetailPage = lazy(() => import("../pages/admin/support/chat/ChatReportDetailPage"));
const ChatReportsPage = lazy(() => import("../pages/admin/support/chat/ChatReportsPage"));
const ChatResolutionHistoryPage = lazy(() => import("../pages/admin/support/chat/ChatResolutionHistoryPage"));
const ChatRoomDetailPage = lazy(() => import("../pages/admin/support/chat/ChatRoomDetailPage"));
const ChatRoomsPage = lazy(() => import("../pages/admin/support/chat/ChatRoomsPage"));
// =========================
// USER
// =========================
const CategoryPage = lazy(() => import("../pages/user/CategoryPage"));
const HelpCenterPage = lazy(() => import("../pages/user/HelpCenterPage"));
const BookingHistory = lazy(() => import("../pages/user/BookingHistory"));
const BookingMap = lazy(() => import("../pages/user/BookingMap"));
const UserHome = lazy(() => import("../pages/user/Home"));
const ProviderStore = lazy(() => import("../pages/user/ProviderStore"));
const BookingDetailPage = lazy(() => import("../pages/user/BookingDetailPage"));
const BookingPage = lazy(() => import("../pages/user/BookingPage"));
const Chat = lazy(() => import("../pages/user/ChatPage"));
const Favorites = lazy(() => import("../pages/user/Favorites"));
const SearchResult = lazy(() => import("../pages/user/SearchResult"));
const ServiceDetail = lazy(() => import("../pages/user/ServiceDetail"));
const SimilarServicesPage = lazy(() => import("../pages/user/SimilarServicesPage"));
const ServiceGroupPage = lazy(() => import("../pages/user/ServiceGroupPage"));
const UserProfile = lazy(() => import("../pages/user/UserProfile"));
const CustomerNotificationRealtimeTest = lazy(() => import("../pages/user/CustomerNotificationRealtimeTest"));
// =========================
// ADMIN - USERS
// =========================

const UsersPage = lazy(() => import("../pages/admin/business/users/UsersPage"));
// =========================
// ADMIN - PROVIDERS
// =========================
const ProviderCategoryServicesPage = lazy(() => import("../pages/admin/business/providers/ProviderCategoryServicesPage"));
const ProviderDetailPage = lazy(() => import("../pages/admin/business/providers/ProviderDetailPage"));
const ProvidersPage = lazy(() => import("../pages/admin/business/providers/ProvidersPage"));
const ProviderApproval = lazy(() => import("../pages/admin/business/registrations/ProviderApproval"));
const ServiceCategoryManagement = lazy(() => import("../pages/admin/business/service-categories/ServiceCategoryManagement"));
const ServiceDetailPage = lazy(() => import("../pages/admin/business/services/ServiceDetailPage"));
const ServiceManagement = lazy(() => import("../pages/admin/business/services/ServiceManagement"));
const DashboardManagement = lazy(() => import("../pages/admin/dashboard/DashboardManagement"));
const ModerationTest = lazy(() => import("../pages/admin/ModerationTest"));
const PaymentRefundManagement = lazy(() => import("../pages/admin/PaymentRefundManagement"));
const ComplaintManagement = lazy(() => import("../pages/admin/support/complaints/ComplaintManagement"));

// Trang mới từ nhánh HoangTram, vẫn tải theo nhu cầu.
const AdminBookingsPage = lazy(() => import("../pages/admin/business/bookings/AdminBookingsPage"));
const PlatformFeeManagement = lazy(() => import("../pages/admin/PlatformFeeManagement"));

// =========================
// PUBLIC
// =========================
const ForgotPassword = lazy(() => import("../pages/public/ForgotPassword"));
const Index = lazy(() => import("../pages/public/Index"));
const Login = lazy(() => import("../pages/public/Login"));
const Register = lazy(() => import("../pages/public/Register"));
const Search = lazy(() => import("../pages/public/Search"));
const ServiceCatalog = lazy(() => import("../pages/public/ServiceCatalog"));
const ServiceRegistration = lazy(() => import("../pages/public/ServiceRegistration"));

// =========================
// PROVIDER
// =========================
const IndividualMessages = lazy(() => import("../pages/provider/IndividualMessages"));
const OrderConfirmationIndividual = lazy(() => import("../pages/provider/OrderConfirmationIndividual"));
const OrderConfirmationOrganization = lazy(() => import("../pages/provider/OrderConfirmationOranization"));
const OrganizationMessages = lazy(() => import("../pages/provider/OrganizationMessages"));
const ProviderComplaints = lazy(() => import("../pages/provider/ProviderComplaints"));
const ProviderDashboard = lazy(() => import("../pages/provider/ProviderDashboard"));
const ProviderEmployeeTracking = lazy(() => import("../pages/provider/ProviderEmployeeTracking"));
const ProviderLiveMapPage = lazy(() => import("../pages/provider/ProviderLiveMapPage"));
const ProviderProfile = lazy(() => import("../pages/provider/ProviderProfile"));
const ProviderWorkingHours = lazy(() => import("../pages/provider/ProviderWorkingHours"));
const ProviderStaffManagement = lazy(() => import("../pages/provider/ProviderStaffManagement"));
const ProviderLeaveRequests = lazy(() => import("../pages/provider/ProviderLeaveRequests"));
const RevenueStatistics = lazy(() => import("../pages/provider/RevenueStatistics"));
const EmployeeStatistics = lazy(() => import("../pages/provider/EmployeeStatistics"));
const ServicePackages = lazy(() => import("../pages/provider/ServicePackages"));

// Trang mới từ nhánh HoangTram, vẫn tải theo nhu cầu.
const ProviderEarnings = lazy(() => import("../pages/provider/ProviderEarnings"));
const ProviderWallet = lazy(() => import("../pages/provider/ProviderWallet"));
const ProviderPayroll = lazy(() => import("../pages/provider/ProviderPayroll"));

// =========================
// STAFF
// =========================
const StaffComplaints = lazy(() => import("../pages/staff/StaffComplaints"));
const StaffDashboard = lazy(() => import("../pages/staff/StaffDashboard"));
const StaffLeaveRequests = lazy(() => import("../pages/staff/StaffLeaveRequests"));
const StaffMessages = lazy(() => import("../pages/staff/StaffMessages"));
const StaffOrders = lazy(() => import("../pages/staff/StaffOrders"));
const StaffPackages = lazy(() => import("../pages/staff/StaffPackages"));
const StaffProfile = lazy(() => import("../pages/staff/StaffProfile"));
const StaffReviews = lazy(() => import("../pages/staff/StaffReviews"));

// Trang mới từ nhánh HoangTram, vẫn tải theo nhu cầu.
const StaffPayroll = lazy(() => import("../pages/staff/StaffPayroll"));

// =====================================================
// HELP CENTER LAYOUT
// =====================================================

function HelpCenterLayout() {
    const { token } = useAuth();

    if (token) {
        return <UserLayout />;
    }

    return <PublicLayout />;
}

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

function renderPage(Page) {
    return (
        <Suspense fallback={<div role="status" aria-live="polite">Đang tải...</div>}>
            <Page />
        </Suspense>
    );
}

// Cấu hình định tuyến theo từng layout; không thay đổi cơ chế xác thực hiện có.
const AppRouter = () => {
    return (
        <BrowserRouter>
            <Routes>
                {/* =========================
                    AUTH
                ========================= */}

                <Route
                    path="/login"
                    element={renderPage(Login)}
                />

                <Route
                    path="/register"
                    element={renderPage(Register)}
                />

                <Route
                    path="/forgot-password"
                    element={renderPage(ForgotPassword)}
                />

                {/* =========================
                    PUBLIC
                ========================= */}

                <Route element={<PublicLayout />}>

                    <Route
                        path="/"
                        element={renderPage(Index)}
                    />

                    <Route
                        path="/search"
                        element={renderPage(Search)}
                    />

                    <Route
                        path="/service-catalog"
                        element={renderPage(ServiceCatalog)}
                    />

                    <Route
                        path="/service-registration"
                        element={renderPage(ServiceRegistration)}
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
                        HELP CENTER
                    ========================= */}

                <Route element={<HelpCenterLayout />}>

                    <Route
                        path="/help"
                        element={renderPage(HelpCenterPage)}
                    />

                    <Route
                        path="/help/:slug"
                        element={renderPage(HelpCenterPage)}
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
                        element={renderPage(UserHome)}
                    />

                    {/* TRANG DỊCH VỤ THEO DANH MỤC */}
                    <Route
                        path="categories/:categoryId"
                        element={renderPage(CategoryPage)}
                    />

                    {/* XEM TẤT CẢ THEO NHÓM */}
                    <Route
                        path="services/group/:categoryKey"
                        element={renderPage(ServiceGroupPage)}
                    />

                    <Route
                        path="booking-map"
                        element={renderPage(BookingMap)}
                    />

                    <Route
                        path="booking-history"
                        element={renderPage(BookingHistory)}
                    />

                    <Route
                        path="favorites"
                        element={renderPage(Favorites)}
                    />

                    <Route
                        path="profile"
                        element={renderPage(UserProfile)}
                    />

                    <Route
                        path="chat"
                        element={renderPage(Chat)}
                    />

                    <Route
                        path="service/:id"
                        element={renderPage(ServiceDetail)}
                    />

                    {/* DANH SÁCH DỊCH VỤ TƯƠNG TỰ */}
                    <Route
                        path="service/:id/similar"
                        element={renderPage(SimilarServicesPage)}
                    />

                    <Route
                        path="search-result"
                        element={renderPage(SearchResult)}
                    />

                    <Route
                        path="provider-store/:profileId"
                        element={renderPage(ProviderStore)}
                    />

                    <Route
                        path="booking/:id"
                        element={renderPage(BookingPage)}
                    />

                    <Route
                        path="booking-detail/:bookingId"
                        element={renderPage(BookingDetailPage)}
                    />

                    <Route
                        path="provider-store/:profileId/service/:serviceId"
                        element={renderPage(ServiceDetail)}
                    />
                    {/* CUSTOMER NOTIFICATION REALTIME TEST */}
                    <Route
                        path="notification-realtime-test"
                        element={renderPage(CustomerNotificationRealtimeTest)}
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
                        element={renderPage(DashboardManagement)}
                    />

                    {/* =========================
                        NGƯỜI DÙNG
                    ========================= */}

                    <Route
                        path="users"
                        element={renderPage(UsersPage)}
                    />

                    {/* =========================
                        NHÀ CUNG CẤP
                    ========================= */}

                    <Route
                        path="providers"
                        element={renderPage(ProvidersPage)}
                    />

                    <Route
                        path="business/providers/:providerId"
                        element={renderPage(ProviderDetailPage)}
                    />

                    <Route
                        path="business/providers/:providerId/categories/:categoryId"
                        element={renderPage(ProviderCategoryServicesPage)}
                    />

                    <Route
                        path="business/providers/:providerId/services/:serviceId"
                        element={renderPage(ServiceDetailPage)}
                    />

                    {/* =========================
                        DỊCH VỤ
                    ========================= */}

                    <Route
                        path="business/service-categories"
                        element={renderPage(ServiceCategoryManagement)}
                    />


                    <Route
                        path="business/services"
                        element={renderPage(ServiceManagement)}
                    />

                    {/* =========================
                        BOOKING
                    ========================= */}

                    <Route
                        path="bookings"
                        element={renderPage(AdminBookingsPage)}
                    />

                    {/* =========================
                        ĐĂNG KÝ KINH DOANH
                    ========================= */}

                    <Route
                        path="business/registrations"
                        element={renderPage(ProviderApproval)}
                    />

                    {/* =========================
                        KHIẾU NẠI
                    ========================= */}

                    <Route
                        path="complaints"
                        element={renderPage(ComplaintManagement)}
                    />
                    {/* =========================
                        MODERATION
                    ========================= */}

                    <Route
                        path="moderation-test"
                        element={renderPage(ModerationTest)}
                    />

                    {/* =========================
                        HOÀN TIỀN
                    ========================= */}

                    <Route
                        path="refunds"
                        element={renderPage(PaymentRefundManagement)}
                    />

                    <Route
                        path="platform-fee"
                        element={renderPage(PlatformFeeManagement)}
                    />

                    {/* =========================
                        CHAT
                    ========================= */}
                    <Route path="support/chat/rooms" element={renderPage(ChatRoomsPage)} />
                    <Route path="support/chat/rooms/:roomId" element={renderPage(ChatRoomDetailPage)} />
                    <Route path="support/chat/reports" element={renderPage(ChatReportsPage)} />
                    <Route path="support/chat/reports/:reportId" element={renderPage(ChatReportDetailPage)} />
                    <Route path="support/chat/history" element={renderPage(ChatResolutionHistoryPage)} />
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
                        element={renderPage(ProviderDashboard)}
                    />

                    <Route
                        path="order-individual"
                        element={renderPage(OrderConfirmationIndividual)}
                    />

                    <Route
                        path="order-organization"
                        element={renderPage(OrderConfirmationOrganization)}
                    />

                    <Route
                        path="live-map/:bookingId"
                        element={renderPage(ProviderLiveMapPage)}
                    />

                    <Route
                        path="service-packages"
                        element={renderPage(ServicePackages)}
                    />

                    <Route
                        path="revenue"
                        element={renderPage(RevenueStatistics)}
                    />

                    <Route
                        path="earnings"
                        element={renderPage(ProviderEarnings)}
                    />

                    <Route
                        path="wallet"
                        element={renderPage(ProviderWallet)}
                    />

                    <Route
                        path="employee-statistics"
                        element={renderPage(EmployeeStatistics)}
                    />

                    <Route
                        path="messages"
                        element={renderPage(OrganizationMessages)}
                    />

                    <Route
                        path="messages-individual"
                        element={renderPage(IndividualMessages)}
                    />

                    <Route
                        path="complaints"
                        element={renderPage(ProviderComplaints)}
                    />

                    <Route
                        path="staffs"
                        element={renderPage(ProviderStaffManagement)}
                    />

                    <Route
                        path="payroll"
                        element={renderPage(ProviderPayroll)}
                    />

                    <Route
                        path="leave-requests"
                        element={renderPage(ProviderLeaveRequests)}
                    />

                    <Route
                        path="employee-tracking"
                        element={renderPage(ProviderEmployeeTracking)}
                    />

                    <Route
                        path="profile"
                        element={renderPage(ProviderProfile)}
                    />

                    <Route
                        path="working-hours"
                        element={renderPage(ProviderWorkingHours)}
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
                        element={renderPage(StaffDashboard)}
                    />

                    <Route
                        path="orders"
                        element={renderPage(StaffOrders)}
                    />

                    <Route
                        path="leave-requests"
                        element={renderPage(StaffLeaveRequests)}
                    />

                    <Route
                        path="complaints"
                        element={renderPage(StaffComplaints)}
                    />

                    <Route
                        path="profile"
                        element={renderPage(StaffProfile)}
                    />

                    <Route
                        path="reviews"
                        element={renderPage(StaffReviews)}
                    />

                    <Route
                        path="packages"
                        element={renderPage(StaffPackages)}
                    />

                    <Route
                        path="payroll"
                        element={renderPage(StaffPayroll)}
                    />

                    <Route
                        path="messages"
                        element={renderPage(StaffMessages)}
                    />
                </Route>
            </Routes>
        </BrowserRouter>
    );
};

export default AppRouter;
