import {
    bookingTimestamp,
    formatBookingDateTime,
    paymentTimestamp,
} from "../../utils/dateTime";

import React, { useRef, useState } from 'react';

import {
    Alert,
    BackHandler,
    Pressable,
    ScrollView,
    Text,
    View,
} from 'react-native';

import {
    ArrowLeft,
    ChevronDown,
    ChevronRight,
    ChevronUp,
    CircleAlert,
    ClipboardCheck,
    Clock3,
    Copy,
    MapPin,
    MessageCircle,
    Phone,
    PhoneCall,
    PhoneIncoming,
    PhoneMissed,
    PhoneOff,
    PhoneOutgoing,
    RefreshCw,
    ShieldCheck,
    Star,
    UserRound
} from 'lucide-react-native';

import * as Clipboard from 'expo-clipboard';

import { useFocusEffect } from '@react-navigation/native';
import type {
    NativeStackScreenProps,
} from '@react-navigation/native-stack';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import type {
    UserStackParamList,
} from '../../navigation/types';

import UserLayout from '../../layouts/UserLayout';

import NotificationBellButton from '../../components/user/header/NotificationBellButton';
import { useAuth } from '../../hooks/useAuth';
import { useBookingDetail } from '../../hooks/useBookingDetail';

import {
    cancelBooking,
    cancelBookingBecauseProviderLate,
    checkProviderLateCancelEligibility,
    customerCancelDuringWaiting,
    customerConfirmComplete,
    customerConfirmMet,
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

import ComplaintDetailModal from '../../components/complaint/ComplaintDetailModal';
import ComplaintModal from '../../components/complaint/ComplaintModal';
import PaymentQrModal from '../../components/payment/PaymentQrModal';

import BookingReviewDetailModal from '../../components/booking/BookingReviewDetailModal';
import BookingReviewModal from '../../components/booking/BookingReviewModal';
import BookingCallButton from '../../components/call/BookingCallButton';

import {
    Action,
    ErrorRow,
    Loading,
    Photo,
    Section,
    Small,
} from '../../components/booking/BookingDetailUI';

import {
    cancellationLabel,
    cancelWarning,
    closed,
    completion,
    createdAt,
    date,
    message,
    money,
    ordinaryCancel,
    PAYMENT,
    stamp,
    STATUS,
    timeline,
    upper,
    waitingCancel,
} from '../../utils/bookingDetailUtils';

import {
    COMPLAINT_STATUS,
    getDetailWorker,
    getPerformerId,
    paymentAvailabilityLabel,
    reviewRemainingLabel,
    reviewRemainingMs,
} from '../../utils/bookingDetailDisplay';


// ============================================================
// TYPES
// ============================================================

type DetailPage =
    | 'MAIN'
    | 'CALLS'
    | 'WORKER';

type DetailHeadingProps = {
    title: string;
};

type DetailLineProps = {
    label: string;
    value?: string | number | null;
    valueColor?: string;
    right?: React.ReactNode;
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
    WORKER: 'Thông tin người thực hiện',
};

const CALL_STATUS: Record<string, {
    label: string;
    color: string;
    background: string;
    border: string;
    Icon: typeof Phone;
}> = {
    RINGING: { label: 'Đang đổ chuông', color: '#1D4ED8', background: '#EFF6FF', border: '#BFDBFE', Icon: PhoneCall },
    ACCEPTED: { label: 'Đang gọi', color: '#047857', background: '#ECFDF5', border: '#A7F3D0', Icon: PhoneCall },
    ENDED: { label: 'Đã kết thúc', color: '#475569', background: '#F1F5F9', border: '#CBD5E1', Icon: Phone },
    MISSED: { label: 'Cuộc gọi nhỡ', color: '#BE123C', background: '#FFF1F2', border: '#FECDD3', Icon: PhoneMissed },
    REJECTED: { label: 'Đã từ chối', color: '#C2410C', background: '#FFF7ED', border: '#FED7AA', Icon: PhoneOff },
    CANCELLED: { label: 'Đã hủy', color: '#DC2626', background: '#FEF2F2', border: '#FECACA', Icon: PhoneOff },
};

function formatCallDuration(value: unknown) {
    const number = Number(value);
    const total = Number.isFinite(number) ? Math.max(0, Math.floor(number)) : 0;
    const hours = Math.floor(total / 3600);
    const minutes = Math.floor((total % 3600) / 60);
    const seconds = total % 60;

    return `${hours > 0 ? `${hours} giờ ` : ''}${hours > 0 || minutes > 0 ? `${minutes} phút ` : ''}${seconds} giây`;
}

// Kiểm tra khách hàng đã xác nhận gặp người thực hiện.
function hasConfirmedMeeting(booking: {
    customerMetConfirmed?: boolean | null;
    customerMetConfirmedAt?: unknown;
} | null | undefined): boolean {
    return (
        booking?.customerMetConfirmed === true ||
        Boolean(booking?.customerMetConfirmedAt)
    );
}

// Kiểm tra nội dung phản hồi theo cấu trúc dữ liệu của modal đánh giá.
function hasReviewReply(value: unknown): boolean {
    if (typeof value === 'string') {
        return Boolean(value.trim());
    }

    if (!value || typeof value !== 'object') {
        return false;
    }

    const reply = value as { content?: string; comment?: string };
    return Boolean(String(reply.content ?? reply.comment ?? '').trim());
}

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
// BOOKING DETAIL SCREEN
// ============================================================

function DetailHeader({
    title,
    onBack,
    onRefresh,
}: {
    title: string;
    onBack: () => void;
    onRefresh: () => void;
}) {
    return (
        <View className="h-12 flex-row items-center gap-3 border-b border-slate-200 bg-white px-3">
            <Pressable
                onPress={onBack}
                hitSlop={10}
                accessibilityRole="button"
                accessibilityLabel="Quay lại"
            >
                <ArrowLeft color="#2F416D" size={21} />
            </Pressable>

            <Text
                numberOfLines={1}
                className="flex-1 text-[17px] font-semibold text-[#2F416D]"
            >
                {title}
            </Text>

            <Pressable
                onPress={onRefresh}
                hitSlop={8}
                accessibilityRole="button"
                accessibilityLabel="Làm mới thông tin đơn"
            >
                <RefreshCw size={18} color="#587C8D" />
            </Pressable>

            <NotificationBellButton />
        </View>
    );
}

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

    const [reviewDetailOpen, setReviewDetailOpen] =
        useState(false);

    const [proofExpanded, setProofExpanded] =
        useState(false);

    const lock = useRef(false);
    const detailScroll = useRef<ScrollView>(null);
    // Điều hướng từ thông báo đến khu vực cần thao tác.
    type FocusTarget = 'progress' | 'payment' | 'proof' | 'review';
    const reviewCardRef = useRef<View>(null);
    const mainContentRef = useRef<View>(null);
    const [reviewFocusRequested, setReviewFocusRequested] = useState(false);
    const reviewFocusPending = useRef(false);
    const reviewMeasureRunning = useRef(false);
    const reviewFocusGeneration = useRef(0);
    const sectionOffsets = useRef<Partial<Record<FocusTarget, number>>>({});
    const pendingFocus = useRef<FocusTarget | null>(null);
    const highlightTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
    const [highlightedSection, setHighlightedSection] =
        useState<FocusTarget | null>(null);

    const clearHighlight = React.useCallback(() => {
        if (highlightTimer.current !== null) {
            clearTimeout(highlightTimer.current);
            highlightTimer.current = null;
        }
        setHighlightedSection(null);
    }, []);

    const focusPendingSection = React.useCallback(() => {
        const target = pendingFocus.current;
        if (!target || !detailScroll.current) {
            return;
        }

        const offset = sectionOffsets.current[target];
        if (offset == null) {
            return;
        }

        pendingFocus.current = null;
        detailScroll.current.scrollTo({
            y: Math.max(0, offset - 8),
            animated: true,
        });

        clearHighlight();
        setHighlightedSection(target);
        highlightTimer.current = setTimeout(() => {
            setHighlightedSection(null);
            highlightTimer.current = null;
        }, 3000);
    }, [clearHighlight]);

    React.useEffect(() => {
        sectionOffsets.current = {};
        pendingFocus.current = null;
        reviewFocusGeneration.current++;
        reviewFocusPending.current = false;
        reviewMeasureRunning.current = false;
        setReviewFocusRequested(false);
        clearHighlight();
        setPage('MAIN');
        setPayOpen(false);
        setReviewOpen(false);
        setComplaintOpen(false);
        setComplaintId(null);
        setPriceOpen(false);
        setOrderOpen(false);
        setReviewDetailOpen(false);
        setProofExpanded(false);
    }, [id, user?.authId, clearHighlight]);

    React.useEffect(() => {
        return () => {
            if (highlightTimer.current !== null) {
                clearTimeout(highlightTimer.current);
            }
        };
    }, []);

    React.useEffect(() => {
        const focus = String(route.params.focusSection ?? '').toUpperCase();
        if (!focus || !d.focused || !b || Number(b.bookingId) !== id ||
            !user?.authId || Number(b.customerId) !== Number(user.authId)) {
            return;
        }

        if (page !== 'MAIN') {
            sectionOffsets.current = {};
        }

        setPage('MAIN');

        // Tải lại đánh giá khi mở thông báo phản hồi, kể cả cùng đơn.
        if (focus === 'REVIEW') {
            pendingFocus.current = null;
            reviewFocusGeneration.current++;
            reviewMeasureRunning.current = false;
            reviewFocusPending.current = true;
            setReviewFocusRequested(true);
            setReviewDetailOpen(false);
            d.refresh();
            navigation.setParams({ focusSection: undefined });
            return;
        }

        reviewFocusGeneration.current++;
        reviewFocusPending.current = false;
        reviewMeasureRunning.current = false;
        setReviewFocusRequested(false);
        pendingFocus.current = focus === 'COMPLETION_CONFIRMATION'
            ? 'proof'
            : focus === 'PAYMENT' || focus === 'PAYMENT_REFUND'
                ? 'payment'
                : 'progress';

        if (page === 'MAIN') {
            focusPendingSection();
        }

        navigation.setParams({ focusSection: undefined });
    }, [
        route.params.focusSection,
        b,
        id,
        navigation,
        focusPendingSection,
        page,
        d.focused,
        d.refresh,
        user?.authId,
    ]);

    // Chờ đúng đánh giá có phản hồi và card đã được bố trí trên màn hình.
    const reviewForFocus = d.extras.review;
    const canFocusReview = reviewFocusRequested && d.focused &&
        page === 'MAIN' && Boolean(user?.authId) &&
        Number(b?.bookingId) === Number(id) &&
        Number(b?.customerId) === Number(user?.authId) &&
        upper(b?.status) === 'COMPLETED' &&
        Number(reviewForFocus?.bookingId) === Number(id) &&
        Number(reviewForFocus?.userId ?? reviewForFocus?.customerId) === Number(user?.authId) &&
        hasReviewReply(reviewForFocus?.reply);

    const focusReviewCard = React.useCallback(() => {
        if (!canFocusReview || !reviewFocusPending.current || reviewMeasureRunning.current) {
            return;
        }

        const card = reviewCardRef.current;
        const content = mainContentRef.current;
        const scroll = detailScroll.current;

        if (!card || !content || !scroll) {
            return;
        }

        const generation = reviewFocusGeneration.current;
        reviewMeasureRunning.current = true;

        card.measureLayout(
            content,
            (_x, y) => {
                if (generation !== reviewFocusGeneration.current) return;
                reviewMeasureRunning.current = false;
                if (!reviewFocusPending.current || !Number.isFinite(y)) return;

                reviewFocusPending.current = false;
                setReviewFocusRequested(false);
                scroll.scrollTo({ y: Math.max(0, y - 8), animated: true });
                clearHighlight();
                setHighlightedSection('review');
                setReviewDetailOpen(true);
                // Giữ màu nổi bật cho đến khi khách hàng đóng modal.
            },
            () => {
                if (generation === reviewFocusGeneration.current) {
                    reviewMeasureRunning.current = false;
                }
            },
        );
    }, [canFocusReview, clearHighlight]);

    React.useEffect(() => {
        if (!canFocusReview) return;
        const frame = requestAnimationFrame(focusReviewCard);
        return () => cancelAnimationFrame(frame);
    }, [canFocusReview, focusReviewCard]);

    // Hủy yêu cầu mở tự động khi rời màn hình.
    React.useEffect(() => {
        if (d.focused) return;
        reviewFocusGeneration.current++;
        reviewFocusPending.current = false;
        reviewMeasureRunning.current = false;
        setReviewFocusRequested(false);
        clearHighlight();
    }, [d.focused, clearHighlight]);

    // Lớp màu không chặn thao tác và không làm thay đổi kích thước card.
    const renderFocusHighlight = (target: FocusTarget) => (
        highlightedSection === target ? (
            <View
                pointerEvents="none"
                style={{
                    position: 'absolute',
                    top: 2,
                    bottom: 2,
                    left: 4,
                    right: 4,
                    borderRadius: 10,
                    borderWidth: 2,
                    borderColor: '#587C8D',
                    backgroundColor: 'rgba(203, 217, 230, 0.28)',
                }}
            />
        ) : null
    );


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

            const performer = getDetailWorker(v, null);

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

            const useStoreRoom =
                store || upper(v.providerType) === 'INDIVIDUAL';

            if (useStoreRoom && !Number(v.providerId)) {
                throw Error('Thiếu thông tin nhà cung cấp.');
            }

            const r = useStoreRoom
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
    // CANCEL BOOKING
    // ========================================================

    const cancel = () =>
        void run(async () => {
            const v = await latest();

            // Không cho phép hủy sau khi đã xác nhận gặp.
            if (
                hasConfirmedMeeting(v) ||
                v.serviceStartedAt ||
                v.noShowProcessedAt
            ) {
                throw Error(
                    'Đơn không còn đủ điều kiện hủy.',
                );
            }

            const status = upper(v.status);

            // Đơn chưa thanh toán: dùng API hủy thông thường,
            // không áp dụng chính sách hủy do người thực hiện đến trễ.
            if (status === 'PENDING_PAYMENT') {
                const accepted = await ask(
                    'Xác nhận hủy đơn',
                    'Đơn chưa được thanh toán. Hủy đơn không bị trừ điểm uy tín.',
                );

                if (!accepted) {
                    return;
                }

                const fresh = await latest();

                if (upper(fresh.status) !== 'PENDING_PAYMENT') {
                    throw Error(
                        'Trạng thái đơn đã thay đổi. Vui lòng kiểm tra lại.',
                    );
                }

                await cancelBooking(id);

                Alert.alert(
                    'Thông báo',
                    'Đã gửi yêu cầu hủy đơn thành công.',
                );

                return;
            }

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

            // Kiểm tra lại sau khi khách hàng xác nhận thao tác hủy.
            if (
                hasConfirmedMeeting(fresh) ||
                fresh.serviceStartedAt ||
                fresh.noShowProcessedAt
            ) {
                throw Error(
                    'Đơn không còn đủ điều kiện hủy.',
                );
            }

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
                hasConfirmedMeeting(v) ||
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
                hasConfirmedMeeting(fresh) ||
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
            paymentTimestamp(p?.expiredAt) > now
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
                eligibility.reviewed ||
                eligibility.reviewExpired ||
                !(Number(reviewRemainingMs(
                    { ...eligibility, receivedAt: Date.now() },
                    Date.now(),
                )) > 0)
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

            const payload = r.data?.data ?? r.data;
            const items = Array.isArray(payload)
                ? payload
                : payload?.content;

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
                <DetailHeader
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

    const person = getDetailWorker(
        b,
        d.extras.staff,
    );

    // Kiểm tra lại quyền gọi khi người thực hiện thay đổi, dù trạng thái đơn giữ nguyên.
    const callButtonKey = `${Number(id)}:${getPerformerId(b) ?? "unassigned"}`;

    const reviewRemaining = reviewRemainingMs(eligibility, d.now);
    const reviewExpired = eligibility?.reviewExpired === true ||
        (reviewRemaining !== null && reviewRemaining <= 0);

    const events = timeline(
        b,
        d.extras.events ?? [],
    );

    const recentEvents = events.slice(0, 2);

    const calls = Array.isArray(d.extras.calls)
        ? d.extras.calls
        : [];

    const missedCalls = calls.filter(call =>
        upper(call.status) === 'MISSED' &&
        Number(call.receiverId) === Number(user.authId),
    ).length;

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

    // Giới hạn số ảnh nghiệm thu hiển thị ban đầu.
    const proofPreviewLimit = 3;

    const visibleProof = proofExpanded
        ? proof
        : proof.slice(0, proofPreviewLimit);

    const hiddenProofCount = Math.max(
        0,
        proof.length - proofPreviewLimit,
    );

    // Xác định khách hàng đã xác nhận gặp.
    const hasConfirmedMet = hasConfirmedMeeting(b);

    // Chặn hủy khi đã gặp hoặc đã bắt đầu thực hiện.
    const cancellationBlocked =
        hasConfirmedMet ||
        Boolean(b.serviceStartedAt) ||
        Boolean(b.noShowProcessedAt);

    const waiting =
        !cancellationBlocked &&
        waitingCancel(b, d.now);

    const lateEligible =
        !cancellationBlocked &&
        !closed(s) &&
        d.ready.late &&
        d.extras.late?.eligible === true;

    const canCancel =
        !cancellationBlocked &&
        (
            s === 'PENDING_PAYMENT' ||
            ordinaryCancel(s) ||
            waiting ||
            lateEligible
        );

    const showPay =
        d.ready.payment &&
        canPay(b, p, d.now);

    // Tính thời gian còn lại từ hạn thanh toán của giao dịch.
    const paymentDeadline = paymentTimestamp(p?.expiredAt);
    const paymentRemainingSeconds = Number.isFinite(paymentDeadline)
        ? Math.max(0, Math.ceil((paymentDeadline - d.now) / 1000))
        : null;

    const paymentCountdownLabel = paymentRemainingSeconds === null
        ? '—'
        : `${String(Math.floor(paymentRemainingSeconds / 60)).padStart(2, '0')}:${String(paymentRemainingSeconds % 60).padStart(2, '0')}`;

    const paymentCountdownColor = paymentRemainingSeconds !== null && paymentRemainingSeconds <= 60
        ? '#DC2626'
        : '#D97706';

    const meet =
        s === 'ARRIVAL_CONFIRMING' &&
        !hasConfirmedMet &&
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
        !eligibility.reviewed &&
        !reviewExpired &&
        reviewRemaining !== null &&
        reviewRemaining > 0;

    const complaintAllowed =
        done &&
        d.ready.complaint &&
        !complaint &&
        !b.hasComplaint &&
        b.complaintId == null &&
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
        bookingTimestamp(b.scheduledTime, b.bookingType);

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
        s !== 'PENDING_PAYMENT' &&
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
        p?.status ||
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

    const paymentNotice = paymentAvailabilityLabel(
        b,
        p,
        Boolean(d.ready.payment),
        d.errors.payment,
        d.now,
    );

    const providerTypeLabel = upper(b.providerType) === 'INDIVIDUAL'
        ? 'Nhà cung cấp cá nhân'
        : upper(b.providerType) === 'ORGANIZATION'
            ? 'Nhà cung cấp tổ chức'
            : 'Nhà cung cấp dịch vụ';

    const originalPrice = b.basePrice ?? null;
    const finalPrice = b.finalPrice ?? b.totalPrice ?? originalPrice;
    const extraFee = b.extraFee ?? 0;
    const discountAmount = b.discountAmount ?? (
        originalPrice != null && finalPrice != null
            ? Math.max(0, Number(originalPrice) - Number(finalPrice))
            : 0
    );
    const hasDiscount = b.hasDiscount === true && Number(discountAmount) > 0 &&
        originalPrice != null && finalPrice != null && Number(originalPrice) > Number(finalPrice);
    const totalPrice = b.totalPrice ?? (
        finalPrice != null && Number.isFinite(Number(finalPrice))
            ? Number(finalPrice) + Number(extraFee)
            : null
    );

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

    const complaintDescription = complaint
        ? `#${complaint.complaintId} · ${COMPLAINT_STATUS[upper(complaint.status)] ?? complaint.status}`
        : d.errors.complaint
            ? 'Không thể tải thông tin khiếu nại'
            : !d.ready.complaint
                ? 'Đang kiểm tra khiếu nại...'
                : complaintAllowed
                    ? 'Chưa có khiếu nại'
                    : b.hasComplaint || b.complaintId != null
                        ? 'Đơn đã có khiếu nại'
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

            <View className="rounded-md bg-[#F0F4F8] px-3 py-2">
                <Text className="text-[11px] text-[#64748B]">
                    Trạng thái hiện tại
                </Text>
                <Text className="mt-1 text-[14px] font-semibold text-[#2F416D]">
                    {['CONFIRMED', 'ASSIGNED'].includes(s)
                        ? 'Đã xác nhận'
                        : s === 'ON_THE_WAY'
                            ? 'Đang đến'
                            : STATUS[s] ?? (s || 'Chưa xác định')}
                </Text>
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
                                        className={`h-2.5 w-2.5 rounded-full ${isLatest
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
                                    className={`ml-2 flex-1 ${!isLast
                                        ? 'pb-3'
                                        : ''
                                        }`}
                                >
                                    <Text
                                        className={`text-[12px] leading-[18px] ${isLatest
                                            ? 'font-medium text-[#2F416D]'
                                            : 'text-[#64748B]'
                                            }`}
                                    >
                                        {event.title}
                                    </Text>

                                    <Text className="mt-0.5 text-[11px] text-[#94A3B8]">
                                        {date(event.time)}
                                    </Text>

                                    {!!event.description && (
                                        <Text className="mt-0.5 text-[11px] leading-4 text-[#64748B]">
                                            {event.description}
                                        </Text>
                                    )}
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
                <View
                    className={`gap-1 rounded-md p-2 ${hasConfirmedMet
                        ? 'bg-emerald-50'
                        : 'bg-amber-50'
                        }`}
                >
                    <Text
                        className={`text-[12px] font-medium ${hasConfirmedMet
                            ? 'text-emerald-700'
                            : 'text-amber-800'
                            }`}
                    >
                        {hasConfirmedMet
                            ? 'Đã xác nhận gặp'
                            : 'Vui lòng xác nhận khi đã gặp người thực hiện.'}
                    </Text>

                    {!hasConfirmedMet &&
                        !b.serviceStartedAt &&
                        !b.noShowProcessedAt &&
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
            <DetailHeading title="Thông tin dịch vụ" />

            {/* Nhà cung cấp: mở cửa hàng như Web. */}
            <View className="flex-row items-center gap-2">
                <Pressable
                    disabled={!Number(b.providerId)}
                    accessibilityRole="button"
                    accessibilityLabel="Xem cửa hàng nhà cung cấp"
                    onPress={() => navigation.navigate('UserProviderStore', {
                        profileId: Number(b.providerId),
                    })}
                    className="min-w-0 flex-1 flex-row items-center gap-2"
                >
                    <View className="h-8 w-8 overflow-hidden rounded-full">
                        <Photo
                            path={b.providerAvatar ?? b.providerAvatarUrl}
                            avatar
                        />
                    </View>

                    <View className="min-w-0 flex-1">
                        <Text
                            numberOfLines={2}
                            className="text-[12px] font-medium text-[#475569]"
                        >
                            {b.providerName || 'Nhà cung cấp'}
                        </Text>
                        <Text className="text-[10px] text-[#64748B]">
                            {providerTypeLabel}
                        </Text>
                    </View>

                    {!!Number(b.providerId) && (
                        <ChevronRight size={13} color={COLORS.muted} />
                    )}
                </Pressable>

                {/* Liên hệ nhà cung cấp */}

                <Pressable
                    disabled={
                        disabled ||
                        !b.providerId
                    }
                    onPress={() => chat(true)}
                    accessibilityRole="button"
                    accessibilityLabel="Nhắn tin nhà cung cấp"
                    className={`h-8 shrink-0 flex-row items-center justify-center gap-1.5 rounded-md border border-[#CBD9E6] bg-white px-2.5 ${disabled || !b.providerId
                        ? 'opacity-50'
                        : ''
                        }`}
                >
                    <MessageCircle
                        size={15}
                        color={COLORS.teal}
                    />
                </Pressable>
            </View>

            {/* Dịch vụ và gói dịch vụ */}

            <View className="flex-row items-start gap-3 border-t border-slate-100 pt-2.5">
                <View className="h-16 w-16 overflow-hidden rounded-md bg-slate-50">
                    <Photo
                        path={b.serviceImage || b.serviceImages?.[0]}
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
                                totalPrice,
                            )}
                        </Text>
                    </View>

                    <Text className="text-[11px] text-[#64748B]">
                        {bookingType}
                        {hasDiscount ? ' · Có ưu đãi' : ''}
                    </Text>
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

        const canContact =
            person.hasPerformer &&
            person.canContactStaff &&
            !closed(s);

        return (
            <Section>
                <DetailHeading title="Người thực hiện" />

                {/* Thông tin người thực hiện */}

                <Pressable
                    disabled={!person.hasPerformer}
                    onPress={() => setPage('WORKER')}
                    accessibilityRole="button"
                    accessibilityLabel="Xem thông tin người thực hiện"
                    className="flex-row items-center gap-3 py-1"
                >
                    <View className="h-12 w-12 overflow-hidden rounded-full border border-slate-200 bg-[#F0F4F8]">
                        <Photo
                            path={person.avatar}
                            avatar
                        />
                    </View>

                    <View className="min-w-0 flex-1 gap-1">
                        <Text className="text-[14px] font-semibold text-[#2F416D]">
                            {person.name}
                        </Text>

                        <Text className="text-[11px] leading-4 text-[#64748B]">
                            {person.role}
                        </Text>

                        {person.hasPerformer &&
                            person.identityVerified && (
                                <View className="flex-row items-center gap-1">
                                    <ShieldCheck
                                        size={12}
                                        color="#36816B"
                                    />

                                    <Text className="text-[11px] text-[#36816B]">
                                        Đã xác minh danh tính
                                    </Text>
                                </View>
                            )}

                    </View>

                    {person.hasPerformer && (
                        <ChevronRight
                            size={17}
                            color={COLORS.muted}
                        />
                    )}
                </Pressable>

                {/* Gọi điện và nhắn tin */}

                {canContact && (
                    <View className="flex-row items-center gap-2">
                        <View className="min-w-0 flex-1">
                            <BookingCallButton
                                key={callButtonKey}
                                bookingId={Number(id)}
                                bookingStatus={s}
                                disabled={disabled}
                                focused={
                                    d.focused &&
                                    page === 'MAIN'
                                }
                                fullWidth
                                showUnavailable
                            />
                        </View>

                        <View className="min-w-0 flex-1">
                            <Pressable
                                disabled={disabled}
                                onPress={() => chat(false)}
                                accessibilityRole="button"
                                accessibilityLabel="Nhắn tin người thực hiện"
                                style={{
                                    height: 40,
                                    minHeight: 40,
                                    maxHeight: 40,
                                    width: "100%",
                                    paddingVertical: 0,
                                }}
                                className={`flex-row items-center justify-center gap-1.5 rounded-lg border border-[#BFDBFE] bg-white px-2 ${disabled ? 'opacity-40' : ''
                                    }`}
                            >
                                <MessageCircle
                                    size={15}
                                    color="#2563EB"
                                />

                                <Text className="text-[11px] font-bold text-[#2563EB]">
                                    Nhắn tin
                                </Text>
                            </Pressable>
                        </View>
                    </View>
                )}

                {/* Lịch sử cuộc gọi - giữ nguyên */}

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
                            {calls.length} cuộc gọi{missedCalls > 0
                                ? ` · ${missedCalls} cuộc gọi nhỡ`
                                : ''}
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
    // PAGE: WORKER PROFILE
    // ========================================================


    const renderWorkerProfile = () => {
        const canContact =
            person.hasPerformer &&
            person.canContactStaff &&
            !closed(s);

        const formatCount = (value: unknown) => {
            if (value == null || value === '') {
                return '—';
            }

            const number = Number(value);

            return Number.isSafeInteger(number) && number >= 0
                ? number.toLocaleString('vi-VN')
                : '—';
        };

        const rating = Number(person.rating);

        const ratingLabel =
            person.rating != null &&
                Number.isFinite(rating) &&
                rating > 0 &&
                rating <= 5 &&
                !(
                    person.count != null &&
                    Number(person.count) === 0
                )
                ? `${rating.toLocaleString('vi-VN', {
                    maximumFractionDigits: 1,
                })}/5`
                : '—';

        return (
            <Section>

                {/* Thông tin cá nhân */}

                <View className="items-center gap-2 py-4">
                    <View className="h-24 w-24 overflow-hidden rounded-full border border-[#CBD9E6] bg-[#F0F4F8]">
                        <Photo
                            path={person.avatar}
                            avatar
                        />
                    </View>

                    <Text className="text-center text-[17px] font-semibold text-[#2F416D]">
                        {person.name}
                    </Text>

                    <Text className="text-center text-[12px] leading-5 text-[#64748B]">
                        {person.role}
                    </Text>

                    {person.identityVerified && (
                        <View className="flex-row items-center gap-1.5 rounded-md bg-emerald-50 px-2.5 py-1.5">
                            <ShieldCheck
                                size={14}
                                color="#36816B"
                            />

                            <Text className="text-[11px] font-medium text-[#36816B]">
                                Đã xác minh danh tính
                            </Text>
                        </View>
                    )}

                    <Text className="mt-1 text-center text-[12px] font-medium text-[#587C8D]">
                        {b.providerName || 'Nhà cung cấp'}
                    </Text>
                </View>

                {/* Thống kê người thực hiện */}

                <View className="flex-row rounded-lg border border-[#E2E8F0] bg-[#F5F8FC] py-4">

                    {/* Điểm đánh giá */}

                    <View className="min-w-0 flex-1 items-center gap-2 px-1">
                        <Star
                            size={20}
                            color="#DCA037"
                            fill="#DCA037"
                        />

                        <Text className="text-[17px] font-semibold text-[#2F416D]">
                            {ratingLabel}
                        </Text>

                        <Text className="text-center text-[10px] text-[#64748B]">
                            Điểm đánh giá
                        </Text>
                    </View>

                    {/* Lượt đánh giá */}

                    <View className="min-w-0 flex-1 items-center gap-2 border-l border-[#CBD9E6] px-1">
                        <MessageCircle
                            size={20}
                            color={COLORS.teal}
                        />

                        <Text className="text-[17px] font-semibold text-[#2F416D]">
                            {formatCount(person.count)}
                        </Text>

                        <Text className="text-center text-[10px] text-[#64748B]">
                            Lượt đánh giá
                        </Text>
                    </View>

                    {/* Đơn hoàn thành */}

                    <View className="min-w-0 flex-1 items-center gap-2 border-l border-[#CBD9E6] px-1">
                        <ClipboardCheck
                            size={20}
                            color={COLORS.teal}
                        />

                        <Text className="text-[17px] font-semibold text-[#2F416D]">
                            {formatCount(person.completedCount)}
                        </Text>

                        <Text className="text-center text-[10px] text-[#64748B]">
                            Đơn hoàn thành
                        </Text>
                    </View>
                </View>

                {!!d.errors.staff && (
                    <ErrorRow
                        text={d.errors.staff}
                        retry={d.refresh}
                    />
                )}

                {/* Liên hệ người thực hiện */}

                {canContact ? (
                    <View className="gap-3 pt-3">
                        <View className="flex-row items-center gap-2">

                            {/* Gọi điện */}

                            <View className="min-w-0 flex-1">
                                <BookingCallButton
                                    key={callButtonKey}
                                    bookingId={Number(id)}
                                    bookingStatus={s}
                                    disabled={disabled}
                                    focused={
                                        d.focused &&
                                        page === 'WORKER'
                                    }
                                    fullWidth
                                    primary
                                    showUnavailable
                                />
                            </View>

                            {/* Nhắn tin */}

                            <View className="min-w-0 flex-1">
                                <Pressable
                                    disabled={disabled}
                                    onPress={() => chat(false)}
                                    accessibilityRole="button"
                                    accessibilityLabel="Nhắn tin người thực hiện"
                                    style={{
                                        height: 40,
                                        minHeight: 40,
                                        maxHeight: 40,
                                        width: "100%",
                                        paddingVertical: 0,
                                    }}
                                    className={`flex-row items-center justify-center gap-1.5 rounded-lg border border-[#2F416D] bg-[#2F416D] px-2 ${disabled ? 'opacity-40' : ''
                                        }`}
                                >
                                    <MessageCircle
                                        size={15}
                                        color="#FFFFFF"
                                    />

                                    <Text className="text-[11px] font-bold text-white">
                                        Nhắn tin
                                    </Text>
                                </Pressable>
                            </View>
                        </View>

                        <Text className="text-center text-[11px] text-[#94A3B8]">
                            Liên hệ thông qua hệ thống Ocean
                        </Text>
                    </View>
                ) : (
                    <View className="rounded-md bg-[#F5F8FC] p-3">
                        <Text className="text-center text-[12px] leading-5 text-[#64748B]">
                            Hiện không thể gọi điện hoặc nhắn tin
                            với người thực hiện của đơn này.
                        </Text>
                    </View>
                )}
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

                    {upper(b.bookingType) === 'INSTANT' && (
                        <DetailLine
                            label="Thời gian thực hiện"
                            value={b.scheduledTime ? formatBookingDateTime(b.scheduledTime, b.bookingType) : 'Đặt ngay'}
                        />
                    )}

                    {upper(b.bookingType) === 'SCHEDULED' && (
                        <>
                            <DetailLine
                                label="Bắt đầu dự kiến"
                                value={formatBookingDateTime(b.scheduledTime, b.bookingType)}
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
                            b.note || b.notes ||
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
            ['PAID', 'SUCCESS', 'REFUNDED'].includes(paymentStatus)
                ? '#36816B'
                : ['EXPIRED', 'FAILED'].includes(paymentStatus)
                    ? '#DC2626'
                    : ['PENDING', 'REFUND_PENDING'].includes(paymentStatus)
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
                        <>
                            <DetailLine
                                label="Hạn thanh toán"
                                value={date(p?.expiredAt)}
                            />
                            <DetailLine
                                label="Thời gian còn lại"
                                value={`Còn ${paymentCountdownLabel}`}
                                valueColor={paymentCountdownColor}
                            />
                        </>
                    )}
                </View>

                {/* Chi tiết giá */}

                {priceOpen && (
                    <View className="gap-1.5 border-t border-slate-100 pt-2">
                        <DetailLine
                            label="Giá gốc"
                            value={money(originalPrice)}
                        />

                        <DetailLine
                            label="Giảm giá"
                            value={hasDiscount ? `-${money(discountAmount)}` : money(discountAmount)}
                            valueColor={hasDiscount ? '#DC2626' : COLORS.text}
                        />

                        <DetailLine
                            label="Giá sau giảm"
                            value={money(finalPrice)}
                        />

                    </View>
                )}

                {/* Tổng thanh toán */}

                <View className="flex-row items-center justify-between gap-2 border-t border-slate-100 pt-2.5">
                    <Text className="text-[13px] font-medium text-[#334155]">
                        Tổng thanh toán
                    </Text>

                    <Text className="text-[18px] font-bold text-[#2F416D]">
                        {money(totalPrice)}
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

                {!showPay && !!paymentNotice && (
                    <View className="rounded-md bg-amber-50 p-2">
                        <Text className="text-[12px] leading-5 text-amber-800">
                            {paymentNotice}
                        </Text>
                    </View>
                )}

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
                                    : ['REVIEW_REQUIRED', 'FAILED'].includes(upper(refund.status))
                                        ? '#DC2626'
                                        : '#B7791F'
                            }
                        />

                        {!!refund.sepayRefundId && (
                            <DetailLine
                                label="Mã hoàn tiền SePay"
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

        const existingComplaintId = complaint?.complaintId ?? b.complaintId;
        const hasExistingComplaint = Boolean(complaint || existingComplaintId);

        return (
            <Section>
                <DetailHeading title="Thông tin nghiệm thu" />
                {showProof && renderProof()}

                {/* Chỉ hiển thị đánh giá đã được gửi. */}
                {done && !!review && (
                    <View
                        ref={reviewCardRef}
                        collapsable={false}
                        onLayout={focusReviewCard}
                    >
                        <Pressable
                            accessibilityRole="button"
                            onPress={() => {
                                setReviewDetailOpen(true);
                            }}
                            className="gap-2 rounded-lg border border-[#F1E2C4] bg-[#FFFBF3] p-3"
                        >
                            <View className="flex-row items-center gap-2">
                                <Text className="flex-1 text-[13px] font-semibold text-[#2F416D]">
                                    Đánh giá của bạn
                                </Text>
                                <ChevronRight size={16} color={COLORS.teal} />
                            </View>
                            <View className="flex-row items-center gap-1">
                                {[1, 2, 3, 4, 5].map((n) => (
                                    <Star
                                        key={n}
                                        size={19}
                                        color="#DCA037"
                                        fill={n <= Number(review.rating) ? '#DCA037' : 'transparent'}
                                    />
                                ))}
                                <Text className="ml-2 text-[14px] font-semibold text-[#2F416D]">
                                    {review.rating}/5
                                </Text>
                            </View>
                            {!!review.createdAt && (
                                <Text className="text-[11px] text-[#64748B]">
                                    {date(review.createdAt)}
                                </Text>
                            )}
                            {hasReviewReply(review.reply) && (
                                <View className="flex-row items-center gap-1.5">
                                    <MessageCircle size={13} color="#059669" />
                                    <Text className="text-[11px] font-medium text-[#059669]">
                                        Nhà cung cấp đã phản hồi
                                    </Text>
                                </View>
                            )}
                        </Pressable>
                        {renderFocusHighlight('review')}
                    </View>
                )}

                {/* Chỉ hiển thị khiếu nại đã tồn tại. */}
                {done && hasExistingComplaint && (
                    <Pressable
                        accessibilityRole="button"
                        disabled={!existingComplaintId}
                        onPress={() => setComplaintId(Number(existingComplaintId))}
                        className="gap-2 rounded-lg border border-[#CBD9E6] bg-[#F5F8FC] p-3"
                    >
                        <View className="flex-row items-center gap-2">
                            <CircleAlert size={17} color={COLORS.teal} />
                            <Text className="flex-1 text-[13px] font-semibold text-[#2F416D]">
                                Khiếu nại của bạn
                            </Text>
                            {!!existingComplaintId && (
                                <ChevronRight size={16} color={COLORS.teal} />
                            )}
                        </View>
                        <Text className="text-[12px] font-medium text-[#587C8D]">
                            {complaintDescription}
                        </Text>
                        {!!complaint?.createdAt && (
                            <Text className="text-[11px] text-[#64748B]">
                                {date(complaint.createdAt)}
                            </Text>
                        )}
                    </Pressable>
                )}

                {/* Giữ khả năng tải lại khi dữ liệu gặp lỗi. */}
                {done && !!d.errors.review && (
                    <ErrorRow text={d.errors.review} retry={d.refresh} />
                )}
                {done && !!d.errors.reviewEligibility && (
                    <ErrorRow text={d.errors.reviewEligibility} retry={d.refresh} />
                )}
                {done && !!d.errors.complaint && (
                    <ErrorRow text={d.errors.complaint} retry={d.refresh} />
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
                <Text className="text-[14px] font-semibold text-[#2F416D]">
                    Lịch sử cuộc gọi
                </Text>
                <Text className="text-[11px] text-[#64748B]">
                    Đơn #{id}
                </Text>
            </View>

            {/* Thống kê cùng cách tính với Web, dùng dữ liệu đã tải. */}
            <View className="flex-row gap-2">
                <View className="flex-1 gap-1 rounded-xl bg-[#F4F7FC] p-3">
                    <Text className="text-[11px] text-[#64748B]">
                        Tổng cuộc gọi
                    </Text>
                    <Text className="text-[23px] font-bold text-[#2F416D]">
                        {d.ready.calls && !d.errors.calls ? calls.length : '—'}
                    </Text>
                </View>
                <View className={`flex-1 gap-1 rounded-xl p-3 ${missedCalls > 0 ? 'bg-rose-50' : 'bg-[#F4F7FC]'}`}>
                    <Text className={`text-[11px] ${missedCalls > 0 ? 'text-rose-700' : 'text-[#64748B]'}`}>
                        Cuộc gọi nhỡ đến bạn
                    </Text>
                    <Text className={`text-[23px] font-bold ${missedCalls > 0 ? 'text-rose-700' : 'text-[#2F416D]'}`}>
                        {d.ready.calls && !d.errors.calls ? missedCalls : '—'}
                    </Text>
                </View>
            </View>

            {d.errors.calls ? (
                <ErrorRow text={d.errors.calls} retry={d.refresh} />
            ) : !d.ready.calls ? (
                <Small>Đang tải lịch sử cuộc gọi...</Small>
            ) : sortedCalls.length === 0 ? (
                <View className="items-center gap-2 py-8">
                    <Phone size={28} color={COLORS.sky} />
                    <Small>Chưa có cuộc gọi.</Small>
                </View>
            ) : (
                <View className="gap-2">
                    {sortedCalls.map((c, index) => {
                        const outgoing = Number(c.callerId) === Number(user.authId);
                        const incoming = Number(c.receiverId) === Number(user.authId);
                        const status = upper(c.status);
                        const info = CALL_STATUS[status] ?? {
                            label: c.status || 'Không xác định',
                            color: '#64748B',
                            background: '#F8FAFC',
                            border: '#E2E8F0',
                            Icon: Phone,
                        };
                        const DirectionIcon = outgoing ? PhoneOutgoing : incoming ? PhoneIncoming : Phone;
                        const StatusIcon = info.Icon;

                        return (
                            <View
                                key={String(c.callSessionId ?? index)}
                                className="flex-row items-start gap-3 rounded-lg border border-slate-200 bg-white p-3"
                            >
                                <View
                                    className="h-10 w-10 items-center justify-center rounded-full"
                                    style={{ backgroundColor: info.background }}
                                >
                                    <DirectionIcon size={18} color={info.color} />
                                </View>

                                <View className="min-w-0 flex-1 gap-1.5">
                                    <View className="flex-row flex-wrap items-center gap-1.5">
                                        <Text className="text-[13px] font-semibold text-[#2F416D]">
                                            {outgoing ? 'Cuộc gọi đi' : incoming ? 'Cuộc gọi đến' : 'Cuộc gọi'}
                                        </Text>
                                        <View
                                            className="flex-row items-center gap-1 rounded-full border px-2 py-1"
                                            style={{
                                                backgroundColor: info.background,
                                                borderColor: info.border,
                                            }}
                                        >
                                            <StatusIcon size={11} color={info.color} />
                                            <Text className="text-[10px] font-medium" style={{ color: info.color }}>
                                                {info.label}
                                            </Text>
                                        </View>
                                    </View>
                                    <View className="flex-row items-center gap-1.5">
                                        <Clock3 size={12} color={COLORS.secondary} />
                                        <Text className="text-[11px] text-[#64748B]">
                                            {date(c.startedAt ?? c.createdAt)}
                                        </Text>
                                    </View>
                                    <Text className="text-[11px] text-[#64748B]">
                                        Thời lượng: <Text className="font-medium text-[#2F416D]">{formatCallDuration(c.durationSeconds)}</Text>
                                    </Text>
                                </View>
                            </View>
                        );
                    })}
                </View>
            )}
        </Section>
    );


    // ========================================================
    // PAGE: COMPLETION PROOF
    // ========================================================

    const renderProof = () => (
        <View className="gap-2.5">

            {/* Thông tin nghiệm thu */}

            <View className="gap-1.5">
                <DetailLine
                    label="Trạng thái"
                    value={
                        done
                            ? 'Đã nghiệm thu'
                            : s === 'COMPLETION_CONFIRMING'
                                ? 'Chờ xác nhận'
                                : 'Ảnh kết quả dịch vụ'
                    }
                    valueColor={
                        done
                            ? '#36816B'
                            : s === 'COMPLETION_CONFIRMING'
                                ? '#B7791F'
                                : COLORS.text
                    }
                />

                <DetailLine
                    label="Số lượng ảnh"
                    value={`${proof.length} ảnh`}
                />

                {!!b.completedAt && (
                    <DetailLine
                        label="Thời gian hoàn thành"
                        value={date(b.completedAt)}
                    />
                )}
            </View>

            {/* Hình ảnh nghiệm thu */}

            <View className="gap-2 border-t border-slate-100 pt-2.5">
                {proof.length > 0 ? (
                    <View className="flex-row flex-wrap gap-2">
                        {visibleProof.map((path, index) => (
                            <View
                                key={`${path}-${index}`}
                                className="overflow-hidden rounded-md border border-slate-100 bg-slate-50"
                                style={{
                                    width: '31.5%',
                                    aspectRatio: 1,
                                }}
                            >
                                <Photo path={path} />
                            </View>
                        ))}
                    </View>
                ) : (
                    <Small>
                        Chưa có ảnh nghiệm thu.
                    </Small>
                )}

                {/* Mở rộng và thu gọn hình ảnh */}

                {hiddenProofCount > 0 && (
                    <Pressable
                        onPress={() =>
                            setProofExpanded((value) => !value)
                        }
                        accessibilityRole="button"
                        accessibilityState={{
                            expanded: proofExpanded,
                        }}
                        className="flex-row items-center justify-center gap-1 pt-1"
                    >
                        <Text className="text-[11px] font-medium text-[#587C8D]">
                            {proofExpanded
                                ? 'Thu gọn'
                                : `Xem thêm ${hiddenProofCount} ảnh`}
                        </Text>

                        {proofExpanded ? (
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
            </View>

            {s === 'COMPLETION_CONFIRMING' && (
                <Text className="text-[11px] leading-4 text-[#64748B]">
                    Vui lòng kiểm tra kết quả dịch vụ trước
                    khi xác nhận hoàn thành.
                </Text>
            )}
        </View>
    );

    // ========================================================
    // BOTTOM ACTIONS
    // ========================================================

    const renderBottomActions = () => {
        // Trang nghiệm thu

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
                <View className="flex-row items-center gap-2 border-t border-slate-200 bg-white px-3"
                    style={{
                        paddingTop: 12,
                        paddingBottom: Math.max(insets.bottom, 12),
                    }}>
                    {/* Khiếu nại */}

                    {complaintAllowed && (
                        <Pressable
                            disabled={disabled}
                            onPress={openComplaint}
                            accessibilityRole="button"
                            className={`h-12 flex-1 flex-row items-center justify-center gap-2 rounded-lg border border-[#2F416D] bg-white ${disabled
                                ? 'opacity-50'
                                : ''
                                }`}
                        >
                            <CircleAlert
                                size={18}
                                color={COLORS.navy}
                            />

                            <Text className="text-[14px] font-semibold text-[#2F416D]">
                                Khiếu nại
                            </Text>
                        </Pressable>
                    )}

                    {/* Đánh giá */}

                    {reviewAllowed && (
                        <Pressable
                            disabled={disabled}
                            onPress={openReview}
                            accessibilityRole="button"
                            className={`h-12 flex-1 flex-row items-center justify-center gap-2 rounded-lg bg-[#2F416D] ${disabled
                                ? 'opacity-50'
                                : ''
                                }`}
                        >
                            <Star
                                size={18}
                                color={COLORS.white}
                            />

                            <Text className="text-[14px] font-semibold text-white">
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

                <DetailHeader
                    title={PAGE_TITLE[page]}
                    onBack={goBack}
                    onRefresh={d.refresh}
                />

                {/* Nội dung */}

                <ScrollView
                    ref={detailScroll}
                    key={page}
                    className="flex-1"
                    showsVerticalScrollIndicator={false}
                    onContentSizeChange={() => {
                        focusPendingSection();
                        focusReviewCard();
                    }}
                    contentContainerStyle={{
                        paddingBottom: 8,
                    }}
                >
                    {/* Trang chi tiết chính */}

                    {page === 'MAIN' && (
                        <View ref={mainContentRef} collapsable={false}>
                            <View onLayout={(event) => {
                                sectionOffsets.current.progress = event.nativeEvent.layout.y;
                                focusPendingSection();
                            }}>
                                {renderProgress()}
                                {renderFocusHighlight('progress')}
                            </View>

                            {renderCustomer()}

                            {renderService()}

                            {renderPerformer()}

                            {renderOrder()}

                            <View onLayout={(event) => {
                                sectionOffsets.current.payment = event.nativeEvent.layout.y;
                                focusPendingSection();
                            }}>
                                {renderPayment()}
                                {renderFocusHighlight('payment')}
                            </View>

                            <View onLayout={(event) => {
                                sectionOffsets.current.proof = event.nativeEvent.layout.y;
                                focusPendingSection();
                            }}>
                                {renderResults()}
                                {renderFocusHighlight('proof')}
                            </View>
                        </View>
                    )}

                    {/* Trang lịch sử cuộc gọi */}

                    {page === 'CALLS' &&
                        renderCallHistory()}

                    {page === 'WORKER' && renderWorkerProfile()}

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
                    onClose={() => {
                        setPayOpen(false);
                        d.refresh();
                    }}
                    onPaid={() => {
                        setPayOpen(false);
                        d.refresh();
                    }}
                />


                {/* ========================================== */}
                {/* REVIEW MODAL                               */}
                {/* ========================================== */}

                {reviewDetailOpen && review && (
                    <BookingReviewDetailModal
                        key={review.reviewId}
                        data={review}
                        providerName={b.providerName}
                        onClose={() => {
                            setReviewDetailOpen(false);
                            if (highlightedSection === 'review') {
                                highlightTimer.current = setTimeout(clearHighlight, 3000);
                            }
                        }}
                    />
                )}

                {reviewOpen && (
                    <BookingReviewModal
                        booking={b}
                        eligible={reviewAllowed}
                        remainingLabel={reviewRemainingLabel(reviewRemaining)}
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
                    serviceInfo={b}
                    onClose={() =>
                        setComplaintId(null)
                    }
                    onSuccess={d.refresh}
                />
            </View>
        </UserLayout>
    );
}
