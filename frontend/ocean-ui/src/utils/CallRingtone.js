let audioContext = null;
let ringtoneTimer = null;
let activeNodes = [];

/*
 * Loại chuông frontend đang cần phát:
 * - INCOMING: chuông cuộc gọi đến
 * - OUTGOING: nhạc chờ gọi đi
 * - null: không cần phát chuông
 *
 * Biến này rất quan trọng khi reload:
 * nếu trình duyệt chặn autoplay, hệ thống vẫn nhớ
 * loại chuông cần phát và phát lại sau thao tác đầu tiên.
 */
let requestedRingtone = null;

/*
 * Dùng để ngăn các hàm async cũ tự bật chuông lại
 * sau khi stopCallRingtone() đã được gọi.
 */
let ringtoneRequestVersion = 0;

/*
 * Các listener mở khóa âm thanh chỉ cần đăng ký một lần.
 */
let unlockListenersInstalled = false;

const getAudioContext = () => {
  if (!audioContext) {
    const AudioContextClass =
      window.AudioContext
      || window.webkitAudioContext;

    if (!AudioContextClass) {
      throw new Error(
        "Trình duyệt không hỗ trợ Web Audio API",
      );
    }

    audioContext =
      new AudioContextClass();
  }

  return audioContext;
};

const rememberNode = (node) => {
  activeNodes.push(node);

  node.onended = () => {
    activeNodes =
      activeNodes.filter(
        (item) => item !== node,
      );
  };
};

const stopActiveNodes = () => {
  activeNodes.forEach((node) => {
    try {
      node.stop();
    } catch {
      /*
       * Node có thể đã dừng.
       */
    }

    try {
      node.disconnect();
    } catch {
      /*
       * Node có thể đã disconnect.
       */
    }
  });

  activeNodes = [];
};

const clearRingtoneTimer = () => {
  if (ringtoneTimer !== null) {
    window.clearInterval(
      ringtoneTimer,
    );

    ringtoneTimer = null;
  }
};

const createTone = ({
  frequency,
  startTime,
  duration,
  volume,
  type = "sine",
}) => {
  const context =
    getAudioContext();

  /*
   * Không tạo oscillator nếu AudioContext
   * vẫn chưa thực sự chạy.
   */
  if (context.state !== "running") {
    return;
  }

  const oscillator =
    context.createOscillator();

  const gainNode =
    context.createGain();

  oscillator.type = type;

  oscillator.frequency
    .setValueAtTime(
      frequency,
      startTime,
    );

  gainNode.gain
    .setValueAtTime(
      0,
      startTime,
    );

  gainNode.gain
    .linearRampToValueAtTime(
      volume,
      startTime + 0.025,
    );

  gainNode.gain
    .setValueAtTime(
      volume,
      startTime
      + Math.max(
        duration - 0.06,
        0.04,
      ),
    );

  gainNode.gain
    .linearRampToValueAtTime(
      0,
      startTime + duration,
    );

  oscillator.connect(
    gainNode,
  );

  gainNode.connect(
    context.destination,
  );

  oscillator.start(
    startTime,
  );

  oscillator.stop(
    startTime
    + duration
    + 0.02,
  );

  rememberNode(
    oscillator,
  );
};

const playIncomingPattern = () => {
  const context =
    getAudioContext();

  if (context.state !== "running") {
    return;
  }

  const now =
    context.currentTime + 0.03;

  /*
   * Nhịp chuông gọi đến:
   * ting — tuốt, tuốt
   */
  createTone({
    frequency: 1050,
    startTime: now,
    duration: 0.12,
    volume: 0.09,
    type: "sine",
  });

  createTone({
    frequency: 720,
    startTime: now + 0.32,
    duration: 0.22,
    volume: 0.085,
    type: "triangle",
  });

  createTone({
    frequency: 720,
    startTime: now + 0.62,
    duration: 0.22,
    volume: 0.085,
    type: "triangle",
  });
};

