import React, { useEffect, useState, useCallback, useRef } from 'react';
import { motion } from 'framer-motion';
import { AlertCircle } from 'lucide-react';
import DraggableInfoSheet from '../components/DraggableInfoSheet';
import BottomNavigation from '../components/BottomNavigation';
import { useDriver } from '../contexts/DriverContext';
import { routeApi } from '../../../lib/api';

// ── Load Leaflet once globally ────────────────────────────────────────────
let leafletLoaded = false;
function loadLeaflet() {
    return new Promise((resolve) => {
        if (window.L) { resolve(); return; }
        if (leafletLoaded) {
            const wait = setInterval(() => {
                if (window.L) { clearInterval(wait); resolve(); }
            }, 50);
            return;
        }
        leafletLoaded = true;

        const css  = document.createElement('link');
        css.rel    = 'stylesheet';
        css.href   = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.css';
        document.head.appendChild(css);

        const js   = document.createElement('script');
        js.src     = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.js';
        js.onload  = () => resolve();
        document.head.appendChild(js);
    });
}

// ── Inject custom styles once ─────────────────────────────────────────────
function injectStyles() {
    if (document.getElementById('leaflet-yatra-css')) return;
    const s = document.createElement('style');
    s.id    = 'leaflet-yatra-css';
    s.textContent = `
        .leaflet-tooltip-yatra {
            background: transparent !important;
            border: none !important;
            box-shadow: none !important;
            padding: 0 !important;
        }
        .leaflet-tooltip-yatra::before { display: none !important; }
        .leaflet-container { font-family: sans-serif; }
        .leaflet-control-attribution { display: none !important; }
        .leaflet-control-zoom { display: none !important; }
    `;
    document.head.appendChild(s);
}

