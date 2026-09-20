# Ocean Admin Web UI

## 1. Mục tiêu

Xây dựng lại giao diện quản trị web dựa trên phạm vi chức năng hiện có của admin mobile, đồng thời giữ nhất quán với style đã có trong `frontend/ocean-ui`.

Admin web phục vụ các nhóm người dùng:

- Quản trị viên vận hành nghiệp vụ hằng ngày.
- Nhân sự xử lý khiếu nại, duyệt hồ sơ và kiểm duyệt nội dung.
- Nhân sự kỹ thuật theo dõi hệ thống, API, microservice, database, Redis và network.
- Quản trị viên cấu hình, bảo mật, audit và dữ liệu.

Nguyên tắc chính:

- Desktop-first nhưng phải sử dụng tốt ở tablet và mobile.
- Mọi danh sách lớn dùng bảng có tìm kiếm, lọc, phân trang và trạng thái tải.
- Mọi bản ghi quan trọng có trang chi tiết hoặc drawer chi tiết.
- Thao tác có tác động dữ liệu phải có confirm, lý do và toast kết quả.
- Dữ liệu thật lấy qua API; không dùng mock trong production.
- Phân quyền theo role và ẩn các menu không thuộc quyền truy cập.

## 2. Phạm vi chức năng theo mobile

Mobile đang chia admin thành 5 khu vực chính. Web giữ nguyên ý nghĩa này nhưng dùng sidebar nhiều cấp để phù hợp màn hình lớn.

| Mobile | Khu vực web | Nội dung chính |
| --- | --- | --- |
| Trang chủ | Dashboard | KPI, doanh thu, đơn hàng, hoạt động gần đây, việc cần xử lý, trạng thái hệ thống |
| Nghiệp vụ | Business operations | Người dùng, nhà cung cấp, hồ sơ đăng ký, booking, thanh toán, hoàn tiền, dịch vụ, đánh giá, khiếu nại, chat, báo cáo |
| Giám sát | Monitoring | API gateway, traffic, microservices, dependency, topology, network, database, Redis, tracing, security center |
| Cảnh báo | Alerts | Danh sách cảnh báo, mức độ, nguồn phát sinh, trạng thái xử lý, lịch sử xử lý |
| Thêm | More / Settings | Profile, audit log, login activity, system notifications, business config, AI moderation config, maintenance, help, about, data export |

## 3. Cấu trúc layout tổng thể

### 3.1 Desktop

```text
+--------------------------------------------------------------------------------+
| AdminTopbar: menu | Ocean Admin | global search | notifications | account     |
+----------------------+---------------------------------------------------------+
| AdminSidebar         | Breadcrumb / page header                               |
|                      |                                                         |
| - Dashboard          | Page content                                             |
| - Nghiệp vụ          |                                                         |
| - Giám sát           |                                                         |
| - Cảnh báo           |                                                         |
| - Cài đặt / Thêm     |                                                         |
+----------------------+---------------------------------------------------------+
```

### 3.2 Responsive

- `>= 1280px`: sidebar mở mặc định, nội dung tối đa khoảng `1600px`.
- `768px - 1279px`: sidebar thu gọn còn icon, hover hoặc nút menu để mở rộng.
- `< 768px`: sidebar chuyển thành drawer; topbar giữ logo, tìm kiếm dạng icon/input mở rộng và notification.
- Bảng lớn chuyển thành list card hoặc bảng cuộn ngang; không làm vỡ layout.
- Các filter nhiều trường chuyển thành filter drawer.

### 3.3 Thành phần dùng chung

