import {
    apiDate,
} from "../../utils/dateTime";

import React, {
    useEffect,
    useState,
} from "react";

import {
    Image,
    Modal,
    Pressable,
    StyleSheet,
    Text,
    View,
} from "react-native";

import {
    SafeAreaView,
} from "react-native-safe-area-context";

import {
    Mic,
    MicOff,
    PhoneOff,
    UserRound,
    Volume2,
} from "lucide-react-native";

import type {
    CallSession,
} from "../../api/CallApi";

import {
    resolveComplaintAssetUrl,
} from "../../api/ComplaintApi";


// ============================================================
// TYPES
// ============================================================

type Props = {
    call: CallSession | null;
    currentUserId: number;
    remote: any;
    busy: boolean;
    connected: boolean;
    connection: string;
    error: string;
    muted: boolean;
    speaker: boolean;
    speakerBusy: boolean;
    micPrompt: boolean;
    finished: string;
    accept: () => void;
    reject: () => void;
    cancel: () => void;
    end: () => void;
    toggleMute: () => void;
    toggleSpeaker: () => void;
    children?: React.ReactNode;
};


// ============================================================
// HELPERS
// ============================================================

/**
 * Định dạng thời lượng cuộc gọi theo phút và giây.
 */
function duration(value: number): string {
    const minutes = Math.floor(value / 60);
    const seconds = value % 60;

    return (
        `${String(minutes).padStart(2, "0")}:` +
        `${String(seconds).padStart(2, "0")}`
    );
}


// ============================================================
// CALL PANEL
// ============================================================

