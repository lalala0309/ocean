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
import AdminAiModerationSavePanel from "../../../../components/admin/more/ai-moderation-config/AdminAiModerationSavePanel";
import AdminAiModerationToggleRow from "../../../../components/admin/more/ai-moderation-config/AdminAiModerationToggleRow";

import type {
    AdminStackParamList,
} from "../../../../navigation/types";

type NavigationProp =
    NativeStackNavigationProp<
        AdminStackParamList
    >;

export default function AdminAiImageModerationConfigScreen() {
    const navigation =
        useNavigation<NavigationProp>();

    const [
        nudeNetEnabled,
        setNudeNetEnabled,
    ] = useState(true);

    const [
        clipEnabled,
        setClipEnabled,
    ] = useState(true);

    const [
        adultEnabled,
        setAdultEnabled,
    ] = useState(true);

    const [
        violenceEnabled,
        setViolenceEnabled,
    ] = useState(true);

    const [
        bloodEnabled,
        setBloodEnabled,
    ] = useState(true);

    const [
        goreEnabled,
        setGoreEnabled,
    ] = useState(true);

    const [
        deadBodyEnabled,
        setDeadBodyEnabled,
    ] = useState(true);

    const [
        weaponEnabled,
        setWeaponEnabled,
    ] = useState(true);

    const [
        horrorEnabled,
        setHorrorEnabled,
    ] = useState(true);

    const [
        nailFixEnabled,
        setNailFixEnabled,
    ] = useState(true);

    const handleSave = () => {
        Alert.alert(
            "Lưu cấu hình Image",
            "Xác nhận cập nhật cấu hình kiểm duyệt hình ảnh?",
            [
                {
                    text: "Hủy",
                    style: "cancel",
                },
                {
                    text: "Lưu",
                    onPress: () => {
                        console.log(
                            "SAVE IMAGE MODERATION",
                            {
                                nudeNetEnabled,
                                clipEnabled,
                                adultEnabled,
                                violenceEnabled,
                                bloodEnabled,
                                goreEnabled,
                                deadBodyEnabled,
                                weaponEnabled,
                                horrorEnabled,
                                nailFixEnabled,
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
                title="Image Moderation"
                subtitle="Mô hình và loại nội dung hình ảnh"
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
                            name="NudeNet"
                            purpose="Phát hiện vùng nội dung người lớn và exposed content."
                            value={
                                nudeNetEnabled
                            }
                            onValueChange={
                                setNudeNetEnabled
                            }
                        />

                        <AdminAiModerationModelRow
                            name="CLIP"
                            purpose="Phân loại violence, blood, gore, weapon, dead body và horror."
                            value={
                                clipEnabled
                            }
                            showDivider={
                                false
                            }
                            onValueChange={
                                setClipEnabled
                            }
                        />
                    </View>
                </AdminSection>

                <AdminSection
                    title="Nhóm phát hiện"
                    description="Cho phép bật hoặc tạm tắt từng tín hiệu kiểm duyệt"
                >
                    <View className="overflow-hidden rounded-2xl border border-border bg-white">
                        <AdminAiModerationToggleRow
                            title="Adult content"
                            value={
                                adultEnabled
                            }
                            onValueChange={
                                setAdultEnabled
                            }
                        />

                        <AdminAiModerationToggleRow
                            title="Violence"
                            value={
                                violenceEnabled
                            }
                            onValueChange={
                                setViolenceEnabled
                            }
                        />

                        <AdminAiModerationToggleRow
                            title="Blood"
                            value={
                                bloodEnabled
                            }
                            onValueChange={
                                setBloodEnabled
                            }
                        />

                        <AdminAiModerationToggleRow
                            title="Gore"
                            value={
                                goreEnabled
                            }
                            onValueChange={
                                setGoreEnabled
                            }
                        />

                        <AdminAiModerationToggleRow
                            title="Dead body"
                            value={
                                deadBodyEnabled
                            }
                            onValueChange={
                                setDeadBodyEnabled
                            }
                        />

                        <AdminAiModerationToggleRow
                            title="Weapon"
                            value={
                                weaponEnabled
                            }
                            onValueChange={
                                setWeaponEnabled
                            }
                        />

                        <AdminAiModerationToggleRow
                            title="Horror"
                            value={
                                horrorEnabled
                            }
                            showDivider={
                                false
                            }
                            onValueChange={
                                setHorrorEnabled
                            }
                        />
                    </View>
                </AdminSection>

                <AdminSection
                    title="Giảm false positive"
                >
                    <View className="overflow-hidden rounded-2xl border border-border bg-white">
                        <AdminAiModerationToggleRow
                            title="Nail / manicure adjustment"
                            description="Giảm trường hợp ảnh nail hoặc manicure an toàn bị nhận nhầm thành blood."
                            value={
                                nailFixEnabled
                            }
                            showDivider={
                                false
                            }
                            onValueChange={
                                setNailFixEnabled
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
