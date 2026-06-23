import { Navigation } from "lucide-react";
import { useEffect, useRef, useState } from "react";

export default function DirectionMap({
  startPoint,
  endPoint,
  height = "560px",
}) {
  const mapRef = useRef(null);
  const mapInstance = useRef(null);
  const startFeatureRef = useRef(null);
  const endFeatureRef = useRef(null);
  const routeFeatureRef = useRef(null);

  const [olLoaded, setOlLoaded] = useState(false);
  const [routeInfo, setRouteInfo] = useState(null);
  const [routeError, setRouteError] = useState("");

  useEffect(() => {
    if (window.ol) {
      setOlLoaded(true);
      return;
    }

    const css = document.createElement("link");
    css.rel = "stylesheet";
    css.href = "https://cdn.jsdelivr.net/npm/ol@v8.2.0/ol.css";
    document.head.appendChild(css);

    const js = document.createElement("script");
    js.src = "https://cdn.jsdelivr.net/npm/ol@v8.2.0/dist/ol.js";
    js.async = true;
    js.onload = () => setOlLoaded(true);
    document.body.appendChild(js);

    return () => {
      document.head.contains(css) && document.head.removeChild(css);
      document.body.contains(js) && document.body.removeChild(js);
    };
  }, []);

  useEffect(() => {
    if (!olLoaded || !mapRef.current || !window.ol) return;

    const ol = window.ol;

    const center = ol.proj.fromLonLat([
      startPoint?.lon || 105.8631939945425,
      startPoint?.lat || 9.67663662600452,
    ]);

    const vectorSource = new ol.source.Vector();

    const routeFeature = new ol.Feature({
      geometry: new ol.geom.LineString([]),
    });

    routeFeature.setStyle(
      new ol.style.Style({
        stroke: new ol.style.Stroke({
          color: "#2F416D",
          width: 6,
        }),
      })
    );

    const startFeature = new ol.Feature({
      geometry: new ol.geom.Point(center),
    });

    startFeature.setStyle(
      new ol.style.Style({
        image: new ol.style.Circle({
          radius: 10,
          fill: new ol.style.Fill({ color: "#2563EB" }),
          stroke: new ol.style.Stroke({
            color: "#ffffff",
            width: 3,
          }),
        }),
      })
    );

    const endFeature = new ol.Feature({
      geometry: new ol.geom.Point(center),
    });

    endFeature.setStyle(
      new ol.style.Style({
        image: new ol.style.Icon({
          anchor: [0.5, 1],
          src: "https://cdn-icons-png.flaticon.com/512/2776/2776067.png",
          scale: 0.06,
          crossOrigin: "anonymous",
        }),
      })
    );

    vectorSource.addFeature(routeFeature);
    vectorSource.addFeature(startFeature);
    vectorSource.addFeature(endFeature);

    const map = new ol.Map({
      target: mapRef.current,
      controls: [],
      layers: [
        new ol.layer.Tile({
          source: new ol.source.OSM(),
        }),
        new ol.layer.Vector({
          source: vectorSource,
          zIndex: 5,
        }),
      ],
      view: new ol.View({
        center,
        zoom: 14,
        maxZoom: 19,
      }),
    });

    mapInstance.current = map;
    routeFeatureRef.current = routeFeature;
    startFeatureRef.current = startFeature;
    endFeatureRef.current = endFeature;

    return () => {
      map.setTarget(null);
      mapInstance.current = null;
    };
  }, [olLoaded]);

  useEffect(() => {
    if (
      !window.ol ||
      !mapInstance.current ||
      !startFeatureRef.current ||
      !endFeatureRef.current ||
      !routeFeatureRef.current ||
      !startPoint ||
      !endPoint
    ) {
      return;
    }

    const ol = window.ol;

    async function loadRoute() {
      try {
        setRouteError("");

        const startCoord = ol.proj.fromLonLat([
          startPoint.lon,
          startPoint.lat,
        ]);

        const endCoord = ol.proj.fromLonLat([
          endPoint.lon,
          endPoint.lat,
        ]);

        startFeatureRef.current.setGeometry(new ol.geom.Point(startCoord));
        endFeatureRef.current.setGeometry(new ol.geom.Point(endCoord));

        const url =
          `https://router.project-osrm.org/route/v1/driving/` +
          `${startPoint.lon},${startPoint.lat};${endPoint.lon},${endPoint.lat}` +
          `?overview=full&geometries=geojson`;

        const response = await fetch(url);
        const data = await response.json();

        if (!data.routes || data.routes.length === 0) {
          setRouteError("Không tìm thấy tuyến đường.");
          setRouteInfo(null);
          routeFeatureRef.current.setGeometry(new ol.geom.LineString([]));
          return;
        }

        const route = data.routes[0];

        const routeCoords = route.geometry.coordinates.map((coord) =>
          ol.proj.fromLonLat(coord)
        );

        routeFeatureRef.current.setGeometry(
          new ol.geom.LineString(routeCoords)
        );

        setRouteInfo({
          distanceKm: route.distance / 1000,
          durationMin: route.duration / 60,
        });

        mapInstance.current.getView().fit(
          routeFeatureRef.current.getGeometry().getExtent(),
          {
            padding: [70, 70, 70, 70],
            duration: 600,
            maxZoom: 17,
          }
        );
      } catch (error) {
        console.error(error);
        setRouteError("Không thể tải tuyến đường.");
      }
    }

    loadRoute();
  }, [startPoint, endPoint]);

  const recenter = () => {
    if (!mapInstance.current || !window.ol || !startPoint) return;

    mapInstance.current.getView().animate({
      center: window.ol.proj.fromLonLat([startPoint.lon, startPoint.lat]),
      zoom: 15,
      duration: 500,
    });
  };

  return (
    <div className="overflow-hidden rounded-3xl border border-[#CBD9E6] bg-white shadow-sm">
      <div className="flex items-center justify-between border-b border-[#CBD9E6]/60 px-5 py-4">
        <div>
          <h3 className="text-lg font-bold text-[#2F416D]">
            Bản đồ chỉ đường
          </h3>
          <p className="text-sm text-slate-500">
            Nạp điểm đầu và điểm cuối để hiển thị đường đi.
          </p>
        </div>

        {routeInfo && (
          <div className="rounded-2xl bg-[#F5EFEB] px-4 py-2 text-sm text-[#2F416D]">
            <b>{routeInfo.distanceKm.toFixed(2)} km</b>
            <span className="mx-2">•</span>
            <span>{Math.round(routeInfo.durationMin)} phút</span>
          </div>
        )}
      </div>

      {routeError && (
        <div className="mx-5 mt-4 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-600">
          {routeError}
        </div>
      )}

      <div className="relative w-full" style={{ height }}>
        {olLoaded ? (
          <div ref={mapRef} className="h-full w-full" />
        ) : (
          <div className="flex h-full items-center justify-center bg-[#F5EFEB]">
            Đang tải bản đồ...
          </div>
        )}

        {olLoaded && (
          <button
            onClick={recenter}
            className="absolute bottom-6 right-4 z-10 rounded-2xl border border-[#CBD9E6] bg-white p-3 text-[#2F416D] shadow-lg"
            title="Về điểm đầu"
          >
            <Navigation size={20} />
          </button>
        )}
      </div>
    </div>
  );
}