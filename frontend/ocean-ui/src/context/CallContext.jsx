import {
    createContext,
    useCallback,
    useContext,
    useEffect,
    useMemo,
    useRef,
    useState,
} from "react";

import {
    acceptCallSocket,
    addCallConnectionListener,
    addCallErrorListener,
    addCallEventListener,
    addCallSignalListener,
    cancelCallSocket,
    connectCallSocket,
    disconnectCallSocket,
    endCallSocket,
    rejectCallSocket,
    sendCallSignal,
} from "../api/CallSocket";

import { getMyActiveCall } from "../api/CallApi";
import { getUserInfoById } from "../api/UserApi";
import { useAuth } from "./AuthContext";

import CurrentCallPanel from "../components/call/CurrentCallPanel";
import FinishedCallToast from "../components/call/FinishedCallToast";
import IncomingCallModal from "../components/call/IncomingCallModal";

import {
    playCallConnectedSound,
    playCallEndedSound,
    startIncomingRingtone,
    startOutgoingRingtone,
    stopCallRingtone,
    unlockCallAudio,
} from "../utils/CallRingtone";

const CallContext = createContext(null);

/*
 * Những trạng thái này không được phép khôi phục
 * thành cuộc gọi đang hoạt động sau khi reload trang.
 */
const TERMINAL_CALL_STATUSES = new Set([
    "REJECTED",
    "MISSED",
    "CANCELLED",
    "ENDED",
    "COMPLETED",
]);

/*
 * Lưu cuộc gọi vừa kết thúc vào sessionStorage.
 *
 * Mục đích:
 * Trong một khoảng thời gian rất ngắn, backend có thể vẫn trả về
 * phiên gọi RINGING hoặc ACCEPTED cũ khi frontend vừa reload.
 */
const ENDED_CALL_STORAGE_PREFIX = "ocean.call.ended";

/*
 * Sau 10 phút thì marker tự hết hiệu lực.
 */
const ENDED_CALL_TTL_MS = 10 * 60 * 1000;

const RTC_CONFIGURATION = {
    iceServers: [
        {
            urls: "stun:stun.l.google.com:19302",
        },
        {
            urls: "stun:stun1.l.google.com:19302",
        },
    ],
};

