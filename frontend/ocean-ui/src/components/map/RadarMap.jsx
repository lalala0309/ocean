import { Navigation } from "lucide-react";
import { useEffect, useRef, useState } from "react";

/**
 * RadarMap — Component bản đồ OpenLayers độc lập
 *
 * Props:
 *  - userLocation: [lon, lat]  — tọa độ người dùng
 *  - radiusKm: number          — bán kính quét (km)
 *  - markers: Array<{ id, lon, lat, ... }>  — danh sách điểm cần đánh dấu
 *  - onMarkerClick: (item) => void
 *  - onMapReady: (mapInstance) => void     — trả về ref bản đồ ra ngoài nếu cần
 */
export default function RadarMap({
    userLocation = [105.85244, 21.02851],
    radiusKm = 3,
    markers = [],
    onMarkerClick,
    onMapReady,

    // Mặc định là true nên trang Search không bị ảnh hưởng
    showRecenterButton = true,
}) {
    const mapRef = useRef(null);
    const mapInstance = useRef(null);
    const animIdRef = useRef(null);
    const userFeatureRef = useRef(null);
    const radarFeatureRef = useRef(null);

    console.log("userLocation", userLocation);
console.log("markers", markers);

    // Refs dùng trong closure renderer — không trigger re-render
    const radarAngleRef = useRef(0);
    const waveProgressRef = useRef(0);
    const radiusRef = useRef(radiusKm);
    const markersRef = useRef(markers);

    const [olLoaded, setOlLoaded] = useState(false);

    // Đồng bộ radiusKm vào ref và auto-zoom khi bán kính thay đổi
    useEffect(() => {
        radiusRef.current = radiusKm;

        // Auto-zoom dựa trên bán kính
        if (!mapInstance.current) return;

        const calculateZoomLevel = (radiusKm) => {
            // Ánh xạ bán kính sang mức zoom hợp lý
            if (radiusKm <= 0.5) return 16;
            if (radiusKm <= 1) return 15;
            if (radiusKm <= 2) return 14;
            if (radiusKm <= 3) return 13;
            if (radiusKm <= 5) return 12;
            return 11;
        };

        const targetZoom = calculateZoomLevel(radiusKm);
        mapInstance.current.getView().animate({
            zoom: targetZoom,
            duration: 600,
        });
    }, [radiusKm]);

    // Đồng bộ markers vào ref và cập nhật layer
    useEffect(() => {
        markersRef.current = markers;
        if (!olLoaded || !mapInstance.current || !window.ol) return;
        _refreshMarkers(window.ol, markers);
    }, [markers, olLoaded]);

    // 1. Load OpenLayers CDN một lần
    useEffect(() => {
        if (window.ol) { setOlLoaded(true); return; }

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

    // 2. Khởi tạo bản đồ
    useEffect(() => {
        if (!olLoaded || !mapRef.current || !window.ol) return;

        const ol = window.ol;
        const center = ol.proj.fromLonLat(userLocation);

        // --- Vector source: user dot + radar feature ---
        const vectorSource = new ol.source.Vector();

        // User dot
        const userFeature = new ol.Feature({ geometry: new ol.geom.Point(center) });
        userFeature.setStyle(new ol.style.Style({
            image: new ol.style.Circle({
                radius: 10,
                fill: new ol.style.Fill({ color: "#2563EB" }),
                stroke: new ol.style.Stroke({
                    color: "#ffffff",
                    width: 3,
                }),
            }),
            zIndex: 10,
        }));
        vectorSource.addFeature(userFeature);

        // Radar feature (custom canvas renderer)
        const radarFeature = new ol.Feature({ geometry: new ol.geom.Point(center) });
        radarFeature.setStyle(_buildRadarStyle(ol, radiusRef, radarAngleRef, waveProgressRef));
        vectorSource.addFeature(radarFeature);

        // Marker layer (riêng để dễ xóa/thêm)
        const markerSource = new ol.source.Vector();
        const markerLayer = new ol.layer.Vector({ source: markerSource, zIndex: 5 });
        markerLayer.set("id", "markers");

        const map = new ol.Map({
            target: mapRef.current,

            controls: [],

            layers: [
                new ol.layer.Tile({
                    source: new ol.source.OSM(),
                }),

                new ol.layer.Vector({
                    source: vectorSource,
                }),

                markerLayer,
            ],

            view: new ol.View({
                center,
                zoom: 14,
                maxZoom: 19,
            }),
        });

        mapInstance.current = map;
        userFeatureRef.current = userFeature;
        radarFeatureRef.current = radarFeature;
        onMapReady?.(map);

        // Click handler
        map.on("click", (event) => {
            let hit = false;
            map.forEachFeatureAtPixel(event.pixel, (feature) => {
                const props = feature.get("markerData");
                if (props) { onMarkerClick?.(props); hit = true; }
            });
            if (!hit) onMarkerClick?.(null);
        });

        // Animate radar
        const tick = () => {
            radarAngleRef.current = (radarAngleRef.current + 0.008) % (2 * Math.PI);
            waveProgressRef.current = (waveProgressRef.current + 0.004) % 1;
            map.render();
            animIdRef.current = requestAnimationFrame(tick);
        };
        tick();

        // Initial markers
        _refreshMarkersWithSource(ol, markerSource, markersRef.current);

        return () => {
            animIdRef.current && cancelAnimationFrame(animIdRef.current);
            map.setTarget(null);
            mapInstance.current = null;
        };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [olLoaded]);

    // Cập nhật userLocation khi thay đổi
    useEffect(() => {
        if (!mapInstance.current || !window.ol || !userFeatureRef.current || !radarFeatureRef.current) return;

        const ol = window.ol;
        const center = ol.proj.fromLonLat(userLocation);
        userFeatureRef.current.setGeometry(new ol.geom.Point(center));
        radarFeatureRef.current.setGeometry(new ol.geom.Point(center));
        mapInstance.current.getView().animate({ center, duration: 500 });
    }, [userLocation]);

    // Cập nhật size khi resize
    useEffect(() => {
        const ro = new ResizeObserver(() => mapInstance.current?.updateSize());
        if (mapRef.current) ro.observe(mapRef.current);
        return () => ro.disconnect();
    }, []);

    // --- Helpers ---
    function _refreshMarkers(ol, markerList) {
        const layers = mapInstance.current.getLayers().getArray();
        const markerLayer = layers.find((l) => l.get("id") === "markers");
        if (!markerLayer) return;
        _refreshMarkersWithSource(ol, markerLayer.getSource(), markerList);
    }

    function _refreshMarkersWithSource(ol, source, markerList) {
        source.clear();
        markerList.forEach((item) => {
            const f = new ol.Feature({
                geometry: new ol.geom.Point(ol.proj.fromLonLat([item.lon, item.lat])),
            });
            f.set("markerData", item);
            f.setStyle(
                new ol.style.Style({
                    image: new ol.style.Icon({
                        anchor: [0.5, 1],
                        src: "https://cdn-icons-png.flaticon.com/512/2776/2776067.png",
                        scale: 0.055,
                        crossOrigin: "anonymous",
                    }),
                })
            );
            source.addFeature(f);
        });
    }

    const recenter = () => {
        if (!mapInstance.current || !window.ol) return;
        mapInstance.current.getView().animate({
            center: window.ol.proj.fromLonLat(userLocation),
            zoom: 14,
            duration: 500,
        });
    };

    return (
        <div className="relative w-full h-full">
            {olLoaded ? (
                <div ref={mapRef} className="w-full h-full" />
            ) : (
                <div className="w-full h-full bg-[#F5EFEB] flex flex-col items-center justify-center gap-2">
                    <div className="w-8 h-8 border-4 border-[#2F416D] border-t-transparent rounded-full animate-spin" />
                    <p className="text-xs text-[#2F416D] font-bold">Đang tải bản đồ...</p>
                </div>
            )}

            {olLoaded && showRecenterButton && (
                <button
                    type="button"
                    onClick={recenter}
                    className="absolute bottom-6 right-4 z-10 flex h-11 w-11 items-center justify-center rounded-2xl border border-[#CBD9E6] bg-white text-[#2F416D] shadow-lg transition-all hover:scale-105 hover:text-[#587C8D]"
                    title="Về vị trí của tôi"
                    aria-label="Về vị trí của tôi"
                >
                    <Navigation
                        size={20}
                        className="fill-[#2F416D]/20"
                    />
                </button>
            )}
        </div>
    );
}

// ─── Radar Style Builder ───────────────────────────────────────────────────────
function _buildRadarStyle(ol, radiusRef, angleRef, waveRef) {
    return new ol.style.Style({
        renderer: (coordinates, state) => {
            const [x, y] = coordinates;
            const ctx = state.context;
            const radiusPx = (radiusRef.current * 1000) / state.resolution;

            ctx.save();

            // ─── Lớp phủ xanh nhạt ───
            ctx.beginPath();
            ctx.arc(x, y, radiusPx, 0, 2 * Math.PI);
            ctx.fillStyle = "rgba(37,99,235,0.10)";
            ctx.fill();

            // ─── Viền ngoài xanh blue-600 ───
            ctx.beginPath();
            ctx.arc(x, y, radiusPx, 0, 2 * Math.PI);
            ctx.strokeStyle = "rgba(30,64,175,0.95)";
            ctx.lineWidth = 3.2;
            ctx.stroke();

            // ─── Sóng lan tỏa ───
            const waveR = radiusPx * waveRef.current;
            const waveAlpha = (1 - waveRef.current) * 0.55;

            ctx.beginPath();
            ctx.arc(x, y, waveR, 0, 2 * Math.PI);
            ctx.strokeStyle = `rgba(59,130,246,${waveAlpha})`;
            ctx.lineWidth = 2.5;
            ctx.stroke();

            // ─── Trục radar ───
            ctx.beginPath();
            ctx.moveTo(x - radiusPx, y);
            ctx.lineTo(x + radiusPx, y);

            ctx.moveTo(x, y - radiusPx);
            ctx.lineTo(x, y + radiusPx);

            ctx.strokeStyle = "rgba(37,99,235,0.14)";
            ctx.lineWidth = 1;
            ctx.stroke();

            // ─── Vạch chia ───
            ctx.save();
            ctx.translate(x, y);

            const ticks = 60;

            for (let i = 0; i < ticks; i++) {
                ctx.rotate((2 * Math.PI) / ticks);

                const major = i % 5 === 0;

                ctx.beginPath();
                ctx.moveTo(0, -radiusPx);

                ctx.lineTo(
                    0,
                    -radiusPx + (major ? 10 : 5)
                );

                ctx.strokeStyle = major
                    ? "rgba(37,99,235,0.55)"
                    : "rgba(96,165,250,0.22)";

                ctx.lineWidth = major ? 1.6 : 1;
                ctx.stroke();
            }

            ctx.restore();

            // ─── Quạt radar ───
            const angle = angleRef.current;
            const sweep = Math.PI / 2;
            const slices = 28;

            for (let i = 0; i < slices; i++) {
                const ratio = i / slices;

                const a0 = angle - sweep + ratio * sweep;
                const a1 = angle - sweep + ((i + 1) / slices) * sweep;

                ctx.beginPath();
                ctx.moveTo(x, y);
                ctx.arc(x, y, radiusPx, a0, a1);
                ctx.closePath();
                ctx.fillStyle = `rgba(59,130,246,${ratio * 0.48})`;
                ctx.fill();
            }

            // ─── Kim radar ───
            ctx.beginPath();
            ctx.moveTo(x, y);

            ctx.lineTo(
                x + radiusPx * Math.cos(angle),
                y + radiusPx * Math.sin(angle)
            );


            ctx.lineWidth = 3;


            ctx.shadowBlur = 22;

            ctx.shadowBlur = 0;

            ctx.restore();
        },
    });
}
