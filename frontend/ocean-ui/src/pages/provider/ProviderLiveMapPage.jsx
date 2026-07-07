import LiveTrackingMap from "../../components/map/LiveTrackingMap";

export default function ProviderLiveMapPage() {
  const role = localStorage.getItem("role");

  return (
    <div style={{ padding: 20 }}>
      <LiveTrackingMap
        bookingId={1}
        role={role}
      />
    </div>
  );
}