export default function CallPanel(p: Props) {
    const [now, setNow] = useState(Date.now());

    // Cập nhật thời lượng khi cuộc gọi được chấp nhận.
    useEffect(() => {
        if (p.call?.status !== "ACCEPTED") {
            return;
        }

        setNow(Date.now());

        const timer = setInterval(() => {
            setNow(Date.now());
        }, 1000);

        return () => {
            clearInterval(timer);
        };
    }, [
        p.call?.callSessionId,
        p.call?.status,
    ]);


    // Hiển thị thông báo sau khi cuộc gọi kết thúc.
    if (!p.call) {
        if (!p.finished) {
            return null;
        }

        return (
            <View
                pointerEvents="none"
                className="absolute bottom-24 left-5 right-5 z-50 items-center"
            >
                <Text className="rounded-lg bg-slate-900 px-4 py-3 text-[13px] text-white">
                    {p.finished}
                </Text>
            </View>
        );
    }


    // ========================================================
    // CALL STATE
    // ========================================================

    const call = p.call;

    const accepted =
        call.status === "ACCEPTED";

    const incoming =
        !accepted &&
        Number(call.receiverId) === p.currentUserId;

    const acceptedAt = apiDate(
        call.acceptedAt || "",
    ).getTime();

    const elapsed = Number.isFinite(acceptedAt)
        ? Math.max(
            0,
            Math.floor((now - acceptedAt) / 1000),
        )
        : 0;

    const uri = resolveComplaintAssetUrl(
        p.remote?.avatarUrl,
    );

    const name =
        p.remote?.fullName ||
        p.remote?.name ||
        p.remote?.displayName ||
        "Người dùng Ocean";

    const disabled =
        p.busy || !p.connected;

    const audioReady =
        accepted &&
        p.connection === "CONNECTED";

    const showPrompt =
        accepted &&
        p.micPrompt &&
        !audioReady;


    /**
     * Xác định nội dung trạng thái kết nối cuộc gọi.
     */
    const getConnectionStatus = (): string => {
        if (!p.connected) {
            return "Đang kết nối lại máy chủ";
        }

        if (accepted) {
            switch (p.connection) {
                case "CONNECTED":
                    return "Âm thanh đã kết nối";

                case "PREPARING":
                    return "Đang chuẩn bị âm thanh";

                case "FAILED":
                    return "Không thiết lập được âm thanh";

                default:
                    return "Đang thiết lập âm thanh";
            }
        }

        if (p.busy) {
            return "Đang xử lý...";
        }

        return "Cuộc gọi Ocean";
    };


    /**
     * Thực hiện thao tác kết thúc, từ chối hoặc hủy cuộc gọi.
     */
    const handleHangup = () => {
        if (accepted) {
            p.end();
            return;
        }

        if (incoming) {
            p.reject();
            return;
        }

        p.cancel();
    };


    // ========================================================
    // RENDER
    // ========================================================

    return (
        <Modal
            visible
            animationType="fade"
            presentationStyle="fullScreen"
            onRequestClose={() => { }}
        >
            <SafeAreaView
                style={styles.container}
                edges={["top", "bottom"]}
            >
                <View style={styles.content}>

                    {/* Tiêu đề cuộc gọi */}
                    <View className="items-center px-4 pt-4 pb-2">
                        <Text className="text-[14px] font-medium text-white">
                            Cuộc gọi Ocean
                        </Text>
                    </View>

                    {/* Thông tin người tham gia cuộc gọi */}
                    <View className="flex-1 items-center justify-center gap-3 px-5">

                        <View className="h-24 w-24 items-center justify-center overflow-hidden rounded-full bg-[#CBD9E6]">
                            {uri ? (
                                <Image
                                    source={{ uri }}
                                    className="h-full w-full"
                                />
                            ) : (
                                <UserRound
                                    size={42}
                                    color="#2F416D"
                                />
                            )}
                        </View>

                        {!accepted && (
                            <Text className="text-[14px] text-[#CBD9E6]">
                                {incoming
                                    ? "Cuộc gọi đến"
                                    : "Đang gọi đi"}
                            </Text>
                        )}

                        <Text className="text-center text-[24px] font-semibold text-white">
                            {name}
                        </Text>

                        <Text className="text-[13px] text-[#CBD9E6]">
                            Đơn #{call.bookingId}
                        </Text>

                        {/* Thời lượng cuộc gọi */}
                        {accepted && (
                            <Text className="text-[24px] font-semibold text-white">
                                {duration(elapsed)}
                            </Text>
                        )}

                        {/* Trạng thái kết nối âm thanh */}
                        <Text className="text-center text-[13px] text-[#CBD9E6]">
                            {getConnectionStatus()}
                        </Text>

                        {/* Thông báo lỗi cuộc gọi */}
                        {!!p.error && (
                            <Text className="rounded-lg bg-white/10 p-3 text-center text-[13px] text-white">
                                {p.error}
                            </Text>
                        )}

                    </View>

                    {/* Các nút điều khiển cuộc gọi */}
                    <View style={styles.controls}>

                        {/* Bật hoặc tắt microphone */}
                        {audioReady && (
                            <Pressable
                                accessibilityRole="button"
                                accessibilityLabel={
                                    p.muted
                                        ? "Bật mic"
                                        : "Tắt mic"
                                }
                                onPress={p.toggleMute}
                                style={styles.control}
                            >
                                <View
                                    style={[
                                        styles.circle,
                                        p.muted && styles.selected,
                                    ]}
                                >
                                    {p.muted ? (
                                        <MicOff
                                            color="#2F416D"
                                            size={23}
                                        />
                                    ) : (
                                        <Mic
                                            color="#FFFFFF"
                                            size={23}
                                        />
                                    )}
                                </View>

                                <Text style={styles.label}>
                                    {p.muted
                                        ? "Bật mic"
                                        : "Tắt mic"}
                                </Text>
                            </Pressable>
                        )}

                        {/* Kết thúc, từ chối hoặc hủy cuộc gọi */}
                        <Pressable
                            accessibilityRole="button"
                            disabled={disabled}
                            onPress={handleHangup}
                            style={[
                                styles.control,
                                incoming && styles.incomingControl,
                                disabled && styles.disabledControl,
                            ]}
                        >
                            <View
                                style={[
                                    styles.circle,
                                    styles.hangup,
                                    !accepted && styles.pendingHangup,
                                ]}
                            >
                                <PhoneOff
                                    color="#FFFFFF"
                                    size={26}
                                />
                            </View>

                            <Text style={styles.label}>
                                {accepted
                                    ? "Kết thúc"
                                    : incoming
                                        ? "Từ chối"
                                        : "Hủy gọi"}
                            </Text>
                        </Pressable>

                        {/* Bật hoặc tắt loa ngoài */}
                        {audioReady && (
                            <Pressable
                                accessibilityRole="button"
                                accessibilityLabel={
                                    p.speaker
                                        ? "Tắt loa ngoài"
                                        : "Bật loa ngoài"
                                }
                                accessibilityState={{
                                    selected: p.speaker,
                                    disabled: p.speakerBusy,
                                }}
                                disabled={p.speakerBusy}
                                onPress={p.toggleSpeaker}
                                style={[
                                    styles.control,
                                    p.speakerBusy &&
                                    styles.disabledControl,
                                ]}
                            >
                                <View
                                    style={[
                                        styles.circle,
                                        p.speaker && styles.selected,
                                    ]}
                                >
                                    <Volume2
                                        color={
                                            p.speaker
                                                ? "#2F416D"
                                                : "#FFFFFF"
                                        }
                                        size={24}
                                    />
                                </View>

                                <Text style={styles.label}>
                                    Loa ngoài
                                </Text>
                            </Pressable>
                        )}

                        {/* Dành vị trí cho nút chấp nhận cuộc gọi */}
                        {incoming && (
                            <View style={styles.acceptPlaceholder} />
                        )}

                    </View>

                    {/* Duy trì một WebView ở cùng vị trí trong suốt phiên gọi */}
                    <View
                        collapsable={false}
                        style={[
                            styles.engineSlot,
                            showPrompt
                                ? styles.promptSlot
                                : incoming
                                    ? styles.acceptSlot
                                    : styles.micHidden,
                        ]}
                        pointerEvents={
                            incoming || showPrompt
                                ? "auto"
                                : "none"
                        }
                        accessibilityViewIsModal={showPrompt}
                        importantForAccessibility={
                            incoming || showPrompt
                                ? "auto"
                                : "no-hide-descendants"
                        }
                    >
                        {p.children}
                    </View>

                </View>
            </SafeAreaView>
        </Modal>
    );
}


