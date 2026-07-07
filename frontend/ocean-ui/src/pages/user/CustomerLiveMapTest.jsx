import { useEffect, useState } from "react";
import { connectMapSocket, disconnectMapSocket } from "../../api/mapTrackingSocket";

export default function CustomerLiveMapTest({ bookingId }) {
  const [status, setStatus] = useState("Chưa kết nối");
  const [location, setLocation] = useState(null);

  useEffect(() => {
    const token = localStorage.getItem("token");

    connectMapSocket({
      token,
      bookingId,

      onConnected: () => {
        setStatus("Đã kết nối WebSocket");
      },

      onLocation: (data) => {
        console.log("CUSTOMER NHẬN GPS:", data);
        setLocation(data);
      },

      onError: () => {
        setStatus("Lỗi WebSocket");
      },
    });

    return () => {
      disconnectMapSocket();
    };
  }, [bookingId]);

  return (
    <div style={{ padding: 20 }}>
      <h2>Customer Live Map Test</h2>

      <p>Booking ID: {bookingId}</p>
      <p>Trạng thái: {status}</p>

      {location ? (
        <div>
          <p>Mover User ID: {location.moverUserId}</p>
          <p>Latitude: {location.latitude}</p>
          <p>Longitude: {location.longitude}</p>
          <p>Updated At: {location.updatedAt}</p>
        </div>
      ) : (
        <p>Chưa nhận GPS realtime</p>
      )}
    </div>
  );
}