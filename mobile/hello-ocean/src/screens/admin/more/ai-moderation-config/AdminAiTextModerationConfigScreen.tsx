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

import AdminAiModerationModelRow from "../../../../components/admin/more/ai-moderation-config/AdminAiModerationModelRow";
import AdminAiModerationNumberField from "../../../../components/admin/more/ai-moderation-config/AdminAiModerationNumberField";
import AdminAiModerationSavePanel from "../../../../components/admin/more/ai-moderation-config/AdminAiModerationSavePanel";

import type {
    AdminStackParamList,
} from "../../../../navigation/types";

type NavigationProp =
    NativeStackNavigationProp<
        AdminStackParamList
    >;

export default function AdminAiTextModerationConfigScreen() {
    const navigation =
        useNavigation<NavigationProp>();

    const [
        detoxifyEnabled,
        setDetoxifyEnabled,
    ] = useState(true);

    const [
        phobertEnabled,
        setPhobertEnabled,
    ] = useState(true);

    const [
        keywordEnabled,
        setKeywordEnabled,
    ] = useState(true);

    const [
        toxicScore,
        setToxicScore,
    ] = useState("0.75");

    const [
        toxicInsultScore,
        setToxicInsultScore,
    ] = useState("0.70");

    const [
        threatScore,
        setThreatScore,
    ] = useState("0.85");

    const [
        severeThreatScore,
        setSevereThreatScore,
    ] = useState("0.65");

    const [
        spamScore,
        setSpamScore,
    ] = useState("0.80");

    const handleSave = () => {
        Alert.alert(
            "Lưu cấu hình Text",
            "Xác nhận cập nhật cấu hình kiểm duyệt văn bản?",
            [
                {
                    text: "Hủy",
                    style: "cancel",
                },
                {
                    text: "Lưu",
                    onPress: () => {
                        console.log(
                            "SAVE TEXT MODERATION",
                            {
                                detoxifyEnabled,
                                phobertEnabled,
                                keywordEnabled,
                                toxicScore,
                                toxicInsultScore,
                                threatScore,
                                severeThreatScore,
                                spamScore,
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
                title="Text Moderation"
                subtitle="Mô hình và quy tắc văn bản"
                onBack={() => {
                    navigation.goBack();
                }}
            />

            <AdminScreenContainer>
                <AdminSection
                    title="Mô hình"
                >
                    <View className="overflow-hidden rounded-2xl border border-border bg-white">
                        <AdminAiModerationModelRow
                            name="Detoxify"
                            purpose="Phân tích toxicity, threat, insult và các tín hiệu tiếng Anh."
                            value={
                                detoxifyEnabled
                            }
                            onValueChange={
                                setDetoxifyEnabled
                            }
                        />

                        <AdminAiModerationModelRow
                            name="PhoBERT"
                            purpose="Phân loại nội dung tiếng Việt."
                            value={
                                phobertEnabled
                            }
                            onValueChange={
                                setPhobertEnabled
                            }
                        />

                        <AdminAiModerationModelRow
                            name="Keyword Rules"
                            purpose="Bổ sung luật toxic, threat và spam tiếng Việt."
                            value={
                                keywordEnabled
                            }
                            showDivider={
                                false
                            }
                            onValueChange={
                                setKeywordEnabled
                            }
                        />
                    </View>
                </AdminSection>

                <AdminSection
                    title="Keyword weights"
                    description="Điểm tối thiểu được gán khi từ khóa tương ứng xuất hiện"
                >
                    <View className="gap-4">
                        <AdminAiModerationNumberField
                            label="Toxicity"
                            value={toxicScore}
                            helper="Hiện tại: 0.75"
                            onChangeText={
                                setToxicScore
                            }
                        />

                        <AdminAiModerationNumberField
                            label="Insult từ toxic keyword"
                            value={
                                toxicInsultScore
                            }
                            helper="Hiện tại: 0.70"
                            onChangeText={
                                setToxicInsultScore
                            }
                        />

                        <AdminAiModerationNumberField
                            label="Threat"
                            value={
                                threatScore
                            }
                            helper="Hiện tại: 0.85"
                            onChangeText={
                                setThreatScore
                            }
                        />

                        <AdminAiModerationNumberField
                            label="Severe toxicity từ threat"
                            value={
                                severeThreatScore
                            }
                            helper="Hiện tại: 0.65"
                            onChangeText={
                                setSevereThreatScore
                            }
                        />

                        <AdminAiModerationNumberField
                            label="Spam"
                            value={spamScore}
                            helper="Hiện tại: 0.80"
                            onChangeText={
                                setSpamScore
                            }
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
