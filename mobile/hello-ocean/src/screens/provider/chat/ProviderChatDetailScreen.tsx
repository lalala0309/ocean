import { type RouteProp, useRoute } from "@react-navigation/native";

import WorkChatRoomView from "../../../components/chat/WorkChatRoomView";
import ProviderHeader from "../../../components/provider/ProviderHeader";
import ProviderLayout from "../../../layouts/ProviderLayout";
import type { ProviderStackParamList } from "../../../navigation/types";

// Chi tiết một phòng chat của provider. Logic nằm trong WorkChatRoomView.
export default function ProviderChatDetailScreen() {
    const route =
        useRoute<RouteProp<ProviderStackParamList, "ProviderChatDetail">>();
    const { roomId, roomName, roomType, avatarUrl } = route.params;

    return (
        <ProviderLayout>
            <ProviderHeader />
            <WorkChatRoomView
                key={roomId}
                viewer="PROVIDER"
                roomId={Number(roomId)}
                roomName={roomName || "Đoạn chat"}
                roomType={roomType}
                avatarUrl={avatarUrl}
            />
        </ProviderLayout>
    );
}
