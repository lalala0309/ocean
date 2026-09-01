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

import AdminAiModerationConfigItem from "../../../../components/admin/more/ai-moderation-config/AdminAiModerationConfigItem";
import AdminAiModerationNumberField from "../../../../components/admin/more/ai-moderation-config/AdminAiModerationNumberField";
import AdminAiModerationSavePanel from "../../../../components/admin/more/ai-moderation-config/AdminAiModerationSavePanel";
import AdminAiModerationStatusCard from "../../../../components/admin/more/ai-moderation-config/AdminAiModerationStatusCard";
import AdminAiModerationToggleRow from "../../../../components/admin/more/ai-moderation-config/AdminAiModerationToggleRow";

import type {
    AdminStackParamList,
} from "../../../../navigation/types";

type NavigationProp =
    NativeStackNavigationProp<
        AdminStackParamList
    >;

export default function AdminAiModerationConfigScreen() {
    const navigation =
        useNavigation<NavigationProp>();

    const [
        enabled,
        setEnabled,
    ] = useState(true);

    const [
        textEnabled,
        setTextEnabled,
    ] = useState(true);

    const [
        imageEnabled,
        setImageEnabled,
    ] = useState(true);

    const [
        flaggedThreshold,
        setFlaggedThreshold,
    ] = useState("0.65");

    const [
        blockedThreshold,
        setBlockedThreshold,
    ] = useState("0.85");

    const handleSave = () => {
        const flagged =
            Number(flaggedThreshold);

        const blocked =
            Number(blockedThreshold);

        if (
            Number.isNaN(flagged) ||
            Number.isNaN(blocked) ||
            flagged < 0 ||
            blocked > 1 ||
            flagged >= blocked
        ) {
            Alert.alert(
                "Ngưỡng không hợp lệ",
                "FLAGGED phải nhỏ hơn BLOCKED và các giá trị phải nằm trong khoảng 0 đến 1.",
            );

            return;
        }

        Alert.alert(
            "Lưu cấu hình AI",
            "Thay đổi threshold có thể ảnh hưởng trực tiếp đến kết quả kiểm duyệt. Tiếp tục?",
            [
                {
                    text: "Hủy",
                    style: "cancel",
                },
                {
                    text: "Lưu",
                    onPress: () => {
                        console.log(
                            "SAVE AI MODERATION CONFIG",
                            {
                                enabled,
                                textEnabled,
                                imageEnabled,
                                flaggedThreshold:
                                    flagged,
                                blockedThreshold:
                                    blocked,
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
                title="Cấu hình AI Moderation"
                subtitle="Kiểm soát chính sách kiểm duyệt AI"
                onBack={() => {
                    navigation.goBack();
                }}
            />

            <AdminScreenContainer>
                <AdminSection
                    title="Trạng thái"
                >
                    <AdminAiModerationStatusCard
                        enabled={enabled}
                        textEnabled={
                            textEnabled
                        }
                        imageEnabled={
                            imageEnabled
                        }
                    />
                </AdminSection>

                <AdminSection
                    title="Kiểm duyệt"
                >
                    <View className="overflow-hidden rounded-2xl border border-border bg-white">
                        <AdminAiModerationToggleRow
                            title="AI Moderation"
                            description="Công tắc tổng của hệ thống kiểm duyệt tự động."
                            value={enabled}
                            onValueChange={
                                setEnabled
                            }
                        />

                        <AdminAiModerationToggleRow
                            title="Văn bản"
                            description="Phân tích toxicity, threat, insult, spam và nội dung liên quan."
                            value={
                                textEnabled
                            }
                            onValueChange={
                                setTextEnabled
                            }
                        />

                        <AdminAiModerationToggleRow
                            title="Hình ảnh"
                            description="Phân tích nội dung người lớn, bạo lực và các dấu hiệu nguy hiểm."
                            value={
                                imageEnabled
                            }
                            showDivider={
                                false
                            }
                            onValueChange={
                                setImageEnabled
                            }
                        />
                    </View>
                </AdminSection>

                <AdminSection
                    title="Ngưỡng quyết định"
                    description="Áp dụng cho confidence score tổng hợp"
                >
                    <View className="gap-4">
                        <AdminAiModerationNumberField
                            label="FLAGGED threshold"
                            value={
                                flaggedThreshold
                            }
                            helper="Hiện tại service sử dụng 0.65."
                            onChangeText={
                                setFlaggedThreshold
                            }
                        />

                        <AdminAiModerationNumberField
                            label="BLOCKED threshold"
                            value={
                                blockedThreshold
                            }
                            helper="Hiện tại service sử dụng 0.85."
                            onChangeText={
                                setBlockedThreshold
                            }
                        />
                    </View>
                </AdminSection>

                <AdminSection
                    title="Chi tiết"
                    description="Cấu hình riêng theo từng loại nội dung"
                >
                    <View className="overflow-hidden rounded-2xl border border-border bg-white">
                        <AdminAiModerationConfigItem
                            title="Text Moderation"
                            description="Detoxify, PhoBERT và keyword rules."
                            summary="FLAGGED ≥ 0.65"
                            onPress={() => {
                                navigation.navigate(
                                    "AdminAiTextModerationConfig",
                                );
                            }}
                        />

                        <AdminAiModerationConfigItem
                            title="Image Moderation"
                            description="NudeNet, CLIP và xử lý false positive."
                            summary="Adult · Violence · Blood · Weapon"
                            showDivider={false}
                            onPress={() => {
                                navigation.navigate(
                                    "AdminAiImageModerationConfig",
                                );
                            }}
                        />
                    </View>
                </AdminSection>

                <AdminSection
                    title="Lưu"
                >
                    <AdminAiModerationSavePanel
                        onSave={
                            handleSave
                        }
                    />
                </AdminSection>
            </AdminScreenContainer>
        </AdminLayout>
    );
}
