import { memo, useMemo, useState } from 'react';
import { ActivityIndicator, Alert, Image, Modal, Pressable, RefreshControl, SectionList, Text, View } from 'react-native';
import { ArrowLeft, X, Bell, CheckCheck, CheckCircle2, ChevronRight, Clock3, CreditCard, Info, MessageCircle, MessageSquareWarning, Package, Wallet, AlertCircle, CalendarClock } from 'lucide-react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type { UserStackParamList } from '../../navigation/types';
import ComplaintDetailModal from '../complaint/ComplaintDetailModal';
import { accountAssetUrl } from '../profile/ProfileUi';
import { getNotificationBookingId, getNotificationCategory, getNotificationMetadata, sortCustomerNotificationsNewestFirst, validNotificationId, type CustomerNotification, type NotificationGroup } from '../../api/CustomerNotificationApi';
import type useCustomerNotifications from '../../hooks/useCustomerNotifications';

const NAVY='#2F416D',TEAL='#587C8D';
export type FocusSection = 'PAYMENT'|'ARRIVAL_CONFIRMATION'|'COMPLETION_CONFIRMATION';
type Category = 'BOOKING'|'PAYMENT_REFUND'|'COMPLAINT'|'WALLET'|'CHAT'|'SYSTEM';
export type NotificationTarget = { kind:'booking'; bookingId:number; focusSection?:FocusSection } | {kind:'complaint'; complaintId:number; bookingId?:number} | {kind:'chat'; roomId:number} | {kind:'other'; notification:CustomerNotification};
const CATEGORIES: {key:Category; title:string; description:string; icon:typeof Bell; color:string; background:string}[] = [
    {key:'BOOKING',title:'Trạng thái đơn hàng',description:'Cập nhật tiến trình dịch vụ',icon:Package,color:TEAL,background:'#EDF2F6'},
    {key:'PAYMENT_REFUND',title:'Thanh toán & hoàn tiền',description:'Cập nhật giao dịch theo đơn',icon:CreditCard,color:'#059669',background:'#ECFDF5'},
    {key:'COMPLAINT',title:'Thông báo khiếu nại',description:'Phản hồi và kết quả xử lý',icon:MessageSquareWarning,color:'#C2410C',background:'#FFF7ED'},
    {key:'WALLET',title:'Thông báo ví',description:'Lịch sử cập nhật giao dịch',icon:Wallet,color:NAVY,background:'#EDF2F6'},
    {key:'CHAT',title:'Thông báo tin nhắn',description:'Các cập nhật về tin nhắn',icon:MessageCircle,color:'#059669',background:'#ECFDF5'},
    {key:'SYSTEM',title:'Thông báo hệ thống',description:'Các cập nhật khác từ Ocean',icon:Info,color:TEAL,background:'#F1F5F9'},
];
const TITLES:Record<string,string>={BOOKING_COMPLETED:'Đơn đặt dịch vụ đã hoàn thành',BOOKING_CANCELLED:'Đơn đặt dịch vụ đã bị hủy',COMPLAINT_RECEIVED:'Đã tiếp nhận khiếu nại',COMPLAINT_RESPONDED:'Khiếu nại có phản hồi mới',COMPLAINT_RESOLVED:'Khiếu nại đã được xử lý',COMPLAINT_CLOSED:'Khiếu nại đã đóng',PAYMENT_PENDING:'Chờ thanh toán',PAYMENT_SUCCESS:'Thanh toán thành công',PAYMENT_EXPIRED:'Hết hạn thanh toán',REFUND_PENDING:'Đang xử lý hoàn tiền',REFUND_COMPLETED:'Hoàn tiền thành công',REFUND_FAILED:'Hoàn tiền không thành công',REFUND_REVIEW_REQUIRED:'Hoàn tiền cần kiểm tra'};
const typeOf=(n:CustomerNotification)=>String(n.type||'').trim().toUpperCase();
function complaintId(n:CustomerNotification){const m=getNotificationMetadata(n);return validNotificationId((String(n.referenceType).toUpperCase()==='COMPLAINT'?n.referenceId:null)??n.complaintId??m.complaintId);}
function categoryOf(n:CustomerNotification):Category{const c=getNotificationCategory(n);return CATEGORIES.some(x=>x.key===c)?c as Category:'SYSTEM';}
function titleOf(n:CustomerNotification){const t=typeOf(n),m=getNotificationMetadata(n);if(t==='BOOKING_CANCELLED') {const reason=String(m.cancellationReason||'').toUpperCase();if(reason==='PAYMENT_TIMEOUT')return 'Đơn tự động hủy do hết hạn thanh toán';if(reason==='PROVIDER_RESPONSE_TIMEOUT')return 'Đơn tự động hủy do nhà cung cấp không phản hồi';const subject=String(m.bookingType).toUpperCase()==='SCHEDULED'?'lịch hẹn':'đơn đặt dịch vụ';const actor=String(m.cancelledBy||'').toUpperCase().split(':')[0];if(actor==='CUSTOMER'||(!actor&&['CUSTOMER_CANCELLED','PROVIDER_LATE'].includes(reason)))return `Bạn đã hủy ${subject}`;if(actor==='PROVIDER')return `Nhà cung cấp đã hủy ${subject} của bạn`;if(actor==='ADMIN')return `Quản trị viên đã hủy ${subject} của bạn`;if(actor==='SYSTEM')return `Hệ thống đã hủy ${subject} của bạn`;}
    return categoryOf(n)==='BOOKING'?(n.title||TITLES[t]||'Thông báo đơn dịch vụ'):(TITLES[t]||n.title||'Thông báo mới');}
