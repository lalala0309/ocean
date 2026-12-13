import { useCallback, useEffect, useState } from 'react';
import { AppState } from 'react-native';
import { useIsFocused } from '@react-navigation/native';
import { useAuth } from './useAuth';
import {
    loadBookingDetail,
    getPaymentByBookingId,
    checkProviderLateCancelEligibility,
} from '../api/BookingApi';
import {
    getBookingPaymentEvents,
    getNotificationMetadata,
} from '../api/CustomerNotificationApi';
import { getBookingRefundDetail } from '../api/RefundApi';
import { getBookingCallHistory } from '../api/CallApi';
import { getMyReviewByBookingId, getReviewEligibility } from '../api/ReviewApi';
import { getMyComplaints } from '../api/ComplaintApi';
import apiClient, { getAuthHeaders } from '../api/apiClient';
import { closed, message, upper } from '../utils/bookingDetailUtils';
import { getPerformerId, type DetailDisplayBooking } from '../utils/bookingDetailDisplay';

const unwrap = (value: any) => value?.data ?? value;

function rowsOf(value: any): any[] | null {
    return Array.isArray(value)
        ? value
        : Array.isArray(value?.content) ? value.content : null;
}

// Web cũng lấy hồ sơ, đánh giá và đơn của nhân viên từ các API hiện có.
// Không suy ra số đơn hoàn thành từ một trang dữ liệu chưa đầy đủ.
async function loadPerformer(id: number, individual: boolean, signal: AbortSignal) {
    const headers = await getAuthHeaders();
    const [profileResult, reviewResult, bookingResult] = await Promise.allSettled([
        apiClient.get(`/api/users/internal/${id}`, { headers, signal }),
        individual ? Promise.resolve(null) : apiClient.get(`/api/reviews/staff/${id}`, { headers, signal }),
        individual ? Promise.resolve(null) : apiClient.get(`/api/bookings/staff/${id}`, { headers, signal }),
    ]);

    const profile = profileResult.status === 'fulfilled'
        ? unwrap(profileResult.value?.data) ?? {}
        : {};

    let rating: number | null = null;
    let reviewCount: number | null = null;
    let completedBookings: number | null = null;

    if (!individual && reviewResult.status === 'fulfilled') {
        const data = unwrap(reviewResult.value?.data);
        const rows = rowsOf(data);

        if (rows) {
            const count = Number(data?.totalElements ?? rows.length);
            const ratings = rows
                .filter(row => row?.rating != null && row.rating !== '')
                .map(row => Number(row.rating))
                .filter(value => Number.isFinite(value) && value >= 1 && value <= 5);

            if (Number.isSafeInteger(count) && count >= 0) reviewCount = count;

            if (count === rows.length && ratings.length === rows.length && ratings.length > 0) {
                rating = ratings.reduce((sum, value) => sum + value, 0) / ratings.length;
            }
        }

        const average = data?.ratingAvg ?? data?.averageRating;
        const count = data?.ratingCount ?? data?.reviewCount;
        if (average != null && Number.isFinite(Number(average))) rating = Number(average);
        if (count != null && Number.isSafeInteger(Number(count)) && Number(count) >= 0) reviewCount = Number(count);
    }

    if (!individual && bookingResult.status === 'fulfilled') {
        const data = unwrap(bookingResult.value?.data);
        const rows = rowsOf(data);

        if (rows && Number(data?.totalElements ?? rows.length) === rows.length) {
            completedBookings = rows.filter(row => upper(row?.status) === 'COMPLETED').length;
        }
    }

    if (profileResult.status === 'rejected' && (individual || (
        reviewResult.status === 'rejected' && bookingResult.status === 'rejected'
    ))) {
        throw profileResult.reason;
    }

    return {
        ...profile,
        performerId: id,
        rating,
        reviewCount,
        completedBookings,
    };
}

