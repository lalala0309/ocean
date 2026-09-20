import React, {
    useContext,
    useEffect,
    useRef,
    useState,
} from "react";

import {
    ActivityIndicator,
    Alert,
    FlatList,
    Image,
    KeyboardAvoidingView,
    Platform,
    Pressable,
    Text,
    TextInput,
    View,
} from "react-native";

import {
    RouteProp,
    useRoute,
    useNavigation,
} from "@react-navigation/native";

import { Ionicons } from "@expo/vector-icons";

import * as ImagePicker from "expo-image-picker";

import type {
    Client,
    IMessage,
    StompSubscription,
} from "@stomp/stompjs";

import {
    createChatClient,
} from "../../../websocket/ChatSocket";

import {
    getRoomMessagesPage,
    markRoomAsRead,
    revokeMessage,
    uploadChatImages,
    type ChatMessage,
} from "../../../api/ChatApi";

import StaffHeader from "../../../components/staff/StaffHeader";

import {
    AuthContext,
} from "../../../contexts/AuthContext";

import type {
    StaffStackParamList,
} from "../../../navigation/types";

import {
    SafeAreaView,
} from "react-native-safe-area-context";

type StaffChatDetailRouteProp =
    RouteProp<
        StaffStackParamList,
        "StaffChatDetail"
    >;

const API_BASE_URL =
    process.env.EXPO_PUBLIC_API_URL ??
    "http://192.168.1.2:8080";