function dateLabel(value:unknown, time=false){const d=new Date(String(value||''));if(!Number.isFinite(d.getTime()))return '';return time?d.toLocaleString('vi-VN',{day:'2-digit',month:'2-digit',year:'numeric',hour:'2-digit',minute:'2-digit'}):d.toLocaleDateString('vi-VN');}
function group(items:CustomerNotification[],category:Category):NotificationGroup[]{
    const selected=items.filter(n=>categoryOf(n)===category);if(!['BOOKING','PAYMENT_REFUND','COMPLAINT'].includes(category))return sortCustomerNotificationsNewestFirst(selected);
    const groups=new Map<number,CustomerNotification[]>();const out:NotificationGroup[]=[];
    for(const n of selected){const id=category==='COMPLAINT'?complaintId(n):getNotificationBookingId(n);if(!id){out.push(n);continue;}groups.set(id,[...(groups.get(id)||[]),n]);}
    for(const [id,items] of groups){const sorted=sortCustomerNotificationsNewestFirst(items),latest=sorted[0],unread=sorted.filter(n=>n.isRead===false);const detail=sorted.find(n=>n.serviceName||n.packageName||n.serviceImage)||latest;out.push({...latest,metadata:{...getNotificationMetadata(detail),...getNotificationMetadata(latest)},...(category==='COMPLAINT'?{complaintId:id}:{bookingId:id,referenceType:'BOOKING',referenceId:id}),serviceName:latest.serviceName||detail.serviceName,packageName:latest.packageName||detail.packageName,serviceImage:latest.serviceImage||detail.serviceImage,isRead:unread.length===0,groupCount:sorted.length,groupNotificationIds:sorted.map(n=>n.notificationId),groupUnreadNotificationIds:unread.map(n=>n.notificationId),...(category==='PAYMENT_REFUND'?{paymentEvents:[...sorted].reverse()}: {})});}
    return sortCustomerNotificationsNewestFirst(out);
}
function Skeleton({width='100%',height=10}:{width?:number|`${number}%`;height?:number}){return <View style={{width,height,borderRadius:4,backgroundColor:'#E2E8F0'}}/>;}
function SkeletonRows(){return <View className="gap-2 p-2">{[0,1,2,3].map(i=><View key={i} className="flex-row items-center gap-3 rounded-lg border border-slate-200 bg-white p-3"><Skeleton width={60} height={60}/><View className="flex-1 gap-2"><Skeleton width="40%"/><Skeleton width="95%" height={14}/><Skeleton width="70%"/><Skeleton width="45%"/></View></View>)}</View>;}
function Photo({uri, fallback}:{uri:string;fallback:React.ReactNode}){const [state,setState]=useState<'loading'|'ready'|'error'>('loading');return <View className="h-[60px] w-[60px] items-center justify-center overflow-hidden rounded-md bg-slate-200">{state==='error'?fallback:<Image source={{uri}} resizeMode="cover" style={{width:60,height:60,opacity:state==='ready'?1:0}} onLoad={()=>setState('ready')} onError={()=>setState('error')}/>}</View>;}
function NotificationVisual({item}:{item:CustomerNotification}){const category=categoryOf(item),t=typeOf(item);const config=CATEGORIES.find(c=>c.key===category)!;let Icon=config.icon;let color=config.color;let background=config.background;
    if(category==='PAYMENT_REFUND'){if(t==='PAYMENT_SUCCESS'){Icon=CheckCircle2;}else if(t==='REFUND_COMPLETED'){Icon=Wallet;color=NAVY;background='#EDF2F6';}else if(['PAYMENT_EXPIRED','REFUND_FAILED','REFUND_REVIEW_REQUIRED'].includes(t)){Icon=AlertCircle;color='#DC2626';background='#FEF2F2';}else if(['PAYMENT_PENDING','REFUND_PENDING'].includes(t)){Icon=Clock3;color='#B45309';background='#FFFBEB';}}
    const fallback=<View style={{backgroundColor:background}} className="h-[60px] w-[60px] items-center justify-center rounded-md"><Icon size={25} color={color}/></View>;
    const m=getNotificationMetadata(item);const raw=item.serviceImageUrl||item.serviceImage||m.serviceImageUrl||m.serviceImage;const uri=raw?accountAssetUrl(raw):null;
    if(['BOOKING','PAYMENT_REFUND'].includes(category)){if(uri)return <Photo key={uri} uri={uri} fallback={fallback}/>;if(item.bookingPending)return <Skeleton width={60} height={60}/>;}
    return fallback;
}
function actionOf(n:CustomerNotification):{label:string;focus:FocusSection}|undefined{const m=getNotificationMetadata(n);if(categoryOf(n)!=='BOOKING'||n.actionRequired!==true||String(n.actionStatus??m.actionStatus??'').toUpperCase()!=='PENDING')return; if(typeOf(n)==='BOOKING_ARRIVAL_CONFIRMING')return {label:'Đã gặp',focus:'ARRIVAL_CONFIRMATION'};if(typeOf(n)==='BOOKING_COMPLETION_CONFIRMING')return {label:'Xác nhận',focus:'COMPLETION_CONFIRMATION'};}
const NotificationRow=memo(function NotificationRow({item,onOpen}:{item:NotificationGroup;onOpen:(item:NotificationGroup,focus?:FocusSection)=>void}){const unread=item.isRead===false,category=categoryOf(item),m=getNotificationMetadata(item),id=getNotificationBookingId(item),action=actionOf(item),content=item.content||item.body||item.message;const scheduled=String(m.bookingType).toUpperCase()==='SCHEDULED'&&['BOOKING_CREATED','BOOKING_CONFIRMED','BOOKING_REMINDER_12H','BOOKING_REMINDER_4H','BOOKING_REMINDER_SOON','BOOKING_REMINDER_TOMORROW'].includes(typeOf(item));return <View className={`gap-2 border-b border-slate-200 p-3 ${unread?'bg-[#E5F0FF]':'bg-white'}`}>
    <Pressable accessibilityRole="button" onPress={()=>onOpen(item)} className="flex-row items-start gap-2.5"><NotificationVisual item={item}/><View className="min-w-0 flex-1 gap-1"><View className="flex-row items-center gap-2"><Text className="flex-1 text-[10px] font-semibold text-[#587C8D]">{id?`Đơn #${id}`:category==='COMPLAINT'&&complaintId(item)?`Khiếu nại #${complaintId(item)}`:CATEGORIES.find(c=>c.key===category)?.title}</Text>{unread&&<View className="h-2 w-2 rounded-full bg-red-500"/>}</View><Text className={`text-[13px] leading-[19px] text-[#2F416D] ${unread?'font-semibold':''}`}>{titleOf(item)}</Text>
    {item.serviceName||item.packageName?<Text className="text-[11px] text-[#0D9488]" numberOfLines={2}>{[item.serviceName,item.packageName].filter(Boolean).join(' · ')}</Text>:item.bookingPending?<Skeleton width="85%"/>:null}
    {scheduled&&m.scheduledTime&&<View className="flex-row items-center gap-1"><CalendarClock size={12} color={TEAL}/><Text className="flex-1 text-[11px] text-[#587C8D]">Lịch hẹn: {dateLabel(m.scheduledTime,true)}</Text></View>}
    {!!content&&(!['BOOKING','COMPLAINT','PAYMENT_REFUND'].includes(category)||typeOf(item)==='BOOKING_REMINDER_4H'||(category==='PAYMENT_REFUND'&&!item.serviceName&&!item.packageName))&&<Text className="text-[11px] leading-4 text-slate-500">{content}</Text>}
    <View className="flex-row items-center gap-1"><Clock3 size={11} color="#94A3B8"/><Text className="text-[10px] text-slate-500">{dateLabel(item.eventOccurredAt||item.createdAt,true)}</Text></View></View><ChevronRight size={15} color="#94A3B8"/></Pressable>
    {action&&<Pressable onPress={()=>onOpen(item,action.focus)} className="self-end rounded-md bg-[#2F416D] px-4 py-2"><Text className="text-[11px] font-semibold text-white">{action.label}</Text></Pressable>}</View>;});

