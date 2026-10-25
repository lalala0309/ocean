import type { RouteProp } from "@react-navigation/native";
import {
    useEffect,
    useState,
} from "react";

import {
    Alert,
    Text,
    TextInput,
    View
} from "react-native";

import {
    useNavigation,
    useRoute,
} from "@react-navigation/native";

import type { NativeStackNavigationProp } from "@react-navigation/native-stack";

import AdminLayout from "../../../../../layouts/AdminLayout";

import AdminScreenContainer from "../../../../../components/admin/AdminScreenContainer";
import AdminSection from "../../../../../components/admin/AdminSection";
import AdminPageHeader from "../../../../../components/admin/common/AdminPageHeader";

import AdminConfigNumberField from "../../../../../components/admin/more/business-config/AdminConfigNumberField";
import AdminConfigOptionSelector from "../../../../../components/admin/more/business-config/AdminConfigOptionSelector";
import AdminConfigSavePanel from "../../../../../components/admin/more/business-config/AdminConfigSavePanel";
import AdminConfigToggleRow from "../../../../../components/admin/more/business-config/AdminConfigToggleRow";
import AdminConfigWarningCard from "../../../../../components/admin/more/business-config/AdminConfigWarningCard";

import type {
    AdminStackParamList,
} from "../../../../../navigation/types";

type NavigationProp =
    NativeStackNavigationProp<
        AdminStackParamList
    >;

type FormRoute =
    RouteProp<
        AdminStackParamList,
        "AdminReputationRuleForm"
    >;

const MOCK_RULES = {
    "rule-01": {
        code:
            "CUSTOMER_LATE_CANCEL",
        name:
            "Khách hàng hủy Booking muộn",
        description:
            "Hủy Booking sau thời điểm được phép.",
        target:
            "USER",
        penaltyPoints:
            "5",
        active:
            true,
    },

    "rule-03": {
        code:
            "PROVIDER_LATE_CANCEL",
        name:
            "Provider hủy đơn muộn",
        description:
            "Provider đã nhận đơn nhưng hủy gần giờ thực hiện.",
        target:
            "PROVIDER",
        penaltyPoints:
            "8",
        active:
            true,
    },
};

