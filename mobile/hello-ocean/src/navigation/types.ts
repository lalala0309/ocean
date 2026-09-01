export type PublicStackParamList = {
    Home: undefined;
    Login: undefined;
    Register: undefined;
    ForgotPassword: undefined;
    Search: undefined;
    ServiceCatalog: undefined;
    ServiceRegistration: undefined;
};

export type AdminTabParamList = {
    AdminDashboard: undefined;
    AdminWork: undefined;
    AdminMonitoring: undefined;
    AdminAlerts: undefined;
    AdminMore: undefined;
};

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

    // API Gateway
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

    // API Traffic Analytics - module độc lập
    AdminApiTrafficAnalytics: undefined;
    AdminApiTrafficDetail: {
        apiId: string;
    };
    AdminApiTrafficAnomalyDetail: {
        anomalyId: string;
    };

    // Monitoring khác
    AdminSecurityCenter: undefined;
    AdminSecurityEventDetail: {
        eventId: string;
    };

    AdminSystemLogs: undefined;

    AdminTracing: undefined;
    AdminTraceDetail: {
        traceId: string;
    };


    AdminTopology: undefined;

    AdminTopologyNodeDetail: {
        nodeId: string;
    };

    AdminTopologyConnectionDetail: {
        connectionId: string;
    };

    AdminServiceDependencyAnalysis: undefined;
    AdminServiceDependencyAnalysisDetail: {
        dependencyId: string;
    };
    AdminDependencyBusinessImpactDetail: {
        impactId: string;
    };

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

    AdminGatewaySecurity: undefined;
    AdminGatewaySecurityEventDetail: {
        eventId: string;
    };

    AdminAlertDetail: {
        alertId: string;
    };


    AdminProfile: undefined;
    AdminProfileEdit: undefined;

    AdminLoginActivity: undefined;
    AdminLoginActivityDetail: {
        activityId: string;
    };

    AdminSystemNotifications: undefined;
    AdminSystemNotificationDetail: {
        notificationId: string;
    };
    AdminSystemNotificationForm: {
        notificationId?: string;
    };


    AdminMaintenance: undefined;
    AdminMaintenanceForm: {
        immediate?: boolean;
    };
    AdminMaintenanceHistory: undefined;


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

    // ==== AI Moderation Config ===
    AdminAiModerationConfig: undefined;
    AdminAiTextModerationConfig: undefined;
    AdminAiImageModerationConfig: undefined;
};

export type ProviderStackParamList = {
    ProviderHome: undefined;
    ProviderOrders: undefined;
    ProviderPackages: undefined;
    ProviderRevenue: undefined;
    ProviderMessages: undefined;
    ProviderComplaints: undefined;
    ProviderStaff: undefined;
    ProviderProfile: undefined;
};

export type StaffStackParamList = {
    StaffHome: undefined;
    StaffOrders: undefined;
    StaffComplaints: undefined;
    StaffReviews: undefined;
    StaffPackages: undefined;
    StaffProfile: undefined;
};

export type UserStackParamList = {
    UserHome: undefined;
    UserSearch: undefined;
    UserBookings: undefined;
    UserMessages: undefined;
    UserProfile: undefined;
};

export type PublicRouteName =
    keyof PublicStackParamList;
