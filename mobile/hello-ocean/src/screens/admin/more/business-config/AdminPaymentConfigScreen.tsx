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

export default function AdminPaymentConfigScreen() {
    const navigation =
        useNavigation<NavigationProp>();

    const [
        codEnabled,
        setCodEnabled,
    ] = useState(true);

    const [
        codReputationThreshold,
        setCodReputationThreshold,
    ] = useState("70");

    const [
        paymentTimeout,
        setPaymentTimeout,
    ] = useState("15");

    const [
        allowRetry,
        setAllowRetry,
    ] = useState(true);

    const [
        retryLimit,
        setRetryLimit,
    ] = useState("3");

    const handleSave = () => {
        Alert.alert(
            "Lưu cấu hình",
            "Xác nhận cập nhật cấu hình thanh toán?",
            [
                {
                    text: "Hủy",
                    style: "cancel",
                },
                {
                    text: "Lưu",
                    onPress: () => {
                        console.log(
                            "SAVE PAYMENT CONFIG",
                            {
                                codEnabled,
                                codReputationThreshold,
                                paymentTimeout,
                                allowRetry,
                                retryLimit,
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
                title="Cấu hình thanh toán"
                subtitle="COD, timeout và quy tắc xử lý payment"
                onBack={() => {
                    navigation.goBack();
                }}
            />

            <AdminScreenContainer>
                <AdminSection
                    title="COD"
                    description="Điều kiện cho phép thanh toán khi hoàn thành"
                >
                    <View className="overflow-hidden rounded-2xl border border-border bg-white">
                        <AdminConfigToggleRow
                            title="Cho phép COD"
                            description="Cho phép khách hàng thanh toán sau khi hoàn thành dịch vụ."
                            value={
                                codEnabled
                            }
                            showDivider={
                                false
                            }
                            onValueChange={
                                setCodEnabled
                            }
                        />
                    </View>

                    {codEnabled ? (
                        <View className="mt-4">
                            <AdminConfigNumberField
                                label="Điểm uy tín tối thiểu"
                                value={
                                    codReputationThreshold
                                }
                                suffix="/ 100"
                                helper="Tài khoản thấp hơn ngưỡng này không được chọn COD."
                                onChangeText={
                                    setCodReputationThreshold
                                }
                            />
                        </View>
                    ) : null}
                </AdminSection>

                <AdminSection title="Payment timeout">
                    <AdminConfigNumberField
                        label="Thời gian chờ thanh toán"
                        value={
                            paymentTimeout
                        }
                        suffix="phút"
                        helper="Áp dụng cho giao dịch cần hoàn tất trong một cửa sổ thời gian."
                        onChangeText={
                            setPaymentTimeout
                        }
                    />
                </AdminSection>

                <AdminSection title="Retry">
                    <View className="overflow-hidden rounded-2xl border border-border bg-white">
                        <AdminConfigToggleRow
                            title="Cho phép retry thanh toán"
                            description="Cho phép thử lại sau giao dịch thất bại hoặc hết thời gian chờ."
                            value={
                                allowRetry
                            }
                            showDivider={
                                false
                            }
                            onValueChange={
                                setAllowRetry
                            }
                        />
                    </View>

                    {allowRetry ? (
                        <View className="mt-4">
                            <AdminConfigNumberField
                                label="Số lần retry tối đa"
                                value={
                                    retryLimit
                                }
                                suffix="lần"
                                onChangeText={
                                    setRetryLimit
                                }
                            />
                        </View>
                    ) : null}
                </AdminSection>

                <AdminSection title="Lưu ý">
                    <AdminConfigWarningCard
                        title="Cấu hình nhạy cảm"
                        description="Thay đổi COD hoặc payment timeout có thể ảnh hưởng trực tiếp đến checkout và booking mới. Mọi thay đổi nên ghi Audit Log."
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
