import LiveTrackingMap from "../../components/map/LiveTrackingMap";

export default function CustomerLiveMapPage() {
  return (
    <div style={{ padding: 20 }}>
      <LiveTrackingMap
        bookingId={1}
        role="CUSTOMER"
      />
    </div>
  );
}