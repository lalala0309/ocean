import React, { forwardRef, useImperativeHandle, useRef, useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import { WebView, type WebViewMessageEvent } from 'react-native-webview';
import type { CallSignal } from '../../socket/CallSocket';

export type EngineCommand = 'prepare' | 'offer' | 'signal' | 'mute' | 'ring' | 'stopRing' | 'reset';
export type WebRtcEngineRef = {
    run: (command: EngineCommand, callId: number, payload?: unknown) => Promise<void>;
};
type Props = {
    callId: number;
    incoming: boolean;
    acceptEnabled: boolean;
    onAccept: (callId: number) => Promise<boolean>;
    onReady: (ready: boolean) => void;
    onMicPrompt: (callId: number, visible: boolean) => void;
    onEnd: (callId: number) => void;
    onSignal: (signal: CallSignal) => void;
    onConnection: (callId: number, state: string) => void;
    onError: (callId: number, message: string) => void;
};

// Local, self-contained document. No remote scripts or authentication tokens.
const HTML = `<!doctype html>
<html lang="vi"><head>
<meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no">
<style>
* { box-sizing: border-box; -webkit-tap-highlight-color: transparent; }
html, body { margin:0; padding:0; width:100%; height:100%; overflow:hidden; background:transparent; color:#fff; font-family:-apple-system,BlinkMacSystemFont,sans-serif; -webkit-text-size-adjust:100%; }
#micPanel { height:100%; display:flex; flex-direction:column; align-items:center; justify-content:center; gap:5px; padding:4px 8px; }
#micButton { appearance:none; -webkit-appearance:none; display:inline-flex; align-items:center; justify-content:center; gap:8px; min-height:44px; padding:0 18px; border:1px solid #CBD9E6; border-radius:24px; background:#CBD9E6; color:#2F416D; font:600 16px -apple-system,BlinkMacSystemFont,sans-serif; touch-action:manipulation; }
#micButton.accept { background:transparent; border:0; color:white; flex-direction:column; gap:8px; padding:0; min-height:78px; font-size:12px; font-weight:400; border-radius:0; }
.phoneIcon { display:none; }
#micButton.accept .micIcon { display:none; }
#micButton.accept .phoneIcon { display:block; }
#micButton.accept svg { width:56px; height:56px; background:#059669; padding:16px; border-radius:50%; }
#micButton.accept:active:not(:disabled) { background:transparent; }
#micButton:disabled { opacity:.55; }
#micButton:active:not(:disabled) { background:#fff; }
#micStatus { font-size:12px; line-height:16px; text-align:center; color:#CBD9E6; }
#fallback { display:none; width:min(285px, calc(100% - 32px)); background:#fff; color:#202124; border-radius:13px; overflow:hidden; text-align:center; }
#fallback.visible { display:block; }
#fallback .content { padding:20px 18px 17px; }
#fallback h2 { font-size:17px; font-weight:600; margin:0 0 8px; color:#202124; }
#fallback p { font-size:13px; line-height:19px; margin:0; color:#64748B; }
#fallback .actions { display:flex; border-top:1px solid #E2E8F0; }
#fallback button { flex:1; min-height:48px; border:0; background:transparent; font:600 16px -apple-system,BlinkMacSystemFont,sans-serif; touch-action:manipulation; color:#2F416D; }
#fallback button:first-child { color:#DC2626; border-right:1px solid #E2E8F0; font-weight:400; }
#fallback button:disabled { opacity:.5; }
#fallback button:active { background:#F1F5F9; }
</style></head>
<body><div id="micPanel">
<button id="micButton" type="button" disabled style="display:none"><svg class="micIcon" width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="2" width="6" height="12" rx="3"/><path d="M5 10v2a7 7 0 0 0 14 0v-2M12 19v3M9 22h6"/></svg><svg class="phoneIcon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M22 16.9v3a2 2 0 0 1-2.2 2 18 18 0 0 1-7.9-2.8 18 18 0 0 1-5.5-5.5 18 18 0 0 1-2.8-8A2 2 0 0 1 5.6 3.4h3a2 2 0 0 1 2 1.7l.7 3a2 2 0 0 1-.6 2.1l-1.3 1.3a14 14 0 0 0 5.5 5.5l1.3-1.3a2 2 0 0 1 2.1-.6l3 .7a2 2 0 0 1 1.7 1.1z"/></svg><span>Nhận cuộc gọi</span></button>
<div id="micStatus" role="status" aria-live="polite"></div>
<div id="fallback" role="alertdialog" aria-modal="true" aria-labelledby="fallbackTitle"><div class="content"><h2 id="fallbackTitle">Kết nối microphone</h2><p id="fallbackMessage">Cần kích hoạt microphone để tiếp tục cuộc gọi thoại.</p></div><div class="actions"><button id="endButton" type="button">Kết thúc</button><button id="retryButton" type="button">Kết nối</button></div></div>
</div><audio id="remote" autoplay playsinline></audio><script>
(function () {
    const audio = document.getElementById('remote');
    let peer = null, stream = null, id = 0, generation = 0;
    let remoteIce = [], localIce = [], sdpSent = false, muted = false;
    let micRequest = null, earlyMic = null, earlyTimer = null;
    let acceptConfig = {callId:0, incoming:false, enabled:false};
    const micButton = document.getElementById('micButton');
    const micStatus = document.getElementById('micStatus');
    const fallback = document.getElementById('fallback');
    const fallbackMessage = document.getElementById('fallbackMessage');
    const retryButton = document.getElementById('retryButton');
    const endButton = document.getElementById('endButton');
    const post = data => window.ReactNativeWebView.postMessage(JSON.stringify(data));
    const diagnostic = (stage, details = {}) => post({kind:'diagnostic', stage, callId:id, ...details});
    function micUi(visible, message) {
        fallback.classList.toggle('visible', visible);
        if (visible) {
            micButton.style.display = 'none';
            micStatus.textContent = '';
            fallbackMessage.textContent = message || 'Cần kích hoạt microphone để tiếp tục cuộc gọi thoại.';
            retryButton.disabled = Boolean(micRequest?.busy);
        }
        post({kind:'mic-ui', visible, callId:id});
    }
    endButton.addEventListener('click', () => post({kind:'end', callId:id}));
    function cancelMic(message) {
        const r = micRequest;
        micRequest = null;
        if (r) {
            clearTimeout(r.timer);
            clearTimeout(r.attemptTimer);
            r.reject(new Error(message));
        }
        micButton.disabled = true;
        micButton.style.display = 'none';
        micStatus.textContent = message;
        micUi(false);
    }
    function requestMic(callId, token, fromAccept = false) {
        if (earlyMic && earlyMic.callId === callId) {
            const early = earlyMic;
            earlyMic = null;
            clearTimeout(earlyTimer);
            earlyTimer = null;

            // Sau khi ACCEPTED, hiển thị phương án dự phòng nếu mic chưa sẵn sàng.
            if (micRequest && micRequest.callId === callId) {
                micUi(true, micRequest.busy
                    ? 'Đang kết nối microphone...'
                    : 'Nhấn Kết nối để kích hoạt microphone.');
            }

            return early.promise;
        }
        return new Promise((resolve, reject) => {
            const r = {
                callId, token, resolve, reject,
                busy: false,
                timer: null,
                attempt: 0,
                attemptTimer: null,
            };
            micRequest = r;
            micButton.style.display = fromAccept ? 'none' : '';
            micButton.classList.remove('accept');
            micButton.querySelector('span').textContent = 'Kết nối âm thanh';
            micButton.disabled = false;
            micStatus.textContent = fromAccept ? 'Đang thiết lập âm thanh...' : 'Nhấn để kết nối âm thanh';
            micUi(!fromAccept);
            if (!fromAccept) diagnostic('MIC_WAITING_FOR_TAP');
            r.timer = setTimeout(() => {
                if (micRequest !== r) return;
                const message = 'Quá thời gian bật microphone. Hãy kết thúc và gọi lại.';
                cancelMic(message);
                post({kind:'error', callId, message});
                post({kind:'connection', callId, state:'FAILED'});
            }, 55000);
        });
    }
    // getUserMedia phải bắt đầu trực tiếp trong thao tác người dùng trên WebView.
    async function activateMic(fromRetry = false) {
        if (!fromRetry && !micRequest && acceptConfig.incoming && acceptConfig.enabled) {
            const callId = acceptConfig.callId;
            id = callId;
            stopRing();
            const promise = requestMic(callId, generation, true);
            // Keep the promise until the server confirms ACCEPTED.
            const early = {callId, promise, local:null};
            earlyMic = early;
            promise.then(local => { early.local = local; }, () => {});
            earlyTimer = setTimeout(() => {
                if (earlyMic !== early) return;
                reset();
                window.oceanAcceptConfig(acceptConfig);
            }, 20000);
            acceptConfig.enabled = false;
            post({kind:'accept', callId});
        }
        const r = micRequest;
        if (!r || r.busy) return;
        r.busy = true;
        const attempt = ++r.attempt;
        clearTimeout(r.attemptTimer);

        // Cho phép thử lại bằng thao tác trực tiếp nếu WebView không phản hồi.
        r.attemptTimer = setTimeout(() => {
            if (micRequest !== r || r.attempt !== attempt) return;
            r.attempt++;
            r.busy = false;
            diagnostic('MIC_ATTEMPT_TIMEOUT');
            micUi(true, 'Microphone chưa phản hồi. Nhấn Kết nối để thử lại.');
        }, 8000);

        if (fromRetry) { retryButton.disabled = true; fallbackMessage.textContent = 'Đang kết nối microphone...'; }
        micButton.disabled = true;
        micButton.style.display = 'none';
        micStatus.textContent = fromRetry ? '' : 'Đang thiết lập âm thanh...';
        diagnostic('REQUEST_MIC');
        let local;
        try {
            local = await navigator.mediaDevices.getUserMedia({audio:true, video:false});
            if (micRequest !== r || r.attempt !== attempt || generation !== r.token || id !== r.callId) {
                local.getTracks().forEach(t => t.stop());
                return;
            }
            if (!local.getAudioTracks().length) {
                local.getTracks().forEach(t => t.stop());
                throw new Error('Không có audio track.');
            }
            clearTimeout(r.timer);
            clearTimeout(r.attemptTimer);
            micRequest = null;
            micButton.style.display = 'none';
            micStatus.textContent = 'Microphone đã sẵn sàng';
            diagnostic('MIC_GRANTED', {tracks:local.getAudioTracks().length});
            micUi(false);
            r.resolve(local);
        } catch (error) {
            if (micRequest !== r || r.attempt !== attempt) return;
            clearTimeout(r.attemptTimer);
            diagnostic('MIC_FAILED', {name:error.name, message:error.message});
            post({kind:'error', callId:r.callId, message:'Không mở được microphone: '+error.message});
            r.busy = false;
            micButton.style.display = '';
            micButton.classList.remove('accept');
            micButton.querySelector('span').textContent = 'Kết nối âm thanh';
            micButton.disabled = false;
            micStatus.textContent = '';
            micUi(true, 'Không thể kết nối microphone. Kiểm tra quyền truy cập và thử lại.');
        }
    }
    micButton.addEventListener('click', () => { void activateMic(false); });
    retryButton.addEventListener('click', () => { void activateMic(true); });
    const emit = (type, payload) => post({ kind: 'signal', callSessionId: id, signalType: type, payload });
    function stopRing() { /* Native Expo Audio owns ringtone playback. */ }
    function reset() {
        generation++;
        clearTimeout(earlyTimer); earlyTimer = null;
        if (earlyMic && earlyMic.local) earlyMic.local.getTracks().forEach(t => t.stop());
        earlyMic = null;
        cancelMic('Phiên gọi đã kết thúc.');
        stopRing();
        if (peer) peer.close();
        if (stream) stream.getTracks().forEach(t => t.stop());
        peer = null; stream = null; id = 0;
        audio.pause(); audio.srcObject = null;
        remoteIce = []; localIce = []; sdpSent = false; muted = false;
    }
    async function ring() { /* Compatibility no-op. */ }
    async function ensure(callId) {
        if (peer && id === callId) return peer;
        if (id && id !== callId) reset();
        stopRing(); id = callId;
        const token = generation;
        if (!window.isSecureContext || !navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
            throw new Error('WebView không có secure context hoặc quyền microphone.');
        }
        post({kind:'connection', callId, state:'PREPARING'});
        const local = await requestMic(callId, token);
        if (token !== generation || id !== callId) {
            local.getTracks().forEach(t => t.stop());
            throw new Error('Phiên gọi đã thay đổi.');
        }
        stream = local;
        let p;
        try {
            p = new RTCPeerConnection({ iceServers: [{ urls: 'stun:stun.l.google.com:19302' }, { urls: 'stun:stun1.l.google.com:19302' }] });
        peer = p;
        local.getAudioTracks().forEach(t => { t.enabled = !muted; p.addTrack(t, local); });
        } catch (error) { reset(); throw error; }
        diagnostic('PEER_CREATED', {senders:p.getSenders().length});
        p.onicecandidate = e => {
            if (peer !== p || !e.candidate) return;
            const candidate = e.candidate.toJSON();
            if (!sdpSent) { if (localIce.length < 256) localIce.push(candidate); }
            else emit('ICE_CANDIDATE', candidate);
        };
        p.ontrack = e => {
            if (peer !== p) return;
            audio.srcObject = e.streams[0] || new MediaStream([e.track]);
            audio.muted = false;
            diagnostic('REMOTE_TRACK', {trackKind:e.track.kind});
            const play = () => audio.play().then(() => diagnostic('AUDIO_PLAYING')).catch(error => {
                if (peer === p) post({kind:'error', callId, message:'Không phát được âm thanh: '+error.message});
            });
            e.track.onunmute = () => { if (peer === p && audio.paused) void play(); };
            void play();
        };
        p.onconnectionstatechange = () => {
            if (peer === p) post({ kind: 'connection', callId, state: p.connectionState.toUpperCase() });
        };
        p.oniceconnectionstatechange = () => { if (peer === p) diagnostic('ICE_STATE', {state:p.iceConnectionState}); };
        p.onicegatheringstatechange = () => { if (peer === p) diagnostic('ICE_GATHERING', {state:p.iceGatheringState}); };
        post({ kind: 'connection', callId, state: 'CONNECTING' });
        return p;
    }
    async function flush(p) {
        const candidates = remoteIce; remoteIce = [];
        for (const candidate of candidates) {
            if (peer !== p) return;
            try { await p.addIceCandidate(candidate); } catch (error) { diagnostic('ICE_ERROR', {message:error.message}); }
        }
    }
    async function description(p, type) {
        sdpSent = false; localIce = [];
        const d = type === 'OFFER' ? await p.createOffer() : await p.createAnswer();
        if (peer !== p) return;
        await p.setLocalDescription(d);
        if (peer !== p) return;
        emit(type, { type: p.localDescription.type, sdp: p.localDescription.sdp });
        diagnostic('LOCAL_SDP_SENT', {type});
        sdpSent = true;
        localIce.forEach(c => emit('ICE_CANDIDATE', c)); localIce = [];
    }
    async function execute(m) {
        const { command, callId, payload } = m;
        if (command === 'reset') { reset(); return; }
        if (command === 'stopRing') { stopRing(); return; }
        if (command === 'ring') { await ring(); return; }
        if (command === 'mute') {
            if (id !== callId || !stream) throw new Error('Microphone chưa sẵn sàng.');
            muted = !!payload; stream.getAudioTracks().forEach(t => t.enabled = !muted); return;
        }
        if (command === 'signal' && !payload) throw new Error('Tín hiệu không hợp lệ.');
        if (command === 'signal' && payload.signalType === 'ICE_CANDIDATE' && (!peer || !peer.remoteDescription)) {
            if (id && id !== callId) return;
            id = callId;
            if (remoteIce.length < 256 && payload.payload) remoteIce.push(payload.payload);
            return;
        }
        const p = await ensure(callId);
        if (peer !== p || id !== callId) throw new Error('Phiên gọi đã thay đổi.');
        if (command === 'prepare') return;
        if (command === 'offer') { await description(p, 'OFFER'); return; }
        if (command !== 'signal') return;
        const signal = payload;
        if (signal.signalType === 'OFFER') {
            if (p.signalingState !== 'stable') throw new Error('Trạng thái SDP không hợp lệ.');
            await p.setRemoteDescription(signal.payload);
            diagnostic('REMOTE_SDP_SET', {type:signal.signalType});
            if (peer !== p) return;
            await flush(p);
            if (peer === p) await description(p, 'ANSWER');
        } else if (signal.signalType === 'ANSWER') {
            if (p.signalingState !== 'have-local-offer') return;
            await p.setRemoteDescription(signal.payload);
            diagnostic('REMOTE_SDP_SET', {type:signal.signalType});
            if (peer === p) await flush(p);
        } else if (signal.signalType === 'ICE_CANDIDATE' && signal.payload) {
            await p.addIceCandidate(signal.payload);
        }
    }
    let queue = Promise.resolve();
    window.oceanRtc = m => {
        const done = error => post({ kind: 'ack', requestId: m.requestId, error });
        if (m.command === 'reset') { reset(); queue = Promise.resolve(); done(null); return; }
        if (m.command === 'stopRing') { stopRing(); done(null); return; }
        diagnostic('COMMAND_RECEIVED', {command:m.command, callId:m.callId});
        const token = generation;
        queue = queue.catch(() => {}).then(async () => {
            if (token !== generation) throw new Error('Phiên gọi đã đóng.');
            await execute(m);
        }).then(() => done(null), e => done(String(e.message || e)));
    };
    window.oceanAcceptConfig = config => {
        acceptConfig = config;
        if (micRequest || peer || earlyMic) return;
        if (config.incoming) {
            micButton.classList.add('accept');
            micButton.querySelector('span').textContent = 'Nhận cuộc gọi';
            micButton.style.display = '';
            micButton.disabled = !config.enabled;
            micStatus.textContent = '';
        } else {
            micButton.style.display = 'none';
            micStatus.textContent = '';
        }
    };
    window.addEventListener('pagehide', reset);
    post({ kind: 'ready', secure: !!window.isSecureContext, supported: !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia && window.RTCPeerConnection) });
})();
</script></body></html>`;

const SOURCE = { html: HTML, baseUrl: 'https://ocean.invalid/' };

type Pending = { resolve: () => void; reject: (error: Error) => void; timer: ReturnType<typeof setTimeout> };

const WebRtcEngine = forwardRef<WebRtcEngineRef, Props>(function WebRtcEngine(props, ref) {
    const web = useRef<React.ComponentRef<typeof WebView>>(null);
    const ready = useRef(false);
    const latestProps = useRef(props);
    latestProps.current = props;
    const sequence = useRef(0);
    const activeMicCall = useRef(0);
    const micReady = useRef(false);
    const pending = useRef(new Map<number, Pending>());
    useImperativeHandle(ref, () => ({
        run(command, callId, payload) {
            return new Promise<void>((resolve, reject) => {
                if (!ready.current || !web.current) {
                    reject(new Error('WebRTC WebView chưa sẵn sàng.'));
                    return;
                }
                const requestId = ++sequence.current;
                const timer = setTimeout(() => {
                    pending.current.delete(requestId);
                    reject(new Error('WebRTC xử lý quá thời gian.'));
                }, 70000);
                pending.current.set(requestId, { resolve, reject, timer });
                const message = JSON.stringify({ command, callId, payload, requestId });
                try {
                    if (command === 'reset') {
                        activeMicCall.current = 0;
                        micReady.current = false;

                    } else if ((command === 'prepare' || command === 'offer' || (command === 'signal' && (payload as CallSignal)?.signalType === 'OFFER')) && !micReady.current) {
                        activeMicCall.current = callId;

                    }
                    console.log('[Ocean RTC INJECTED]', command, callId);
                    web.current.injectJavaScript('window.oceanRtc(' + message + '); true;');
                } catch (error) {
                    clearTimeout(timer);
                    pending.current.delete(requestId);
                    reject(error instanceof Error ? error : new Error(String(error)));
                }
            });
        },
    }), []);
    useEffect(() => () => {
        for (const p of pending.current.values()) {
            clearTimeout(p.timer);
            p.reject(new Error('WebView đã đóng.'));
        }
        pending.current.clear();
    }, []);
    function syncAccept() {
        if (!ready.current || !web.current) return;
        const config = JSON.stringify({callId: props.callId, incoming: props.incoming, enabled: props.acceptEnabled});
        web.current.injectJavaScript('window.oceanAcceptConfig(' + config + '); true;');
    }
    useEffect(syncAccept, [props.callId, props.incoming, props.acceptEnabled]);
    function receive(event: WebViewMessageEvent) {
        try {
            const m = JSON.parse(event.nativeEvent.data);
            if (m.kind === 'accept') {
                if (Number(m.callId) !== Number(props.callId)) return;
                const callId = Number(m.callId);
                void props.onAccept(callId).then(ok => {
                    const latest = latestProps.current;
                    if (!ok && Number(latest.callId) === callId && latest.incoming) {
                        const config = JSON.stringify({callId, incoming: true, enabled: latest.acceptEnabled});
                        web.current?.injectJavaScript('window.oceanRtc({command:"reset",requestId:-1}); window.oceanAcceptConfig(' + config + '); true;');
                    }
                }).catch(error => props.onError(callId, String(error?.message || error)));
                return;
            }
            if (m.kind === 'end') {
                if (Number(m.callId) === Number(props.callId)) props.onEnd(Number(m.callId));
                return;
            }
            if (m.kind === 'mic-ui') {
                if (Number(m.callId) === Number(props.callId)) props.onMicPrompt(Number(m.callId), m.visible === true);
                console.log('[Ocean RTC MIC UI]', m.visible, m.callId);
                return;
            }
            if (m.kind === 'diagnostic') {
                console.log('[Ocean RTC DIAGNOSTIC]', m);
                if (m.stage === 'MIC_GRANTED' && Number(m.callId) === activeMicCall.current) {
                    micReady.current = true;

                }
                return;
            }
            if (m.kind === 'ready') {
                ready.current = m.secure === true && m.supported === true;
                syncAccept();
                props.onReady(ready.current);
                if (!ready.current) props.onError(0, 'WebView HTML nội bộ không hỗ trợ microphone/secure context.');
            } else if (m.kind === 'ack') {
                const p = pending.current.get(m.requestId);
                if (!p) return;
                pending.current.delete(m.requestId);
                clearTimeout(p.timer);
                if (m.error) p.reject(new Error(m.error)); else p.resolve();
            } else if (m.kind === 'signal') props.onSignal(m);
            else if (m.kind === 'connection') props.onConnection(m.callId, m.state);
            else if (m.kind === 'error') props.onError(m.callId, m.message);
        } catch (error) { console.warn('[Ocean RTC BRIDGE ERROR]', error); }
    }
    return (
        <View style={styles.engine}>
            <WebView
                ref={web}
                source={SOURCE}
                originWhitelist={['about:blank', 'https://ocean.invalid']}
                onShouldStartLoadWithRequest={request => request.url === 'about:blank' || request.url.startsWith('https://ocean.invalid/')}
                javaScriptEnabled
                allowsInlineMediaPlayback
                mediaPlaybackRequiresUserAction={false}
                mediaCapturePermissionGrantType="grant"
                scrollEnabled={false}
                bounces={false}
                textZoom={100}
                onMessage={receive}
                onError={() => { ready.current = false; props.onReady(false); props.onError(0, 'Không tải được WebRTC WebView.'); }}
                style={styles.web}
            />
        </View>
    );
});

const styles = StyleSheet.create({
    engine: { flex: 1, width: '100%', overflow: 'hidden', backgroundColor: 'transparent' },
    web: { flex: 1, backgroundColor: 'transparent' },
});
export default WebRtcEngine;
