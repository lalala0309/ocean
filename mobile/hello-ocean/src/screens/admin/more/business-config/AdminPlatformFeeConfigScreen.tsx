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

export default function AdminPlatformFeeConfigScreen() {
    const navigation =
        useNavigation<NavigationProp>();

    const [
        feePercent,
        setFeePercent,
    ] = useState("5");

    const [
        fixedFee,
        setFixedFee,
    ] = useState("0");

    const [
        individualEnabled,
        setIndividualEnabled,
    ] = useState(true);

    const [
        organizationEnabled,
        setOrganizationEnabled,
    ] = useState(true);

    const handleSave = () => {
        Alert.alert(
            "Cập nhật phí nền tảng",
            "Thay đổi này sẽ ảnh hưởng đến giao dịch mới. Tiếp tục?",
            [
                {
                    text: "Hủy",
                    style: "cancel",
                },
                {
                    text: "Cập nhật",
                    onPress: () => {
                        console.log(
                            "SAVE PLATFORM FEE CONFIG",
                            {
                                feePercent,
                                fixedFee,
                                individualEnabled,
                                organizationEnabled,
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
                title="Phí nền tảng"
                subtitle="Phí giao dịch và hoa hồng Ocean"
                onBack={() => {
                    navigation.goBack();
                }}
            />

            <AdminScreenContainer>
                <AdminSection
                    title="Mức phí"
                    description="Áp dụng cho giao dịch mới"
                >
                    <View className="gap-4">
                        <AdminConfigNumberField
                            label="Phí theo phần trăm"
                            value={
                                feePercent
                            }
                            suffix="%"
                            onChangeText={
                                setFeePercent
                            }
                        />

                        <AdminConfigNumberField
                            label="Phí cố định"
                            value={
                                fixedFee
                            }
                            suffix="VNĐ"
                            helper="Đặt 0 nếu Ocean chỉ sử dụng phí theo phần trăm."
                            onChangeText={
                                setFixedFee
                            }
                        />
                    </View>
                </AdminSection>

                <AdminSection
                    title="Đối tượng áp dụng"
                >
                    <View className="overflow-hidden rounded-2xl border border-border bg-white">
                        <AdminConfigToggleRow
                            title="Provider cá nhân"
                            description="Áp dụng phí cho Provider Individual."
                            value={
                                individualEnabled
                            }
                            onValueChange={
                                setIndividualEnabled
                            }
                        />

                        <AdminConfigToggleRow
                            title="Provider tổ chức"
                            description="Áp dụng phí cho Provider Organization."
                            value={
                                organizationEnabled
                            }
                            showDivider={
                                false
                            }
                            onValueChange={
                                setOrganizationEnabled
                            }
                        />
                    </View>
                </AdminSection>

                <AdminSection title="Cảnh báo">
                    <AdminConfigWarningCard
                        title="Không thay đổi giao dịch đã tạo"
                        description="Phí mới chỉ nên áp dụng cho booking/payment được tạo sau thời điểm cấu hình có hiệu lực."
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
