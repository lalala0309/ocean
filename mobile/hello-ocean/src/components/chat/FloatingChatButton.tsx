import { MessageSquare } from "lucide-react-native";
import { Animated, Dimensions, PanResponder, Pressable, StyleSheet, Text, View } from "react-native";
import { useMemo, useRef } from "react";

type Props = { navigation: any; screenName?: string; unreadCount?: number };
const BUTTON_SIZE = 54;
const EDGE_MARGIN = 14;

export default function FloatingChatButton({ navigation, screenName = "UserChat", unreadCount = 0 }: Props) {
  const screen = Dimensions.get("window");
  const position = useRef(new Animated.ValueXY({
    x: screen.width - BUTTON_SIZE - EDGE_MARGIN,
    y: screen.height - 190,
  })).current;
  const offset = useRef({ x: screen.width - BUTTON_SIZE - EDGE_MARGIN, y: screen.height - 190 });
  const moved = useRef(false);

  const panResponder = useMemo(() => PanResponder.create({
    onStartShouldSetPanResponder: () => true,
    onMoveShouldSetPanResponder: (_, g) => Math.abs(g.dx) > 3 || Math.abs(g.dy) > 3,
    onPanResponderGrant: () => { moved.current = false; },
    onPanResponderMove: (_, g) => {
      if (Math.abs(g.dx) > 3 || Math.abs(g.dy) > 3) moved.current = true;
      const x = Math.max(EDGE_MARGIN, Math.min(offset.current.x + g.dx, screen.width - BUTTON_SIZE - EDGE_MARGIN));
      const y = Math.max(50, Math.min(offset.current.y + g.dy, screen.height - BUTTON_SIZE - 100));
      position.setValue({ x, y });
    },
    onPanResponderRelease: (_, g) => {
      let x = Math.max(EDGE_MARGIN, Math.min(offset.current.x + g.dx, screen.width - BUTTON_SIZE - EDGE_MARGIN));
      const y = Math.max(50, Math.min(offset.current.y + g.dy, screen.height - BUTTON_SIZE - 100));
      x = x + BUTTON_SIZE / 2 < screen.width / 2 ? EDGE_MARGIN : screen.width - BUTTON_SIZE - EDGE_MARGIN;
      offset.current = { x, y };
      Animated.spring(position, { toValue: { x, y }, useNativeDriver: false }).start();
      if (!moved.current) navigation.navigate(screenName);
    },
  }), [navigation, position, screen.height, screen.width, screenName]);

  return (
    <Animated.View {...panResponder.panHandlers} style={[styles.wrapper, { transform: [{ translateX: position.x }, { translateY: position.y }] }]}> 
      <Pressable style={styles.button}>
        <MessageSquare size={23} color="#FFFFFF" strokeWidth={2} />
        {unreadCount > 0 && (
          <View style={styles.badge}>
            <Text style={styles.badgeText}>{unreadCount > 99 ? "99+" : unreadCount}</Text>
          </View>
        )}
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  wrapper: { position: "absolute", left: 0, top: 0, zIndex: 999, elevation: 15 },
  button: { width: BUTTON_SIZE, height: BUTTON_SIZE, borderRadius: BUTTON_SIZE / 2, backgroundColor: "#2F416D", alignItems: "center", justifyContent: "center", shadowColor: "#000", shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.18, shadowRadius: 6, elevation: 8 },
  badge: { position: "absolute", top: -3, right: -3, minWidth: 19, height: 19, paddingHorizontal: 4, borderRadius: 10, alignItems: "center", justifyContent: "center", backgroundColor: "#DC2626", borderWidth: 2, borderColor: "#FFFFFF" },
  badgeText: { color: "#FFFFFF", fontSize: 9, fontWeight: "700" },
});