// ============================================================
// STYLES
// ============================================================

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: "#2F416D",
    },

    content: {
        flex: 1,
    },

    controls: {
        flexDirection: "row",
        alignItems: "flex-start",
        justifyContent: "center",
        gap: 20,
        paddingHorizontal: 12,
        paddingBottom: 32,
        minHeight: 122,
    },

    control: {
        width: 88,
        alignItems: "center",
        gap: 8,
    },

    incomingControl: {
        paddingTop: 6,
    },

    disabledControl: {
        opacity: 0.5,
    },

    circle: {
        width: 56,
        height: 56,
        borderRadius: 28,
        alignItems: "center",
        justifyContent: "center",
        backgroundColor: "#587C8D",
    },

    selected: {
        backgroundColor: "#CBD9E6",
    },

    hangup: {
        width: 64,
        height: 64,
        borderRadius: 32,
        backgroundColor: "#DC2626",
    },

    pendingHangup: {
        width: 56,
        height: 56,
        borderRadius: 28,
    },

    label: {
        fontSize: 12,
        color: "#FFFFFF",
    },

    acceptPlaceholder: {
        width: 112,
        height: 90,
    },

    // Vùng chứa WebView xử lý âm thanh cuộc gọi.
    engineSlot: {
        position: "absolute",
        overflow: "hidden",
    },

    // Vị trí hiển thị nút chấp nhận cuộc gọi đến.
    acceptSlot: {
        left: "50%",
        marginLeft: -2,
        width: 112,
        height: 90,
        bottom: 32,
        opacity: 1,
        zIndex: 30,
        elevation: 30,
    },

    // Vùng hiển thị yêu cầu cấp quyền microphone.
    promptSlot: {
        top: 0,
        bottom: 0,
        left: 0,
        right: 0,
        opacity: 1,
        zIndex: 100,
        elevation: 100,
        backgroundColor: "rgba(0,0,0,0.40)",
    },

    // Ẩn WebView nhưng không hủy phiên xử lý âm thanh.
    micHidden: {
        width: 112,
        height: 90,
        bottom: 0,
        right: 0,
        opacity: 0,
        zIndex: 0,
    },
});
