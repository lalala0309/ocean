import React, { useEffect, useState } from 'react';
import { View, Text, Pressable, Image, Modal, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { PhoneOff, Mic, MicOff, UserRound, Volume2 } from 'lucide-react-native';
import type { CallSession } from '../../api/CallApi';
import { resolveComplaintAssetUrl } from '../../api/ComplaintApi';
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
function duration(value: number) { return `${String(Math.floor(value / 60)).padStart(2, '0')}:${String(value % 60).padStart(2, '0')}`; }
export default function CallPanel(p: Props) {
    const [now, setNow] = useState(Date.now());
    useEffect(() => {
        if (p.call?.status !== 'ACCEPTED')
            return;

        setNow(Date.now());

        const t = setInterval(() => setNow(Date.now()), 1000);

        return () => clearInterval(t);
    }, [p.call?.callSessionId, p.call?.status]);
    if (!p.call)
        return p.finished ? <View
            pointerEvents="none"
            className="absolute bottom-24 left-5 right-5 z-50 items-center"
        >
        <Text className="rounded-lg bg-slate-900 px-4 py-3 text-[13px] text-white">
            {p.finished}
        </Text>
    </View> : null;
    const call = p.call;
    const accepted = call.status === 'ACCEPTED';
    const incoming = !accepted && Number(call.receiverId) === p.currentUserId;
    const acceptedAt = new Date(call.acceptedAt || '').getTime();
    const elapsed = Number.isFinite(acceptedAt) ? Math.max(0, Math.floor((now - acceptedAt) / 1000)) : 0;
    const uri = resolveComplaintAssetUrl(p.remote?.avatarUrl);
    const name = p.remote?.fullName || p.remote?.name || p.remote?.displayName || 'Người dùng Ocean';
    const disabled = p.busy || !p.connected;
    const audioReady = accepted && p.connection === 'CONNECTED';
    const showPrompt =
        accepted &&
        p.micPrompt &&
        !audioReady;
    return <Modal visible animationType="fade" presentationStyle="fullScreen" onRequestClose={() => {}}>
        <SafeAreaView style={{ flex: 1, backgroundColor: '#2F416D' }} edges={['top', 'bottom']}>
            <View style={{flex:1}}>
            <View className="items-center px-4 pt-4 pb-2">
                <Text className="text-[14px] font-medium text-white">
                    Cuộc gọi Ocean
                </Text>
            </View>
            <View className="flex-1 items-center justify-center gap-3 px-5">
                <View className="h-24 w-24 items-center justify-center overflow-hidden rounded-full bg-[#CBD9E6]">
                    {uri ? <Image source={{ uri }} className="h-full w-full"/> : <UserRound size={42} color="#2F416D"/>}
                </View>
                {!accepted && (
                    <Text className="text-[14px] text-[#CBD9E6]">
                        {incoming ? 'Cuộc gọi đến' : 'Đang gọi đi'}
                    </Text>
                )}
                <Text className="text-center text-[24px] font-semibold text-white">{name}</Text>
                <Text className="text-[13px] text-[#CBD9E6]">Đơn #{call.bookingId}</Text>
                {accepted && (
                    <Text className="text-[24px] font-semibold text-white">
                        {duration(elapsed)}
                    </Text>
                )}
                <Text className="text-center text-[13px] text-[#CBD9E6]">
                    {!p.connected ? 'Đang kết nối lại máy chủ' : accepted ? (p.connection === 'CONNECTED' ? 'Âm thanh đã kết nối' : p.connection === 'PREPARING' ? 'Đang chuẩn bị âm thanh' : p.connection === 'FAILED' ? 'Không thiết lập được âm thanh' : 'Đang thiết lập âm thanh') : p.busy ? 'Đang xử lý...' : 'Cuộc gọi Ocean'}
                </Text>
                {!!p.error && <Text className="rounded-lg bg-white/10 p-3 text-center text-[13px] text-white">
                    {p.error}
                </Text>}
            </View>
            <View style={styles.controls}>
                {audioReady && <Pressable accessibilityRole="button" accessibilityLabel={p.muted ? 'Bật mic' : 'Tắt mic'} onPress={p.toggleMute} style={styles.control}>
                    <View style={[styles.circle, p.muted && styles.selected]}>
                        {p.muted ? <MicOff color="#2F416D" size={23}/> : <Mic color="white" size={23}/>}
                    </View>
                    <Text style={styles.label}>{p.muted ? 'Bật mic' : 'Tắt mic'}</Text>
                </Pressable>}
                <Pressable accessibilityRole="button" disabled={disabled} onPress={accepted ? p.end : incoming ? p.reject : p.cancel} style={[styles.control, incoming && {paddingTop:6}, disabled && { opacity: 0.5 }]}>
                    <View style={[styles.circle, styles.hangup, !accepted && {width:56,height:56,borderRadius:28}]}>
                        <PhoneOff color="white" size={26}/>
                    </View>
                    <Text style={styles.label}>{accepted ? 'Kết thúc' : incoming ? 'Từ chối' : 'Hủy gọi'}</Text>
                </Pressable>
                {audioReady && <Pressable accessibilityRole="button" accessibilityLabel={p.speaker ? 'Tắt loa ngoài' : 'Bật loa ngoài'} accessibilityState={{selected:p.speaker,disabled:p.speakerBusy}} disabled={p.speakerBusy} onPress={p.toggleSpeaker} style={[styles.control,p.speakerBusy && {opacity:0.5}]}>
                    <View style={[styles.circle, p.speaker && styles.selected]}>
                        <Volume2 color={p.speaker ? '#2F416D' : 'white'} size={24}/>
                    </View>
                    <Text style={styles.label}>Loa ngoài</Text>
                </Pressable>}
                {incoming && <View style={styles.acceptPlaceholder}/>}
            </View>
            {/* Một WebView duy nhất, luôn ở cùng vị trí trong cây React. */}
{/* Giữ nguyên WebView trong suốt phiên gọi */}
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
    </Modal>;
}

const styles = StyleSheet.create({
    controls: { flexDirection:'row', alignItems:'flex-start', justifyContent:'center', gap:20, paddingHorizontal:12, paddingBottom:32, minHeight:122 },
    control: {width:88, alignItems:'center', gap:8},
    circle: {width:56,height:56,borderRadius:28,alignItems:'center',justifyContent:'center',backgroundColor:'#587C8D'},
    selected: {backgroundColor:'#CBD9E6'},
    hangup: {width:64,height:64,borderRadius:32,backgroundColor:'#DC2626'},
    label: {fontSize:12,color:'#FFFFFF'},
    acceptPlaceholder: {width:112,height:90},
    
    engineSlot: {
    position: "absolute",
    overflow: "hidden",
},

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

micHidden: {
    width: 112,
    height: 90,
    bottom: 0,
    right: 0,
    opacity: 0,
    zIndex: 0,
},
});
