import {
    useState,
} from "react";

import {
    Alert,
    Pressable,
    Text,
    View,
} from "react-native";

import {
    useNavigation,
} from "@react-navigation/native";

import type {
    NativeStackNavigationProp,
} from "@react-navigation/native-stack";

import AdminLayout from "../../../../../layouts/AdminLayout";

import AdminScreenContainer from "../../../../../components/admin/AdminScreenContainer";
import AdminSection from "../../../../../components/admin/AdminSection";
import AdminPageHeader from "../../../../../components/admin/common/AdminPageHeader";

import AdminConfigNumberField from "../../../../../components/admin/more/business-config/AdminConfigNumberField";
import AdminConfigSavePanel from "../../../../../components/admin/more/business-config/AdminConfigSavePanel";
import AdminConfigToggleRow from "../../../../../components/admin/more/business-config/AdminConfigToggleRow";

import AdminReputationLevelCard from "../../../../../components/admin/more/business-config/reputation/AdminReputationLevelCard";

import AdminReputationRuleItem, {
    type ReputationRuleData,
} from "../../../../../components/admin/more/business-config/reputation/AdminReputationRuleItem";

import type {
    AdminStackParamList,
} from "../../../../../navigation/types";

type NavigationProp =
    NativeStackNavigationProp<
        AdminStackParamList
    >;

const RULES: ReputationRuleData[] = [
    {
        id: "rule-01",
        code: "CUSTOMER_LATE_CANCEL",
        name: "Khách hàng hủy Booking muộn",
        description:
            "Hủy Booking sau thời điểm được phép.",
        target: "USER",
        penaltyPoints: 5,
        active: true,
    },
    {
        id: "rule-02",
        code: "CUSTOMER_NO_SHOW",
        name: "Khách hàng không xuất hiện",
        description:
            "Khách hàng không có mặt khi Provider thực hiện dịch vụ.",
        target: "USER",
        penaltyPoints: 10,
        active: true,
    },
    {
        id: "rule-03",
        code: "PROVIDER_LATE_CANCEL",
        name: "Provider hủy đơn muộn",
        description:
            "Provider đã nhận đơn nhưng hủy gần giờ thực hiện.",
        target: "PROVIDER",
        penaltyPoints: 8,
        active: true,
    },
    {
        id: "rule-04",
        code: "PROVIDER_NO_SHOW",
        name: "Provider không đến",
        description:
            "Provider không xuất hiện theo Booking đã xác nhận.",
        target: "PROVIDER",
        penaltyPoints: 15,
        active: true,
    },
    {
        id: "rule-05",
        code: "CONFIRMED_COMPLAINT",
        name: "Khiếu nại được xác minh",
        description:
            "Admin xác nhận vi phạm từ Complaint.",
        target: "BOTH",
        penaltyPoints: 12,
        active: true,
    },
    {
        id: "rule-06",
        code: "POLICY_VIOLATION",
        name: "Vi phạm chính sách",
        description:
            "Vi phạm điều khoản hoặc quy định Ocean.",
        target: "BOTH",
        penaltyPoints: 20,
        active: true,
    },
];

