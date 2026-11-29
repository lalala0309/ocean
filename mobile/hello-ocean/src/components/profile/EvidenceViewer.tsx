import { useEffect, useMemo, useRef, useState } from "react";
import { Image, Modal, PanResponder, Pressable, Text, View } from "react-native";
import { ChevronLeft, ChevronRight, Minus, Plus, RotateCcw, X } from "lucide-react-native";
import { SafeAreaProvider, SafeAreaView } from "react-native-safe-area-context";

export type EvidencePreview = { images: string[]; index: number };
const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(max, value));

export default function EvidenceViewer({ preview, onClose }: { preview: EvidencePreview; onClose: () => void }) {
    const [index, setIndex] = useState(preview.index);
    const [zoom, setZoom] = useState(1);
    const [offset, setOffset] = useState({ x: 0, y: 0 });
    const [stage, setStage] = useState({ width: 0, height: 0 });
    const current = useRef({ zoom, offset, stage });
    current.current = { zoom, offset, stage };
    const origin = useRef({ zoom: 1, x: 0, y: 0, distance: 0 });
    const reset = () => { setZoom(1); setOffset({ x: 0, y: 0 }); };
    useEffect(reset, [index]);
    const pan = useMemo(() => PanResponder.create({
        onStartShouldSetPanResponder: () => true,
        onMoveShouldSetPanResponder: () => true,
        onPanResponderGrant: () => {
            const c = current.current;
            origin.current = { zoom: c.zoom, x: c.offset.x, y: c.offset.y, distance: 0 };
        },
        onPanResponderMove: (event, gesture) => {
            const touches = event.nativeEvent.touches;
            const start = origin.current;
            const c = current.current;
            if (touches.length >= 2) {
                const d = Math.hypot(touches[0].pageX - touches[1].pageX, touches[0].pageY - touches[1].pageY);
                if (!start.distance) { start.distance = d; start.zoom = c.zoom; }
                const next = clamp(start.zoom * d / Math.max(start.distance, 1), 1, 4);
                setZoom(next);
                setOffset({ x: clamp(c.offset.x, -c.stage.width * (next - 1) / 2, c.stage.width * (next - 1) / 2), y: clamp(c.offset.y, -c.stage.height * (next - 1) / 2, c.stage.height * (next - 1) / 2) });
            } else if (c.zoom > 1 && !start.distance) {
                const maxX = c.stage.width * (c.zoom - 1) / 2;
                const maxY = c.stage.height * (c.zoom - 1) / 2;
                setOffset({ x: clamp(start.x + gesture.dx, -maxX, maxX), y: clamp(start.y + gesture.dy, -maxY, maxY) });
            }
        },
    }), []);
    const changeZoom = (delta: number) => {
        const next = clamp(zoom + delta, 1, 4);
        setZoom(next);
        setOffset(old => ({ x: clamp(old.x, -stage.width * (next - 1) / 2, stage.width * (next - 1) / 2), y: clamp(old.y, -stage.height * (next - 1) / 2, stage.height * (next - 1) / 2) }));
    };
    const go = (delta: number) => setIndex(i => (i + delta + preview.images.length) % preview.images.length);
    const control = (Icon: any, action: () => void, label: string, disabled = false) => (
        <Pressable onPress={action} disabled={disabled} accessibilityLabel={label} className={`h-10 w-10 items-center justify-center rounded-md bg-white/10 ${disabled ? "opacity-40" : ""}`}>
            <Icon size={20} color="white" />
        </Pressable>
    );
    return (
        <Modal visible animationType="fade" presentationStyle="fullScreen" onRequestClose={onClose}>
            <SafeAreaProvider style={{ flex: 1 }}>
                <SafeAreaView style={{ flex: 1, backgroundColor: "#0B1220" }}>
                    <View className="h-12 flex-row items-center justify-between px-3">
                        <Text className="text-[14px] font-semibold text-white">Hình ảnh minh chứng · {index + 1}/{preview.images.length}</Text>
                        {control(X, onClose, "Đóng xem ảnh")}
                    </View>
                    <View style={{ flex: 1, overflow: "hidden" }} onLayout={e => setStage(e.nativeEvent.layout)} {...pan.panHandlers}>
                        <Image source={{ uri: preview.images[index] }} resizeMode="contain" style={{ width: "100%", height: "100%", transform: [{ translateX: offset.x }, { translateY: offset.y }, { scale: zoom }] }} />
                    </View>
                    <Text className="px-3 py-2 text-center text-[11px] text-slate-300">Chụm hai ngón tay để thu phóng, kéo để di chuyển ảnh.</Text>
                    <View className="flex-row items-center justify-center gap-2 px-2 py-2">
                        {control(ChevronLeft, () => go(-1), "Ảnh trước", preview.images.length < 2)}
                        {control(Minus, () => changeZoom(-0.25), "Thu nhỏ", zoom <= 1)}
                        <Text className="w-12 text-center text-[12px] text-white">{Math.round(zoom * 100)}%</Text>
                        {control(Plus, () => changeZoom(0.25), "Phóng to", zoom >= 4)}
                        {control(RotateCcw, reset, "Đặt lại")}
                        {control(ChevronRight, () => go(1), "Ảnh tiếp", preview.images.length < 2)}
                    </View>
                </SafeAreaView>
            </SafeAreaProvider>
        </Modal>
    );
}