- `AdminLayout`: quản lý topbar, sidebar, outlet và vùng scroll.
- `AdminTopbar`: logo, global search, notification, account menu.
- `AdminSidebar`: menu phân nhóm, badge số lượng, trạng thái active, collapse.
- `AdminBreadcrumb`: hiển thị vị trí hiện tại và đường quay lại.
- `AdminPageHeader`: tiêu đề, mô tả ngắn, action chính.
- `AdminFilterBar`: keyword, status, date range, select và reset.
- `AdminDataTable`: sorting, pagination, column visibility, empty/loading/error state.
- `AdminStatusBadge`: dùng màu trạng thái thống nhất.
- `AdminMetricCard`: KPI có icon, giá trị, xu hướng và thời điểm cập nhật.
- `AdminDetailPanel`: thông tin tổng quan, tab, timeline và action.
- `AdminConfirmDialog`: xác nhận hành động nguy hiểm.
- `AdminToast`: thông báo thành công/thất bại.
- `AdminEmptyState`: trạng thái không có dữ liệu.
- `AdminSkeleton`: loading theo đúng kích thước nội dung.

### 3.4 Thành phần admin hiện đang có

Đây là phạm vi đã tồn tại trong `frontend/ocean-ui/src`, không phải danh sách dự kiến:

| Nhóm | Component hiện có | Cách sử dụng hiện tại |
| --- | --- | --- |
| Layout | `AdminLayout`, `AdminTopbar`, `AdminSidebar`, `AdminSidebarGroup`, `AdminSidebarItem` | `AdminLayout` bọc các route `/admin`; topbar nằm trên cùng; sidebar điều hướng và hỗ trợ collapse/hover-expand. |
| Layout actions | `AdminNotificationBell`, `AdminAccountMenu` | Được render trong `AdminTopbar` để hiển thị notification và menu tài khoản. |
| Dashboard | `DashboardHeader`, `DashboardStats`, `DashboardStatCard`, `RevenueChart`, `SystemStatus`, `PendingActions`, `TrendingServices`, `TopProviders` | Được ghép trong `DashboardManagement` theo thứ tự header, KPI, chart/system, pending/trending và top providers. |
| Common | `AdminEmptyState` | Dùng cho page/list không có dữ liệu hoặc detail không có nội dung. |
| Provider list | `ProviderListToolbar`, `ProviderFilterBar`, `ProviderListFilters`, `ProviderListTable`, `ProviderTableRow`, `ProviderStatusBadge`, `ProviderTypeBadge` | Được dùng trong `ProvidersPage` để lọc provider, hiển thị bảng và badge trạng thái/loại provider. |
| Provider common | `ProviderAvatar`, `ProviderRating`, `ProviderSummaryMeta`, `ProviderTypeIcon` | Dùng để chuẩn hóa avatar, rating, metadata và icon loại provider trong các màn hình provider. |
| Provider detail | `ProviderHeader`, `ProviderInformation`, `ProviderOverview`, `ProviderOwner`, `ProviderCategoryTabs`, `ProviderCategoryList`, `ProviderDiscountServices`, `ProviderServiceGrid`, `ProviderServiceCard` | Dùng để dựng trang chi tiết provider, danh mục và lưới dịch vụ. |
| Service detail | `ServiceHeader`, `ServiceGallery`, `ServiceOverview`, `ServiceDescription`, `ServicePackageList`, `ServiceReviews`, `ServiceReviewItem`, `ServiceDetailTabs` | Dùng trong `ProviderServiceDetailPage` để hiển thị thông tin và đánh giá dịch vụ. |

Hiện chưa có component dùng chung riêng cho `AdminDataTable`, `AdminFilterBar`, `AdminPagination`, `AdminStatusBadge`, `AdminConfirmDialog`, `AdminToast`, `AdminSkeleton`, `AdminBreadcrumb` hoặc `AdminPageHeader`. Các tên này trong tài liệu chỉ là cấu trúc cần bổ sung; không được import trước khi tạo file.

### 3.5 Page admin hiện đang có

