import { Client } from "@stomp/stompjs";
import SockJS from "sockjs-client/dist/sockjs";
import { API_BASE_URL } from "./apiClient";

let stompClient = null;
let subscription = null;

const WS_URL = `${API_BASE_URL.replace(/\/$/, "")}/ws-map`;

/**
 * Kết nối WebSocket theo dõi vị trí của một booking.
 */
export function connectMapSocket({
  token,
  bookingId,
  onLocation,
  onConnected,
  onError,
}) {
  if (!token) {
    const error = new Error(
      "Thiếu token khi kết nối WebSocket"
    );

    console.error(error);
    onError?.(error);
    return;
  }

  if (
    bookingId === undefined ||
    bookingId === null ||
    bookingId === ""
  ) {
    const error = new Error(
      "bookingId không hợp lệ"
    );

    console.error(error);
    onError?.(error);
    return;
  }

  /*
   * Đóng kết nối cũ trước khi tạo kết nối mới.
   */
  if (stompClient) {
    try {
      subscription?.unsubscribe?.();
      subscription = null;

      stompClient.deactivate();
    } catch (error) {
      console.warn(
        "Không thể đóng WebSocket cũ:",
        error
      );
    }

    stompClient = null;
  }

  const normalizedBookingId =
    Number(bookingId);

  stompClient = new Client({
    webSocketFactory: () =>
      new SockJS(WS_URL),

    connectHeaders: {
      Authorization: `Bearer ${token}`,
    },

    reconnectDelay: 3000,

    debug: (message) => {
      console.log(
        "[MAP STOMP]",
        message
      );
    },

    onConnect: () => {
      console.log(
        "Map WebSocket connected"
      );

      if (
        !stompClient ||
        !stompClient.connected
      ) {
        return;
      }

      subscription =
        stompClient.subscribe(
          `/topic/tracking/${normalizedBookingId}`,
          (message) => {
            try {
              console.log(
                "NHẬN MESSAGE TỪ TOPIC:",
                message.body
              );

              if (
                message.body ===
                "TRACKING_STOPPED"
              ) {
                onLocation?.({
                  stopped: true,
                });

                return;
              }

              const data =
                JSON.parse(
                  message.body
                );

              onLocation?.(data);
            } catch (error) {
              console.error(
                "Không parse được dữ liệu GPS:",
                error
              );

              onError?.(error);
            }
          }
        );

      onConnected?.();
    },

    onStompError: (frame) => {
      console.error(
        "STOMP ERROR:",
        frame
      );

      onError?.(frame);
    },

    onWebSocketError: (error) => {
      console.error(
        "WEBSOCKET ERROR:",
        error
      );

      onError?.(error);
    },

    onDisconnect: () => {
      console.log(
        "Map WebSocket disconnected"
      );
    },
  });

  stompClient.activate();
}

/**
 * Gửi GPS lên map-service.
 *
 * source:
 * - REAL: GPS thật
 * - DEMO: GPS mô phỏng
 */
export function sendGpsLocation({
  bookingId,
  latitude,
  longitude,
  accuracy = null,
  speed = null,
  heading = null,
  source = "REAL",
}) {
  if (
    !stompClient ||
    !stompClient.connected
  ) {
    console.warn(
      "WebSocket chưa connected"
    );

    return false;
  }

  const normalizedBookingId =
    Number(bookingId);

  const normalizedLatitude =
    Number(latitude);

  const normalizedLongitude =
    Number(longitude);

  if (
    !Number.isFinite(
      normalizedBookingId
    ) ||
    !Number.isFinite(
      normalizedLatitude
    ) ||
    !Number.isFinite(
      normalizedLongitude
    )
  ) {
    console.warn(
      "Dữ liệu GPS không hợp lệ:",
      {
        bookingId,
        latitude,
        longitude,
      }
    );

    return false;
  }

  const normalizedSource =
    String(source || "REAL")
      .trim()
      .toUpperCase();

  if (
    normalizedSource !== "REAL" &&
    normalizedSource !== "DEMO"
  ) {
    console.warn(
      "source GPS không hợp lệ:",
      source
    );

    return false;
  }

  const payload = {
    bookingId:
      normalizedBookingId,

    latitude:
      normalizedLatitude,

    longitude:
      normalizedLongitude,

    accuracy:
      accuracy === undefined ||
      accuracy === null
        ? null
        : Number(accuracy),

    speed:
      speed === undefined ||
      speed === null
        ? null
        : Number(speed),

    heading:
      heading === undefined ||
      heading === null
        ? null
        : Number(heading),

    source:
      normalizedSource,
  };

  console.log(
    "GỬI GPS QUA WEBSOCKET:",
    payload
  );

  stompClient.publish({
    destination:
      "/app/tracking/location",

    body:
      JSON.stringify(payload),
  });

  return true;
}

/**
 * Ngắt kết nối Map WebSocket.
 */
export function disconnectMapSocket() {
  if (!stompClient) {
    return;
  }

  try {
    subscription?.unsubscribe?.();
    subscription = null;

    stompClient.deactivate();
  } catch (error) {
    console.warn(
      "Lỗi khi ngắt Map WebSocket:",
      error
    );
  } finally {
    stompClient = null;
  }
}