type PanelProps={data:ReturnType<typeof useCustomerNotifications>;onOpenTarget:(target:NotificationTarget)=>void;onBack:()=>void;view:Category|'HOME';setView:(view:Category|'HOME')=>void};
function CustomerNotificationPanel({data,onOpenTarget,onBack,view,setView}:PanelProps){
    const grouped=useMemo(()=>Object.fromEntries(CATEGORIES.map(c=>[c.key,group(data.notifications,c.key)])) as Record<Category,NotificationGroup[]>,[data.notifications]);
    const sections=useMemo(()=>{const items=view==='HOME'?grouped.BOOKING.slice(0,2):grouped[view];const map=new Map<string,NotificationGroup[]>();for(const n of items){const date=view==='HOME'?'Trạng thái đơn hàng':dateLabel(n.eventOccurredAt||n.createdAt)||'Thông báo khác';map.set(date,[...(map.get(date)||[]),n]);}return [...map].map(([title,data])=>({title,data}));},[view,grouped]);
    const open=(n:NotificationGroup,focus?:FocusSection)=>{const category=categoryOf(n);const id=getNotificationBookingId(n);let target:NotificationTarget;
        if(category==='COMPLAINT'){const cid=complaintId(n);if(!cid){Alert.alert('Thông báo','Không xác định được khiếu nại.');return;}target={kind:'complaint',complaintId:cid,bookingId:id??undefined};}
        else if(category==='BOOKING'||category==='PAYMENT_REFUND'){if(!id){Alert.alert('Thông báo','Không xác định được đơn hàng.');return;}target={kind:'booking',bookingId:id,focusSection:category==='PAYMENT_REFUND'?'PAYMENT':focus};}
        else if(category==='CHAT'){const m=getNotificationMetadata(n);const room=validNotificationId(m.roomId??(String(n.referenceType).toUpperCase()==='CHAT_ROOM'?n.referenceId:null));target=room?{kind:'chat',roomId:room}:{kind:'other',notification:n};}
        else target={kind:'other',notification:n};
        const ids=n.groupUnreadNotificationIds??(n.isRead===false?[n.notificationId]:[]);void data.markGroupAsRead(ids).catch(e=>Alert.alert('Thông báo',e.message));onOpenTarget(target);
    };
    const categoryFooter=view==='HOME'?<View className="gap-2 p-2"><Pressable onPress={()=>setView('BOOKING')} className="items-center rounded-md border border-[#CBD9E6] bg-white py-2.5"><Text className="text-[12px] font-semibold text-[#587C8D]">Xem tất cả thông báo đơn</Text></Pressable><Text className="px-1 pt-2 text-[13px] font-semibold text-[#2F416D]">Thông báo khác</Text>{CATEGORIES.filter(c=>c.key!=='BOOKING'&&(['PAYMENT_REFUND','COMPLAINT'].includes(c.key)||grouped[c.key].length>0)).map(c=>{const Icon=c.icon;const count=c.key==='PAYMENT_REFUND'?grouped[c.key].filter(n=>n.isRead===false).length:data.notifications.filter(n=>categoryOf(n)===c.key&&n.isRead===false).length;return <Pressable key={c.key} onPress={()=>setView(c.key)} className="flex-row items-center gap-3 rounded-lg border border-[#CBD9E6] bg-white p-3"><View style={{backgroundColor:c.background}} className="h-11 w-11 items-center justify-center rounded-md"><Icon size={21} color={c.color}/></View><View className="flex-1 gap-1"><Text className="text-[13px] font-semibold text-[#2F416D]">{c.title}</Text><Text className="text-[11px] text-slate-500">{c.description}</Text></View>{count>0&&<View className="rounded-full bg-red-500 px-2 py-0.5"><Text className="text-[10px] font-bold text-white">{count>99?'99+':count}</Text></View>}<ChevronRight size={16} color={TEAL}/></Pressable>;})}</View>:null;
    return <View className="flex-1 bg-[#F2F4F7]"><View className="gap-2 border-b border-[#CBD9E6] bg-white p-3"><View className="flex-row items-center gap-2"><Pressable onPress={view==='HOME'?onBack:()=>setView('HOME')} className="py-2 pr-2" accessibilityLabel="Quay lại">{view==='HOME'?<Bell size={20} color={NAVY}/>:<ArrowLeft size={20} color={TEAL}/>}</Pressable><Text className="flex-1 text-[15px] font-bold text-[#2F416D]">{view==='HOME'?'Thông báo':CATEGORIES.find(c=>c.key===view)?.title}</Text>{data.unreadCount>0&&<Text className="text-[11px] font-bold text-red-600">{data.unreadCount>99?'99+':data.unreadCount}</Text>}<Pressable onPress={onBack} accessibilityLabel="Đóng thông báo" hitSlop={8} className="p-2"><X size={20} color={TEAL}/></Pressable></View><View className="flex-row items-center justify-between gap-2"><Text className="text-[10px] text-slate-500">{data.connected?'● Realtime':'Realtime chưa kết nối'}</Text><Pressable disabled={data.updating||!data.unreadCount} onPress={()=>void data.markAllAsRead().catch(e=>Alert.alert('Thông báo',e.message))} className="flex-row items-center gap-1 py-2" style={{opacity:data.updating||!data.unreadCount?0.4:1}}>{data.updating?<ActivityIndicator size="small" color={TEAL}/>:<CheckCheck size={15} color={TEAL}/>}<Text className="text-[11px] font-medium text-[#587C8D]">Đánh dấu tất cả đã đọc</Text></Pressable></View></View>
    <SectionList key={view} sections={sections} keyExtractor={n=>String(n.notificationId)} renderItem={({item})=><NotificationRow item={item} onOpen={open}/>} renderSectionHeader={({section})=><Text className="bg-[#F2F4F7] px-3 py-2 text-[12px] font-semibold text-[#587C8D]">{section.title}</Text>} stickySectionHeadersEnabled={false} refreshControl={<RefreshControl refreshing={data.refreshing&&!data.loading} onRefresh={()=>void data.refresh()} tintColor={NAVY}/>} ListHeaderComponent={data.error?<Pressable onPress={()=>void data.refresh()} className="m-2 rounded-md bg-red-50 p-3"><Text className="text-[12px] text-red-600">{data.error} · Thử lại</Text></Pressable>:null} ListEmptyComponent={data.loading?<SkeletonRows/>:!data.error?<View className="items-center gap-2 p-6"><Bell size={26} color="#94A3B8"/><Text className="text-[12px] text-slate-500">{view==='HOME'?'Chưa có cập nhật trạng thái đơn':'Chưa có thông báo'}</Text></View>:null} ListFooterComponent={<>{!data.loading&&categoryFooter}{data.hasMore&&<Pressable disabled={data.loadingMore} onPress={()=>void data.loadMore()} className="m-2 items-center rounded-md border border-[#CBD9E6] bg-white p-3">{data.loadingMore?<ActivityIndicator color={TEAL}/>:<Text className="text-[12px] font-medium text-[#587C8D]">Tải thêm thông báo</Text>}</Pressable>}</>} contentContainerStyle={{paddingBottom:24}}/>
    </View>;
}


