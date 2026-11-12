import {
    Navigation,
} from "lucide-react";

import {
    useEffect,
    useRef,
    useState,
} from "react";

const MAP_SCAN_MIN_DURATION = 3200;

/**
 * RadarMap
 *
 * Props:
 *
 * userLocation:
 *     [longitude, latitude]
 *
 * radiusKm:
 *     0.5 -> 10 km
 *
 * markers:
 *     Array<{
 *         id,
 *         lon,
 *         lat,
 *         isOpen,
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

    searchCenter = null,

    selectedLocation = null,

    selectedLocationDraggable = false,

    radiusKm = 3,

    isScanning = false,

    markers = [],

    onLocationPicked,

    onMarkerClick,

    onMapReady,

    showRecenterButton = true,

    onRecenter,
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

    const selectedLocationFeatureRef =
        useRef(null);

    const selectedLocationSourceRef =
        useRef(null);

    const translateInteractionRef =
        useRef(null);

    // DOM overlays dùng để hiển thị marker provider có avatar thật.
    // Giữ riêng ref này để có thể xóa / dựng lại marker khi kết quả search đổi.
    const providerOverlaysRef =
        useRef([]);

    const isTranslatingRef =
        useRef(false);

    const onMarkerClickRef =
        useRef(
            onMarkerClick
        );

    const onLocationPickedRef =
        useRef(
            onLocationPicked
        );

    useEffect(() => {
        onMarkerClickRef.current =
            onMarkerClick;
    }, [
        onMarkerClick,
    ]);

    useEffect(() => {
        onLocationPickedRef.current =
            onLocationPicked;
    }, [
        onLocationPicked,
    ]);

    // =========================================================
    // RADAR REFS
    // =========================================================

    const radarAngleRef =
        useRef(0);

    const waveProgressRef =
        useRef(0);

    const radiusRef =
        useRef(radiusKm);

    const scanModeRef =
        useRef(false);

    const scanStartedAtRef =
        useRef(0);

    const markersRef =
        useRef(markers);

    const [olLoaded, setOlLoaded] =
        useState(false);

    // Hiệu ứng quét toàn bản đồ chỉ xuất hiện khi tìm kiếm.
    // Giữ tối thiểu một khoảng ngắn để API trả nhanh vẫn nhìn thấy hiệu ứng.
    const [scanVisualActive, setScanVisualActive] =
        useState(false);

    const scanVisualTimerRef =
        useRef(null);

    // DOM layer hiển thị các vòng sóng lan từ đúng tâm radar ra toàn bản đồ.
    const scanRippleOverlayRef =
        useRef(null);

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
    //
    // Search radius vẫn là 0.5 -> 10 km.
    // Radar tăng kích thước rõ hơn theo bán kính, nhưng vẫn có giới hạn
    // để không tràn bản đồ. Zoom chỉ thay đổi nhẹ.
    // =========================================================

    useEffect(() => {
        const safeRadius =
            Math.max(
                0.5,
                Math.min(
                    Number(radiusKm) || 0.5,
                    10
                )
            );

        radiusRef.current =
            safeRadius;

        if (!mapInstance.current) {
            return;
        }

        const normalized =
            (safeRadius - 0.5) /
            (10 - 0.5);

        /*
         * Chỉ đổi zoom rất nhẹ khi thay bán kính.
         * Kích thước radar được điều khiển riêng bằng pixel,
         * nên không bị phình/tràn bản đồ.
         *
         * 0.5km -> ~14.00
         * 10km  -> ~13.72
         */
        const targetZoom =
            14.00 -
            normalized * 0.28;

        mapInstance.current
            .getView()
            .animate({
                zoom: targetZoom,
                duration: 420,
            });

        mapInstance.current.render();
    }, [radiusKm]);

    // =========================================================
    // SCAN VISUAL MODE
    // =========================================================
    //
    // Khi bấm "Tìm kiếm":
    // - radar tăng tốc và bật glow/HUD;
    // - các vòng tròn từ mép radar loang dần ra toàn bản đồ;
    // - hiệu ứng giữ tối thiểu 2.4s để nhịp quét chậm và dễ nhìn hơn.
    // =========================================================

    useEffect(() => {
        if (
            scanVisualTimerRef.current
        ) {
            window.clearTimeout(
                scanVisualTimerRef.current
            );

            scanVisualTimerRef.current =
                null;
        }

        if (isScanning) {
            scanStartedAtRef.current =
                Date.now();

            scanModeRef.current =
                true;

            setScanVisualActive(
                true
            );

            return undefined;
        }

        if (
            !scanModeRef.current
        ) {
            setScanVisualActive(
                false
            );

            return undefined;
        }

        const elapsed =
            Date.now() -
            scanStartedAtRef.current;

        const remaining =
            Math.max(
                0,
                MAP_SCAN_MIN_DURATION -
                    elapsed
            );

        scanVisualTimerRef.current =
            window.setTimeout(
                () => {
                    scanModeRef.current =
                        false;

                    setScanVisualActive(
                        false
                    );

                    scanVisualTimerRef.current =
                        null;
                },
                remaining
            );

        return () => {
            if (
                scanVisualTimerRef.current
            ) {
                window.clearTimeout(
                    scanVisualTimerRef.current
                );

                scanVisualTimerRef.current =
                    null;
            }
        };
    }, [isScanning]);

    // =========================================================
    // SYNC RIPPLE ORIGIN WITH REAL RADAR POSITION
    // =========================================================
    //
    // Radar không phải lúc nào cũng nằm đúng giữa màn hình (user có thể pan map).
    // Vì vậy lấy pixel thật của radar từ OpenLayers rồi đặt tâm hiệu ứng DOM
    // vào đúng vị trí đó. DOM chỉ đổi CSS variable, không gây React re-render.
    // =========================================================

    useEffect(() => {
        if (
            !scanVisualActive ||
            !mapInstance.current ||
            !radarFeatureRef.current ||
            !scanRippleOverlayRef.current
        ) {
            return undefined;
        }

        const map =
            mapInstance.current;

        const updateRippleOrigin =
            () => {
                const geometry =
                    radarFeatureRef.current
                        ?.getGeometry();

                const overlay =
                    scanRippleOverlayRef.current;

                if (
                    !geometry ||
                    !overlay
                ) {
                    return;
                }

                const pixel =
                    map.getPixelFromCoordinate(
                        geometry.getCoordinates()
                    );

                if (
                    !Array.isArray(pixel) ||
                    pixel.length < 2
                ) {
                    return;
                }

                overlay.style.setProperty(
                    "--ocean-ripple-x",
                    `${pixel[0]}px`
                );

                overlay.style.setProperty(
                    "--ocean-ripple-y",
                    `${pixel[1]}px`
                );
            };

        updateRippleOrigin();

        // Radar vốn render liên tục, nên origin cũng bám đúng vị trí khi map
        // đang animate/pan trong thời gian quét. Chỉ sửa DOM style, rất nhẹ.
        map.on(
            "postrender",
            updateRippleOrigin
        );

        return () => {
            map.un(
                "postrender",
                updateRippleOrigin
            );
        };
    }, [scanVisualActive]);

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

        refreshMarkers(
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

        css.rel =
            "stylesheet";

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

        js.onerror = () => {
            console.error(
                "Không tải được OpenLayers."
            );
        };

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

        const ol =
            window.ol;

        const safeUserLocation =
            Array.isArray(
                userLocation
            ) &&
            userLocation.length >= 2
                ? userLocation
                : [
                      105.85244,
                      21.02851,
                  ];

        const safeSearchCenter =
            Array.isArray(
                searchCenter
            ) &&
            searchCenter.length >= 2
                ? searchCenter
                : safeUserLocation;

        const userCenter =
            ol.proj.fromLonLat(
                safeUserLocation
            );

        const radarCenter =
            ol.proj.fromLonLat(
                safeSearchCenter
            );

        // =====================================================
        // USER + RADAR SOURCE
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
                        userCenter
                    ),
            });

        userFeature.setStyle(
            new ol.style.Style({
                image:
                    new ol.style.Circle({
                        radius: 10,

                        fill:
                            new ol.style.Fill({
                                color:
                                    "#2563EB",
                            }),

                        stroke:
                            new ol.style.Stroke({
                                color:
                                    "#FFFFFF",

                                width: 3,
                            }),
                    }),

                zIndex: 30,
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
                        radarCenter
                    ),
            });

        radarFeature.setStyle(
            buildRadarStyle(
                ol,
                radiusRef,
                radarAngleRef,
                waveProgressRef,
                scanModeRef
            )
        );

        vectorSource.addFeature(
            radarFeature
        );

        // =====================================================
        // PROVIDER MARKER SOURCE
        // =====================================================

        const markerSource =
            new ol.source.Vector();

        const markerLayer =
            new ol.layer.Vector({
                source:
                    markerSource,

                zIndex: 20,
            });

        markerLayer.set(
            "id",
            "markers"
        );

        // =====================================================
        // SELECTED SEARCH LOCATION
        // =====================================================

        const selectedLocationSource =
            new ol.source.Vector();

        const selectedLocationFeature =
            new ol.Feature();

        selectedLocationFeature.set(
            "isSearchLocation",
            true
        );

        selectedLocationFeature.setStyle(
            new ol.style.Style({
                image:
                    new ol.style.Icon({
                        anchor: [
                            0.5,
                            1,
                        ],

                        anchorXUnits:
                            "fraction",

                        anchorYUnits:
                            "fraction",

                        src:
                            createSearchLocationMarkerSvg(),

                        scale:
                            0.95,
                    }),

                zIndex:
                    40,
            })
        );

        const initialSelectedLongitude =
            Number(
                selectedLocation
                    ?.longitude
            );

        const initialSelectedLatitude =
            Number(
                selectedLocation
                    ?.latitude
            );

        if (
            Number.isFinite(
                initialSelectedLongitude
            ) &&
            Number.isFinite(
                initialSelectedLatitude
            )
        ) {
            selectedLocationFeature
                .setGeometry(
                    new ol.geom.Point(
                        ol.proj.fromLonLat(
                            [
                                initialSelectedLongitude,
                                initialSelectedLatitude,
                            ]
                        )
                    )
                );
        }

        selectedLocationSource.addFeature(
            selectedLocationFeature
        );

        const selectedLocationLayer =
            new ol.layer.Vector({
                source:
                    selectedLocationSource,

                zIndex:
                    25,
            });

        selectedLocationLayer.set(
            "id",
            "selected-location"
        );

        // =====================================================
        // USER / RADAR LAYER
        // =====================================================

        const radarLayer =
            new ol.layer.Vector({
                source:
                    vectorSource,

                zIndex: 10,
            });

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

                    radarLayer,

                    markerLayer,

                    selectedLocationLayer,
                ],

                view:
                    new ol.View({
                        center:
                            radarCenter,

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

        selectedLocationFeatureRef.current =
            selectedLocationFeature;

        selectedLocationSourceRef.current =
            selectedLocationSource;

        // =====================================================
        // DRAG SELECTED SEARCH LOCATION
        // =====================================================

        const translateInteraction =
            new ol.interaction.Translate({
                features:
                    new ol.Collection([
                        selectedLocationFeature,
                    ]),
            });

        const hasInitialSelectedLocation =
            Number.isFinite(
                initialSelectedLongitude
            ) &&
            Number.isFinite(
                initialSelectedLatitude
            );

        translateInteraction.setActive(
            Boolean(
                selectedLocationDraggable &&
                hasInitialSelectedLocation
            )
        );

        translateInteraction.on(
            "translatestart",
            () => {
                isTranslatingRef.current =
                    true;
            }
        );

        translateInteraction.on(
            "translateend",
            () => {
                isTranslatingRef.current =
                    false;

                const geometry =
                    selectedLocationFeature.getGeometry();

                if (
                    !geometry
                ) {
                    return;
                }

                const [
                    longitude,
                    latitude,
                ] =
                    ol.proj.toLonLat(
                        geometry.getCoordinates()
                    );

                onLocationPickedRef.current?.({
                    longitude,
                    latitude,
                    source:
                        "drag",
                });
            }
        );

        map.addInteraction(
            translateInteraction
        );

        translateInteractionRef.current =
            translateInteraction;

        onMapReady?.(
            map
        );

        // =====================================================
        // CLICK MARKER / PICK LOCATION
        // =====================================================

        map.on(
            "click",
            (event) => {
                if (
                    isTranslatingRef.current
                ) {
                    return;
                }

                let providerHit =
                    false;

                map.forEachFeatureAtPixel(
                    event.pixel,
                    (feature) => {
                        const markerData =
                            feature.get(
                                "markerData"
                            );

                        if (
                            markerData
                        ) {
                            onMarkerClickRef.current?.(
                                markerData
                            );

                            providerHit =
                                true;

                            return true;
                        }

                        return false;
                    },
                    {
                        layerFilter:
                            (layer) =>
                                layer.get(
                                    "id"
                                ) ===
                                "markers",
                    }
                );

                if (
                    providerHit
                ) {
                    return;
                }

                onMarkerClickRef.current?.(
                    null
                );

                const selectedHit =
                    map.hasFeatureAtPixel(
                        event.pixel,
                        {
                            layerFilter:
                                (layer) =>
                                    layer.get(
                                        "id"
                                    ) ===
                                    "selected-location",
                        }
                    );

                /*
                 * Click đúng vào ghim cam thì giữ nguyên.
                 * Kéo ghim sẽ được xử lý bởi Translate interaction.
                 */
                if (
                    selectedHit
                ) {
                    return;
                }

                const [
                    longitude,
                    latitude,
                ] =
                    ol.proj.toLonLat(
                        event.coordinate
                    );

                onLocationPickedRef.current?.({
                    longitude,
                    latitude,
                    source:
                        "click",
                });
            }
        );

        // =====================================================
        // POINTER CURSOR
        // =====================================================

        map.on(
            "pointermove",
            (event) => {
                const target =
                    map.getTargetElement();

                if (!target) {
                    return;
                }

                const providerHit =
                    map.hasFeatureAtPixel(
                        event.pixel,
                        {
                            layerFilter:
                                (layer) =>
                                    layer.get(
                                        "id"
                                    ) ===
                                    "markers",
                        }
                    );

                const selectedHit =
                    translateInteraction.getActive() &&
                    map.hasFeatureAtPixel(
                        event.pixel,
                        {
                            layerFilter:
                                (layer) =>
                                    layer.get(
                                        "id"
                                    ) ===
                                    "selected-location",
                        }
                    );

                target.style.cursor =
                    selectedHit
                        ? "grab"
                        : providerHit
                          ? "pointer"
                          : "";
            }
        );

        // =====================================================
        // RADAR ANIMATION
        // =====================================================

        const tick = () => {
            const scanning =
                scanModeRef.current;

            /*
             * Bình thường radar quay chậm, nhẹ.
             * Khi quét provider thì tăng tốc để tạo cảm giác
             * hệ thống đang thực sự "scan" khu vực.
             */
            const angleSpeed =
                scanning
                    ? 0.012
                    : 0.0055;

            const waveSpeed =
                scanning
                    ? 0.0058
                    : 0.0032;

            radarAngleRef.current =
                (radarAngleRef.current +
                    angleSpeed) %
                (2 * Math.PI);

            waveProgressRef.current =
                (waveProgressRef.current +
                    waveSpeed) %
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

        refreshMarkersWithSource(
            ol,
            markerSource,
            markersRef.current,
            map,
            providerOverlaysRef,
            onMarkerClickRef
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

            if (
                translateInteraction
            ) {
                map.removeInteraction(
                    translateInteraction
                );
            }

            // Xóa toàn bộ DOM marker provider trước khi hủy map.
            providerOverlaysRef.current.forEach(
                (overlay) => {
                    map.removeOverlay(
                        overlay
                    );
                }
            );

            providerOverlaysRef.current =
                [];

            if (
                scanVisualTimerRef.current
            ) {
                window.clearTimeout(
                    scanVisualTimerRef.current
                );

                scanVisualTimerRef.current =
                    null;
            }

            map.setTarget(
                null
            );

            mapInstance.current =
                null;

            userFeatureRef.current =
                null;

            radarFeatureRef.current =
                null;

            selectedLocationFeatureRef.current =
                null;

            selectedLocationSourceRef.current =
                null;

            translateInteractionRef.current =
                null;

            isTranslatingRef.current =
                false;
        };

        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [olLoaded]);

    // =========================================================
    // UPDATE REAL USER LOCATION
    // =========================================================

    useEffect(() => {
        if (
            !mapInstance.current ||
            !window.ol ||
            !userFeatureRef.current ||
            !radarFeatureRef.current ||
            !Array.isArray(
                userLocation
            ) ||
            userLocation.length < 2
        ) {
            return;
        }

        const longitude =
            Number(
                userLocation[0]
            );

        const latitude =
            Number(
                userLocation[1]
            );

        if (
            !Number.isFinite(
                longitude
            ) ||
            !Number.isFinite(
                latitude
            )
        ) {
            return;
        }

        const ol =
            window.ol;

        const userCenter =
            ol.proj.fromLonLat([
                longitude,
                latitude,
            ]);

        /*
         * Marker xanh luôn là GPS thật của khách.
         * Tuyệt đối không thay marker này bằng vị trí tìm kiếm.
         */
        userFeatureRef.current
            .setGeometry(
                new ol.geom.Point(
                    userCenter
                )
            );

        const hasSearchCenter =
            Array.isArray(
                searchCenter
            ) &&
            searchCenter.length >= 2 &&
            Number.isFinite(
                Number(
                    searchCenter[0]
                )
            ) &&
            Number.isFinite(
                Number(
                    searchCenter[1]
                )
            );

        /*
         * Chỉ khi chưa chọn vị trí tìm kiếm khác
         * thì radar mới tiếp tục bám GPS thật.
         */
        if (
            !hasSearchCenter
        ) {
            radarFeatureRef.current
                .setGeometry(
                    new ol.geom.Point(
                        userCenter
                    )
                );

            mapInstance.current
                .getView()
                .animate({
                    center:
                        userCenter,

                    duration:
                        500,
                });
        }
    }, [
        userLocation,
        searchCenter,
    ]);

    // =========================================================
    // UPDATE SEARCH CENTER
    // =========================================================

    useEffect(() => {
        if (
            !mapInstance.current ||
            !window.ol ||
            !radarFeatureRef.current
        ) {
            return;
        }

        const ol =
            window.ol;

        let location =
            null;

        if (
            Array.isArray(
                searchCenter
            ) &&
            searchCenter.length >= 2
        ) {
            location =
                searchCenter;
        } else if (
            Array.isArray(
                userLocation
            ) &&
            userLocation.length >= 2
        ) {
            location =
                userLocation;
        }

        if (
            !location
        ) {
            return;
        }

        const longitude =
            Number(
                location[0]
            );

        const latitude =
            Number(
                location[1]
            );

        if (
            !Number.isFinite(
                longitude
            ) ||
            !Number.isFinite(
                latitude
            )
        ) {
            return;
        }

        const center =
            ol.proj.fromLonLat([
                longitude,
                latitude,
            ]);

        radarFeatureRef.current
            .setGeometry(
                new ol.geom.Point(
                    center
                )
            );

        mapInstance.current
            .getView()
            .animate({
                center,

                duration:
                    500,
            });
    }, [
        searchCenter,
        userLocation,
    ]);

    // =========================================================
    // UPDATE SELECTED SEARCH LOCATION MARKER
    // =========================================================

    useEffect(() => {
        if (
            !window.ol ||
            !selectedLocationFeatureRef.current
        ) {
            return;
        }

        const longitude =
            Number(
                selectedLocation
                    ?.longitude
            );

        const latitude =
            Number(
                selectedLocation
                    ?.latitude
            );

        if (
            !Number.isFinite(
                longitude
            ) ||
            !Number.isFinite(
                latitude
            )
        ) {
            selectedLocationFeatureRef.current
                .setGeometry(
                    undefined
                );

            return;
        }

        selectedLocationFeatureRef.current
            .setGeometry(
                new window.ol.geom.Point(
                    window.ol.proj.fromLonLat(
                        [
                            longitude,
                            latitude,
                        ]
                    )
                )
            );
    }, [
        selectedLocation,
    ]);

    // =========================================================
    // ENABLE / DISABLE DRAG SEARCH MARKER
    // =========================================================

    useEffect(() => {
        if (
            !translateInteractionRef.current
        ) {
            return;
        }

        const longitude =
            Number(
                selectedLocation
                    ?.longitude
            );

        const latitude =
            Number(
                selectedLocation
                    ?.latitude
            );

        const hasSelectedLocation =
            Number.isFinite(
                longitude
            ) &&
            Number.isFinite(
                latitude
            );

        translateInteractionRef.current
            .setActive(
                Boolean(
                    selectedLocationDraggable &&
                    hasSelectedLocation
                )
            );
    }, [
        selectedLocation,
        selectedLocationDraggable,
    ]);

    // =========================================================
    // UPDATE MAP SIZE
    // =========================================================

    useEffect(() => {
        const ro =
            new ResizeObserver(
                () => {
                    mapInstance.current
                        ?.updateSize();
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
    // REFRESH PROVIDER MARKERS
    // =========================================================

    function refreshMarkers(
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
                    ) ===
                    "markers"
            );

        if (!markerLayer) {
            return;
        }

        refreshMarkersWithSource(
            ol,
            markerLayer.getSource(),
            markerList,
            mapInstance.current,
            providerOverlaysRef,
            onMarkerClickRef
        );
    }

    // =========================================================
    // RECENTER CAMERA + USER MARKER + RADAR - INSTANT
    // =========================================================

    const recenter =
        () => {
            let location =
                null;

            /*
             * Parent trả ngay GPS đã có, không chờ browser định vị lại.
             */
            if (
                typeof onRecenter ===
                "function"
            ) {
                try {
                    location =
                        onRecenter();
                } catch (error) {
                    console.error(
                        "RADAR RECENTER ERROR:",
                        error
                    );
                }
            }

            if (!location) {
                location =
                    userLocation;
            }

            if (
                !mapInstance.current ||
                !window.ol ||
                !Array.isArray(
                    location
                ) ||
                location.length < 2
            ) {
                return;
            }

            const longitude =
                Number(
                    location[0]
                );

            const latitude =
                Number(
                    location[1]
                );

            if (
                !Number.isFinite(
                    longitude
                ) ||
                !Number.isFinite(
                    latitude
                )
            ) {
                return;
            }

            const currentCenter =
                window.ol.proj.fromLonLat(
                    [
                        longitude,
                        latitude,
                    ]
                );

            /*
             * Marker xanh và radar về GPS ngay trước khi camera animate.
             */
            userFeatureRef.current
                ?.setGeometry(
                    new window.ol.geom.Point(
                        currentCenter
                    )
                );

            radarFeatureRef.current
                ?.setGeometry(
                    new window.ol.geom.Point(
                        currentCenter
                    )
                );

            /*
             * Giống nút Hủy:
             * chỉ đổi tâm, KHÔNG ép zoom để tránh cảm giác giật.
             */
            mapInstance.current
                .getView()
                .animate({
                    center:
                        currentCenter,

                    duration:
                        450,
                });

            mapInstance.current
                .render();
        };

    // =========================================================
    // RIPPLE VISUAL SIZE
    // =========================================================

    const safeVisualRadiusKm =
        Math.max(
            0.5,
            Math.min(
                Number(radiusKm) || 0.5,
                10
            )
        );

    const normalizedVisualRadius =
        Math.max(
            0,
            Math.min(
                (safeVisualRadiusKm - 0.5) /
                    9.5,
                1
            )
        );

    const radarVisualRadiusPx =
        120 +
        Math.sqrt(
            normalizedVisualRadius
        ) *
            80;

    // Vòng DOM bắt đầu đúng gần mép radar rồi mới loang ra toàn bản đồ.
    const rippleBaseSizePx =
        radarVisualRadiusPx * 2;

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
            <style>{`
                @keyframes ocean-tech-pulse-out {
                    0% {
                        transform: translate(-50%, -50%) scale(1.01);
                        opacity: 0;
                    }
                    10% {
                        opacity: 0.50;
                    }
                    42% {
                        opacity: 0.28;
                    }
                    72% {
                        opacity: 0.12;
                    }
                    100% {
                        transform: translate(-50%, -50%) scale(4.65);
                        opacity: 0;
                    }
                }

                @keyframes ocean-tech-core-breathe {
                    0%, 100% {
                        opacity: 0.28;
                        transform: translate(-50%, -50%) scale(0.995);
                    }
                    50% {
                        opacity: 0.48;
                        transform: translate(-50%, -50%) scale(1.018);
                    }
                }

                @keyframes ocean-tech-glow-breathe {
                    0%, 100% {
                        opacity: 0.22;
                    }
                    50% {
                        opacity: 0.44;
                    }
                }

                @keyframes ocean-tech-orbit-cw {
                    from {
                        transform: translate(-50%, -50%) rotate(0deg);
                    }
                    to {
                        transform: translate(-50%, -50%) rotate(360deg);
                    }
                }

                @keyframes ocean-tech-orbit-ccw {
                    from {
                        transform: translate(-50%, -50%) rotate(360deg);
                    }
                    to {
                        transform: translate(-50%, -50%) rotate(0deg);
                    }
                }

                @keyframes ocean-tech-node {
                    0%, 100% {
                        opacity: 0.30;
                        box-shadow: 0 0 4px rgba(34,211,238,0.28);
                    }
                    50% {
                        opacity: 0.95;
                        box-shadow: 0 0 11px rgba(34,211,238,0.75);
                    }
                }

                @keyframes ocean-provider-detected {
                    0% {
                        transform: translateY(2px) scale(0.90);
                        opacity: 0;
                    }
                    66% {
                        transform: translateY(-0.4px) scale(1.025);
                        opacity: 1;
                    }
                    100% {
                        transform: translateY(0) scale(1);
                        opacity: 1;
                    }
                }
            `}</style>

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
                PREMIUM TECH RADAR PULSE
                Hiệu ứng công nghệ nhưng vẫn nhẹ:
                - vòng năng lượng phân đoạn quay chậm quanh radar;
                - sóng radar phát ra ngoài bản đồ theo nhịp dài;
                - glow nền rất mờ, không che chi tiết bản đồ.
            ================================================= */}

            {olLoaded &&
                scanVisualActive && (
                    <div
                        ref={
                            scanRippleOverlayRef
                        }
                        className="
                            absolute
                            inset-0
                            z-[15]
                            overflow-hidden
                            pointer-events-none
                        "
                        style={{
                            "--ocean-ripple-x":
                                "50%",
                            "--ocean-ripple-y":
                                "50%",
                        }}
                    >
                        {/* Lớp ánh sáng nền: gần như trong suốt, chỉ tạo chiều sâu. */}
                        <div
                            className="absolute inset-0"
                            style={{
                                background:
                                    "radial-gradient(circle at var(--ocean-ripple-x) var(--ocean-ripple-y), rgba(103,232,249,0.075) 0%, rgba(59,130,246,0.038) 28%, rgba(30,64,175,0.012) 50%, transparent 72%)",
                                animation:
                                    "ocean-tech-glow-breathe 3.2s ease-in-out infinite",
                            }}
                        />

                        {/*
                            Sóng phát ra ngoài bản đồ. Không dùng đường tròn đơn sắc:
                            mỗi wave là một vòng gradient có các đoạn sáng/tối giống tín hiệu số.
                        */}
                        {[0, 1, 2].map(
                            (index) => (
                                <div
                                    key={index}
                                    className="absolute rounded-full"
                                    style={{
                                        left:
                                            "var(--ocean-ripple-x)",
                                        top:
                                            "var(--ocean-ripple-y)",
                                        width:
                                            `${rippleBaseSizePx}px`,
                                        height:
                                            `${rippleBaseSizePx}px`,
                                        background:
                                            "conic-gradient(from 18deg, rgba(103,232,249,0.02) 0deg, rgba(103,232,249,0.62) 22deg, rgba(96,165,250,0.26) 56deg, rgba(59,130,246,0.06) 100deg, transparent 132deg, transparent 192deg, rgba(34,211,238,0.26) 226deg, rgba(103,232,249,0.50) 266deg, transparent 318deg, rgba(103,232,249,0.02) 360deg)",
                                        WebkitMask:
                                            "radial-gradient(farthest-side, transparent calc(100% - 2.4px), #000 calc(100% - 2.4px))",
                                        mask:
                                            "radial-gradient(farthest-side, transparent calc(100% - 2.4px), #000 calc(100% - 2.4px))",
                                        filter:
                                            "drop-shadow(0 0 6px rgba(34,211,238,0.28))",
                                        animation:
                                            `ocean-tech-pulse-out 4.2s cubic-bezier(0.16, 0.62, 0.28, 1) ${index * 1.08}s infinite`,
                                    }}
                                />
                            )
                        )}

                        {/* Vòng HUD số 1 - quay chậm theo chiều kim đồng hồ. */}
                        <div
                            className="absolute rounded-full"
                            style={{
                                left:
                                    "var(--ocean-ripple-x)",
                                top:
                                    "var(--ocean-ripple-y)",
                                width:
                                    `${rippleBaseSizePx + 22}px`,
                                height:
                                    `${rippleBaseSizePx + 22}px`,
                                background:
                                    "conic-gradient(from 0deg, transparent 0deg 18deg, rgba(103,232,249,0.64) 18deg 35deg, transparent 35deg 92deg, rgba(96,165,250,0.40) 92deg 112deg, transparent 112deg 188deg, rgba(34,211,238,0.50) 188deg 204deg, transparent 204deg 286deg, rgba(147,197,253,0.34) 286deg 300deg, transparent 300deg 360deg)",
                                WebkitMask:
                                    "radial-gradient(farthest-side, transparent calc(100% - 2px), #000 calc(100% - 2px))",
                                mask:
                                    "radial-gradient(farthest-side, transparent calc(100% - 2px), #000 calc(100% - 2px))",
                                filter:
                                    "drop-shadow(0 0 5px rgba(34,211,238,0.24))",
                                animation:
                                    "ocean-tech-orbit-cw 8.5s linear infinite",
                            }}
                        />

                        {/* Vòng HUD số 2 - quay ngược chiều để tạo chiều sâu. */}
                        <div
                            className="absolute rounded-full"
                            style={{
                                left:
                                    "var(--ocean-ripple-x)",
                                top:
                                    "var(--ocean-ripple-y)",
                                width:
                                    `${rippleBaseSizePx + 38}px`,
                                height:
                                    `${rippleBaseSizePx + 38}px`,
                                background:
                                    "conic-gradient(from 40deg, transparent 0deg 44deg, rgba(125,211,252,0.25) 44deg 56deg, transparent 56deg 138deg, rgba(56,189,248,0.30) 138deg 152deg, transparent 152deg 254deg, rgba(96,165,250,0.23) 254deg 269deg, transparent 269deg 360deg)",
                                WebkitMask:
                                    "radial-gradient(farthest-side, transparent calc(100% - 1.5px), #000 calc(100% - 1.5px))",
                                mask:
                                    "radial-gradient(farthest-side, transparent calc(100% - 1.5px), #000 calc(100% - 1.5px))",
                                animation:
                                    "ocean-tech-orbit-ccw 12s linear infinite",
                            }}
                        />

                        {/* Vòng năng lượng ngay mép radar - thở rất nhẹ. */}
                        <div
                            className="absolute rounded-full border border-cyan-200/35"
                            style={{
                                left:
                                    "var(--ocean-ripple-x)",
                                top:
                                    "var(--ocean-ripple-y)",
                                width:
                                    `${rippleBaseSizePx + 8}px`,
                                height:
                                    `${rippleBaseSizePx + 8}px`,
                                boxShadow:
                                    "0 0 12px rgba(34,211,238,0.16), 0 0 28px rgba(59,130,246,0.08), inset 0 0 10px rgba(103,232,249,0.05)",
                                animation:
                                    "ocean-tech-core-breathe 2.8s ease-in-out infinite",
                            }}
                        />

                        {/* 4 node nhỏ trên vòng HUD, tạo cảm giác thiết bị đang khóa vùng quét. */}
                        {[
                            [0, -1],
                            [1, 0],
                            [0, 1],
                            [-1, 0],
                        ].map(([dx, dy], index) => (
                            <div
                                key={`node-${index}`}
                                className="absolute h-1.5 w-1.5 rounded-full bg-cyan-200"
                                style={{
                                    left:
                                        `calc(var(--ocean-ripple-x) + ${dx * (radarVisualRadiusPx + 11)}px)`,
                                    top:
                                        `calc(var(--ocean-ripple-y) + ${dy * (radarVisualRadiusPx + 11)}px)`,
                                    transform:
                                        "translate(-50%, -50%)",
                                    animation:
                                        `ocean-tech-node 2.6s ease-in-out ${index * 0.35}s infinite`,
                                }}
                            />
                        ))}
                    </div>
                )}

            {/* =================================================
                LEGEND + CURRENT LOCATION BUTTON
                Nút vị trí luôn nằm NGAY BÊN DƯỚI phần chú thích.
            ================================================= */}

            {olLoaded && (
                <div
                    className="
                        absolute
                        top-4
                        right-4
                        z-30
                        flex
                        flex-col
                        items-end
                        gap-2.5
                    "
                >
                    {/* LEGEND */}
                    <div
                        className="
                            flex
                            flex-col
                            gap-2
                            rounded-xl
                            border
                            border-[#CBD9E6]
                            bg-white/95
                            px-3
                            py-2.5
                            shadow-md
                            backdrop-blur-sm
                            pointer-events-none
                        "
                    >
                        <div
                            className="
                                flex
                                items-center
                                gap-2
                            "
                        >
                            <span
                                className="
                                    h-2.5
                                    w-2.5
                                    rounded-full
                                    bg-[#22C55E]
                                "
                            />

                            <span
                                className="
                                    text-[11px]
                                    font-semibold
                                    text-[#2F416D]
                                "
                            >
                                Đang hoạt động
                            </span>
                        </div>

                        <div
                            className="
                                flex
                                items-center
                                gap-2
                            "
                        >
                            <span
                                className="
                                    h-2.5
                                    w-2.5
                                    rounded-full
                                    bg-[#94A3B8]
                                "
                            />

                            <span
                                className="
                                    text-[11px]
                                    font-semibold
                                    text-[#64748B]
                                "
                            >
                                Đóng cửa
                            </span>
                        </div>

                        <div
                            className="
                                flex
                                items-center
                                gap-2
                            "
                        >
                            <span
                                className="
                                    h-2.5
                                    w-2.5
                                    rounded-full
                                    bg-[#2563EB]
                                "
                            />

                            <span
                                className="
                                    text-[11px]
                                    font-semibold
                                    text-[#64748B]
                                "
                            >
                                Vị trí của bạn
                            </span>
                        </div>

                        {selectedLocation && (
                            <div
                                className="
                                    flex
                                    items-center
                                    gap-2
                                "
                            >
                                <span
                                    className="
                                        h-2.5
                                        w-2.5
                                        rounded-full
                                        bg-[#F97316]
                                    "
                                />

                                <span
                                    className="
                                        text-[11px]
                                        font-semibold
                                        text-[#64748B]
                                    "
                                >
                                    Vị trí tìm kiếm
                                </span>
                            </div>
                        )}
                    </div>

                    {/* CURRENT LOCATION BUTTON */}
                    {showRecenterButton && (
                        <button
                            type="button"
                            onClick={
                                recenter
                            }
                            
                            className="
                                relative
                                flex
                                h-11
                                w-11
                                items-center
                                justify-center
                                rounded-full
                                border
                                border-[#2F416D]
                                bg-[#2F416D]
                                text-white

                                shadow-[0_8px_24px_rgba(47,65,109,0.40),0_3px_8px_rgba(15,23,42,0.14)]

                                transition-all
                                duration-200
                                ease-out

                                hover:-translate-y-0.5
                                hover:scale-105
                                hover:border-[#3E557F]
                                hover:bg-[#3E557F]
                                hover:shadow-[0_12px_30px_rgba(47,65,109,0.48)]

                                active:translate-y-0
                                active:scale-95
                            "

                            title="Về vị trí hiện tại"
                            aria-label="Về vị trí hiện tại"
                        >
                            <Navigation
                                size={20}
                                className="
                                    fill-white/20
                                    text-white
                                "
                            />
                        </button>
                    )}
                </div>
            )}

        </div>
    );
}

// =========================================================
// SEARCH LOCATION MARKER
// =========================================================

function createSearchLocationMarkerSvg() {
    const svg = `
        <svg
            xmlns="http://www.w3.org/2000/svg"
            width="46"
            height="54"
            viewBox="0 0 46 54"
        >
            <defs>
                <filter
                    id="search-shadow"
                    x="-50%"
                    y="-50%"
                    width="200%"
                    height="200%"
                >
                    <feDropShadow
                        dx="0"
                        dy="3"
                        stdDeviation="3"
                        flood-color="#000000"
                        flood-opacity="0.25"
                    />
                </filter>
            </defs>

            <g filter="url(#search-shadow)">
                <path
                    d="
                        M23 2
                        C11.4 2 3 10.5 3 22
                        C3 35.5 23 52 23 52
                        C23 52 43 35.5 43 22
                        C43 10.5 34.6 2 23 2
                        Z
                    "
                    fill="#F97316"
                    stroke="#FFFFFF"
                    stroke-width="3"
                />

                <circle
                    cx="23"
                    cy="21"
                    r="9"
                    fill="#FFFFFF"
                />

                <circle
                    cx="23"
                    cy="21"
                    r="4"
                    fill="#F97316"
                />
            </g>
        </svg>
    `;

    return (
        "data:image/svg+xml;charset=UTF-8," +
        encodeURIComponent(
            svg
        )
    );
}

// =========================================================
// PROVIDER MARKERS
// Avatar thật ở giữa + viền giọt nước đổi màu theo trạng thái.
// - Đang hoạt động: xanh lá #22C55E
// - Đóng cửa: xám #94A3B8
// =========================================================

const PROVIDER_MARKER_SVG_NS =
    "http://www.w3.org/2000/svg";

let providerMarkerClipSequence =
    0;

function getProviderAvatarUrl(
    item
) {
    const value =
        item?.avatarUrl ??
        item?.avatar ??
        item?.providerAvatarUrl ??
        item?.providerAvatar ??
        item?.provider?.avatar ??
        "";

    return typeof value ===
        "string"
        ? value.trim()
        : "";
}

function createSvgNode(
    name
) {
    return document.createElementNS(
        PROVIDER_MARKER_SVG_NS,
        name
    );
}

function createProviderMarkerElement(
    item,
    isOpen,
    onClick
) {
    const markerColor =
        isOpen
            ? "#22C55E"
            : "#94A3B8";

    const avatarUrl =
        getProviderAvatarUrl(
            item
        );

    const button =
        document.createElement(
            "button"
        );

    button.type =
        "button";

    button.title =
        item?.shopName ||
        item?.name ||
        "Nhà cung cấp";

    button.setAttribute(
        "aria-label",
        button.title
    );

    Object.assign(
        button.style,
        {
            width: "42px",
            height: "50px",
            padding: "0",
            margin: "0",
            border: "0",
            outline: "none",
            background: "transparent",
            display: "block",
            cursor: "pointer",
            lineHeight: "0",
            transformOrigin: "50% 100%",
            animation:
                "ocean-provider-detected 820ms cubic-bezier(0.2, 0.8, 0.2, 1) both",
            filter:
                "drop-shadow(0 2px 3px rgba(15,23,42,0.20))",
        }
    );

    const svg =
        createSvgNode(
            "svg"
        );

    svg.setAttribute(
        "width",
        "42"
    );

    svg.setAttribute(
        "height",
        "50"
    );

    svg.setAttribute(
        "viewBox",
        "0 0 42 50"
    );

    svg.setAttribute(
        "aria-hidden",
        "true"
    );

    // Marker giọt nước: thân ngoài chính là màu trạng thái.
    const pin =
        createSvgNode(
            "path"
        );

    pin.setAttribute(
        "d",
        [
            "M21 1.5",
            "C10.2 1.5 2.5 9.6 2.5 20.1",
            "C2.5 32.8 21 48 21 48",
            "C21 48 39.5 32.8 39.5 20.1",
            "C39.5 9.6 31.8 1.5 21 1.5",
            "Z",
        ].join(" ")
    );

    pin.setAttribute(
        "fill",
        markerColor
    );

    pin.setAttribute(
        "stroke",
        "#FFFFFF"
    );

    pin.setAttribute(
        "stroke-width",
        "2.5"
    );

    pin.setAttribute(
        "stroke-linejoin",
        "round"
    );

    svg.appendChild(
        pin
    );

    // Vòng trắng tách avatar khỏi viền trạng thái.
    const avatarBorder =
        createSvgNode(
            "circle"
        );

    avatarBorder.setAttribute(
        "cx",
        "21"
    );

    avatarBorder.setAttribute(
        "cy",
        "19.5"
    );

    avatarBorder.setAttribute(
        "r",
        "14"
    );

    avatarBorder.setAttribute(
        "fill",
        "#FFFFFF"
    );

    svg.appendChild(
        avatarBorder
    );

    const clipId =
        `provider-avatar-clip-${++providerMarkerClipSequence}`;

    const defs =
        createSvgNode(
            "defs"
        );

    const clipPath =
        createSvgNode(
            "clipPath"
        );

    clipPath.setAttribute(
        "id",
        clipId
    );

    const clipCircle =
        createSvgNode(
            "circle"
        );

    clipCircle.setAttribute(
        "cx",
        "21"
    );

    clipCircle.setAttribute(
        "cy",
        "19.5"
    );

    clipCircle.setAttribute(
        "r",
        "12.5"
    );

    clipPath.appendChild(
        clipCircle
    );

    defs.appendChild(
        clipPath
    );

    svg.insertBefore(
        defs,
        pin
    );

    // Fallback nhỏ, chỉ hiện khi provider chưa có avatar hoặc ảnh lỗi.
    const fallback =
        createSvgNode(
            "g"
        );

    const fallbackCircle =
        createSvgNode(
            "circle"
        );

    fallbackCircle.setAttribute(
        "cx",
        "21"
    );

    fallbackCircle.setAttribute(
        "cy",
        "19.5"
    );

    fallbackCircle.setAttribute(
        "r",
        "11"
    );

    fallbackCircle.setAttribute(
        "fill",
        "#F8FAFC"
    );

    fallback.appendChild(
        fallbackCircle
    );

    const fallbackHouse =
        createSvgNode(
            "path"
        );

    fallbackHouse.setAttribute(
        "d",
        [
            "M15.5 19",
            "L21 14.5",
            "L26.5 19",
            "V25",
            "H23.5",
            "V21.2",
            "H18.5",
            "V25",
            "H15.5",
            "Z",
        ].join(" ")
    );

    fallbackHouse.setAttribute(
        "fill",
        markerColor
    );

    fallback.appendChild(
        fallbackHouse
    );

    svg.appendChild(
        fallback
    );

    if (avatarUrl) {
        const avatar =
            createSvgNode(
                "image"
            );

        avatar.setAttribute(
            "x",
            "8.5"
        );

        avatar.setAttribute(
            "y",
            "7"
        );

        avatar.setAttribute(
            "width",
            "25"
        );

        avatar.setAttribute(
            "height",
            "25"
        );

        avatar.setAttribute(
            "preserveAspectRatio",
            "xMidYMid slice"
        );

        avatar.setAttribute(
            "clip-path",
            `url(#${clipId})`
        );

        avatar.setAttribute(
            "href",
            avatarUrl
        );

        avatar.addEventListener(
            "load",
            () => {
                fallback.style.display =
                    "none";
            }
        );

        avatar.addEventListener(
            "error",
            () => {
                avatar.remove();
                fallback.style.display =
                    "";
            }
        );

        // Đặt avatar trên fallback. Khi tải xong fallback sẽ ẩn.
        svg.appendChild(
            avatar
        );
    }

    button.appendChild(
        svg
    );

    button.addEventListener(
        "click",
        (event) => {
            event.preventDefault();
            event.stopPropagation();

            onClick?.(
                item
            );
        }
    );

    return button;
}

function clearProviderOverlays(
    map,
    providerOverlaysRef
) {
    if (
        !map ||
        !providerOverlaysRef
    ) {
        return;
    }

    providerOverlaysRef.current.forEach(
        (overlay) => {
            map.removeOverlay(
                overlay
            );
        }
    );

    providerOverlaysRef.current =
        [];
}

function refreshMarkersWithSource(
    ol,
    source,
    markerList,
    map,
    providerOverlaysRef,
    onMarkerClickRef
) {
    source.clear();

    clearProviderOverlays(
        map,
        providerOverlaysRef
    );

    if (
        !Array.isArray(
            markerList
        )
    ) {
        return;
    }

    markerList.forEach(
        (item, index) => {
            if (
                item?.lon == null ||
                item?.lat == null
            ) {
                return;
            }

            const longitude =
                Number(
                    item.lon
                );

            const latitude =
                Number(
                    item.lat
                );

            if (
                !Number.isFinite(
                    longitude
                ) ||
                !Number.isFinite(
                    latitude
                )
            ) {
                return;
            }

            const coordinate =
                ol.proj.fromLonLat(
                    [
                        longitude,
                        latitude,
                    ]
                );

            const feature =
                new ol.Feature({
                    geometry:
                        new ol.geom.Point(
                            coordinate
                        ),
                });

            // Giữ markerData để logic click/lookup cũ vẫn hoạt động.
            feature.set(
                "markerData",
                item
            );

            // Feature trong layer chỉ làm vùng hit nhẹ.
            // Phần nhìn thấy được render bằng Overlay DOM phía dưới.
            feature.setStyle(
                new ol.style.Style({
                    image:
                        new ol.style.Circle({
                            radius: 17,

                            fill:
                                new ol.style.Fill({
                                    color:
                                        "rgba(255,255,255,0.01)",
                                }),
                        }),
                })
            );

            source.addFeature(
                feature
            );

            if (!map) {
                return;
            }

            const isOpen =
                item.isOpen ===
                    true;

            const element =
                createProviderMarkerElement(
                    item,
                    isOpen,
                    (provider) => {
                        onMarkerClickRef?.current?.(
                            provider
                        );
                    }
                );

            // Kết quả mới xuất hiện theo nhịp nhẹ, tạo cảm giác radar vừa phát hiện provider.
            element.style.animationDelay =
                `${Math.min(
                    index * 85,
                    420
                )}ms`;

            const overlay =
                new ol.Overlay({
                    element,
                    position:
                        coordinate,
                    positioning:
                        "bottom-center",
                    stopEvent:
                        true,
                    insertFirst:
                        false,
                });

            overlay.set(
                "markerData",
                item
            );

            map.addOverlay(
                overlay
            );

            providerOverlaysRef?.current?.push(
                overlay
            );
        }
    );
}

// =========================================================
// RADAR STYLE
// =========================================================

function buildRadarStyle(
    ol,
    radiusRef,
    angleRef,
    waveRef,
    scanModeRef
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

            const radiusKm =
                Math.max(
                    0.5,
                    Math.min(
                        Number(
                            radiusRef.current
                        ) || 0.5,
                        10
                    )
                );

            /*
             * Giữ hình radar đúng phong cách BẢN CŨ, nhưng kích thước
             * được giới hạn bằng pixel để không tràn khỏi bản đồ.
             *
             * Bán kính tìm kiếm vẫn là giá trị THẬT gửi xuống Search Service.
             * Phần dưới chỉ là kích thước hiển thị trực quan trên map.
             *
             * 0.5 km  -> ~120px
             * 1 km    -> ~138px
             * 2 km    -> ~152px
             * 3 km    -> ~161px
             * 5 km    -> ~175px
             * 7.5 km  -> ~189px
             * 10 km   -> ~200px
             *
             * Vì vậy khi tăng bán kính, radar sẽ lớn lên thấy rõ hơn bản v5,
             * nhưng không tăng tuyến tính quá mạnh đến mức tràn màn hình.
             */
            const normalizedRadius =
                Math.max(
                    0,
                    Math.min(
                        (radiusKm - 0.5) /
                            9.5,
                        1
                    )
                );

            const easedRadius =
                Math.sqrt(
                    normalizedRadius
                );

            const radiusPx =
                120 +
                easedRadius * 80;

            const scanning =
                Boolean(
                    scanModeRef.current
                );

            const angle =
                angleRef.current;

            const wave =
                waveRef.current;

            ctx.save();

            // =================================================
            // SCAN GLOW - chỉ hiện rõ khi đang quét
            // =================================================

            if (scanning) {
                const glow =
                    ctx.createRadialGradient(
                        x,
                        y,
                        radiusPx * 0.35,
                        x,
                        y,
                        radiusPx * 1.12
                    );

                glow.addColorStop(
                    0,
                    "rgba(59,130,246,0.03)"
                );

                glow.addColorStop(
                    0.72,
                    "rgba(34,211,238,0.09)"
                );

                glow.addColorStop(
                    1,
                    "rgba(34,211,238,0)"
                );

                ctx.beginPath();
                ctx.arc(
                    x,
                    y,
                    radiusPx * 1.12,
                    0,
                    2 * Math.PI
                );
                ctx.fillStyle =
                    glow;
                ctx.fill();
            }

            // =================================================
            // RADAR AREA - GIỐNG GIAO DIỆN CŨ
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
                scanning
                    ? "rgba(37,99,235,0.12)"
                    : "rgba(37,99,235,0.10)";

            ctx.fill();

            // =================================================
            // OUTER BORDER
            // =================================================

            ctx.save();
            ctx.beginPath();
            ctx.arc(
                x,
                y,
                radiusPx,
                0,
                2 * Math.PI
            );

            ctx.strokeStyle =
                scanning
                    ? "rgba(30,64,175,1)"
                    : "rgba(30,64,175,0.95)";

            ctx.lineWidth =
                scanning
                    ? 3.4
                    : 3.2;

            if (scanning) {
                ctx.shadowColor =
                    "rgba(59,130,246,0.42)";
                ctx.shadowBlur =
                    9;
            }

            ctx.stroke();
            ctx.restore();

            // =================================================
            // WAVE
            // =================================================

            const waves =
                scanning
                    ? [
                          wave,
                          (wave + 0.5) % 1,
                      ]
                    : [wave];

            waves.forEach(
                (
                    progress,
                    index
                ) => {
                    const waveR =
                        radiusPx *
                        progress;

                    const waveAlpha =
                        (1 - progress) *
                        (scanning
                            ? index === 0
                                ? 0.62
                                : 0.34
                            : 0.55);

                    ctx.save();
                    ctx.beginPath();
                    ctx.arc(
                        x,
                        y,
                        waveR,
                        0,
                        2 * Math.PI
                    );

                    ctx.strokeStyle =
                        scanning
                            ? `rgba(34,211,238,${waveAlpha})`
                            : `rgba(59,130,246,${waveAlpha})`;

                    ctx.lineWidth =
                        scanning
                            ? 2.7
                            : 2.5;

                    if (scanning) {
                        ctx.shadowColor =
                            "rgba(59,130,246,0.5)";
                        ctx.shadowBlur =
                            6;
                    }

                    ctx.stroke();
                    ctx.restore();
                }
            );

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
                scanning
                    ? "rgba(37,99,235,0.19)"
                    : "rgba(37,99,235,0.14)";

            ctx.lineWidth =
                1;

            ctx.stroke();

            // =================================================
            // TICKS - GIỐNG BẢN CŨ
            // =================================================

            ctx.save();

            ctx.translate(
                x,
                y
            );

            const ticks =
                60;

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
                        ? scanning
                            ? "rgba(37,99,235,0.72)"
                            : "rgba(37,99,235,0.55)"
                        : scanning
                          ? "rgba(96,165,250,0.32)"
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

            const sweep =
                scanning
                    ? Math.PI * 0.58
                    : Math.PI / 2;

            const slices =
                scanning
                    ? 34
                    : 28;

            for (
                let i = 0;
                i < slices;
                i++
            ) {
                const ratio =
                    i /
                    slices;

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
                        ratio *
                        (scanning
                            ? 0.56
                            : 0.48)
                    })`;

                ctx.fill();
            }

            // =================================================
            // RADAR NEEDLE
            // =================================================

            ctx.save();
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
                scanning
                    ? "rgba(37,99,235,1)"
                    : "rgba(37,99,235,0.85)";

            ctx.lineWidth =
                scanning
                    ? 3.2
                    : 3;

            if (scanning) {
                ctx.shadowColor =
                    "rgba(59,130,246,0.65)";
                ctx.shadowBlur =
                    9;
            }

            ctx.stroke();
            ctx.restore();

            // =================================================
            // SCANNING SIGNALS
            // Chỉ thêm khi đang search để giao diện thường vẫn giống cũ.
            // =================================================

            if (scanning) {
                const signals = [
                    {
                        angle:
                            -0.45,
                        distance:
                            0.50,
                    },
                    {
                        angle:
                            1.72,
                        distance:
                            0.68,
                    },
                    {
                        angle:
                            2.82,
                        distance:
                            0.40,
                    },
                ];

                signals.forEach(
                    (
                        signal,
                        index
                    ) => {
                        const pulse =
                            0.5 +
                            0.5 *
                                Math.sin(
                                    angle *
                                        3 +
                                        index *
                                            1.8
                                );

                        const sx =
                            x +
                            Math.cos(
                                signal.angle
                            ) *
                                radiusPx *
                                signal.distance;

                        const sy =
                            y +
                            Math.sin(
                                signal.angle
                            ) *
                                radiusPx *
                                signal.distance;

                        ctx.save();
                        ctx.beginPath();
                        ctx.arc(
                            sx,
                            sy,
                            2.1 +
                                pulse *
                                    1.1,
                            0,
                            2 * Math.PI
                        );

                        ctx.fillStyle =
                            `rgba(103,232,249,${0.55 + pulse * 0.35})`;

                        ctx.shadowColor =
                            "rgba(34,211,238,0.9)";

                        ctx.shadowBlur =
                            8;

                        ctx.fill();
                        ctx.restore();
                    }
                );
            }


            // =================================================
            // TECH HUD RING + TARGET LOCK
            // Chỉ xuất hiện trong lúc đang quét.
            // =================================================

            if (scanning) {
                const hudPulse =
                    0.5 +
                    0.5 *
                        Math.sin(
                            angle * 2.4
                        );

                // Vòng HUD phân đoạn quay ngược chiều radar.
                ctx.save();
                ctx.translate(
                    x,
                    y
                );
                ctx.rotate(
                    -angle * 0.72
                );

                const hudRadius =
                    radiusPx * 0.74;

                for (
                    let i = 0;
                    i < 10;
                    i++
                ) {
                    const startAngle =
                        (i / 10) *
                            Math.PI *
                            2;

                    const endAngle =
                        startAngle +
                        Math.PI *
                            0.11;

                    ctx.beginPath();
                    ctx.arc(
                        0,
                        0,
                        hudRadius,
                        startAngle,
                        endAngle
                    );

                    ctx.strokeStyle =
                        i % 2 === 0
                            ? "rgba(103,232,249,0.54)"
                            : "rgba(96,165,250,0.28)";

                    ctx.lineWidth =
                        i % 2 === 0
                            ? 1.7
                            : 1.1;

                    ctx.stroke();
                }

                ctx.restore();

                // Target-lock ở tâm radar.
                ctx.save();
                ctx.strokeStyle =
                    `rgba(103,232,249,${0.55 + hudPulse * 0.30})`;
                ctx.lineWidth =
                    1.4;
                ctx.shadowColor =
                    "rgba(34,211,238,0.75)";
                ctx.shadowBlur =
                    6;

                const lockRadius =
                    9 +
                    hudPulse * 2;

                ctx.beginPath();
                ctx.arc(
                    x,
                    y,
                    lockRadius,
                    0,
                    2 * Math.PI
                );
                ctx.stroke();

                const lockGap =
                    5;
                const lockLength =
                    8;

                ctx.beginPath();
                ctx.moveTo(
                    x - lockGap - lockLength,
                    y
                );
                ctx.lineTo(
                    x - lockGap,
                    y
                );
                ctx.moveTo(
                    x + lockGap,
                    y
                );
                ctx.lineTo(
                    x + lockGap + lockLength,
                    y
                );
                ctx.moveTo(
                    x,
                    y - lockGap - lockLength
                );
                ctx.lineTo(
                    x,
                    y - lockGap
                );
                ctx.moveTo(
                    x,
                    y + lockGap
                );
                ctx.lineTo(
                    x,
                    y + lockGap + lockLength
                );
                ctx.stroke();

                ctx.restore();
            }

            ctx.restore();
        },
    });
}