| Page | Route hiện tại | Trạng thái |
| --- | --- | --- |
| `DashboardManagement` | `/admin` | Đã có layout dashboard và các widget; một số số liệu/action còn cần nối API thật. |
| `ProvidersPage` | `/admin/providers` | Đã có list, tìm kiếm, filter và điều hướng detail; hiện còn `mockProviders`. |
| `ProviderDetailPage` | `/admin/business/providers/:providerId` | Đã có header, thông tin, danh mục, dịch vụ và trạng thái; provider theo route còn fallback mock. |
| `ProviderCategoryServicesPage` | `/admin/business/providers/:providerId/categories/:categoryId` | Đã có trang dịch vụ theo danh mục. |
| `ProviderServiceDetailPage` | `/admin/business/providers/:providerId/services/:serviceId` | Đã có detail component cho gallery, package, review và mô tả. |
| `UserManagement` | `/admin/users` | Đã có tab khách hàng/provider, filter trạng thái và detail; một số số liệu đang mặc định `0`. |
| `ServiceCategoryManagement` | `/admin/services` | Đã có quản lý danh mục dịch vụ. |
| `ProviderApproval` | `/admin/approvals` | Đã có tab chờ duyệt/đã duyệt/từ chối, xem hồ sơ, approve và reject. |
| `ComplaintManagement` | `/admin/complaints` | Đã có filter trạng thái, xem bằng chứng/detail và quyết định complaint. |
| `PaymentRefundManagement` | `/admin/refunds` | Đã có luồng quản lý refund hiện tại. |
| `ModerationTest` | `/admin/moderation-test` | Là màn hình thử nghiệm moderation, chưa phải module moderation hoàn chỉnh. |

### 3.6 Cách sử dụng các component admin hiện có

#### Bọc route bằng `AdminLayout`

Route admin phải đặt bên trong `AdminLayout` để dùng chung topbar, sidebar và vùng nội dung:

```jsx
<Route path="/admin" element={<AdminLayout />}>
    <Route index element={<DashboardManagement />} />
    <Route path="providers" element={<ProvidersPage />} />
    <Route path="business/providers/:providerId" element={<ProviderDetailPage />} />
</Route>
```

Page con chỉ trả về nội dung của page, không tự render lại `AdminTopbar` hoặc `AdminSidebar`.

#### Dùng dashboard components

`DashboardManagement` là nơi ghép widget dashboard. Widget nên nhận dữ liệu hoặc callback qua props, không tự tạo layout app mới:

```jsx
<div className="grid grid-cols-1 gap-5 xl:grid-cols-3">
    <div className="xl:col-span-2">
        <RevenueChart />
    </div>
    <SystemStatus onViewDetails={handleOpenMonitoring} />
</div>
```

Quy tắc sử dụng:

- `DashboardStats`: nhóm KPI đầu trang.
- `RevenueChart`: biểu đồ theo thời gian.
- `SystemStatus`: tổng quan health và link tới monitoring.
- `PendingActions`: việc admin cần xử lý.
- `TrendingServices`, `TopProviders`: bảng/xếp hạng nghiệp vụ.
- `DashboardHeader`: tiêu đề và refresh dashboard.

#### Dùng provider list components

`ProvidersPage` giữ state filter và dữ liệu, các component con chỉ chịu trách nhiệm render phần giao diện tương ứng:

```jsx
<ProviderFilterBar
    keyword={keyword}
    activeFilter={activeFilter}
    selectedProvince={selectedProvince}
    selectedWard={selectedWard}
    onKeywordChange={setKeyword}
    onFilterChange={setActiveFilter}
    onProvinceChange={setSelectedProvince}
    onWardChange={setSelectedWard}
/>

<ProviderListTable
    providers={filteredProviders}
    onView={(provider) => navigate(`/admin/business/providers/${provider.providerId}`)}
/>
```

Khi bổ sung component mới, giữ nguyên nguyên tắc này: page quản lý state/API/navigation; component list nhận props và phát callback, không gọi API ngầm nếu không có yêu cầu rõ ràng.

#### Dùng provider detail components

`ProviderDetailPage` là owner của provider, category, service và tab đang chọn. Các component detail nhận dữ liệu đã chuẩn hóa:

```jsx
<ProviderHeader provider={provider} />
<ProviderInformation provider={provider} />
<ProviderCategoryTabs
    categories={categories}
    activeCategory={activeCategory}
    onChange={setActiveCategory}
/>
<ProviderServiceGrid
    services={visibleServices}
    providerId={provider.profileId}
    onPressService={handleOpenService}
/>
```

Không để component presentation tự suy đoán API URL. Việc tải provider/category/service phải nằm ở page hoặc API module.