// ─────────────────────────────────────────────────────────────────────────
const LiveTrackingScreen = () => {
    const { driver } = useDriver();

    const [route,       setRoute]       = useState(null);
    const [stops,       setStops]       = useState([]);
    const [currentStop, setCurrentStop] = useState(0);
    const [isLoading,   setIsLoading]   = useState(true);
    const [hasError,    setHasError]    = useState(false);
    const [mapReady,    setMapReady]    = useState(false);

    const mapDivRef      = useRef(null);
    const mapInstanceRef = useRef(null);
    const busMarkerRef   = useRef(null);
    const layersRef      = useRef([]);

    // ── Fetch route ───────────────────────────────────────────────────────
    const fetchRoute = useCallback(async () => {
        const routeId = driver?.routeID?._id ?? driver?.routeID;
        if (!routeId) { setIsLoading(false); return; }

        try {
            const res  = await routeApi.getOne(routeId);
            const data = res.data?.route ?? res.data;
            setRoute(data);

            const parsed = (data?.stops ?? []).map((s, i) => ({
                name:       s.stopId?.name      ?? `Stop ${i + 1}`,
                sector:     s.stopId?.sector    ?? '',
                timeOffset: s.timeOffset        ?? null,
                distance:   s.distanceFromStart ?? null,
                lat:        parseFloat(s.stopId?.latitude)  || null,
                lng:        parseFloat(s.stopId?.longitude) || null,
            }));
            setStops(parsed);
            setHasError(false);
        } catch (err) {
            console.error('fetchRoute:', err.message);
            setHasError(true);
        } finally {
            setIsLoading(false);
        }
    }, [driver?.routeID]);

    useEffect(() => { fetchRoute(); }, [fetchRoute]);

    // ── Init Leaflet map ──────────────────────────────────────────────────
    useEffect(() => {
        if (mapInstanceRef.current || !mapDivRef.current) return;

        loadLeaflet().then(() => {
            if (mapInstanceRef.current || !mapDivRef.current) return;
            injectStyles();

            const L   = window.L;
            const map = L.map(mapDivRef.current, {
                center:             [22.7196, 75.8577],
                zoom:               13,
                zoomControl:        false,
                attributionControl: false,
            });

            L.tileLayer(
                'https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png',
                { maxZoom: 19, subdomains: 'abcd' }
            ).addTo(map);

            mapInstanceRef.current = map;
            setMapReady(true);
        });

        return () => {
            if (mapInstanceRef.current) {
                mapInstanceRef.current.remove();
                mapInstanceRef.current = null;
                setMapReady(false);
            }
        };
    }, []);

    // ── Build safe coords array — never null/undefined ────────────────────
    const buildCoords = useCallback((stopsArr) => {
        const BASE_LAT = 22.7196;
        const BASE_LNG = 75.8577;
        const hasReal  = stopsArr.some(s => s.lat && s.lng);

        return stopsArr.map((s, i) => {
            if (hasReal && s.lat && s.lng) return [s.lat, s.lng];
            // Zigzag fallback around Indore
            return [
                BASE_LAT + i * 0.009 + (i % 2 === 0 ?  0.004 : -0.004),
                BASE_LNG + i * 0.007 + (i % 3 === 0 ?  0.005 : -0.003),
            ];
        });
    }, []);

    // ── Draw route + markers whenever map/stops/currentStop change ─────────
    useEffect(() => {
        const L   = window.L;
        const map = mapInstanceRef.current;
        if (!L || !map || !mapReady || !stops.length) return;

        // Clear previous layers
        layersRef.current.forEach(l => { try { map.removeLayer(l); } catch {} });
        layersRef.current = [];
        if (busMarkerRef.current) {
            try { map.removeLayer(busMarkerRef.current); } catch {}
            busMarkerRef.current = null;
        }

        const coords = buildCoords(stops);

        // ── Full dashed route line ────────────────────────────────────
        const fullLine = L.polyline(coords, {
            color:     '#334155',
            weight:    4,
            opacity:   0.8,
            dashArray: '10 8',
        }).addTo(map);
        layersRef.current.push(fullLine);

        // ── Completed portion — glowing blue ──────────────────────────
        if (currentStop > 0) {
            const done = L.polyline(coords.slice(0, currentStop + 1), {
                color:   '#3b82f6',
                weight:  5,
                opacity: 1,
            }).addTo(map);
            layersRef.current.push(done);
        }

        // ── Stop markers ──────────────────────────────────────────────
        coords.forEach((coord, i) => {
            const isPassed  = i < currentStop;
            const isCurrent = i === currentStop;
            const isFirst   = i === 0;
            const isLast    = i === stops.length - 1;

            const dotColor = isCurrent ? '#3b82f6'
                           : isPassed  ? '#22c55e'
                           : isFirst   ? '#f59e0b'
                           : isLast    ? '#ef4444'
                           : '#475569';

            const size = isCurrent ? 20 : (isFirst || isLast) ? 15 : 11;

            const icon = L.divIcon({
                html: `
                    <div style="position:relative;width:${size}px;height:${size}px;">
                        ${isCurrent ? `
                        <div style="
                            position:absolute;inset:-10px;border-radius:50%;
                            background:rgba(59,130,246,0.18);
                            animation:yatra-ripple 2s ease-out infinite;
                        "></div>
                        <style>
                            @keyframes yatra-ripple{
                                0%{transform:scale(0.7);opacity:0.7}
                                100%{transform:scale(2.2);opacity:0}
                            }
                        </style>` : ''}
                        <div style="
                            width:${size}px;height:${size}px;
                            background:${dotColor};
                            border:2.5px solid ${isCurrent || isPassed ? '#fff' : 'rgba(255,255,255,0.25)'};
                            border-radius:50%;
                            box-shadow:${isCurrent
                                ? '0 0 14px rgba(59,130,246,0.9)'
                                : isPassed
                                ? '0 0 6px rgba(34,197,94,0.5)'
                                : 'none'};
                        "></div>
                    </div>
                `,
                iconSize:   [size, size],
                iconAnchor: [size / 2, size / 2],
                className:  '',
            });

            const tooltipHtml = `
                <div style="
                    font-family:sans-serif;font-size:11px;font-weight:700;
                    color:#f1f5f9;background:#1e293b;border:1px solid #334155;
                    padding:6px 10px;border-radius:10px;white-space:nowrap;
                    box-shadow:0 4px 12px rgba(0,0,0,0.5);
                ">
                    <span style="color:${dotColor}">●</span>
                    ${isFirst ? ' START · ' : isLast ? ' END · ' : ` ${i + 1}. `}${stops[i]?.name ?? ''}
                    ${stops[i]?.timeOffset
                        ? `<div style="color:#94a3b8;font-size:10px;margin-top:2px">${stops[i].timeOffset}</div>`
                        : ''}
                </div>
            `;

            const marker = L.marker(coord, { icon })
                .addTo(map)
                .bindTooltip(tooltipHtml, {
                    permanent:  isFirst || isLast,
                    direction:  i % 2 === 0 ? 'right' : 'left',
                    offset:     [size / 2 + 4, 0],
                    className:  'leaflet-tooltip-yatra',
                    opacity:    1,
                });

            layersRef.current.push(marker);
        });

        // ── Bus marker ────────────────────────────────────────────────
        const busCoord = coords[currentStop] ?? coords[0];
        const busIcon  = L.divIcon({
            html: `
                <div style="position:relative;width:48px;height:48px;">
                    <div style="
                        position:absolute;inset:0;background:rgba(29,78,216,0.25);
                        border-radius:50%;
                        animation:yatra-bus-pulse 1.8s ease-out infinite;
                    "></div>
                    <div style="
                        position:absolute;inset:5px;
                        background:#1d4ed8;border:3px solid white;border-radius:50%;
                        display:flex;align-items:center;justify-content:center;
                        box-shadow:0 0 20px rgba(29,78,216,0.8),0 4px 12px rgba(0,0,0,0.5);
                        font-size:15px;
                    ">🚌</div>
                    <style>
                        @keyframes yatra-bus-pulse{
                            0%{transform:scale(0.8);opacity:0.6}
                            100%{transform:scale(2.1);opacity:0}
                        }
                    </style>
                </div>
            `,
            iconSize:   [48, 48],
            iconAnchor: [24, 24],
            className:  '',
        });

        busMarkerRef.current = L.marker(busCoord, {
            icon:         busIcon,
            zIndexOffset: 1000,
        }).addTo(map);

        // ── ✅ Smart centering based on trip status ────────────────────
        const safeCoords = coords.filter(c =>
            Array.isArray(c) &&
            c.length === 2 &&
            typeof c[0] === 'number' && !isNaN(c[0]) &&
            typeof c[1] === 'number' && !isNaN(c[1])
        );

        if (!safeCoords.length) return;

        const status = driver?.tripStatus;

        if (!status || status === 'Not Started' || status === 'Idle') {
            // Not started → center on FIRST stop
            map.setView(safeCoords[0], 14, { animate: true });

        } else if (status === 'Started' || status === 'Paused') {
            // Active trip → center on CURRENT stop
            const currentCoord = safeCoords[currentStop] ?? safeCoords[0];
            map.setView(currentCoord, 15, { animate: true });

        } else {
            // Fallback → fit all stops
            if (safeCoords.length >= 2) {
                const bounds = L.latLngBounds(safeCoords);
                if (bounds.isValid()) {
                    map.fitBounds(bounds, { padding: [80, 80], maxZoom: 15, animate: true });
                }
            }
        }

    }, [mapReady, stops, currentStop, buildCoords, driver?.tripStatus]);

    // ── Pan + move bus when currentStop changes on active trip ────────────
    useEffect(() => {
        const map = mapInstanceRef.current;
        if (!map || !stops.length) return;

        const status = driver?.tripStatus;
        if (status !== 'Started' && status !== 'Paused') return;

        const coords = buildCoords(stops);
        const coord  = coords[currentStop] ?? coords[0];

        map.panTo(coord, { animate: true, duration: 1.2 });

        if (busMarkerRef.current) {
            busMarkerRef.current.setLatLng(coord);
        }
    }, [currentStop, stops, buildCoords, driver?.tripStatus]);

    // ── Auto-advance stop every 30s on active trip ────────────────────────
    useEffect(() => {
        if (!stops.length || driver?.tripStatus !== 'Started') return;
        const id = setInterval(() => {
            setCurrentStop(prev => prev < stops.length - 1 ? prev + 1 : prev);
        }, 30000);
        return () => clearInterval(id);
    }, [stops.length, driver?.tripStatus]);

    // ── Derived values ────────────────────────────────────────────────────
    const tripStatus = driver?.tripStatus ?? 'Not Started';
    const busNumber  = driver?.busNumber  ?? '--';
    const nextStop   = stops[currentStop + 1] ?? null;

    const statusColor = tripStatus === 'Started' ? 'bg-emerald-500'
                      : tripStatus === 'Paused'  ? 'bg-amber-500'
                      : 'bg-slate-500';

    // ─────────────────────────────────────────────────────────────────────
    return (
        <div className="h-screen w-screen overflow-hidden relative bg-[#0d1117]">

            {/* ── Real Leaflet map fills screen ─────────────────────────── */}
            <div ref={mapDivRef} className="absolute inset-0 z-0" />

            {/* ── Top HUD ──────────────────────────────────────────────── */}
            <div className="absolute top-8 left-5 right-5 flex justify-between items-start z-10 pointer-events-none">
                <div className="pointer-events-auto p-3.5 bg-slate-900/90 backdrop-blur-xl rounded-2xl shadow-2xl border border-slate-700/60">
                    <p className="text-[8px] font-black text-slate-400 uppercase tracking-widest mb-0.5">
                        Speed
                    </p>
                    <div className="flex items-baseline gap-1">
                        <span className="text-2xl font-black text-blue-400">
                            {tripStatus === 'Started' ? '42' : '0'}
                        </span>
                        <span className="text-[10px] font-bold text-slate-400">km/h</span>
                    </div>
                </div>

                <div className={`pointer-events-auto px-4 py-2.5 ${statusColor} text-white rounded-2xl shadow-xl flex items-center gap-2`}>
                    <div className="w-1.5 h-1.5 rounded-full bg-white animate-pulse" />
                    <span className="text-[10px] font-black uppercase tracking-widest">
                        {tripStatus === 'Started' ? 'Live GPS'
                       : tripStatus === 'Paused'  ? 'Paused'
                       : 'Not Started'}
                    </span>
                </div>
            </div>

            {/* ── Bottom draggable sheet ────────────────────────────────── */}
            <DraggableInfoSheet>
                {isLoading ? (
                    <div className="space-y-4 pt-2">
                        {[...Array(4)].map((_, i) => (
                            <div key={i} className="h-14 bg-muted/40 rounded-2xl animate-pulse" />
                        ))}
                    </div>

                ) : hasError || !route ? (
                    <div className="flex flex-col items-center gap-3 py-12 text-center">
                        <AlertCircle size={32} className="text-muted-foreground" />
                        <p className="font-black text-sm">No Route Assigned</p>
                        <p className="text-xs text-muted-foreground max-w-[220px]">
                            Contact your depot to get a route assigned.
                        </p>
                        <button
                            onClick={fetchRoute}
                            className="mt-2 px-6 h-10 bg-driver-primary text-white rounded-2xl text-xs font-black uppercase tracking-widest active:scale-95 transition-all"
                        >
                            Retry
                        </button>
                    </div>

                ) : (
                    <div className="space-y-5 pt-2">

                        {/* ── Trip header ───────────────────────────────── */}
                        <div className="flex justify-between items-start">
                            <div className="flex-1 min-w-0 pr-4">
                                <div className="flex items-center gap-2 mb-1.5 flex-wrap">
                                    <span className={`px-2 py-0.5 rounded-lg text-white text-[8px] font-black uppercase ${statusColor}`}>
                                        {tripStatus === 'Started' ? 'On Trip'
                                       : tripStatus === 'Paused'  ? 'Paused'
                                       : 'Not Started'}
                                    </span>
                                    <span className="text-[10px] font-black text-muted-foreground uppercase tracking-widest">
                                        Bus {busNumber}
                                    </span>
                                </div>
                                <h2 className="text-lg font-black tracking-tighter leading-tight truncate">
                                    {nextStop
                                        ? `Next: ${nextStop.name}`
                                        : stops[currentStop]?.name ?? route.name}
                                </h2>
                                <p className="text-[10px] text-muted-foreground font-bold mt-0.5">
                                    {route.name} · {route.code}
                                </p>
                            </div>
                            <div className="text-right shrink-0">
                                <p className="text-2xl font-black text-driver-primary tracking-tighter">
                                    {nextStop?.timeOffset ?? '--'}
                                </p>
                                <p className="text-[8px] font-black text-muted-foreground uppercase tracking-widest">
                                    ETA
                                </p>
                            </div>
                        </div>

                        {/* ── Stats row ─────────────────────────────────── */}
                        <div className="grid grid-cols-3 gap-2">
                            {[
                                { label: 'Stop',     value: `${currentStop + 1}/${stops.length}`, color: 'text-blue-400'    },
                                { label: 'Distance', value: route.distance  ?? '--',              color: 'text-foreground'  },
                                { label: 'Time',     value: route.totalTime ?? '--',              color: 'text-emerald-500' },
                            ].map(({ label, value, color }) => (
                                <div key={label} className="bg-muted/30 p-3 rounded-2xl border border-border/50 text-center">
                                    <p className="text-[8px] font-black text-muted-foreground uppercase tracking-widest mb-1">
                                        {label}
                                    </p>
                                    <p className={`text-sm font-black ${color}`}>{value}</p>
                                </div>
                            ))}
                        </div>

                        {/* ── All stops list ────────────────────────────── */}
                        <div className="space-y-2">
                            <h3 className="text-[10px] font-black uppercase tracking-widest text-muted-foreground">
                                All Stops ({stops.length})
                            </h3>

                            {stops.map((stop, i) => {
                                const isPassed  = i < currentStop;
                                const isCurrent = i === currentStop;

                                return (
                                    <motion.div
                                        key={i}
                                        initial={{ opacity: 0, x: -8 }}
                                        animate={{ opacity: 1, x: 0 }}
                                        transition={{ delay: i * 0.025 }}
                                        className={`flex items-center justify-between p-3.5 rounded-2xl border transition-all ${
                                            isCurrent
                                                ? 'bg-blue-500/5 border-blue-500/30 ring-1 ring-blue-500/20'
                                                : isPassed
                                                ? 'bg-muted/10 border-border/20 opacity-40'
                                                : 'bg-muted/20 border-border/30'
                                        }`}
                                    >
                                        <div className="flex items-center gap-3 flex-1 min-w-0">
                                            <span className={`text-[9px] font-black w-5 text-center shrink-0 ${
                                                isCurrent ? 'text-blue-400'
                                                : isPassed ? 'text-emerald-500'
                                                : 'text-muted-foreground'
                                            }`}>
                                                {i + 1}
                                            </span>
                                            <div className={`w-2 h-2 rounded-full shrink-0 ${
                                                isCurrent ? 'bg-blue-400 animate-pulse'
                                                : isPassed ? 'bg-emerald-500'
                                                : 'bg-border'
                                            }`} />
                                            <div className="min-w-0">
                                                <p className={`text-sm font-bold tracking-tight truncate ${
                                                    isPassed ? 'line-through text-muted-foreground' : ''
                                                }`}>
                                                    {stop.name}
                                                </p>
                                                {stop.sector && (
                                                    <p className="text-[9px] text-muted-foreground font-bold">
                                                        {stop.sector}
                                                    </p>
                                                )}
                                            </div>
                                        </div>

                                        <div className="text-right shrink-0 ml-2">
                                            {isCurrent && (
                                                <span className="text-[8px] font-black text-blue-400 uppercase tracking-widest">
                                                    HERE
                                                </span>
                                            )}
                                            {isPassed && (
                                                <span className="text-[8px] font-black text-emerald-500">✓</span>
                                            )}
                                            {!isPassed && !isCurrent && stop.timeOffset && (
                                                <p className="text-xs font-black text-driver-primary">
                                                    {stop.timeOffset}
                                                </p>
                                            )}
                                            {stop.distance != null && (
                                                <p className="text-[8px] text-muted-foreground">
                                                    {stop.distance} km
                                                </p>
                                            )}
                                        </div>
                                    </motion.div>
                                );
                            })}

                            {/* Route complete banner */}
                            {currentStop >= stops.length - 1 && stops.length > 0 && (
                                <div className="p-4 bg-emerald-500/10 border border-emerald-500/20 rounded-2xl text-center mt-2">
                                    <p className="text-sm font-black text-emerald-600">
                                        🏁 Route Complete · {stops.length} stops covered
                                    </p>
                                </div>
                            )}
                        </div>
                    </div>
                )}
            </DraggableInfoSheet>

            <BottomNavigation />
        </div>
    );
};

export default LiveTrackingScreen;