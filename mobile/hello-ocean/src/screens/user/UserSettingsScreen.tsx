import { useEffect, useRef, useState } from "react";
import {
    Alert,
    Pressable,
    ScrollView,
    Text,
    View,
} from "react-native";
import {
    ChevronDown,
    ChevronUp,
    Info,
    LockKeyhole,
    UserRoundX,
} from "lucide-react-native";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import type { UserStackParamList } from "../../navigation/types";
import {
    ProfilePage,
    CARD,
    TEAL,
} from "../../components/profile/ProfileUi";
import ChangePasswordSection from "../../components/profile/ChangePasswordSection";
import DeleteAccountSection from "../../components/profile/DeleteAccountSection";

type Props = NativeStackScreenProps<
    UserStackParamList,
    "UserSettings"
>;

type Section = "password" | "delete" | null;

export default function UserSettingsScreen({ navigation }: Props) {
    const [section, setSection] = useState<Section>(null);
    const [busy, setBusy] = useState(false);
    const busyRef = useRef(false);

    const handleBusyChange = (value: boolean) => {
        busyRef.current = value;
        setBusy(value);
    };

    const passwordOpen = section === "password";
    const deleteOpen = section === "delete";

    const toggleSection = (value: Section) => {
        if (busyRef.current) return;

        setSection(current =>
            current === value ? null : value
        );
    };

    const back = () => {
        if (busyRef.current) return;

        navigation.navigate("UserTabs", {
            openProfileDrawer: true,
        });
    };

    // Ngăn rời màn hình khi đang xử lý yêu cầu tài khoản.
    useEffect(() => {
        return navigation.addListener(
            "beforeRemove",
            event => {
                if (
                    busyRef.current &&
                    ["GO_BACK", "POP", "POP_TO_TOP"].includes(
                        event.data.action.type
                    )
                ) {
                    event.preventDefault();

                    Alert.alert(
                        "Thông báo",
                        "Đang xử lý yêu cầu tài khoản."
                    );
                }
            }
        );
    }, [navigation]);

    return (
        <ProfilePage
            title="Bảo mật tài khoản"
            onBack={back}
            keyboard
        >
            <ScrollView
                style={{ flex: 1 }}
                contentContainerStyle={{
                    padding: 8,
                    gap: 14,
                    paddingBottom: 24,
                }}
                keyboardShouldPersistTaps="handled"
                showsVerticalScrollIndicator={false}
            >
                {/* Đăng nhập và bảo mật */}
                <View className="gap-2">
                    <View className="gap-1 px-1">
                        <Text className="text-[13px] font-bold text-[#2F416D]">
                            Đăng nhập và bảo mật
                        </Text>

                        <Text className="text-[11px] leading-[16px] text-[#64748B]">
                            Quản lý thông tin đăng nhập và bảo vệ
                            tài khoản của bạn.
                        </Text>
                    </View>

                    <View className={`${CARD} overflow-hidden`}>
                        <View className="gap-3 p-3">
                            <View className="flex-row items-center gap-3">
                                <View
                                    className="
                                        h-10 w-10 items-center
                                        justify-center rounded-lg
                                        bg-[#EDF2F6]
                                    "
                                >
                                    <LockKeyhole
                                        size={20}
                                        color={TEAL}
                                        strokeWidth={1.8}
                                    />
                                </View>

                                <View className="flex-1 gap-1">
                                    <Text className="text-[13px] font-semibold text-[#2F416D]">
                                        Mật khẩu đăng nhập
                                    </Text>

                                    <Text className="text-[11px] leading-[16px] text-[#64748B]">
                                        Thay đổi mật khẩu để bảo vệ
                                        tài khoản của bạn.
                                    </Text>
                                </View>
                            </View>

                            <View className="h-px bg-[#E8EEF3]" />

                            <Pressable
                                disabled={busy}
                                onPress={() =>
                                    toggleSection("password")
                                }
                                className={`
                                    flex-row items-center
                                    justify-center gap-2
                                    rounded-md border py-2.5
                                    ${
                                        passwordOpen
                                            ? "border-[#587C8D] bg-[#EDF2F6]"
                                            : "border-[#CBD9E6] bg-[#F5F8FA]"
                                    }
                                    ${busy ? "opacity-50" : ""}
                                `}
                            >
                                <Text className="text-[12px] font-semibold text-[#2F416D]">
                                    {passwordOpen
                                        ? "Thu gọn"
                                        : "Đổi mật khẩu"}
                                </Text>

                                {passwordOpen ? (
                                    <ChevronUp
                                        size={15}
                                        color="#2F416D"
                                    />
                                ) : (
                                    <ChevronDown
                                        size={15}
                                        color="#2F416D"
                                    />
                                )}
                            </Pressable>
                        </View>

                        {passwordOpen && (
                            <View className="border-t border-[#E8EEF3] p-3">
                                <ChangePasswordSection onBusyChange={handleBusyChange} />
                            </View>
                        )}
                    </View>
                </View>

                {/* Quản lý tài khoản */}
                <View className="gap-2">
                    <View className="gap-1 px-1">
                        <Text className="text-[13px] font-bold text-[#2F416D]">
                            Quản lý tài khoản
                        </Text>

                        <Text className="text-[11px] leading-[16px] text-[#64748B]">
                            Quản lý việc duy trì và sử dụng
                            tài khoản Ocean.
                        </Text>
                    </View>

                    <View className={`${CARD} overflow-hidden`}>
                        <View className="gap-3 p-3">
                            <View className="flex-row items-center gap-3">
                                <View
                                    className="
                                        h-10 w-10 items-center
                                        justify-center rounded-lg
                                        bg-[#FEF2F2]
                                    "
                                >
                                    <UserRoundX
                                        size={20}
                                        color="#DC2626"
                                        strokeWidth={1.8}
                                    />
                                </View>

                                <View className="flex-1 gap-1">
                                    <Text className="text-[13px] font-semibold text-[#2F416D]">
                                        Xóa tài khoản
                                    </Text>

                                    <Text className="text-[11px] leading-[16px] text-[#64748B]">
                                        Yêu cầu chấm dứt sử dụng
                                        tài khoản Ocean.
                                    </Text>
                                </View>
                            </View>

                            {/* Thông tin điều kiện xóa */}
                            <View
                                className="
                                    flex-row items-start gap-2
                                    rounded-md border
                                    border-[#E2E8F0]
                                    bg-[#F8FAFC] p-2.5
                                "
                            >
                                <Info
                                    size={15}
                                    color="#64748B"
                                    strokeWidth={1.8}
                                />

                                <Text
                                    className="
                                        flex-1 text-[11px]
                                        leading-[17px]
                                        text-[#64748B]
                                    "
                                >
                                    Tài khoản cần đáp ứng các điều kiện
                                    của hệ thống trước khi có thể
                                    thực hiện xóa.
                                </Text>
                            </View>

                            <Pressable
                                disabled={busy}
                                onPress={() =>
                                    toggleSection("delete")
                                }
                                className={`
                                    flex-row items-center
                                    justify-center gap-2
                                    rounded-md border py-2.5
                                    ${
                                        deleteOpen
                                            ? "border-[#FCA5A5] bg-[#FEF2F2]"
                                            : "border-[#FECACA] bg-white"
                                    }
                                    ${busy ? "opacity-50" : ""}
                                `}
                            >
                                <Text className="text-[12px] font-semibold text-[#DC2626]">
                                    {deleteOpen
                                        ? "Thu gọn"
                                        : "Yêu cầu xóa tài khoản"}
                                </Text>

                                {deleteOpen ? (
                                    <ChevronUp
                                        size={15}
                                        color="#DC2626"
                                    />
                                ) : (
                                    <ChevronDown
                                        size={15}
                                        color="#DC2626"
                                    />
                                )}
                            </Pressable>
                        </View>

                        {deleteOpen && (
                            <View className="border-t border-[#E8EEF3] p-3">
                                <DeleteAccountSection
                                    onBusyChange={handleBusyChange}
                                />
                            </View>
                        )}
                    </View>
                </View>
            </ScrollView>
        </ProfilePage>
    );
}