#### Dùng `AdminEmptyState`

Danh sách hoặc tab không có dữ liệu phải dùng empty state thay vì trả về vùng trắng:

```jsx
{providers.length === 0 ? (
    <AdminEmptyState
        title="Chưa có nhà cung cấp"
        description="Không tìm thấy dữ liệu phù hợp với bộ lọc hiện tại."
    />
) : (
    <ProviderListTable providers={providers} />
)}
```

Nếu component hiện tại có API props khác, phải mở file component để kiểm tra signature trước khi sử dụng; ví dụ trên là quy ước đề xuất, không thay thế type/props thực tế.

#### Dùng icon và trạng thái

- Dùng icon từ `lucide-react` trong button/action.
- Dùng `ProviderStatusBadge` cho trạng thái provider và `ProviderTypeBadge` cho cá nhân/tổ chức.
- Không tạo badge trạng thái mới ở từng page nếu trạng thái đã có component dùng chung.
- Các action approve/reject/ban/refund phải có callback rõ ràng và trạng thái loading riêng cho action.

#### Cách thêm một page admin mới

1. Tạo page trong thư mục module thuộc `src/pages/admin`.
2. Tạo component trình bày trong `src/components/admin/<module>` nếu phần UI được dùng lại.
3. Tạo hoặc dùng API module trong `src/api`.
4. Đăng ký route trong `src/routes/AppRouter.jsx` bên trong `AdminLayout`.
5. Thêm item/group vào `AdminSidebar` nếu page là entry point.
6. Có loading, empty, error, permission và mutation state.
7. Dùng icon, token màu và spacing theo admin hiện tại.

Ví dụ cấu trúc tối thiểu:

```text
src/pages/admin/business/bookings/BookingsPage.jsx
src/components/admin/business/bookings/BookingFilterBar.jsx
src/components/admin/business/bookings/BookingTable.jsx
src/components/admin/business/bookings/BookingStatusBadge.jsx
src/api/AdminBookingApi.js
```

## 4. Style system

### 4.1 Màu sắc

Giữ token đang dùng ở mobile và web:

| Token | Giá trị | Sử dụng |
| --- | --- | --- |
| `primary` / `navy` | `#2F416D` | Topbar, tiêu đề quan trọng, action chính |
| `teal` | `#587C8D` | Text phụ, icon, secondary action |
| `sky` | `#CBD9E6` | Border, nền tab/filter, vùng phụ trợ |
| `cream` / `beige` | `#F5EFEB` | Nền vùng nội dung, section nhẹ |
| `background` | `#F8FAFC` | Nền app và loading state |
| `text` | `#172033` | Nội dung chính |
| `text-secondary` | `#64748B` | Mô tả, metadata |
| `border` | `#E2E8F0` | Divider, border control |
| `success` | `#059669` | Active, approved, healthy |
| `danger` | `#DC2626` | Rejected, banned, error |

Các màu trạng thái bổ sung:

- Warning: amber.
- Info: blue/sky.
- Critical: rose/red.
- Không dùng màu chỉ để trang trí; mọi màu phải biểu đạt trạng thái hoặc cấp độ hành động.

### 4.2 Typography và control

- Tiếp tục dùng utility class Tailwind đang có và font sans hiện tại.
- Tiêu đề trang: đậm, rõ, không dùng kích thước quá lớn trong màn hình quản trị.
- Metadata và helper text nhỏ hơn nội dung chính, tương phản đủ để đọc.
- Border radius chủ yếu `rounded-lg` hoặc `rounded-xl`, không dùng card bo tròn quá mức.
- Button có icon Lucide phù hợp; icon-only button phải có `aria-label`/tooltip.
- Bảng và form ưu tiên mật độ thông tin cao, khoảng cách ổn định.
- Không dùng text viết hoa toàn bộ cho nội dung dài; chỉ dùng cho badge hoặc label ngắn.

## 5. Điều hướng và route đề xuất

### 5.1 Dashboard

```text
/admin
```

Màn hình cần có:

- KPI người dùng, nhà cung cấp, booking, doanh thu, khiếu nại mở.
- Biểu đồ doanh thu và số booking theo thời gian.
- Pending actions: hồ sơ chờ duyệt, refund chờ xử lý, complaint khẩn cấp.
- Trending services và top providers.
- System health summary.
- Link nhanh tới danh sách cần xử lý.

Web hiện đã có `DashboardManagement` và các dashboard component. Cần tiếp tục nối dữ liệu thật và làm cho refresh/action hoạt động thật.

### 5.2 Nghiệp vụ

#### Người dùng và nhà cung cấp

```text
/admin/business/users
/admin/business/users/:userId
/admin/business/providers
/admin/business/providers/:providerId
/admin/business/providers/:providerId/categories/:categoryId
/admin/business/providers/:providerId/services/:serviceId
/admin/business/providers/:providerId/staff
```

Yêu cầu:

- Tìm theo mã, tên, email, số điện thoại.
- Lọc role, loại provider, trạng thái, tỉnh/thành, phường/xã.
- Xem hồ sơ, trạng thái tài khoản, hoạt động, booking, đánh giá và lịch sử thay đổi.
- Khóa/tạm khóa/mở khóa tài khoản với lý do.
- Provider detail có tab thông tin, danh mục, dịch vụ, nhân sự, booking, đánh giá và lịch sử vi phạm.
- Hiển thị rõ provider cá nhân và provider tổ chức.

Web hiện có `UserManagement`, `ProvidersPage`, `ProviderDetailPage`, `ProviderCategoryServicesPage` và `ProviderServiceDetailPage`. Cần bỏ fallback mock và hoàn thiện các action/detail còn thiếu.

#### Duyệt hồ sơ đối tác

```text
/admin/business/provider-approvals
/admin/business/provider-approvals/:requestId
```

Yêu cầu:

- Tab: chờ xét duyệt, đã phê duyệt, đã từ chối.
- Xem thông tin cá nhân/tổ chức, CCCD, giấy phép kinh doanh, mã số thuế, chứng chỉ và kinh nghiệm.
- Preview tài liệu và ảnh trong modal có zoom.
- Approve hoặc reject; reject bắt buộc nhập lý do.
- Ghi nhận người duyệt và thời gian duyệt.

Web hiện có `ProviderApproval`; cần bổ sung filter, preview tài liệu tốt hơn và trạng thái loading/action đồng nhất.

#### Dịch vụ và danh mục

```text
/admin/business/services
/admin/business/services/:categoryId
/admin/business/services/:categoryId/:serviceId
```

Yêu cầu:

- Quản lý danh mục dịch vụ.
- Xem provider theo danh mục.
- Xem dịch vụ, giá, thời lượng, rating, số booking và trạng thái hiển thị.
- Bật/tắt hoặc ẩn dịch vụ với confirm.

Web hiện có `ServiceCategoryManagement`; cần chuẩn hóa thành module danh mục/dịch vụ có route detail rõ ràng.

#### Booking, thanh toán và hoàn tiền

```text
/admin/business/bookings
/admin/business/bookings/:bookingId
/admin/business/payments
/admin/business/payments/:paymentId
/admin/business/refunds
/admin/business/refunds/:refundId
/admin/business/reconciliation
/admin/business/reconciliation/:reconciliationId
/admin/business/payment-webhooks
/admin/business/payment-webhooks/:webhookId
```

Yêu cầu:

- Tìm kiếm theo booking, user, provider, payment reference.
- Lọc status, phương thức thanh toán, khoảng thời gian, giá trị.
- Booking detail có timeline và trạng thái hai phía khách hàng/provider.
- Payment detail có request, response, webhook và retry history.
- Refund detail có lý do, bằng chứng, người phê duyệt và lịch sử.
- Reconciliation có tổng tiền, lệch tiền, trạng thái đối soát và export.

Web hiện có `PaymentRefundManagement`; các màn hình booking/payment/reconciliation/webhook cần được bổ sung theo nhóm này.

#### Đánh giá, khiếu nại và báo cáo

