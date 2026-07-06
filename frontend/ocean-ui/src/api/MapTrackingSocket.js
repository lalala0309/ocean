import { Client } from "@stomp/stompjs";
import SockJS from "sockjs-client/dist/sockjs";

let stompClient = null;

// Test trực tiếp map-service, không đi qua gateway để tránh lỗi CORS gateway
const WS_URL = "http://localhost:8088/ws-map";

export function connectMapSocket({
  token,
  bookingId,
  onLocation,
  onConnected,
  onError,
}) {
  console.log("WS_URL:", WS_URL);
  console.log("TOKEN GỬI WS:", token);
  console.log("BOOKING SUBSCRIBE:", bookingId);

  stompClient = new Client({
    webSocketFactory: () => new SockJS(WS_URL),

    connectHeaders: {
      Authorization: `Bearer ${token}`,
    },

    reconnectDelay: 3000,

    onConnect: () => {
      console.log("Map WebSocket connected");

      stompClient.subscribe(`/topic/tracking/${bookingId}`, (message) => {
        console.log("NHẬN MESSAGE TỪ TOPIC:", message.body);

        if (message.body === "TRACKING_STOPPED") {
          onLocation?.({ stopped: true });
          return;
        }

        const data = JSON.parse(message.body);
        onLocation?.(data);
      });

      onConnected?.();
    },

    onStompError: (frame) => {
      console.error("STOMP ERROR:", frame);
      onError?.(frame);
    },

    onWebSocketError: (error) => {
      console.error("WEBSOCKET ERROR:", error);
      onError?.(error);
    },
  });

  stompClient.activate();
}

export function sendGpsLocation({
  bookingId,
  latitude,
  longitude,
  speed,
  heading,
}) {
  console.log("===== SEND GPS =====");
  console.log({
    bookingId,
    latitude,
    longitude,
    speed,
    heading,
  });

  if (!stompClient) {
    console.warn("stompClient null");
    return;
  }

  if (!stompClient.connected) {
    console.warn("WebSocket chưa connected");
    return;
  }

  stompClient.publish({
    destination: "/app/tracking/location",
    body: JSON.stringify({
      bookingId,
      latitude,
      longitude,
      speed,
      heading,
    }),
  });

  console.log("Publish thành công");
}

export function disconnectMapSocket() {
  if (!stompClient) return;

  stompClient.deactivate();
  stompClient = null;

  console.log("Map WebSocket disconnected");
}