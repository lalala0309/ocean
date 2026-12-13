import { useNavigation } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { SafeAreaView } from "react-native-safe-area-context";

import WorkChatRoomList from "../../../components/chat/WorkChatRoomList";
import StaffHeader from "../../../components/staff/StaffHeader";
import type { StaffStackParamList } from "../../../navigation/types";

// Danh sách phòng chat của nhân viên: nhóm nội bộ, nhà cung cấp, khách theo đơn.
export default function StaffMessagesScreen() {
    const navigation =
        useNavigation<NativeStackNavigationProp<StaffStackParamList>>();

    return (
        <SafeAreaView edges={["top", "left", "right"]} className="flex-1 bg-[#F5EFEB]">
            <WorkChatRoomList
                viewer="STAFF"
                header={<StaffHeader />}
                onOpenRoom={(params) => navigation.navigate("StaffChatDetail", params)}
            />
        </SafeAreaView>
    );
}
