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

    AdminBusinessRegistrations:
        undefined;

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

// =====================================================
// PROVIDER
// =====================================================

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

// =====================================================
// STAFF
// =====================================================

export type StaffStackParamList = {
    StaffHome: undefined;

    StaffOrders: undefined;

    StaffComplaints: undefined;

    StaffReviews: undefined;

    StaffPackages: undefined;

    StaffProfile: undefined;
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
// PARAM CHO USER TABS TRONG STACK
// =====================================================

export type UserTabsStackParams =
    | {
          /**
           * Dùng khi các màn Profile,
           * Status, Statistics...
           * quay lại UserTabs.
           *
           * true → tự mở ProfileDrawer.
           */
          openProfileDrawer?: boolean;
      }
    | NavigatorScreenParams<UserTabParamList>
    | undefined;

// =====================================================
// USER STACK
// =====================================================

export type UserStackParamList = {
    // -------------------------------------------------
    // MAIN USER TABS
    // -------------------------------------------------

    UserTabs:
        UserTabsStackParams;

    // -------------------------------------------------
    // SEARCH
    // -------------------------------------------------

    UserSearch:
        | {
              keyword?: string;

              categoryId?: number;

              provinceCode?: string;

              communeCode?: string;
          }
        | undefined;

    // -------------------------------------------------
    // SERVICE DETAIL
    // -------------------------------------------------

    UserServiceDetail: {
        serviceId: number;
    };

    // -------------------------------------------------
    // PROVIDER STORE
    // -------------------------------------------------

    UserProviderStore: {
        profileId: number;
    };

    // -------------------------------------------------
    // BOOKING PAGE
    // -------------------------------------------------

    UserBookingCreate: {
        serviceId: number;

        serviceName: string;

        serviceImage?: string;

        providerId: number;

        providerName?: string;

        packageId: number;

        packageName: string;

        packageDescription?: string;

        packagePrice: number;

        finalPrice: number;

        hasDiscount?: boolean;

        discountScope?:
            | string
            | null;

        discountType?:
            | string
            | null;

        discountValue?:
            | number
            | null;

        discountAmount?:
            | number
            | null;

        serviceCategoryName?: string;

        durationMinutes?: number;

        note?: string;
    };

    // -------------------------------------------------
    // PROFILE
    // -------------------------------------------------

    UserProfileDetail:
        undefined;

    UserFavorites:
        undefined;

    UserAccountStatus:
        undefined;

    UserStatistics:
        undefined;

    UserViolations:
        undefined;

    UserRefunds:
        undefined;

    // -------------------------------------------------
    // CHAT ROOM
    // -------------------------------------------------

    UserChatRoom: {
        roomId: number;

        roomName?:
            | string
            | null;

        roomType?:
            | string
            | null;

        avatarUrl?:
            | string
            | null;

        providerName?:
            | string
            | null;

        providerAvatarUrl?:
            | string
            | null;

        providerType?:
            | string
            | null;

        targetUserId?:
            | number
            | null;

        targetStatus?:
            | string
            | null;

        bookingChatClosed?:
            | boolean
            | null;
    };
};

// =====================================================
// PUBLIC ROUTE NAME
// =====================================================

export type PublicRouteName =
    keyof PublicStackParamList;