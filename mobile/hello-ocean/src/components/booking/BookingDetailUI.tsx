import React, { useState } from 'react';
import { View, Text, Pressable, Image, Modal, ActivityIndicator } from 'react-native';
import { ArrowLeft, RefreshCw, Check, ChevronDown, ChevronRight, UserRound, X } from 'lucide-react-native';
import { resolveComplaintAssetUrl } from '../../api/ComplaintApi';
import { date, STATUS, type TimelineEvent } from '../../utils/bookingDetailUtils';
export function Header({ title, onBack, onRefresh }: {
    title: string;
    onBack: () => void;
    onRefresh: () => void;
}) { return <View className="h-12 flex-row items-center gap-3 border-b border-slate-200 bg-white px-3"><Pressable onPress={onBack} hitSlop={10}><ArrowLeft color="#2F416D" size={21}/></Pressable><Text className="flex-1 text-[17px] font-semibold text-[#2F416D]">{title}</Text><Pressable onPress={onRefresh} hitSlop={10}><RefreshCw size={18} color="#587C8D"/></Pressable></View>; }
export function Section({ title, children }: {
    title?: string;
    children: React.ReactNode;
}) { return <View className="mb-1.5 gap-2 bg-white px-3 py-3">{title && <Text className="text-[14px] font-bold text-[#2F416D]">{title}</Text>}{children}</View>; }
export function Line({ label, value }: {
    label: string;
    value: unknown;
}) { return <View className="flex-row items-start gap-3"><Text className="max-w-[45%] text-[12px] text-[#587C8D]">{label}</Text><Text selectable className="flex-1 text-right text-[12px] text-slate-700">{value == null || value === '' ? '—' : String(value)}</Text></View>; }
export function Small({ children }: {
    children: React.ReactNode;
}) { return <Text className="text-[12px] leading-5 text-[#587C8D]">{children}</Text>; }
export function ErrorRow({ text, retry }: {
    text: string;
    retry: () => void;
}) { return <Pressable onPress={retry}><Text className="text-[12px] text-rose-600">{text} · Thử lại</Text></Pressable>; }
export function Action({ label, onPress, primary = false, disabled = false }: {
    label: string;
    onPress: () => void;
    primary?: boolean;
    disabled?: boolean;
}) { return <Pressable accessibilityRole="button" disabled={disabled} onPress={onPress} className={`min-h-[44px] flex-1 items-center justify-center rounded-md border px-2 py-2 ${disabled ? 'border-slate-200 bg-slate-100' : primary ? 'border-[#2F416D] bg-[#2F416D]' : 'border-[#CBD9E6] bg-white'}`}><Text className={`text-center text-[12px] font-semibold ${disabled ? 'text-slate-400' : primary ? 'text-white' : 'text-[#2F416D]'}`}>{label}</Text></Pressable>; }
export function Loading() { return <View className="flex-1 items-center justify-center"><ActivityIndicator color="#2F416D"/><Small>Đang tải thông tin...</Small></View>; }
export function Banner({ status, reason }: {
    status: string;
    reason?: string;
}) { return <View className="bg-[#2F416D] px-3 py-4"><Text className="text-[17px] font-bold text-white">{STATUS[status] ?? status}</Text>{!!reason && <Text className="mt-1 text-[12px] text-white">{reason}</Text>}</View>; }
export function Progress({ status }: {
    status: string;
}) { const names = ['Chờ xác nhận', 'Xác nhận', 'Đang đến', 'Đã đến', 'Thực hiện', 'Hoàn tất']; const current = ({ PENDING: 0, CONFIRMED: 1, ASSIGNED: 1, ON_THE_WAY: 2, ARRIVAL_CONFIRMING: 3, ARRIVED: 3, START_WORK_CONFIRMING: 3, IN_PROGRESS: 4, COMPLETION_CONFIRMING: 4, COMPLETED: 5 } as Record<string, number>)[status]; if (status === 'PENDING_PAYMENT')
    return <View className="rounded-md bg-amber-50 p-2"><Text className="text-[12px] text-amber-800">Đơn đang chờ thanh toán trước khi gửi nhà cung cấp xác nhận.</Text></View>; if (current == null)
    return null; return <View className="flex-row items-start py-1">{names.map((name, i) => <View key={name} className="flex-1 items-center gap-1"><View className="w-full flex-row items-center"><View className={`h-px flex-1 ${i === 0 ? 'bg-transparent' : i <= current ? 'bg-[#587C8D]' : 'bg-slate-200'}`}/><View className={`h-6 w-6 items-center justify-center rounded-full border ${i <= current ? 'border-[#2F416D] bg-[#2F416D]' : 'border-slate-200 bg-white'}`}>{(i < current || status === 'COMPLETED') ? <Check size={12} color="white"/> : <Text className={`text-[10px] ${i === current ? 'text-white' : 'text-slate-400'}`}>{i + 1}</Text>}</View><View className={`h-px flex-1 ${i === 5 ? 'bg-transparent' : i < current ? 'bg-[#587C8D]' : 'bg-slate-200'}`}/></View><Text className={`text-center text-[10px] ${i <= current ? 'text-[#2F416D]' : 'text-slate-400'}`}>{name}</Text></View>)}</View>; }
export function Timeline({ events }: {
    events: TimelineEvent[];
}) { return <View>{events.length ? events.map((e, i) => <View key={e.key} className="min-h-[52px] flex-row gap-2"><View className="w-4 items-center"><View className={`mt-1 h-3 w-3 rounded-full ${i === 0 ? 'bg-[#2F416D]' : 'bg-slate-300'}`}/>{i < events.length - 1 && <View className="w-px flex-1 bg-slate-200"/>}</View><View className="flex-1 pb-3"><Text className={`text-[12px] ${i === 0 ? 'font-semibold text-[#2F416D]' : 'text-slate-700'}`}>{e.title}</Text><Text className="mt-0.5 text-[11px] text-slate-400">{date(e.time)}</Text>{!!e.description && <Small>{e.description}</Small>}</View></View>) : <Small>Chưa có dữ liệu lịch sử hoạt động.</Small>}</View>; }
export function Photo({ path, avatar = false }: {
    path?: string | null;
    avatar?: boolean;
}) { const uri = resolveComplaintAssetUrl(path); const [bad, setBad] = useState(''); return uri && bad !== uri ? <Image source={{ uri }} onError={() => setBad(uri)} resizeMode="cover" className="h-full w-full"/> : <View className="flex-1 items-center justify-center bg-slate-100">{avatar ? <UserRound size={20} color="#587C8D"/> : <Text className="text-[10px] text-slate-400">Không có ảnh</Text>}</View>; }
export function Photos({ paths }: {
    paths: string[];
}) { const [selected, setSelected] = useState<string | null>(null); return <><View className="flex-row flex-wrap gap-2">{paths.map((p, i) => <Pressable key={`${p}-${i}`} onPress={() => setSelected(p)} className="h-16 w-16 overflow-hidden rounded-md"><Photo path={p}/></Pressable>)}</View><Modal visible={!!selected} transparent onRequestClose={() => setSelected(null)}><View className="flex-1 items-center justify-center bg-black/95"><Image source={{ uri: resolveComplaintAssetUrl(selected) }} resizeMode="contain" style={{ width: '100%', height: '80%' }}/><Pressable onPress={() => setSelected(null)} className="absolute right-4 top-14 rounded-full bg-white/20 p-3"><X color="white" size={23}/></Pressable></View></Modal></>; }
