import React, { useRef, useState } from 'react';

import {
    Alert,
    View,
    Text,
    ScrollView,
    Pressable,
    Linking,
    BackHandler,
} from 'react-native';

import {
    ChevronRight,
    ChevronDown,
    ChevronUp,
    Copy,
    Phone,
    PhoneIncoming,
    PhoneOutgoing,
    PhoneMissed,
    MessageCircle,
    MapPin,
    UserRound,
    Star,
    Image as ImageIcon,
    CircleAlert,
} from 'lucide-react-native';

import * as Clipboard from 'expo-clipboard';

import { useFocusEffect } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type {
    NativeStackScreenProps,
} from '@react-navigation/native-stack';

import type {
    UserStackParamList,
} from '../../navigation/types';

import UserLayout from '../../layouts/UserLayout';

import { useAuth } from '../../hooks/useAuth';
import { useBookingDetail } from '../../hooks/useBookingDetail';

import {
    cancelBooking,
    cancelBookingBecauseProviderLate,
    checkProviderLateCancelEligibility,
    customerCancelDuringWaiting,
    customerConfirmMet,
    customerConfirmComplete,
    getPaymentByBookingId,
    loadBookingDetail,
} from '../../api/BookingApi';

import {
    getReviewEligibility,
} from '../../api/ReviewApi';

import {
    getMyComplaints,
} from '../../api/ComplaintApi';

import {
    createBookingStaffCustomerRoom,
    createStoreCustomerRoom,
} from '../../api/ChatApi';

import PaymentQrModal from '../../components/payment/PaymentQrModal';
import ComplaintModal from '../../components/complaint/ComplaintModal';
import ComplaintDetailModal from '../../components/complaint/ComplaintDetailModal';

import BookingCallButton from '../../components/call/BookingCallButton';
import BookingReviewModal from '../../components/booking/BookingReviewModal';

import {
    Header,
    Section,
    Small,
    ErrorRow,
    Action,
    Loading,
    Photo,
    Photos,
} from '../../components/booking/BookingDetailUI';

import {
    upper,
    date,
    money,
    stamp,
    message,
    closed,
    ordinaryCancel,
    waitingCancel,
    cancelWarning,
    completion,
    worker,
    timeline,
    PAYMENT,
    createdAt,
    cancellationLabel,
} from '../../utils/bookingDetailUtils';


// ============================================================
// TYPES
// ============================================================

type DetailPage =
    | 'MAIN'
    | 'CALLS'
    | 'PROOF'
    | 'REVIEW';

type DetailHeadingProps = {
    title: string;
};

type DetailLineProps = {
    label: string;
    value?: string | number | null;
    valueColor?: string;
    right?: React.ReactNode;
};

type MenuRowProps = {
    icon: React.ReactNode;
    title: string;
    description?: string;
    onPress?: () => void;
    disabled?: boolean;
};

type CustomerInfoRowProps = {
    icon: React.ReactNode;
    label: string;
    value?: string | null;
    children?: React.ReactNode;
};


// ============================================================
// CONSTANTS
// ============================================================

const COLORS = {
    navy: '#2F416D',
    teal: '#587C8D',
    sky: '#CBD9E6',
    text: '#334155',
    secondary: '#64748B',
    muted: '#94A3B8',
    border: '#EDF0F3',
    background: '#F2F4F7',
    white: '#FFFFFF',
};

const PAGE_TITLE: Record<DetailPage, string> = {
    MAIN: 'Chi tiết đơn đặt',
    CALLS: 'Lịch sử cuộc gọi',
    PROOF: 'Thông tin nghiệm thu',
    REVIEW: 'Đánh giá dịch vụ',
};

const CALL_STATUS: Record<string, string> = {
    RINGING: 'Đang đổ chuông',
    ACCEPTED: 'Đang gọi',
    ENDED: 'Đã kết thúc',
    MISSED: 'Cuộc gọi nhỡ',
    REJECTED: 'Đã từ chối',
    CANCELLED: 'Đã hủy',
};

const REFUND_STATUS: Record<string, string> = {
    PENDING: 'Chờ hoàn tiền',
    PROCESSING: 'Đang hoàn tiền',
    COMPLETED: 'Hoàn tiền thành công',
    REVIEW_REQUIRED: 'Cần kiểm tra',
    FAILED: 'Hoàn tiền chưa thành công',
    WAITING_BANK_INFO: 'Chờ thông tin nhận tiền',
};


// ============================================================
// CONFIRMATION
// ============================================================

const ask = (
    title: string,
    body: string,
): Promise<boolean> => {
    return new Promise((resolve) => {
        Alert.alert(
            title,
            body,
            [
                {
                    text: 'Quay lại',
                    style: 'cancel',
                    onPress: () => resolve(false),
                },
                {
                    text: 'Xác nhận',
                    onPress: () => resolve(true),
                },
            ],
            {
                cancelable: true,
                onDismiss: () => resolve(false),
            },
        );
    });
};


// ============================================================
// COMPONENT: DETAIL HEADING
// ============================================================

function DetailHeading({
    title,
}: DetailHeadingProps) {
    return (
        <View className="border-b border-slate-100 pb-2">
            <Text className="text-[14px] font-semibold leading-5 text-[#2F416D]">
                {title}
            </Text>
        </View>
    );
}
// ============================================================
// COMPONENT: DETAIL LINE
// ============================================================

function DetailLine({
    label,
    value,
    valueColor = COLORS.text,
    right,
}: DetailLineProps) {
    const displayValue =
        value == null || value === ''
            ? '—'
            : value;

    return (
        <View className="flex-row items-start gap-3">
            <Text className="w-[38%] text-[12px] leading-[18px] text-[#64748B]">
                {label}
            </Text>

            <View className="flex-1 flex-row items-start justify-end gap-2">
                <Text
                    className="flex-1 text-right text-[12px] leading-[18px]"
                    style={{
                        color: valueColor,
                        fontWeight: '400',
                    }}
                >
                    {displayValue}
                </Text>

                {!!right && (
                    <View className="mt-0.5">
                        {right}
                    </View>
                )}
            </View>
        </View>
    );
}


// ============================================================
// COMPONENT: CUSTOMER INFORMATION ROW
// ============================================================

function CustomerInfoRow({
    icon,
    label,
    value,
    children,
}: CustomerInfoRowProps) {
    return (
        <View className="flex-row items-start gap-2.5">
            <View className="mt-0.5 w-4 items-center">
                {icon}
            </View>

            <View className="flex-1 gap-0.5">
                <Text className="text-[11px] leading-4 text-[#64748B]">
                    {label}
                </Text>

                <Text className="text-[13px] leading-[19px] text-[#334155]">
                    {value || '—'}
                </Text>

                {children}
            </View>
        </View>
    );
}


// ============================================================
// COMPONENT: MENU ROW
// ============================================================

function MenuRow({
    icon,
    title,
    description,
    onPress,
    disabled,
}: MenuRowProps) {
    return (
        <Pressable
            disabled={disabled || !onPress}
            onPress={onPress}
            className="flex-row items-center gap-2.5 py-2"
        >
            <View className="w-5 items-center justify-center">
                {icon}
            </View>

            <View className="flex-1 gap-0.5">
                <Text className="text-[12px] leading-[18px] text-[#334155]">
                    {title}
                </Text>

                {!!description && (
                    <Text className="text-[11px] leading-4 text-[#64748B]">
                        {description}
                    </Text>
                )}
            </View>

            {!!onPress && (
                <ChevronRight
                    size={14}
                    color={COLORS.muted}
                />
            )}
        </Pressable>
    );
}


// ============================================================
// BOOKING DETAIL SCREEN
// ============================================================