export function CallProvider({ children }) {
    const [incomingCall, setIncomingCall] = useState(null);
    const [outgoingCall, setOutgoingCall] = useState(null);
    const [activeCall, setActiveCall] = useState(null);
    const [finishedCall, setFinishedCall] = useState(null);

    const [callError, setCallError] = useState("");
    const [callActionLoading, setCallActionLoading] = useState(false);
    const [isMuted, setIsMuted] = useState(false);
    const [connectionState, setConnectionState] = useState("IDLE");
    const [audioBlocked, setAudioBlocked] = useState(false);

    const [remoteUser, setRemoteUser] = useState(null);
    const [remoteUserLoading, setRemoteUserLoading] = useState(false);

    const currentCallRef = useRef(null);
    const peerConnectionRef = useRef(null);

    const localStreamRef = useRef(null);
    const remoteStreamRef = useRef(null);
    const remoteAudioRef = useRef(null);

    const pendingIceRef = useRef([]);
    const offerStartedRef = useRef(false);

    const finishedTimerRef = useRef(null);
    const reconnectTimerRef = useRef(null);

    const { user, token } = useAuth();
    const currentUserId = Number(user?.authId || 0);
    const isAuthenticated = Boolean(token && currentUserId > 0);
    const dismissedCallsRef = useRef(new Set());
    const mediaGenerationRef = useRef(0);

    const endedCallStorageKey =
        `${ENDED_CALL_STORAGE_PREFIX}.${currentUserId || "anonymous"}`;

    /*
     * Ghi nhận cuộc gọi vừa kết thúc.
     *
     * Khi reload, nếu backend trả lại đúng phiên này thì frontend
     * sẽ không phát chuông lại.
     */
    const rememberEndedCall = useCallback(
        (call) => {
            const callSessionId = Number(call?.callSessionId);

            if (!callSessionId) {
                return;
            }

            sessionStorage.setItem(
                endedCallStorageKey,
                JSON.stringify({
                    callSessionId,
                    endedAt: Date.now(),
                }),
            );
        },
        [endedCallStorageKey],
    );

    /*
     * Xóa marker cũ khi bắt đầu một cuộc gọi mới.
     */
    const clearEndedCallMarker = useCallback(
        (call) => {
            const callSessionId = Number(call?.callSessionId);

            if (!callSessionId) {
                return;
            }

            try {
                const raw = sessionStorage.getItem(endedCallStorageKey);

                if (!raw) {
                    return;
                }

                const saved = JSON.parse(raw);

                if (Number(saved?.callSessionId) === callSessionId) {
                    sessionStorage.removeItem(endedCallStorageKey);
                }
            } catch {
                sessionStorage.removeItem(endedCallStorageKey);
            }
        },
        [endedCallStorageKey],
    );

    /*
     * Kiểm tra cuộc gọi có phải vừa bị kết thúc ở frontend hay không.
     */
    const wasRecentlyEnded = useCallback(
        (call) => {
            const callSessionId = Number(call?.callSessionId);

            if (!callSessionId) {
                return false;
            }

            try {
                const raw = sessionStorage.getItem(endedCallStorageKey);

                if (!raw) {
                    return false;
                }

                const saved = JSON.parse(raw);

                const expired =
                    Date.now() - Number(saved?.endedAt || 0)
                    > ENDED_CALL_TTL_MS;

                if (expired) {
                    sessionStorage.removeItem(endedCallStorageKey);

                    return false;
                }

                return (
                    Number(saved?.callSessionId)
                    === callSessionId
                );
            } catch {
                sessionStorage.removeItem(endedCallStorageKey);

                return false;
            }
        },
        [endedCallStorageKey],
    );

    const updateCurrentCall = useCallback((call) => {
        currentCallRef.current = call;
    }, []);

    const getRemoteUserId = useCallback(
        (call) => {
            if (!call) {
                return null;
            }

            const callerId = Number(call.callerId);
            const receiverId = Number(call.receiverId);

            if (callerId === currentUserId) {
                return receiverId;
            }

            return callerId;
        },
        [currentUserId],
    );

    const loadRemoteUser = useCallback(
        async (call) => {
            const remoteUserId = getRemoteUserId(call);

            if (!remoteUserId) {
                setRemoteUser(null);

                return;
            }

            try {
                setRemoteUserLoading(true);

                const user = await getUserInfoById(remoteUserId);

                setRemoteUser({
                    ...user,

                    authId:
                        user?.authId
                        ?? remoteUserId,

                    fullName:
                        user?.fullName
                        || user?.name
                        || `Người dùng #${remoteUserId}`,

                    avatarUrl:
                        user?.avatarUrl
                        || null,
                });
            } catch (error) {
                console.error(
                    "[CALL] Không tải được thông tin người bên kia:",
                    error,
                );

                setRemoteUser({
                    authId: remoteUserId,
                    fullName: `Người dùng #${remoteUserId}`,
                    avatarUrl: null,
                });
            } finally {
                setRemoteUserLoading(false);
            }
        },
        [getRemoteUserId],
    );

    const clearReconnectTimer = useCallback(() => {
        if (reconnectTimerRef.current) {
            window.clearTimeout(
                reconnectTimerRef.current,
            );

            reconnectTimerRef.current = null;
        }
    }, []);

    const cleanupWebRTC = useCallback(() => {
        mediaGenerationRef.current += 1;
        console.log("[WEBRTC] Cleanup");

        stopCallRingtone();
        clearReconnectTimer();

        offerStartedRef.current = false;
        pendingIceRef.current = [];

        const peerConnection =
            peerConnectionRef.current;

        if (peerConnection) {
            peerConnection.ontrack = null;
            peerConnection.onicecandidate = null;
            peerConnection.onconnectionstatechange = null;
            peerConnection.oniceconnectionstatechange = null;

            try {
                peerConnection.close();
            } catch (error) {
                console.warn(
                    "[WEBRTC] Không đóng được PeerConnection:",
                    error,
                );
            }

            peerConnectionRef.current = null;
        }

        localStreamRef.current
            ?.getTracks()
            .forEach((track) => {
                track.stop();
            });

        remoteStreamRef.current
            ?.getTracks()
            .forEach((track) => {
                track.stop();
            });

        localStreamRef.current = null;
        remoteStreamRef.current = null;

        if (remoteAudioRef.current) {
            remoteAudioRef.current.pause();
            remoteAudioRef.current.srcObject = null;
        }

        setIsMuted(false);
        setAudioBlocked(false);
        setConnectionState("IDLE");
    }, [clearReconnectTimer]);

    const clearCallState = useCallback(() => {
        setIncomingCall(null);
        setOutgoingCall(null);
        setActiveCall(null);

        setRemoteUser(null);
        setRemoteUserLoading(false);

        setCallActionLoading(false);

        currentCallRef.current = null;
    }, []);

    const showFinished = useCallback(
        (call, eventType) => {
            if (finishedTimerRef.current) {
                window.clearTimeout(
                    finishedTimerRef.current,
                );
            }

            cleanupWebRTC();
            clearCallState();

            setCallError("");

            setFinishedCall({
                ...call,
                eventType,
            });

            playCallEndedSound();

            finishedTimerRef.current =
                window.setTimeout(() => {
                    setFinishedCall(null);
                }, 2000);
        },
        [
            cleanupWebRTC,
            clearCallState,
        ],
    );

    const ensureLocalStream =
        useCallback(async () => {
            if (localStreamRef.current) {
                return localStreamRef.current;
            }

            if (!navigator.mediaDevices?.getUserMedia) {
                throw new Error(
                    "Trình duyệt không hỗ trợ microphone hoặc trang chưa chạy trong môi trường an toàn",
                );
            }

            console.log(
                "[WEBRTC] Request microphone",
            );

            const generation = mediaGenerationRef.current;
            const stream =
                await navigator.mediaDevices.getUserMedia({
                    audio: {
                        echoCancellation: true,
                        noiseSuppression: true,
                        autoGainControl: true,
                    },

                    video: false,
                });

            if (generation !== mediaGenerationRef.current) {
                stream.getTracks().forEach((track) => track.stop());
                throw new Error("Phiên gọi đã thay đổi");
            }
            localStreamRef.current = stream;

            setIsMuted(false);

            console.log(
                "[WEBRTC] Microphone ready",
            );

            return stream;
        }, []);

    const playRemoteAudio =
        useCallback(async () => {
            if (
                !remoteAudioRef.current
                || !remoteStreamRef.current
            ) {
                return;
            }

            remoteAudioRef.current.srcObject =
                remoteStreamRef.current;

            try {
                await remoteAudioRef.current.play();

                setAudioBlocked(false);

                console.log(
                    "[WEBRTC] Remote audio playing",
                );
            } catch (error) {
                console.warn(
                    "[WEBRTC] Autoplay blocked:",
                    error,
                );

                setAudioBlocked(true);
            }
        }, []);

    /*
     * Sau khi reload, AudioContext hoặc audio element có thể bị
     * trình duyệt khóa do chính sách autoplay.
     *
     * Khi người dùng click hoặc nhấn phím, thử mở khóa lại âm thanh.
     */
    useEffect(() => {
        const unlockAudio = async () => {
            try {
                await unlockCallAudio();

                if (remoteStreamRef.current) {
                    await playRemoteAudio();
                }
            } catch (error) {
                console.warn(
                    "[CALL AUDIO] Không thể mở khóa âm thanh:",
                    error,
                );
            }
        };

        document.addEventListener(
            "pointerdown",
            unlockAudio,
        );

        document.addEventListener(
            "keydown",
            unlockAudio,
        );

        return () => {
            document.removeEventListener(
                "pointerdown",
                unlockAudio,
            );

            document.removeEventListener(
                "keydown",
                unlockAudio,
            );
        };
    }, [playRemoteAudio]);

    const ensurePeerConnection =
        useCallback(
            async (callSessionId) => {
                if (peerConnectionRef.current) {
                    return peerConnectionRef.current;
                }

                const localStream =
                    await ensureLocalStream();

                const peerConnection =
                    new RTCPeerConnection(
                        RTC_CONFIGURATION,
                    );

                peerConnectionRef.current =
                    peerConnection;

                setConnectionState("CONNECTING");

                localStream
                    .getTracks()
                    .forEach((track) => {
                        peerConnection.addTrack(
                            track,
                            localStream,
                        );
                    });

                peerConnection.onicecandidate =
                    (event) => {
                        if (!event.candidate) {
                            return;
                        }

                        try {
                            sendCallSignal({
                                callSessionId,

                                signalType:
                                    "ICE_CANDIDATE",

                                payload:
                                    event.candidate.toJSON(),
                            });
                        } catch (error) {
                            console.error(
                                "[WEBRTC] Send ICE failed:",
                                error,
                            );
                        }
                    };

                peerConnection.ontrack =
                    (event) => {
                        const stream =
                            event.streams?.[0];

                        if (stream) {
                            remoteStreamRef.current =
                                stream;

                            playRemoteAudio();

                            return;
                        }

                        let remoteStream =
                            remoteStreamRef.current;

                        if (!remoteStream) {
                            remoteStream =
                                new MediaStream();

                            remoteStreamRef.current =
                                remoteStream;
                        }

                        remoteStream.addTrack(
                            event.track,
                        );

                        playRemoteAudio();
                    };

                peerConnection
                    .onconnectionstatechange =
                    () => {
                        const state =
                            peerConnection.connectionState;

                        console.log(
                            "[WEBRTC] State:",
                            state,
                        );

                        setConnectionState(
                            state?.toUpperCase()
                            || "UNKNOWN",
                        );

                        if (state === "connected") {
                            setCallError("");
                        }

                        if (state === "disconnected") {
                            setCallError(
                                "Kết nối âm thanh đang bị gián đoạn",
                            );
                        }

                        if (state === "failed") {
                            setCallError(
                                "Không thể kết nối âm thanh",
                            );
                        }
                    };

                peerConnection
                    .oniceconnectionstatechange =
                    () => {
                        console.log(
                            "[WEBRTC] ICE state:",
                            peerConnection
                                .iceConnectionState,
                        );
                    };

                return peerConnection;
            },
            [
                ensureLocalStream,
                playRemoteAudio,
            ],
        );

    const flushPendingIce =
        useCallback(async (peerConnection) => {
            if (!peerConnection.remoteDescription) {
                return;
            }

            const candidates =
                pendingIceRef.current;

            pendingIceRef.current = [];

            for (const candidate of candidates) {
                try {
                    await peerConnection.addIceCandidate(
                        new RTCIceCandidate(candidate),
                    );
                } catch (error) {
                    console.error(
                        "[WEBRTC] Add pending ICE failed:",
                        error,
                    );
                }
            }
        }, []);

    const createAndSendOffer =
        useCallback(
            async (call) => {
                if (
                    !call?.callSessionId
                    || offerStartedRef.current
                ) {
                    return;
                }

                offerStartedRef.current = true;

                try {
                    const peerConnection =
                        await ensurePeerConnection(
                            call.callSessionId,
                        );

                    const offer =
                        await peerConnection.createOffer({
                            offerToReceiveAudio: true,
                        });

                    await peerConnection
                        .setLocalDescription(offer);

                    sendCallSignal({
                        callSessionId:
                            call.callSessionId,

                        signalType: "OFFER",

                        payload: {
                            type:
                                peerConnection
                                    .localDescription
                                    .type,

                            sdp:
                                peerConnection
                                    .localDescription
                                    .sdp,
                        },
                    });

                    console.log(
                        "[WEBRTC] OFFER sent",
                    );
                } catch (error) {
                    offerStartedRef.current = false;

                    console.error(
                        "[WEBRTC] OFFER failed:",
                        error,
                    );

                    setCallError(
                        error?.message
                        || "Không thể khởi tạo âm thanh",
                    );
                }
            },
            [ensurePeerConnection],
        );

    const handleOffer =
        useCallback(
            async (signal) => {
                console.log(
                    "[WEBRTC] OFFER received",
                );

                if (peerConnectionRef.current) {
                    cleanupWebRTC();
                }

                const peerConnection =
                    await ensurePeerConnection(
                        signal.callSessionId,
                    );

                await peerConnection
                    .setRemoteDescription(
                        new RTCSessionDescription(
                            signal.payload,
                        ),
                    );

                await flushPendingIce(
                    peerConnection,
                );

                const answer =
                    await peerConnection.createAnswer();

                await peerConnection
                    .setLocalDescription(answer);

                sendCallSignal({
                    callSessionId:
                        signal.callSessionId,

                    signalType: "ANSWER",

                    payload: {
                        type:
                            peerConnection
                                .localDescription
                                .type,

                        sdp:
                            peerConnection
                                .localDescription
                                .sdp,
                    },
                });

                console.log(
                    "[WEBRTC] ANSWER sent",
                );
            },
            [
                cleanupWebRTC,
                ensurePeerConnection,
                flushPendingIce,
            ],
        );

    const handleAnswer =
        useCallback(
            async (signal) => {
                const peerConnection =
                    peerConnectionRef.current;

                if (!peerConnection) {
                    return;
                }

                console.log(
                    "[WEBRTC] ANSWER received",
                );

                await peerConnection
                    .setRemoteDescription(
                        new RTCSessionDescription(
                            signal.payload,
                        ),
                    );

                await flushPendingIce(
                    peerConnection,
                );
            },
            [flushPendingIce],
        );

    const handleIceCandidate =
        useCallback(async (signal) => {
            if (!signal.payload) {
                return;
            }

            const peerConnection =
                peerConnectionRef.current;

            if (
                !peerConnection
                || !peerConnection.remoteDescription
            ) {
                pendingIceRef.current.push(
                    signal.payload,
                );

                return;
            }

            try {
                await peerConnection.addIceCandidate(
                    new RTCIceCandidate(
                        signal.payload,
                    ),
                );
            } catch (error) {
                console.error(
                    "[WEBRTC] Add ICE failed:",
                    error,
                );
            }
        }, []);

    const restoreActiveCall =
        useCallback(async () => {
            try {
                const call =
                    await getMyActiveCall();

                if (!call) {
                    console.log(
                        "[CALL] Không có cuộc gọi cần khôi phục",
                    );

                    stopCallRingtone();
                    clearCallState();

                    return;
                }

                const restoredStatus =
                    String(
                        call.status || "",
                    ).toUpperCase();

                /*
                 * Không khôi phục phiên đã kết thúc.
                 *
                 * wasRecentlyEnded xử lý trường hợp backend chưa cập nhật
                 * kịp nhưng frontend đã bấm kết thúc.
                 */
                if (
                    TERMINAL_CALL_STATUSES.has(
                        restoredStatus,
                    )
                    || dismissedCallsRef.current.has(Number(call.callSessionId))
                    || wasRecentlyEnded(call)
                ) {
                    console.warn(
                        "[CALL] Bỏ qua phiên gọi đã kết thúc khi reload:",
                        call,
                    );

                    stopCallRingtone();
                    cleanupWebRTC();
                    clearCallState();

                    return;
                }

                /*
                 * Chỉ RINGING và ACCEPTED mới được xem là active.
                 */
                if (
                    restoredStatus !== "RINGING"
                    && restoredStatus !== "ACCEPTED"
                ) {
                    console.warn(
                        "[CALL] Trạng thái không được phép khôi phục:",
                        restoredStatus,
                    );

                    stopCallRingtone();
                    clearCallState();

                    return;
                }

                console.log(
                    "[CALL] Restore active call:",
                    call,
                );

                updateCurrentCall(call);

                await loadRemoteUser(call);

                setCallError("");
                setFinishedCall(null);

                /*
                 * Khôi phục cuộc gọi đang đổ chuông.
                 */
                if (restoredStatus === "RINGING") {
                    cleanupWebRTC();

                    /*
                     * cleanupWebRTC không xóa currentCallRef,
                     * nhưng vẫn gán lại để chắc chắn.
                     */
                    updateCurrentCall(call);

                    const isCaller =
                        Number(call.callerId)
                        === currentUserId;

                    if (isCaller) {
                        setIncomingCall(null);
                        setActiveCall(null);
                        setOutgoingCall(call);

                        startOutgoingRingtone();
                    } else {
                        setOutgoingCall(null);
                        setActiveCall(null);
                        setIncomingCall(call);

                        startIncomingRingtone();
                    }

                    return;
                }

                /*
                 * Khôi phục cuộc gọi đã được nhận.
                 */
                if (restoredStatus === "ACCEPTED") {
                    stopCallRingtone();

                    setIncomingCall(null);
                    setOutgoingCall(null);
                    setActiveCall(call);

                    const isCaller =
                        Number(call.callerId)
                        === currentUserId;

                    reconnectTimerRef.current =
                        window.setTimeout(() => {
                            try {
                                /*
                                 * Caller tạo offer mới.
                                 */
                                if (isCaller) {
                                    cleanupWebRTC();

                                    updateCurrentCall(call);

                                    createAndSendOffer(call);
                                } else {
                                    /*
                                     * Receiver yêu cầu caller tạo offer mới.
                                     */
                                    sendCallSignal({
                                        callSessionId:
                                            call.callSessionId,

                                        signalType:
                                            "RENEGOTIATE_REQUEST",

                                        payload: {
                                            reason:
                                                "PAGE_RELOADED",
                                        },
                                    });
                                }
                            } catch (error) {
                                console.error(
                                    "[WEBRTC] Restore connection failed:",
                                    error,
                                );

                                setCallError(
                                    "Không thể kết nối lại âm thanh",
                                );
                            }
                        }, 700);
                }
            } catch (error) {
                console.error(
                    "[CALL] Restore active call error:",
                    error,
                );

                setCallError(
                    error?.response?.data?.message
                    || error?.message
                    || "Không thể khôi phục cuộc gọi",
                );
            }
        }, [
            currentUserId,
            cleanupWebRTC,
            clearCallState,
            createAndSendOffer,
            loadRemoteUser,
            updateCurrentCall,
            wasRecentlyEnded,
        ]);

    const handleSignal =
        useCallback(
            async (signal) => {
                try {
                    if (!signal?.callSessionId) {
                        return;
                    }

                    const currentCall =
                        currentCallRef.current;

                    if (
                        currentCall?.callSessionId
                        && Number(
                            currentCall.callSessionId,
                        ) !== Number(
                            signal.callSessionId,
                        )
                    ) {
                        return;
                    }

                    switch (signal.signalType) {
                        case "OFFER":
                            await handleOffer(signal);
                            break;

                        case "ANSWER":
                            await handleAnswer(signal);
                            break;

                        case "ICE_CANDIDATE":
                            await handleIceCandidate(
                                signal,
                            );
                            break;

                        case "RENEGOTIATE_REQUEST": {
                            const call =
                                currentCallRef.current;

                            if (
                                !call
                                || Number(call.callerId)
                                !== currentUserId
                            ) {
                                return;
                            }

                            console.log(
                                "[WEBRTC] Renegotiate requested",
                            );

                            cleanupWebRTC();
                            updateCurrentCall(call);

                            reconnectTimerRef.current =
                                window.setTimeout(() => {
                                    createAndSendOffer(call);
                                }, 300);

                            break;
                        }

                        default:
                            console.warn(
                                "[WEBRTC] Signal chưa hỗ trợ:",
                                signal.signalType,
                            );
                    }
                } catch (error) {
                    console.error(
                        "[WEBRTC] Handle signal failed:",
                        error,
                    );

                    setCallError(
                        error?.message
                        || "Không thể thiết lập âm thanh",
                    );
                }
            },
            [
                currentUserId,
                cleanupWebRTC,
                createAndSendOffer,
                handleOffer,
                handleAnswer,
                handleIceCandidate,
                updateCurrentCall,
            ],
        );

    useEffect(() => {
        if (!isAuthenticated) {
            cleanupWebRTC();
            clearCallState();
            dismissedCallsRef.current.clear();
            setCallError("");
            Promise.resolve(disconnectCallSocket()).catch(console.error);
            return undefined;
        }

        const removeEventListener =
            addCallEventListener((event) => {
                const call = event?.call;
                const eventType =
                    event?.eventType;

                if (!call || !eventType) {
                    return;
                }

                console.log(
                    "[CALL CONTEXT] EVENT:",
                    event,
                );

                const id = Number(call.callSessionId);
                const current = currentCallRef.current;
                const matches = Number(current?.callSessionId) === id;

                if (eventType === "CALL_ANSWERED_ELSEWHERE") {
                    dismissedCallsRef.current.add(id);
                    if (matches) {
                        cleanupWebRTC();
                        clearCallState();
                        setCallError("");
                    }
                    return;
                }

                if (TERMINAL_CALL_STATUSES.has(call.status)) {
                    dismissedCallsRef.current.add(id);
                    if (!matches) return;
                } else if (dismissedCallsRef.current.has(id) || (current && !matches)) {
                    return;
                }

                if (matches && current.status === "ACCEPTED" &&
                    (call.status === "RINGING" || eventType === "CALL_ACCEPTED")) {
                    return;
                }

                setCallError("");

                switch (eventType) {
                    case "INCOMING_CALL":
                        clearEndedCallMarker(call);

                        updateCurrentCall(call);

                        setIncomingCall(call);
                        setOutgoingCall(null);
                        setActiveCall(null);
                        setFinishedCall(null);

                        loadRemoteUser(call);
                        startIncomingRingtone();

                        break;

                    case "CALL_CREATED":
                        clearEndedCallMarker(call);

                        updateCurrentCall(call);

                        setOutgoingCall(call);
                        setIncomingCall(null);
                        setActiveCall(null);
                        setFinishedCall(null);

                        loadRemoteUser(call);
                        startOutgoingRingtone();

                        break;

                    case "CALL_ACCEPTED":
                        setCallActionLoading(false);
                        clearEndedCallMarker(call);

                        updateCurrentCall(call);

                        setIncomingCall(null);
                        setOutgoingCall(null);
                        setActiveCall(call);
                        setFinishedCall(null);

                        stopCallRingtone();
                        playCallConnectedSound();

                        loadRemoteUser(call);

                        if (
                            Number(call.callerId)
                            === currentUserId
                        ) {
                            reconnectTimerRef.current =
                                window.setTimeout(() => {
                                    createAndSendOffer(call);
                                }, 250);
                        }

                        break;

                    case "CALL_REJECTED":
                    case "CALL_MISSED":
                    case "CALL_CANCELLED":
                    case "CALL_ENDED":
                        setCallActionLoading(false);
                        rememberEndedCall(call);

                        stopCallRingtone();

                        showFinished(
                            call,
                            eventType,
                        );

                        break;

                    default:
                        console.warn(
                            "[CALL] Event chưa xử lý:",
                            eventType,
                        );
                }
            });

        const removeSignalListener =
            addCallSignalListener(
                handleSignal,
            );

        const removeErrorListener =
            addCallErrorListener((error) => {
                setCallActionLoading(false);

                setCallError(
                    error?.message
                    || "Call Service gặp lỗi",
                );
            });

        const removeConnectionListener = addCallConnectionListener((ready) => {
            if (ready) {
                void restoreActiveCall();
            } else {
                cleanupWebRTC();
                clearCallState();
            }
        });

        connectCallSocket()
            .then(async () => {
                console.log(
                    "[CALL] Socket ready, restoring call",
                );

                await restoreActiveCall();
            })
            .catch((error) => {
                console.error(
                    "CALL SOCKET CONNECT ERROR:",
                    error,
                );

                setCallActionLoading(false);

                setCallError(
                    error?.message
                    || "Không thể kết nối Call Socket",
                );
            });

        return () => {
            removeEventListener();
            removeSignalListener();
            removeErrorListener();
            removeConnectionListener();

            clearReconnectTimer();
            cleanupWebRTC();
            stopCallRingtone();

            /*
             * Không disconnect socket ở đây vì socket có thể
             * được quản lý dùng chung ở CallSocket.js.
             */
        };
    }, [
        isAuthenticated,
        token,
        currentUserId,
        clearCallState,
        cleanupWebRTC,
        clearReconnectTimer,
        clearEndedCallMarker,
        createAndSendOffer,
        handleSignal,
        loadRemoteUser,
        restoreActiveCall,
        rememberEndedCall,
        showFinished,
        updateCurrentCall,
    ]);

    const acceptCall =
        useCallback(async () => {
            if (
                !incomingCall?.callSessionId
            ) {
                return;
            }

            try {
                stopCallRingtone();

                setCallError("");
                setConnectionState(
                    "PREPARING",
                );

                await ensurePeerConnection(
                    incomingCall.callSessionId,
                );

                if (Number(currentCallRef.current?.callSessionId) !== Number(incomingCall.callSessionId) || currentCallRef.current?.status !== "RINGING") return;

                acceptCallSocket(
                    incomingCall.callSessionId,
                );
            } catch (error) {
                cleanupWebRTC();

                if (
                    error?.name
                    === "NotAllowedError"
                ) {
                    setCallError(
                        "Bạn cần cho phép sử dụng microphone",
                    );

                    return;
                }

                if (
                    error?.name
                    === "NotFoundError"
                ) {
                    setCallError(
                        "Không tìm thấy microphone",
                    );

                    return;
                }

                setCallError(
                    error?.message
                    || "Không thể chuẩn bị microphone",
                );
            }
        }, [
            incomingCall,
            ensurePeerConnection,
            cleanupWebRTC,
        ]);

    const rejectCall =
        useCallback(() => {
            if (
                !incomingCall?.callSessionId
            ) {
                return;
            }

            try {
                rememberEndedCall(
                    incomingCall,
                );

                stopCallRingtone();

                rejectCallSocket(
                    incomingCall.callSessionId,
                );
            } catch (error) {
                setCallError(
                    error?.message
                    || "Không thể từ chối cuộc gọi",
                );
            }
        }, [
            incomingCall,
            rememberEndedCall,
        ]);

    const cancelCall =
        useCallback(() => {
            const call =
                outgoingCall
                || currentCallRef.current;

            const callSessionId =
                Number(
                    call?.callSessionId
                );

            if (!callSessionId) {
                const message =
                    "Không tìm thấy phiên gọi cần hủy";

                setCallError(message);

                throw new Error(message);
            }

            const status =
                String(
                    call?.status
                    || "RINGING"
                ).toUpperCase();

            if (status !== "RINGING") {
                const message =
                    `Không thể hủy cuộc gọi ở trạng thái ${status}`;

                setCallError(message);

                throw new Error(message);
            }

            if (callActionLoading) {
                return;
            }

            try {
                setCallActionLoading(true);
                setCallError("");

                console.log(
                    "[CALL] Gửi yêu cầu hủy:",
                    {
                        callSessionId,
                        status,
                        callerId:
                            call?.callerId,
                        currentUserId,
                    },
                );

                cancelCallSocket(
                    callSessionId,
                );

                /*
                * Chỉ ghi marker sau khi publish
                * không ném lỗi đồng bộ.
                */
                rememberEndedCall(call);

                stopCallRingtone();

                /*
                * Chờ backend trả CALL_CANCELLED
                * để clear UI và reset loading.
                */
            } catch (error) {
                setCallActionLoading(false);

                console.error(
                    "[CALL] Hủy cuộc gọi thất bại:",
                    error,
                );

                setCallError(
                    error?.message
                    || "Không thể hủy cuộc gọi",
                );

                throw error;
            }
        }, [
            outgoingCall,
            currentUserId,
            callActionLoading,
            rememberEndedCall,
        ]);

    const endCall =
        useCallback(() => {
            const call =
                activeCall
                || currentCallRef.current;

            const callSessionId =
                Number(
                    call?.callSessionId
                );

            if (!callSessionId) {
                const message =
                    "Không tìm thấy phiên gọi cần kết thúc";

                setCallError(message);

                throw new Error(message);
            }

            const status =
                String(
                    call?.status
                    || "ACCEPTED"
                ).toUpperCase();

            if (status !== "ACCEPTED") {
                const message =
                    `Không thể kết thúc cuộc gọi ở trạng thái ${status}`;

                setCallError(message);

                throw new Error(message);
            }

            if (callActionLoading) {
                return;
            }

            try {
                setCallActionLoading(true);
                setCallError("");

                console.log(
                    "[CALL] Gửi yêu cầu kết thúc:",
                    {
                        callSessionId,
                        status,
                    },
                );

                endCallSocket(
                    callSessionId,
                );

                rememberEndedCall(call);
                stopCallRingtone();

                /*
                * Có thể đóng media ngay tại máy
                * đã nhấn kết thúc.
                */
                cleanupWebRTC();

                /*
                * Chờ CALL_ENDED từ backend để
                * clear toàn bộ call state.
                */
            } catch (error) {
                setCallActionLoading(false);

                console.error(
                    "[CALL] Kết thúc cuộc gọi thất bại:",
                    error,
                );

                setCallError(
                    error?.message
                    || "Không thể kết thúc cuộc gọi",
                );

                throw error;
            }
        }, [
            activeCall,
            callActionLoading,
            cleanupWebRTC,
            rememberEndedCall,
        ]);

    const toggleMute =
        useCallback(() => {
            const tracks =
                localStreamRef.current
                    ?.getAudioTracks()
                || [];

            if (tracks.length === 0) {
                return;
            }

            const nextMuted = !isMuted;

            tracks.forEach((track) => {
                track.enabled = !nextMuted;
            });

            setIsMuted(nextMuted);
        }, [isMuted]);

    const registerOutgoingCall =
        useCallback(
            (call) => {
                const id = Number(call?.callSessionId);
                if (dismissedCallsRef.current.has(id) || Number(currentCallRef.current?.callSessionId) === id) return;
                cleanupWebRTC();

                setCallActionLoading(false);
                clearEndedCallMarker(call);
                updateCurrentCall(call);

                setCallError("");
                setFinishedCall(null);
                setIncomingCall(null);
                setActiveCall(null);
                setOutgoingCall(call);

                loadRemoteUser(call);
                startOutgoingRingtone();
            },
            [
                cleanupWebRTC,
                clearEndedCallMarker,
                loadRemoteUser,
                updateCurrentCall,
            ],
        );

    const value = useMemo(
        () => ({
            incomingCall,
            outgoingCall,
            activeCall,
            finishedCall,

            remoteUser,
            remoteUserLoading,

            callError,
            callActionLoading,
            isMuted,
            connectionState,
            audioBlocked,

            acceptCall,
            rejectCall,
            cancelCall,
            endCall,
            toggleMute,
            playRemoteAudio,
            registerOutgoingCall,
        }),
        [
            incomingCall,
            outgoingCall,
            activeCall,
            finishedCall,
            remoteUser,
            remoteUserLoading,
            callError,
            callActionLoading,
            isMuted,
            connectionState,
            audioBlocked,
            acceptCall,
            rejectCall,
            cancelCall,
            endCall,
            toggleMute,
            playRemoteAudio,
            registerOutgoingCall,
        ],
    );

    return (
        <CallContext.Provider value={value}>
            {children}

            <audio
                ref={remoteAudioRef}
                autoPlay
                playsInline
                className="hidden"
            />

            <IncomingCallModal
                incomingCall={incomingCall}
                remoteUser={remoteUser}
                remoteUserLoading={
                    remoteUserLoading
                }
                acceptCall={acceptCall}
                rejectCall={rejectCall}
                callError={callError}
                connectionState={
                    connectionState
                }
            />

            <CurrentCallPanel
                outgoingCall={outgoingCall}
                activeCall={activeCall}
                remoteUser={remoteUser}
                remoteUserLoading={remoteUserLoading}
                cancelCall={cancelCall}
                endCall={endCall}
                toggleMute={toggleMute}
                playRemoteAudio={playRemoteAudio}
                callError={callError}
                callActionLoading={callActionLoading}
                isMuted={isMuted}
                connectionState={connectionState}
                audioBlocked={audioBlocked}
            />

            <FinishedCallToast
                finishedCall={finishedCall}
            />
        </CallContext.Provider>
    );
}

export const useCall = () => {
    const context =
        useContext(CallContext);

    if (!context) {
        throw new Error(
            "useCall phải nằm trong CallProvider",
        );
    }

    return context;
};
