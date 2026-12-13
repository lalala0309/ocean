import {
    createNativeStackNavigator,
} from "@react-navigation/native-stack";

import ProviderProfileFormScreen from "../screens/provider/ProviderProfileFormScreen";
import ProviderWorkingHoursScreen from "../screens/provider/ProviderWorkingHoursScreen";
import ProviderChatDetailScreen from "../screens/provider/chat/ProviderChatDetailScreen";
import ProviderComplaintDetailScreen from "../screens/provider/complaints/ProviderComplaintDetailScreen";
import ProviderComplaintsScreen from "../screens/provider/complaints/ProviderComplaintsScreen";
import ProviderOrderDetailScreen from "../screens/provider/orders/ProviderOrderDetailScreen";
import ProviderRouteMapScreen from "../screens/provider/orders/ProviderRouteMapScreen";
import ProviderTrackStaffMapScreen from "../screens/provider/orders/ProviderTrackStaffMapScreen";
import ProviderServiceCategoriesScreen from "../screens/provider/services/ProviderServiceCategoriesScreen";
import ProviderServiceDetailScreen from "../screens/provider/services/ProviderServiceDetailScreen";
import ProviderServiceFormScreen from "../screens/provider/services/ProviderServiceFormScreen";
import ProviderServicePackageFormScreen from "../screens/provider/services/ProviderServicePackageFormScreen";
import ProviderServicesScreen from "../screens/provider/services/ProviderServicesScreen";
import ProviderServiceDiscountsScreen from "../screens/provider/services/ProviderServiceDiscountsScreen";
import ProviderServiceReviewsScreen from "../screens/provider/services/ProviderServiceReviewsScreen";
import ProviderStaffManagementScreen from "../screens/provider/staff/ProviderStaffManagementScreen";
import ProviderEmployeeTrackingScreen from "../screens/provider/staff/ProviderEmployeeTrackingScreen";
import ProviderLeaveRequestsScreen from "../screens/provider/staff/ProviderLeaveRequestsScreen";
import ProviderPayrollScreen from "../screens/provider/staff/ProviderPayrollScreen";
import ProviderBottomTabs from "./ProviderBottomTabs";

import ProviderStaffDetailScreen from "../screens/provider/staff/ProviderStaffDetailScreen";
import ProviderStaffFormScreen from "../screens/provider/staff/ProviderStaffFormScreen";

import ProviderRevenueScreen from "../screens/provider/statistics/ProviderRevenueScreen";
import ProviderEarningsScreen from "../screens/provider/ProviderEarningsScreen";
import ProviderWalletScreen from "../screens/provider/wallet/ProviderWalletScreen";
import ProviderEmployeeStatisticsScreen from "../screens/provider/statistics/ProviderEmployeeStatisticsScreen";
import { ProviderNotificationProvider } from "../contexts/ProviderNotificationContext";
import { View } from "react-native";
import WorkChatToast from "../components/chat/WorkChatToast";

import type {
    ProviderStackParamList,
} from "./types";

const Stack =
    createNativeStackNavigator<ProviderStackParamList>();

