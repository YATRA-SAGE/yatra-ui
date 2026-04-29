import React, { useEffect, useState, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ArrowLeft, ShieldCheck, Zap, ShieldAlert, Info, MapPin, Navigation, Clock } from 'lucide-react';
import { useNavigate, useParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import DraggableBottomSheet from '../components/DraggableBottomSheet';
import { cn } from '../lib/utils';
import { MapContainer, TileLayer, Marker, Popup, Polyline, useMap } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { trackingApi, alertApi, routeApi } from '../../../lib/api';

// ── Leaflet icon fix ──────────────────────────────────────────────────────
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
    iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png',
    iconUrl:       'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png',
    shadowUrl:     'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
});

// ── Icons ─────────────────────────────────────────────────────────────────
const makeBusIcon = (isActive = false) => new L.DivIcon({
    className: '',
    html: `<div style="
        width:44px;height:44px;
        background:${isActive ? '#7c3aed' : '#64748b'};
        border-radius:50%;
        border:3px solid white;
        box-shadow:0 4px 14px rgba(0,0,0,0.35),0 0 0 7px ${isActive ? 'rgba(124,58,237,0.18)' : 'transparent'};
        display:flex;align-items:center;justify-content:center;
        transition:all 0.3s ease;">
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="white"
             stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
            <path d="M19 17h2c.6 0 1-.4 1-1v-3c0-.9-.7-1.7-1.5-1.9
                     C18.7 10.6 16 10 16 10s-1.3-1.4-2.2-2.3
                     c-.5-.4-1.1-.7-1.8-.7H5c-1.1 0-2 .9-2 2v7h2"/>
            <circle cx="7" cy="17" r="2"/>
            <circle cx="17" cy="17" r="2"/>
        </svg>
    </div>`,
    iconSize:    [44, 44],
    iconAnchor:  [22, 22],
    popupAnchor: [0, -26],
});

const makeStopIcon = (state = 'future') => {
    const colors = { passed: '#10b981', current: '#7c3aed', future: '#94a3b8' };
    const sizes  = { passed: 10, current: 14, future: 10 };
    const size   = sizes[state];
    const color  = colors[state];
    return new L.DivIcon({
        className: '',
        html: `<div style="
            width:${size}px;height:${size}px;
            background:${color};border-radius:50%;
            border:2px solid white;
            box-shadow:0 2px 6px rgba(0,0,0,0.25);">
        </div>`,
        iconSize:   [size, size],
        iconAnchor: [size / 2, size / 2],
    });
};

const userIcon = new L.DivIcon({
    className: '',
    html: `<div style="
        width:18px;height:18px;
        background:#3b82f6;border-radius:50%;
        border:3px solid white;
        box-shadow:0 2px 8px rgba(59,130,246,0.5),
                   0 0 0 8px rgba(59,130,246,0.15);">
    </div>`,
    iconSize:   [18, 18],
    iconAnchor: [9, 9],
});

// ── Constants ─────────────────────────────────────────────────────────────
const SAGE_INDORE    = [22.7544, 75.9038];
const GPS_POLL_MS    = 4000;   // poll live GPS every 4s
const ROUTE_POLL_MS  = 30000;  // refresh all-buses view every 30s

// ── Helpers ───────────────────────────────────────────────────────────────
const isValidObjectId = (id) => /^[0-9a-fA-F]{24}$/.test(id ?? '');

// Handles string coords ("22.75") and number coords (22.75) and null/0
const getCoords = (obj) => {
    if (!obj) return null;
    const lat = Number(obj.latitude  ?? obj.lat);
    const lng = Number(obj.longitude ?? obj.lng);
    if (!isNaN(lat) && !isNaN(lng) && !(lat === 0 && lng === 0)) return [lat, lng];
    return null;
};

// Haversine distance in km between two [lat,lng] pairs
const haversine = ([lat1, lng1], [lat2, lng2]) => {
    const R  = 6371;
    const dL = ((lat2 - lat1) * Math.PI) / 180;
    const dN = ((lng2 - lng1) * Math.PI) / 180;
    const a  = Math.sin(dL / 2) ** 2 +
               Math.cos((lat1 * Math.PI) / 180) *
               Math.cos((lat2 * Math.PI) / 180) *
               Math.sin(dN / 2) ** 2;
    return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
};

