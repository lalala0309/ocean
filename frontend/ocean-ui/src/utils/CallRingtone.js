let audioContext = null;
let activeNodes = [];

let requestedRingtone = null;
let ringtoneRequestVersion = 0;
let unlockListenersInstalled = false;

let playingSource = null;
let playingGain = null;
let pendingVersion = null;

const buffers = new Map();

const soundFiles = {
    INCOMING: "incoming-call.mp3",
    OUTGOING: "call-waiting.mp3",
};

// ==================================================
// AUDIO CONTEXT
// ==================================================

const getAudioContext = () => {
    if (!audioContext) {
        const AudioContextClass =
            window.AudioContext ||
            window.webkitAudioContext;

        if (!AudioContextClass) {
            throw new Error(
                "Trình duyệt không hỗ trợ Web Audio API"
            );
        }

        audioContext = new AudioContextClass();
    }

    return audioContext;
};

const resumeAudioContext = async () => {
    const context = getAudioContext();

    if (
        context.state !== "running" &&
        context.state !== "closed"
    ) {
        await context.resume();
    }

    return context;
};

// ==================================================
// QUẢN LÝ NODE ÂM THANH
// ==================================================

const stopActiveNodes = () => {
    activeNodes.forEach((node) => {
        try {
            node.stop();
        } catch {}

        try {
            node.disconnect();
        } catch {}
    });

    activeNodes = [];
};

const stopLoop = () => {
    const source = playingSource;
    const gain = playingGain;

    playingSource = null;
    playingGain = null;

    if (source) {
        try {
            source.stop();
        } catch {}

        try {
            source.disconnect();
        } catch {}
    }

    if (gain) {
        try {
            gain.disconnect();
        } catch {}
    }
};

// ==================================================
// TẢI FILE MP3
// ==================================================

const loadBuffer = (kind) => {
    if (!buffers.has(kind)) {
        const base = (
            import.meta.env.BASE_URL || "/"
        ).replace(/\/?$/, "/");

        const url =
            `${base}sounds/${soundFiles[kind]}`;

        const task = fetch(url)
            .then((response) => {
                if (!response.ok) {
                    throw new Error(
                        `Không tải được âm thanh: ${url}`
                    );
                }

                const contentType =
                    response.headers.get("content-type") || "";

                if (contentType.includes("text/html")) {
                    throw new Error(
                        `Không tìm thấy file MP3: ${url}`
                    );
                }

                return response.arrayBuffer();
            })
            .then((data) => {
                return getAudioContext().decodeAudioData(data);
            })
            .catch((error) => {
                buffers.delete(kind);
                throw error;
            });

        buffers.set(kind, task);
    }

    return buffers.get(kind);
};

// ==================================================
// PHÁT CHUÔNG CUỘC GỌI
// ==================================================

const beginRequestedRingtone = async () => {
    const kind = requestedRingtone;
    const version = ringtoneRequestVersion;
    const context = getAudioContext();

    if (
        !kind ||
        context.state !== "running" ||
        playingSource ||
        pendingVersion === version
    ) {
        return false;
    }

    pendingVersion = version;

    try {
        const buffer = await loadBuffer(kind);

        // Cuộc gọi có thể đã kết thúc trong lúc tải MP3.
        if (
            version !== ringtoneRequestVersion ||
            requestedRingtone !== kind ||
            context.state !== "running"
        ) {
            return false;
        }

        const source = context.createBufferSource();
        const gain = context.createGain();

        source.buffer = buffer;
        source.loop = true;

        // Chuông đến lớn hơn tiếng chuông chờ.
        gain.gain.value =
            kind === "INCOMING" ? 0.85 : 0.55;

        source.connect(gain);
        gain.connect(context.destination);

        source.onended = () => {
            if (playingSource === source) {
                playingSource = null;
                playingGain = null;
            }

            try {
                source.disconnect();
                gain.disconnect();
            } catch {}
        };

        source.start();

        playingSource = source;
        playingGain = gain;

        return true;
    } catch (error) {
        console.warn(
            "[CALL AUDIO] Không phát được chuông:",
            error
        );

        return false;
    } finally {
        if (pendingVersion === version) {
            pendingVersion = null;
        }
    }
};

// ==================================================
// MỞ KHÓA ÂM THANH TRÌNH DUYỆT
// ==================================================

export const unlockCallAudio = async () => {
    try {
        const context = await resumeAudioContext();

        if (context.state !== "running") {
            return false;
        }

        if (requestedRingtone) {
            void beginRequestedRingtone();
        }

        return true;
    } catch (error) {
        console.warn(
            "[CALL AUDIO] Không thể mở khóa âm thanh:",
            error
        );

        return false;
    }
};