export type UserNotificationModalProps = {
    visible: boolean;
    onClose: () => void;
    data: ReturnType<typeof useCustomerNotifications>;
    // Optional: connect focusSection when BookingDetail supports it.
    onOpenBooking?: (bookingId: number, focusSection?: FocusSection) => void;
};

export default function UserNotificationModal({ visible, onClose, data, onOpenBooking }: UserNotificationModalProps) {
    const navigation = useNavigation<NativeStackNavigationProp<UserStackParamList>>();
    const [view, setView] = useState<Category | 'HOME'>('HOME');
    const [complaintId, setComplaintId] = useState<number | null>(null);
    const close = () => { setView('HOME'); setComplaintId(null); onClose(); };
    const back = () => {
        if (complaintId !== null) { setComplaintId(null); void data.refresh(); }
        else if (view !== 'HOME') setView('HOME');
        else close();
    };
    const open = (target: NotificationTarget) => {
        if (target.kind === 'complaint') { setComplaintId(target.complaintId); return; }
        if (target.kind === 'other') {
            const n = target.notification;
            Alert.alert(n.title || 'Thông báo Ocean', n.content || n.body || n.message || 'Không có nội dung bổ sung.');
            return;
        }
        close();
        if (target.kind === 'booking') {
            if (onOpenBooking) onOpenBooking(target.bookingId, target.focusSection);
            else navigation.navigate('UserBookingDetail', { bookingId: target.bookingId });
        } else {
            navigation.navigate('UserTabs', { screen: 'UserMessages', params: { openedRoomId: target.roomId } });
        }
    };
    return (
        <Modal visible={visible} animationType="slide" onRequestClose={back}>
            <SafeAreaView style={{ flex: 1, backgroundColor: '#F2F4F7' }}>
                <CustomerNotificationPanel data={data} onOpenTarget={open} onBack={close} view={view} setView={setView} />
                {visible && complaintId !== null && (
                    <ComplaintDetailModal complaintId={complaintId} onClose={() => { setComplaintId(null); void data.refresh(); }} />
                )}
            </SafeAreaView>
        </Modal>
    );
}
