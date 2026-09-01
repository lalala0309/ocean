import {
    Bell,
    CheckCheck,
    X,
} from "lucide-react-native";

import {
    Modal,
    Pressable,
    SafeAreaView,
    ScrollView,
    Text,
    View,
} from "react-native";

// =====================================================
// PROPS
// =====================================================

type Props = {
    visible: boolean;
    onClose: () => void;
    sections?: any[];
};

// =====================================================
// USER NOTIFICATION MODAL
// =====================================================

export default function UserNotificationModal({
    visible,
    onClose,
    sections = [],
}: Props) {
    return (
        <Modal
            visible={
                visible
            }
            animationType="slide"
            onRequestClose={
                onClose
            }
        >
            {/* ================================= */}
            {/* SAFE AREA */}
            {/* ================================= */}

            <SafeAreaView className="flex-1 bg-white">
                <View className="flex-1 bg-white">
                    {/* ================================= */}
                    {/* HEADER */}
                    {/* ================================= */}

                    <View className="flex-row items-center border-b border-slate-100 px-4 pb-3 pt-2">
                        {/* ICON */}

                        <View className="h-9 w-9 items-center justify-center rounded-xl bg-[#CBD9E6]/40">
                            <Bell
                                size={18}
                                color="#2F416D"
                            />
                        </View>

                        {/* TITLE */}

                        <Text className="ml-3 flex-1 text-base font-black text-[#172033]">
                            Thông báo
                        </Text>

                        {/* READ ALL */}

                        <Pressable
                            hitSlop={
                                6
                            }
                            className="mr-3 flex-row items-center active:opacity-60"
                        >
                            <CheckCheck
                                size={14}
                                color="#587C8D"
                            />

                            <Text className="ml-1 text-[10px] font-bold text-[#587C8D]">
                                Đọc tất cả
                            </Text>
                        </Pressable>

                        {/* CLOSE */}

                        <Pressable
                            onPress={
                                onClose
                            }
                            hitSlop={
                                8
                            }
                            className="h-8 w-8 items-center justify-center rounded-lg active:bg-slate-100"
                        >
                            <X
                                size={21}
                                color="#64748B"
                            />
                        </Pressable>
                    </View>

                    {/* ================================= */}
                    {/* CONTENT */}
                    {/* ================================= */}

                    <ScrollView
                        className="flex-1"
                        showsVerticalScrollIndicator={
                            false
                        }
                        contentContainerStyle={{
                            flexGrow:
                                sections.length ===
                                0
                                    ? 1
                                    : undefined,

                            paddingBottom:
                                20,
                        }}
                    >
                        {/* ================================= */}
                        {/* EMPTY */}
                        {/* ================================= */}

                        {sections.length ===
                        0 ? (
                            <View className="flex-1 items-center justify-center px-5">
                                <Bell
                                    size={34}
                                    color="#CBD5E1"
                                />

                                <Text className="mt-3 font-bold text-slate-500">
                                    Chưa có thông báo
                                </Text>
                            </View>
                        ) : (
                            /* ================================= */
                            /* SECTIONS */
                            /* ================================= */

                            sections.map(
                                (
                                    section,
                                    index,
                                ) => (
                                    <View
                                        key={
                                            index
                                        }
                                    >
                                        {/* ============================= */}
                                        {/* SECTION TITLE */}
                                        {/* ============================= */}

                                        <Text className="bg-slate-50 px-4 py-2 text-[9px] font-bold uppercase text-[#587C8D]">
                                            {
                                                section.title
                                            }
                                        </Text>

                                        {/* ============================= */}
                                        {/* NOTIFICATIONS */}
                                        {/* ============================= */}

                                        {section.items?.map(
                                            (
                                                item: any,
                                            ) => (
                                                <Pressable
                                                    key={
                                                        item.id
                                                    }
                                                    className={`border-b border-slate-100 px-4 py-3 active:opacity-80 ${
                                                        item.isUnread
                                                            ? "bg-[#587C8D]/5"
                                                            : "bg-white"
                                                    }`}
                                                >
                                                    <View className="flex-row">
                                                        {/* ================= */}
                                                        {/* ICON */}
                                                        {/* ================= */}

                                                        <View className="h-10 w-10 items-center justify-center rounded-full bg-[#CBD9E6]/50">
                                                            <Bell
                                                                size={
                                                                    17
                                                                }
                                                                color="#587C8D"
                                                            />
                                                        </View>

                                                        {/* ================= */}
                                                        {/* CONTENT */}
                                                        {/* ================= */}

                                                        <View className="ml-3 flex-1">
                                                            {/* TITLE */}

                                                            <Text
                                                                className={`text-xs text-[#172033] ${
                                                                    item.isUnread
                                                                        ? "font-black"
                                                                        : "font-semibold"
                                                                }`}
                                                            >
                                                                {
                                                                    item.title
                                                                }
                                                            </Text>

                                                            {/* DESCRIPTION */}

                                                            <Text className="mt-1 text-[10px] leading-4 text-slate-500">
                                                                {
                                                                    item.content
                                                                }
                                                            </Text>

                                                            {/* TIME */}

                                                            <Text className="mt-1 text-[9px] text-slate-400">
                                                                {
                                                                    item.time
                                                                }
                                                            </Text>
                                                        </View>

                                                        {/* ================= */}
                                                        {/* UNREAD */}
                                                        {/* ================= */}

                                                        {item.isUnread && (
                                                            <View className="mt-2 h-2 w-2 rounded-full bg-red-500" />
                                                        )}
                                                    </View>
                                                </Pressable>
                                            ),
                                        )}
                                    </View>
                                ),
                            )
                        )}
                    </ScrollView>
                </View>
            </SafeAreaView>
        </Modal>
    );
}