import {
    parseApiTimestamp,
} from "../utils/dateTime";

import type { Client } from '@stomp/stompjs';
import {
    setAudioModeAsync,
    useAudioPlayer,
    useAudioPlayerStatus,
} from 'expo-audio';
import React, { createContext, useContext, useEffect, useRef, useState } from 'react';
import { AppState, Vibration } from 'react-native';
import {
    getBookingCallAccess,
    loadBookingDetail,
} from '../api/BookingApi';
import { createCallSession, getCallSession, getMyActiveCall, type CallSession } from '../api/CallApi';
import CallPanel from '../components/call/CallPanel';
import WebRtcEngine, { type WebRtcEngineRef } from '../components/call/WebRtcEngine';
import { useAuth } from '../hooks/useAuth';
import {
    createCallSocket,
    getCallSocketSessionId,
    publishCall,
    type CallSignal,
} from '../socket/CallSocket';
const TERMINAL = new Set(['REJECTED', 'MISSED', 'CANCELLED', 'ENDED', 'COMPLETED']);
const statusOf = (call?: CallSession | null) => String(call?.status || '').toUpperCase();
type CallContextValue = {
    current: CallSession | null;
    connected: boolean;
    busy: boolean;
    startCall: (bookingId: number) => Promise<void>;
};
const Context = createContext<CallContextValue | null>(null);
export const useCall = () => useContext(Context);
export function CallProvider({ children }: {
    children: React.ReactNode;
}) {
    const { user, accessToken } = useAuth();
    const userId = Number(user?.authId);
    const [current, setCurrent] = useState<CallSession | null>(null);
    const [connected, setConnected] = useState(false);
    const [busy, setBusy] = useState(false);
    const [muted, setMuted] = useState(false);
    const [micPrompt, setMicPrompt] = useState(false);
    const [speaker, setSpeaker] = useState(false);
    const [speakerBusy, setSpeakerBusy] = useState(false);
    const speakerLock = useRef(false);
    const speakerInitialized = useRef(false);
    const audioModeTouched = useRef(false);
    const audioRouteQueue = useRef<Promise<void>>(Promise.resolve());
    const audioRouteGeneration = useRef(0);
    const engine = useRef<WebRtcEngineRef>(null);
    const engineReadyRef = useRef(false);
    const connectionRef = useRef('IDLE');
    const [connection, setConnection] = useState('IDLE');
    const [error, setError] = useState('');
    const [remote, setRemote] = useState<any>(null);
    const [finished, setFinished] = useState('');
    const socket = useRef<Client | null>(null);
    const session = useRef<CallSession | null>(null);
    const pendingSignals = useRef<CallSignal[]>([]);
    const accountGeneration = useRef(0);
    const eventGeneration = useRef(0);
    const actionLock = useRef(false);
    const offerStarted = useRef(false);
    const ended = useRef(new Set<number>());
    const queue = useRef<Promise<void>>(Promise.resolve());
    const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
    const ackTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
    const incomingPlayer = useAudioPlayer(require('../../assets/sounds/incoming-call.mp3'));
    const outgoingPlayer = useAudioPlayer(require('../../assets/sounds/call-waiting.mp3'));
    const ringingKey = useRef('');
    const ringVersion = useRef(0);
    const incomingStatus = useAudioPlayerStatus(incomingPlayer);
    const outgoingStatus = useAudioPlayerStatus(outgoingPlayer);

    useEffect(() => {
        console.log('[CALL AUDIO STATUS]', {
            incoming: {
                loaded: incomingStatus.isLoaded,
                playing: incomingStatus.playing,
                duration: incomingStatus.duration,
            },
            outgoing: {
                loaded: outgoingStatus.isLoaded,
                playing: outgoingStatus.playing,
                duration: outgoingStatus.duration,
            },
        });
    }, [
        incomingStatus.isLoaded,
        incomingStatus.playing,
        outgoingStatus.isLoaded,
        outgoingStatus.playing,
    ]);

    function stopSounds() {
        ringingKey.current = '';
        ringVersion.current++;
        Vibration.cancel();
        for (const player of [incomingPlayer, outgoingPlayer]) {
            try { player.pause(); } catch (e) { console.warn('[CALL RING STOP]', e); }
        }
    }

    async function startSounds(call: CallSession) {
        const incoming = Number(call.receiverId) === userId;
        const id = Number(call.callSessionId);
        const key = `${id}:${incoming}`;

        const player = incoming
            ? incomingPlayer
            : outgoingPlayer;

        const loaded = incoming
            ? incomingStatus.isLoaded
            : outgoingStatus.isLoaded;

        console.log('[CALL RING CHECK]', {
            id,
            incoming,
            loaded,
            locked: actionLock.current,
            status: statusOf(session.current),
        });

        if (!loaded || actionLock.current) return;

        if (ringingKey.current === key) return;

        stopSounds();

        ringingKey.current = key;

        const version = ringVersion.current;

        const isStillRinging = () =>
            version === ringVersion.current &&
            ringingKey.current === key &&
            Number(session.current?.callSessionId) === id &&
            statusOf(session.current) === 'RINGING' &&
            !actionLock.current;

        try {
            // Đồng bộ với hàng đợi điều khiển audio session.
            audioRouteQueue.current = audioRouteQueue.current
                .catch(() => { })
                .then(async () => {
                    if (!isStillRinging()) return;

                    audioModeTouched.current = true;

                    await setAudioModeAsync({
                        playsInSilentMode: true,
                        allowsRecording: false,
                        shouldRouteThroughEarpiece: false,
                    });
                });

            await audioRouteQueue.current;

            if (!isStillRinging()) return;

            player.loop = true;
            player.muted = false;
            player.volume = incoming ? 0.85 : 0.8;

            await player.seekTo(0);

            if (!isStillRinging()) return;

            player.play();

            console.log('[CALL RING PLAY]', {
                id,
                type: incoming ? 'INCOMING' : 'OUTGOING',
                volume: player.volume,
            });

            if (incoming) {
                Vibration.vibrate([0, 500, 1000], true);
            }
        } catch (e) {
            if (ringVersion.current === version) {
                stopSounds();
            }

            console.warn('[CALL RING ERROR]', e);
        }
    }

    const isIncomingRinging =
        Number(current?.receiverId) === userId;

    const ringtoneLoaded = isIncomingRinging
        ? incomingStatus.isLoaded
        : outgoingStatus.isLoaded;

    useEffect(() => {
        if (
            !current ||
            statusOf(current) !== 'RINGING' ||
            busy
        ) {
            stopSounds();
            return;
        }

        if (!ringtoneLoaded) {
            console.log('[CALL RING] Đang tải âm thanh...');
            return;
        }

        void startSounds(current);

        return () => {
            stopSounds();
        };
    }, [
        current?.callSessionId,
        current?.status,
        busy,
        userId,
        isIncomingRinging,
        ringtoneLoaded,
    ]);

    function releaseMedia() {
        stopSounds();
        void engine.current?.run('reset', 0).catch(() => { });
        engineReadyRef.current = false;
        offerStarted.current = false;
        connectionRef.current = 'IDLE';
        setMuted(false);
        setMicPrompt(false);
        audioRouteGeneration.current++;
        speakerLock.current = false;
        speakerInitialized.current = false;
        setSpeaker(false);
        setSpeakerBusy(false);
        if (audioModeTouched.current) {
            audioModeTouched.current = false;
            // Serialize cleanup after any outstanding route request.
            audioRouteQueue.current = audioRouteQueue.current.catch(() => { }).then(async () => {
                await setAudioModeAsync({ allowsRecording: false, shouldRouteThroughEarpiece: false });
            }).catch(e => console.warn('[Ocean AUDIO RESET]', e));
        }
        setConnection('IDLE');
    }
    async function runEngine(command: Parameters<WebRtcEngineRef['run']>[0], id: number, payload?: unknown) {
        for (let attempt = 0; attempt < 80 && !engineReadyRef.current; attempt++) {
            if (id && Number(session.current?.callSessionId) !== Number(id)) throw new Error('Phiên gọi đã thay đổi.');
            await new Promise<void>(resolve => setTimeout(resolve, 250));
        }
        if (!engine.current || !engineReadyRef.current) {
            throw new Error('WebRTC WebView chưa sẵn sàng.');
        }
        if (id && Number(session.current?.callSessionId) !== Number(id)) {
            throw new Error('Phiên gọi đã thay đổi.');
        }
        console.log('[Ocean RTC COMMAND]', command, id);
        await engine.current.run(command, id, payload);
    }
    function unlockAction() {
        if (ackTimer.current)
            clearTimeout(ackTimer.current);
        ackTimer.current = null;
        actionLock.current = false;
        setBusy(false);
    }
    function finish(call: CallSession, show = true) {
        ended.current.add(Number(call.callSessionId));
        if (!session.current || Number(session.current.callSessionId) !== Number(call.callSessionId))
            return;
        releaseMedia();
        pendingSignals.current = [];
        queue.current = Promise.resolve();
        session.current = null;
        setCurrent(null);
        setRemote(null);
        setError('');
        unlockAction();
        if (!show)
            return;
        const labels: Record<string, string> = { REJECTED: 'Cuộc gọi đã bị từ chối', MISSED: 'Cuộc gọi nhỡ', CANCELLED: 'Cuộc gọi đã hủy', ENDED: 'Cuộc gọi đã kết thúc', COMPLETED: 'Cuộc gọi đã kết thúc' };
        setFinished(labels[statusOf(call)] || 'Cuộc gọi đã đóng');
        if (toastTimer.current)
            clearTimeout(toastTimer.current);
        toastTimer.current = setTimeout(() => setFinished(''), 2000);
    }

    // Lấy thông tin đối phương dựa trên đơn dịch vụ và quyền gọi.
    async function loadRemoteUser(
        call: CallSession,
        otherId: number,
    ) {
        const bookingId = Number(call.bookingId);

        const [booking, access] = await Promise.all([
            loadBookingDetail(bookingId),
            getBookingCallAccess(bookingId),
        ]);

        if (
            access.participant !== true ||
            Number(access.bookingId) !== bookingId
        ) {
            return null;
        }

        // Đối phương là khách hàng.
        if (
            Number(booking.customerId) === otherId &&
            Number(access.customerId) === otherId
        ) {
            return {
                fullName: booking.customerName,
                avatarUrl: null,
            };
        }

        // Kiểm tra đúng tài khoản người thực hiện.
        if (Number(access.executorId) !== otherId) {
            return null;
        }

        // Đối phương là nhân viên.
        if (
            access.executorType === 'STAFF' &&
            Number(booking.staffUserId) === otherId
        ) {
            return {
                fullName: booking.staffName,
                avatarUrl: booking.staffAvatar ?? null,
            };
        }

        // Đối phương là nhà cung cấp cá nhân.
        if (
            access.executorType === 'PROVIDER' &&
            String(booking.providerType).toUpperCase() === 'INDIVIDUAL'
        ) {
            return {
                fullName:
                    booking.ownerName ||
                    booking.providerOwnerName ||
                    booking.providerName,

                avatarUrl:
                    booking.ownerAvatar ||
                    booking.providerOwnerAvatar ||
                    booking.providerAvatar ||
                    booking.providerAvatarUrl ||
                    null,
            };
        }

        return null;
    }

    // Cập nhật phiên gọi và thông tin đối phương.
    function update(call: CallSession) {
        const previousId = session.current?.callSessionId;

        session.current = call;

        setCurrent(call);
        setFinished('');

        // Không tải lại thông tin khi vẫn là cùng một cuộc gọi.
        if (previousId === call.callSessionId) {
            return;
        }

        setRemote(null);

        const otherId =
            Number(call.callerId) === userId
                ? Number(call.receiverId)
                : Number(call.callerId);

        const key = accountGeneration.current;

        if (!Number.isSafeInteger(otherId) || otherId <= 0) {
            return;
        }

        // Kiểm tra phiên gọi trước khi cập nhật giao diện.
        const isCurrentCall = () =>
            accountGeneration.current === key &&
            session.current?.callSessionId === call.callSessionId;

        void (async () => {
            try {
                const remoteUser = await loadRemoteUser(
                    call,
                    otherId,
                );

                if (isCurrentCall() && remoteUser) {
                    setRemote(remoteUser);

                    console.log(
                        '[CALL REMOTE USER]',
                        {
                            userId: otherId,
                            fullName: remoteUser.fullName,
                        },
                    );
                }
            } catch (error) {
                if (isCurrentCall()) {
                    console.warn(
                        '[CALL REMOTE USER ERROR]',
                        error,
                    );
                }
            }
        })();
    }

    function sendSignal(id: number, signalType: CallSignal['signalType'], payload: any) {
        publishCall(socket.current, 'signal', { callSessionId: id, signalType, payload });
    }

    async function makeOffer(call: CallSession) {
        if (offerStarted.current || session.current?.callSessionId !== call.callSessionId || statusOf(session.current) !== 'ACCEPTED')
            return;
        offerStarted.current = true;
        try {
            // Xác minh trạng thái đã commit trước khi gửi signaling.
            // Xác nhận trạng thái qua REST trước khi gửi signaling.
            let accepted = false;
            for (let attempt = 0; attempt < 4; attempt++) {
                const fresh = await getCallSession(call.callSessionId);
                if (session.current?.callSessionId !== call.callSessionId)
                    return;
                if (TERMINAL.has(statusOf(fresh))) {
                    finish(fresh);
                    return;
                }
                if (statusOf(fresh) === 'ACCEPTED') {
                    accepted = true;
                    break;
                }
                await new Promise<void>(resolve => setTimeout(resolve, 250));
            }
            if (!accepted)
                throw new Error('Chưa xác minh được trạng thái cuộc gọi.');
            await runEngine('offer', call.callSessionId);
        }
        catch (e) {
            offerStarted.current = false;
            throw e;
        }
    }
    async function handleSignal(signal: CallSignal) {
        const call = session.current;
        if (!call) {
            const id = Number(signal.callSessionId);
            if (Number.isSafeInteger(id) && id > 0 && !ended.current.has(id) && pendingSignals.current.length < 256) {
                pendingSignals.current.push(signal);
            }
            return;
        }
        if (Number(signal.callSessionId) !== Number(call.callSessionId))
            return;
        if (signal.senderId != null && Number(signal.senderId) !== (Number(call.callerId) === userId ? Number(call.receiverId) : Number(call.callerId)))
            return;
        if (statusOf(call) === 'RINGING') {
            if (pendingSignals.current.length < 256)
                pendingSignals.current.push(signal);
            return;
        }
        if (statusOf(call) !== 'ACCEPTED')
            return;
        if (signal.signalType === 'OFFER' && Number(call.receiverId) !== userId) return;
        if (signal.signalType === 'ANSWER' && Number(call.callerId) !== userId) return;
        console.log('[Ocean RTC PROCESS SIGNAL]', signal.signalType, call.callSessionId);
        await runEngine('signal', call.callSessionId, signal);
    }
    function enqueue(work: () => Promise<void> | void) {
        const account = accountGeneration.current;
        const queuedId = session.current?.callSessionId;
        queue.current = queue.current.catch(() => { }).then(async () => {
            if (account === accountGeneration.current && (!queuedId || session.current?.callSessionId === queuedId))
                await work();
        }).catch(e => {
            if (account === accountGeneration.current && session.current && (!queuedId || session.current.callSessionId === queuedId)) {
                console.warn('[Ocean RTC QUEUE ERROR]', e?.message);
                setError(e?.message || 'Không thể thiết lập âm thanh.');
            }
        });
    }
    function applyCall(call: CallSession, restored = false) {
        if (!call?.callSessionId || (Number(call.callerId) !== userId && Number(call.receiverId) !== userId))
            return;
        const next = statusOf(call);
        if (TERMINAL.has(next)) {
            finish(call);
            return;
        }
        if (!['RINGING', 'ACCEPTED'].includes(next) || ended.current.has(Number(call.callSessionId)))
            return;
        const previous = session.current;
        if (previous && Number(previous.callSessionId) !== Number(call.callSessionId))
            return;
        if (statusOf(previous) === 'ACCEPTED' && next === 'RINGING')
            return;
        update(call);
        if (next === 'RINGING') {
            return;
        }
        if (statusOf(previous) !== "ACCEPTED") {
            stopSounds();
            unlockAction();
            console.log('[CALL ACCEPTED]', call.callSessionId);
            if (Number(call.receiverId) === userId) {
                connectionRef.current = 'PREPARING';
                setConnection('PREPARING');
                enqueue(async () => {
                    if (Number(session.current?.callSessionId) !== Number(call.callSessionId)) return;
                    await runEngine('prepare', call.callSessionId);
                });
            }
            const pending = pendingSignals.current;
            pendingSignals.current = [];
            for (const signal of pending)
                enqueue(() => handleSignal(signal));
        }
        if (statusOf(previous) !== 'ACCEPTED' || restored) {
            if (restored && connectionRef.current === 'CONNECTED')
                return;
            if (restored && Number(call.callerId) === userId && connectionRef.current !== 'IDLE')
                return;
            if (Number(call.callerId) === userId)
                enqueue(async () => {
                    await new Promise<void>(resolve => setTimeout(resolve, 300));
                    await makeOffer(call);
                });
            else if (restored && connectionRef.current === 'IDLE')
                setError('Chưa thể khôi phục âm thanh. Nếu không kết nối lại được, hãy kết thúc và gọi lại.');
        }
    }
    async function reconcile(restored = false) {
        const generation = accountGeneration.current;
        const revision = eventGeneration.current;
        const socketSessionId = getCallSocketSessionId(socket.current);

        if (!socketSessionId) {
            return;
        }

        const isCurrent = () =>
            generation === accountGeneration.current &&
            revision === eventGeneration.current &&
            socketSessionId === getCallSocketSessionId(socket.current);

        try {
            const call = await getMyActiveCall(socketSessionId);

            if (!isCurrent()) {
                return;
            }

            if (call) {
                applyCall(call, restored);
            } else if (session.current) {
                // HTTP 204: this socket is no longer entitled to this call.
                // Never restore ACCEPTED from the account-level detail API.
                finish(session.current, false);
            }
        } catch (e: any) {
            if (isCurrent()) {
                setError(
                    e?.response?.data?.message ||
                    e?.message ||
                    'Không thể khôi phục cuộc gọi.'
                );
            }
        }
    }
    useEffect(() => {
        accountGeneration.current++;
        const generation = accountGeneration.current;
        ended.current.clear();
        pendingSignals.current = [];
        eventGeneration.current = 0;
        queue.current = Promise.resolve();
        session.current = null;
        setCurrent(null);
        setRemote(null);
        setError('');
        setFinished('');
        setConnected(false);
        if (!accessToken || !Number.isSafeInteger(userId) || userId <= 0)
            return;
        let client: Client;
        try {
            client = createCallSocket(accessToken, {
                onConnected: () => {
                    if (generation !== accountGeneration.current) {
                        return;
                    }

                    setConnected(true);
                    setError('');

                    unlockAction();

                    console.log('[CALL WS] Connected', userId);

                    void reconcile(true);
                },
                onDisconnected: () => {
                    if (generation !== accountGeneration.current) {
                        return;
                    }

                    setConnected(false);

                    unlockAction();

                    console.log('[CALL WS] Disconnected');

                    eventGeneration.current++;
                    releaseMedia();
                    pendingSignals.current = [];
                    queue.current = Promise.resolve();
                    session.current = null;
                    setCurrent(null);
                    setRemote(null);
                },
                onError: text => {
                    if (generation === accountGeneration.current) {
                        setError(text);
                        unlockAction();
                    }
                    console.log("[CALL WS] Error:", text);
                },
                onEvent: event => {
                    if (generation !== accountGeneration.current || !event?.call)
                        return;
                    eventGeneration.current++;

                    if (event.eventType === 'CALL_ANSWERED_ELSEWHERE') {
                        const id = Number(event.call.callSessionId);
                        ended.current.add(id);
                        pendingSignals.current = pendingSignals.current.filter(
                            signal => Number(signal.callSessionId) !== id
                        );
                        finish(event.call, false);
                        return;
                    }

                    applyCall(event.call);
                    console.log("[CALL WS] Event:", event);
                },
                onSignal: signal => {
                    if (generation !== accountGeneration.current) return;
                    console.log('[Ocean RTC INCOMING]', signal.signalType, signal.callSessionId);
                    enqueue(() => handleSignal(signal));
                },
            });
            socket.current = client;
            client.activate();
        }
        catch (e: any) {
            setError(e.message);
            return;
        }
        const sub = AppState.addEventListener('change', value => {
            if (value === 'active' && getCallSocketSessionId(client))
                void reconcile(false);
        });
        const interval = setInterval(() => {
            if (AppState.currentState === "active" && getCallSocketSessionId(client)) {
                void reconcile(false);
            }
        }, 3000);
        return () => {
            accountGeneration.current++;
            eventGeneration.current++;
            sub.remove();
            clearInterval(interval);
            if (toastTimer.current)
                clearTimeout(toastTimer.current);
            // Disconnect handles only the bound caller/receiver on the server.
            // Do not reject a ringing call when an unused device closes.
            session.current = null;
            socket.current = null;
            releaseMedia();
            unlockAction();
            void client.deactivate();
        };
    }, [userId, accessToken]);
    async function startCall(bookingId: number) {
        if (actionLock.current || session.current)
            throw new Error('Bạn đang có cuộc gọi khác.');
        const socketSessionId = getCallSocketSessionId(socket.current);
        if (!socketSessionId)
            throw new Error('Kết nối cuộc gọi chưa sẵn sàng.');
        const account = accountGeneration.current;
        actionLock.current = true;
        setBusy(true);
        setError('');
        try {
            const access = await getBookingCallAccess(bookingId);
            if (access?.participant !== true || access?.canCreateCall !== true)
                throw new Error('Không đủ quyền gọi trong đơn này.');
            if (account !== accountGeneration.current || session.current ||
                socketSessionId !== getCallSocketSessionId(socket.current))
                throw new Error('Phiên gọi đã thay đổi.');
            const call = await createCallSession(bookingId, 'AUDIO', socketSessionId);
            if (account === accountGeneration.current &&
                socketSessionId === getCallSocketSessionId(socket.current))
                applyCall(call);
        }
        finally {
            if (account === accountGeneration.current)
                unlockAction();
        }
    }
    async function action(kind: 'accept' | 'reject' | 'cancel' | 'end') {
        const call = session.current;
        console.log('[CALL ACTION CLICK]', {
            action: kind,
            connected: socket.current?.connected,
            locked: actionLock.current,
            callSessionId: session.current?.callSessionId,
            status: session.current?.status
        });
        if (!call || actionLock.current)
            return false;
        const state = statusOf(call);
        const caller = Number(call.callerId) === userId;
        if (kind === 'end' ? state !== 'ACCEPTED' : state !== 'RINGING' || (kind === 'cancel' ? !caller : caller))
            return false;
        if (kind === 'accept' && call.ringExpiresAt && parseApiTimestamp(call.ringExpiresAt) <= Date.now()) {
            setError('Cuộc gọi đã hết thời gian chờ.');
            void reconcile(false);
            return false;
        }
        const account = accountGeneration.current;
        actionLock.current = true;
        setBusy(true);
        setError('');
        try {
            if (
                account !== accountGeneration.current ||
                session.current?.callSessionId !== call.callSessionId
            ) {
                return false;
            }

            publishCall(socket.current, kind, {
                callSessionId: call.callSessionId
            });

            console.log(
                '[CALL ACTION] Sent:',
                kind,
                call.callSessionId
            );

            stopSounds();

            if (kind === 'accept') {
                connectionRef.current = 'PREPARING';
                setConnection('PREPARING');
            }
            if (kind === 'end') {
                void engine.current?.run('mute', call.callSessionId, true).catch(() => { });
                setMuted(true);
            }
            // Giữ audio đến khi Backend xác nhận kết thúc.
            // Wait for backend event; recover if it was lost.
            ackTimer.current = setTimeout(() => { unlockAction(); void reconcile(false); }, 8000);
            return true;
        }
        catch (e: any) {
            if (account !== accountGeneration.current) {
                return false;
            }

            if (session.current?.callSessionId === call.callSessionId) {
                setError(
                    e?.message ||
                    'Không thực hiện được thao tác.'
                );

                if (kind === 'accept') {
                    connectionRef.current = 'IDLE';
                    setConnection('IDLE');
                }
            }

            unlockAction();
            return false;
        }
    }
    function applySpeaker(next: boolean, id: number) {
        if (speakerLock.current || Number(session.current?.callSessionId) !== id || connectionRef.current !== 'CONNECTED') return;
        speakerLock.current = true;
        setSpeakerBusy(true);
        const generation = audioRouteGeneration.current;
        audioModeTouched.current = true;
        audioRouteQueue.current = audioRouteQueue.current.catch(() => { }).then(async () => {
            if (generation !== audioRouteGeneration.current || Number(session.current?.callSessionId) !== id) return;
            // Keep playAndRecord enabled: switching to playback-only interrupts microphone capture on iOS.
            await setAudioModeAsync({ allowsRecording: true, shouldRouteThroughEarpiece: !next, playsInSilentMode: true });
            if (generation === audioRouteGeneration.current && Number(session.current?.callSessionId) === id) setSpeaker(next);
        }).catch(e => {
            if (generation === audioRouteGeneration.current && Number(session.current?.callSessionId) === id) setError('Không chuyển được loa: ' + String(e?.message || e));
        }).finally(() => {
            if (generation === audioRouteGeneration.current) {
                speakerLock.current = false;
                setSpeakerBusy(false);
            }
        });
    }
    function toggleSpeaker() {
        const call = session.current;
        if (!call || statusOf(call) !== 'ACCEPTED') return;
        applySpeaker(!speaker, Number(call.callSessionId));
    }
    async function toggleMute() {
        const call = session.current;
        if (!call || statusOf(call) !== 'ACCEPTED') return;
        try {
            await runEngine('mute', call.callSessionId, !muted);
            if (session.current?.callSessionId === call.callSessionId) setMuted(!muted);
        } catch (e: any) { setError(e.message); }
    }
    return <Context.Provider value={{ current, connected, busy, startCall }}>
        {children}
        <CallPanel
            call={current}
            currentUserId={userId}
            remote={remote}
            busy={busy}
            connected={connected}
            connection={connection}
            error={error}
            muted={muted}
            speaker={speaker}
            speakerBusy={speakerBusy}
            micPrompt={micPrompt}
            toggleSpeaker={toggleSpeaker}
            finished={finished}
            accept={() => void action('accept')}
            reject={() => void action('reject')}
            cancel={() => void action('cancel')}
            end={() => void action('end')}
            toggleMute={() => void toggleMute()}
        >
            {current && <WebRtcEngine
                key={current.callSessionId}
                ref={engine}
                callId={Number(current.callSessionId)}
                incoming={statusOf(current) === 'RINGING' && Number(current.receiverId) === userId}
                acceptEnabled={connected && !busy && (!current.ringExpiresAt || parseApiTimestamp(current.ringExpiresAt) > Date.now())}
                onAccept={async id => {
                    if (Number(session.current?.callSessionId) !== id || !getCallSocketSessionId(socket.current)) return false;
                    return action('accept');
                }}
                onMicPrompt={(id, visible) => {
                    if (Number(session.current?.callSessionId) === id) setMicPrompt(visible);
                }}
                onEnd={id => {
                    if (Number(session.current?.callSessionId) === id && statusOf(session.current) === 'ACCEPTED') void action('end');
                }}
                onReady={ready => {
                    if (Number(session.current?.callSessionId) !== Number(current.callSessionId)) return;
                    engineReadyRef.current = ready;
                    console.log('[Ocean RTC] WebView ready:', ready);
                }}
                onSignal={signal => {
                    if (Number(session.current?.callSessionId) !== Number(signal.callSessionId) || statusOf(session.current) !== 'ACCEPTED') return;
                    console.log('[Ocean RTC OUTGOING]', signal.signalType, signal.callSessionId);
                    try { sendSignal(signal.callSessionId, signal.signalType, signal.payload); }
                    catch (e: any) { setError(e.message); }
                }}
                onConnection={(id, state) => {
                    if (Number(session.current?.callSessionId) !== Number(id)) return;
                    connectionRef.current = state;
                    setConnection(state);
                    if (state === 'CONNECTED') {
                        setError('');
                        setMicPrompt(false);
                        if (!speakerInitialized.current) {
                            speakerInitialized.current = true;
                            applySpeaker(false, Number(id));
                        }
                    }
                    if (state === 'FAILED' || state === 'DISCONNECTED') setError('Kết nối âm thanh bị gián đoạn.');
                    console.log('[Ocean RTC CONNECTION]', id, state);
                }}
                onError={(id, message) => {
                    if (!id || Number(session.current?.callSessionId) === Number(id)) {
                        console.warn('[Ocean RTC]', message);
                        setError(message);
                    }
                }}
            />}
        </CallPanel>
    </Context.Provider>;
}