// ── Map fly controller ────────────────────────────────────────────────────
const MapController = ({ center, zoom }) => {
    const map  = useMap();
    const prev = useRef(null);
    useEffect(() => {
        if (!center) return;
        const [lat, lng] = center;
        if (
            prev.current &&
            Math.abs(prev.current[0] - lat) < 0.0001 &&
            Math.abs(prev.current[1] - lng) < 0.0001
        ) return;
        prev.current = center;
        map.flyTo(center, zoom, { duration: 1.4 });
    }, [center, zoom, map]);
    return null;
};

// ═════════════════════════════════════════════════════════════════════════
const LiveTrackingScreen = () => {
    const navigate       = useNavigate();
    const { id: busId }  = useParams(); // undefined = all-buses view

    // ── All-buses state ───────────────────────────────────────────────
    const [allBuses,      setAllBuses]      = useState([]);
    const [busesLoading,  setBusesLoading]  = useState(false);
    const [selectedBus,   setSelectedBus]   = useState(null);

    // ── Single bus state ──────────────────────────────────────────────
    const [busLocation,   setBusLocation]   = useState(SAGE_INDORE);
    const [locationSource, setLocationSource] = useState('stop'); // 'gps' | 'stop'
    const [busStats,      setBusStats]      = useState({
        number:     '---',
        routeName:  '',
        driverName: '',
        status:     'Loading...',
        speed:      '0 km/h',
        eta:        '--:--',
    });
    const [routeStops,    setRouteStops]    = useState([]);
    const [isLoading,     setIsLoading]     = useState(true);
    const routeLoadedRef = useRef(false);

    // ── User location ─────────────────────────────────────────────────
    const [userLocation,  setUserLocation]  = useState(null);

    useEffect(() => {
        if (!navigator.geolocation) return;
        navigator.geolocation.getCurrentPosition(
            ({ coords }) => setUserLocation([coords.latitude, coords.longitude]),
            () => {},
            { timeout: 8000, maximumAge: 60000 }
        );
    }, []);

    // ── ALL BUSES: fetch routes → latest positions ────────────────────
    useEffect(() => {
        if (busId) return; // single-bus mode — skip

        const fetchPositions = async () => {
            setBusesLoading(true);
            try {
                // ✅ First try live tracking endpoint
                const res       = await trackingApi.getLive();
                const positions = res?.data?.positions ?? [];

                if (positions.length > 0) {
                    // Backend returned live/stop positions per bus
                    setAllBuses(positions.map(p => ({
                        routeId:    p.routeId ?? p.busId,
                        routeName:  p.routeName ?? `Bus ${p.busNumber}`,
                        routeCode:  p.routeCode ?? '',
                        busNumber:  p.busNumber,
                        stopName:   p.stopName ?? 'Current Position',
                        lat:        p.latitude,
                        lng:        p.longitude,
                        status:     p.status,
                        source:     p.source, // 'gps' | 'stop'
                        totalStops: p.totalStops ?? 0,
                        distance:   p.distance,
                        totalTime:  p.totalTime,
                        allCoords:  p.allCoords ?? [],
                    })));
                } else {
                    // ✅ Fallback: fetch routes directly and extract first stop
                    const routeRes = await routeApi.getAll();
                    const routes   = routeRes?.data?.routes ?? [];

                    const mapped = routes.map(route => {
                        const firstStop = route.stops?.find(s => getCoords(s.stopId));
                        if (!firstStop) return null;
                        const coords = getCoords(firstStop.stopId);

                        return {
                            routeId:    route._id,
                            routeName:  route.name,
                            routeCode:  route.code,
                            busNumber:  route.busId?.busNumber ?? route.code,
                            stopName:   firstStop.stopId?.name ?? 'Starting Stop',
                            lat:        coords[0],
                            lng:        coords[1],
                            status:     route.busId?.tripStatus ?? 'Idle',
                            source:     'stop',
                            totalStops: route.stops?.length ?? 0,
                            distance:   route.distance,
                            totalTime:  route.totalTime,
                            allCoords:  route.stops
                                .map(s => getCoords(s.stopId))
                                .filter(Boolean),
                        };
                    }).filter(Boolean);

                    setAllBuses(mapped);

                    if (mapped.length === 0) {
                        toast('Add coordinates to your stops in the admin panel', {
                            icon: '📍', duration: 5000,
                        });
                    }
                }
            } catch (err) {
                console.error('Failed to load bus positions', err);
                toast.error('Could not load bus positions');
            } finally {
                setBusesLoading(false);
            }
        };

        fetchPositions();
        const interval = setInterval(fetchPositions, ROUTE_POLL_MS);
        return () => clearInterval(interval);
    }, [busId]);

    // ── SINGLE BUS: Phase 1 — load route once ────────────────────────
    useEffect(() => {
        if (!busId || !isValidObjectId(busId)) return;

        const loadRoute = async () => {
            try {
                const res   = await routeApi.getOne(busId);
                const route = res?.data?.route;
                if (!route) return;

                // Build stop list
                const stops = (route.stops ?? []).map((s, i) => {
                    const coords = getCoords(s.stopId);
                    return {
                        name:              s.stopId?.name    ?? `Stop ${i + 1}`,
                        code:              s.stopId?.code    ?? '',
                        sector:            s.stopId?.sector  ?? '',
                        timeOffset:        s.timeOffset      ?? '--',
                        distanceFromStart: s.distanceFromStart,
                        coords,
                    };
                });
                setRouteStops(stops);

                // Set initial position to first valid stop
                const firstCoords = stops.find(s => s.coords)?.coords;
                if (firstCoords) {
                    setBusLocation(firstCoords);
                    setLocationSource('stop');
                }

                setBusStats(prev => ({
                    ...prev,
                    number:     route.busId?.busNumber    ?? route.code ?? busId,
                    routeName:  route.name                ?? '',
                    driverName: route.busId?.driverId?.name ?? 'Assigned Driver',
                    status:     route.busId?.tripStatus   ?? 'At Starting Stop',
                }));

                routeLoadedRef.current = true;
            } catch (err) {
                console.error('Route load failed', err);
                toast.error('Could not load route data');
            } finally {
                setIsLoading(false);
            }
        };

        loadRoute();
    }, [busId]);

    // ── SINGLE BUS: Phase 2 — poll live GPS every 4s ─────────────────
    useEffect(() => {
        if (!busId || !isValidObjectId(busId)) return;

        const pollGPS = async () => {
            try {
                const res  = await trackingApi.getLive(busId);
                const data = res?.data;
                if (!data) return;

                const coords = getCoords(data);
                if (coords) {
                    setBusLocation(coords);
                    setLocationSource(data.source ?? 'gps');
                }

                setBusStats(prev => ({
                    ...prev,
                    status: data.status ?? prev.status,
                    speed:  `${data.speed ?? 0} km/h`,
                    eta:    data.eta     ?? prev.eta,
                }));
            } catch {
                // Silently ignore — route position still showing
            }
        };

        // Wait for route to load before first poll
        const delay = setTimeout(pollGPS, 1000);
        const interval = setInterval(pollGPS, GPS_POLL_MS);
        return () => {
            clearTimeout(delay);
            clearInterval(interval);
        };
    }, [busId]);

    // ── SOS ───────────────────────────────────────────────────────────
    const handleSOS = async () => {
        if (!window.confirm('TRIGGER SOS ALERT? This will notify the admin immediately.')) return;
        try {
            await alertApi.triggerSOS({
                busId:    isValidObjectId(busId) ? busId : undefined,
                location: { latitude: busLocation[0], longitude: busLocation[1] },
                type:     'User Initiated',
            });
            toast.error('🚨 SOS ALERT TRANSMITTED', {
                duration: 6000,
                style: { background: '#dc2626', color: '#fff', fontWeight: '900', fontSize: '13px' },
            });
        } catch {
            toast.error('Failed to send SOS alert');
        }
    };

    // ── Derived values ────────────────────────────────────────────────
    const mapCenter      = busId ? busLocation : SAGE_INDORE;
    const mapZoom        = busId ? 15 : 13;
    const polylineCoords = routeStops.map(s => s.coords).filter(Boolean);

    // Current stop = closest stop to bus by Haversine distance
    const currentStopIndex = routeStops.reduce((best, stop, i) => {
        if (!stop.coords) return best;
        const d = haversine(busLocation, stop.coords);
        return d < best.dist ? { i, dist: d } : best;
    }, { i: 0, dist: Infinity }).i;

    // ── Render ────────────────────────────────────────────────────────
    return (
        <div className="h-screen w-screen bg-muted overflow-hidden relative">

            {/* ── MAP ────────────────────────────────────────────────── */}
            <div className="absolute inset-0 z-0">
                <MapContainer
                    center={mapCenter}
                    zoom={mapZoom}
                    zoomControl={false}
                    style={{
                        height: '100%',
                        width:  '100%',
                        filter: 'saturate(0.75) brightness(0.9)',
                    }}
                >
                    <TileLayer
                        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                        attribution='&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank">OpenStreetMap</a>'
                    />

                    {/* ── ALL BUSES VIEW ──────────────────────────── */}
                    {!busId && allBuses.map((bus, i) => (
                        <React.Fragment key={bus.routeId ?? i}>
                            {/* Dashed route preview polyline */}
                            {bus.allCoords?.length > 1 && (
                                <Polyline
                                    positions={bus.allCoords}
                                    pathOptions={{
                                        color:     selectedBus?.routeId === bus.routeId
                                                       ? '#7c3aed' : '#94a3b8',
                                        weight:    2.5,
                                        opacity:   selectedBus?.routeId === bus.routeId ? 0.6 : 0.3,
                                        dashArray: '6 5',
                                    }}
                                />
                            )}

                            <Marker
                                position={[bus.lat, bus.lng]}
                                icon={makeBusIcon(selectedBus?.routeId === bus.routeId)}
                                eventHandlers={{ click: () => setSelectedBus(bus) }}
                            >
                                <Popup closeButton={false} className="custom-popup">
                                    <div className="p-3 min-w-[160px]">
                                        <div className="flex items-center gap-2 mb-2">
                                            <div className={cn(
                                                'w-2 h-2 rounded-full',
                                                bus.source === 'gps'
                                                    ? 'bg-emerald-500 animate-pulse'
                                                    : 'bg-amber-400'
                                            )} />
                                            <span className="text-[9px] font-black uppercase tracking-widest text-muted-foreground">
                                                {bus.source === 'gps' ? 'Live GPS' : 'Last Stop'}
                                            </span>
                                        </div>
                                        <p className="font-black text-sm leading-tight">{bus.routeName}</p>
                                        <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest mt-0.5">
                                            {bus.routeCode} · {bus.totalStops} stops
                                        </p>
                                        <p className="text-[10px] text-muted-foreground mt-1.5 flex items-center gap-1">
                                            <span>📍</span> {bus.stopName}
                                        </p>
                                        {bus.distance && (
                                            <p className="text-[10px] text-muted-foreground flex items-center gap-1">
                                                <span>🛣</span> {bus.distance}
                                                {bus.totalTime && ` · ${bus.totalTime}`}
                                            </p>
                                        )}
                                        <button
                                            onClick={() => navigate(`/track/${bus.routeId}`)}
                                            className="mt-3 w-full text-[9px] font-black uppercase tracking-widest px-2 py-2 bg-primary text-primary-foreground rounded-xl"
                                        >
                                            Track This Bus →
                                        </button>
                                    </div>
                                </Popup>
                            </Marker>
                        </React.Fragment>
                    ))}

                    {/* ── SINGLE BUS VIEW ─────────────────────────── */}
                    {busId && !isLoading && (
                        <>
                            {/* Full route polyline */}
                            {polylineCoords.length > 1 && (
                                <Polyline
                                    positions={polylineCoords}
                                    pathOptions={{
                                        color:   '#7c3aed',
                                        weight:  4,
                                        opacity: 0.45,
                                    }}
                                />
                                
                            )}
                            {/* Traveled portion — up to current stop */}
                            {polylineCoords.length > 1 && currentStopIndex > 0 && (
                                <Polyline
                                    positions={polylineCoords.slice(0, currentStopIndex + 1)}
                                    pathOptions={{
                                        color:   '#10b981',
                                        weight:  4,
                                        opacity: 0.6,
                                    }}
                                />
                            )}

                            {/* Stop markers */}
                            {routeStops.map((stop, i) =>
                                stop.coords ? (
                                    <Marker
                                        key={i}
                                        position={stop.coords}
                                        icon={makeStopIcon(
                                            i < currentStopIndex  ? 'passed'  :
                                            i === currentStopIndex ? 'current' : 'future'
                                        )}
                                    >
                                        <Popup closeButton={false}>
                                            <div className="p-2">
                                                <p className="text-xs font-black">{stop.name}</p>
                                                {stop.timeOffset !== '--' && (
                                                    <p className="text-[10px] text-muted-foreground mt-0.5">
                                                        🕐 {stop.timeOffset}
                                                    </p>
                                                )}
                                                {stop.distanceFromStart !== undefined && (
                                                    <p className="text-[10px] text-muted-foreground">
                                                        📏 {stop.distanceFromStart} km
                                                    </p>
                                                )}
                                            </div>
                                        </Popup>
                                    </Marker>
                                ) : null
                            )}

                            {/* Bus marker */}
                            <Marker position={busLocation} icon={makeBusIcon(true)}>
                                <Popup closeButton={false}>
                                    <div className="p-2">
                                        <p className="font-black text-xs">{busStats.number}</p>
                                        <p className="text-[9px] text-muted-foreground mt-0.5">
                                            {locationSource === 'gps' ? '🟢 Live GPS' : '🟡 Last Stop'}
                                        </p>
                                    </div>
                                </Popup>
                            </Marker>
                        </>
                    )}

                    {/* ── USER LOCATION ───────────────────────────── */}
                    {userLocation && (
                        <Marker position={userLocation} icon={userIcon}>
                            <Popup closeButton={false}>
                                <div className="p-1 text-[10px] font-bold">You are here</div>
                            </Popup>
                        </Marker>
                    )}

                    <MapController center={mapCenter} zoom={mapZoom} />
                </MapContainer>
            </div>

            {/* ── LOADING OVERLAY ──────────────────────────────────── */}
            <AnimatePresence>
                {((busId && isLoading) || (!busId && busesLoading)) && (
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        className="absolute inset-0 z-40 bg-background/60 backdrop-blur-sm flex items-center justify-center"
                    >
                        <div className="flex flex-col items-center gap-3">
                            <div className="w-10 h-10 rounded-full border-[3px] border-primary border-t-transparent animate-spin" />
                            <p className="text-xs font-black uppercase tracking-widest text-muted-foreground">
                                {busId ? 'Loading route...' : 'Placing buses on map...'}
                            </p>
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>

            {/* ── GPS SOURCE BADGE (single bus) ────────────────────── */}
            {busId && !isLoading && (
                <motion.div
                    initial={{ opacity: 0, y: -8 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="absolute top-24 left-5 z-10 px-3 py-1.5 bg-background/90 backdrop-blur-md rounded-xl border border-border shadow-lg flex items-center gap-2"
                >
                    <div className={cn(
                        'w-2 h-2 rounded-full',
                        locationSource === 'gps' ? 'bg-emerald-500 animate-pulse' : 'bg-amber-400'
                    )} />
                    <span className="text-[9px] font-black uppercase tracking-widest">
                        {locationSource === 'gps' ? 'Live GPS' : 'Last Known Stop'}
                    </span>
                </motion.div>
            )}

            {/* ── BUS COUNT BADGE (all-view) ────────────────────────── */}
            {!busId && !busesLoading && (
                <motion.div
                    initial={{ opacity: 0, y: -8 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="absolute top-24 left-5 z-10 px-4 py-2 bg-background/90 backdrop-blur-md rounded-2xl border border-border shadow-lg"
                >
                    <p className="text-[10px] font-black uppercase tracking-widest">
                        {allBuses.length > 0 ? `${allBuses.length} buses active` : 'No buses yet'}
                    </p>
                    <p className="text-[9px] text-muted-foreground font-bold mt-0.5">
                        Sage University, Indore
                    </p>
                </motion.div>
            )}

            {/* ── SOS BUTTON ───────────────────────────────────────── */}
            <motion.button
                initial={{ opacity: 0, x: 50 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.3 }}
                whileTap={{ scale: 0.92 }}
                onClick={handleSOS}
                className="absolute top-24 right-5 z-[500] w-14 h-14 rounded-2xl bg-red-600 shadow-2xl flex flex-col items-center justify-center text-white overflow-hidden"
            >
                <div className="absolute inset-0 rounded-2xl bg-red-500 animate-ping opacity-20 pointer-events-none" />
                <ShieldAlert size={20} className="relative z-10 mb-0.5" />
                <span className="relative z-10 text-[7px] font-black uppercase tracking-widest leading-tight">
                    SOS
                </span>
            </motion.button>

            {/* ── HEADER ───────────────────────────────────────────── */}
            <div className="absolute top-6 left-5 right-5 flex justify-between items-center z-10 pointer-events-none">
                <button
                    onClick={() => navigate(-1)}
                    className="p-3 bg-background/90 backdrop-blur-md rounded-2xl shadow-lg border border-border pointer-events-auto active:scale-95 transition-all"
                >
                    <ArrowLeft size={20} />
                </button>
                <div className="px-4 py-2 bg-background/90 backdrop-blur-md rounded-2xl shadow-lg border border-border flex items-center gap-2 pointer-events-auto">
                    <div className="w-2 h-2 rounded-full bg-red-500 animate-pulse" />
                    <span className="text-[10px] font-black uppercase tracking-widest">
                        {busId ? (busStats.routeName || 'Live Tracking') : 'All Buses'}
                    </span>
                </div>
            </div>

            {/* ── BOTTOM SHEET ─────────────────────────────────────── */}
            <DraggableBottomSheet>
                <div className="py-2">

                    {/* ════════════════════════════════════════════════
                        SINGLE BUS DETAIL VIEW
                    ════════════════════════════════════════════════ */}
                    {busId ? (
                        <>
                            {/* Header row */}
                            <div className="flex justify-between items-start mb-8">
                                <div className="space-y-1 flex-1 min-w-0 pr-4">
                                    <div className="flex items-center gap-2 mb-2 flex-wrap">
                                        <span className={cn(
                                            'px-3 py-1 text-white text-[8px] font-black uppercase tracking-widest rounded-full',
                                            busStats.status === 'On Time'          ? 'bg-emerald-500' :
                                            busStats.status === 'Stopped'          ? 'bg-amber-500'   :
                                            busStats.status === 'Delayed'          ? 'bg-orange-500'  :
                                            busStats.status === 'At Starting Stop' ? 'bg-slate-500'   :
                                                                                      'bg-primary'
                                        )}>
                                            {busStats.status}
                                        </span>
                                        <div className="flex items-center gap-1.5 px-3 py-1 bg-primary/10 rounded-full text-[8px] font-black uppercase tracking-widest text-primary">
                                            <Zap size={10} className="fill-current" />
                                            Device Verified
                                        </div>
                                    </div>
                                    <h1 className="text-3xl font-black tracking-tighter truncate">
                                        {busStats.number}
                                    </h1>
                                    <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest truncate">
                                        {busStats.routeName || 'Sage University Transit'}
                                    </p>
                                </div>
                                <div className="text-right shrink-0">
                                    <span className="text-4xl font-black text-primary tracking-tighter">
                                        {busStats.eta}
                                    </span>
                                    <p className="text-[10px] font-black text-muted-foreground uppercase tracking-widest">
                                        Arrival ETA
                                    </p>
                                </div>
                            </div>

                            {/* Stats grid */}
                            <div className="grid grid-cols-2 gap-4 mb-8">
                                <div className="bg-muted/50 p-5 rounded-[2rem] border border-border/50">
                                    <div className="flex items-center gap-2 mb-3 text-primary">
                                        <ShieldCheck size={18} />
                                        <span className="text-[9px] font-black uppercase tracking-widest">Driver</span>
                                    </div>
                                    <p className="text-sm font-black tracking-tight truncate">
                                        {busStats.driverName || 'Assigned'}
                                    </p>
                                    <p className="text-[10px] font-bold text-muted-foreground uppercase">
                                        Licensed & Active
                                    </p>
                                </div>
                                <div className="bg-muted/50 p-5 rounded-[2rem] border border-border/50">
                                    <div className="flex items-center gap-2 mb-3 text-emerald-500">
                                        <Navigation size={18} />
                                        <span className="text-[9px] font-black uppercase tracking-widest">Speed</span>
                                    </div>
                                    <p className="text-sm font-black tracking-tight">{busStats.speed}</p>
                                    <p className="text-[10px] font-bold text-muted-foreground uppercase">
                                        Current Speed
                                    </p>
                                </div>
                            </div>

                            {/* Stop Progression — real stops from DB */}
                            <div className="mb-8">
                                <h3 className="text-[10px] font-black uppercase tracking-[0.2em] text-muted-foreground px-1 mb-5">
                                    Stop Progression · {routeStops.length} stops
                                </h3>

                                {isLoading ? (
                                    <div className="space-y-4">
                                        {[...Array(4)].map((_, i) => (
                                            <div key={i} className="flex items-center gap-4">
                                                <div className="w-3 h-3 rounded-full bg-muted animate-pulse shrink-0" />
                                                <div className="flex-1 h-4 bg-muted rounded animate-pulse" />
                                                <div className="w-14 h-6 bg-muted rounded-full animate-pulse" />
                                            </div>
                                        ))}
                                    </div>
                                ) : routeStops.length === 0 ? (
                                    <div className="py-8 text-center">
                                        <MapPin size={28} className="text-muted-foreground mx-auto mb-2" />
                                        <p className="text-xs font-bold text-muted-foreground uppercase tracking-widest">
                                            No stops with coordinates
                                        </p>
                                        <p className="text-[10px] text-muted-foreground mt-1">
                                            Add lat/lng to stops in admin
                                        </p>
                                    </div>
                                ) : (
                                    <div className="space-y-0">
                                        {routeStops.map((stop, i) => (
                                            <div key={i} className="flex justify-between items-start">
                                                {/* Left: dot + connector */}
                                                <div className="flex items-start gap-4">
                                                    <div className="relative flex flex-col items-center pt-0.5">
                                                        <div className={cn(
                                                            'w-3 h-3 rounded-full relative z-10 shrink-0',
                                                            i < currentStopIndex
                                                                ? 'bg-emerald-500'
                                                                : i === currentStopIndex
                                                                    ? 'bg-primary ring-4 ring-primary/20'
                                                                    : 'bg-muted-foreground/25'
                                                        )} />
                                                        {i < routeStops.length - 1 && (
                                                            <div className={cn(
                                                                'w-0.5 h-10 mt-1',
                                                                i < currentStopIndex
                                                                    ? 'bg-emerald-500/40'
                                                                    : 'bg-muted-foreground/10'
                                                            )} />
                                                        )}
                                                    </div>

                                                    {/* Stop info */}
                                                    <div className="pb-8">
                                                        <span className={cn(
                                                            'text-sm font-black block leading-tight',
                                                            i === currentStopIndex
                                                                ? 'text-foreground'
                                                                : i < currentStopIndex
                                                                    ? 'text-muted-foreground line-through'
                                                                    : 'text-muted-foreground'
                                                        )}>
                                                            {stop.name}
                                                        </span>
                                                        {stop.distanceFromStart !== undefined && (
                                                            <span className="text-[9px] text-muted-foreground font-bold">
                                                                {stop.distanceFromStart} km from start
                                                            </span>
                                                        )}
                                                    </div>
                                                </div>

                                                {/* Right: time badge */}
                                                <span className={cn(
                                                    'text-[10px] font-black px-3 py-1 rounded-full shrink-0 mt-0.5',
                                                    i < currentStopIndex
                                                        ? 'text-emerald-600 bg-emerald-500/10'
                                                        : i === currentStopIndex
                                                            ? 'text-primary bg-primary/10'
                                                            : 'text-muted-foreground bg-muted/50'
                                                )}>
                                                    {i < currentStopIndex
                                                        ? 'Passed'
                                                        : stop.timeOffset !== '--'
                                                            ? stop.timeOffset
                                                            : '--'
                                                    }
                                                </span>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>

                            {/* CTA */}
                            <button
                                onClick={() => navigate(`/chat/${busId}`)}
                                className="w-full h-14 bg-foreground text-background rounded-[2rem] font-black text-[10px] uppercase tracking-[0.2em] mb-4 active:scale-[0.98] transition-all shadow-lg"
                            >
                                Join Route Communication
                            </button>
                        </>

                    ) : (
                        /* ════════════════════════════════════════════════
                           ALL BUSES LIST VIEW
                        ════════════════════════════════════════════════ */
                        <>
                            <h2 className="text-xl font-black tracking-tight mb-1">All Buses</h2>
                            <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest mb-6">
                                {allBuses.length} active · Sage University, Indore
                            </p>

                            {busesLoading ? (
                                <div className="space-y-3">
                                    {[...Array(5)].map((_, i) => (
                                        <div key={i} className="h-[72px] bg-muted/50 rounded-2xl animate-pulse" />
                                    ))}
                                </div>
                            ) : allBuses.length === 0 ? (
                                <div className="py-20 text-center space-y-4">
                                    <div className="w-16 h-16 bg-muted/50 rounded-full flex items-center justify-center mx-auto">
                                        <MapPin size={28} className="text-muted-foreground" />
                                    </div>
                                    <p className="text-sm font-bold text-muted-foreground uppercase tracking-widest">
                                        No buses with location data
                                    </p>
                                    <p className="text-[10px] text-muted-foreground max-w-[200px] mx-auto leading-relaxed">
                                        Add latitude & longitude to your stops in the admin panel to see buses here
                                    </p>
                                </div>
                            ) : (
                                <AnimatePresence>
                                    <div className="space-y-3">
                                        {allBuses.map((bus, i) => (
                                            <motion.button
                                                key={bus.routeId ?? i}
                                                initial={{ opacity: 0, y: 10 }}
                                                animate={{ opacity: 1, y: 0 }}
                                                transition={{ delay: i * 0.04 }}
                                                onClick={() => navigate(`/track/${bus.routeId}`)}
                                                className="w-full flex items-center gap-4 p-4 bg-card border border-border rounded-2xl shadow-sm active:scale-[0.98] transition-all text-left"
                                            >
                                                {/* Bus icon */}
                                                <div className="w-11 h-11 rounded-xl bg-primary/10 flex items-center justify-center text-primary shrink-0">
                                                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none"
                                                         stroke="currentColor" strokeWidth="2.5"
                                                         strokeLinecap="round" strokeLinejoin="round">
                                                        <path d="M19 17h2c.6 0 1-.4 1-1v-3c0-.9-.7-1.7-1.5-1.9C18.7 10.6 16 10 16 10s-1.3-1.4-2.2-2.3c-.5-.4-1.1-.7-1.8-.7H5c-1.1 0-2 .9-2 2v7h2"/>
                                                        <circle cx="7" cy="17" r="2"/>
                                                        <circle cx="17" cy="17" r="2"/>
                                                    </svg>
                                                </div>

                                                {/* Info */}
                                                <div className="flex-1 min-w-0">
                                                    <p className="text-sm font-black tracking-tight truncate">
                                                        {bus.routeName}
                                                    </p>
                                                    <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest truncate">
                                                        {[bus.routeCode, `${bus.totalStops} stops`, bus.stopName]
                                                            .filter(Boolean).join(' · ')}
                                                    </p>
                                                </div>

                                                {/* Right side */}
                                                <div className="flex flex-col items-end shrink-0 gap-1.5">
                                                    <div className="flex items-center gap-1.5">
                                                        <div className={cn(
                                                            'w-2 h-2 rounded-full',
                                                            bus.source === 'gps'
                                                                ? 'bg-emerald-500 animate-pulse'
                                                                : 'bg-amber-400'
                                                        )} />
                                                        <span className="text-[8px] font-black uppercase tracking-widest text-muted-foreground">
                                                            {bus.source === 'gps' ? 'GPS' : 'Stop'}
                                                        </span>
                                                    </div>
                                                    {bus.distance && (
                                                        <span className="text-[9px] font-bold text-muted-foreground">
                                                            {bus.distance}
                                                        </span>
                                                    )}
                                                </div>
                                            </motion.button>
                                        ))}
                                    </div>
                                </AnimatePresence>
                            )}
                        </>
                    )}
                </div>
            </DraggableBottomSheet>
        </div>
    );
};

export default LiveTrackingScreen;