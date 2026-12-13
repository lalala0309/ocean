import type {
    NavigatorScreenParams,
} from "@react-navigation/native";

// =====================================================
// PUBLIC
// =====================================================

export type PublicStackParamList = {
    Home: undefined;
    Login: undefined;
    Register: undefined;
    ForgotPassword: undefined;
    Search: undefined;
    ServiceCatalog: undefined;
    ServiceRegistration: undefined;
};

// =====================================================
// ADMIN TABS
// =====================================================

export type AdminTabParamList = {
    AdminDashboard: undefined;
    AdminWork: undefined;
    AdminMonitoring: undefined;
    AdminAlerts: undefined;
    AdminMore: undefined;
};

// =====================================================
// ADMIN STACK
// =====================================================

export type AdminStackParamList = {
    AdminTabs: undefined;

    AdminUsers: undefined;

    AdminUserDetail: {
        userId: number;
    };

    AdminBusinessRegistrations: undefined;

    AdminBusinessRegistrationDetail: {
        requestId: number;
    };

    AdminProviders: undefined;

    AdminProviderDetail: {
        providerId: number;
    };

    AdminBookings: undefined;

    AdminBookingDetail: {
        bookingId: number;
    };

    AdminPayments: undefined;

    AdminPaymentDetail: {
        paymentId: number;
    };

    AdminPaymentWebhooks: undefined;

    AdminPaymentWebhookDetail: {
        webhookEventId: number;
    };

    AdminRefunds: undefined;

    AdminRefundDetail: {
        refundId: number;
    };

    AdminReconciliation: undefined;

    AdminReconciliationDetail: {
        reconciliationId: number;
    };

    AdminServiceCategories: undefined;

    AdminServiceCategoryProviders: {
        categoryId: number;
        categoryName: string;
    };

    AdminModeration: undefined;

    AdminModerationDetail: {
        moderationId: number;
    };

    AdminChatRoomManagement: undefined;

    AdminChatRooms: undefined;

    AdminChatRoomDetail: {
        roomId: string;
    };

    AdminChatMessageManagement: undefined;

    AdminChatMessageDetail: {
        contentId: string;
    };

    AdminChatReports: undefined;

    AdminChatReportDetail: {
        reportId: string;
    };

    AdminChatRestrictions: undefined;

    AdminChatRestrictionDetail: {
        restrictionId: string;
    };

    AdminReviews: undefined;

    AdminReviewDetail: {
        reviewId: string;
    };

    AdminChatHistory: undefined;

    AdminComplaints: undefined;

    AdminComplaintDetail: {
        complaintId: number;
    };

    AdminDataExport: undefined;

    AdminBusinessReports: undefined;

    AdminProviderCategoryServices: {
        providerId: number;
        categoryId: number;
        categoryName: string;
    };

    AdminProviderServiceDetail: {
        providerId: number;
        serviceId: number;
    };

    // =========================
    // MONITORING
    // =========================

    AdminServices: undefined;

    AdminMicroservices: undefined;

    AdminServiceHealth: {
        serviceName?: string;
    };

    AdminServiceLogs: {
        serviceName: string;
    };

    AdminServiceRuntimeConfig: {
        serviceName: string;
    };

    AdminServiceDependencyDetail: {
        serviceName: string;
        dependencyId: string;
    };

    // =========================
    // API GATEWAY
    // =========================

    AdminApiGateway: undefined;

    AdminApiTraffic: undefined;

    AdminApiQuality: undefined;

    AdminGatewayProtection: undefined;

    AdminGatewayProtectionRuleDetail: {
        ruleId: string;
    };

    AdminGatewayProtectionRuleForm: {
        ruleId?: string;
    };

    AdminGatewayRoutes: undefined;

    AdminGatewayRouteDetail: {
        routeId: string;
    };

    // =========================
    // API TRAFFIC ANALYTICS
    // =========================

    AdminApiTrafficAnalytics: undefined;

    AdminApiTrafficDetail: {
        apiId: string;
    };

    AdminApiTrafficAnomalyDetail: {
        anomalyId: string;
    };

    // =========================
    // SECURITY
    // =========================

    AdminSecurityCenter: undefined;

    AdminSecurityEventDetail: {
        eventId: string;
    };

    AdminSystemLogs: undefined;

    // =========================
    // TRACING
    // =========================

    AdminTracing: undefined;

    AdminTraceDetail: {
        traceId: string;
    };

    // =========================
    // TOPOLOGY
    // =========================

    AdminTopology: undefined;

    AdminTopologyNodeDetail: {
        nodeId: string;
    };

    AdminTopologyConnectionDetail: {
        connectionId: string;
    };

    // =========================
    // DEPENDENCY ANALYSIS
    // =========================

    AdminServiceDependencyAnalysis: undefined;

    AdminServiceDependencyAnalysisDetail: {
        dependencyId: string;
    };

    AdminDependencyBusinessImpactDetail: {
        impactId: string;
    };

    // =========================
    // NETWORK MONITORING
    // =========================

    AdminNetworkMonitoring: undefined;

    AdminNetworkNodeDetail: {
        nodeId: string;
    };

    AdminNetworkConnectionDetail: {
        connectionId: string;
    };

    AdminNetworkIssueDetail: {
        issueId: string;
    };

    // =========================
    // REDIS MONITORING
    // =========================

    AdminRedisDashboard: undefined;

    AdminRedisNamespaceDetail: {
        namespaceId: string;
    };

    AdminRedisPubSubDetail: {
        channelId: string;
    };

    AdminRedisSlowLogDetail: {
        slowLogId: string;
    };

    // =========================
    // DATABASE MONITORING
    // =========================

    AdminDatabasePerformance: undefined;

    AdminDatabaseInstanceDetail: {
        databaseId: string;
    };

    AdminDatabaseSlowQueryDetail: {
        queryId: string;
    };

    AdminDatabaseTableDetail: {
        tableId: string;
    };

    // =========================
    // GATEWAY SECURITY
    // =========================

    AdminGatewaySecurity: undefined;

    AdminGatewaySecurityEventDetail: {
        eventId: string;
    };

    // =========================
    // ALERT
    // =========================

    AdminAlertDetail: {
        alertId: string;
    };

    // =========================
    // ADMIN PROFILE
    // =========================

    AdminProfile: undefined;

    AdminProfileEdit: undefined;

    AdminLoginActivity: undefined;

    AdminLoginActivityDetail: {
        activityId: string;
    };

    // =========================
    // SYSTEM NOTIFICATION
    // =========================

    AdminSystemNotifications: undefined;

    AdminSystemNotificationDetail: {
        notificationId: string;
    };

    AdminSystemNotificationForm: {
        notificationId?: string;
    };

    // =========================
    // MAINTENANCE
    // =========================

    AdminMaintenance: undefined;

    AdminMaintenanceForm: {
        immediate?: boolean;
    };

    AdminMaintenanceHistory: undefined;

    // =========================
    // AUDIT LOG
    // =========================

    AdminAuditLog: undefined;

    AdminAuditLogDetail: {
        auditId: string;
    };

    // =========================
    // MORE - BUSINESS CONFIG
    // =========================

    AdminBusinessConfig: undefined;

    AdminBookingConfig: undefined;

    AdminPaymentConfig: undefined;

    AdminRefundConfig: undefined;

    AdminPlatformFeeConfig: undefined;

    AdminReputationConfig: undefined;

    AdminReputationRuleForm: {
        ruleId?: string;
    };

    AdminHelp: undefined;

    AdminHelpDetail: {
        topicId: string;
    };

    AdminAboutOcean: undefined;

    AdminConfigHistory: undefined;

    AdminConfigHistoryDetail: {
        historyId: string;
    };

    // =========================
    // AI MODERATION CONFIG
    // =========================

    AdminAiModerationConfig: undefined;

    AdminAiTextModerationConfig: undefined;

    AdminAiImageModerationConfig: undefined;
};