```text
/admin/business/reviews
/admin/business/reviews/:reviewId
/admin/business/complaints
/admin/business/complaints/:complaintId
/admin/business/reports
/admin/business/reports/:reportId
```

Yêu cầu:

- Review: rating, nội dung, ảnh, user, provider, booking và trạng thái moderation.
- Complaint: tab chờ xử lý, đang xử lý, đã giải quyết, đã từ chối.
- Complaint detail: bằng chứng, phản hồi khách/provider, quyết định admin, penalty và audit timeline.
- Báo cáo: loại báo cáo, đối tượng, mức độ, trạng thái và người xử lý.
- Quyết định complaint bắt buộc có ghi chú; penalty phải hiển thị rõ hậu quả.

Web hiện có `ComplaintManagement`; cần tách detail/action thành module dễ kiểm thử và thêm route review/report.

#### Chat và moderation

```text
/admin/business/chat/rooms
/admin/business/chat/rooms/:roomId
/admin/business/chat/messages
/admin/business/chat/reports
/admin/business/chat/restrictions
/admin/business/moderation
/admin/business/moderation/:itemId
```

Yêu cầu:

- Danh sách room, người tham gia, tin nhắn gần nhất, trạng thái room.
- Xem lịch sử chat và chi tiết message.
- Xử lý report message/room.
- Quản lý hạn chế chat và thời hạn hạn chế.
- Kiểm duyệt nội dung text/image, trạng thái AI, quyết định admin và lý do.

Web hiện có `ModerationTest`; cần thay bằng màn hình moderation chính thức và thêm các module chat.

### 5.3 Giám sát hệ thống

```text
/admin/monitoring
/admin/monitoring/api-gateway
/admin/monitoring/api-gateway/routes
/admin/monitoring/api-gateway/traffic
/admin/monitoring/api-gateway/quality
/admin/monitoring/api-gateway/security
/admin/monitoring/microservices
/admin/monitoring/microservices/:serviceName
/admin/monitoring/dependencies
/admin/monitoring/topology
/admin/monitoring/network
/admin/monitoring/database
/admin/monitoring/redis
/admin/monitoring/tracing
/admin/monitoring/security-center
```

Mỗi module cần có:

- Bộ lọc thời gian và refresh interval.
- Trạng thái healthy/degraded/down rõ ràng.
- Tổng quan trước, dữ liệu chi tiết sau.
- Drill-down từ metric sang service/route/event cụ thể.
- Export log hoặc dữ liệu khi phù hợp.
- Không hiển thị secret, token hoặc dữ liệu nhạy cảm trong log.

Các màn hình mobile tương ứng gồm API traffic, API quality, gateway route/protection/security event, microservices, dependency, topology, network, database performance/slow query/table, Redis, tracing và security event.

### 5.4 Cảnh báo

```text
/admin/alerts
/admin/alerts/:alertId
```

Yêu cầu:

- Badge số cảnh báo chưa xử lý trên sidebar/topbar.
- Tab hoặc filter theo critical/high/medium/low.
- Lọc theo nguồn: business, payment, security, infrastructure.
- Mark as read, acknowledge, assign, resolve và xem timeline.
- Link từ alert đến đúng entity hoặc màn hình monitoring liên quan.

### 5.5 Thêm và cấu hình

```text
/admin/more/profile
/admin/more/audit-log
/admin/more/audit-log/:logId
/admin/more/login-activity
/admin/more/login-activity/:activityId
/admin/more/system-notifications
/admin/more/system-notifications/new
/admin/more/system-notifications/:notificationId
/admin/more/business-config
/admin/more/business-config/booking
/admin/more/business-config/payment
/admin/more/business-config/refund
/admin/more/business-config/platform-fee
/admin/more/business-config/reputation
/admin/more/ai-moderation-config
/admin/more/maintenance
/admin/more/config-history
/admin/more/data-export
/admin/more/help
/admin/more/about
```

Yêu cầu:

- Profile và edit profile.
- Audit log có actor, action, resource, IP, thời gian, before/after summary.
- Login activity có thiết bị, IP, location, kết quả và revoke session.
- System notification có draft, publish, schedule, audience và history.
- Business config có version, effective time, người sửa và rollback.
- AI moderation config có text/image threshold, enable/disable và test preview.
- Maintenance có schedule, message, scope, history và emergency state.
- Data export có loại dữ liệu, khoảng thời gian, trạng thái job và link tải có thời hạn.

## 6. Cấu trúc file đề xuất

Giữ lại các file đang hoạt động và mở rộng theo module sau:

```text
frontend/ocean-ui/src/
├── api/
│   ├── AdminAlertApi.js
│   ├── AdminAuditApi.js
│   ├── AdminBookingApi.js
│   ├── AdminChatApi.js
│   ├── AdminConfigApi.js
│   ├── AdminMonitoringApi.js
│   ├── AdminPaymentApi.js
│   ├── AdminReportApi.js
│   ├── AdminUserApi.js
│   └── AdminProviderApi.js
├── components/admin/
│   ├── common/
│   │   ├── AdminConfirmDialog.jsx
│   │   ├── AdminDataTable.jsx
│   │   ├── AdminDateRangeFilter.jsx
│   │   ├── AdminDetailPanel.jsx
│   │   ├── AdminEmptyState.jsx
│   │   ├── AdminErrorState.jsx
│   │   ├── AdminFilterBar.jsx
│   │   ├── AdminMetricCard.jsx
│   │   ├── AdminPagination.jsx
│   │   ├── AdminSkeleton.jsx
│   │   ├── AdminStatusBadge.jsx
│   │   └── AdminToast.jsx
│   ├── layout/
│   │   ├── AdminAccountMenu.jsx
│   │   ├── AdminBreadcrumb.jsx
│   │   ├── AdminNotificationBell.jsx
│   │   ├── AdminPageHeader.jsx
│   │   ├── AdminSidebar.jsx
│   │   ├── AdminSidebarGroup.jsx
│   │   ├── AdminSidebarItem.jsx
│   │   └── AdminTopbar.jsx
│   ├── dashboard/
│   ├── business/
│   │   ├── alerts/
│   │   ├── bookings/
│   │   ├── chat/
│   │   ├── complaints/
│   │   ├── moderation/
│   │   ├── payments/
│   │   ├── reports/
│   │   ├── reviews/
│   │   ├── services/
│   │   ├── users/
│   │   └── providers/
│   ├── monitoring/
│   │   ├── api-gateway/
│   │   ├── database/
│   │   ├── dependencies/
│   │   ├── microservices/
│   │   ├── network/
│   │   ├── redis/
│   │   ├── security-center/
│   │   ├── topology/
│   │   └── tracing/
│   └── settings/
│       ├── audit-log/
│       ├── business-config/
│       ├── data-export/
│       ├── maintenance/
│       ├── notifications/
│       └── profile/
├── layouts/
│   └── AdminLayout.jsx
├── pages/admin/
│   ├── dashboard/DashboardManagement.jsx
│   ├── alerts/AlertsPage.jsx
│   ├── business/
│   │   ├── bookings/BookingsPage.jsx
│   │   ├── chat/
│   │   ├── complaints/ComplaintsPage.jsx
│   │   ├── moderation/ModerationPage.jsx
│   │   ├── payments/
│   │   ├── reports/
│   │   ├── reviews/
│   │   ├── services/
│   │   ├── users/UserManagement.jsx
│   │   └── providers/
│   ├── monitoring/MonitoringPage.jsx
│   └── more/
│       ├── AuditLogPage.jsx
│       ├── BusinessConfigPage.jsx
│       ├── DataExportPage.jsx
│       ├── MaintenancePage.jsx
│       ├── NotificationsPage.jsx
│       └── ProfilePage.jsx
└── routes/
    └── AppRouter.jsx
```

## 7. Mapping file hiện có