export default function BookingDetailScreen({
    route,
    navigation,
}: NativeStackScreenProps<
    UserStackParamList,
    'UserBookingDetail'
>) {
    const id = route.params.bookingId;
    const insets = useSafeAreaInsets();
    const { user } = useAuth();

    const d = useBookingDetail(id);
    const b = d.booking;


    // ========================================================
    // STATES
    // ========================================================

    const [page, setPage] =
        useState<DetailPage>('MAIN');

    const [busy, setBusy] =
        useState(false);

    const [payOpen, setPayOpen] =
        useState(false);

    const [reviewOpen, setReviewOpen] =
        useState(false);

    const [complaintOpen, setComplaintOpen] =
        useState(false);

    const [complaintId, setComplaintId] =
        useState<number | null>(null);

    const [priceOpen, setPriceOpen] =
        useState(false);

    const [orderOpen, setOrderOpen] =
        useState(false);

    const [replyOpen, setReplyOpen] =
        useState(false);

    const lock = useRef(false);


    // ========================================================
    // HANDLE ANDROID BACK BUTTON
    // ========================================================

    useFocusEffect(
        React.useCallback(() => {
            const subscription =
                BackHandler.addEventListener(
                    'hardwareBackPress',
                    () => {
                        if (
                            payOpen ||
                            reviewOpen ||
                            complaintOpen ||
                            complaintId !== null
                        ) {
                            return false;
                        }

                        if (page !== 'MAIN') {
                            setPage('MAIN');
                            return true;
                        }

                        return false;
                    },
                );

            return () => {
                subscription.remove();
            };
        }, [
            page,
            payOpen,
            reviewOpen,
            complaintOpen,
            complaintId,
        ]),
    );


    // ========================================================
    // COMMON HANDLERS
    // ========================================================

    const run = async (
        fn: () => Promise<void>,
    ) => {
        if (lock.current) {
            return;
        }

        lock.current = true;

        setBusy(true);

        try {
            await fn();
        } catch (e) {
            Alert.alert(
                'Thông báo',
                message(e),
            );
        } finally {
            lock.current = false;

            setBusy(false);

            d.refresh();
        }
    };

    const latest = async () => {
        const v = await loadBookingDetail(id);

        if (
            !user?.authId ||
            Number(v.customerId) !==
                Number(user.authId)
        ) {
            throw Error(
                'Không có quyền thao tác với đơn này.',
            );
        }

        return v;
    };

    const goBack = () => {
        if (page !== 'MAIN') {
            setPage('MAIN');
            return;
        }

        navigation.goBack();
    };

    const openTracking = () => {
        navigation.navigate(
            'UserBookingTracking',
            {
                bookingId: id,
            },
        );
    };


    // ========================================================
    // CHAT
    // ========================================================

    const chat = (store: boolean) =>
        void run(async () => {
            const v = await latest();

            const performer = worker(v, null);

            if (
                !store &&
                (
                    !performer.hasPerformer ||
                    !performer.canContactStaff ||
                    closed(upper(v.status))
                )
            ) {
                throw Error(
                    'Đơn không còn cho phép liên hệ người thực hiện.',
                );
            }

            if (
                store &&
                !Number(v.providerId)
            ) {
                throw Error(
                    'Thiếu thông tin nhà cung cấp.',
                );
            }

            const r = store
                ? await createStoreCustomerRoom({
                    providerId: Number(v.providerId),
                    customerId: Number(user?.authId),
                })
                : await createBookingStaffCustomerRoom({
                    bookingId: id,
                });

            const roomId = Number(r.data?.roomId);

            if (
                !Number.isSafeInteger(roomId) ||
                roomId <= 0
            ) {
                throw Error(
                    'Không tìm thấy phòng chat.',
                );
            }

            navigation.navigate('UserTabs', {
                screen: 'UserMessages',
                params: {
                    openedRoomId: roomId,
                },
            });
        });


    // ========================================================
    // CALL PROVIDER
    // ========================================================

    const callStore = (phone: string) => {
        void Linking.openURL(
            `tel:${phone}`,
        ).catch(() => {
            Alert.alert(
                'Thông báo',
                'Không thể mở ứng dụng điện thoại.',
            );
        });
    };


    // ========================================================
    // CANCEL BOOKING
    // ========================================================

    const cancel = () =>
        void run(async () => {
            const v = await latest();

            const status = upper(v.status);

            const eligibility =
                await checkProviderLateCancelEligibility(id);

            if (
                typeof eligibility?.eligible !== 'boolean'
            ) {
                throw Error(
                    'Chưa xác định được quyền hủy.',
                );
            }

            const late = eligibility.eligible;

            const waiting =
                waitingCancel(v, Date.now());

            if (
                !late &&
                !ordinaryCancel(status) &&
                !waiting
            ) {
                throw Error(
                    'Đơn không còn đủ điều kiện hủy.',
                );
            }

            const warning = late
                ? 'Người thực hiện đến trễ. Hủy đơn không bị trừ điểm uy tín.'
                : cancelWarning(v, Date.now());

            if (!warning) {
                throw Error(
                    'Chưa xác định được chính sách hủy.',
                );
            }

            const accepted = await ask(
                'Xác nhận hủy đơn',
                warning,
            );

            if (!accepted) {
                return;
            }

            const fresh = await latest();

            const again =
                await checkProviderLateCancelEligibility(id);

            if (
                typeof again?.eligible !== 'boolean' ||
                again.eligible !== late ||
                upper(fresh.status) !== status ||
                (
                    !late &&
                    cancelWarning(
                        fresh,
                        Date.now(),
                    ) !== warning
                )
            ) {
                throw Error(
                    'Điều kiện hủy đã thay đổi. Vui lòng kiểm tra lại.',
                );
            }

            if (late) {
                await cancelBookingBecauseProviderLate(id);
            } else if (waiting) {
                if (
                    !waitingCancel(
                        fresh,
                        Date.now(),
                    )
                ) {
                    throw Error(
                        'Đã hết thời gian chờ.',
                    );
                }

                await customerCancelDuringWaiting(id);
            } else {
                await cancelBooking(id);
            }

            Alert.alert(
                'Thông báo',
                'Đã gửi yêu cầu hủy đơn thành công.',
            );
        });


    // ========================================================
    // CONFIRM MEETING
    // ========================================================

    const confirmMet = () =>
        void run(async () => {
            const v = await latest();

            if (
                upper(v.status) !== 'ARRIVAL_CONFIRMING' ||
                v.customerMetConfirmed ||
                v.noShowProcessedAt ||
                v.serviceStartedAt
            ) {
                throw Error(
                    'Không còn đủ điều kiện xác nhận.',
                );
            }

            const accepted = await ask(
                'Xác nhận đã gặp',
                'Bạn đã gặp trực tiếp người thực hiện?',
            );

            if (!accepted) {
                return;
            }

            const fresh = await latest();

            if (
                upper(fresh.status) !== 'ARRIVAL_CONFIRMING' ||
                fresh.customerMetConfirmed ||
                fresh.noShowProcessedAt ||
                fresh.serviceStartedAt
            ) {
                throw Error(
                    'Điều kiện xác nhận đã thay đổi.',
                );
            }

            await customerConfirmMet(id);
        });


    // ========================================================
    // CONFIRM COMPLETION
    // ========================================================

    const confirmComplete = () =>
        void run(async () => {
            const v = await latest();

            if (
                upper(v.status) !== 'COMPLETION_CONFIRMING' ||
                !v.proofImageUrls?.length
            ) {
                throw Error(
                    'Đơn chưa đủ điều kiện nghiệm thu.',
                );
            }

            const accepted = await ask(
                'Xác nhận hoàn thành',
                'Bạn đã kiểm tra kết quả và đồng ý nghiệm thu dịch vụ?',
            );

            if (!accepted) {
                return;
            }

            const fresh = await latest();

            if (
                upper(fresh.status) !== 'COMPLETION_CONFIRMING' ||
                !fresh.proofImageUrls?.length
            ) {
                throw Error(
                    'Điều kiện nghiệm thu đã thay đổi.',
                );
            }

            await customerConfirmComplete(id);
        });


    // ========================================================
    // PAYMENT
    // ========================================================

    const canPay = (
        v: any,
        p: any,
        now: number,
    ) => {
        return (
            upper(v.paymentMethod) === 'SEPAY' &&
            !closed(upper(v.status)) &&
            upper(p?.status) === 'PENDING' &&
            upper(p?.paymentMethod) === 'SEPAY' &&
            stamp(p?.expiredAt) > now
        );
    };

    const openPay = () =>
        void run(async () => {
            const v = await latest();

            const p =
                await getPaymentByBookingId(id);

            if (
                !canPay(
                    v,
                    p,
                    Date.now(),
                )
            ) {
                throw Error(
                    'Giao dịch không còn đủ điều kiện thanh toán.',
                );
            }

            setPayOpen(true);
        });


    // ========================================================
    // REVIEW
    // ========================================================

    const openReview = () =>
        void run(async () => {
            const v = await latest();

            const eligibility =
                await getReviewEligibility(id);

            if (
                upper(v.status) !== 'COMPLETED' ||
                !eligibility.canReview ||
                eligibility.reviewed
            ) {
                throw Error(
                    eligibility.reviewExpired
                        ? 'Đã hết thời hạn đánh giá.'
                        : 'Đơn chưa đủ điều kiện hoặc đã được đánh giá.',
                );
            }

            setReviewOpen(true);
        });


    // ========================================================
    // COMPLAINT
    // ========================================================

    const openComplaint = () =>
        void run(async () => {
            const v = await latest();

            const deadline =
                completion(v) + 172800000;

            if (
                upper(v.status) !== 'COMPLETED' ||
                !Number.isFinite(deadline) ||
                Date.now() > deadline
            ) {
                throw Error(
                    'Đã hết thời hạn hoặc chưa đủ điều kiện khiếu nại.',
                );
            }

            const r = await getMyComplaints();

            const items = Array.isArray(r.data)
                ? r.data
                : r.data?.content;

            if (!Array.isArray(items)) {
                throw Error(
                    'Không thể kiểm tra khiếu nại.',
                );
            }

            const old = items.find(
                (x: any) =>
                    Number(x.bookingId) === Number(id),
            );

            if (old?.complaintId) {
                setComplaintId(
                    Number(old.complaintId),
                );
            } else {
                setComplaintOpen(true);
            }
        });


    // ========================================================
    // LOADING AND ACCESS VALIDATION
    // ========================================================

    if (
        !b ||
        !user?.authId ||
        Number(b.customerId) !== Number(user.authId)
    ) {
        return (
            <UserLayout
                backgroundColor={COLORS.background}
                keyboardAvoiding={false}
            >
                <Header
                    title="Chi tiết đơn đặt"
                    onBack={() => navigation.goBack()}
                    onRefresh={d.refresh}
                />

                {d.loading ? (
                    <Loading />
                ) : (
                    <Section>
                        <ErrorRow
                            text={
                                d.error ||
                                'Không thể truy cập đơn đặt này.'
                            }
                            retry={d.refresh}
                        />
                    </Section>
                )}
            </UserLayout>
        );
    }


    // ========================================================
    // DERIVED DATA
    // ========================================================

    const s = upper(b.status);

    const done = s === 'COMPLETED';

    const p = d.extras.payment;
    const refund = d.extras.refund;
    const review = d.extras.review;
    const complaint = d.extras.complaint;

    const eligibility =
        d.extras.reviewEligibility;

    const person = worker(
        b,
        d.extras.staff,
    );

    const events = timeline(
        b,
        d.extras.events ?? [],
    );

    const recentEvents = events.slice(0, 2);

    const calls = Array.isArray(d.extras.calls)
        ? d.extras.calls
        : [];

    const sortedCalls = [...calls].sort(
        (a, b) =>
            (stamp(b.startedAt ?? b.createdAt) || 0) -
            (stamp(a.startedAt ?? a.createdAt) || 0),
    );

    const proof = Array.isArray(b.proofImageUrls)
        ? b.proofImageUrls.filter(
            (x) =>
                typeof x === 'string' &&
                x.trim(),
        )
        : [];

    const waiting = waitingCancel(
        b,
        d.now,
    );

    const lateEligible =
        !closed(s) &&
        d.ready.late &&
        d.extras.late?.eligible === true;

    const canCancel =
        ordinaryCancel(s) ||
        waiting ||
        lateEligible;

    const showPay =
        d.ready.payment &&
        canPay(b, p, d.now);

    const meet =
        s === 'ARRIVAL_CONFIRMING' &&
        !b.customerMetConfirmed &&
        !b.serviceStartedAt &&
        !b.noShowProcessedAt;

    const complete =
        s === 'COMPLETION_CONFIRMING' &&
        proof.length > 0;

    const complaintDeadline =
        completion(b) + 172800000;

    const reviewAllowed =
        done &&
        d.ready.review &&
        !review &&
        d.ready.reviewEligibility &&
        eligibility?.canReview === true &&
        !eligibility.reviewed;

    const complaintAllowed =
        done &&
        d.ready.complaint &&
        !complaint &&
        Number.isFinite(complaintDeadline) &&
        d.now <= complaintDeadline;

    const disabled =
        busy ||
        !!d.error;

    const deadline =
        stamp(b.arrivalWaitingDeadline);

    const remaining =
        Number.isFinite(deadline)
            ? Math.max(
                0,
                Math.ceil(
                    (deadline - d.now) / 1000,
                ),
            )
            : 0;

    const waitingTime =
        `${Math.floor(remaining / 60)}:` +
        String(
            remaining % 60,
        ).padStart(2, '0');

    const schedule =
        stamp(b.scheduledTime);

    const end =
        Number.isFinite(schedule) &&
        Number(b.durationMinutes) > 0
            ? date(
                new Date(
                    schedule +
                    Number(b.durationMinutes) * 60000,
                ).toISOString(),
            )
            : '—';

    const showPerformer =
        s !== 'PENDING' &&
        s !== 'REJECTED' &&
        !(
            s === 'CANCELLED' &&
            !person.hasPerformer
        );

    const showProof =
        proof.length > 0 ||
        s === 'COMPLETION_CONFIRMING' ||
        done;

    const paymentStatus = upper(
        p?.status ??
        b.paymentStatus,
    );

    const paymentMethod =
        upper(b.paymentMethod) === 'SEPAY'
            ? 'Chuyển khoản SePay'
            : ['CASH', 'COD'].includes(
                upper(b.paymentMethod),
            )
                ? 'Tiền mặt'
                : b.paymentMethod;

    const bookingType =
        upper(b.bookingType) === 'SCHEDULED'
            ? 'Đặt lịch trước'
            : upper(b.bookingType) === 'INSTANT'
                ? 'Đặt ngay'
                : '—';

    const cancelReason =
        cancellationLabel(
            b.cancellationReason,
        );

    const reviewDescription = review
        ? `${review.rating}/5 sao · Đã đánh giá`
        : d.errors.review || d.errors.reviewEligibility
            ? 'Không thể tải thông tin đánh giá'
            : !d.ready.review || !d.ready.reviewEligibility
                ? 'Đang kiểm tra đánh giá...'
                : eligibility?.reviewExpired
                    ? 'Đã hết thời hạn đánh giá'
                    : eligibility?.reviewed
                        ? 'Đang đồng bộ đánh giá'
                        : eligibility?.reason === 'COMPLETION_TIME_MISSING'
                            ? 'Chưa xác định được thời điểm hoàn thành'
                            : 'Bạn chưa đánh giá dịch vụ';

    const complaintDescription = complaint
        ? `#${complaint.complaintId} · ${complaint.status}`
        : d.errors.complaint
            ? 'Không thể tải thông tin khiếu nại'
            : !d.ready.complaint
                ? 'Đang kiểm tra khiếu nại...'
                : complaintAllowed
                    ? 'Chưa có khiếu nại'
                    : Number.isFinite(complaintDeadline)
                        ? 'Đã hết thời hạn khiếu nại'
                        : 'Chưa xác định được thời hạn khiếu nại';


    // ========================================================
    // SECTION: BOOKING PROGRESS
    // ========================================================

    const renderProgress = () => (
        <Section>
            <View className="flex-row items-center justify-between">
                <Text className="text-[14px] font-semibold text-[#2F416D]">
                    Tiến trình đơn
                </Text>

                <Pressable
                    onPress={openTracking}
                    className="flex-row items-center gap-1"
                    hitSlop={8}
                >
                    <Text className="text-[11px] font-medium text-[#587C8D]">
                        Xem tất cả
                    </Text>

                    <ChevronRight
                        size={13}
                        color={COLORS.teal}
                    />
                </Pressable>
            </View>

            <View className="border-t border-slate-100 pt-3">
                {recentEvents.length > 0 ? (
                    recentEvents.map((event, index) => {
                        const isLatest = index === 0;

                        const isLast =
                            index === recentEvents.length - 1;

                        return (
                            <Pressable
                                key={`${event.title}-${event.time}-${index}`}
                                onPress={openTracking}
                                className="relative flex-row"
                            >
                                {/* Đường nối timeline */}

                                {!isLast && (
                                    <View
                                        pointerEvents="none"
                                        className="absolute bg-[#CBD9E6]"
                                        style={{
                                            left: 6.25,
                                            top: 8,
                                            bottom: -8,
                                            width: 1.5,
                                        }}
                                    />
                                )}

                                {/* Dấu chấm */}

                                <View className="w-3.5 items-center pt-1">
                                    <View
                                        className={`h-2.5 w-2.5 rounded-full ${
                                            isLatest
                                                ? 'bg-[#587C8D]'
                                                : 'bg-[#CBD9E6]'
                                        }`}
                                        style={{
                                            borderWidth: 1,
                                            borderColor: '#FFFFFF',
                                            zIndex: 1,
                                        }}
                                    />
                                </View>

                                {/* Nội dung hoạt động */}

                                <View
                                    className={`ml-2 flex-1 ${
                                        !isLast
                                            ? 'pb-3'
                                            : ''
                                    }`}
                                >
                                    <Text
                                        className={`text-[12px] leading-[18px] ${
                                            isLatest
                                                ? 'font-medium text-[#2F416D]'
                                                : 'text-[#64748B]'
                                        }`}
                                    >
                                        {event.title}
                                    </Text>

                                    <Text className="mt-0.5 text-[11px] text-[#94A3B8]">
                                        {date(event.time)}
                                    </Text>
                                </View>
                            </Pressable>
                        );
                    })
                ) : (
                    <Small>
                        Chưa có lịch sử hoạt động.
                    </Small>
                )}
            </View>

            {!!d.errors.events && (
                <ErrorRow
                    text={d.errors.events}
                    retry={d.refresh}
                />
            )}

            {!!cancelReason && (
                <View className="rounded-md bg-red-50 p-2">
                    <Text className="text-[12px] leading-[18px] text-red-700">
                        {cancelReason}
                    </Text>
                </View>
            )}

            {s === 'ARRIVAL_CONFIRMING' && (
                <View className="gap-1 rounded-md bg-amber-50 p-2">
                    <Text className="text-[12px] font-medium text-amber-800">
                        {b.customerMetConfirmed
                            ? 'Đã xác nhận gặp'
                            : 'Vui lòng xác nhận khi đã gặp người thực hiện.'}
                    </Text>

                    {!b.customerMetConfirmed &&
                        Number.isFinite(deadline) && (
                            <Text className="text-[11px] text-amber-700">
                                Thời gian chờ còn lại: {waitingTime}
                            </Text>
                        )}
                </View>
            )}

            {lateEligible && (
                <View className="rounded-md bg-green-50 p-2">
                    <Text className="text-[12px] leading-[18px] text-green-700">
                        Người thực hiện đến trễ. Bạn có thể hủy đơn
                        mà không bị trừ điểm uy tín.
                    </Text>
                </View>
            )}
        </Section>
    );


    // ========================================================
    // SECTION: CUSTOMER INFORMATION
    // ========================================================

    const renderCustomer = () => (
        <Section>
            <DetailHeading
                title="Thông tin người đặt"
            />

            <View className="gap-2.5 pt-0.5">
                <CustomerInfoRow
                    icon={
                        <UserRound
                            size={15}
                            color={COLORS.teal}
                        />
                    }
                    label="Họ và tên"
                    value={
                        b.customerName ||
                        'Chưa có họ tên'
                    }
                />

                <CustomerInfoRow
                    icon={
                        <Phone
                            size={15}
                            color={COLORS.teal}
                        />
                    }
                    label="Số điện thoại"
                    value={b.customerPhone}
                />

                <CustomerInfoRow
                    icon={
                        <MapPin
                            size={15}
                            color={COLORS.teal}
                        />
                    }
                    label="Địa chỉ thực hiện"
                    value={
                        b.serviceAddress ||
                        'Chưa có địa chỉ'
                    }
                >
                    {!!b.addressNote && (
                        <View className="mt-1">
                            <Text className="text-[11px] text-[#64748B]">
                                Ghi chú vị trí
                            </Text>

                            <Text className="mt-0.5 text-[12px] leading-[18px] text-[#475569]">
                                {b.addressNote}
                            </Text>
                        </View>
                    )}
                </CustomerInfoRow>
            </View>
        </Section>
    );


    // ========================================================
    // SECTION: PROVIDER AND SERVICE
    // ========================================================

    const renderService = () => (
        <Section>
            {/* Nhà cung cấp */}

            <View className="flex-row items-center gap-2">
                <View className="h-6 w-6 overflow-hidden rounded-full">
                    <Photo
                        path={
                            b.providerAvatar ??
                            b.providerAvatarUrl
                        }
                        avatar
                    />
                </View>

                <Text
                    numberOfLines={1}
                    className="flex-1 text-[12px] font-medium text-[#475569]"
                >
                    {b.providerName ||
                        'Nhà cung cấp'}
                </Text>

                <Pressable
                    disabled={
                        disabled ||
                        !b.providerId
                    }
                    onPress={() => chat(true)}
                    accessibilityLabel="Nhắn tin nhà cung cấp"
                    className="h-8 w-8 items-center justify-center"
                >
                    <MessageCircle
                        size={16}
                        color={COLORS.teal}
                    />
                </Pressable>

                {!!b.providerPhone && (
                    <Pressable
                        onPress={() =>
                            callStore(
                                String(b.providerPhone),
                            )
                        }
                        accessibilityLabel="Gọi nhà cung cấp"
                        className="h-8 w-8 items-center justify-center"
                    >
                        <Phone
                            size={16}
                            color={COLORS.teal}
                        />
                    </Pressable>
                )}
            </View>

            {/* Dịch vụ và gói dịch vụ */}

            <View className="flex-row items-start gap-3 border-t border-slate-100 pt-2.5">
                <View className="h-16 w-16 overflow-hidden rounded-md bg-slate-50">
                    <Photo
                        path={b.serviceImage}
                    />
                </View>

                <View className="flex-1 gap-1">
                    <Text className="text-[13px] font-medium leading-[19px] text-[#2F416D]">
                        {b.serviceName ||
                            'Dịch vụ'}
                    </Text>

                    <Text className="text-[12px] leading-[18px] text-[#64748B]">
                        {b.packageName || '—'}
                    </Text>

                    <View className="flex-row items-center justify-between gap-2">
                        <Text className="flex-1 text-[11px] text-[#64748B]">
                            {b.durationMinutes != null
                                ? `${b.durationMinutes} phút`
                                : '—'}
                        </Text>

                        <Text className="text-[13px] font-medium text-[#2F416D]">
                            {money(
                                b.finalPrice ??
                                b.totalPrice,
                            )}
                        </Text>
                    </View>
                </View>
            </View>
        </Section>
    );


    // ========================================================
    // SECTION: PERFORMER
    // ========================================================

    const renderPerformer = () => {
        if (!showPerformer) {
            return null;
        }

        return (
            <Section>
                <DetailHeading
                    title="Người thực hiện"
                />

                <View className="flex-row items-center gap-2">
                    <View className="h-[38px] w-[38px] overflow-hidden rounded-full">
                        <Photo
                            path={person.avatar}
                            avatar
                        />
                    </View>

                    <View className="flex-1 gap-0.5">
                        <Text className="text-[13px] font-medium text-[#334155]">
                            {person.name}
                        </Text>

                        <Text className="text-[11px] text-[#64748B]">
                            {person.role}
                        </Text>

                        {person.rating != null && (
                            <View className="flex-row flex-wrap items-center gap-1">
                                <Star
                                    size={11}
                                    color="#DCA037"
                                    fill="#DCA037"
                                />

                                <Text className="text-[11px] text-[#64748B]">
                                    {person.rating}
                                </Text>

                                {person.count != null && (
                                    <Text className="text-[11px] text-[#64748B]">
                                        ({person.count} đánh giá)
                                    </Text>
                                )}
                            </View>
                        )}
                    </View>

                    {person.hasPerformer &&
                        person.canContactStaff &&
                        !closed(s) && (
                            <Pressable
                                disabled={disabled}
                                onPress={() => chat(false)}
                                accessibilityLabel="Nhắn tin người thực hiện"
                                className="h-9 w-9 items-center justify-center rounded-md border border-[#CBD9E6]"
                            >
                                <MessageCircle
                                    size={16}
                                    color={COLORS.teal}
                                />
                            </Pressable>
                        )}

                    {!closed(s) && (
                        <BookingCallButton
                            bookingId={id}
                            bookingStatus={s}
                            disabled={disabled}
                            focused={
                                d.focused &&
                                page === 'MAIN'
                            }
                        />
                    )}
                </View>

                {/* Lịch sử cuộc gọi */}

                <Pressable
                    onPress={() =>
                        setPage('CALLS')
                    }
                    className="flex-row items-center gap-2 border-t border-slate-100 pt-2.5"
                >
                    <Phone
                        size={14}
                        color={COLORS.teal}
                    />

                    <Text className="flex-1 text-[13px] text-[#475569]">
                        Lịch sử cuộc gọi
                    </Text>

                    {d.ready.calls && (
                        <Text className="text-[11px] text-[#64748B]">
                            {calls.length} cuộc gọi
                        </Text>
                    )}

                    <ChevronRight
                        size={14}
                        color={COLORS.muted}
                    />
                </Pressable>
            </Section>
        );
    };


    // ========================================================
    // SECTION: BOOKING INFORMATION
    // ========================================================

    const renderOrder = () => {
        const hasActualTimes = Boolean(
            b.arrivalReportedAt ||
            b.customerMetConfirmedAt ||
            b.serviceStartedAt,
        );

        return (
            <Section>
                <DetailHeading
                    title="Thông tin đơn đặt"
                />

                <View className="gap-1.5">
                    <DetailLine
                        label="Mã đơn"
                        value={`#${id}`}
                        right={
                            <Pressable
                                accessibilityLabel="Sao chép mã đơn"
                                hitSlop={6}
                                onPress={() =>
                                    void Clipboard.setStringAsync(
                                        String(id),
                                    )
                                }
                            >
                                <Copy
                                    size={13}
                                    color={COLORS.teal}
                                />
                            </Pressable>
                        }
                    />

                    <DetailLine
                        label="Thời gian đặt"
                        value={date(createdAt(b))}
                    />

                    <DetailLine
                        label="Hình thức"
                        value={bookingType}
                    />

                    {upper(b.bookingType) === 'SCHEDULED' && (
                        <>
                            <DetailLine
                                label="Bắt đầu dự kiến"
                                value={date(b.scheduledTime)}
                            />

                            <DetailLine
                                label="Kết thúc dự kiến"
                                value={end}
                            />
                        </>
                    )}

                    {!!b.completedAt && (
                        <DetailLine
                            label="Hoàn thành"
                            value={date(b.completedAt)}
                        />
                    )}

                    <DetailLine
                        label="Loại dịch vụ"
                        value={b.serviceCategoryName}
                    />

                    <DetailLine
                        label="Ghi chú đơn"
                        value={
                            b.note ||
                            'Không có'
                        }
                    />
                </View>

                {/* Các mốc thời gian thực tế */}

                {orderOpen && hasActualTimes && (
                    <View className="gap-1.5 border-t border-slate-100 pt-2">
                        {!!b.arrivalReportedAt && (
                            <DetailLine
                                label="Thời gian đến"
                                value={
                                    date(b.arrivalReportedAt)
                                }
                            />
                        )}

                        {!!b.customerMetConfirmedAt && (
                            <DetailLine
                                label="Xác nhận đã gặp"
                                value={
                                    date(b.customerMetConfirmedAt)
                                }
                            />
                        )}

                        {!!b.serviceStartedAt && (
                            <DetailLine
                                label="Bắt đầu thực tế"
                                value={
                                    date(b.serviceStartedAt)
                                }
                            />
                        )}
                    </View>
                )}

                {hasActualTimes && (
                    <Pressable
                        onPress={() =>
                            setOrderOpen(
                                (value) => !value,
                            )
                        }
                        className="flex-row items-center justify-center gap-1 border-t border-slate-100 pt-2"
                    >
                        <Text className="text-[11px] font-medium text-[#587C8D]">
                            {orderOpen
                                ? 'Thu gọn'
                                : 'Xem thêm'}
                        </Text>

                        {orderOpen ? (
                            <ChevronUp
                                size={13}
                                color={COLORS.teal}
                            />
                        ) : (
                            <ChevronDown
                                size={13}
                                color={COLORS.teal}
                            />
                        )}
                    </Pressable>
                )}
            </Section>
        );
    };


    // ========================================================
    // SECTION: PAYMENT INFORMATION
    // ========================================================

    const renderPayment = () => {
        const paymentStatusText =
            PAYMENT[paymentStatus] ??
            p?.status ??
            b.paymentStatus ??
            '—';

        const paymentStatusColor =
            ['PAID', 'REFUNDED'].includes(paymentStatus)
                ? '#36816B'
                : paymentStatus === 'PENDING'
                    ? '#B7791F'
                    : COLORS.text;

        return (
            <Section>
                <DetailHeading
                    title="Thông tin thanh toán"
                />

                <View className="gap-1.5">
                    <DetailLine
                        label="Phương thức"
                        value={paymentMethod}
                    />

                    <DetailLine
                        label="Trạng thái"
                        value={paymentStatusText}
                        valueColor={paymentStatusColor}
                    />

                    {showPay && (
                        <DetailLine
                            label="Hạn thanh toán"
                            value={date(p?.expiredAt)}
                        />
                    )}
                </View>

                {/* Chi tiết giá */}

                {priceOpen && (
                    <View className="gap-1.5 border-t border-slate-100 pt-2">
                        <DetailLine
                            label="Giá gốc"
                            value={money(b.basePrice)}
                        />

                        <DetailLine
                            label="Giảm giá"
                            value={money(b.discountAmount)}
                        />

                        <DetailLine
                            label="Giá sau giảm"
                            value={money(b.finalPrice)}
                        />

                        <DetailLine
                            label="Phụ phí"
                            value={money(b.extraFee)}
                        />
                    </View>
                )}

                {/* Tổng thanh toán */}

                <View className="flex-row items-center justify-between gap-2 border-t border-slate-100 pt-2.5">
                    <Text className="text-[13px] font-medium text-[#334155]">
                        Tổng thanh toán
                    </Text>

                    <Text className="text-[18px] font-bold text-[#2F416D]">
                        {money(b.totalPrice)}
                    </Text>
                </View>

                <Pressable
                    onPress={() =>
                        setPriceOpen(
                            (value) => !value,
                        )
                    }
                    className="flex-row items-center justify-center gap-1 pt-1"
                >
                    <Text className="text-[11px] font-medium text-[#587C8D]">
                        {priceOpen
                            ? 'Thu gọn'
                            : 'Chi tiết thanh toán'}
                    </Text>

                    {priceOpen ? (
                        <ChevronUp
                            size={13}
                            color={COLORS.teal}
                        />
                    ) : (
                        <ChevronDown
                            size={13}
                            color={COLORS.teal}
                        />
                    )}
                </Pressable>

                {!!d.errors.payment && (
                    <ErrorRow
                        text={d.errors.payment}
                        retry={d.refresh}
                    />
                )}

                {/* Thông tin hoàn tiền */}

                {!!refund && (
                    <View className="gap-2 border-t border-slate-100 pt-3">
                        <Text className="text-[12px] font-semibold text-[#2F416D]">
                            Thông tin hoàn tiền
                        </Text>

                        <DetailLine
                            label="Số tiền hoàn"
                            value={money(refund.amount)}
                        />

                        <DetailLine
                            label="Trạng thái"
                            value={
                                REFUND_STATUS[
                                    upper(refund.status)
                                ] ??
                                refund.status
                            }
                            valueColor={
                                upper(refund.status) === 'COMPLETED'
                                    ? '#36816B'
                                    : COLORS.text
                            }
                        />

                        {!!refund.sepayRefundId && (
                            <DetailLine
                                label="Mã hoàn tiền"
                                value={refund.sepayRefundId}
                                right={
                                    <Pressable
                                        accessibilityLabel="Sao chép mã hoàn tiền"
                                        hitSlop={6}
                                        onPress={() =>
                                            void Clipboard.setStringAsync(
                                                String(
                                                    refund.sepayRefundId,
                                                ),
                                            )
                                        }
                                    >
                                        <Copy
                                            size={13}
                                            color={COLORS.teal}
                                        />
                                    </Pressable>
                                }
                            />
                        )}

                        {!!refund.reason && (
                            <DetailLine
                                label="Lý do"
                                value={refund.reason}
                            />
                        )}
                    </View>
                )}

                {!refund &&
                    ['REFUND_PENDING', 'REFUNDED'].includes(
                        paymentStatus,
                    ) && (
                        <DetailLine
                            label="Hoàn tiền"
                            value={PAYMENT[paymentStatus]}
                        />
                    )}

                {!!d.errors.refund && (
                    <ErrorRow
                        text={d.errors.refund}
                        retry={d.refresh}
                    />
                )}
            </Section>
        );
    };


    // ========================================================
    // SECTION: SERVICE RESULTS
    // ========================================================

    const renderResults = () => {
        if (!showProof && !done) {
            return null;
        }

        return (
            <Section>
                <DetailHeading
                    title="Kết quả dịch vụ"
                />

                {showProof && (
                    <MenuRow
                        icon={
                            <ImageIcon
                                size={16}
                                color={COLORS.teal}
                            />
                        }
                        title="Thông tin nghiệm thu"
                        description={
                            `${proof.length} ảnh · ` +
                            (
                                done
                                    ? 'Đã nghiệm thu'
                                    : s === 'COMPLETION_CONFIRMING'
                                        ? 'Chờ xác nhận'
                                        : 'Ảnh kết quả dịch vụ'
                            )
                        }
                        onPress={() =>
                            setPage('PROOF')
                        }
                    />
                )}

                {done && (
                    <>
                        {showProof && (
                            <View className="h-px bg-slate-100" />
                        )}

                        {/* Đánh giá */}

                        <View>
                            <MenuRow
                                icon={
                                    <Star
                                        size={16}
                                        color={COLORS.teal}
                                    />
                                }
                                title="Đánh giá dịch vụ"
                                description={reviewDescription}
                                onPress={
                                    review
                                        ? () => {
                                            setReplyOpen(false);
                                            setPage('REVIEW');
                                        }
                                        : undefined
                                }
                            />

                            {!review &&
                                reviewAllowed &&
                                !!eligibility?.reviewDeadline && (
                                    <View className="pl-[30px] pb-1">
                                        <Text className="text-[11px] leading-4 text-[#64748B]">
                                            Hạn đánh giá: {
                                                date(
                                                    eligibility.reviewDeadline,
                                                )
                                            }
                                        </Text>
                                    </View>
                                )}

                            {!!d.errors.review && (
                                <ErrorRow
                                    text={d.errors.review}
                                    retry={d.refresh}
                                />
                            )}

                            {!!d.errors.reviewEligibility && (
                                <ErrorRow
                                    text={
                                        d.errors.reviewEligibility
                                    }
                                    retry={d.refresh}
                                />
                            )}
                        </View>

                        <View className="h-px bg-slate-100" />

                        {/* Khiếu nại */}

                        <View>
                            <MenuRow
                                icon={
                                    <CircleAlert
                                        size={16}
                                        color={COLORS.teal}
                                    />
                                }
                                title="Khiếu nại"
                                description={
                                    complaintDescription
                                }
                                onPress={
                                    complaint?.complaintId
                                        ? () =>
                                            setComplaintId(
                                                Number(
                                                    complaint.complaintId,
                                                ),
                                            )
                                        : undefined
                                }
                            />

                            {!complaint &&
                                complaintAllowed &&
                                Number.isFinite(
                                    complaintDeadline,
                                ) && (
                                    <View className="pl-[30px] pb-1">
                                        <Text className="text-[11px] leading-4 text-[#64748B]">
                                            Hạn khiếu nại: {
                                                date(
                                                    new Date(
                                                        complaintDeadline,
                                                    ).toISOString(),
                                                )
                                            }
                                        </Text>
                                    </View>
                                )}

                            {!!d.errors.complaint && (
                                <ErrorRow
                                    text={d.errors.complaint}
                                    retry={d.refresh}
                                />
                            )}
                        </View>
                    </>
                )}
            </Section>
        );
    };


    // ========================================================
    // PAGE: CALL HISTORY
    // ========================================================

    const renderCallHistory = () => (
        <Section>
            <View className="flex-row items-center justify-between border-b border-slate-100 pb-2">
                <Text className="text-[13px] font-semibold text-[#2F416D]">
                    Lịch sử cuộc gọi
                </Text>

                <Text className="text-[11px] text-[#64748B]">
                    {calls.length} cuộc gọi
                </Text>
            </View>

            {d.errors.calls ? (
                <ErrorRow
                    text={d.errors.calls}
                    retry={d.refresh}
                />
            ) : !d.ready.calls ? (
                <Small>
                    Đang tải lịch sử cuộc gọi...
                </Small>
            ) : sortedCalls.length === 0 ? (
                <View className="items-center gap-2 py-8">
                    <Phone
                        size={28}
                        color={COLORS.sky}
                    />

                    <Small>
                        Chưa có cuộc gọi.
                    </Small>
                </View>
            ) : (
                sortedCalls.map((c: any, index) => {
                    const outgoing =
                        Number(c.callerId) ===
                        Number(user.authId);

                    const incoming =
                        Number(c.receiverId) ===
                        Number(user.authId);

                    const callStatus =
                        upper(c.status);

                    const missed =
                        callStatus === 'MISSED';

                    const callTitle = outgoing
                        ? 'Cuộc gọi đi'
                        : incoming
                            ? 'Cuộc gọi đến'
                            : 'Cuộc gọi';

                    const durationSeconds =
                        Number(c.durationSeconds);

                    const duration =
                        c.durationSeconds != null &&
                        Number.isFinite(durationSeconds) &&
                        durationSeconds >= 0
                            ? durationSeconds >= 60
                                ? `${Math.floor(durationSeconds / 60)} phút ${durationSeconds % 60} giây`
                                : `${durationSeconds} giây`
                            : null;

                    const CallIcon = missed
                        ? PhoneMissed
                        : outgoing
                            ? PhoneOutgoing
                            : incoming
                                ? PhoneIncoming
                                : Phone;

                    return (
                        <View
                            key={
                                String(
                                    c.callSessionId ??
                                    index,
                                )
                            }
                            className={`flex-row items-center gap-3 py-2.5 ${
                                index > 0
                                    ? 'border-t border-slate-100'
                                    : ''
                            }`}
                        >
                            <View className="h-9 w-9 items-center justify-center rounded-full bg-[#F0F4F8]">
                                <CallIcon
                                    size={17}
                                    color={
                                        missed
                                            ? '#DC2626'
                                            : COLORS.teal
                                    }
                                />
                            </View>

                            <View className="flex-1 gap-1">
                                <Text className="text-[12px] font-medium text-[#334155]">
                                    {callTitle}
                                </Text>

                                <Text className="text-[11px] text-[#64748B]">
                                    {date(
                                        c.startedAt ??
                                        c.createdAt,
                                    )}
                                </Text>

                                {!!duration && (
                                    <Text className="text-[11px] text-[#64748B]">
                                        Thời lượng: {duration}
                                    </Text>
                                )}
                            </View>

                            <Text
                                className={`text-[11px] ${
                                    missed
                                        ? 'text-red-600'
                                        : 'text-[#64748B]'
                                }`}
                            >
                                {CALL_STATUS[callStatus] ??
                                    c.status}
                            </Text>
                        </View>
                    );
                })
            )}
        </Section>
    );


    // ========================================================
    // PAGE: COMPLETION PROOF
    // ========================================================

    const renderProof = () => (
        <Section>
            <DetailHeading
                title="Thông tin nghiệm thu"
            />

            <View className="gap-1.5">
                <DetailLine
                    label="Số lượng ảnh"
                    value={`${proof.length} ảnh`}
                />

                <DetailLine
                    label="Trạng thái"
                    value={
                        done
                            ? 'Đã nghiệm thu'
                            : s === 'COMPLETION_CONFIRMING'
                                ? 'Chờ xác nhận nghiệm thu'
                                : 'Ảnh kết quả dịch vụ'
                    }
                    valueColor={
                        done
                            ? '#36816B'
                            : COLORS.text
                    }
                />
            </View>

            {!!b.completedAt && (
                <DetailLine
                    label="Thời gian hoàn thành"
                    value={date(b.completedAt)}
                />
            )}

            <View className="gap-2 border-t border-slate-100 pt-2">
                <Text className="text-[12px] font-medium text-[#334155]">
                    Ảnh kết quả dịch vụ
                </Text>

                {proof.length > 0 ? (
                    <Photos paths={proof} />
                ) : (
                    <View className="items-center gap-2 py-8">
                        <ImageIcon
                            size={28}
                            color={COLORS.sky}
                        />

                        <Small>
                            Chưa có ảnh nghiệm thu.
                        </Small>
                    </View>
                )}
            </View>
        </Section>
    );


    // ========================================================
    // PAGE: REVIEW DETAIL
    // ========================================================

    const renderReview = () => (
        <Section>
            <DetailHeading
                title="Đánh giá của khách hàng"
            />

            {d.errors.review ? (
                <ErrorRow
                    text={d.errors.review}
                    retry={d.refresh}
                />
            ) : !d.ready.review ? (
                <Small>
                    Đang tải đánh giá...
                </Small>
            ) : !review ? (
                <Small>
                    Chưa có nội dung đánh giá.
                </Small>
            ) : (
                <>
                    {/* Người đánh giá */}

                    <View className="flex-row items-center gap-2">
                        <View className="h-9 w-9 items-center justify-center rounded-full bg-[#F0F4F8]">
                            <UserRound
                                size={18}
                                color={COLORS.teal}
                            />
                        </View>

                        <View className="flex-1 gap-0.5">
                            <Text className="text-[13px] font-medium text-[#334155]">
                                {review.customerName ??
                                    b.customerName ??
                                    review.displayName ??
                                    'Khách hàng'}
                            </Text>

                            <Text className="text-[11px] text-[#64748B]">
                                {date(review.createdAt)}
                            </Text>
                        </View>
                    </View>

                    {/* Số sao */}

                    <View className="flex-row flex-wrap items-center gap-1">
                        {[1, 2, 3, 4, 5].map((n) => (
                            <Star
                                key={n}
                                size={16}
                                color="#DCA037"
                                fill={
                                    n <= Number(review.rating)
                                        ? '#DCA037'
                                        : 'transparent'
                                }
                            />
                        ))}

                        <Text className="ml-1 text-[12px] font-medium text-[#334155]">
                            {review.rating}/5
                        </Text>
                    </View>

                    {/* Nội dung đánh giá */}

                    <View className="gap-1 border-t border-slate-100 pt-2">
                        <Text className="text-[12px] font-medium text-[#334155]">
                            Nội dung đánh giá
                        </Text>

                        <Text className="text-[13px] leading-5 text-[#475569]">
                            {review.comment ||
                                'Không có nội dung'}
                        </Text>
                    </View>

                    {/* Hình ảnh đánh giá */}

                    {Array.isArray(review.imageUrls) &&
                        review.imageUrls.length > 0 && (
                            <View className="gap-2">
                                <Text className="text-[12px] font-medium text-[#334155]">
                                    Hình ảnh đánh giá
                                </Text>

                                <Photos
                                    paths={review.imageUrls}
                                />
                            </View>
                        )}

                    {/* Phản hồi nhà cung cấp */}

                    {!!review.reply && (
                        <View className="gap-2 border-t border-slate-100 pt-2">
                            <Pressable
                                onPress={() =>
                                    setReplyOpen(
                                        (value) => !value,
                                    )
                                }
                                className="flex-row items-center gap-2"
                            >
                                <Text className="flex-1 text-[12px] font-medium text-[#587C8D]">
                                    Phản hồi của nhà cung cấp
                                </Text>

                                {replyOpen ? (
                                    <ChevronUp
                                        size={14}
                                        color={COLORS.teal}
                                    />
                                ) : (
                                    <ChevronDown
                                        size={14}
                                        color={COLORS.teal}
                                    />
                                )}
                            </Pressable>

                            {replyOpen && (
                                <View className="gap-2 rounded-md bg-[#F5F8FC] p-2.5">
                                    <View className="flex-row items-center gap-2">
                                        <View className="h-6 w-6 overflow-hidden rounded-full">
                                            <Photo
                                                path={
                                                    b.providerAvatar ??
                                                    b.providerAvatarUrl
                                                }
                                                avatar
                                            />
                                        </View>

                                        <Text className="flex-1 text-[12px] font-medium text-[#334155]">
                                            {b.providerName ||
                                                'Nhà cung cấp'}
                                        </Text>
                                    </View>

                                    <Text className="text-[12px] leading-[18px] text-[#475569]">
                                        {typeof review.reply === 'string'
                                            ? review.reply
                                            : review.reply?.content ??
                                              review.reply?.comment}
                                    </Text>

                                    <Text className="text-[11px] text-[#64748B]">
                                        {date(review.replyAt)}
                                    </Text>
                                </View>
                            )}
                        </View>
                    )}
                </>
            )}
        </Section>
    );


    // ========================================================
    // BOTTOM ACTIONS
    // ========================================================

    const renderBottomActions = () => {
        // Trang nghiệm thu

        if (
            page === 'PROOF' &&
            complete
        ) {
            return (
                <View className="border-t border-slate-200 bg-white px-3 py-2.5">
                    <Action
                        label="Xác nhận hoàn thành"
                        primary
                        onPress={confirmComplete}
                        disabled={disabled}
                    />
                </View>
            );
        }

        if (page !== 'MAIN') {
            return null;
        }


        // ====================================================
        // COMPLETED BOOKING
        // ====================================================

        if (done) {
            if (
                !reviewAllowed &&
                !complaintAllowed
            ) {
                return null;
            }

            return (
                <View className="flex-row gap-2 border-t border-slate-200 bg-white px-3 py-2.5">
                    {/* Khiếu nại */}

                    {complaintAllowed && (
                        <Pressable
                            disabled={disabled}
                            onPress={openComplaint}
                            className={`h-[50px] flex-1 flex-row items-center justify-center gap-2 rounded-md border border-[#2F416D] ${
                                disabled
                                    ? 'opacity-50'
                                    : ''
                            }`}
                        >
                            <CircleAlert
                                size={15}
                                color={COLORS.navy}
                            />

                            <Text className="text-[14px] font-medium text-[#2F416D]">
                                Khiếu nại
                            </Text>
                        </Pressable>
                    )}

                    {/* Đánh giá */}

                    {reviewAllowed && (
                        <Pressable
                            disabled={disabled}
                            onPress={openReview}
                            className={`h-11 flex-1 flex-row items-center justify-center gap-2 rounded-md bg-[#2F416D] ${
                                disabled
                                    ? 'opacity-50'
                                    : ''
                            }`}
                        >
                            <Star
                                size={15}
                                color={COLORS.white}
                            />

                            <Text className="text-[14px] font-medium text-white">
                                Đánh giá
                            </Text>
                        </Pressable>
                    )}
                </View>
            );
        }


        // ====================================================
        // ACTIVE BOOKING
        // ====================================================

        if (
            !canCancel &&
            !showPay &&
            !meet &&
            !complete
        ) {
            return null;
        }

        return (
            <View className="flex-row items-center gap-2 border-t border-slate-200 bg-white px-3"
                style={{
                    paddingTop: 12,
                    paddingBottom: Math.max(insets.bottom, 12),
                }}>
                {/* Hủy đơn */}

                {canCancel && (
                    <View className="flex-1">
                        <Action
                            label={
                                lateEligible
                                    ? 'Hủy miễn phạt'
                                    : waiting
                                        ? 'Hủy trong thời gian chờ'
                                        : 'Hủy đơn'
                            }
                            onPress={cancel}
                            disabled={disabled}
                        />
                    </View>
                )}

                {/* Thao tác chính */}

                <View className="flex-1">
                    {showPay ? (
                        <Action
                            label="Thanh toán"
                            primary
                            onPress={openPay}
                            disabled={disabled}
                        />
                    ) : meet ? (
                        <Action
                            label="Xác nhận đã gặp"
                            primary
                            onPress={confirmMet}
                            disabled={disabled}
                        />
                    ) : complete ? (
                        <Action
                            label="Xác nhận hoàn thành"
                            primary
                            onPress={confirmComplete}
                            disabled={disabled}
                        />
                    ) : (
                        <Action
                            label="Theo dõi đơn"
                            primary
                            onPress={openTracking}
                        />
                    )}
                </View>
            </View>
        );
    };


    // ========================================================
    // MAIN RENDER
    // ========================================================

    return (
        <UserLayout
            backgroundColor={COLORS.background}
            keyboardAvoiding={false}
        >
            <View className="flex-1">
                {/* Header */}

                <Header
                    title={PAGE_TITLE[page]}
                    onBack={goBack}
                    onRefresh={d.refresh}
                />

                {/* Nội dung */}

                <ScrollView
                    key={page}
                    className="flex-1"
                    showsVerticalScrollIndicator={false}
                    contentContainerStyle={{
                        paddingBottom: 8,
                    }}
                >
                    {/* Trang chi tiết chính */}

                    {page === 'MAIN' && (
                        <>
                            {renderProgress()}

                            {renderCustomer()}

                            {renderService()}

                            {renderPerformer()}

                            {renderOrder()}

                            {renderPayment()}

                            {renderResults()}
                        </>
                    )}

                    {/* Trang lịch sử cuộc gọi */}

                    {page === 'CALLS' &&
                        renderCallHistory()}

                    {/* Trang nghiệm thu */}

                    {page === 'PROOF' &&
                        renderProof()}

                    {/* Trang chi tiết đánh giá */}

                    {page === 'REVIEW' &&
                        renderReview()}

                    {/* Thông báo lỗi */}

                    {!!d.error && (
                        <Section>
                            <ErrorRow
                                text={d.error}
                                retry={d.refresh}
                            />
                        </Section>
                    )}
                </ScrollView>

                {/* Thanh thao tác dưới cùng */}

                {renderBottomActions()}


                {/* ========================================== */}
                {/* PAYMENT MODAL                              */}
                {/* ========================================== */}

                <PaymentQrModal
                    open={payOpen}
                    bookingId={id}
                    onClose={() =>
                        setPayOpen(false)
                    }
                    onPaid={() => {
                        setPayOpen(false);
                        d.refresh();
                    }}
                />


                {/* ========================================== */}
                {/* REVIEW MODAL                               */}
                {/* ========================================== */}

                {reviewOpen && (
                    <BookingReviewModal
                        booking={b}
                        eligible={reviewAllowed}
                        onClose={() =>
                            setReviewOpen(false)
                        }
                        onSuccess={() => {
                            setReviewOpen(false);
                            d.refresh();
                        }}
                        onConflict={() => {
                            setReviewOpen(false);
                            d.refresh();
                        }}
                    />
                )}


                {/* ========================================== */}
                {/* COMPLAINT MODAL                            */}
                {/* ========================================== */}

                <ComplaintModal
                    booking={
                        complaintOpen
                            ? b
                            : null
                    }
                    onClose={() =>
                        setComplaintOpen(false)
                    }
                    onSuccess={() => {
                        setComplaintOpen(false);
                        d.refresh();
                    }}
                />


                {/* ========================================== */}
                {/* COMPLAINT DETAIL MODAL                     */}
                {/* ========================================== */}

                <ComplaintDetailModal
                    complaintId={complaintId}
                    onClose={() =>
                        setComplaintId(null)
                    }
                    onSuccess={d.refresh}
                />
            </View>
        </UserLayout>
    );
}