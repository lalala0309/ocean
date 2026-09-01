import {
  AlertCircle,
  ArrowLeft,
  CheckCheck,
  Copy,
  CornerUpLeft,
  Image as ImageIcon,
  Info,
  MapPin,
  Mail,
  Phone,
  Search,
  Send,
  Star,
  TriangleAlert,
  Undo2,
  X,
} from "lucide-react-native";

import * as Clipboard from "expo-clipboard";
import * as ImagePicker from "expo-image-picker";

import {
  ActivityIndicator,
  Alert,
  DeviceEventEmitter,
  FlatList,
  Image,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from "react-native";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

import {
  SafeAreaView,
} from "react-native-safe-area-context";

import ChatAvatar, {
  getChatImageUrl,
} from "../../components/chat/ChatAvatar";

import {
  getRoomMessagesPage,
  markRoomAsRead,
  revokeMessage,
  searchRoomMessages,
  uploadChatImages,
  type MobileFile,
} from "../../api/ChatApi";

import {
  CHAT_MODERATION_EVENT,
  CHAT_PRESENCE_EVENT,
} from "../../events/chatEvents";

import {
  useAuth,
} from "../../hooks/useAuth";

import {
  useChatSocket,
} from "../../contexts/ChatSocketProvider";

// =====================================================
// TYPES
// =====================================================

type ChatMessage = {
  messageId: number;

  roomId: number;

  senderId: number;

  senderRole?: string;

  senderName?: string;

  senderAvatar?: string | null;

  messageType: string;

  content?: string | null;

  isDeleted?: boolean;

  createdAt: string;

  moderationStatus?: string | null;

  replyToMessageId?: number | null;

  replyToSenderId?: number | null;

  replyToSenderName?: string | null;

  replyToContent?: string | null;

  replyToType?: string | null;

  replyToRevoked?: boolean | null;

  attachments?: {
    attachmentId: number;

    fileUrl: string;

    fileType?: string;

    fileName?: string;
  }[];
};

type ModerationNotice =
  | {
      type: string;
      message: string;
    }
  | null;

// =====================================================
// TIME HELPERS
// =====================================================

const isSameDay = (
  a: string,
  b: string,
) => {
  const x =
    new Date(a);

  const y =
    new Date(b);

  return (
    x.getFullYear() ===
      y.getFullYear() &&
    x.getMonth() ===
      y.getMonth() &&
    x.getDate() ===
      y.getDate()
  );
};

const formatMessageTime = (
  value: string,
) => {
  return new Date(
    value,
  ).toLocaleTimeString(
    "vi-VN",
    {
      hour: "2-digit",
      minute: "2-digit",
    },
  );
};

const formatTimeSection = (
  value: string,
) => {
  const date =
    new Date(value);

  const now =
    new Date();

  const time =
    formatMessageTime(
      value,
    );

  if (
    isSameDay(
      value,
      now.toISOString(),
    )
  ) {
    return `${time} Hôm nay`;
  }

  const yesterday =
    new Date();

  yesterday.setDate(
    now.getDate() - 1,
  );

  if (
    isSameDay(
      value,
      yesterday.toISOString(),
    )
  ) {
    return `${time} Hôm qua`;
  }

  return `${time} ${date.toLocaleDateString(
    "vi-VN",
  )}`;
};

// =====================================================
// LAST ACTIVE
// =====================================================

// const formatLastActive = (
//   value?: string | null,
// ) => {
//   if (!value) {
//     return "Ngoại tuyến";
//   }

//   const time =
//     new Date(value);

//   if (
//     Number.isNaN(
//       time.getTime(),
//     )
//   ) {
//     return "Ngoại tuyến";
//   }

//   const diffSeconds =
//     Math.floor(
//       (
//         Date.now() -
//         time.getTime()
//       ) / 1000,
//     );

//   if (
//     diffSeconds < 60
//   ) {
//     return "Vừa hoạt động";
//   }

//   const minutes =
//     Math.floor(
//       diffSeconds / 60,
//     );

//   if (
//     minutes < 60
//   ) {
//     return `Hoạt động ${minutes} phút trước`;
//   }

//   const hours =
//     Math.floor(
//       minutes / 60,
//     );

//   if (
//     hours < 24
//   ) {
//     return `Hoạt động ${hours} giờ trước`;
//   }

//   const days =
//     Math.floor(
//       hours / 24,
//     );

//   if (
//     days < 7
//   ) {
//     return `Hoạt động ${days} ngày trước`;
//   }

//   return `Hoạt động ${time.toLocaleDateString(
//     "vi-VN",
//     {
//       day: "2-digit",
//       month: "2-digit",
//       year: "numeric",
//     },
//   )}`;
// };
const formatLastActive = (
    value?: string | null,
) => {
    if (!value) {
        return "";
    }

    const time = new Date(value);

    if (
        Number.isNaN(
            time.getTime(),
        )
    ) {
        return "";
    }

    const now = new Date();

    const diffMs =
        now.getTime() -
        time.getTime();

    const diffMinutes =
        Math.floor(
            diffMs / 60000,
        );

    if (diffMinutes < 1) {
        return "Vừa hoạt động";
    }

    if (diffMinutes < 60) {
        return `Hoạt động ${diffMinutes} phút trước`;
    }

    const diffHours =
        Math.floor(
            diffMinutes / 60,
        );

    if (diffHours < 24) {
        return `Hoạt động ${diffHours} giờ trước`;
    }

    return `Hoạt động ${time.toLocaleDateString(
        "vi-VN",
        {
            day: "2-digit",
            month: "2-digit",
            year: "numeric",
        },
    )}`;
};
// =====================================================
// SCREEN
// =====================================================

export default function UserChatRoomScreen({
  navigation,
  route,
}: any) {
  const params =
    route.params ?? {};

  const roomId =
    Number(
      params.roomId,
    );

  const {
    user,
  } =
    useAuth();

  const {
    client,
    connected,
    sendTextMessage,
    sendTyping,
    markReadRealtime,
  } =
    useChatSocket();

  const userId =
    Number(
      user?.authId,
    );

  // =====================================================
  // DISPLAY INFO
  // =====================================================

  const displayName =
    params.roomType ===
    "STORE_CUSTOMER"
      ? params.providerName ??
        params.roomName ??
        "Nhà cung cấp"
      : params.roomName ??
        params.providerName ??
        "Cuộc trò chuyện";

  const displayAvatar =
    params.avatarUrl ??
    params.providerAvatarUrl ??
    null;

  const providerInfo =
    useMemo(
      () => ({
        name:
          params.providerName ||
          params.roomName ||
          "Đối tác",

        avatar:
          params.providerAvatarUrl ||
          params.avatarUrl,

        businessType:
          params.providerType ===
          "ORGANIZATION"
            ? "Nhà cung cấp tổ chức"
            : params.providerType ===
                "INDIVIDUAL"
              ? "Nhà cung cấp cá nhân"
              : "Nhà cung cấp dịch vụ",

        category:
          params.providerServiceCategoryName ||
          "",

        description:
          params.providerDescription ||
          "",

        phone:
          params.providerPhone ||
          "Chưa cập nhật",

        email:
          params.providerEmail ||
          "Chưa cập nhật",

        address:
          params.providerAddress ||
          "Chưa cập nhật",

        rating:
          params.providerRatingAvg ??
          0,

        reviews:
          params.providerRatingCount ??
          0,
      }),
      [
        params,
      ],
    );

  // =====================================================
  // REFS
  // =====================================================

  const listRef =
    useRef<
      FlatList<ChatMessage>
    >(null);

  const typingTimer =
    useRef<
      ReturnType<
        typeof setTimeout
      > | null
    >(null);

  const moderationTimer =
    useRef<
      ReturnType<
        typeof setTimeout
      > | null
    >(null);

  // =====================================================
  // STATE
  // =====================================================

  const [
    messages,
    setMessages,
  ] =
    useState<
      ChatMessage[]
    >([]);

  const [
    loading,
    setLoading,
  ] =
    useState(true);

  const [
    loadingMore,
    setLoadingMore,
  ] =
    useState(false);

  const [
    hasMore,
    setHasMore,
  ] =
    useState(false);

  const [
    nextBeforeMessageId,
    setNextBeforeMessageId,
  ] =
    useState<
      number | null
    >(null);

  const [
    text,
    setText,
  ] =
    useState("");

  const [
    replyMessage,
    setReplyMessage,
  ] =
    useState<
      ChatMessage | null
    >(null);

  const [
    typingName,
    setTypingName,
  ] =
    useState<
      string | null
    >(null);

  const [
    selectedImages,
    setSelectedImages,
  ] =
    useState<
      MobileFile[]
    >([]);

  const [
    lastReadByOtherAt,
    setLastReadByOtherAt,
  ] =
    useState<
      string | null
    >(null);

  const [
    targetStatus,
    setTargetStatus,
  ] =
    useState(
      params.targetStatus ||
        "OFFLINE",
    );

  // =====================================================
  // LAST ACTIVE STATE
  // =====================================================

  const [
    targetLastActiveAt,
    setTargetLastActiveAt,
  ] =
    useState<
      string | null
    >(
      params.targetLastActiveAt ??
        null,
    );

  const [
    moderationNotice,
    setModerationNotice,
  ] =
    useState<
      ModerationNotice
    >(null);

  const [
    showInfo,
    setShowInfo,
  ] =
    useState(false);

  const [
    showSearch,
    setShowSearch,
  ] =
    useState(false);

  const [
    searchKeyword,
    setSearchKeyword,
  ] =
    useState("");

  const [
    searchResults,
    setSearchResults,
  ] =
    useState<
      ChatMessage[]
    >([]);

  const [
    searching,
    setSearching,
  ] =
    useState(false);

  const bookingChatClosed =
    Boolean(
      params.bookingChatClosed,
    );

  // =====================================================
  // SYNC PARAMS
  // =====================================================

  useEffect(() => {
    setTargetStatus(
      params.targetStatus ||
        "OFFLINE",
    );

    setTargetLastActiveAt(
      params.targetLastActiveAt ??
        null,
    );
  }, [
    params.targetStatus,
    params.targetLastActiveAt,
  ]);

  // =====================================================
  // LOAD INITIAL
  // =====================================================

  const loadInitial =
    useCallback(
      async () => {
        if (
          !roomId ||
          !userId
        ) {
          return;
        }

        try {
          setLoading(
            true,
          );

          const response =
            await getRoomMessagesPage(
              roomId,
              userId,
              null,
              30,
            );

          const data =
            response.data;

          setMessages(
            Array.isArray(
              data?.messages,
            )
              ? data.messages
              : [],
          );

          setHasMore(
            Boolean(
              data?.hasMore,
            ),
          );

          setNextBeforeMessageId(
            data?.nextBeforeMessageId ??
              null,
          );

          await markRoomAsRead(
            roomId,
            userId,
          ).catch(
            () =>
              undefined,
          );

          markReadRealtime(
            roomId,
          );

          setTimeout(
            () =>
              listRef.current?.scrollToEnd(
                {
                  animated:
                    false,
                },
              ),
            120,
          );
        } catch (
          error
        ) {
          console.error(
            "LOAD MESSAGES ERROR:",
            error,
          );
        } finally {
          setLoading(
            false,
          );
        }
      },
      [
        roomId,
        userId,
        markReadRealtime,
      ],
    );

  useEffect(() => {
    void loadInitial();
  }, [
    loadInitial,
  ]);

  // =====================================================
  // LOAD OLDER
  // =====================================================

  const loadOlder =
    async () => {
      if (
        loadingMore ||
        !hasMore ||
        !nextBeforeMessageId
      ) {
        return;
      }

      try {
        setLoadingMore(
          true,
        );

        const response =
          await getRoomMessagesPage(
            roomId,
            userId,
            nextBeforeMessageId,
            30,
          );

        const data =
          response.data;

        const older =
          Array.isArray(
            data?.messages,
          )
            ? data.messages
            : [];

        setMessages(
          (
            current,
          ) => {
            const ids =
              new Set(
                current.map(
                  (
                    message,
                  ) =>
                    message.messageId,
                ),
              );

            return [
              ...older.filter(
                (
                  message: ChatMessage,
                ) =>
                  !ids.has(
                    message.messageId,
                  ),
              ),

              ...current,
            ];
          },
        );

        setHasMore(
          Boolean(
            data?.hasMore,
          ),
        );

        setNextBeforeMessageId(
          data?.nextBeforeMessageId ??
            null,
        );
      } catch (
        error
      ) {
        console.error(
          "LOAD OLDER ERROR:",
          error,
        );
      } finally {
        setLoadingMore(
          false,
        );
      }
    };

  // =====================================================
  // REALTIME MESSAGE
  // =====================================================

  useEffect(() => {
    if (
      !client ||
      !connected
    ) {
      return;
    }

    const messageSub =
      client.subscribe(
        `/topic/chat/rooms/${roomId}`,

        (
          frame,
        ) => {
          try {
            const event =
              JSON.parse(
                frame.body,
              );

            const incoming =
              event?.message;

            if (
              !incoming?.messageId
            ) {
              return;
            }

            if (
              event.eventType ===
              "REVOKED_MESSAGE"
            ) {
              setMessages(
                (
                  current,
                ) =>
                  current.map(
                    (
                      item,
                    ) =>
                      item.messageId ===
                      incoming.messageId
                        ? incoming
                        : item,
                  ),
              );

              return;
            }

            if (
              event.eventType ===
              "NEW_MESSAGE"
            ) {
              setMessages(
                (
                  current,
                ) =>
                  current.some(
                    (
                      item,
                    ) =>
                      item.messageId ===
                      incoming.messageId,
                  )
                    ? current
                    : [
                        ...current,
                        incoming,
                      ],
              );

              if (
                Number(
                  incoming.senderId,
                ) !==
                userId
              ) {
                void markRoomAsRead(
                  roomId,
                  userId,
                ).catch(
                  () =>
                    undefined,
                );

                markReadRealtime(
                  roomId,
                );
              }

              setTimeout(
                () =>
                  listRef.current?.scrollToEnd(
                    {
                      animated:
                        true,
                    },
                  ),
                80,
              );
            }
          } catch (
            error
          ) {
            console.error(
              "CHAT EVENT ERROR:",
              error,
            );
          }
        },
      );

    // =================================================
    // TYPING
    // =================================================

    const typingSub =
      client.subscribe(
        `/topic/chat/rooms/${roomId}/typing`,

        (
          frame,
        ) => {
          try {
            const event =
              JSON.parse(
                frame.body,
              );

            if (
              Number(
                event.userId,
              ) ===
              userId
            ) {
              return;
            }

            setTypingName(
              event.typing
                ? event.displayName ||
                    "Đối phương"
                : null,
            );
          } catch (
            error
          ) {
            console.error(
              "TYPING EVENT ERROR:",
              error,
            );
          }
        },
      );

    // =================================================
    // READ
    // =================================================

    const readSub =
      client.subscribe(
        `/topic/chat/rooms/${roomId}/read`,

        (
          frame,
        ) => {
          try {
            const event =
              JSON.parse(
                frame.body,
              );

            if (
              Number(
                event.userId,
              ) ===
              userId
            ) {
              return;
            }

            setLastReadByOtherAt(
              event.readAt,
            );
          } catch (
            error
          ) {
            console.error(
              "READ EVENT ERROR:",
              error,
            );
          }
        },
      );

    return () => {
      messageSub.unsubscribe();
      typingSub.unsubscribe();
      readSub.unsubscribe();
    };
  }, [
    client,
    connected,
    roomId,
    userId,
    markReadRealtime,
  ]);

  // =====================================================
  // MODERATION + PRESENCE
  // =====================================================

  useEffect(() => {
    const moderationSub =
      DeviceEventEmitter.addListener(
        CHAT_MODERATION_EVENT,

        (
          event,
        ) => {
          setModerationNotice({
            type:
              event.decision,

            message:
              event.decision ===
              "BLOCKED"
                ? "Tin nhắn vi phạm tiêu chuẩn cộng đồng."
                : "Tin nhắn cần kiểm duyệt lại.",
          });

          if (
            moderationTimer.current
          ) {
            clearTimeout(
              moderationTimer.current,
            );
          }

          moderationTimer.current =
            setTimeout(
              () =>
                setModerationNotice(
                  null,
                ),
              3500,
            );
        },
      );

    const presenceSub =
      DeviceEventEmitter.addListener(
        CHAT_PRESENCE_EVENT,

        (
          event,
        ) => {
          if (
            String(
              event.userId,
            ) !==
            String(
              params.targetUserId,
            )
          ) {
            return;
          }

          const nextStatus =
            event.status ||
            "OFFLINE";

          setTargetStatus(
            nextStatus,
          );

          /*
           * Chỉ cập nhật thời gian
           * hoạt động cuối khi backend
           * gửi dữ liệu thật.
           */
          if (
            event.lastActiveAt
          ) {
            setTargetLastActiveAt(
              event.lastActiveAt,
            );
          }
        },
      );

    return () => {
      moderationSub.remove();

      presenceSub.remove();

      if (
        moderationTimer.current
      ) {
        clearTimeout(
          moderationTimer.current,
        );
      }
    };
  }, [
    params.targetUserId,
  ]);

  // =====================================================
  // TYPING
  // =====================================================

  const handleChangeText = (
    value: string,
  ) => {
    setText(
      value,
    );

    if (
      !bookingChatClosed
    ) {
      sendTyping(
        roomId,
        true,
        user?.fullName ??
          "",
      );
    }

    if (
      typingTimer.current
    ) {
      clearTimeout(
        typingTimer.current,
      );
    }

    typingTimer.current =
      setTimeout(
        () => {
          sendTyping(
            roomId,
            false,
            user?.fullName ??
              "",
          );
        },
        1200,
      );
  };

  // =====================================================
  // IMAGE PICKER
  // =====================================================

  const chooseImages =
    async () => {
      if (
        bookingChatClosed
      ) {
        return;
      }

      const result =
        await ImagePicker.launchImageLibraryAsync(
          {
            mediaTypes:
              ImagePicker.MediaTypeOptions
                .Images,

            allowsMultipleSelection:
              true,

            quality:
              0.85,

            selectionLimit:
              6,
          },
        );

      if (
        result.canceled
      ) {
        return;
      }

      const files =
        result.assets.map(
          (
            asset,
            index,
          ) => ({
            uri:
              asset.uri,

            name:
              asset.fileName ||
              `chat-${Date.now()}-${index}.jpg`,

            type:
              asset.mimeType ||
              "image/jpeg",
          }),
        );

      setSelectedImages(
        (
          current,
        ) =>
          [
            ...current,
            ...files,
          ].slice(
            0,
            6,
          ),
      );
    };

  // =====================================================
  // SEND
  // =====================================================

  const handleSend =
    async () => {
      if (
        bookingChatClosed
      ) {
        Alert.alert(
          "Phòng chat đã đóng",
          "Booking đã kết thúc nên bạn không thể gửi thêm tin nhắn.",
        );

        return;
      }

      if (
        !connected
      ) {
        Alert.alert(
          "Đang kết nối",
          "Hệ thống chat chưa sẵn sàng.",
        );

        return;
      }

      const content =
        text.trim();

      if (
        !content &&
        selectedImages.length ===
          0
      ) {
        return;
      }

      try {
        if (
          selectedImages.length >
          0
        ) {
          await uploadChatImages(
            roomId,
            userId,
            selectedImages,
            replyMessage?.messageId ??
              null,
          );

          setSelectedImages(
            [],
          );

          setReplyMessage(
            null,
          );
        }

        if (
          content
        ) {
          const sent =
            sendTextMessage(
              roomId,
              content,
              replyMessage?.messageId ??
                null,
            );

          if (
            sent
          ) {
            setText(
              "",
            );

            setReplyMessage(
              null,
            );
          }
        }

        sendTyping(
          roomId,
          false,
          user?.fullName ??
            "",
        );
      } catch (
        error: any
      ) {
        setModerationNotice({
          type:
            "BLOCKED",

          message:
            error?.response?.data
              ?.message ||
            "Hình ảnh vi phạm tiêu chuẩn cộng đồng hoặc không thể gửi.",
        });

        if (
          moderationTimer.current
        ) {
          clearTimeout(
            moderationTimer.current,
          );
        }

        moderationTimer.current =
          setTimeout(
            () =>
              setModerationNotice(
                null,
              ),
            4000,
          );
      }
    };

  // =====================================================
  // MESSAGE MENU
  // =====================================================

  const handleMessageMenu = (
    message: ChatMessage,
  ) => {
    if (
      message.isDeleted
    ) {
      return;
    }

    const mine =
      Number(
        message.senderId,
      ) ===
      userId;

    const buttons:
      any[] = [
        {
          text:
            "Trả lời",

          onPress:
            () =>
              setReplyMessage(
                message,
              ),
        },
      ];

    if (
      message.messageType ===
        "TEXT" &&
      message.content
    ) {
      buttons.push({
        text:
          "Copy",

        onPress:
          () =>
            void Clipboard.setStringAsync(
              message.content ||
                "",
            ),
      });
    }

    if (
      mine
    ) {
      buttons.push({
        text:
          "Thu hồi",

        style:
          "destructive",

        onPress:
          async () => {
            try {
              await revokeMessage(
                message.messageId,
                userId,
              );
            } catch (
              error: any
            ) {
              Alert.alert(
                "Không thể thu hồi",

                error
                  ?.response
                  ?.data
                  ?.message ??
                  error?.message ??
                  "Đã xảy ra lỗi",
              );
            }
          },
      });
    }

    buttons.push({
      text:
        "Hủy",

      style:
        "cancel",
    });

    Alert.alert(
      "Tin nhắn",
      "Chọn thao tác",
      buttons,
    );
  };

  // =====================================================
  // SEARCH
  // =====================================================

  const searchMessages =
    async () => {
      const keyword =
        searchKeyword.trim();

      if (
        !keyword
      ) {
        setSearchResults(
          [],
        );

        return;
      }

      try {
        setSearching(
          true,
        );

        const response =
          await searchRoomMessages(
            roomId,
            userId,
            keyword,
          );

        setSearchResults(
          Array.isArray(
            response.data,
          )
            ? response.data
            : [],
        );
      } catch (
        error
      ) {
        Alert.alert(
          "Lỗi",
          "Không thể tìm kiếm tin nhắn.",
        );
      } finally {
        setSearching(
          false,
        );
      }
    };

  // =====================================================
  // OPEN SEARCH RESULT
  // =====================================================

  const openSearchResult =
    async (
      messageId: number,
    ) => {
      let workingMessages =
        [
          ...messages,
        ];

      let workingHasMore =
        hasMore;

      let workingBeforeId =
        nextBeforeMessageId;

      let index =
        workingMessages.findIndex(
          (
            message,
          ) =>
            message.messageId ===
            messageId,
        );

      let safety =
        0;

      try {
        while (
          index <
            0 &&
          workingHasMore &&
          workingBeforeId &&
          safety <
            10
        ) {
          const response =
            await getRoomMessagesPage(
              roomId,
              userId,
              workingBeforeId,
              30,
            );

          const data =
            response.data;

          const older:
            ChatMessage[] =
            Array.isArray(
              data?.messages,
            )
              ? data.messages
              : [];

          const existingIds =
            new Set(
              workingMessages.map(
                (
                  message,
                ) =>
                  message.messageId,
              ),
            );

          workingMessages =
            [
              ...older.filter(
                (
                  message,
                ) =>
                  !existingIds.has(
                    message.messageId,
                  ),
              ),

              ...workingMessages,
            ];

          workingHasMore =
            Boolean(
              data?.hasMore,
            );

          workingBeforeId =
            data?.nextBeforeMessageId ??
            null;

          index =
            workingMessages.findIndex(
              (
                message,
              ) =>
                message.messageId ===
                messageId,
            );

          safety++;
        }

        setMessages(
          workingMessages,
        );

        setHasMore(
          workingHasMore,
        );

        setNextBeforeMessageId(
          workingBeforeId,
        );

        setShowSearch(
          false,
        );

        setSearchResults(
          [],
        );

        setSearchKeyword(
          "",
        );

        if (
          index >=
          0
        ) {
          setTimeout(
            () =>
              listRef.current?.scrollToIndex(
                {
                  index,

                  animated:
                    true,

                  viewPosition:
                    0.5,
                },
              ),
            120,
          );
        } else {
          Alert.alert(
            "Tin nhắn quá cũ",
            "Cần tải thêm lịch sử để mở tin nhắn này.",
          );
        }
      } catch (
        error
      ) {
        Alert.alert(
          "Lỗi",
          "Không thể mở kết quả tìm kiếm.",
        );
      }
    };

  // =====================================================
  // TIME SECTION
  // =====================================================

  const shouldShowTimeSection = (
    current: ChatMessage,
    previous?: ChatMessage,
  ) => {
    if (
      !previous
    ) {
      return true;
    }

    const diff =
      (
        new Date(
          current.createdAt,
        ).getTime() -
        new Date(
          previous.createdAt,
        ).getTime()
      ) /
      60000;

    return (
      !isSameDay(
        current.createdAt,
        previous.createdAt,
      ) ||
      diff >=
        15
    );
  };

  // =====================================================
  // UI
  // =====================================================

  return (
    <SafeAreaView
      edges={[
        "top",
        "bottom",
      ]}
      className="flex-1 bg-white"
    >
      <KeyboardAvoidingView
        behavior={
          Platform.OS ===
          "ios"
            ? "padding"
            : undefined
        }
        className="flex-1"
      >
        {/* ================================================= */}
        {/* HEADER */}
        {/* ================================================= */}

        <View className="border-b border-[#E2E8F0] bg-white">
          <View className="h-[66px] flex-row items-center px-3">
            <Pressable
              onPress={() =>
                navigation.goBack()
              }
              className="mr-2 h-11 w-11 items-center justify-center rounded-full active:bg-[#F1F5F9]"
            >
              <ArrowLeft
                size={
                  24
                }
                color="#2F416D"
              />
            </Pressable>

            <View className="relative">
              <ChatAvatar
                src={
                  displayAvatar
                }
                name={
                  displayName
                }
                roomType={
                  params.roomType
                }
                providerType={
                  params.providerType
                }
                size="lg"
              />

              {targetStatus ===
                "ONLINE" && (
                <View className="absolute bottom-0 right-0 h-3.5 w-3.5 rounded-full border-2 border-white bg-emerald-500" />
              )}
            </View>

            <View className="ml-3 flex-1">
              <Text
                numberOfLines={
                  1
                }
                className="text-[15px] font-semibold text-[#172033]"
              >
                {
                  displayName
                }
              </Text>

              {params.roomType ===
              "BOOKING_STAFF_CUSTOMER" ? (
                <Text
                  numberOfLines={
                    2
                  }
                  className="mt-0.5 text-[10px] text-[#64748B]"
                >
                  {params.targetDisplayName ||
                    "Nhân viên"}

                  {params.serviceName
                    ? ` · ${params.serviceName}${
                        params.packageName
                          ? ` - ${params.packageName}`
                          : ""
                      }`
                    : ""}
                </Text>
              ) : typingName ? (
                <Text className="mt-0.5 text-[10px] font-medium text-[#587C8D]">
                  {
                    typingName
                  }{" "}
                  đang nhập...
                </Text>
              ) : (
                <Text
                  numberOfLines={
                    1
                  }
                  className={`mt-0.5 text-[10px] ${
                    targetStatus ===
                    "ONLINE"
                      ? "text-emerald-600"
                      : "text-[#64748B]"
                  }`}
                >
                  {!connected
                    ? "Đang kết nối..."
                    : targetStatus ===
                        "ONLINE"
                      ? "Đang hoạt động"
                      : formatLastActive(
                          targetLastActiveAt,
                        )}
                </Text>
              )}
            </View>

            <Pressable
              onPress={() =>
                setShowSearch(
                  (
                    current,
                  ) =>
                    !current,
                )
              }
              className="h-10 w-10 items-center justify-center rounded-full active:bg-[#F1F5F9]"
            >
              <Search
                size={
                  20
                }
                color="#587C8D"
              />
            </Pressable>

            <Pressable
              onPress={() =>
                setShowInfo(
                  true,
                )
              }
              className="h-10 w-10 items-center justify-center rounded-full active:bg-[#F1F5F9]"
            >
              <Info
                size={
                  20
                }
                color="#587C8D"
              />
            </Pressable>
          </View>
        </View>

        {/* ================================================= */}
        {/* CLOSED NOTICE */}
        {/* ================================================= */}

        {bookingChatClosed && (
          <View className="border-b border-amber-200 bg-amber-50 px-4 py-2.5">
            <Text className="text-center text-[10px] font-medium text-amber-700">
              Đơn dịch vụ đã kết thúc · Chỉ có thể xem lại tin nhắn
            </Text>
          </View>
        )}

        {/* ================================================= */}
        {/* SEARCH */}
        {/* ================================================= */}

        {showSearch && (
          <View className="border-b border-[#E2E8F0] bg-white px-3 py-3">
            <View className="flex-row items-center">
              <View className="mr-2 flex-1 flex-row items-center rounded-xl bg-[#F5F7FA] px-3">
                <Search
                  size={
                    16
                  }
                  color="#64748B"
                />

                <TextInput
                  value={
                    searchKeyword
                  }
                  onChangeText={
                    setSearchKeyword
                  }
                  onSubmitEditing={() =>
                    void searchMessages()
                  }
                  placeholder="Tìm trong cuộc trò chuyện..."
                  placeholderTextColor="#94A3B8"
                  className="ml-2 h-10 flex-1 text-[12px] text-[#172033]"
                />
              </View>

              <Pressable
                onPress={() =>
                  void searchMessages()
                }
                className="rounded-xl bg-[#587C8D] px-3 py-2.5"
              >
                <Text className="text-[11px] font-semibold text-white">
                  Tìm
                </Text>
              </Pressable>

              <Pressable
                onPress={() => {
                  setShowSearch(
                    false,
                  );

                  setSearchResults(
                    [],
                  );

                  setSearchKeyword(
                    "",
                  );
                }}
                className="ml-1 h-9 w-9 items-center justify-center"
              >
                <X
                  size={
                    18
                  }
                  color="#64748B"
                />
              </Pressable>
            </View>

            {searching ? (
              <ActivityIndicator className="mt-3" />
            ) : searchResults.length >
              0 ? (
              <ScrollView className="mt-2 max-h-44">
                {searchResults.map(
                  (
                    message,
                  ) => (
                    <Pressable
                      key={
                        message.messageId
                      }
                      onPress={() =>
                        void openSearchResult(
                          message.messageId,
                        )
                      }
                      className="border-b border-[#F1F5F9] py-2"
                    >
                      <View className="flex-row justify-between">
                        <Text className="text-[10px] font-semibold text-[#587C8D]">
                          {message.senderName ||
                            "Người dùng"}
                        </Text>

                        <Text className="text-[9px] text-[#94A3B8]">
                          {formatTimeSection(
                            message.createdAt,
                          )}
                        </Text>
                      </View>

                      <Text
                        numberOfLines={
                          1
                        }
                        className="mt-1 text-[12px] text-[#172033]"
                      >
                        {message.content ||
                          (message.messageType ===
                          "IMAGE"
                            ? "[Hình ảnh]"
                            : "Tin nhắn")}
                      </Text>
                    </Pressable>
                  ),
                )}
              </ScrollView>
            ) : null}
          </View>
        )}

        {/* ================================================= */}
        {/* MESSAGES */}
        {/* ================================================= */}

        <View className="flex-1 bg-[#F6F8FB]">
          {loading ? (
            <View className="flex-1 items-center justify-center">
              <ActivityIndicator
                size="large"
                color="#2F416D"
              />

              <Text className="mt-3 text-[11px] text-[#64748B]">
                Đang tải cuộc trò chuyện...
              </Text>
            </View>
          ) : (
            <FlatList
              ref={
                listRef
              }
              data={
                messages
              }
              keyExtractor={(
                item,
              ) =>
                String(
                  item.messageId,
                )
              }
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={
                false
              }
              onScrollToIndexFailed={({
                index,
              }) =>
                setTimeout(
                  () =>
                    listRef.current?.scrollToIndex(
                      {
                        index,
                        animated:
                          true,
                        viewPosition:
                          0.5,
                      },
                    ),
                  250,
                )
              }
              contentContainerStyle={{
                paddingHorizontal:
                  14,

                paddingTop:
                  12,

                paddingBottom:
                  16,

                flexGrow:
                  messages.length
                    ? undefined
                    : 1,
              }}
              ListHeaderComponent={
                hasMore ? (
                  <Pressable
                    disabled={
                      loadingMore
                    }
                    onPress={() =>
                      void loadOlder()
                    }
                    className="mb-3 items-center"
                  >
                    <View className="rounded-full bg-white px-4 py-2">
                      {loadingMore ? (
                        <ActivityIndicator
                          size="small"
                          color="#587C8D"
                        />
                      ) : (
                        <Text className="text-[10px] font-medium text-[#587C8D]">
                          Xem tin nhắn cũ hơn
                        </Text>
                      )}
                    </View>
                  </Pressable>
                ) : null
              }
              ListEmptyComponent={
                <View className="flex-1 items-center justify-center px-8">
                  <ChatAvatar
                    src={
                      displayAvatar
                    }
                    name={
                      displayName
                    }
                    roomType={
                      params.roomType
                    }
                    providerType={
                      params.providerType
                    }
                    size="xl"
                  />

                  <Text className="mt-3 text-[14px] font-semibold text-[#172033]">
                    {
                      displayName
                    }
                  </Text>

                  <Text className="mt-1.5 text-center text-[11px] leading-5 text-[#64748B]">
                    Chưa có tin nhắn. Hãy bắt đầu cuộc trò chuyện.
                  </Text>
                </View>
              }
              renderItem={({
                item,
                index,
              }) => {
                const mine =
                  Number(
                    item.senderId,
                  ) ===
                  userId;

                const revoked =
                  Boolean(
                    item.isDeleted,
                  );

                const previous =
                  messages[
                    index - 1
                  ];

                const showSection =
                  shouldShowTimeSection(
                    item,
                    previous,
                  );

                const isLast =
                  index ===
                  messages.length -
                    1;

                const showSeen =
                  mine &&
                  isLast &&
                  lastReadByOtherAt &&
                  new Date(
                    lastReadByOtherAt,
                  ).getTime() >=
                    new Date(
                      item.createdAt,
                    ).getTime() &&
                  !revoked;

                return (
                  <View className="mb-1">
                    {showSection && (
                      <View className="my-2 items-center">
                        <Text className="rounded-full bg-[#E2E8F0] px-3 py-1 text-[9px] font-medium text-[#64748B]">
                          {formatTimeSection(
                            item.createdAt,
                          )}
                        </Text>
                      </View>
                    )}

                    <View
                      className={`mb-1 flex-row items-end ${
                        mine
                          ? "justify-end"
                          : "justify-start"
                      }`}
                    >
                      {!mine && (
                        <View className="mb-1 mr-2">
                          <ChatAvatar
                            src={
                              item.senderAvatar
                            }
                            name={
                              item.senderName
                            }
                            size="sm"
                          />
                        </View>
                      )}

                      <Pressable
                        delayLongPress={
                          350
                        }
                        onLongPress={() =>
                          handleMessageMenu(
                            item,
                          )
                        }
                        className={`max-w-[78%] overflow-hidden ${
                          mine
                            ? "rounded-[18px] rounded-br-[5px] bg-[#587C8D]"
                            : "rounded-[18px] rounded-bl-[5px] border border-[#E2E8F0] bg-white"
                        }`}
                      >
                        <View className="px-3.5 py-2.5">
                          {!!item.replyToMessageId &&
                            !revoked && (
                              <View
                                className={`mb-2 rounded-xl border-l-[3px] px-2.5 py-2 ${
                                  mine
                                    ? "border-[#CBD9E6] bg-white/10"
                                    : "border-[#587C8D] bg-[#F8FAFC]"
                                }`}
                              >
                                <Text
                                  numberOfLines={
                                    1
                                  }
                                  className={`text-[9px] font-semibold ${
                                    mine
                                      ? "text-[#CBD9E6]"
                                      : "text-[#587C8D]"
                                  }`}
                                >
                                  {item.replyToSenderName ||
                                    "Tin nhắn"}
                                </Text>

                                <Text
                                  numberOfLines={
                                    1
                                  }
                                  className={`mt-0.5 text-[10px] ${
                                    mine
                                      ? "text-white/70"
                                      : "text-[#64748B]"
                                  }`}
                                >
                                  {item.replyToRevoked
                                    ? "Tin nhắn đã được thu hồi"
                                    : item.replyToType ===
                                        "IMAGE"
                                      ? "Hình ảnh"
                                      : item.replyToContent ||
                                        "Tin nhắn"}
                                </Text>
                              </View>
                            )}

                          {revoked ? (
                            <View className="flex-row items-center">
                              <AlertCircle
                                size={
                                  13
                                }
                                color={
                                  mine
                                    ? "#DDE7EF"
                                    : "#94A3B8"
                                }
                              />

                              <Text
                                className={`ml-1.5 text-[12px] italic ${
                                  mine
                                    ? "text-white/65"
                                    : "text-[#94A3B8]"
                                }`}
                              >
                                Tin nhắn đã được thu hồi
                              </Text>
                            </View>
                          ) : item.messageType ===
                            "IMAGE" ? (
                            <View
                              className={
                                item.attachments &&
                                item.attachments
                                  .length >
                                  1
                                  ? "flex-row flex-wrap gap-1"
                                  : ""
                              }
                            >
                              {item.attachments?.map(
                                (
                                  attachment,
                                ) => {
                                  const uri =
                                    getChatImageUrl(
                                      attachment.fileUrl,
                                    );

                                  return uri ? (
                                    <Image
                                      key={
                                        attachment.attachmentId
                                      }
                                      source={{
                                        uri,
                                      }}
                                      resizeMode="cover"
                                      className={
                                        item.attachments &&
                                        item
                                          .attachments
                                          .length >
                                          1
                                          ? "h-28 w-28 rounded-xl"
                                          : "h-56 w-56 rounded-xl"
                                      }
                                    />
                                  ) : null;
                                },
                              )}
                            </View>
                          ) : (
                            <Text
                              selectable
                              className={`text-[13px] leading-[19px] ${
                                mine
                                  ? "text-white"
                                  : "text-[#172033]"
                              }`}
                            >
                              {
                                item.content
                              }
                            </Text>
                          )}

                          <View className="mt-1.5 flex-row items-center justify-end">
                            <Text
                              className={`text-[8px] ${
                                mine
                                  ? "text-white/55"
                                  : "text-[#94A3B8]"
                              }`}
                            >
                              {formatMessageTime(
                                item.createdAt,
                              )}
                            </Text>

                            {mine && (
                              <CheckCheck
                                size={
                                  11
                                }
                                color={
                                  showSeen
                                    ? "#D9F99D"
                                    : "#CBD9E6"
                                }
                                style={{
                                  marginLeft:
                                    4,
                                }}
                              />
                            )}
                          </View>
                        </View>
                      </Pressable>
                    </View>

                    {item.moderationStatus ===
                      "FLAGGED" &&
                      !revoked && (
                        <View
                          className={`mt-0.5 flex-row items-center ${
                            mine
                              ? "justify-end"
                              : "ml-10 justify-start"
                          }`}
                        >
                          <TriangleAlert
                            size={
                              12
                            }
                            color="#D97706"
                          />

                          <Text className="ml-1 text-[9px] font-medium text-amber-600">
                            Tin nhắn có thể vi phạm tiêu chuẩn cộng đồng
                          </Text>
                        </View>
                      )}

                    {showSeen && (
                      <Text className="mr-1 mt-0.5 text-right text-[9px] text-[#64748B]">
                        Đã xem
                      </Text>
                    )}
                  </View>
                );
              }}
            />
          )}
        </View>

        {/* ================================================= */}
        {/* IMAGE PREVIEW */}
        {/* ================================================= */}

        {selectedImages.length >
          0 && (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={
              false
            }
            className="max-h-24 border-t border-[#E2E8F0] bg-white px-3 py-2"
          >
            {selectedImages.map(
              (
                file,
                index,
              ) => (
                <View
                  key={`${file.uri}-${index}`}
                  className="mr-2"
                >
                  <Image
                    source={{
                      uri:
                        file.uri,
                    }}
                    className="h-16 w-16 rounded-xl"
                  />

                  <Pressable
                    onPress={() =>
                      setSelectedImages(
                        (
                          items,
                        ) =>
                          items.filter(
                            (
                              _,
                              currentIndex,
                            ) =>
                              currentIndex !==
                              index,
                          ),
                      )
                    }
                    className="absolute -right-1 -top-1 h-5 w-5 items-center justify-center rounded-full bg-[#2F416D]"
                  >
                    <X
                      size={
                        11
                      }
                      color="#FFFFFF"
                    />
                  </Pressable>
                </View>
              ),
            )}
          </ScrollView>
        )}

        {/* ================================================= */}
        {/* REPLY */}
        {/* ================================================= */}

        {replyMessage && (
          <View className="flex-row items-center border-t border-[#E2E8F0] bg-white px-4 py-2.5">
            <View className="h-9 w-1 rounded-full bg-[#587C8D]" />

            <CornerUpLeft
              size={
                15
              }
              color="#587C8D"
              style={{
                marginLeft:
                  10,
              }}
            />

            <View className="ml-2 flex-1">
              <Text className="text-[10px] font-semibold text-[#2F416D]">
                Trả lời{" "}
                {replyMessage.senderName ??
                  "tin nhắn"}
              </Text>

              <Text
                numberOfLines={
                  1
                }
                className="mt-0.5 text-[10px] text-[#64748B]"
              >
                {replyMessage.messageType ===
                "IMAGE"
                  ? "[Hình ảnh]"
                  : replyMessage.content}
              </Text>
            </View>

            <Pressable
              onPress={() =>
                setReplyMessage(
                  null,
                )
              }
              className="h-8 w-8 items-center justify-center"
            >
              <X
                size={
                  16
                }
                color="#64748B"
              />
            </Pressable>
          </View>
        )}

        {/* ================================================= */}
        {/* MODERATION NOTICE */}
        {/* ================================================= */}

        {moderationNotice && (
          <View
            className={`mx-3 mb-2 rounded-xl border px-3 py-2 ${
              moderationNotice.type ===
              "BLOCKED"
                ? "border-red-200 bg-red-50"
                : "border-amber-200 bg-amber-50"
            }`}
          >
            <Text
              className={`text-[10px] font-semibold ${
                moderationNotice.type ===
                "BLOCKED"
                  ? "text-red-600"
                  : "text-amber-700"
              }`}
            >
              {
                moderationNotice.message
              }
            </Text>
          </View>
        )}

        {/* ================================================= */}
        {/* INPUT */}
        {/* ================================================= */}

        <View className="border-t border-[#E2E8F0] bg-white px-3 pb-2.5 pt-2">
          <View className="flex-row items-end">
            <Pressable
              disabled={
                bookingChatClosed
              }
              onPress={() =>
                void chooseImages()
              }
              className="mr-1 h-11 w-11 items-center justify-center rounded-full active:bg-[#F1F5F9]"
            >
              <ImageIcon
                size={
                  20
                }
                color={
                  bookingChatClosed
                    ? "#CBD5E1"
                    : "#587C8D"
                }
              />
            </Pressable>

            <View
              className={`mr-2 flex-1 flex-row items-end rounded-[22px] border px-3 ${
                connected
                  ? "border-[#E2E8F0] bg-[#F8FAFC]"
                  : "border-amber-200 bg-amber-50"
              }`}
            >
              <TextInput
                value={
                  text
                }
                onChangeText={
                  handleChangeText
                }
                editable={
                  !bookingChatClosed
                }
                multiline
                maxLength={
                  2000
                }
                placeholder={
                  bookingChatClosed
                    ? "Phòng chat đã đóng"
                    : connected
                      ? "Nhập tin nhắn..."
                      : "Đang kết nối..."
                }
                placeholderTextColor="#94A3B8"
                textAlignVertical="center"
                className="max-h-[110px] min-h-[43px] flex-1 py-2.5 text-[13px] leading-5 text-[#172033]"
              />
            </View>

            <Pressable
              disabled={
                (!text.trim() &&
                  selectedImages.length ===
                    0) ||
                bookingChatClosed ||
                !connected
              }
              onPress={() =>
                void handleSend()
              }
              className={`h-11 w-11 items-center justify-center rounded-full ${
                (text.trim() ||
                  selectedImages.length >
                    0) &&
                connected &&
                !bookingChatClosed
                  ? "bg-[#2F416D]"
                  : "bg-[#CBD5E1]"
              }`}
            >
              <Send
                size={
                  18
                }
                color="#FFFFFF"
              />
            </Pressable>
          </View>
        </View>
      </KeyboardAvoidingView>

      {/* ================================================= */}
      {/* PROVIDER INFO */}
      {/* ================================================= */}

      <Modal
        visible={
          showInfo
        }
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() =>
          setShowInfo(
            false,
          )
        }
      >
        <SafeAreaView className="flex-1 bg-white">
          <View className="h-14 flex-row items-center justify-between border-b border-[#E2E8F0] px-4">
            <Text className="text-[16px] font-semibold text-[#172033]">
              Thông tin đối tác
            </Text>

            <Pressable
              onPress={() =>
                setShowInfo(
                  false,
                )
              }
              className="h-9 w-9 items-center justify-center rounded-full bg-[#F8FAFC]"
            >
              <X
                size={
                  18
                }
                color="#64748B"
              />
            </Pressable>
          </View>

          <ScrollView
            contentContainerStyle={{
              paddingBottom:
                30,
            }}
          >
            <View className="items-center border-b border-[#E2E8F0] px-5 py-6">
              <ChatAvatar
                src={
                  providerInfo.avatar
                }
                name={
                  providerInfo.name
                }
                providerType={
                  params.providerType
                }
                size="xl"
                rounded="xl"
              />

              <Text className="mt-3 text-[16px] font-semibold text-[#172033]">
                {
                  providerInfo.name
                }
              </Text>

              <Text className="mt-1 text-[11px] font-medium text-[#587C8D]">
                {
                  providerInfo.businessType
                }
              </Text>

              {!!providerInfo.category && (
                <Text className="mt-1 text-[10px] text-[#64748B]">
                  {
                    providerInfo.category
                  }
                </Text>
              )}

              {!!providerInfo.description && (
                <Text className="mt-3 text-center text-[11px] leading-5 text-[#64748B]">
                  {
                    providerInfo.description
                  }
                </Text>
              )}
            </View>

            <View className="flex-row items-center justify-between border-b border-[#E2E8F0] px-5 py-4">
              <Text className="text-[12px] text-[#64748B]">
                Điểm đánh giá
              </Text>

              <View className="flex-row items-center">
                <Star
                  size={
                    15
                  }
                  color="#F59E0B"
                  fill="#F59E0B"
                />

                <Text className="ml-1 text-[13px] font-semibold text-[#172033]">
                  {
                    providerInfo.rating
                  }
                </Text>

                <Text className="ml-1 text-[10px] text-[#64748B]">
                  (
                  {
                    providerInfo.reviews
                  }
                  )
                </Text>
              </View>
            </View>

            <View className="px-5 py-5">
              <Text className="mb-3 text-[11px] font-semibold uppercase text-[#587C8D]">
                Thông tin liên hệ
              </Text>

              {[
                [
                  Phone,
                  "Hotline đặt dịch vụ",
                  providerInfo.phone,
                ],

                [
                  Mail,
                  "Email hỗ trợ",
                  providerInfo.email,
                ],

                [
                  MapPin,
                  "Địa chỉ",
                  providerInfo.address,
                ],
              ].map(
                ([
                  Icon,
                  label,
                  value,
                ]: any) => (
                  <View
                    key={
                      label
                    }
                    className="mb-3 flex-row rounded-2xl bg-[#F8FAFC] p-3"
                  >
                    <Icon
                      size={
                        16
                      }
                      color="#587C8D"
                    />

                    <View className="ml-3 flex-1">
                      <Text className="text-[10px] text-[#64748B]">
                        {
                          label
                        }
                      </Text>

                      <Text className="mt-1 text-[12px] font-medium text-[#172033]">
                        {
                          value
                        }
                      </Text>
                    </View>
                  </View>
                ),
              )}
            </View>
          </ScrollView>
        </SafeAreaView>
      </Modal>
    </SafeAreaView>
  );
}