export default function AdminReputationConfigScreen() {
    const navigation =
        useNavigation<NavigationProp>();

    const [
        initialScore,
        setInitialScore,
    ] = useState("100");

    const [
        warningThreshold,
        setWarningThreshold,
    ] = useState("60");

    const [
        restrictedThreshold,
        setRestrictedThreshold,
    ] = useState("40");

    const [
        reviewThreshold,
        setReviewThreshold,
    ] = useState("20");

    const [
        codThreshold,
        setCodThreshold,
    ] = useState("70");

    const [
        preventNegative,
        setPreventNegative,
    ] = useState(true);

    const [
        requireAdminConfirmation,
        setRequireAdminConfirmation,
    ] = useState(true);

    const [
        allowRecovery,
        setAllowRecovery,
    ] = useState(true);

    const handleSave = () => {
        Alert.alert(
            "Lưu chính sách uy tín",
            "Xác nhận cập nhật các ngưỡng điểm uy tín?",
            [
                {
                    text: "Hủy",
                    style: "cancel",
                },
                {
                    text: "Lưu",
                    onPress: () => {
                        console.log(
                            "SAVE REPUTATION CONFIG",
                            {
                                initialScore,
                                warningThreshold,
                                restrictedThreshold,
                                reviewThreshold,
                                codThreshold,
                                preventNegative,
                                requireAdminConfirmation,
                                allowRecovery,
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
                title="Uy tín và xử phạt"
                subtitle="Điểm uy tín, ngưỡng và luật vi phạm"
                onBack={() => {
                    navigation.goBack();
                }}
            />

            <AdminScreenContainer>
                <AdminSection
                    title="Các mức uy tín"
                    description="Phân loại trạng thái tài khoản theo điểm"
                >
                    <View className="gap-2">
                        <AdminReputationLevelCard
                            title="Tốt"
                            range="61 – 100"
                            description="Tài khoản hoạt động bình thường."
                        />

                        <AdminReputationLevelCard
                            title="Cần chú ý"
                            range="41 – 60"
                            description="Hệ thống có thể hiển thị cảnh báo."
                            warning
                        />

                        <AdminReputationLevelCard
                            title="Hạn chế"
                            range="21 – 40"
                            description="Một số chức năng có thể bị giới hạn."
                            warning
                        />

                        <AdminReputationLevelCard
                            title="Xem xét"
                            range="0 – 20"
                            description="Tài khoản cần được Admin xem xét."
                            warning
                        />
                    </View>
                </AdminSection>

                <AdminSection
                    title="Ngưỡng điểm"
                >
                    <View className="gap-4">
                        <AdminConfigNumberField
                            label="Điểm khởi tạo"
                            value={
                                initialScore
                            }
                            suffix="/ 100"
                            onChangeText={
                                setInitialScore
                            }
                        />

                        <AdminConfigNumberField
                            label="Ngưỡng cảnh báo"
                            value={
                                warningThreshold
                            }
                            suffix="điểm"
                            onChangeText={
                                setWarningThreshold
                            }
                        />

                        <AdminConfigNumberField
                            label="Ngưỡng hạn chế"
                            value={
                                restrictedThreshold
                            }
                            suffix="điểm"
                            onChangeText={
                                setRestrictedThreshold
                            }
                        />

                        <AdminConfigNumberField
                            label="Ngưỡng xem xét tài khoản"
                            value={
                                reviewThreshold
                            }
                            suffix="điểm"
                            onChangeText={
                                setReviewThreshold
                            }
                        />

                        <AdminConfigNumberField
                            label="Điểm tối thiểu sử dụng COD"
                            value={
                                codThreshold
                            }
                            suffix="điểm"
                            helper="Nên đồng bộ với cấu hình Payment."
                            onChangeText={
                                setCodThreshold
                            }
                        />
                    </View>
                </AdminSection>

                <AdminSection
                    title="Luật trừ điểm"
                    description={`${RULES.length} luật đang được cấu hình`}
                >
                    <View className="overflow-hidden rounded-2xl border border-border bg-white">
                        {RULES.map(
                            (
                                item,
                                index,
                            ) => (
                                <AdminReputationRuleItem
                                    key={
                                        item.id
                                    }
                                    item={
                                        item
                                    }
                                    showDivider={
                                        index !==
                                        RULES.length -
                                        1
                                    }
                                    onPress={() => {
                                        navigation.navigate(
                                            "AdminReputationRuleForm",
                                            {
                                                ruleId:
                                                    item.id,
                                            },
                                        );
                                    }}
                                />
                            ),
                        )}
                    </View>

                    <Pressable
                        onPress={() => {
                            navigation.navigate(
                                "AdminReputationRuleForm",
                                {},
                            );
                        }}
                        className="mt-3 items-center rounded-xl border border-border bg-white px-4 py-3.5 active:bg-cream"
                    >
                        <Text className="text-sm font-medium text-primary">
                            Thêm luật trừ điểm
                        </Text>
                    </Pressable>
                </AdminSection>

                <AdminSection
                    title="Cơ chế bảo vệ"
                >
                    <View className="overflow-hidden rounded-2xl border border-border bg-white">
                        <AdminConfigToggleRow
                            title="Không cho phép điểm âm"
                            description="Điểm uy tín thấp nhất là 0."
                            value={
                                preventNegative
                            }
                            onValueChange={
                                setPreventNegative
                            }
                        />

                        <AdminConfigToggleRow
                            title="Yêu cầu Admin xác nhận vi phạm"
                            description="Các vi phạm nhạy cảm phải được xác minh trước khi trừ điểm."
                            value={
                                requireAdminConfirmation
                            }
                            onValueChange={
                                setRequireAdminConfirmation
                            }
                        />

                        <AdminConfigToggleRow
                            title="Cho phép khôi phục điểm"
                            description="Hỗ trợ cơ chế phục hồi điểm theo chính sách Ocean."
                            value={
                                allowRecovery
                            }
                            showDivider={
                                false
                            }
                            onValueChange={
                                setAllowRecovery
                            }
                        />
                    </View>
                </AdminSection>

                <AdminSection title="Lưu cấu hình">
                    <AdminConfigSavePanel
                        onSave={
                            handleSave
                        }
                    />
                </AdminSection>
            </AdminScreenContainer>
        </AdminLayout>
    );
}
