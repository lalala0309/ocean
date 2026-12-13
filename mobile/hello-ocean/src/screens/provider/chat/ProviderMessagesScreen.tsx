import { useNavigation } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";

import WorkChatRoomList from "../../../components/chat/WorkChatRoomList";
import ProviderHeader from "../../../components/provider/ProviderHeader";
import ProviderLayout from "../../../layouts/ProviderLayout";
import type { ProviderStackParamList } from "../../../navigation/types";

// Danh sách phòng chat của provider (cá nhân và tổ chức).
// Toàn bộ logic nằm trong WorkChatRoomList (dùng chung với nhân viên).
export default function ProviderMessagesScreen() {
    const navigation =
        useNavigation<NativeStackNavigationProp<ProviderStackParamList>>();

    return (
        <ProviderLayout>
            <WorkChatRoomList
                viewer="PROVIDER"
                header={<ProviderHeader />}
                onOpenRoom={(params) => navigation.navigate("ProviderChatDetail", params)}
            />
        </ProviderLayout>
    );
}
