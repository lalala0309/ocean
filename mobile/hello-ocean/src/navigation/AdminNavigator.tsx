import {
    createNativeStackNavigator,
} from "@react-navigation/native-stack";
import AdminGatewaySecurityScreen from "../screens/admin/monitoring/gateway-security/AdminGatewaySecurityScreen";

import AdminAlertDetailScreen from "../screens/admin/alerts/AdminAlertDetailScreen";
import AdminBookingDetailScreen from "../screens/admin/bookings/AdminBookingDetailScreen";
import AdminBookingsScreen from "../screens/admin/bookings/AdminBookingsScreen";
import AdminBusinessRegistrationDetailScreen from "../screens/admin/business-registration/AdminBusinessRegistrationDetailScreen";
import AdminBusinessRegistrationsScreen from "../screens/admin/business-registration/AdminBusinessRegistrationsScreen";
import AdminBusinessReportsScreen from "../screens/admin/business-reports/AdminBusinessReportsScreen";
import AdminChatHistoryScreen from "../screens/admin/chat-room-management/AdminChatHistoryScreen";
import AdminChatMessageDetailScreen from "../screens/admin/chat-room-management/AdminChatMessageDetailScreen";
import AdminChatMessageManagementScreen from "../screens/admin/chat-room-management/AdminChatMessageManagementScreen";
import AdminChatReportDetailScreen from "../screens/admin/chat-room-management/AdminChatReportDetailScreen";
import AdminChatReportsScreen from "../screens/admin/chat-room-management/AdminChatReportsScreen";
import AdminChatRestrictionDetailScreen from "../screens/admin/chat-room-management/AdminChatRestrictionDetailScreen";
import AdminChatRestrictionsScreen from "../screens/admin/chat-room-management/AdminChatRestrictionsScreen";
import AdminChatRoomDetailScreen from "../screens/admin/chat-room-management/AdminChatRoomDetailScreen";
import AdminChatRoomManagementScreen from "../screens/admin/chat-room-management/AdminChatRoomManagementScreen";
import AdminChatRoomsScreen from "../screens/admin/chat-room-management/AdminChatRoomsScreen";
import AdminComplaintDetailScreen from "../screens/admin/complaints/AdminComplaintDetailScreen";
import AdminComplaintsScreen from "../screens/admin/complaints/AdminComplaintsScreen";
import AdminDataExportScreen from "../screens/admin/data-export/AdminDataExportScreen";
import AdminModerationDetailScreen from "../screens/admin/moderation/AdminModerationDetailScreen";
import AdminModerationScreen from "../screens/admin/moderation/AdminModerationScreen";
import AdminDatabaseInstanceDetailScreen from "../screens/admin/monitoring/database/AdminDatabaseInstanceDetailScreen";
import AdminDatabasePerformanceScreen from "../screens/admin/monitoring/database/AdminDatabasePerformanceScreen";
import AdminDatabaseSlowQueryDetailScreen from "../screens/admin/monitoring/database/AdminDatabaseSlowQueryDetailScreen";
import AdminDatabaseTableDetailScreen from "../screens/admin/monitoring/database/AdminDatabaseTableDetailScreen";
import AdminDependencyBusinessImpactDetailScreen from "../screens/admin/monitoring/dependency/AdminDependencyBusinessImpactDetailScreen";
import AdminServiceDependencyAnalysisDetailScreen from "../screens/admin/monitoring/dependency/AdminServiceDependencyAnalysisDetailScreen";
import AdminServiceDependencyAnalysisScreen from "../screens/admin/monitoring/dependency/AdminServiceDependencyAnalysisScreen";
import AdminGatewaySecurityEventDetailScreen from "../screens/admin/monitoring/gateway-security/AdminGatewaySecurityEventDetailScreen";
import AdminApiGatewayScreen from "../screens/admin/monitoring/gateway/AdminApiGatewayScreen";
import AdminApiQualityScreen from "../screens/admin/monitoring/gateway/AdminApiQualityScreen";
import AdminApiTrafficScreen from "../screens/admin/monitoring/gateway/AdminApiTrafficScreen";
import AdminGatewayProtectionRuleDetailScreen from "../screens/admin/monitoring/gateway/AdminGatewayProtectionRuleDetailScreen";
import AdminGatewayProtectionRuleFormScreen from "../screens/admin/monitoring/gateway/AdminGatewayProtectionRuleFormScreen";
import AdminGatewayProtectionScreen from "../screens/admin/monitoring/gateway/AdminGatewayProtectionScreen";
import AdminGatewayRouteDetailScreen from "../screens/admin/monitoring/gateway/AdminGatewayRouteDetailScreen";
import AdminGatewayRoutesScreen from "../screens/admin/monitoring/gateway/AdminGatewayRoutesScreen";
import AdminMicroservicesScreen from "../screens/admin/monitoring/microservices/AdminMicroservicesScreen";
import AdminServiceDependencyDetailScreen from "../screens/admin/monitoring/microservices/AdminServiceDependencyDetailScreen";
import AdminServiceHealthScreen from "../screens/admin/monitoring/microservices/AdminServiceHealthScreen";
import AdminServiceLogsScreen from "../screens/admin/monitoring/microservices/AdminServiceLogsScreen";
import AdminServiceRuntimeConfigScreen from "../screens/admin/monitoring/microservices/AdminServiceRuntimeConfigScreen";
import AdminNetworkConnectionDetailScreen from "../screens/admin/monitoring/network/AdminNetworkConnectionDetailScreen";
import AdminNetworkIssueDetailScreen from "../screens/admin/monitoring/network/AdminNetworkIssueDetailScreen";
import AdminNetworkMonitoringScreen from "../screens/admin/monitoring/network/AdminNetworkMonitoringScreen";
import AdminNetworkNodeDetailScreen from "../screens/admin/monitoring/network/AdminNetworkNodeDetailScreen";
import AdminRedisDashboardScreen from "../screens/admin/monitoring/redis/AdminRedisDashboardScreen";
import AdminRedisNamespaceDetailScreen from "../screens/admin/monitoring/redis/AdminRedisNamespaceDetailScreen";
import AdminRedisPubSubDetailScreen from "../screens/admin/monitoring/redis/AdminRedisPubSubDetailScreen";
import AdminRedisSlowLogDetailScreen from "../screens/admin/monitoring/redis/AdminRedisSlowLogDetailScreen";
import AdminSecurityCenterScreen from "../screens/admin/monitoring/security-center/AdminSecurityCenterScreen";
import AdminSecurityEventDetailScreen from "../screens/admin/monitoring/security-center/AdminSecurityEventDetailScreen";
import AdminTopologyConnectionDetailScreen from "../screens/admin/monitoring/topology/AdminTopologyConnectionDetailScreen";
import AdminTopologyNodeDetailScreen from "../screens/admin/monitoring/topology/AdminTopologyNodeDetailScreen";
import AdminTopologyScreen from "../screens/admin/monitoring/topology/AdminTopologyScreen";
import AdminTraceDetailScreen from "../screens/admin/monitoring/tracing/AdminTraceDetailScreen";
import AdminTracingScreen from "../screens/admin/monitoring/tracing/AdminTracingScreen";
import AdminApiTrafficAnalyticsScreen from "../screens/admin/monitoring/traffic/AdminApiTrafficAnalyticsScreen";
import AdminApiTrafficAnomalyDetailScreen from "../screens/admin/monitoring/traffic/AdminApiTrafficAnomalyDetailScreen";
import AdminApiTrafficDetailScreen from "../screens/admin/monitoring/traffic/AdminApiTrafficDetailScreen";
import AdminAboutOceanScreen from "../screens/admin/more/about/AdminAboutOceanScreen";
import AdminAiImageModerationConfigScreen from "../screens/admin/more/ai-moderation-config/AdminAiImageModerationConfigScreen";
import AdminAiModerationConfigScreen from "../screens/admin/more/ai-moderation-config/AdminAiModerationConfigScreen";
import AdminAiTextModerationConfigScreen from "../screens/admin/more/ai-moderation-config/AdminAiTextModerationConfigScreen";
import AdminAuditLogDetailScreen from "../screens/admin/more/audit-log/AdminAuditLogDetailScreen";
import AdminAuditLogScreen from "../screens/admin/more/audit-log/AdminAuditLogScreen";
import AdminBookingConfigScreen from "../screens/admin/more/business-config/AdminBookingConfigScreen";
import AdminBusinessConfigScreen from "../screens/admin/more/business-config/AdminBusinessConfigScreen";
import AdminPaymentConfigScreen from "../screens/admin/more/business-config/AdminPaymentConfigScreen";
import AdminPlatformFeeConfigScreen from "../screens/admin/more/business-config/AdminPlatformFeeConfigScreen";
import AdminRefundConfigScreen from "../screens/admin/more/business-config/AdminRefundConfigScreen";
import AdminReputationConfigScreen from "../screens/admin/more/business-config/reputation/AdminReputationConfigScreen";
import AdminReputationRuleFormScreen from "../screens/admin/more/business-config/reputation/AdminReputationRuleFormScreen";
import AdminConfigHistoryDetailScreen from "../screens/admin/more/config-history/AdminConfigHistoryDetailScreen";
import AdminConfigHistoryScreen from "../screens/admin/more/config-history/AdminConfigHistoryScreen";
import AdminHelpDetailScreen from "../screens/admin/more/help/AdminHelpDetailScreen";
import AdminHelpScreen from "../screens/admin/more/help/AdminHelpScreen";
import AdminLoginActivityDetailScreen from "../screens/admin/more/login-activity/AdminLoginActivityDetailScreen";
import AdminLoginActivityScreen from "../screens/admin/more/login-activity/AdminLoginActivityScreen";
import AdminMaintenanceFormScreen from "../screens/admin/more/maintenance/AdminMaintenanceFormScreen";
import AdminMaintenanceHistoryScreen from "../screens/admin/more/maintenance/AdminMaintenanceHistoryScreen";
import AdminMaintenanceScreen from "../screens/admin/more/maintenance/AdminMaintenanceScreen";
import AdminProfileEditScreen from "../screens/admin/more/profile/AdminProfileEditScreen";
import AdminProfileScreen from "../screens/admin/more/profile/AdminProfileScreen";
import AdminSystemNotificationDetailScreen from "../screens/admin/more/system-notifications/AdminSystemNotificationDetailScreen";
import AdminSystemNotificationFormScreen from "../screens/admin/more/system-notifications/AdminSystemNotificationFormScreen";
import AdminSystemNotificationsScreen from "../screens/admin/more/system-notifications/AdminSystemNotificationsScreen";
import AdminPaymentDetailScreen from "../screens/admin/payments/AdminPaymentDetailScreen";
import AdminPaymentsScreen from "../screens/admin/payments/AdminPaymentsScreen";
import AdminPaymentWebhookDetailScreen from "../screens/admin/payments/AdminPaymentWebhookDetailScreen";
import AdminPaymentWebhooksScreen from "../screens/admin/payments/AdminPaymentWebhooksScreen";
import AdminReconciliationDetailScreen from "../screens/admin/payments/AdminReconciliationDetailScreen";
import AdminReconciliationScreen from "../screens/admin/payments/AdminReconciliationScreen";
import AdminRefundDetailScreen from "../screens/admin/payments/AdminRefundDetailScreen";
import AdminRefundsScreen from "../screens/admin/payments/AdminRefundsScreen";
import AdminProviderCategoryServicesScreen from "../screens/admin/providers/AdminProviderCategoryServicesScreen";
import AdminProviderDetailScreen from "../screens/admin/providers/AdminProviderDetailScreen";
import AdminProviderServiceDetailScreen from "../screens/admin/providers/AdminProviderServiceDetailScreen";
import AdminProvidersScreen from "../screens/admin/providers/AdminProvidersScreen";
import AdminReviewDetailScreen from "../screens/admin/reviews/AdminReviewDetailScreen";
import AdminReviewsScreen from "../screens/admin/reviews/AdminReviewsScreen";
import AdminServiceCategoriesScreen from "../screens/admin/services/AdminServiceCategoriesScreen";
import AdminServiceCategoryProvidersScreen from "../screens/admin/services/AdminServiceCategoryProvidersScreen";
import AdminUserDetailScreen from "../screens/admin/users/AdminUserDetailScreen";
import AdminUsersScreen from "../screens/admin/users/AdminUsersScreen";
import AdminBottomTabs from "./AdminBottomTabs";
import type {
    AdminStackParamList,
} from "./types";

