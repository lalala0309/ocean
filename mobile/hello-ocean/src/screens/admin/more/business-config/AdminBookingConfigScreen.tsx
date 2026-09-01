import {
    useState,
} from "react";

import {
    Alert,
    View,
} from "react-native";

import {
    useNavigation,
} from "@react-navigation/native";

import type {
    NativeStackNavigationProp,
} from "@react-navigation/native-stack";

import AdminLayout from "../../../../layouts/AdminLayout";

import AdminScreenContainer from "../../../../components/admin/AdminScreenContainer";
import AdminSection from "../../../../components/admin/AdminSection";
import AdminPageHeader from "../../../../components/admin/common/AdminPageHeader";

import AdminConfigNumberField from "../../../../components/admin/more/business-config/AdminConfigNumberField";
import AdminConfigSavePanel from "../../../../components/admin/more/business-config/AdminConfigSavePanel";
import AdminConfigToggleRow from "../../../../components/admin/more/business-config/AdminConfigToggleRow";
import AdminConfigWarningCard from "../../../../components/admin/more/business-config/AdminConfigWarningCard";

import type {
    AdminStackParamList,
} from "../../../../navigation/types";

type NavigationProp =
    NativeStackNavigationProp<
        AdminStackParamList
    >;

export default function AdminBookingConfigScreen() {
    const navigation =
        useNavigation<NavigationProp>();

    const [
        providerResponseMinutes,
        setProviderResponseMinutes,
    ] = useState("15");

    const [
        customerCancelMinutes,
        setCustomerCancelMinutes,
    ] = useState("30");

    const [
        pendingAutoCancelMinutes,
        setPendingAutoCancelMinutes,
    ] = useState("20");

    const [
        allowCustomerCancel,
        setAllowCustomerCancel,
    ] = useState(true);

    const [
        autoCancelPending,
        setAutoCancelPending,
    ] = useState(true);

    const handleSave = () => {
        Alert.alert(
            "Lưu cấu hình",
            "Xác nhận cập nhật cấu hình Booking?",
            [
                {
                    text: "Hủy",
                    style: "cancel",
                },
                {
                    text: "Lưu",
                    onPress: () => {
                        console.log(
                            "SAVE BOOKING CONFIG",
                            {
                                providerResponseMinutes,
                                customerCancelMinutes,
                                pendingAutoCancelMinutes,
                                allowCustomerCancel,
                                autoCancelPending,
                            },
                        );
                    },
                },
            ],
        );
    };

    return (
        <AdminLayout>
            <AdminPageHeader
                title="Cấu hình Booking"
                subtitle="Quy tắc xử lý và thời gian Booking"
                onBack={() => {
                    navigation.goBack();
                }}
            />

            <AdminScreenContainer>
                <AdminSection
                    title="Thời gian xử lý"
                    description="Các giới hạn thời gian của booking"
                >
                    <View className="gap-4">
                        <AdminConfigNumberField
                            label="Thời gian Provider phản hồi"
                            value={
                                providerResponseMinutes
                            }
                            suffix="phút"
                            helper="Sau thời gian này Booking có thể được chuyển sang trạng thái chờ xử lý khác."
                            onChangeText={
                                setProviderResponseMinutes
                            }
                        />

                        <AdminConfigNumberField
                            label="Thời gian tối thiểu để khách hủy"
                            value={
                                customerCancelMinutes
                            }
                            suffix="phút"
                            helper="Khoảng thời gian tối thiểu trước giờ thực hiện để hủy mà không bị coi là hủy muộn."
                            onChangeText={
                                setCustomerCancelMinutes
                            }
                        />

                        <AdminConfigNumberField
                            label="Auto-cancel Booking chờ quá lâu"
                            value={
                                pendingAutoCancelMinutes
                            }
                            suffix="phút"
                            onChangeText={
                                setPendingAutoCancelMinutes
                            }
                        />
                    </View>
                </AdminSection>

                <AdminSection
                    title="Quy tắc"
                >
                    <View className="overflow-hidden rounded-2xl border border-border bg-white">
                        <AdminConfigToggleRow
                            title="Cho phép khách hàng hủy Booking"
                            description="Khách hàng có thể chủ động hủy Booking theo điều kiện cấu hình."
                            value={
                                allowCustomerCancel
                            }
                            onValueChange={
                                setAllowCustomerCancel
                            }
                        />

                        <AdminConfigToggleRow
                            title="Tự động hủy Booking chờ quá lâu"
                            description="Booking ở trạng thái chờ quá thời gian cho phép sẽ được xử lý tự động."
                            value={
                                autoCancelPending
                            }
                            showDivider={
                                false
                            }
                            onValueChange={
                                setAutoCancelPending
                            }
                        />
                    </View>
                </AdminSection>

                <AdminSection title="Ảnh hưởng">
                    <AdminConfigWarningCard
                        title="Thay đổi có ảnh hưởng nghiệp vụ"
                        description="Các booking mới sẽ áp dụng cấu hình sau khi lưu. Không nên tự động áp dụng ngược cho booking đang xử lý."
                    />
                </AdminSection>

                <AdminSection title="Lưu cấu hình">
                    <AdminConfigSavePanel
                        onCancel={() => {
                            navigation.goBack();
                        }}
                        onSave={
                            handleSave
                        }
                    />
                </AdminSection>
            </AdminScreenContainer>
        </AdminLayout>
    );
}