const playOutgoingPattern = () => {
  const context =
    getAudioContext();

  if (context.state !== "running") {
    return;
  }

  const now =
    context.currentTime + 0.03;

  createTone({
    frequency: 950,
    startTime: now,
    duration: 0.11,
    volume: 0.055,
    type: "sine",
  });

  createTone({
    frequency: 650,
    startTime: now + 0.3,
    duration: 0.2,
    volume: 0.05,
    type: "triangle",
  });

  createTone({
    frequency: 650,
    startTime: now + 0.58,
    duration: 0.2,
    volume: 0.05,
    type: "triangle",
  });
};

const playConnectedPattern = () => {
  const context =
    getAudioContext();

  if (context.state !== "running") {
    return;
  }

  const now =
    context.currentTime + 0.02;

  createTone({
    frequency: 880,
    startTime: now,
    duration: 0.1,
    volume: 0.06,
    type: "sine",
  });

  createTone({
    frequency: 1175,
    startTime: now + 0.11,
    duration: 0.12,
    volume: 0.055,
    type: "sine",
  });
};

const playEndedPattern = () => {
  const context =
    getAudioContext();

  if (context.state !== "running") {
    return;
  }

  const now =
    context.currentTime + 0.02;

  createTone({
    frequency: 620,
    startTime: now,
    duration: 0.13,
    volume: 0.055,
    type: "sine",
  });

  createTone({
    frequency: 420,
    startTime: now + 0.14,
    duration: 0.2,
    volume: 0.05,
    type: "sine",
  });
};

const resumeAudioContext = async () => {
  const context =
    getAudioContext();

  if (context.state === "suspended") {
    await context.resume();
  }

  return context;
};

/*
 * Bắt đầu timer sau khi chắc chắn AudioContext
 * đã ở trạng thái running.
 */
const beginRequestedRingtone = () => {
  clearRingtoneTimer();
  stopActiveNodes();

  const context =
    getAudioContext();

  if (context.state !== "running") {
    return false;
  }

  if (requestedRingtone === "INCOMING") {
    playIncomingPattern();

    ringtoneTimer =
      window.setInterval(
        () => {
          if (
            requestedRingtone
            !== "INCOMING"
          ) {
            return;
          }

          playIncomingPattern();
        },
        1800,
      );

    return true;
  }

  if (requestedRingtone === "OUTGOING") {
    playOutgoingPattern();

    ringtoneTimer =
      window.setInterval(
        () => {
          if (
            requestedRingtone
            !== "OUTGOING"
          ) {
            return;
          }

          playOutgoingPattern();
        },
        1900,
      );

    return true;
  }

  return false;
};

/*
 * Hàm được gọi sau click, touch hoặc nhấn phím.
 *
 * Đây là thời điểm trình duyệt thường cho phép
 * AudioContext chạy lại sau reload.
 */
export const unlockCallAudio = async () => {
  try {
    const context =
      await resumeAudioContext();

    if (context.state !== "running") {
      return false;
    }

    if (requestedRingtone) {
      beginRequestedRingtone();
    }

    return true;
  } catch (error) {
    console.warn(
      "[CALL AUDIO] Không thể mở khóa âm thanh:",
      error,
    );

    return false;
  }
};

const installUnlockListeners = () => {
  if (unlockListenersInstalled) {
    return;
  }

  unlockListenersInstalled = true;

  const handleUserInteraction = () => {
    unlockCallAudio();
  };

  /*
   * Không dùng once: true.
   *
   * Một số trình duyệt có thể vẫn chặn lần đầu,
   * nên listener tiếp tục tồn tại để thử lại.
   */
  window.addEventListener(
    "pointerdown",
    handleUserInteraction,
    {
      passive: true,
    },
  );

  window.addEventListener(
    "touchstart",
    handleUserInteraction,
    {
      passive: true,
    },
  );

  window.addEventListener(
    "keydown",
    handleUserInteraction,
  );

  /*
   * Khi người dùng quay lại tab đang gọi,
   * thử resume và phát chuông lại.
   */
  document.addEventListener(
    "visibilitychange",
    () => {
      if (
        document.visibilityState
        === "visible"
      ) {
        unlockCallAudio();
      }
    },
  );

  /*
   * Trường hợp cửa sổ được focus trở lại.
   */
  window.addEventListener(
    "focus",
    () => {
      unlockCallAudio();
    },
  );
};