export default function StaffChatDetailScreen() {
    const route =
        useRoute<StaffChatDetailRouteProp>();

    const navigation = useNavigation();

    const auth =
        useContext(AuthContext);

    const user =
        auth?.user;

    const {
        roomId,
        roomName,
        roomType,
        avatarUrl,
    } = route.params;

    const [
        messages,
        setMessages,
    ] = useState<ChatMessage[]>([]);

    const [
        messageInput,
        setMessageInput,
    ] = useState("");

    const [
        replyingTo,
        setReplyingTo,
    ] = useState<ChatMessage | null>(
        null,
    );

    const [
        isUploadingImage,
        setIsUploadingImage,
    ] = useState(false);

    const [
        isLoading,
        setIsLoading,
    ] = useState(true);

    const [
        errorMessage,
        setErrorMessage,
    ] = useState<string | null>(
        null,
    );

    const [
        wsConnected,
        setWsConnected,
    ] = useState(false);

    const [
        lastReadByOtherAt,
        setLastReadByOtherAt,
    ] = useState<string | null>(null);

    const clientRef =
        useRef<Client | null>(null);

    const roomSubscriptionRef =
        useRef<StompSubscription | null>(
            null,
        );

    const readSubscriptionRef =
        useRef<StompSubscription | null>(
            null,
        );

    const flatListRef =
        useRef<FlatList<ChatMessage> | null>(
            null,
        );

    const getImageUrl = (
        url?: string | null,
    ) => {
        if (!url) {
            return null;
        }

        if (
            url.startsWith("http://") ||
            url.startsWith("https://")
        ) {
            return url;
        }

        return `${API_BASE_URL}${url}`;
    };

    const formatMessageTime = (
        dateValue?: string,
    ) => {
        if (!dateValue) {
            return "";
        }

        return new Date(
            dateValue,
        ).toLocaleTimeString(
            "vi-VN",
            {
                hour: "2-digit",
                minute: "2-digit",
            },
        );
    };

    useEffect(() => {
        const loadMessages =
            async () => {
                if (!user?.authId) {
                    setErrorMessage(
                        "Không tìm thấy thông tin tài khoản.",
                    );

                    setIsLoading(false);
                    return;
                }

                try {
                    setIsLoading(true);
                    setErrorMessage(null);

                    console.log(
                        "LOAD CHAT MESSAGES:",
                        {
                            roomId,
                            userId:
                                user.authId,
                        },
                    );

                    const response =
                        await getRoomMessagesPage(
                            roomId,
                            user.authId,
                            null,
                            20,
                        );

                    console.log(
                        "CHAT MESSAGES PAGE:",
                        response.data,
                    );

                    setMessages(
                        response.data.messages || [],
                    );

                    await markRoomAsRead(
                        roomId,
                        user.authId,
                    );
                } catch (error) {
                    console.error(
                        "LOAD CHAT MESSAGES ERROR:",
                        error,
                    );

                    setErrorMessage(
                        "Không thể tải tin nhắn.",
                    );
                } finally {
                    setIsLoading(false);
                }
            };

        void loadMessages();
    }, [
        roomId,
        user?.authId,
    ]);

    useEffect(() => {
        if (!user?.authId) {
            return;
        }

        console.log(
            "CREATE CHAT WEBSOCKET:",
            {
                userId: user.authId,
                roomId,
            },
        );

        const client =
            createChatClient(
                user.authId,
            );

        client.onConnect = () => {
            console.log(
                "CHAT WEBSOCKET CONNECTED",
            );

            setWsConnected(true);

            roomSubscriptionRef.current =
                client.subscribe(
                    `/topic/chat/rooms/${roomId}`,
                    (
                        frame: IMessage,
                    ) => {
                        console.log(
                            "CHAT ROOM EVENT:",
                            frame.body,
                        );

                        const event =
                            JSON.parse(
                                frame.body,
                            );

                        if (
                            event.eventType ===
                            "NEW_MESSAGE"
                        ) {
                            const newMessage =
                                event.message as ChatMessage;

                            setMessages(
                                (previous) => {
                                    const exists =
                                        previous.some(
                                            (
                                                message,
                                            ) =>
                                                message.messageId ===
                                                newMessage.messageId,
                                        );

                                    if (
                                        exists
                                    ) {
                                        return previous;
                                    }

                                    return [
                                        ...previous,
                                        newMessage,
                                    ];
                                },
                            );
                        }

                        if (
                            event.eventType ===
                            "REVOKED_MESSAGE"
                        ) {
                            const revokedMessage =
                                event.message as ChatMessage;

                            setMessages(
                                (previous) =>
                                    previous.map(
                                        (
                                            message,
                                        ) =>
                                            message.messageId ===
                                            revokedMessage.messageId
                                                ? revokedMessage
                                                : message,
                                    ),
                            );
                        }
                    },
                );

            readSubscriptionRef.current =
                client.subscribe(
                    `/topic/chat/rooms/${roomId}/read`,
                    (
                        frame: IMessage,
                    ) => {
                        const event =
                            JSON.parse(
                                frame.body,
                            );

                        console.log(
                            "CHAT READ EVENT:",
                            event,
                        );

                        if (
                            event.userId ===
                            user.authId
                        ) {
                            return;
                        }

                        setLastReadByOtherAt(
                            event.readAt,
                        );
                    },
                );
        };

        client.onDisconnect =
            () => {
                console.log(
                    "CHAT WEBSOCKET DISCONNECTED",
                );

                setWsConnected(
                    false,
                );
            };

        client.onStompError = (
            frame,
        ) => {
            console.error(
                "CHAT STOMP ERROR:",
                frame.headers[
                    "message"
                ],
            );

            console.error(
                "CHAT STOMP BODY:",
                frame.body,
            );
        };

        client.activate();

        clientRef.current =
            client;

        return () => {
            console.log(
                "CLEANUP CHAT WEBSOCKET",
            );

            roomSubscriptionRef.current =
                null;

            readSubscriptionRef.current =
                null;

            clientRef.current =
                null;

            void client.deactivate();
        };
    }, [
        roomId,
        user?.authId,
    ]);

    useEffect(() => {
        if (messages.length === 0) {
            return;
        }

        const timeout =
            setTimeout(() => {
                flatListRef.current?.scrollToEnd({
                    animated: true,
                });
            }, 180);

        return () =>
            clearTimeout(timeout);
    }, [messages.length]);

    const handleRevokeMessage = async (
        message: ChatMessage,
    ) => {
        if (!user?.authId) {
            return;
        }

        try {
            await revokeMessage(
                message.messageId,
                user.authId,
            );

            console.log(
                "REVOKE MESSAGE SUCCESS:",
                message.messageId,
            );
        } catch (error) {
            console.error(
                "REVOKE MESSAGE ERROR:",
                error,
            );

            Alert.alert(
                "Không thể thu hồi",
                "Vui lòng thử lại.",
            );
        }
    };

    const handlePickImages = async () => {
        if (
            !user?.authId ||
            isUploadingImage
        ) {
            return;
        }

        try {
            const permission =
                await ImagePicker.requestMediaLibraryPermissionsAsync();

            if (!permission.granted) {
                Alert.alert(
                    "Cần quyền truy cập",
                    "Vui lòng cho phép ứng dụng truy cập thư viện ảnh.",
                );

                return;
            }

            const result =
                await ImagePicker.launchImageLibraryAsync({
                    mediaTypes: [
                        "images",
                    ],
                    allowsMultipleSelection: true,
                    quality: 0.8,
                });

            if (result.canceled) {
                return;
            }

            if (
                !result.assets ||
                result.assets.length === 0
            ) {
                return;
            }

            setIsUploadingImage(true);

            const images =
                result.assets.map(
                    (
                        asset,
                        index,
                    ) => ({
                        uri: asset.uri,

                        name:
                            asset.fileName ??
                            `chat-image-${Date.now()}-${index}.jpg`,

                        type:
                            asset.mimeType ??
                            "image/jpeg",
                    }),
                );

            console.log(
                "UPLOAD CHAT IMAGES:",
                images,
            );

            await uploadChatImages(
                roomId,
                user.authId,
                images,
                replyingTo?.messageId ??
                    null,
            );

            setReplyingTo(null);

            console.log(
                "UPLOAD CHAT IMAGES SUCCESS",
            );
        } catch (error) {
            console.error(
                "UPLOAD CHAT IMAGES ERROR:",
                error,
            );

            Alert.alert(
                "Không thể gửi ảnh",
                "Vui lòng thử lại.",
            );
        } finally {
            setIsUploadingImage(false);
        }
    };

    const handleSendMessage = () => {
        const content =
            messageInput.trim();

        if (!content) {
            return;
        }

        if (!user?.authId) {
            return;
        }

        if (
            !clientRef.current?.connected
        ) {
            console.warn(
                "CHAT WEBSOCKET NOT CONNECTED",
            );
            return;
        }

        clientRef.current.publish({
            destination: "/app/chat.send",
            body: JSON.stringify({
                roomId,
                senderId: user.authId,
                messageType: "TEXT",
                content,
                replyToMessageId:
                    replyingTo?.messageId ??
                    null,
            }),
        });

        console.log(
            "SEND CHAT MESSAGE:",
            {
                roomId,
                senderId:
                    user.authId,
                content,
            },
        );

        setMessageInput("");
        setReplyingTo(null);
    };

    const resolvedAvatarUrl =
        getImageUrl(
            avatarUrl,
        );

    return (
        <SafeAreaView
            edges={["top", "left", "right"]}
            className="flex-1 bg-[#F7F3F0]"
        >
            <StaffHeader />
            <KeyboardAvoidingView
                className="flex-1"
                behavior={
                    Platform.OS === "ios"
                        ? "padding"
                        : "height"
                }
                keyboardVerticalOffset={0}
            >

                <View className="flex-1 bg-[#F7F3F0]">
                    {/* CHAT HEADER */}
                    <View className="flex-row items-center border-b border-[#DCE8EC] bg-white px-4 py-3">
                        <Pressable
                            onPress={() => navigation.goBack()}
                            className="w-10 h-10 items-center justify-center mr-2"
                            hitSlop={10}
                        >
                            <Ionicons
                                name="chevron-back"
                                size={28}
                                color="#294957"
                            />
                        </Pressable>

                        {resolvedAvatarUrl ? (
                            <Image
                                source={{
                                    uri: resolvedAvatarUrl,
                                }}
                                className="h-11 w-11 rounded-full bg-slate-100"
                            />
                        ) : (
                            <View className="h-11 w-11 items-center justify-center rounded-full bg-[#DCECF1]">
                                <Text className="text-[16px] font-bold text-[#294C5A]">
                                    {roomName
                                        .charAt(0)
                                        .toUpperCase()}
                                </Text>
                            </View>
                        )}

                        <View className="ml-3 flex-1">
                            <Text
                                numberOfLines={1}
                                className="text-[15px] font-bold text-[#203F4A]"
                            >
                                {roomName}
                            </Text>

                            <Text className="mt-0.5 text-[11px] text-[#71878F]">
                                {roomType === "BOOKING_STAFF_CUSTOMER"
                                    ? "Khách hàng theo đơn"
                                    : roomType === "OWNER_STAFF"
                                    ? "Nhà cung cấp"
                                    : roomType === "INTERNAL_STORE"
                                        ? "Kênh chat chung"
                                        : "Đoạn chat"}
                            </Text>
                            <Text
                                className={`mt-0.5 text-[10px] ${
                                    wsConnected
                                        ? "text-green-600"
                                        : "text-amber-600"
                                }`}
                            >
                                {wsConnected
                                    ? "Đã kết nối"
                                    : "Đang kết nối..."}
                            </Text>
                        </View>
                    </View>

                    {/* MESSAGE AREA */}
                    {isLoading ? (
                        <View className="flex-1 items-center justify-center">
                            <ActivityIndicator
                                size="small"
                                color="#315E6C"
                            />

                            <Text className="mt-3 text-[13px] text-[#71878F]">
                                Đang tải tin nhắn...
                            </Text>
                        </View>
                    ) : errorMessage ? (
                        <View className="flex-1 items-center justify-center px-5">
                            <Text className="text-center text-[13px] text-red-500">
                                {errorMessage}
                            </Text>
                        </View>
                    ) : (
                        <FlatList
                            ref={flatListRef}
                            data={messages}

                            onContentSizeChange={() => {
                                flatListRef.current?.scrollToEnd({
                                    animated: true,
                                });
                            }}

                            onLayout={() => {
                                flatListRef.current?.scrollToEnd({
                                    animated: false,
                                });
                            }}

                            keyExtractor={(item) =>
                                String(item.messageId)
                            }

                            contentContainerStyle={{
                                paddingHorizontal: 14,
                                paddingTop: 14,
                                paddingBottom: 24,
                                flexGrow:
                                    messages.length ===
                                    0
                                        ? 1
                                        : undefined,
                            }}
                            ListEmptyComponent={
                                <View className="flex-1 items-center justify-center">
                                    <Text className="text-[13px] text-[#71878F]">
                                        Chưa có tin nhắn trong đoạn chat này.
                                    </Text>
                                </View>
                            }
                            renderItem={({
                                item,
                            }) => {
                                const isMine =
                                    item.senderId ===
                                    user?.authId;

                                const isRevoked =
                                    item.isDeleted ===
                                        true ||
                                    item.deleted ===
                                        true;

                                const messageCreatedAt =
                                    new Date(
                                        item.createdAt,
                                    ).getTime();

                                const fiveMinutes =
                                    5 * 60 * 1000;

                                const canRevoke =
                                    isMine &&
                                    !isRevoked &&
                                    Date.now() -
                                        messageCreatedAt <=
                                        fiveMinutes;

                                const isLastMessage =
                                    item.messageId ===
                                    messages[
                                        messages.length - 1
                                    ]?.messageId;

                                const showSeen =
                                    isMine &&
                                    isLastMessage &&
                                    Boolean(
                                        lastReadByOtherAt,
                                    ) &&
                                    new Date(
                                        lastReadByOtherAt!,
                                    ).getTime() >=
                                        new Date(
                                            item.createdAt,
                                        ).getTime() &&
                                    !isRevoked;

                                return (
                                    <View
                                        className={`mb-2 ${
                                            isMine
                                                ? "items-end"
                                                : "items-start"
                                        }`}
                                    >
                                        <Pressable
                                            onLongPress={() => {
                                            if (isRevoked) {
                                                return;
                                            }

                                            const options = [
                                                {
                                                    text: "Trả lời",
                                                    onPress: () =>
                                                        setReplyingTo(item),
                                                },
                                            ];

                                            if (canRevoke) {
                                                options.push({
                                                    text: "Thu hồi",
                                                    onPress: () => {
                                                        void handleRevokeMessage(
                                                            item,
                                                        );
                                                    },
                                                });
                                            }

                                            options.push({
                                                text: "Hủy",
                                                onPress: () => {},
                                            });

                                            Alert.alert(
                                                "Tin nhắn",
                                                undefined,
                                                options,
                                            );
                                        }}
                                            delayLongPress={300}
                                            className={`max-w-[78%] rounded-2xl px-3 py-2 ${
                                                isMine
                                                    ? "bg-[#3D7382]"
                                                    : "border border-[#DCE8EC] bg-white"
                                            }`}
                                        >

                                            {/* REPLY PREVIEW TRONG BUBBLE */}
                                            {item.replyToMessageId && (
                                                <View
                                                    className={`mb-2 rounded-xl border-l-4 px-3 py-2 ${
                                                        isMine
                                                            ? "border-white/70 bg-white/15"
                                                            : "border-[#315E6C] bg-[#F1F6F7]"
                                                    }`}
                                                >
                                                    <Text
                                                        className={`text-[10px] font-bold ${
                                                            isMine
                                                                ? "text-white"
                                                                : "text-[#315E6C]"
                                                        }`}
                                                    >
                                                        {item.replyToSenderName ||
                                                            "Tin nhắn"}
                                                    </Text>

                                                    <Text
                                                        numberOfLines={2}
                                                        className={`mt-0.5 text-[11px] ${
                                                            isMine
                                                                ? "text-white/80"
                                                                : "text-[#71878F]"
                                                        }`}
                                                    >
                                                        {item.replyToRevoked
                                                            ? "Tin nhắn đã được thu hồi"
                                                            : item.replyToType ===
                                                                "IMAGE"
                                                            ? "[Hình ảnh]"
                                                            : item.replyToContent ||
                                                                "Tin nhắn"}
                                                    </Text>
                                                </View>
                                            )}

            
                                                {isRevoked ? (
                                                    <Text
                                                        className={`text-[13px] leading-5 ${
                                                            isMine
                                                                ? "text-white"
                                                                : "text-[#203F4A]"
                                                        }`}
                                                    >
                                                        Tin nhắn đã được thu hồi
                                                    </Text>
                                                ) : item.messageType ===
                                                "IMAGE" ? (
                                                    <View className="gap-2">
                                                        {(item.attachments || []).map(
                                                            (attachment, index) => {
                                                                const imageUrl =
                                                                    getImageUrl(
                                                                        attachment.fileUrl,
                                                                    );

                                                                if (!imageUrl) {
                                                                    return null;
                                                                }

                                                                return (
                                                                    <Image
                                                                        key={
                                                                            attachment.attachmentId ??
                                                                            index
                                                                        }
                                                                        source={{
                                                                            uri: imageUrl,
                                                                        }}
                                                                        resizeMode="cover"
                                                                        className="h-48 w-56 rounded-xl bg-slate-100"
                                                                    />
                                                                );
                                                            },
                                                        )}
                                                    </View>
                                                ) : (
                                                    <Text
                                                        className={`text-[13px] leading-5 ${
                                                            isMine
                                                                ? "text-white"
                                                                : "text-[#203F4A]"
                                                        }`}
                                                    >
                                                        {item.content || ""}
                                                    </Text>
                                                )}


                                            <Text
                                                className={`mt-1 text-right text-[9px] ${
                                                    isMine
                                                        ? "text-white/70"
                                                        : "text-[#8AA0A8]"
                                                }`}
                                            >
                                                {formatMessageTime(
                                                    item.createdAt,
                                                )}

                                                {showSeen
                                                    ? " · Đã xem"
                                                    : ""}
                                            </Text>
                                        </Pressable>
                                    </View>
                                );
                            }}
                        />
                    )}

                    {replyingTo && (
                    <View className="border-t border-[#DCE8EC] bg-white px-4 pt-3">
                        <View className="flex-row items-start rounded-xl bg-[#F4F7F8] px-3 py-2">
                            <View className="mr-3 w-1 self-stretch rounded-full bg-[#315E6C]" />

                            <View className="flex-1">
                                <Text className="text-[11px] font-bold text-[#315E6C]">
                                    Trả lời{" "}
                                    {replyingTo.senderName ||
                                        "tin nhắn"}
                                </Text>

                                <Text
                                    numberOfLines={1}
                                    className="mt-1 text-[12px] text-[#71878F]"
                                >
                                    {replyingTo.isDeleted
                                        ? "Tin nhắn đã được thu hồi"
                                        : replyingTo.messageType ===
                                            "IMAGE"
                                        ? "[Hình ảnh]"
                                        : replyingTo.content ||
                                            ""}
                                </Text>
                            </View>

                            <Pressable
                                onPress={() =>
                                    setReplyingTo(null)
                                }
                                hitSlop={8}
                            >
                                <Ionicons
                                    name="close"
                                    size={20}
                                    color="#78909A"
                                />
                            </Pressable>
                        </View>
                    </View>
                )}

                    {/* MESSAGE INPUT */}
                    <View className="flex-row items-end border-t border-[#DCE8EC] bg-white px-3 py-3">
                        
                        <Pressable
                            onPress={() => {
                                void handlePickImages();
                            }}
                            disabled={isUploadingImage}
                            className="mr-2 h-12 w-12 items-center justify-center rounded-full bg-[#EEF4F6]"
                        >
                            {isUploadingImage ? (
                                <ActivityIndicator
                                    size="small"
                                    color="#315E6C"
                                />
                            ) : (
                                <Ionicons
                                    name="image-outline"
                                    size={23}
                                    color="#315E6C"
                                />
                            )}
                        </Pressable>
                        
                        <TextInput
                            value={
                                messageInput
                            }
                            onChangeText={
                                setMessageInput
                            }
                            placeholder="Nhập tin nhắn..."
                            placeholderTextColor="#9AAEB5"
                            multiline
                            maxLength={2000}
                            className="mr-2 min-h-[48px] max-h-28 flex-1 rounded-2xl bg-[#F4F7F8] px-4 py-3 text-[14px] text-[#203F4A]"
                        />

                        <Pressable
                            onPress={
                                handleSendMessage
                            }
                            disabled={
                                !messageInput.trim() ||
                                !wsConnected
                            }
                            className={`h-12 w-12 items-center justify-center rounded-full ${
                                messageInput.trim() &&
                                wsConnected
                                    ? "bg-[#315E6C]"
                                    : "bg-[#C8D5D9]"
                            }`}
                        >
                            <Text className="text-[17px] font-bold text-white">
                                ➤
                            </Text>
                        </Pressable>
                    </View>

                </View>
            </KeyboardAvoidingView>
        </SafeAreaView>
    );
}