const installUnlockListeners = () => {
    if (
        typeof window === "undefined" ||
        typeof document === "undefined" ||
        unlockListenersInstalled
    ) {
        return;
    }

    unlockListenersInstalled = true;

    const handleUserInteraction = () => {
        if (
            audioContext?.state !== "running" ||
            (requestedRingtone && !playingSource)
        ) {
            void unlockCallAudio();
        }
    };

    window.addEventListener(
        "pointerdown",
        handleUserInteraction,
        { passive: true }
    );

    window.addEventListener(
        "touchstart",
        handleUserInteraction,
        { passive: true }
    );

    window.addEventListener(
        "keydown",
        handleUserInteraction
    );

    window.addEventListener(
        "focus",
        handleUserInteraction
    );

    document.addEventListener(
        "visibilitychange",
        () => {
            if (document.visibilityState === "visible") {
                handleUserInteraction();
            }
        }
    );
};

// ==================================================
// DỪNG CHUÔNG
// ==================================================

export const stopCallRingtone = () => {
    ringtoneRequestVersion += 1;
    requestedRingtone = null;

    stopLoop();
    stopActiveNodes();
};

// ==================================================
// BẮT ĐẦU PHÁT CHUÔNG
// ==================================================

const startRingtone = async (kind) => {
    // Không phát lại từ đầu nếu đang phát đúng loại chuông.
    if (requestedRingtone === kind) {
        void unlockCallAudio();
        return;
    }

    stopCallRingtone();

    requestedRingtone = kind;

    const version = ringtoneRequestVersion;

    // Tải trước âm thanh.
    void loadBuffer(kind).catch((error) => {
        console.warn("[CALL AUDIO]", error);
    });

    try {
        const context = await resumeAudioContext();

        if (
            version === ringtoneRequestVersion &&
            requestedRingtone === kind &&
            context.state === "running"
        ) {
            await beginRequestedRingtone();
        }
    } catch (error) {
        console.warn(
            "[CALL AUDIO] Đang chờ tương tác để phát chuông:",
            error
        );
    }
};

// Chuông bên nhận.
export const startIncomingRingtone = () => {
    return startRingtone("INCOMING");
};

// Tiếng chuông chờ bên gọi.
export const startOutgoingRingtone = () => {
    return startRingtone("OUTGOING");
};

// ==================================================
// ÂM THANH NGẮN KHI NHẬN VÀ KẾT THÚC CUỘC GỌI
// ==================================================

const createTone = ({
    frequency,
    startTime,
    duration,
    volume,
    type = "sine",
}) => {
    const context = getAudioContext();

    if (context.state !== "running") {
        return;
    }

    const oscillator = context.createOscillator();
    const gainNode = context.createGain();

    oscillator.type = type;

    oscillator.frequency.setValueAtTime(
        frequency,
        startTime
    );

    gainNode.gain.setValueAtTime(
        0,
        startTime
    );

    gainNode.gain.linearRampToValueAtTime(
        volume,
        startTime + 0.025
    );

    gainNode.gain.setValueAtTime(
        volume,
        startTime + Math.max(duration - 0.06, 0.04)
    );

    gainNode.gain.linearRampToValueAtTime(
        0,
        startTime + duration
    );

    oscillator.connect(gainNode);
    gainNode.connect(context.destination);

    activeNodes.push(oscillator);

    oscillator.onended = () => {
        activeNodes = activeNodes.filter(
            (node) => node !== oscillator
        );

        try {
            oscillator.disconnect();
            gainNode.disconnect();
        } catch {}
    };

    oscillator.start(startTime);
    oscillator.stop(startTime + duration + 0.02);
};

// ==================================================
// ÂM THANH NHẬN CUỘC GỌI
// ==================================================

export const playCallConnectedSound = async () => {
    stopCallRingtone();

    const version = ringtoneRequestVersion;

    try {
        const context = await resumeAudioContext();

        if (
            version !== ringtoneRequestVersion ||
            context.state !== "running"
        ) {
            return;
        }

        const now = context.currentTime + 0.02;

        createTone({
            frequency: 880,
            startTime: now,
            duration: 0.1,
            volume: 0.06,
        });

        createTone({
            frequency: 1175,
            startTime: now + 0.11,
            duration: 0.12,
            volume: 0.055,
        });
    } catch (error) {
        console.warn(
            "[CALL AUDIO] Không phát được âm nhận cuộc gọi:",
            error
        );
    }
};

// ==================================================
// ÂM THANH KẾT THÚC CUỘC GỌI
// ==================================================

export const playCallEndedSound = async () => {
    stopCallRingtone();

    const version = ringtoneRequestVersion;

    try {
        const context = await resumeAudioContext();

        if (
            version !== ringtoneRequestVersion ||
            context.state !== "running"
        ) {
            return;
        }

        const now = context.currentTime + 0.02;

        createTone({
            frequency: 620,
            startTime: now,
            duration: 0.13,
            volume: 0.055,
        });

        createTone({
            frequency: 420,
            startTime: now + 0.14,
            duration: 0.2,
            volume: 0.05,
        });
    } catch (error) {
        console.warn(
            "[CALL AUDIO] Không phát được âm kết thúc:",
            error
        );
    }
};

// ==================================================
// KIỂM TRA TRẠNG THÁI ÂM THANH
// ==================================================

export const getCallAudioState = () => ({
    requestedRingtone,

    contextState:
        audioContext?.state || "NOT_CREATED",

    hasTimer:
        playingSource !== null,

    activeNodeCount:
        activeNodes.length,
});

installUnlockListeners();