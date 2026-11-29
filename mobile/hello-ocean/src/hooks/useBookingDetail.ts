import { useCallback, useEffect, useState } from 'react';
import { AppState } from 'react-native';
import { useAuth } from "./useAuth";
import { useIsFocused } from '@react-navigation/native';
import { loadBookingDetail, type BookingDetail } from '../api/BookingApi';
import { getBookingPaymentEvents } from '../api/CustomerNotificationApi';
import { getBookingRefundDetail } from '../api/RefundApi';
import { getBookingCallHistory } from '../api/CallApi';
import { getPaymentByBookingId, checkProviderLateCancelEligibility } from '../api/BookingApi';
import { getMyReviewByBookingId, getReviewEligibility } from '../api/ReviewApi';
import { getMyComplaints } from '../api/ComplaintApi';
import apiClient, { getAuthHeaders } from '../api/apiClient';
import { message, upper } from '../utils/bookingDetailUtils';
export function useBookingDetail(id: number, full = true) {
    const focused = useIsFocused();
    const { user } = useAuth();
    const customerId = Number(user?.authId);
    const [booking, setBooking] = useState<BookingDetail | null>(null);
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(true);
    const [now, setNow] = useState(Date.now());
    const [version, setVersion] = useState(0);
    const [extras, setExtras] = useState<Record<string, any>>({});
    const [errors, setErrors] = useState<Record<string, string>>({});
    const [ready, setReady] = useState<Record<string, boolean>>({});
    const refresh = useCallback(() => setVersion(v => v + 1), []);
    useEffect(() => { setBooking(null); setExtras({}); setErrors({}); setReady({}); setLoading(true); setError(''); }, [id, customerId]);
    useEffect(() => { if (!focused) return; if (!Number.isSafeInteger(customerId) || customerId <= 0) { setLoading(false); setError("Vui lòng đăng nhập lại."); return; } let active = true, busy = false; const load = async () => { if (!active || busy || AppState.currentState !== 'active')
        return; busy = true; try {
        if (!Number.isSafeInteger(id) || id <= 0)
            throw Error('Mã đơn không hợp lệ.');
        const b = await loadBookingDetail(id);
        if (Number(b.customerId) !== customerId) {
            if (active)
                setBooking(null);
            throw Error('Không có quyền truy cập đơn này.');
        }
        if (active) {
            setBooking(b);
            setError('');
        }
    }
    catch (e) {
        if (active) {
            if ([401,403,404].includes((e as any)?.response?.status)) setBooking(null);
            setError(message(e));
        };
    }
    finally {
        busy = false;
        if (active)
            setLoading(false);
    } }; void load(); const timer = setInterval(load, 5000); const sub = AppState.addEventListener('change', s => { if (s === 'active')
        void load(); }); const clock = setInterval(() => { if (AppState.currentState === 'active')
        setNow(Date.now()); }, 1000); return () => { active = false; clearInterval(timer); clearInterval(clock); sub.remove(); }; }, [id, customerId, focused, version]);
    const status = upper(booking?.status);
    const method = upper(booking?.paymentMethod);
    const staff = booking?.staffUserId;
    const paymentStatus = upper(booking?.paymentStatus);
    useEffect(() => {
        if (!focused || !booking || Number(booking.bookingId) !== id || Number(booking.customerId) !== customerId)
            return;
        let active = true;
        const running = new Set<string>();
        const ctrl = new AbortController();
        const run = async (key: string, fn: () => Promise<any>) => { if (!active || running.has(key) || AppState.currentState !== 'active')
            return; running.add(key); try {
            const value = await fn();
            if (active) {
                setExtras(prev => ({ ...prev, [key]: value }));
                setErrors(prev => ({ ...prev, [key]: '' }));
                setReady(prev => ({ ...prev, [key]: true }));
            }
        }
        catch (e) {
            if (active) {
                setErrors(prev => ({ ...prev, [key]: message(e) }));
                setReady(prev => ({ ...prev, [key]: false }));
            }
        }
        finally {
            running.delete(key);
        } };
        const events = () => run('events', () => getBookingPaymentEvents(id, ctrl.signal));
        const payment = () => method === 'SEPAY' && run('payment', () => getPaymentByBookingId(id));
        const refund = () => method === 'SEPAY' && run('refund', () => getBookingRefundDetail(id));
        const calls = () => full && run('calls', () => getBookingCallHistory(id));
        const late = () => full && !['COMPLETED', 'CANCELLED', 'REJECTED', 'BOOM'].includes(status) && run('late', () => checkProviderLateCancelEligibility(id));
        const secondary = () => { void events(); if (full) {
            void refund();
            void calls();
            void late();
            if (status === 'COMPLETED') {
                void run('reviewEligibility', () => getReviewEligibility(id));
                void run('review', async () => { const review = await getMyReviewByBookingId(id); if (review && (Number(review.userId) !== customerId || Number(review.bookingId) !== id)) throw Error('Dữ liệu đánh giá không thuộc tài khoản hiện tại.'); return review; });
                void run('complaint', async () => { const r = await getMyComplaints(); const rows = Array.isArray(r.data) ? r.data : r.data?.content; if (!Array.isArray(rows))
                    throw Error('Dữ liệu khiếu nại không hợp lệ.'); return rows.find((x: any) => Number(x.bookingId) === id) ?? null; });
            }
        } };
        void secondary();
        if (full) {
            void payment();
            if (staff)
                void run('staff', async () => { const r = await apiClient.get(`/api/users/internal/${staff}`, { headers: await getAuthHeaders() }); return r.data; });
        }
        const a = setInterval(secondary, 15000), b = setInterval(() => { if (full)
            void payment(); }, 4000);
        const sub = AppState.addEventListener('change', s => { if (s === 'active') {
            void secondary();
            if (full)
                void payment();
        } });
        return () => { active = false; ctrl.abort(); clearInterval(a); clearInterval(b); sub.remove(); };
    }, [id, customerId, focused, full, status, method, staff, paymentStatus, version, booking?.bookingId]);
    return { booking: Number(booking?.bookingId) === id && Number(booking?.customerId) === customerId ? booking : null, error, loading, now, extras, errors, ready, refresh, focused };
}
