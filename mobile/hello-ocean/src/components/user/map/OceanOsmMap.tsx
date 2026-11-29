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
const valid = (p: any): p is MapPoint => !!p && typeof p.latitude === "number" && typeof p.longitude === "number" && Number.isFinite(p.latitude) && Number.isFinite(p.longitude) && Math.abs(p.latitude) <= 90 && Math.abs(p.longitude) <= 180;
const json = (v: unknown) => JSON.stringify(v).replace(/</g, "\\u003c").replace(/\u2028/g, "\\u2028").replace(/\u2029/g, "\\u2029");
function html(interactive: boolean, picking: boolean, center: MapPoint, zoom: number) {
    return `
<!doctype html>
<html>
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no">
<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/ol@v8.2.0/ol.css">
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
    width:170px;
    height:170px;
    border:1.5px solid #2563eb99;
    border-radius:50%;
    background:repeating-radial-gradient(circle,transparent 0 27px,#2563eb22 28px 29px),#2563eb12;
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
    
</style>
</head>
<body>
<div id="map">
</div>
<script src="https://cdn.jsdelivr.net/npm/ol@v8.2.0/dist/ol.js">
</script>
<script>
    (function () {
        const send = (type, data) => window.ReactNativeWebView.postMessage(JSON.stringify({ type, data }));
        try {
            if (!window.ol)
                throw Error('Không tải được OpenLayers');
            const project = p => ol.proj.fromLonLat([p.longitude, p.latitude]);
            const unproject = c => { const a = ol.proj.toLonLat(c); return { longitude: a[0], latitude: a[1] }; };
            const source = new ol.source.XYZ({ url: ${json(TILE_URL)}, maxZoom: 19, attributions: '© OpenStreetMap contributors' });
            let failures = 0;
            source.on('tileloaderror', () => { if (++failures === 3)
                send('tileError'); });
            source.on('tileloadend', () => { if (failures >= 3)
                send('tileOk'); failures = 0; });
            const vectors = new ol.source.Vector();
            const layer = new ol.layer.Vector({ source: vectors, zIndex: 10 });
            const view = new ol.View({ center: project(${json(center)}), zoom: ${zoom}, minZoom: 3, maxZoom: 19 });
            const map = new ol.Map({ target: 'map', layers: [new ol.layer.Tile({ source }), layer], view, controls: [], interactions: ${interactive} ? (typeof ol.interaction.defaults === 'function' ? ol.interaction.defaults : ol.interaction.defaults.defaults)({ altShiftDragRotate: false, pinchRotate: false }) : [] });
            const radarElement = document.createElement('div');
            radarElement.className = 'radar';
            radarElement.innerHTML = '<div class="sweep"></div><div class="wave"></div>';
            const overlay = new ol.Overlay({ element: radarElement, positioning: 'center-center', stopEvent: false });
            map.addOverlay(overlay);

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
                overlay.setPosition(s.radar ? project(s.radar) : undefined);
                if (s.radar && s.radiusKm > 0) {
                    const circle = new ol.Feature(ol.geom.Polygon.circular([s.radar.longitude, s.radar.latitude], s.radiusKm * 1000, 64).transform('EPSG:4326', 'EPSG:3857'));
                    circle.setStyle(new ol.style.Style({ stroke: new ol.style.Stroke({ color: '#2563eb33', width: 1 }), fill: new ol.style.Fill({ color: '#2563eb08' }), zIndex: 1 }));
                    vectors.addFeature(circle);
                }
                currentGps = s.gps || null;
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
                s.providers.forEach(p => feature(p, pin(p.open ? '#22C55E' : '#94A3B8', true, p.selected), 'provider', p.id));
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
            window.addEventListener('resize', () => map.updateSize());
            requestAnimationFrame(() => { map.updateSize(); send('ready'); });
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
    }, [ready, data]);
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
    useEffect(() => {
        if (ready && !fitMarkers)
            focus(center, zoom);
    }, [ready, fitMarkers, center.latitude, center.longitude, zoom]);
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
            <View style={{ flex: 1 }}>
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
            </Pressable>
        </View>);
});
export default OceanOsmMap;