export function useBookingDetail(
    id: number,
    full = true,
    includePerformer = full,
) {
    const focused = useIsFocused();
    const { user, accessToken } = useAuth();
    const customerId = Number(user?.authId);

    const [booking, setBooking] = useState<DetailDisplayBooking | null>(null);
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(true);
    const [now, setNow] = useState(Date.now());
    const [version, setVersion] = useState(0);
    const [extras, setExtras] = useState<Record<string, any>>({});
    const [errors, setErrors] = useState<Record<string, string>>({});
    const [ready, setReady] = useState<Record<string, boolean>>({});
    const refresh = useCallback(() => setVersion(value => value + 1), []);

    useEffect(() => {
        setBooking(null);
        setExtras({});
        setErrors({});
        setReady({});
        setLoading(true);
        setError('');
    }, [id, customerId, accessToken]);

    const valid = Number.isSafeInteger(id) && id > 0 &&
        Number.isSafeInteger(customerId) && customerId > 0 && Boolean(accessToken);

    useEffect(() => {
        if (!focused) return;
        if (!valid) {
            setLoading(false);
            setError('Mã đơn hoặc phiên đăng nhập không hợp lệ.');
            return;
        }

        let active = true;
        let busy = false;

        const load = async () => {
            if (!active || busy || AppState.currentState !== 'active') return;
            busy = true;

            try {
                const value = await loadBookingDetail(id);

                if (Number(value.customerId) !== customerId) {
                    if (active) setBooking(null);
                    throw new Error('Không có quyền truy cập đơn này.');
                }

                if (active) {
                    setBooking(value);
                    setError('');
                }
            } catch (e) {
                if (active) {
                    if ([401, 403, 404].includes((e as any)?.response?.status)) setBooking(null);
                    setError(message(e));
                }
            } finally {
                busy = false;
                if (active) setLoading(false);
            }
        };

        void load();
        setNow(Date.now());
        const timer = setInterval(load, 5000);
        const clock = setInterval(() => {
            if (AppState.currentState === 'active') setNow(Date.now());
        }, 1000);
        const sub = AppState.addEventListener('change', state => {
            if (state === 'active') {
                setNow(Date.now());
                void load();
            }
        });

        return () => {
            active = false;
            clearInterval(timer);
            clearInterval(clock);
            sub.remove();
        };
    }, [id, customerId, accessToken, focused, valid, version]);

    const currentBooking = valid && Number(booking?.bookingId) === id &&
        Number(booking?.customerId) === customerId ? booking : null;
    const status = upper(currentBooking?.status);
    const method = upper(currentBooking?.paymentMethod);
    const paymentStatus = upper(currentBooking?.paymentStatus);
    const performerId = getPerformerId(currentBooking);
    const individual = upper(currentBooking?.providerType) === 'INDIVIDUAL';

    useEffect(() => {
        if (!focused || !currentBooking) return;

        let active = true;
        const running = new Set<string>();
        const ctrl = new AbortController();

        const run = async (key: string, fn: () => Promise<any>) => {
            if (!active || running.has(key) || AppState.currentState !== 'active') return;
            running.add(key);

            try {
                const value = await fn();

                if (active) {
                    setExtras(prev => ({ ...prev, [key]: value }));
                    setErrors(prev => ({ ...prev, [key]: '' }));
                    setReady(prev => ({ ...prev, [key]: true }));
                }
            } catch (e) {
                if (active) {
                    setErrors(prev => ({ ...prev, [key]: message(e) }));
                    setReady(prev => ({ ...prev, [key]: false }));
                }
            } finally {
                running.delete(key);
            }
        };

        const events = () => run('events', async () => {
            const rows = await getBookingPaymentEvents(id, ctrl.signal);
            return rows.map(row => ({ ...row, metadata: getNotificationMetadata(row) }));
        });

        const payment = () => method === 'SEPAY' && full &&
            run('payment', () => getPaymentByBookingId(id));

        const secondary = () => {
            void events();
            if (!full) return;

            if (method === 'SEPAY') void run('refund', () => getBookingRefundDetail(id));
            void run('calls', () => getBookingCallHistory(id));
            if (!closed(status)) void run('late', () => checkProviderLateCancelEligibility(id));

            if (status === 'COMPLETED') {
                void run('reviewEligibility', async () => ({
                    ...await getReviewEligibility(id, ctrl.signal),
                    receivedAt: Date.now(),
                }));
                void run('review', async () => {
                    const review = await getMyReviewByBookingId(id, ctrl.signal);
                    if (review && (
                        Number(review.userId ?? review.customerId) !== customerId ||
                        Number(review.bookingId) !== id
                    )) throw new Error('Dữ liệu đánh giá không thuộc tài khoản hiện tại.');
                    return review;
                });
                void run('complaint', async () => {
                    const response = await getMyComplaints();
                    const rows = rowsOf(unwrap(response.data));
                    if (!rows) throw new Error('Dữ liệu khiếu nại không hợp lệ.');
                    return rows.find(row => Number(row.bookingId) === id) ?? null;
                });
            }
        };

        void secondary();
        void payment();

        // Giữ polling hiện có cho đơn đang hoạt động; giảm tần suất đọc
        // giao dịch đã kết thúc, vẫn có thể cập nhật hoàn tiền/phản hồi.
        const secondaryTimer = setInterval(secondary, 15000);
        const paymentTimer = setInterval(payment, closed(status) ? 15000 : 4000);
        const sub = AppState.addEventListener('change', state => {
            if (state === 'active') {
                void secondary();
                void payment();
            }
        });

        return () => {
            active = false;
            ctrl.abort();
            clearInterval(secondaryTimer);
            clearInterval(paymentTimer);
            sub.remove();
        };
    }, [id, customerId, accessToken, focused, full, status, method, paymentStatus, version, currentBooking?.bookingId]);

    // Hồ sơ và thống kê không tải lại mỗi 4–5 giây.
    // Cập nhật khi đổi người thực hiện, trạng thái hoặc làm mới thủ công.
    useEffect(() => {
        if (!focused || !includePerformer || !performerId || !currentBooking) return;

        let active = true;
        const ctrl = new AbortController();
        let running = false;

        const load = async () => {
            if (!active || running || AppState.currentState !== 'active') return;
            running = true;

            try {
                const profile = await loadPerformer(performerId, individual, ctrl.signal);
                if (active) {
                    setExtras(prev => ({ ...prev, staff: profile }));
                    setErrors(prev => ({ ...prev, staff: '' }));
                    setReady(prev => ({ ...prev, staff: true }));
                }
            } catch (e) {
                if (active) {
                    setErrors(prev => ({ ...prev, staff: message(e) }));
                    setReady(prev => ({ ...prev, staff: false }));
                }
            } finally {
                running = false;
            }
        };

        void load();
        const sub = AppState.addEventListener('change', state => {
            if (state === 'active') void load();
        });

        return () => {
            active = false;
            ctrl.abort();
            sub.remove();
        };
    }, [id, customerId, accessToken, focused, includePerformer, performerId, individual, status, version, currentBooking?.bookingId]);

    const staffMatches = performerId !== null && Number(extras.staff?.performerId) === performerId;

    return {
        booking: currentBooking,
        error,
        loading,
        now,
        extras: { ...extras, staff: staffMatches ? extras.staff : null },
        errors,
        ready,
        refresh,
        focused,
    };
}
