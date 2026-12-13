import React, { forwardRef, useEffect, useImperativeHandle, useMemo, useRef, useState } from "react";
import { ActivityIndicator, Linking, Pressable, Text, View } from "react-native";
import { WebView, type WebViewMessageEvent, type WebViewProps } from "react-native-webview";
export type MapPoint = {
    latitude: number;
    longitude: number;
};
export type MapGpsPopup = {
    title: string;
    description?: string;
};

export type MapProvider = MapPoint & {
    id: string;
    open: boolean;
    selected: boolean;
    avatarUrl?: string;
    name?: string;
};
export type OceanOsmMapRef = {
    focus: (point: MapPoint, zoom?: number) => void;
    fit: (points: MapPoint[]) => void;
};
type Props = {
    center: MapPoint;
    zoom?: number;
    point?: MapPoint | null;
    gps?: MapPoint | null;
    gpsPopup?: MapGpsPopup | null;
    route?: MapPoint[];
    fitMarkers?: boolean;
    radar?: MapPoint | null;
    radiusKm?: number;
    providers?: MapProvider[];
    interactive?: boolean;
    attributionPosition?: "footer" | "top-right";
    picking?: boolean;
    onReadyChange?: (ready: boolean) => void;
    onPick?: (point: MapPoint) => void;
    onDragStart?: () => void;
    onProviderPress?: (id: string) => void;
};
const TILE_URL = process.env.EXPO_PUBLIC_MAP_TILE_URL?.trim() || "";

const OPENLAYERS_BASE_URL =
    (process.env.EXPO_PUBLIC_OPENLAYERS_BASE_URL?.trim() || "")
        .replace(/\/+$/, "");