export default function ProviderNavigator() {
    return (
        <ProviderNotificationProvider role="PROVIDER">
            <View style={{ flex: 1 }}>
            <Stack.Navigator
                initialRouteName="ProviderTabs"
                screenOptions={{
                    headerShown: false,
                    contentStyle: {
                        backgroundColor:
                            "#F5EFEB",
                    },
                }}
            >
                {/* 4 TAB CHÍNH */}
                <Stack.Screen
                    name="ProviderTabs"
                    component={
                        ProviderBottomTabs
                    }
                />
                {/* CHỈNH SỬA HỒ SƠ NHÀ CUNG CẤP */}
                <Stack.Screen
                    name="ProviderProfileForm"
                    component={ProviderProfileFormScreen}
                />

                {/* LỊCH HOẠT ĐỘNG */}
                <Stack.Screen
                    name="ProviderWorkingHours"
                    component={ProviderWorkingHoursScreen}
                />

                {/* THỐNG KÊ DOANH THU */}
                <Stack.Screen
                    name="ProviderRevenue"
                    component={ProviderRevenueScreen}
                />

                <Stack.Screen
                    name="ProviderEarnings"
                    component={ProviderEarningsScreen}
                />

                {/* VÍ OCEANPAY */}
                <Stack.Screen
                    name="ProviderWallet"
                    component={ProviderWalletScreen}
                />

                {/* THỐNG KÊ HIỆU SUẤT NHÂN VIÊN */}
                <Stack.Screen
                    name="ProviderEmployeeStatistics"
                    component={ProviderEmployeeStatisticsScreen}
                />

                {/* DANH SÁCH DỊCH VỤ */}
                <Stack.Screen
                    name="ProviderServices"
                    component={
                        ProviderServicesScreen
                    }
                />

                {/* QUẢN LÝ LOẠI DỊCH VỤ */}
                <Stack.Screen
                    name="ProviderServiceCategories"
                    component={
                        ProviderServiceCategoriesScreen
                    }
                />

                {/* CHI TIẾT ĐƠN */}
                <Stack.Screen
                    name="ProviderOrderDetail"
                    component={ProviderOrderDetailScreen}
                />

                {/* BẢN ĐỒ CHỈ ĐƯỜNG */}
                <Stack.Screen
                    name="ProviderRouteMap"
                    component={ProviderRouteMapScreen}
                />

                {/* THEO DÕI VỊ TRÍ NHÂN VIÊN */}
                <Stack.Screen
                    name="ProviderTrackStaffMap"
                    component={ProviderTrackStaffMapScreen}
                />

                {/* THEO DÕI TẤT CẢ NHÂN VIÊN */}
                <Stack.Screen
                    name="ProviderEmployeeTracking"
                    component={ProviderEmployeeTrackingScreen}
                />

                {/* CHI TIẾT DỊCH VỤ */}
                <Stack.Screen
                    name="ProviderServiceDetail"
                    component={ProviderServiceDetailScreen}
                />

                {/* CHỈNH SỬA DỊCH VỤ */}
                <Stack.Screen
                    name="ProviderServiceForm"
                    component={ProviderServiceFormScreen}
                />

                {/* THÊM / CHỈNH SỬA GÓI DỊCH VỤ */}
                <Stack.Screen
                    name="ProviderServicePackageForm"
                    component={ProviderServicePackageFormScreen}
                />

                {/* GIẢM GIÁ CỦA DỊCH VỤ */}
                <Stack.Screen
                    name="ProviderServiceDiscounts"
                    component={ProviderServiceDiscountsScreen}
                />

                {/* ĐÁNH GIÁ CỦA DỊCH VỤ */}
                <Stack.Screen
                    name="ProviderServiceReviews"
                    component={ProviderServiceReviewsScreen}
                />

                {/* KHIẾU NẠI */}
                <Stack.Screen
                    name="ProviderComplaints"
                    component={ProviderComplaintsScreen}
                />

                {/* CHI TIẾT KHIẾU NẠI */}
                <Stack.Screen
                    name="ProviderComplaintDetail"
                    component={ProviderComplaintDetailScreen}
                />

                {/* QUẢN LÝ NHÂN VIÊN */}
                <Stack.Screen
                    name="ProviderStaffManagement"
                    component={ProviderStaffManagementScreen}
                />

                {/* YÊU CẦU NGHỈ NHÂN VIÊN */}
                <Stack.Screen
                    name="ProviderLeaveRequests"
                    component={ProviderLeaveRequestsScreen}
                />

                {/* BẢNG LƯƠNG NHÂN VIÊN */}
                <Stack.Screen
                    name="ProviderPayroll"
                    component={ProviderPayrollScreen}
                />

                {/* THÊM NHÂN VIÊN */}
                <Stack.Screen
                    name="ProviderStaffForm"
                    component={ProviderStaffFormScreen}
                />

                {/* CHI TIẾT THÔNG TIN NHÂN VIÊN */}
                <Stack.Screen
                    name="ProviderStaffDetail"
                    component={ProviderStaffDetailScreen}
                />

                {/* CHI TIẾT CHAT */}
                <Stack.Screen
                    name="ProviderChatDetail"
                    component={ProviderChatDetailScreen}
                />
            </Stack.Navigator>
            <WorkChatToast />
            </View>
        </ProviderNotificationProvider>
    );
}