installUnlockListeners();

export const startIncomingRingtone =
  async () => {
    /*
     * Tăng version để vô hiệu hóa
     * các request phát chuông cũ.
     */
    ringtoneRequestVersion += 1;

    const currentVersion =
      ringtoneRequestVersion;

    requestedRingtone =
      "INCOMING";

    clearRingtoneTimer();
    stopActiveNodes();

    try {
      const context =
        await resumeAudioContext();

      /*
       * Trong lúc await, cuộc gọi có thể đã kết thúc.
       */
      if (
        currentVersion
        !== ringtoneRequestVersion
        || requestedRingtone
        !== "INCOMING"
      ) {
        return;
      }

      if (context.state === "running") {
        beginRequestedRingtone();

        return;
      }

      console.warn(
        "[CALL AUDIO] Chuông gọi đến đang chờ người dùng tương tác để phát",
      );
    } catch (error) {
      /*
       * Không xóa requestedRingtone.
       *
       * Khi người dùng click sau reload,
       * unlockCallAudio() sẽ thử phát lại.
       */
      console.warn(
        "[CALL AUDIO] Trình duyệt đang chặn chuông gọi đến. Chuông sẽ phát sau khi người dùng tương tác:",
        error,
      );
    }
  };

export const startOutgoingRingtone =
  async () => {
    ringtoneRequestVersion += 1;

    const currentVersion =
      ringtoneRequestVersion;

    requestedRingtone =
      "OUTGOING";

    clearRingtoneTimer();
    stopActiveNodes();

    try {
      const context =
        await resumeAudioContext();

      if (
        currentVersion
        !== ringtoneRequestVersion
        || requestedRingtone
        !== "OUTGOING"
      ) {
        return;
      }

      if (context.state === "running") {
        beginRequestedRingtone();

        return;
      }

      console.warn(
        "[CALL AUDIO] Nhạc chờ đang chờ người dùng tương tác để phát",
      );
    } catch (error) {
      console.warn(
        "[CALL AUDIO] Trình duyệt đang chặn nhạc chờ. Nhạc sẽ phát sau khi người dùng tương tác:",
        error,
      );
    }
  };

export const playCallConnectedSound =
  async () => {
    stopCallRingtone();

    try {
      const context =
        await resumeAudioContext();

      if (context.state === "running") {
        playConnectedPattern();
      }
    } catch (error) {
      console.warn(
        "[CALL AUDIO] Không phát được âm nhận cuộc gọi:",
        error,
      );
    }
  };

export const playCallEndedSound =
  async () => {
    stopCallRingtone();

    try {
      const context =
        await resumeAudioContext();

      if (context.state === "running") {
        playEndedPattern();
      }
    } catch (error) {
      console.warn(
        "[CALL AUDIO] Không phát được âm kết thúc:",
        error,
      );
    }
  };

export const stopCallRingtone = () => {
  /*
   * Vô hiệu hóa mọi startIncomingRingtone hoặc
   * startOutgoingRingtone đang chờ resume().
   */
  ringtoneRequestVersion += 1;

  requestedRingtone = null;

  clearRingtoneTimer();
  stopActiveNodes();
};

/*
 * Dùng để kiểm tra khi debug.
 */
export const getCallAudioState = () => ({
  requestedRingtone,
  contextState:
    audioContext?.state
    || "NOT_CREATED",

  hasTimer:
    ringtoneTimer !== null,

  activeNodeCount:
    activeNodes.length,
});