import { type RouteProp, useRoute } from "@react-navigation/native";
import { KeyboardAvoidingView, Platform } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import WorkChatRoomView from "../../../components/chat/WorkChatRoomView";
import StaffHeader from "../../../components/staff/StaffHeader";
import type { StaffStackParamList } from "../../../navigation/types";

// Chi tiết một phòng chat của nhân viên. Logic nằm trong WorkChatRoomView.
export default function StaffChatDetailScreen() {
    const route =
        useRoute<RouteProp<StaffStackParamList, "StaffChatDetail">>();
    const { roomId, roomName, roomType, avatarUrl } = route.params;

    return (
        <SafeAreaView edges={["top", "left", "right"]} className="flex-1 bg-[#F7F3F0]">
            <StaffHeader />
            <KeyboardAvoidingView
                className="flex-1"
                behavior={Platform.OS === "ios" ? "padding" : "height"}
                keyboardVerticalOffset={0}
            >
                <WorkChatRoomView
                    key={roomId}
                    viewer="STAFF"
                    roomId={Number(roomId)}
                    roomName={roomName || "Đoạn chat"}
                    roomType={roomType}
                    avatarUrl={avatarUrl}
                />
            </KeyboardAvoidingView>
        </SafeAreaView>
    );
}
