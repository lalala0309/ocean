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

export default function AdminRefundConfigScreen() {
    const navigation =
        useNavigation<NavigationProp>();

    const [
        requestWindowDays,
        setRequestWindowDays,
    ] = useState("7");

    const [
        autoApprove,
        setAutoApprove,
    ] = useState(false);

    const [
        autoApproveMaxAmount,
        setAutoApproveMaxAmount,
    ] = useState("100000");

    const [
        processingDays,
        setProcessingDays,
    ] = useState("3");

    const handleSave = () => {
        Alert.alert(
            "Lưu cấu hình",
            "Xác nhận cập nhật cấu hình hoàn tiền?",
            [
                {
                    text: "Hủy",
                    style: "cancel",
                },
                {
                    text: "Lưu",
                    onPress: () => {
                        console.log(
                            "SAVE REFUND CONFIG",
                            {
                                requestWindowDays,
                                autoApprove,
                                autoApproveMaxAmount,
                                processingDays,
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
                title="Cấu hình hoàn tiền"
                subtitle="Điều kiện và quy trình Refund"
                onBack={() => {
                    navigation.goBack();
                }}
            />

            <AdminScreenContainer>
                <AdminSection
                    title="Yêu cầu Refund"
                >
                    <View className="gap-4">
                        <AdminConfigNumberField
                            label="Thời hạn gửi yêu cầu"
                            value={
                                requestWindowDays
                            }
                            suffix="ngày"
                            helper="Tính từ thời điểm booking hoặc payment đạt trạng thái phù hợp."
                            onChangeText={
                                setRequestWindowDays
                            }
                        />

                        <AdminConfigNumberField
                            label="Thời gian xử lý dự kiến"
                            value={
                                processingDays
                            }
                            suffix="ngày"
                            onChangeText={
                                setProcessingDays
                            }
                        />
                    </View>
                </AdminSection>

                <AdminSection
                    title="Tự động duyệt"
                >
                    <View className="overflow-hidden rounded-2xl border border-border bg-white">
                        <AdminConfigToggleRow
                            title="Cho phép tự động duyệt Refund"
                            description="Chỉ áp dụng cho các yêu cầu thỏa điều kiện backend."
                            value={
                                autoApprove
                            }
                            showDivider={
                                false
                            }
                            onValueChange={
                                setAutoApprove
                            }
                        />
                    </View>

                    {autoApprove ? (
                        <View className="mt-4">
                            <AdminConfigNumberField
                                label="Giá trị tối đa được auto approve"
                                value={
                                    autoApproveMaxAmount
                                }
                                suffix="VNĐ"
                                helper="Refund lớn hơn mức này cần Admin xem xét."
                                onChangeText={
                                    setAutoApproveMaxAmount
                                }
                            />
                        </View>
                    ) : null}
                </AdminSection>

                <AdminSection title="Lưu ý">
                    <AdminConfigWarningCard
                        title="Không bỏ qua kiểm tra payment gốc"
                        description="Tự động duyệt chỉ nên chạy sau khi backend xác nhận trạng thái thanh toán, booking và lịch sử refund hợp lệ."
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