// =====================================================
// PROVIDER TABS
// =====================================================

export type ProviderTabParamList = {
    ProviderHome: undefined;
    ProviderOrders: undefined;
    ProviderMessages: undefined;
    ProviderProfile: undefined;
};

// =====================================================
// PROVIDER STACK
// =====================================================

export type ProviderStackParamList = {
    ProviderTabs: undefined;

    ProviderServices: undefined;

    ProviderPackages: undefined;

    ProviderRevenue: undefined;

    ProviderEarnings: undefined;

    ProviderWallet: undefined;

    ProviderEmployeeStatistics: undefined;

    ProviderComplaints: undefined;

    ProviderComplaintDetail: {
        complaintId: number;
    };

    ProviderStaff: undefined;

    ProviderOrderDetail: {
        bookingId: number;
    };

    ProviderRouteMap: {
        bookingId: number;
    };

    ProviderTrackStaffMap: {
        bookingId: number;
        staffName?: string;
    };

    ProviderEmployeeTracking: undefined;

    ProviderServiceDetail: {
        serviceId: number;
    };

    ProviderServiceForm: {
        serviceId?: number;
    };

    ProviderServicePackageForm: {
        serviceId: number;
        packageId?: number;
    };

        ProviderServiceDiscounts: {
        serviceId: number;
        serviceName?: string;
    };

    ProviderServiceReviews: {
        serviceId: number;
        serviceName?: string;
        // profileId của provider, dùng khi trả lời đánh giá
        providerId?: number | null;
    };

    ProviderServiceCategories: undefined;

    ProviderProfileForm: undefined;

    ProviderWorkingHours: undefined;

    ProviderStaffManagement: undefined;

    ProviderStaffDetail: {
        employeeId: number;
    };

    ProviderStaffForm: {
        mode: "create" | "edit";
        employeeId?: number;
    };

    ProviderChatDetail: {
        roomId: number;
        roomName: string;
        roomType: string;
        avatarUrl?: string | null;
    };

    ProviderLeaveRequests: undefined;

    ProviderPayroll: undefined;
};

