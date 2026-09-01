import type {
    BottomTabBarProps,
} from "@react-navigation/bottom-tabs";

import {
    CalendarDays,
    House,
    MessageCircleMore,
    UserRound,
} from "lucide-react-native";

import React, {
    useEffect,
    useRef,
    useState,
} from "react";

import {
    Animated,
    Pressable,
    Text,
    View,
} from "react-native";

const ICONS = {
    ProviderHome: House,
    ProviderOrders: CalendarDays,
    ProviderMessages: MessageCircleMore,
    ProviderProfile: UserRound,
} as const;

const LABELS = {
    ProviderHome: "Trang chủ",
    ProviderOrders: "Đơn hàng",
    ProviderMessages: "Tin nhắn",
    ProviderProfile: "Hồ sơ",
} as const;

export default function ProviderCustomTabBar({
    state,
    descriptors,
    navigation,
    insets,
}: BottomTabBarProps) {
    const [containerWidth, setContainerWidth] =
        useState(0);

    const translateX =
        useRef(
            new Animated.Value(0),
        ).current;

    const routeCount =
        state.routes.length;

    const tabWidth =
        containerWidth > 0
            ? containerWidth / routeCount
            : 0;

    useEffect(() => {
        if (tabWidth <= 0) {
            return;
        }

        Animated.spring(
            translateX,
            {
                toValue:
                    state.index *
                    tabWidth,

                useNativeDriver: true,

                damping: 18,
                stiffness: 180,
                mass: 0.8,
            },
        ).start();
    }, [
        state.index,
        tabWidth,
        translateX,
    ]);

    return (
        <View
            className="
                border-t
                border-border
                bg-white
            "
            style={{
                paddingBottom:
                    Math.max(
                        insets.bottom,
                        8,
                    ),
            }}
        >
            <View
                className="
                    relative
                    h-[62px]
                    flex-row
                "
                onLayout={(event) => {
                    setContainerWidth(
                        event.nativeEvent
                            .layout.width,
                    );
                }}
            >
                {tabWidth > 0 && (
                    <Animated.View
                        pointerEvents="none"
                        className="
                            absolute
                            top-0
                            h-[3px]
                            items-center
                        "
                        style={{
                            width: tabWidth,

                            transform: [
                                {
                                    translateX,
                                },
                            ],
                        }}
                    >
                        <View
                            className="
                                h-[3px]
                                w-[70%]
                                rounded-b-full
                                bg-primary
                            "
                        />
                    </Animated.View>
                )}

                {state.routes.map(
                    (
                        route,
                        index,
                    ) => {
                        const isFocused =
                            state.index ===
                            index;

                        const Icon =
                            ICONS[
                                route.name as keyof typeof ICONS
                            ];

                        const label =
                            LABELS[
                                route.name as keyof typeof LABELS
                            ];

                        const options =
                            descriptors[
                                route.key
                            ].options;

                        const badge =
                            options.tabBarBadge;

                        const onPress =
                            () => {
                                const event =
                                    navigation.emit(
                                        {
                                            type: "tabPress",

                                            target:
                                                route.key,

                                            canPreventDefault:
                                                true,
                                        },
                                    );

                                if (
                                    !isFocused &&
                                    !event.defaultPrevented
                                ) {
                                    navigation.navigate(
                                        route.name,
                                        route.params,
                                    );
                                }
                            };

                        const onLongPress =
                            () => {
                                navigation.emit(
                                    {
                                        type: "tabLongPress",

                                        target:
                                            route.key,
                                    },
                                );
                            };

                        return (
                            <Pressable
                                key={
                                    route.key
                                }
                                accessibilityRole="button"
                                accessibilityState={
                                    isFocused
                                        ? {
                                              selected:
                                                  true,
                                          }
                                        : {}
                                }
                                accessibilityLabel={
                                    options.tabBarAccessibilityLabel
                                }
                                testID={
                                    options.tabBarButtonTestID
                                }
                                onPress={
                                    onPress
                                }
                                onLongPress={
                                    onLongPress
                                }
                                className="
                                    flex-1
                                    items-center
                                    justify-center
                                    active:bg-slate-50
                                "
                            >
                                <AnimatedTabContent
                                    focused={
                                        isFocused
                                    }
                                >
                                    <View className="relative items-center justify-center">
                                        <Icon
                                            size={
                                                isFocused
                                                    ? 25
                                                    : 23
                                            }
                                            color={
                                                isFocused
                                                    ? "#2F416D"
                                                    : "#64748B"
                                            }
                                            strokeWidth={
                                                isFocused
                                                    ? 2.6
                                                    : 2
                                            }
                                        />

                                        {typeof badge ===
                                            "number" &&
                                            badge >
                                                0 && (
                                                <View
                                                    className="
                                                        absolute
                                                        -right-3
                                                        -top-2
                                                        min-w-[18px]
                                                        items-center
                                                        justify-center
                                                        rounded-full
                                                        bg-danger
                                                        px-1
                                                    "
                                                >
                                                    <Text className="text-[10px] font-bold text-white">
                                                        {badge >
                                                        99
                                                            ? "99+"
                                                            : badge}
                                                    </Text>
                                                </View>
                                            )}
                                    </View>

                                    <Text
                                        className={`mt-1 text-[11px] ${
                                            isFocused
                                                ? "font-bold text-primary"
                                                : "font-semibold text-text-secondary"
                                        }`}
                                    >
                                        {label}
                                    </Text>
                                </AnimatedTabContent>
                            </Pressable>
                        );
                    },
                )}
            </View>
        </View>
    );
}

type AnimatedTabContentProps = {
    focused: boolean;
    children: React.ReactNode;
};

function AnimatedTabContent({
    focused,
    children,
}: AnimatedTabContentProps) {
    const scale =
        useRef(
            new Animated.Value(
                focused
                    ? 1
                    : 0.96,
            ),
        ).current;

    const translateY =
        useRef(
            new Animated.Value(
                focused
                    ? -1
                    : 0,
            ),
        ).current;

    useEffect(() => {
        Animated.parallel([
            Animated.spring(
                scale,
                {
                    toValue:
                        focused
                            ? 1
                            : 0.96,

                    useNativeDriver:
                        true,

                    damping: 16,
                    stiffness: 220,
                    mass: 0.7,
                },
            ),

            Animated.spring(
                translateY,
                {
                    toValue:
                        focused
                            ? -2
                            : 0,

                    useNativeDriver:
                        true,

                    damping: 16,
                    stiffness: 220,
                    mass: 0.7,
                },
            ),
        ]).start();
    }, [
        focused,
        scale,
        translateY,
    ]);

    return (
        <Animated.View
            className="
                items-center
                justify-center
            "
            style={{
                transform: [
                    {
                        scale,
                    },
                    {
                        translateY,
                    },
                ],
            }}
        >
            {children}
        </Animated.View>
    );
}