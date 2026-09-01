import {
    useNavigation,
} from "@react-navigation/native";

import type {
    NativeStackNavigationProp,
} from "@react-navigation/native-stack";

import {
    View,
} from "react-native";

import AdminLayout from "../../../../layouts/AdminLayout";

import AdminScreenContainer from "../../../../components/admin/AdminScreenContainer";
import AdminSection from "../../../../components/admin/AdminSection";
import AdminPageHeader from "../../../../components/admin/common/AdminPageHeader";

import AdminBusinessConfigItem from "../../../../components/admin/more/business-config/AdminBusinessConfigItem";

import type {
    AdminStackParamList,
} from "../../../../navigation/types";

type NavigationProp =
    NativeStackNavigationProp<
        AdminStackParamList
    >;

export default function AdminBusinessConfigScreen() {
    const navigation =
        useNavigation<NavigationProp>();

    return (
        <AdminLayout>
            <AdminPageHeader
                title="Cấu hình nghiệp vụ"
                subtitle="Thiết lập quy tắc vận hành Ocean"
                onBack={() => {
                    navigation.goBack();
                }}
            />

            <AdminScreenContainer>
                <AdminSection
                    title="Booking"
                    description="Quy tắc đặt và xử lý đơn dịch vụ"
                >
                    <View className="overflow-hidden rounded-2xl border border-border bg-white">
                        <AdminBusinessConfigItem
                            title="Cấu hình Booking"
                            description="Thời gian phản hồi, hủy đơn và xử lý Booking chờ quá lâu."
                            summary="Phản hồi 15 phút · Hủy trước 30 phút"
                            showDivider={false}
                            onPress={() => {
                                navigation.navigate(
                                    "AdminBookingConfig",
                                );
                            }}
                        />
                    </View>
                </AdminSection>

                <AdminSection
                    title="Thanh toán"
                    description="Điều kiện và phương thức thanh toán"
                >
                    <View className="overflow-hidden rounded-2xl border border-border bg-white">
                        <AdminBusinessConfigItem
                            title="Cấu hình thanh toán"
                            description="COD, điểm uy tín tối thiểu, timeout và retry giao dịch."
                            summary="COD đang bật · Ngưỡng uy tín 70"
                            showDivider={false}
                            onPress={() => {
                                navigation.navigate(
                                    "AdminPaymentConfig",
                                );
                            }}
                        />
                    </View>
                </AdminSection>

                <AdminSection
                    title="Hoàn tiền"
                    description="Chính sách và quy trình Refund"
                >
                    <View className="overflow-hidden rounded-2xl border border-border bg-white">
                        <AdminBusinessConfigItem
                            title="Cấu hình hoàn tiền"
                            description="Thời hạn yêu cầu, thời gian xử lý và điều kiện tự động duyệt."
                            summary="Thời hạn yêu cầu 7 ngày"
                            showDivider={false}
                            onPress={() => {
                                navigation.navigate(
                                    "AdminRefundConfig",
                                );
                            }}
                        />
                    </View>
                </AdminSection>

                <AdminSection
                    title="Phí nền tảng"
                    description="Phí và hoa hồng áp dụng cho giao dịch"
                >
                    <View className="overflow-hidden rounded-2xl border border-border bg-white">
                        <AdminBusinessConfigItem
                            title="Phí và hoa hồng"
                            description="Thiết lập phí phần trăm, phí cố định và đối tượng Provider áp dụng."
                            summary="Phí nền tảng hiện tại 5%"
                            showDivider={false}
                            onPress={() => {
                                navigation.navigate(
                                    "AdminPlatformFeeConfig",
                                );
                            }}
                        />
                    </View>
                </AdminSection>

                <AdminSection
                    title="Uy tín và xử phạt"
                    description="Chính sách điểm uy tín của Ocean"
                >
                    <View className="overflow-hidden rounded-2xl border border-border bg-white">
                        <AdminBusinessConfigItem
                            title="Điểm uy tín"
                            description="Thiết lập ngưỡng điểm, điều kiện sử dụng chức năng và các luật trừ điểm."
                            summary="Điểm khởi tạo 100 · 6 luật đang áp dụng"
                            showDivider={false}
                            onPress={() => {
                                navigation.navigate(
                                    "AdminReputationConfig",
                                );
                            }}
                        />
                    </View>
                </AdminSection>
            </AdminScreenContainer>
        </AdminLayout>
    );
}
