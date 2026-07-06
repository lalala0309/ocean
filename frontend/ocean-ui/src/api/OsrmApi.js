/**
 * Gọi OSRM public để lấy tuyến đường thật.
 *
 * OSRM dùng format:
 * longitude,latitude
 *
 * Leaflet dùng:
 * latitude,longitude
 */
export const getRouteFromOSRM = async ({
  fromLatitude,
  fromLongitude,
  toLatitude,
  toLongitude,
}) => {
  const url =
    `https://router.project-osrm.org/route/v1/driving/` +
    `${fromLongitude},${fromLatitude};${toLongitude},${toLatitude}` +
    `?overview=full&geometries=geojson`;

  const response = await fetch(url);

  if (!response.ok) {
    throw new Error("Không gọi được OSRM");
  }

  const data = await response.json();
  const route = data.routes?.[0];

  if (!route) {
    throw new Error("Không tìm thấy tuyến đường");
  }

  const polyline = route.geometry.coordinates.map(([lng, lat]) => [lat, lng]);

  return {
    polyline,
    distanceMeters: route.distance,
    durationSeconds: route.duration,
  };
};