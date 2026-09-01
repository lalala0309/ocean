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
    AdminRefunds: undefined;
    AdminServices: undefined;

    AdminServiceHealth: undefined;
    AdminApiTraffic: undefined;
    AdminSecurityCenter: undefined;
    AdminSystemLogs: undefined;

    AdminProviderCategoryServices: {
        providerId: number;
        categoryId: number;
        categoryName: string;
    };

    AdminProviderServiceDetail: {
        providerId: number;
        serviceId: number;
    };
};

export type ProviderTabParamList = {
    ProviderHome: undefined;
    ProviderOrders: undefined;
    ProviderMessages: undefined;
    ProviderProfile: undefined;
};

export type ProviderStackParamList = {
    ProviderTabs: undefined;

    ProviderServices: undefined;
    ProviderPackages: undefined;
    ProviderRevenue: undefined;
    ProviderComplaints: undefined;

    ProviderComplaintDetail: {
        complaintId: number;
    };
    
    ProviderStaff: undefined;

    ProviderOrderDetail: {
        bookingId: number;
    };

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

    ProviderServiceCategories: undefined;
    ProviderProfileForm: undefined;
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
};

export type StaffStackParamList = {
    StaffTabs: undefined;

    StaffOrders: undefined;

    StaffOrderDetail: {
        bookingId: number;
    };

    StaffProfileForm: undefined;
    StaffComplaints: undefined;
    StaffReviews: undefined;
    StaffPackages: undefined;
    StaffProfile: undefined;

    StaffComplaintDetail: {
        complaintId: number;
        complaint?: any;
    };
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