const Stack =
    createNativeStackNavigator<AdminStackParamList>();

export default function AdminNavigator() {
    console.log(
        "=== ADMIN NAVIGATOR MỚI ĐÃ LOAD ===",
    );

    console.log(
        "CHECK SCREENS:",
        {
            AdminBottomTabs:
                typeof AdminBottomTabs,

            AdminBusinessReportsScreen:
                typeof AdminBusinessReportsScreen,

            AdminDataExportScreen:
                typeof AdminDataExportScreen,

            AdminComplaintsScreen:
                typeof AdminComplaintsScreen,

            AdminComplaintDetailScreen:
                typeof AdminComplaintDetailScreen,
        },
    );
    const SCREEN_CHECK = {
        AdminBottomTabs,

        AdminUsersScreen,
        AdminUserDetailScreen,

        AdminBusinessRegistrationsScreen,
        AdminBusinessRegistrationDetailScreen,

        AdminProvidersScreen,
        AdminProviderDetailScreen,
        AdminProviderCategoryServicesScreen,
        AdminProviderServiceDetailScreen,

        AdminBookingsScreen,
        AdminBookingDetailScreen,

        AdminPaymentsScreen,
        AdminPaymentDetailScreen,

        AdminPaymentWebhooksScreen,
        AdminPaymentWebhookDetailScreen,

        AdminRefundsScreen,
        AdminRefundDetailScreen,

        AdminReconciliationScreen,
        AdminReconciliationDetailScreen,

        AdminServiceCategoriesScreen,
        AdminServiceCategoryProvidersScreen,

        AdminModerationScreen,
        AdminModerationDetailScreen,

        AdminChatRoomManagementScreen,
        AdminChatRoomsScreen,
        AdminChatRoomDetailScreen,

        AdminChatMessageManagementScreen,
        AdminChatMessageDetailScreen,

        AdminChatReportsScreen,
        AdminChatReportDetailScreen,

        AdminChatRestrictionsScreen,
        AdminChatRestrictionDetailScreen,

        AdminChatHistoryScreen,

        AdminReviewsScreen,
        AdminReviewDetailScreen,

        AdminComplaintsScreen,
        AdminComplaintDetailScreen,

        AdminBusinessReportsScreen,

        AdminDataExportScreen,
    };

    Object.entries(
        SCREEN_CHECK,
    ).forEach(
        ([name, component]) => {
            console.log(
                "SCREEN:",
                name,
                "=>",
                typeof component,
            );
        },
    );
    return (
        <Stack.Navigator
            initialRouteName="AdminTabs"
            screenOptions={{
                headerShown: false,
                animation:
                    "slide_from_right",
                contentStyle: {
                    backgroundColor:
                        "#F8FAFC",
                },
            }}
        >
            <Stack.Screen
                name="AdminTabs"
                component={
                    AdminBottomTabs
                }
            />

            {/* Người dùng */}
            <Stack.Screen
                name="AdminUsers"
                component={
                    AdminUsersScreen
                }
            />

            <Stack.Screen
                name="AdminUserDetail"
                component={
                    AdminUserDetailScreen
                }
            />

            {/* Hồ sơ đăng ký */}
            <Stack.Screen
                name="AdminBusinessRegistrations"
                component={
                    AdminBusinessRegistrationsScreen
                }
            />

            <Stack.Screen
                name="AdminBusinessRegistrationDetail"
                component={
                    AdminBusinessRegistrationDetailScreen
                }
            />

            {/* Nhà cung cấp */}
            <Stack.Screen
                name="AdminProviders"
                component={
                    AdminProvidersScreen
                }
            />

            <Stack.Screen
                name="AdminProviderDetail"
                component={
                    AdminProviderDetailScreen
                }
            />

            <Stack.Screen
                name="AdminProviderCategoryServices"
                component={
                    AdminProviderCategoryServicesScreen
                }
            />

            <Stack.Screen
                name="AdminProviderServiceDetail"
                component={
                    AdminProviderServiceDetailScreen
                }
            />

            {/* Booking */}
            <Stack.Screen
                name="AdminBookings"
                component={
                    AdminBookingsScreen
                }
            />

            <Stack.Screen
                name="AdminBookingDetail"
                component={
                    AdminBookingDetailScreen
                }
            />

            {/* Thanh toán */}
            <Stack.Screen
                name="AdminPayments"
                component={
                    AdminPaymentsScreen
                }
            />

            <Stack.Screen
                name="AdminPaymentDetail"
                component={
                    AdminPaymentDetailScreen
                }
            />

            <Stack.Screen
                name="AdminPaymentWebhooks"
                component={
                    AdminPaymentWebhooksScreen
                }
            />

            <Stack.Screen
                name="AdminPaymentWebhookDetail"
                component={
                    AdminPaymentWebhookDetailScreen
                }
            />

            <Stack.Screen
                name="AdminRefunds"
                component={
                    AdminRefundsScreen
                }
            />

            <Stack.Screen
                name="AdminRefundDetail"
                component={
                    AdminRefundDetailScreen
                }
            />

            <Stack.Screen
                name="AdminReconciliation"
                component={
                    AdminReconciliationScreen
                }
            />

            <Stack.Screen
                name="AdminReconciliationDetail"
                component={
                    AdminReconciliationDetailScreen
                }
            />

            <Stack.Screen
                name="AdminServiceCategories"
                component={
                    AdminServiceCategoriesScreen
                }
            />

            <Stack.Screen
                name="AdminServiceCategoryProviders"
                component={
                    AdminServiceCategoryProvidersScreen
                }
            />

            <Stack.Screen
                name="AdminModeration"
                component={
                    AdminModerationScreen
                }
            />

            <Stack.Screen
                name="AdminModerationDetail"
                component={
                    AdminModerationDetailScreen
                }
            />

            <Stack.Screen
                name="AdminChatRoomManagement"
                component={
                    AdminChatRoomManagementScreen
                }
            />

            <Stack.Screen
                name="AdminChatRooms"
                component={AdminChatRoomsScreen}
            />

            <Stack.Screen
                name="AdminChatRoomDetail"
                component={
                    AdminChatRoomDetailScreen
                }
            />

            <Stack.Screen
                name="AdminChatMessageManagement"
                component={
                    AdminChatMessageManagementScreen
                }
            />

            <Stack.Screen
                name="AdminChatMessageDetail"
                component={
                    AdminChatMessageDetailScreen
                }
            />

            <Stack.Screen
                name="AdminChatReports"
                component={
                    AdminChatReportsScreen
                }
            />

            <Stack.Screen
                name="AdminChatReportDetail"
                component={
                    AdminChatReportDetailScreen
                }
            />

            <Stack.Screen
                name="AdminChatRestrictions"
                component={
                    AdminChatRestrictionsScreen
                }
            />

            <Stack.Screen
                name="AdminChatRestrictionDetail"
                component={
                    AdminChatRestrictionDetailScreen
                }
            />

            <Stack.Screen
                name="AdminChatHistory"
                component={
                    AdminChatHistoryScreen
                }
            />

            <Stack.Screen
                name="AdminReviews"
                component={
                    AdminReviewsScreen
                }
            />

            <Stack.Screen
                name="AdminReviewDetail"
                component={
                    AdminReviewDetailScreen
                }
            />

            <Stack.Screen
                name="AdminComplaints"
                component={
                    AdminComplaintsScreen
                }
            />

            <Stack.Screen
                name="AdminComplaintDetail"
                component={
                    AdminComplaintDetailScreen
                }
            />

            <Stack.Screen
                name="AdminBusinessReports"
                component={
                    AdminBusinessReportsScreen
                }
            />

            <Stack.Screen
                name="AdminDataExport"
                component={
                    AdminDataExportScreen
                }
            />

            <Stack.Screen
                name="AdminMicroservices"
                component={
                    AdminMicroservicesScreen
                }
            />

            <Stack.Screen
                name="AdminServiceHealth"
                component={
                    AdminServiceHealthScreen
                }
            />

            <Stack.Screen
                name="AdminServiceLogs"
                component={
                    AdminServiceLogsScreen
                }
            />

            <Stack.Screen
                name="AdminServiceRuntimeConfig"
                component={
                    AdminServiceRuntimeConfigScreen
                }
            />

            <Stack.Screen
                name="AdminServiceDependencyDetail"
                component={
                    AdminServiceDependencyDetailScreen
                }
            />

            <Stack.Screen
                name="AdminApiGateway"
                component={
                    AdminApiGatewayScreen
                }
            />

            <Stack.Screen
                name="AdminApiQuality"
                component={
                    AdminApiQualityScreen
                }
            />

            <Stack.Screen
                name="AdminGatewayProtection"
                component={
                    AdminGatewayProtectionScreen
                }
            />

            <Stack.Screen
                name="AdminGatewayProtectionRuleDetail"
                component={
                    AdminGatewayProtectionRuleDetailScreen
                }
            />

            <Stack.Screen
                name="AdminGatewayProtectionRuleForm"
                component={
                    AdminGatewayProtectionRuleFormScreen
                }
            />

            <Stack.Screen
                name="AdminGatewayRoutes"
                component={
                    AdminGatewayRoutesScreen
                }
            />

            <Stack.Screen
                name="AdminGatewayRouteDetail"
                component={
                    AdminGatewayRouteDetailScreen
                }
            />

            <Stack.Screen
                name="AdminApiTrafficAnalytics"
                component={
                    AdminApiTrafficAnalyticsScreen
                }
            />

            <Stack.Screen
                name="AdminApiTraffic"
                component={
                    AdminApiTrafficScreen
                }
            />

            <Stack.Screen
                name="AdminApiTrafficDetail"
                component={
                    AdminApiTrafficDetailScreen
                }
            />

            <Stack.Screen
                name="AdminApiTrafficAnomalyDetail"
                component={
                    AdminApiTrafficAnomalyDetailScreen
                }
            />

            <Stack.Screen
                name="AdminTracing"
                component={
                    AdminTracingScreen
                }
            />

            <Stack.Screen
                name="AdminTraceDetail"
                component={
                    AdminTraceDetailScreen
                }
            />

            <Stack.Screen
                name="AdminTopology"
                component={
                    AdminTopologyScreen
                }
            />

            <Stack.Screen
                name="AdminTopologyNodeDetail"
                component={
                    AdminTopologyNodeDetailScreen
                }
            />

            <Stack.Screen
                name="AdminTopologyConnectionDetail"
                component={
                    AdminTopologyConnectionDetailScreen
                }
            />

            <Stack.Screen
                name="AdminServiceDependencyAnalysis"
                component={
                    AdminServiceDependencyAnalysisScreen
                }
            />

            <Stack.Screen
                name="AdminServiceDependencyAnalysisDetail"
                component={
                    AdminServiceDependencyAnalysisDetailScreen
                }
            />

            <Stack.Screen
                name="AdminDependencyBusinessImpactDetail"
                component={
                    AdminDependencyBusinessImpactDetailScreen
                }
            />

            <Stack.Screen
                name="AdminNetworkMonitoring"
                component={
                    AdminNetworkMonitoringScreen
                }
            />

            <Stack.Screen
                name="AdminNetworkNodeDetail"
                component={
                    AdminNetworkNodeDetailScreen
                }
            />

            <Stack.Screen
                name="AdminNetworkConnectionDetail"
                component={
                    AdminNetworkConnectionDetailScreen
                }
            />

            <Stack.Screen
                name="AdminNetworkIssueDetail"
                component={
                    AdminNetworkIssueDetailScreen
                }
            />

            <Stack.Screen
                name="AdminRedisDashboard"
                component={
                    AdminRedisDashboardScreen
                }
            />

            <Stack.Screen
                name="AdminRedisNamespaceDetail"
                component={
                    AdminRedisNamespaceDetailScreen
                }
            />

            <Stack.Screen
                name="AdminRedisPubSubDetail"
                component={
                    AdminRedisPubSubDetailScreen
                }
            />

            <Stack.Screen
                name="AdminRedisSlowLogDetail"
                component={
                    AdminRedisSlowLogDetailScreen
                }
            />

            <Stack.Screen name="AdminDatabasePerformance" component={AdminDatabasePerformanceScreen} />
            <Stack.Screen name="AdminDatabaseInstanceDetail" component={AdminDatabaseInstanceDetailScreen} />
            <Stack.Screen name="AdminDatabaseSlowQueryDetail" component={AdminDatabaseSlowQueryDetailScreen} />
            <Stack.Screen name="AdminDatabaseTableDetail" component={AdminDatabaseTableDetailScreen} />

            <Stack.Screen name="AdminGatewaySecurity" component={AdminGatewaySecurityScreen} />
            <Stack.Screen name="AdminGatewaySecurityEventDetail" component={AdminGatewaySecurityEventDetailScreen} />

            <Stack.Screen name="AdminSecurityCenter" component={AdminSecurityCenterScreen} />
            <Stack.Screen name="AdminSecurityEventDetail" component={AdminSecurityEventDetailScreen} />

            <Stack.Screen name="AdminAlertDetail" component={AdminAlertDetailScreen} />

            <Stack.Screen name="AdminProfile" component={AdminProfileScreen} />
            <Stack.Screen name="AdminProfileEdit" component={AdminProfileEditScreen} />

            <Stack.Screen name="AdminLoginActivity" component={AdminLoginActivityScreen} />
            <Stack.Screen name="AdminLoginActivityDetail" component={AdminLoginActivityDetailScreen} />

            <Stack.Screen name="AdminSystemNotifications" component={AdminSystemNotificationsScreen} />
            <Stack.Screen name="AdminSystemNotificationDetail" component={AdminSystemNotificationDetailScreen} />
            <Stack.Screen name="AdminSystemNotificationForm" component={AdminSystemNotificationFormScreen} />

            <Stack.Screen name="AdminMaintenance" component={AdminMaintenanceScreen} />
            <Stack.Screen name="AdminMaintenanceForm" component={AdminMaintenanceFormScreen} />
            <Stack.Screen name="AdminMaintenanceHistory" component={AdminMaintenanceHistoryScreen} />

            <Stack.Screen name="AdminAuditLog" component={AdminAuditLogScreen} />
            <Stack.Screen name="AdminAuditLogDetail" component={AdminAuditLogDetailScreen} />

            {/* More - Business Config */}
            <Stack.Screen name="AdminBusinessConfig" component={AdminBusinessConfigScreen} />
            <Stack.Screen name="AdminBookingConfig" component={AdminBookingConfigScreen} />
            <Stack.Screen name="AdminPaymentConfig" component={AdminPaymentConfigScreen} />
            <Stack.Screen name="AdminRefundConfig" component={AdminRefundConfigScreen} />
            <Stack.Screen name="AdminPlatformFeeConfig" component={AdminPlatformFeeConfigScreen} />
            <Stack.Screen name="AdminReputationConfig" component={AdminReputationConfigScreen} />
            <Stack.Screen name="AdminReputationRuleForm" component={AdminReputationRuleFormScreen} />

            <Stack.Screen name="AdminHelp" component={AdminHelpScreen} />
            <Stack.Screen name="AdminHelpDetail" component={AdminHelpDetailScreen} />
            <Stack.Screen name="AdminAboutOcean" component={AdminAboutOceanScreen} />

            <Stack.Screen name="AdminConfigHistory" component={AdminConfigHistoryScreen} />
            <Stack.Screen name="AdminConfigHistoryDetail" component={AdminConfigHistoryDetailScreen} />

            {/* Cấu hình AI Moderation */}
            <Stack.Screen name="AdminAiModerationConfig" component={AdminAiModerationConfigScreen} />
            <Stack.Screen name="AdminAiTextModerationConfig" component={AdminAiTextModerationConfigScreen} />
            <Stack.Screen name="AdminAiImageModerationConfig" component={AdminAiImageModerationConfigScreen} />
        </Stack.Navigator>
    );
}