| Hiện có | Vai trò | Hướng xử lý |
| --- | --- | --- |
| `layouts/AdminLayout.jsx` | Shell desktop | Giữ, thêm responsive drawer và route permission |
| `components/admin/layout/AdminTopbar.jsx` | Topbar | Giữ, nối global search và notification thật |
| `components/admin/layout/AdminSidebar.jsx` | Sidebar | Mở rộng menu theo 5 nhóm mobile |
| `pages/admin/dashboard/DashboardManagement.jsx` | Dashboard | Giữ layout, nối API và refresh thật |
| `pages/admin/UserManagement.jsx` | User/provider legacy | Chuyển dần sang `business/users` và `business/providers` |
| `pages/admin/business/providers/*` | Provider module mới | Giữ, bỏ mock và chuẩn hóa detail/action |
| `pages/admin/ProviderApproval.jsx` | Duyệt provider | Chuyển vào `business/provider-approvals` |
| `pages/admin/ComplaintManagement.jsx` | Khiếu nại | Chuyển vào `business/complaints`, tách detail/action |
| `pages/admin/PaymentRefundManagement.jsx` | Refund | Chuyển vào `business/payments/refunds` |
| `pages/admin/ServiceCategoryManagement.jsx` | Danh mục dịch vụ | Chuyển vào `business/services` |
| `pages/admin/ModerationTest.jsx` | Prototype moderation | Thay bằng `business/moderation/ModerationPage.jsx` |

## 8. Trạng thái dữ liệu và UX bắt buộc

Mỗi page/list/detail phải có các trạng thái:

- Initial loading bằng skeleton.
- Empty state có nguyên nhân và action phù hợp.
- API error có retry.
- Permission denied có thông báo rõ ràng.
- Mutation pending khóa đúng button, không khóa toàn trang nếu không cần.
- Success/error toast sau mutation.
- Confirm trước các hành động ban, reject, refund, delete, publish, maintenance và config change.
- Refresh không làm mất filter nếu người dùng chưa yêu cầu reset.
- Deep link mở đúng detail bằng URL.
- Back navigation quay về danh sách và giữ query/filter khi phù hợp.

## 9. Bảo mật và dữ liệu

- Không hard-code `localhost` trong component; dùng một API client và biến môi trường.
- Token phải được xử lý qua cơ chế auth hiện tại, không lặp logic ở từng page.
- Kiểm tra quyền ở cả route guard và backend.
- Escape nội dung chat/report trước khi render.
- Che một phần email, số điện thoại, IP hoặc token khi người xem không cần toàn bộ dữ liệu.
- Audit mọi thao tác approve, reject, ban, refund, config, maintenance và export.
- Link tải export phải có thời hạn và không lộ đường dẫn storage nội bộ.

## 10. Thứ tự triển khai

### P0 - Nền tảng và parity nghiệp vụ

1. Chuẩn hóa `AdminLayout`, responsive sidebar, route guard và design token.
2. Hoàn thiện dashboard bằng API thật.
3. Hoàn thiện users/providers/provider detail.
4. Hoàn thiện provider approval.
5. Hoàn thiện booking, payment và refund.
6. Hoàn thiện complaint detail và decision flow.

### P1 - Kiểm duyệt và cảnh báo

1. Reviews và reports.
2. Chat rooms, messages, reports và restrictions.
3. Moderation text/image.
4. Alerts list/detail và notification badge.

### P2 - Monitoring

1. API gateway và traffic.
2. Microservices, dependency và topology.
3. Database, Redis, network và tracing.
4. Security center.

### P3 - Cấu hình và vận hành

1. Audit log, login activity và config history.
2. Business config, AI moderation config.
3. Maintenance, system notifications và data export.
4. Help, about và profile.

## 11. Tiêu chí hoàn thành

- Tất cả nhóm chức năng của admin mobile có entry point trên web.
- Mỗi route quan trọng có loading, empty, error, permission và success state.
- Không còn mock data hoặc fallback `localhost` trong luồng production.
- Các thao tác nhạy cảm có confirm, lý do và audit.
- Sidebar, topbar, bảng, badge, modal và form dùng cùng token/style.
- Layout không bị tràn ở desktop, tablet và mobile.
- Các route detail có thể mở trực tiếp bằng URL và quay lại danh sách đúng trạng thái.
- Build/lint frontend chạy thành công; các luồng P0 có test hoặc checklist kiểm thử thủ công.
