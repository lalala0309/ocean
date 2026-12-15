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

    UserBookingDetail: {
        bookingId: number;

        focusSection?:
        | "PAYMENT"
        | "ARRIVAL_CONFIRMATION"
        | "COMPLETION_CONFIRMATION"
        | "REVIEW";
    };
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

    UserCategoryServices: {
        categoryId: number;
        categoryName?: string;
    };

    UserServiceGroup: {
        group:
        | "discovery"
        | "promotions"
        | "recommended"
        | "popular";
    };
};

// =====================================================
// PUBLIC ROUTE NAME
// =====================================================

export type PublicRouteName =
    keyof PublicStackParamList;
