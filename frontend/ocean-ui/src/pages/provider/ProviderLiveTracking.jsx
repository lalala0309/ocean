import { useEffect, useRef, useState } from "react";
import {
  connectMapSocket,
  disconnectMapSocket,
  sendGpsLocation,
} from "../../api/mapTrackingSocket";

export default function ProviderLiveTracking({ bookingId }) {
  const [status, setStatus] = useState("Chưa kết nối");
  const [lastLocation, setLastLocation] = useState(null);

  const watchIdRef = useRef(null);
  const lastSendTimeRef = useRef(0);

  useEffect(() => {
    const token = localStorage.getItem("token");

    console.log("TOKEN TRONG PROVIDER LIVE:", token);

    if (!token) {
      setStatus("Chưa đăng nhập");
      return;
    }

    connectMapSocket({
      token,
      bookingId,

      onConnected: () => {
        console.log("BẮT ĐẦU WATCH GPS");
        setStatus("Đã kết nối WebSocket");
        startWatchGps();
      },

      onLocation: (data) => {
        console.log("PROVIDER NHẬN LẠI REALTIME:", data);
      },

      onError: (error) => {
        console.error("LỖI WS:", error);
        setStatus("Lỗi WebSocket");
      },
    });

    return () => {
      stopWatchGps();
      disconnectMapSocket();
    };
  }, [bookingId]);

  const startWatchGps = () => {
    if (!navigator.geolocation) {
      setStatus("Trình duyệt không hỗ trợ GPS");
      return;
    }

    watchIdRef.current = navigator.geolocation.watchPosition(
      (position) => {
        const now = Date.now();

        // Chỉ gửi mỗi 3 giây/lần, tránh spam Redis/WebSocket
        if (now - lastSendTimeRef.current < 3000) {
          return;
        }

        lastSendTimeRef.current = now;

        const payload = {
          bookingId,
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
          speed: position.coords.speed,
          heading: position.coords.heading,
        };

        console.log("GPS PAYLOAD CHUẨN BỊ GỬI:", payload);

        setLastLocation(payload);

        sendGpsLocation(payload);
      },
      (error) => {
        console.error("LỖI LẤY GPS:", error);
        setStatus("Không lấy được GPS");
      },
      {
        enableHighAccuracy: true,
        maximumAge: 2000,
        timeout: 10000,
      }
    );
  };

  const stopWatchGps = () => {
    if (watchIdRef.current !== null) {
      navigator.geolocation.clearWatch(watchIdRef.current);
      watchIdRef.current = null;
    }
  };

  return (
    <div style={{ padding: 20 }}>
      <h2>Provider Live Tracking Test</h2>

      <p>Booking ID: {bookingId}</p>
      <p>Trạng thái: {status}</p>

      {lastLocation ? (
        <div>
          <p>Latitude: {lastLocation.latitude}</p>
          <p>Longitude: {lastLocation.longitude}</p>
          <p>Speed: {lastLocation.speed ?? "Không có"}</p>
          <p>Heading: {lastLocation.heading ?? "Không có"}</p>
        </div>
      ) : (
        <p>Chưa gửi GPS</p>
      )}
    </div>
  );
}