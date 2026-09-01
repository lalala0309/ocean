import {
    Navigation,
} from "lucide-react";

import {
    useEffect,
    useRef,
    useState,
} from "react";

/**
 * RadarMap
 *
 * Props:
 *
 * userLocation:
 *     [longitude, latitude]
 *
 * radiusKm:
 *     0 -> 10 km
 *
 * markers:
 *     Array<{
 *         id,
 *         lon,
 *         lat,
 *         ...
 *     }>
 *
 * onMarkerClick:
 *     (item) => void
 *
 * onMapReady:
 *     (mapInstance) => void
 *
 * showRecenterButton:
 *     true / false
 */

export default function RadarMap({
    userLocation = [
        105.85244,
        21.02851,
    ],

    radiusKm = 3,

    markers = [],

    onMarkerClick,

    onMapReady,

    showRecenterButton = true,
}) {
    const mapRef =
        useRef(null);

    const mapInstance =
        useRef(null);

    const animIdRef =
        useRef(null);

    const userFeatureRef =
        useRef(null);

    const radarFeatureRef =
        useRef(null);

    // =========================================================
    // RADAR REFS
    // =========================================================

    const radarAngleRef =
        useRef(0);

    const waveProgressRef =
        useRef(0);

    const radiusRef =
        useRef(radiusKm);

    const markersRef =
        useRef(markers);

    const [olLoaded, setOlLoaded] =
        useState(false);

    // =========================================================
    // DEBUG
    // =========================================================

    console.log(
        "userLocation",
        userLocation
    );

    console.log(
        "radiusKm",
        radiusKm
    );

    console.log(
        "markers",
        markers
    );

    // =========================================================
    // UPDATE RADIUS
    // =========================================================

    useEffect(() => {
        const safeRadius =
            Math.max(
                0,
                Math.min(
                    Number(radiusKm) || 0,
                    10
                )
            );

        radiusRef.current =
            safeRadius;

        if (!mapInstance.current) {
            return;
        }

        const calculateZoomLevel = (
            radius
        ) => {
            // 0 km
            if (radius <= 0) {
                return 17;
            }

            // 0.5 km
            if (radius <= 0.5) {
                return 16;
            }

            // 1 km
            if (radius <= 1) {
                return 15;
            }

            // 2 km
            if (radius <= 2) {
                return 14;
            }

            // 3 km
            if (radius <= 3) {
                return 13;
            }

            // 5 km
            if (radius <= 5) {
                return 12;
            }

            // 10 km
            return 11;
        };

        const targetZoom =
            calculateZoomLevel(
                safeRadius
            );

        mapInstance.current
            .getView()
            .animate({
                zoom: targetZoom,
                duration: 600,
            });

        // Force render để radar cập nhật
        mapInstance.current.render();
    }, [radiusKm]);

    // =========================================================
    // UPDATE MARKERS
    // =========================================================

    useEffect(() => {
        markersRef.current =
            markers;

        if (
            !olLoaded ||
            !mapInstance.current ||
            !window.ol
        ) {
            return;
        }

        _refreshMarkers(
            window.ol,
            markers
        );
    }, [
        markers,
        olLoaded,
    ]);

    // =========================================================
    // LOAD OPENLAYERS
    // =========================================================

    useEffect(() => {
        if (window.ol) {
            setOlLoaded(true);
            return;
        }

        const css =
            document.createElement(
                "link"
            );

        css.rel = "stylesheet";

        css.href =
            "https://cdn.jsdelivr.net/npm/ol@v8.2.0/ol.css";

        document.head.appendChild(
            css
        );

        const js =
            document.createElement(
                "script"
            );

        js.src =
            "https://cdn.jsdelivr.net/npm/ol@v8.2.0/dist/ol.js";

        js.async = true;

        js.onload = () =>
            setOlLoaded(true);

        document.body.appendChild(
            js
        );

        return () => {
            if (
                document.head.contains(
                    css
                )
            ) {
                document.head.removeChild(
                    css
                );
            }

            if (
                document.body.contains(
                    js
                )
            ) {
                document.body.removeChild(
                    js
                );
            }
        };
    }, []);

    // =========================================================
    // INITIALIZE MAP
    // =========================================================

    useEffect(() => {
        if (
            !olLoaded ||
            !mapRef.current ||
            !window.ol
        ) {
            return;
        }

        const ol = window.ol;

        const center =
            ol.proj.fromLonLat(
                userLocation
            );

        // =====================================================
        // VECTOR SOURCE
        // =====================================================

        const vectorSource =
            new ol.source.Vector();

        // =====================================================
        // USER LOCATION
        // =====================================================

        const userFeature =
            new ol.Feature({
                geometry:
                    new ol.geom.Point(
                        center
                    ),
            });

        userFeature.setStyle(
            new ol.style.Style({
                image:
                    new ol.style.Circle({
                        radius: 10,

                        fill:
                            new ol.style.Fill(
                                {
                                    color:
                                        "#2563EB",
                                }
                            ),

                        stroke:
                            new ol.style.Stroke(
                                {
                                    color:
                                        "#ffffff",

                                    width: 3,
                                }
                            ),
                    }),

                zIndex: 10,
            })
        );

        vectorSource.addFeature(
            userFeature
        );

        // =====================================================
        // RADAR
        // =====================================================

        const radarFeature =
            new ol.Feature({
                geometry:
                    new ol.geom.Point(
                        center
                    ),
            });

        radarFeature.setStyle(
            _buildRadarStyle(
                ol,
                radiusRef,
                radarAngleRef,
                waveProgressRef
            )
        );

        vectorSource.addFeature(
            radarFeature
        );

        // =====================================================
        // MARKER SOURCE
        // =====================================================

        const markerSource =
            new ol.source.Vector();

        const markerLayer =
            new ol.layer.Vector({
                source:
                    markerSource,

                zIndex: 5,
            });

        markerLayer.set(
            "id",
            "markers"
        );

        // =====================================================
        // MAP
        // =====================================================

        const map =
            new ol.Map({
                target:
                    mapRef.current,

                controls: [],

                layers: [
                    new ol.layer.Tile({
                        source:
                            new ol.source.OSM(),
                    }),

                    new ol.layer.Vector({
                        source:
                            vectorSource,
                    }),

                    markerLayer,
                ],

                view:
                    new ol.View({
                        center,

                        zoom: 14,

                        maxZoom: 19,

                        minZoom: 8,
                    }),
            });

        mapInstance.current =
            map;

        userFeatureRef.current =
            userFeature;

        radarFeatureRef.current =
            radarFeature;

        onMapReady?.(map);

        // =====================================================
        // CLICK MARKER
        // =====================================================

        map.on(
            "click",
            (event) => {
                let hit = false;

                map.forEachFeatureAtPixel(
                    event.pixel,
                    (feature) => {
                        const props =
                            feature.get(
                                "markerData"
                            );

                        if (props) {
                            onMarkerClick?.(
                                props
                            );

                            hit = true;
                        }
                    }
                );

                if (!hit) {
                    onMarkerClick?.(
                        null
                    );
                }
            }
        );

        // =====================================================
        // RADAR ANIMATION
        // =====================================================

        const tick = () => {
            radarAngleRef.current =
                (radarAngleRef.current +
                    0.008) %
                (2 * Math.PI);

            waveProgressRef.current =
                (waveProgressRef.current +
                    0.004) %
                1;

            map.render();

            animIdRef.current =
                requestAnimationFrame(
                    tick
                );
        };

        tick();

        // =====================================================
        // INITIAL MARKERS
        // =====================================================

        _refreshMarkersWithSource(
            ol,
            markerSource,
            markersRef.current
        );

        // =====================================================
        // CLEANUP
        // =====================================================

        return () => {
            if (
                animIdRef.current
            ) {
                cancelAnimationFrame(
                    animIdRef.current
                );
            }

            map.setTarget(null);

            mapInstance.current =
                null;
        };

        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [olLoaded]);

    // =========================================================
    // UPDATE USER LOCATION
    // =========================================================

    useEffect(() => {
        if (
            !mapInstance.current ||
            !window.ol ||
            !userFeatureRef.current ||
            !radarFeatureRef.current
        ) {
            return;
        }

        const ol =
            window.ol;

        const center =
            ol.proj.fromLonLat(
                userLocation
            );

        userFeatureRef.current.setGeometry(
            new ol.geom.Point(
                center
            )
        );

        radarFeatureRef.current.setGeometry(
            new ol.geom.Point(
                center
            )
        );

        mapInstance.current
            .getView()
            .animate({
                center,

                duration: 500,
            });
    }, [userLocation]);

    // =========================================================
    // UPDATE MAP SIZE
    // =========================================================

    useEffect(() => {
        const ro =
            new ResizeObserver(
                () => {
                    mapInstance.current?.updateSize();
                }
            );

        if (mapRef.current) {
            ro.observe(
                mapRef.current
            );
        }

        return () =>
            ro.disconnect();
    }, []);

    // =========================================================
    // REFRESH MARKERS
    // =========================================================

    function _refreshMarkers(
        ol,
        markerList
    ) {
        if (
            !mapInstance.current
        ) {
            return;
        }

        const layers =
            mapInstance.current
                .getLayers()
                .getArray();

        const markerLayer =
            layers.find(
                (layer) =>
                    layer.get(
                        "id"
                    ) === "markers"
            );

        if (!markerLayer) {
            return;
        }

        _refreshMarkersWithSource(
            ol,
            markerLayer.getSource(),
            markerList
        );
    }

    // =========================================================
    // REFRESH MARKERS SOURCE
    // =========================================================

    function _refreshMarkersWithSource(
        ol,
        source,
        markerList
    ) {
        source.clear();

        if (
            !Array.isArray(
                markerList
            )
        ) {
            return;
        }

        markerList.forEach(
            (item) => {
                if (
                    item.lon == null ||
                    item.lat == null
                ) {
                    return;
                }

                const feature =
                    new ol.Feature({
                        geometry:
                            new ol.geom.Point(
                                ol.proj.fromLonLat(
                                    [
                                        Number(
                                            item.lon
                                        ),
                                        Number(
                                            item.lat
                                        ),
                                    ]
                                )
                            ),
                    });

                feature.set(
                    "markerData",
                    item
                );

                feature.setStyle(
                    new ol.style.Style({
                        image:
                            new ol.style.Icon(
                                {
                                    anchor: [
                                        0.5,
                                        1,
                                    ],

                                    src:
                                        "https://cdn-icons-png.flaticon.com/512/2776/2776067.png",

                                    scale: 0.055,

                                    crossOrigin:
                                        "anonymous",
                                }
                            ),
                    })
                );

                source.addFeature(
                    feature
                );
            }
        );
    }

    // =========================================================
    // RECENTER
    // =========================================================

    const recenter = () => {
        if (
            !mapInstance.current ||
            !window.ol
        ) {
            return;
        }

        mapInstance.current
            .getView()
            .animate({
                center:
                    window.ol.proj.fromLonLat(
                        userLocation
                    ),

                zoom: 14,

                duration: 500,
            });
    };

    // =========================================================
    // RENDER
    // =========================================================

    return (
        <div
            className="
                relative
                w-full
                h-full
            "
        >
            {olLoaded ? (
                <div
                    ref={mapRef}
                    className="
                        w-full
                        h-full
                    "
                />
            ) : (
                <div
                    className="
                        w-full
                        h-full
                        bg-[#F5EFEB]
                        flex
                        flex-col
                        items-center
                        justify-center
                        gap-2
                    "
                >
                    <div
                        className="
                            w-8
                            h-8
                            border-4
                            border-[#2F416D]
                            border-t-transparent
                            rounded-full
                            animate-spin
                        "
                    />

                    <p
                        className="
                            text-xs
                            text-[#2F416D]
                            font-bold
                        "
                    >
                        Đang tải bản đồ...
                    </p>
                </div>
            )}

            {/* =================================================
                RECENTER BUTTON
            ================================================= */}

            {olLoaded &&
                showRecenterButton && (
                    <button
                        type="button"
                        onClick={
                            recenter
                        }
                        className="
                            absolute
                            bottom-6
                            right-4
                            z-10
                            flex
                            h-11
                            w-11
                            items-center
                            justify-center
                            rounded-2xl
                            border
                            border-[#CBD9E6]
                            bg-white
                            text-[#2F416D]
                            shadow-lg
                            transition-all
                            hover:scale-105
                            hover:text-[#587C8D]
                        "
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

// =========================================================
// RADAR STYLE
// =========================================================

function _buildRadarStyle(
    ol,
    radiusRef,
    angleRef,
    waveRef
) {
    return new ol.style.Style({
        renderer: (
            coordinates,
            state
        ) => {
            const [x, y] =
                coordinates;

            const ctx =
                state.context;

            // =================================================
            // RADIUS IN PIXELS
            // =================================================

            const radiusKm =
                Math.max(
                    0,
                    Number(
                        radiusRef.current
                    ) || 0
                );

            const radiusPx =
                (radiusKm * 1000) /
                state.resolution;

            ctx.save();

            // =================================================
            // KHI RADIUS = 0
            // =================================================

            if (radiusKm <= 0) {
                ctx.beginPath();

                ctx.arc(
                    x,
                    y,
                    16,
                    0,
                    2 * Math.PI
                );

                ctx.fillStyle =
                    "rgba(37,99,235,0.08)";

                ctx.fill();

                ctx.beginPath();

                ctx.arc(
                    x,
                    y,
                    16,
                    0,
                    2 * Math.PI
                );

                ctx.strokeStyle =
                    "rgba(30,64,175,0.65)";

                ctx.lineWidth = 2;

                ctx.stroke();

                ctx.restore();

                return;
            }

            // =================================================
            // RADAR AREA
            // =================================================

            ctx.beginPath();

            ctx.arc(
                x,
                y,
                radiusPx,
                0,
                2 * Math.PI
            );

            ctx.fillStyle =
                "rgba(37,99,235,0.10)";

            ctx.fill();

            // =================================================
            // OUTER BORDER
            // =================================================

            ctx.beginPath();

            ctx.arc(
                x,
                y,
                radiusPx,
                0,
                2 * Math.PI
            );

            ctx.strokeStyle =
                "rgba(30,64,175,0.95)";

            ctx.lineWidth = 3.2;

            ctx.stroke();

            // =================================================
            // WAVE
            // =================================================

            const waveR =
                radiusPx *
                waveRef.current;

            const waveAlpha =
                (1 -
                    waveRef.current) *
                0.55;

            ctx.beginPath();

            ctx.arc(
                x,
                y,
                waveR,
                0,
                2 * Math.PI
            );

            ctx.strokeStyle =
                `rgba(59,130,246,${waveAlpha})`;

            ctx.lineWidth = 2.5;

            ctx.stroke();

            // =================================================
            // CROSS AXIS
            // =================================================

            ctx.beginPath();

            ctx.moveTo(
                x - radiusPx,
                y
            );

            ctx.lineTo(
                x + radiusPx,
                y
            );

            ctx.moveTo(
                x,
                y - radiusPx
            );

            ctx.lineTo(
                x,
                y + radiusPx
            );

            ctx.strokeStyle =
                "rgba(37,99,235,0.14)";

            ctx.lineWidth = 1;

            ctx.stroke();

            // =================================================
            // TICKS
            // =================================================

            ctx.save();

            ctx.translate(
                x,
                y
            );

            const ticks = 60;

            for (
                let i = 0;
                i < ticks;
                i++
            ) {
                ctx.rotate(
                    (2 * Math.PI) /
                        ticks
                );

                const major =
                    i % 5 === 0;

                ctx.beginPath();

                ctx.moveTo(
                    0,
                    -radiusPx
                );

                ctx.lineTo(
                    0,
                    -radiusPx +
                        (major
                            ? 10
                            : 5)
                );

                ctx.strokeStyle =
                    major
                        ? "rgba(37,99,235,0.55)"
                        : "rgba(96,165,250,0.22)";

                ctx.lineWidth =
                    major
                        ? 1.6
                        : 1;

                ctx.stroke();
            }

            ctx.restore();

            // =================================================
            // RADAR SWEEP
            // =================================================

            const angle =
                angleRef.current;

            const sweep =
                Math.PI / 2;

            const slices = 28;

            for (
                let i = 0;
                i < slices;
                i++
            ) {
                const ratio =
                    i / slices;

                const a0 =
                    angle -
                    sweep +
                    ratio *
                        sweep;

                const a1 =
                    angle -
                    sweep +
                    ((i + 1) /
                        slices) *
                        sweep;

                ctx.beginPath();

                ctx.moveTo(
                    x,
                    y
                );

                ctx.arc(
                    x,
                    y,
                    radiusPx,
                    a0,
                    a1
                );

                ctx.closePath();

                ctx.fillStyle =
                    `rgba(59,130,246,${
                        ratio * 0.48
                    })`;

                ctx.fill();
            }

            // =================================================
            // RADAR NEEDLE
            // =================================================

            ctx.beginPath();

            ctx.moveTo(
                x,
                y
            );

            ctx.lineTo(
                x +
                    radiusPx *
                        Math.cos(
                            angle
                        ),

                y +
                    radiusPx *
                        Math.sin(
                            angle
                        )
            );

            ctx.strokeStyle =
                "rgba(37,99,235,0.85)";

            ctx.lineWidth = 3;

            ctx.stroke();

            ctx.restore();
        },
    });
}