// =====================================================
// STAFF TABS
// =====================================================

export type StaffTabParamList = {
    StaffHome: undefined;
    StaffOrders: undefined;
    StaffMessages: undefined;
    StaffProfile: undefined;
};

// =====================================================
// STAFF STACK
// =====================================================

export type StaffStackParamList = {
    StaffTabs: undefined;

    StaffOrders: undefined;

    StaffOrderDetail: {
        bookingId: number;
    };

    StaffRouteMap: {
        bookingId: number;
    };

    StaffProfileForm: undefined;

    StaffComplaints: undefined;

    StaffComplaintDetail: {
        complaintId: number;
        complaint?: any;
    };

    StaffMessages: undefined;

    StaffChatDetail: {
        roomId: number;
        roomName: string;
        roomType: string;
        avatarUrl?: string | null;
    };

    StaffReviews: undefined;
    StaffProfile: undefined;

    StaffLeaveRequests: undefined;

    StaffPayroll: undefined;
};

// =====================================================
// USER TABS
// =====================================================

export type UserTabParamList = {
    UserHome: undefined;

    UserServices: undefined;

    UserBookings: undefined;

    UserMessages:
    | {
        openedRoomId?: number;
    }
    | undefined;

    UserProfile: undefined;
};

// =====================================================
// USER TABS STACK PARAMS
// =====================================================

export type UserTabsStackParams =
    | {
        openProfileDrawer?: boolean;
    }
    | NavigatorScreenParams<UserTabParamList>
    | undefined;

// =====================================================
// USER STACK
// =====================================================

export type UserStackParamList = {
    UserTabs: UserTabsStackParams;

    UserSearch:
    | {
        keyword?: string;
        categoryId?: number;
        provinceCode?: string;
        communeCode?: string;
    }
    | undefined;

    UserServiceDetail: {
        serviceId: number;
    };

    UserProviderStore: {
        profileId: number;
    };

    UserBookingCreate: {
        serviceId: number;

        serviceName: string;

        serviceImage?: string;

        providerId: number;

        providerName?: string;

        // BỔ SUNG
        providerType?: string | null;

        providerUserId?: number | null;

        initialBookingType?: "INSTANT" | "SCHEDULED";

        packageId: number;

        packageName: string;

        packageDescription?: string;

        packagePrice: number;

        finalPrice: number;

        hasDiscount?: boolean;

        discountScope?: string | null;

        discountType?: string | null;

        discountValue?: number | null;

        discountAmount?: number | null;

        serviceCategoryName?: string;

        durationMinutes?: number;

        note?: string;
    };

    UserBookingDetail: { bookingId: number };
    UserBookingTracking: { bookingId: number };

    UserProfileDetail: undefined;

    UserFavorites: undefined;

    UserAccountStatus: undefined;

    UserStatistics: undefined;

    UserViolations: undefined;

    UserRefunds: undefined;

    UserComplaints: undefined;

    UserSupport: undefined;

    UserHelpDocument: {
        slug: string;
        sectionId?: string;
    };

    UserSettings: undefined;

    UserChatRoom: {
        roomId: number;

        roomName?: string | null;

        roomType?: string | null;

        avatarUrl?: string | null;

        providerName?: string | null;

        providerAvatarUrl?: string | null;

        providerType?: string | null;

        targetUserId?: number | null;

        targetStatus?: string | null;

        bookingChatClosed?: boolean | null;
    };
};

// =====================================================
// PUBLIC ROUTE NAME
// =====================================================

export type PublicRouteName =
    keyof PublicStackParamList;