export default function AdminReputationRuleFormScreen() {
    const navigation =
        useNavigation<NavigationProp>();

    const route =
        useRoute<FormRoute>();

    const ruleId =
        route.params?.ruleId;

    const editing =
        Boolean(ruleId);

    const [
        code,
        setCode,
    ] = useState("");

    const [
        name,
        setName,
    ] = useState("");

    const [
        description,
        setDescription,
    ] = useState("");

    const [
        target,
        setTarget,
    ] = useState("USER");

    const [
        penaltyPoints,
        setPenaltyPoints,
    ] = useState("5");

    const [
        active,
        setActive,
    ] = useState(true);

    useEffect(() => {
        if (!ruleId) {
            return;
        }

        const data =
            MOCK_RULES[
            ruleId as keyof typeof MOCK_RULES
            ];

        if (!data) {
            return;
        }

        setCode(
            data.code,
        );

        setName(
            data.name,
        );

        setDescription(
            data.description,
        );

        setTarget(
            data.target,
        );

        setPenaltyPoints(
            data.penaltyPoints,
        );

        setActive(
            data.active,
        );
    }, [
        ruleId,
    ]);

    const handleSave = () => {
        if (
            !code.trim() ||
            !name.trim()
        ) {
            Alert.alert(
                "Thiếu thông tin",
                "Vui lòng nhập mã và tên luật.",
            );

            return;
        }

        const points =
            Number(
                penaltyPoints,
            );

        if (
            Number.isNaN(points) ||
            points <= 0
        ) {
            Alert.alert(
                "Điểm không hợp lệ",
                "Điểm trừ phải lớn hơn 0.",
            );

            return;
        }

        Alert.alert(
            editing
                ? "Cập nhật luật"
                : "Tạo luật",
            "Xác nhận lưu luật trừ điểm uy tín?",
            [
                {
                    text:
                        "Hủy",
                    style:
                        "cancel",
                },
                {
                    text:
                        "Lưu",

                    onPress: () => {
                        console.log(
                            "SAVE REPUTATION RULE",
                            {
                                ruleId,
                                code,
                                name,
                                description,
                                target,
                                penaltyPoints:
                                    points,
                                active,
                            },
                        );

                        navigation.goBack();
                    },
                },
            ],
        );
    };

    return (
        <AdminLayout>
            <AdminPageHeader
                title={
                    editing
                        ? "Chỉnh sửa luật"
                        : "Thêm luật trừ điểm"
                }
                subtitle="Quy tắc uy tín Ocean"
                onBack={() => {
                    navigation.goBack();
                }}
            />

            <AdminScreenContainer>
                <AdminSection
                    title="Thông tin luật"
                >
                    <View className="gap-4">
                        <View className="gap-2">
                            <Text className="text-xs font-medium text-text-secondary">
                                Mã luật
                            </Text>

                            <TextInput
                                value={
                                    code
                                }
                                onChangeText={
                                    setCode
                                }
                                editable={
                                    !editing
                                }
                                autoCapitalize="characters"
                                placeholder="PROVIDER_NO_SHOW"
                                placeholderTextColor="#94A3B8"
                                className={`h-12 rounded-xl border border-border px-4 text-sm text-text ${editing
                                    ? "bg-slate-100"
                                    : "bg-white"
                                    }`}
                            />
                        </View>

                        <View className="gap-2">
                            <Text className="text-xs font-medium text-text-secondary">
                                Tên luật
                            </Text>

                            <TextInput
                                value={
                                    name
                                }
                                onChangeText={
                                    setName
                                }
                                placeholder="Tên luật"
                                placeholderTextColor="#94A3B8"
                                className="h-12 rounded-xl border border-border bg-white px-4 text-sm text-text"
                            />
                        </View>

                        <View className="gap-2">
                            <Text className="text-xs font-medium text-text-secondary">
                                Mô tả
                            </Text>

                            <TextInput
                                value={
                                    description
                                }
                                onChangeText={
                                    setDescription
                                }
                                multiline
                                textAlignVertical="top"
                                placeholder="Mô tả điều kiện áp dụng..."
                                placeholderTextColor="#94A3B8"
                                className="min-h-[110px] rounded-xl border border-border bg-white px-4 py-3 text-sm text-text"
                            />
                        </View>
                    </View>
                </AdminSection>

                <AdminSection
                    title="Đối tượng áp dụng"
                >
                    <AdminConfigOptionSelector
                        value={
                            target
                        }
                        options={[
                            {
                                value:
                                    "USER",
                                label:
                                    "Người dùng",
                                description:
                                    "Áp dụng cho Customer.",
                            },
                            {
                                value:
                                    "PROVIDER",
                                label:
                                    "Nhà cung cấp",
                                description:
                                    "Áp dụng cho Provider.",
                            },
                            {
                                value:
                                    "BOTH",
                                label:
                                    "Cả hai",
                                description:
                                    "Áp dụng chung cho Customer và Provider.",
                            },
                        ]}
                        onChange={
                            setTarget
                        }
                    />
                </AdminSection>

                <AdminSection
                    title="Mức xử phạt"
                >
                    <AdminConfigNumberField
                        label="Điểm bị trừ"
                        value={
                            penaltyPoints
                        }
                        suffix="điểm"
                        helper="Nhập số dương. Hệ thống sẽ tự trừ giá trị này khỏi điểm uy tín."
                        onChangeText={
                            setPenaltyPoints
                        }
                    />
                </AdminSection>

                <AdminSection
                    title="Trạng thái"
                >
                    <View className="overflow-hidden rounded-2xl border border-border bg-white">
                        <AdminConfigToggleRow
                            title="Áp dụng luật"
                            description="Tắt để tạm ngừng áp dụng mà không cần xóa luật."
                            value={
                                active
                            }
                            showDivider={
                                false
                            }
                            onValueChange={
                                setActive
                            }
                        />
                    </View>
                </AdminSection>

                <AdminSection title="Lưu ý">
                    <AdminConfigWarningCard
                        title="Luật ảnh hưởng trực tiếp đến tài khoản"
                        description="Không nên thay đổi điểm trừ tùy tiện. Mỗi lần thêm, sửa hoặc tắt luật nên được ghi vào Audit Log."
                    />
                </AdminSection>

                <AdminSection title="Lưu">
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