const escapeAttribute = (value: string) =>
    value.replace(/&/g, "&amp;")
        .replace(/"/g, "&quot;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;");
const valid = (p: any): p is MapPoint => !!p && typeof p.latitude === "number" && typeof p.longitude === "number" && Number.isFinite(p.latitude) && Number.isFinite(p.longitude) && Math.abs(p.latitude) <= 90 && Math.abs(p.longitude) <= 180;
const json = (v: unknown) => JSON.stringify(v).replace(/</g, "\\u003c").replace(/\u2028/g, "\\u2028").replace(/\u2029/g, "\\u2029");
function html(interactive: boolean, picking: boolean, center: MapPoint, zoom: number) {
    return `
<!doctype html>
<html>
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no">
${OPENLAYERS_BASE_URL ? `<link rel="stylesheet" href="${escapeAttribute(OPENLAYERS_BASE_URL + "/ol.css")}">` : ""}
<style>
    html,body,#map {
    margin:0;
    width:100%;
    height:100%;
    overflow:hidden;
    background:#f5efeb
    }
    .ol-attribution {
    display:none
    }
    .radar {
    width:0;
    height:0;
    border:0;
    border-radius:50%;
    background:repeating-radial-gradient(circle closest-side,transparent 0 24%,#2563eb22 24% 25%),#2563eb12;
    pointer-events:none;
    position:relative;
    overflow:hidden;
    box-sizing:border-box
    }
    .sweep {
    position:absolute;
    inset:0;
    border-radius:50%;
    background:conic-gradient(from 0deg,transparent 0deg,transparent 285deg,#2563eb44 359deg);
    animation:spin 13s linear infinite
    }
    .wave {
    position:absolute;
    inset:0;
    border:1px solid #2563eb88;
    border-radius:50%;
    animation:wave 4.2s linear infinite
    }
    @keyframes spin {
    to {
    transform:rotate(360deg)
    }
    }
    @keyframes wave {
    from {
    transform:scale(.05);
    opacity:.7
    }
    to {
    transform:scale(1);
    opacity:0
    }
    }

    .gps-pulse {
    position: relative;
    width: 16px;
    height: 16px;
    border-radius: 50%;
    pointer-events: none;
    }

    .gps-pulse::before {
        content: '';
        position: absolute;
        inset: 0;
        border-radius: 50%;
        background: rgba(37, 99, 235, 0.35);
        animation: gpsPulse 2s ease-out infinite;
    }

    @keyframes gpsPulse {
        0% {
            transform: scale(1);
            opacity: 0.8;
        }

        100% {
            transform: scale(3);
            opacity: 0;
        }
    }
    
</style>
</head>
<body>
<div id="map">
</div>
${OPENLAYERS_BASE_URL ? `<script src="${escapeAttribute(OPENLAYERS_BASE_URL + "/dist/ol.js")}"></script>` : ""}
<script>
    (function () {
        const send = (type, data) => window.ReactNativeWebView.postMessage(JSON.stringify({ type, data }));
        try {
            if (!${json(OPENLAYERS_BASE_URL)})
                throw Error('Thiếu EXPO_PUBLIC_OPENLAYERS_BASE_URL');
            if (!${json(TILE_URL)})
                throw Error('Thiếu EXPO_PUBLIC_MAP_TILE_URL');
            if (!window.ol)
                throw Error('Không tải được OpenLayers');
            const project = p => ol.proj.fromLonLat([p.longitude, p.latitude]);
            const unproject = c => { const a = ol.proj.toLonLat(c); return { longitude: a[0], latitude: a[1] }; };
            const tileUrls = new WeakMap();

const source = new ol.source.XYZ({
    url: ${json(TILE_URL)},

    maxZoom: 19,

    attributions: '© OpenStreetMap contributors',

    tileLoadFunction: function (tile, src) {
        tileUrls.set(tile, src);

        tile.getImage().src = src;
    }
});
            // Chờ các tile của lượt tải hiện tại trước khi báo lỗi nền.
            // Một vài tile lỗi không đồng nghĩa toàn bộ bản đồ bị lỗi.
            let failures = 0;
            let successes = 0;
            let outstanding = 0;
            let tileTimer;
            let tileWarning = false;
            const settleTiles = () => {
                clearTimeout(tileTimer);
                tileTimer = setTimeout(() => {
                    if (outstanding > 0) return;
                    if (failures > 0 && successes === 0 && !tileWarning) {
                        tileWarning = true;
                        send('tileError');
                    }
                    failures = 0;
                    successes = 0;
                }, 1500);
            };
            source.on('tileloadstart', () => {
                outstanding++;
                clearTimeout(tileTimer);
            });
source.on('tileloaderror', (event) => {
    outstanding = Math.max(0, outstanding - 1);

    failures++;

    send('tileDebug', {
        url: tileUrls.get(event.tile) || 'UNKNOWN',
        zoom: view.getZoom(),
        picking: ${picking},
        userAgent: navigator.userAgent,
        failures: failures
    });

    settleTiles();
});
            source.on('tileloadend', () => {
                outstanding = Math.max(0, outstanding - 1);
                successes++;
                if (tileWarning) {
                    tileWarning = false;
                    send('tileOk');
                }
                settleTiles();
            });
            const vectors = new ol.source.Vector();
            const layer = new ol.layer.Vector({ source: vectors, zIndex: 10 });
            const view = new ol.View({ center: project(${json(center)}), zoom: ${zoom}, minZoom: 3, maxZoom: 19 });
            const map = new ol.Map({ target: 'map', layers: [new ol.layer.Tile({ source }), layer], view, controls: [], interactions: ${interactive} ? (typeof ol.interaction.defaults === 'function' ? ol.interaction.defaults : ol.interaction.defaults.defaults)({ altShiftDragRotate: false, pinchRotate: false }) : [] });
            const radarElement = document.createElement('div');
            radarElement.className = 'radar';
            radarElement.innerHTML = '<div class="sweep"></div><div class="wave"></div>';
            const overlay = new ol.Overlay({ element: radarElement, positioning: 'center-center', stopEvent: false });
            map.addOverlay(overlay);

            // Dùng cùng hình học địa lý cho viền, hiệu ứng và căn bản đồ.
            let radarGeometry = null;
            let radarFitKey = null;
            let lastRadarFitKey = null;

            function resizeRadar() {
                if (!radarGeometry) return;

                const resolution = view.getResolution();
                if (!Number.isFinite(resolution) || resolution <= 0) return;

                const extent = radarGeometry.getExtent();
                radarElement.style.width = ((extent[2] - extent[0]) / resolution) + 'px';
                radarElement.style.height = ((extent[3] - extent[1]) / resolution) + 'px';
                overlay.setPosition(ol.extent.getCenter(extent));
            }

            // Chỉ lưu dấu đã căn sau khi vùng hiển thị đủ kích thước.
            function fitRadar(force = false) {
                if (!radarGeometry || !radarFitKey) return;
                if (!force && lastRadarFitKey === radarFitKey) return;

                const size = map.getSize();
                if (!size || size[0] < 32 || size[1] < 32) return;

                const horizontal = Math.min(24, Math.floor(size[0] * 0.08));
                const top = Math.min(30, Math.floor(size[1] * 0.08));
                const bottom = Math.min(110, Math.floor(size[1] * 0.25));

                view.cancelAnimations();
                view.fit(radarGeometry.getExtent(), {
                    size: size,
                    padding: [45, 65, 125, 65],
                    maxZoom: 19,
                    nearest: false
                });
                lastRadarFitKey = radarFitKey;
                resizeRadar();
            }

            view.on('change:resolution', resizeRadar);

            // Popup riêng cho GPS theo dõi đơn, không ảnh hưởng Radar.
            const gpsPopupElement = document.createElement('div');
            gpsPopupElement.style.cssText = 'background:#fff;border:1px solid #e2e8f0;border-radius:6px;padding:8px 10px;min-width:140px;max-width:200px;box-shadow:0 2px 10px rgba(0,0,0,.12);font:11px/16px Arial,sans-serif';
            const gpsPopupTitle = document.createElement('div');
            gpsPopupTitle.style.cssText = 'font-weight:600;color:#2563eb';
            const gpsPopupDescription = document.createElement('div');
            gpsPopupDescription.style.cssText = 'color:#64748b;margin-top:3px';
            gpsPopupElement.appendChild(gpsPopupTitle);
            gpsPopupElement.appendChild(gpsPopupDescription);
            const gpsPopupOverlay = new ol.Overlay({
                element: gpsPopupElement,
                positioning: 'bottom-center',
                offset: [0, -15],
                stopEvent: true
            });
            map.addOverlay(gpsPopupOverlay);
            // Hiệu ứng lan sóng tại vị trí GPS.
            const gpsPulseElement = document.createElement('div');
            gpsPulseElement.className = 'gps-pulse';

            const gpsPulseOverlay = new ol.Overlay({
                element: gpsPulseElement,
                positioning: 'center-center',
                stopEvent: false
            });

            map.addOverlay(gpsPulseOverlay);
            let currentGps = null;
            let currentGpsPopup = null;
            let gpsPopupOpened = false;
            function closeGpsPopup() {
                gpsPopupOpened = false;
                gpsPopupOverlay.setPosition(undefined);
            }
            function refreshGpsPopup() {
                if (!gpsPopupOpened || !currentGps || !currentGpsPopup) {
                    closeGpsPopup();
                    return;
                }
                gpsPopupTitle.textContent = currentGpsPopup.title || '';
                gpsPopupDescription.textContent = currentGpsPopup.description || '';
                gpsPopupDescription.style.display = currentGpsPopup.description ? '' : 'none';
                gpsPopupOverlay.setPosition(project(currentGps));
            }
            gpsPopupElement.addEventListener('click', closeGpsPopup);
            const pin = (color, store, selected) => new ol.style.Style({ image: new ol.style.Icon({ src: 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="34" height="42" viewBox="0 0 34 42"><path d="M17 1C8 1 2 8 2 17C2 28 17 40 17 40S32 28 32 17C32 8 26 1 17 1Z" fill="' + color + '" stroke="white" stroke-width="2"/><circle cx="17" cy="16" r="8" fill="white"/>' + (store ? '<path d="M12 15h10v7H12zM11 15l2-5h8l2 5" fill="none" stroke="' + color + '" stroke-width="1.5"/>' : '<circle cx="17" cy="16" r="3" fill="' + color + '"/>') + '</svg>'), anchor: [.5, 1], scale: selected ? 1.12 : 1 }), zIndex: selected ? 30 : 20 });
            // Ghim cửa hàng giống Web: giọt nước, avatar tròn và màu trạng thái.
            const providerOverlays = new Map();
            function createProviderElement(p) {
                const color = p.open ? '#22C55E' : '#94A3B8';
                const button = document.createElement('button');
                button.type = 'button';
                button.setAttribute('aria-label', p.name || 'Nhà cung cấp');
                button.style.cssText = 'position:relative;display:block;width:42px;height:50px;padding:0;margin:0;border:0;background:transparent;cursor:pointer;line-height:0;pointer-events:auto;transform-origin:50% 100%;filter:drop-shadow(0 2px 3px rgba(15,23,42,.20))';
                if (p.selected) button.style.transform = 'scale(1.12)';

                // SVG chỉ chứa hình ghim và biểu tượng dự phòng, không nhúng URL ảnh.
                button.innerHTML = '<svg width="42" height="50" viewBox="0 0 42 50" aria-hidden="true"><path d="M21 1.5 C10.2 1.5 2.5 9.6 2.5 20.1 C2.5 32.8 21 48 21 48 C21 48 39.5 32.8 39.5 20.1 C39.5 9.6 31.8 1.5 21 1.5 Z" fill="' + color + '" stroke="#FFFFFF" stroke-width="2.5" stroke-linejoin="round"/><circle cx="21" cy="19.5" r="14" fill="#FFFFFF"/><circle cx="21" cy="19.5" r="11" fill="#F8FAFC"/><path d="M15.5 19 L21 14.5 L26.5 19 V25 H23.5 V21.2 H18.5 V25 H15.5 Z" fill="' + color + '"/></svg>';

                if (typeof p.avatarUrl === 'string' && (p.avatarUrl.startsWith('http://') || p.avatarUrl.startsWith('https://'))) {
                    const image = document.createElement('img');
                    image.alt = '';
                    image.draggable = false;
                    image.style.cssText = 'position:absolute;left:8.5px;top:7px;width:25px;height:25px;object-fit:cover;border-radius:50%;pointer-events:none;visibility:hidden';
                    image.onload = () => { image.style.visibility = 'visible'; };
                    image.onerror = () => { image.remove(); };
                    button.appendChild(image);
                    image.src = p.avatarUrl;
                }

                button.addEventListener('click', event => {
                    event.preventDefault();
                    event.stopPropagation();
                    send('provider', String(p.id));
                });
                return button;
            }

            // Giữ overlay cũ nếu dữ liệu không đổi để tránh tải lại avatar.
            function refreshProviderOverlays(providers) {
                const active = new Set();
                for (const p of providers) {
                    const id = String(p.id);
                    active.add(id);
                    const signature = JSON.stringify([p.open, p.selected, p.avatarUrl, p.name]);
                    let entry = providerOverlays.get(id);
                    if (!entry || entry.signature !== signature) {
                        if (entry) map.removeOverlay(entry.overlay);
                        const element = createProviderElement(p);
                        const providerOverlay = new ol.Overlay({
                            element,
                            positioning: 'bottom-center',
                            stopEvent: true,
                            insertFirst: false,
                        });
                        map.addOverlay(providerOverlay);
                        entry = { overlay: providerOverlay, signature };
                        providerOverlays.set(id, entry);
                    }
                    entry.overlay.setPosition(project(p));
                }
                for (const [id, entry] of providerOverlays) {
                    if (!active.has(id)) {
                        map.removeOverlay(entry.overlay);
                        providerOverlays.delete(id);
                    }
                }
            }

            const dot = color => new ol.style.Style({ image: new ol.style.Circle({ radius: 7, fill: new ol.style.Fill({ color }), stroke: new ol.style.Stroke({ color: 'white', width: 2 }) }), zIndex: 15 });
            const marker = new ol.Feature();
            marker.set('kind', 'point');
            marker.setStyle(pin('#F97316', false, false));
            const dragFeatures = new ol.Collection([marker]);
            const translate = new ol.interaction.Translate({ features: dragFeatures });
            let dragging = false, lastDrag = 0;
            translate.on('translatestart', () => { dragging = true; send('dragStart'); });
            translate.on('translateend', () => { dragging = false; lastDrag = Date.now(); send('pick', unproject(marker.getGeometry().getCoordinates())); });
            if (${picking})
                map.addInteraction(translate);
            function feature(p, style, kind, id) { const f = new ol.Feature(new ol.geom.Point(project(p))); f.set('kind', kind); f.set('id', id); f.setStyle(style); vectors.addFeature(f); }
            window.oceanUpdate = function (s) {
                if (dragging)
                    return;
                vectors.clear();
                if (Array.isArray(s.route) && s.route.length > 1) {
                    const line = new ol.Feature(new ol.geom.LineString(s.route.map(project)));
                    line.setStyle(new ol.style.Style({stroke:new ol.style.Stroke({color:'#2563EB',width:4}),zIndex:2}));
                    vectors.addFeature(line);
                }
                // Vẽ vùng tìm kiếm theo km thực tế, không dùng bán kính pixel cố định.
                const radius = Number(s.radiusKm);
                radarGeometry = null;
                radarFitKey = null;

                if (s.radar && Number.isFinite(radius) && radius > 0) {
                    radarGeometry = ol.geom.Polygon.circular(
                        [s.radar.longitude, s.radar.latitude],
                        radius * 1000,
                        128
                    ).transform('EPSG:4326', 'EPSG:3857');

                    radarFitKey = [s.radar.latitude, s.radar.longitude, radius].join(':');

                    const circle = new ol.Feature(radarGeometry);
                    circle.setStyle(new ol.style.Style({
                        stroke: new ol.style.Stroke({ color: '#2563eb99', width: 1.5 }),
                        fill: new ol.style.Fill({ color: '#2563eb12' }),
                        zIndex: 1
                    }));
                    vectors.addFeature(circle);
                    resizeRadar();
                } else {
                    overlay.setPosition(undefined);
                    lastRadarFitKey = null;
                }

                currentGps = s.gps || null;
                gpsPulseOverlay.setPosition(
                    currentGps ? project(currentGps) : undefined
                );
                currentGpsPopup = s.gpsPopup || null;
                if (s.gps)
                    feature(s.gps, dot('#2563EB'), 'gps');
                if (gpsPopupOpened)
                    refreshGpsPopup();
                if (s.radar && !s.point)
                    feature(s.radar, dot(s.custom ? '#F97316' : '#2563EB'), 'radar');
                if (s.point) {
                    marker.setGeometry(new ol.geom.Point(project(s.point)));
                    vectors.addFeature(marker);
                }
                else
                    marker.setGeometry(undefined);
                translate.setActive(!!s.point && ${picking});
                refreshProviderOverlays(Array.isArray(s.providers) ? s.providers : []);
                map.updateSize();
                fitRadar();
            };
            window.oceanFit = function (points) {
                if (!Array.isArray(points) || points.length < 2) return;
                const extent = ol.extent.boundingExtent(points.map(project));
                view.cancelAnimations();
                map.updateSize();
                view.fit(extent,{padding:[20,20,20,20],maxZoom:16,duration:250});
            };
            window.oceanFocus = function (p, z) {
                view.cancelAnimations();
                if (${picking}) {
                    map.updateSize();
                    view.setCenter(project(p));
                    if (typeof z === 'number') view.setZoom(z);
                    return;
                }

                view.animate({
                    center: project(p),

                    zoom: typeof z === 'number'
                        ? z
                        : view.getZoom(),

                    duration: typeof z === 'number'
                        ? 800
                        : 350,

                    easing: ol.easing.easeOut
                });
            };
            map.on('singleclick', e => {
                if (dragging || Date.now() - lastDrag < 350) return;
                const f = map.forEachFeatureAtPixel(e.pixel, feature => {
                    const kind = feature.get('kind');
                    return kind === 'provider' || kind === 'point' ||
                        (kind === 'gps' && currentGpsPopup) ? feature : undefined;
                }, { hitTolerance: 6 });
                if (f && f.get('kind') === 'gps' && currentGpsPopup) {
                    gpsPopupOpened = !gpsPopupOpened;
                    if (gpsPopupOpened) refreshGpsPopup();
                    else closeGpsPopup();
                    return;
                }
                closeGpsPopup();
                if (f && f.get('kind') === 'provider') {
                    send('provider', f.get('id'));
                    return;
                }
                if (${picking} && (!f || f.get('kind') !== 'point'))
                    send('pick', unproject(e.coordinate));
            });
            // Đồng bộ kích thước sau khi modal hoặc bàn phím thay đổi layout.
            let resizeFrame;
            window.oceanResize = function () {
                cancelAnimationFrame(resizeFrame);
                resizeFrame = requestAnimationFrame(() => {
                    const previousSize = map.getSize()?.slice();
                    map.updateSize();
                    const nextSize = map.getSize();
                    const changed = !previousSize || !nextSize ||
                        previousSize[0] !== nextSize[0] || previousSize[1] !== nextSize[1];
                    fitRadar(changed);
                    resizeRadar();
                    map.render();
                });
            };
            window.addEventListener('resize', window.oceanResize);
            if (typeof ResizeObserver !== 'undefined') {
                const observer = new ResizeObserver(window.oceanResize);
                observer.observe(document.getElementById('map'));
            }
            requestAnimationFrame(() => {
                map.updateSize();
                send('ready');
            });
        }
        catch (e) {
            send('error', String(e.message || e));
        }
    })();
    </script>
</body>
</html>
`;
}
const OceanOsmMap = forwardRef<OceanOsmMapRef, Props>(function OceanOsmMap({ center, onReadyChange, zoom = 17, point = null, gps = null, gpsPopup = null, route = [], fitMarkers = false, radar = null, radiusKm = 0, providers = [], interactive = true, attributionPosition = "footer", picking = false, onPick, onDragStart, onProviderPress }, ref) {
    const web = useRef<React.ComponentRef<typeof WebView>>(null);
    const [ready, setReady] = useState(false);
    const [readyVersion, setReadyVersion] = useState(0);
    const [layout, setLayout] = useState({ width: 0, height: 0 });

    useEffect(() => {
        if (!ready || layout.width <= 0 || layout.height <= 0) return;
        web.current?.injectJavaScript(
            "window.oceanResize && window.oceanResize();true;"
        );
    }, [ready, layout.width, layout.height]);
        useEffect(() => {
        onReadyChange?.(ready);
    }, [
        ready,
        onReadyChange,
    ]);

    useEffect(() => {
        return () => {
            onReadyChange?.(false);
        };
    }, [onReadyChange]);
    const [error, setError] = useState("");
    const [tileError, setTileError] = useState(false);
    const [attempt, setAttempt] = useState(0);
    const initial = useRef({ center, zoom });
    const pending = useRef<
        { kind: 'focus'; point: MapPoint; zoom?: number } |
        { kind: 'fit'; points: MapPoint[] } | null
    >(null);
    const source = useMemo(() => ({
        html: html(interactive, picking, initial.current.center, initial.current.zoom),
    }), [interactive, picking, attempt]);
    const focus = (p: MapPoint, z?: number) => {
        if (!valid(p))
            return;
        if (!ready) {
            pending.current = { kind: 'focus', point: p, zoom: z };
            return;
        }
        web.current?.injectJavaScript(`window.oceanFocus&&window.oceanFocus(${json(p)},${z == null ? 'null' : json(z)});true;`);
    };

    const fit = (points: MapPoint[]) => {
        const positions = points.filter(valid);

        if (positions.length === 0) return;
        if (!ready) {
            pending.current = { kind: 'fit', points: positions };
            return;
        }

        if (positions.length === 1) {
            focus(positions[0], 16);
            return;
        }

        web.current?.injectJavaScript(`
            if (window.oceanFit) {
                window.oceanFit(${json(positions)});
            }

            true;
        `);
    };

    useImperativeHandle(
        ref,
        () => ({
            focus,
            fit,
        }),
        [ready],
    );

    const data = json({ route: route.filter(valid), point: valid(point) ? point : null, gps: valid(gps) ? gps : null, gpsPopup, radar: valid(radar) ? radar : null, radiusKm, custom: !!gps && !!radar && (gps.latitude !== radar.latitude || gps.longitude !== radar.longitude), providers: providers.filter(valid) });
    useEffect(() => {
        if (ready)
            web.current?.injectJavaScript(`window.oceanUpdate&&window.oceanUpdate(${data});true;`);
    }, [ready, readyVersion, data]);
    const fitted = useRef(false);
    useEffect(() => {
        if (!ready || !fitMarkers || !valid(point) || !valid(gps)) {
            fitted.current = false;
            return;
        }
        if (!interactive || !fitted.current) {
            fitted.current = true;
            web.current?.injectJavaScript(`window.oceanFit&&window.oceanFit(${json([point, gps, ...route.filter(valid)])});true;`);
        }
    }, [ready, fitMarkers, interactive, data]);
    // Radar sử dụng mức zoom tự động theo phạm vi tìm kiếm.
    useEffect(() => {
        if (
            ready &&
            !fitMarkers &&
            !(valid(radar) && radiusKm > 0)
        ) {
            focus(center, zoom);
        }
    }, [
        ready,
        fitMarkers,
        center.latitude,
        center.longitude,
        zoom,
        radar?.latitude,
        radar?.longitude,
        radiusKm,
    ]);
    useEffect(() => {
        if (!ready || !pending.current) return;
        const command = pending.current;
        pending.current = null;
        if (command.kind === 'fit') fit(command.points);
        else focus(command.point, command.zoom);
    }, [ready]);
    useEffect(() => {
        if (ready || error)
            return;
        const t = setTimeout(() => setError('Không tải được bản đồ. Kiểm tra kết nối mạng.'), 18000);
        return () => clearTimeout(t);
    }, [ready, error, attempt]);
    const message = (e: WebViewMessageEvent) => {
        try {
            const m = JSON.parse(e.nativeEvent.data);
            switch (m.type) {
                case 'ready':
                    setReadyVersion(value => value + 1);
                    setReady(true);
                    setError('');
                    break;
                case "error":
                    console.log("[OSM] OpenLayers error:", m.data);
                    setError(String(m.data || "Không tải được OpenLayers."));
                    break;
                case 'tileError':
                    setTileError(true);
                    break;
                case 'tileOk':
                    setTileError(false);
                    break;
                case 'pick':
                    if (picking && valid(m.data))
                        onPick?.(m.data);
                    break;
                case 'dragStart':
                    if (picking)
                        onDragStart?.();
                    break;
                case 'tileDebug':
                    console.log("[OSM TILE DEBUG]", m.data);
                    break;
                case 'provider':
                    if (typeof m.data === 'string')
                        onProviderPress?.(m.data);
                    break;
            }
        }
        catch { }
    };
    const retry = () => {
        initial.current = { center, zoom };
        fitted.current = false;
        setReady(false);
        setError("");
        setTileError(false);
        setAttempt(v => v + 1);
    };
    return (<View style={{ flex: 1, backgroundColor: "#F5EFEB" }}>
            <View
                style={{ flex: 1 }}
                onLayout={({ nativeEvent }) => {
                    const { width, height } = nativeEvent.layout;
                    setLayout(previous =>
                        previous.width === width && previous.height === height
                            ? previous
                            : { width, height }
                    );
                }}
            >
                <WebView
                key={attempt}
                ref={web}
                source={source}
                style={{ flex: 1, backgroundColor: "#F5EFEB" }}
                originWhitelist={["*"]}
                javaScriptEnabled
                cacheEnabled
                incognito={false}
                applicationNameForUserAgent="OceanMobile/1.0"
                onMessage={message}
                scrollEnabled={false}
                bounces={false}
                mixedContentMode="never"
                allowFileAccess={false}
                onError={(event: Parameters<NonNullable<WebViewProps["onError"]>>[0]) => {
            console.log("[OSM] WebView error:", event.nativeEvent);
            setError(event.nativeEvent.description ||
                "Không tải được bản đồ.");
        }}
                onHttpError={(event: Parameters<NonNullable<WebViewProps["onHttpError"]>>[0]) => {
            console.log("[OSM] HTTP error:", event.nativeEvent);
        }}
                onShouldStartLoadWithRequest={(r: Parameters<NonNullable<WebViewProps["onShouldStartLoadWithRequest"]>>[0]) => r.url === "about:blank" ||
            r.url.startsWith("data:text/html")}
            />

                {!ready && !error && (<View
                    pointerEvents="none"
                    className="absolute inset-0 items-center justify-center bg-[#F5EFEB]"
                >
                        <ActivityIndicator color="#2F416D"/>
                        <Text className="mt-2 text-[11px] text-[#587C8D]">
                            Đang tải bản đồ...
                        </Text>
                    </View>)}

                {(error || tileError) && (<View className="absolute left-2 right-2 top-8 items-center rounded-md bg-white p-2">
                        <Text className="text-center text-[11px] text-red-600">
                            {error || "Không tải được nền bản đồ OSM."}
                        </Text>
                        <Pressable onPress={retry} className="p-2">
                            <Text className="text-[12px] text-[#2F416D]">
                                Thử lại
                            </Text>
                        </Pressable>
                    </View>)}
            </View>

            {/* Ghi công ở góc trên để không bị bảng kết quả thu gọn che. */}
            <Pressable
                onPress={() => void Linking.openURL("https://www.openstreetmap.org/copyright")}
                className={attributionPosition === "top-right"
            ? "absolute right-1 top-1 rounded-sm bg-white/95 px-2 py-1"
            : "items-end bg-white px-2 py-1"}
            >
                <Text className="text-[9px] text-[#587C8D]">
                    © OpenStreetMap contributors
                </Text>
            </Pressable>
        </View>);
});
export default OceanOsmMap;
