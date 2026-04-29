import { useState, useEffect, useCallback } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
    ArrowLeft, Bus, MapPin, Clock, Milestone,
    MessageSquare, Navigation, ChevronRight, Zap, RefreshCw
} from 'lucide-react';
import { MapContainer, TileLayer, Marker, Popup, Polyline, useMap } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { routeApi, trackingApi } from '../../../lib/api';
import { cn } from '../lib/utils';
import toast from 'react-hot-toast';
import DraggableBottomSheet from '../components/DraggableBottomSheet';

// ── Fix default Leaflet icon paths ────────────────────────────────────────
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
    iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png',
    iconUrl:       'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png',
    shadowUrl:     'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
});

// ── Custom Icons ──────────────────────────────────────────────────────────
const busIcon = new L.DivIcon({
    className: '',
    html: `<div style="width:44px;height:44px;background:#3b82f6;border-radius:50%;border:4px solid white;box-shadow:0 0 0 8px rgba(59,130,246,0.2),0 4px 16px rgba(0,0,0,0.3);display:flex;align-items:center;justify-content:center;">
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
            <path d="M19 17h2c.6 0 1-.4 1-1v-3c0-.9-.7-1.7-1.5-1.9C18.7 10.6 16 10 16 10s-1.3-1.4-2.2-2.3c-.5-.4-1.1-.7-1.8-.7H5c-1.1 0-2 .9-2 2v7h2"/>
            <circle cx="7" cy="17" r="2"/><circle cx="17" cy="17" r="2"/>
        </svg>
    </div>`,
    iconSize:   [44, 44],
    iconAnchor: [22, 22],
});

const stopIcon = (isFirst, isLast) => new L.DivIcon({
    className: '',
    html: `<div style="width:14px;height:14px;border-radius:50%;background:${isFirst ? '#10b981' : isLast ? '#ef4444' : '#3b82f6'};border:2.5px solid white;box-shadow:0 2px 8px rgba(0,0,0,0.25)"></div>`,
    iconSize:   [14, 14],
    iconAnchor: [7, 7],
});

const userIcon = new L.DivIcon({
    className: '',
    html: `<div style="width:18px;height:18px;background:#3b82f6;border-radius:50%;border:3px solid white;box-shadow:0 0 0 6px rgba(59,130,246,0.2)"></div>`,
    iconSize:   [18, 18],
    iconAnchor: [9, 9],
});

// ── Map auto-fit controller ───────────────────────────────────────────────
const FitBounds = ({ positions }) => {
    const map = useMap();
    useEffect(() => {
        if (positions.length > 1) {
            map.fitBounds(L.latLngBounds(positions), { padding: [60, 60] });
        } else if (positions.length === 1) {
            map.setView(positions[0], 15);
        }
    }, [positions, map]);
    return null;
};

// ── Smooth bus position tracker ───────────────────────────────────────────
const FlyToBus = ({ position }) => {
    const map = useMap();
    useEffect(() => {
        if (position) map.flyTo(position, map.getZoom(), { duration: 1.5 });
    }, [position, map]);
    return null;
};

// ─────────────────────────────────────────────────────────────────────────
const RouteDetailsScreen = () => {
    const navigate = useNavigate();
    const { id }   = useParams();   // route ObjectId from /route/:id

    const [route,       setRoute]       = useState(null);
    const [stops,       setStops]       = useState([]);   // [{name, lat, lng, time, dist}]
    const [routePath,   setRoutePath]   = useState([]);   // [[lat,lng], ...]
    const [busPos,      setBusPos]      = useState(null); // [lat, lng] or null
    const [busStats,    setBusStats]    = useState(null);
    const [userPos,     setUserPos]     = useState(null);
    const [isLoading,   setIsLoading]   = useState(true);
    const [mapReady,    setMapReady]    = useState(false);
    const [trackingOn,  setTrackingOn]  = useState(false);

    // ── 1. Fetch route + stops ─────────────────────────────────────────
    useEffect(() => {
        const fetchRoute = async () => {
            try {
                const res = await routeApi.getOne(id);
                const r   = res?.data?.route ?? res?.data;
                if (!r) throw new Error('No route data');
                setRoute(r);

                // Build stops array from populated stops.stopId
                const parsedStops = (r.stops ?? [])
                    .map(s => ({
                        name:     s.stopId?.name     ?? 'Stop',
                        code:     s.stopId?.code     ?? '',
                        lat:      s.stopId?.latitude,
                        lng:      s.stopId?.longitude,
                        sector:   s.stopId?.sector   ?? '',
                        time:     s.timeOffset       ?? '',
                        distance: s.distanceFromStart ?? null,
                    }))
                    .filter(s => s.lat != null && s.lng != null);

                setStops(parsedStops);
                setRoutePath(parsedStops.map(s => [s.lat, s.lng]));
            } catch (err) {
                toast.error('Failed to load route details');
                console.error(err);
            } finally {
                setIsLoading(false);
            }
        };
        fetchRoute();
    }, [id]);

    // ── 2. Live bus tracking ───────────────────────────────────────────
    const fetchBus = useCallback(async () => {
        if (!route?.busId) return;
        try {
            const busId = typeof route.busId === 'object'
                ? route.busId._id
                : route.busId;
            const res = await trackingApi.getLive(busId);
            const d   = res?.data;
            if (d?.latitude && d?.longitude) {
                setBusPos([d.latitude, d.longitude]);
                setBusStats({
                    number:    d.busNumber   ?? route.busId?.busNumber ?? '—',
                    status:    d.status      ?? 'Active',
                    speed:     d.speed       ?? 0,
                    eta:       d.eta         ?? '—',
                    tripStatus:d.tripStatus  ?? 'On Time',
                });
                setTrackingOn(true);
            }
        } catch {
            // Tracking may not be available — fail silently
        }
    }, [route]);

    useEffect(() => {
        if (!route) return;
        fetchBus();
        const iv = setInterval(fetchBus, 4000);
        return () => clearInterval(iv);
    }, [route, fetchBus]);

    // ── 3. User geolocation ───────────────────────────────────────────
    useEffect(() => {
        if (!navigator.geolocation) return;
        navigator.geolocation.getCurrentPosition(
            ({ coords }) => setUserPos([coords.latitude, coords.longitude]),
            () => {},
            { timeout: 8000, maximumAge: 30000 }
        );
    }, []);

    // ── Derived: current stop index based on bus proximity ────────────
    const currentStopIndex = (() => {
        if (!busPos || !stops.length) return -1;
        let minDist = Infinity, idx = -1;
        stops.forEach((s, i) => {
            const d = Math.hypot(s.lat - busPos[0], s.lng - busPos[1]);
            if (d < minDist) { minDist = d; idx = i; }
        });
        return idx;
    })();

    // ── Initial map center: first stop or fallback ─────────────────────
    const mapCenter = routePath[0] ?? [28.6139, 77.2090];

    // ─────────────────────────────────────────────────────────────────
    if (isLoading) return (
        <div className="h-screen w-screen flex items-center justify-center bg-background">
            <div className="flex flex-col items-center gap-4">
                <div className="w-12 h-12 rounded-full border-4 border-primary border-t-transparent animate-spin" />
                <p className="text-xs font-black uppercase tracking-widest text-muted-foreground">Loading Route...</p>
            </div>
        </div>
    );

    return (
        <div className="h-screen w-screen bg-muted overflow-hidden relative">

            {/* ── MAP ────────────────────────────────────────────────── */}
            <div className="absolute inset-0 z-0">
                <MapContainer
                    center={mapCenter}
                    zoom={13}
                    zoomControl={false}
                    whenReady={() => setMapReady(true)}
                    style={{ height: '100%', width: '100%', filter: 'grayscale(0.3) contrast(1.05)' }}
                >
                    <TileLayer
                        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
                    />

                    {/* Route polyline */}
                    {routePath.length > 1 && (
                        <>
                            {/* Glow / shadow line behind */}
                            <Polyline
                                positions={routePath}
                                pathOptions={{ color: '#3b82f6', weight: 10, opacity: 0.15 }}
                            />
                            {/* Main line */}
                            <Polyline
                                positions={routePath}
                                pathOptions={{ color: '#3b82f6', weight: 4, opacity: 0.85 }}
                            />
                        </>
                    )}

                    {/* Stop markers */}
                    {stops.map((stop, i) => (
                        <Marker
                            key={i}
                            position={[stop.lat, stop.lng]}
                            icon={stopIcon(i === 0, i === stops.length - 1)}
                        >
                            <Popup>
                                <div style={{ fontFamily: 'sans-serif', minWidth: 120 }}>
                                    <p style={{ fontWeight: 900, fontSize: 12, margin: 0 }}>{stop.name}</p>
                                    {stop.code && <p style={{ fontSize: 10, color: '#888', margin: '2px 0 0' }}>{stop.code}</p>}
                                    {stop.time && <p style={{ fontSize: 10, color: '#3b82f6', margin: '2px 0 0' }}>🕐 {stop.time}</p>}
                                    {stop.distance != null && <p style={{ fontSize: 10, color: '#888', margin: '2px 0 0' }}>{stop.distance} km from start</p>}
                                </div>
                            </Popup>
                        </Marker>
                    ))}

                    {/* Live bus marker */}
                    {busPos && (
                        <Marker position={busPos} icon={busIcon}>
                            <Popup>
                                <div style={{ fontFamily: 'sans-serif', fontWeight: 900, fontSize: 12 }}>
                                    Bus #{busStats?.number}
                                    {busStats?.speed > 0 && <span style={{ fontWeight: 400, fontSize: 11 }}> · {busStats.speed} km/h</span>}
                                </div>
                            </Popup>
                        </Marker>
                    )}

                    {/* User location */}
                    {userPos && (
                        <Marker position={userPos} icon={userIcon}>
                            <Popup><p style={{ fontFamily: 'sans-serif', fontSize: 11, fontWeight: 700 }}>You are here</p></Popup>
                        </Marker>
                    )}

                    {/* Fit map to show full route on load */}
                    {mapReady && routePath.length > 0 && (
                        <FitBounds positions={routePath} />
                    )}

                    {/* Fly to bus when it moves */}
                    {busPos && trackingOn && (
                        <FlyToBus position={busPos} />
                    )}
                </MapContainer>
            </div>

            {/* ── HEADER ─────────────────────────────────────────────── */}
            <div className="absolute top-6 left-5 right-5 flex justify-between items-center z-10 pointer-events-none">
                <button
                    onClick={() => navigate(-1)}
                    className="p-3 bg-background/90 backdrop-blur-md rounded-2xl shadow-xl border border-border pointer-events-auto"
                >
                    <ArrowLeft size={20} />
                </button>

                <div className="flex items-center gap-2">
                    {/* Live tracking badge */}
                    {trackingOn && (
                        <div className="px-3 py-2 bg-background/90 backdrop-blur-md rounded-2xl shadow-xl border border-border flex items-center gap-2 pointer-events-auto">
                            <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                            <span className="text-[10px] font-black uppercase tracking-widest">Live</span>
                        </div>
                    )}
                    {/* Refetch bus */}
                    <button
                        onClick={fetchBus}
                        className="p-3 bg-background/90 backdrop-blur-md rounded-2xl shadow-xl border border-border pointer-events-auto"
                    >
                        <RefreshCw size={16} />
                    </button>
                </div>
            </div>

            {/* ── BOTTOM SHEET ───────────────────────────────────────── */}
            <DraggableBottomSheet>
                <div className="py-2">

                    {/* Route header */}
                    <div className="flex justify-between items-start mb-6">
                        <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2 mb-2 flex-wrap">
                                <span className="text-[9px] font-black uppercase px-3 py-1 bg-primary/10 text-primary rounded-full tracking-widest">
                                    {route?.code}
                                </span>
                                {busStats && (
                                    <span className={cn(
                                        'text-[9px] font-black uppercase px-3 py-1 rounded-full tracking-widest text-white',
                                        busStats.tripStatus === 'On Time'  ? 'bg-emerald-500' :
                                        busStats.tripStatus === 'Delayed'  ? 'bg-orange-500'  : 'bg-muted-foreground'
                                    )}>
                                        {busStats.tripStatus ?? busStats.status}
                                    </span>
                                )}
                            </div>
                            <h1 className="text-2xl font-black tracking-tighter leading-tight pr-4">{route?.name}</h1>
                            <div className="flex items-center gap-3 mt-1.5 flex-wrap">
                                {route?.distance && (
                                    <div className="flex items-center gap-1.5">
                                        <Milestone size={11} className="text-muted-foreground" />
                                        <span className="text-[10px] font-bold text-muted-foreground">{route.distance}</span>
                                    </div>
                                )}
                                {route?.totalTime && (
                                    <div className="flex items-center gap-1.5">
                                        <Clock size={11} className="text-muted-foreground" />
                                        <span className="text-[10px] font-bold text-muted-foreground">{route.totalTime}</span>
                                    </div>
                                )}
                                {stops.length > 0 && (
                                    <div className="flex items-center gap-1.5">
                                        <MapPin size={11} className="text-muted-foreground" />
                                        <span className="text-[10px] font-bold text-muted-foreground">{stops.length} stops</span>
                                    </div>
                                )}
                            </div>
                        </div>

                        {/* ETA block — only if tracking is live */}
                        {busStats?.eta && busStats.eta !== '—' && (
                            <div className="text-right shrink-0">
                                <span className="text-3xl font-black text-primary tracking-tighter">{busStats.eta}</span>
                                <p className="text-[9px] font-black text-muted-foreground uppercase tracking-widest mt-0.5">ETA</p>
                            </div>
                        )}
                    </div>

                    {/* Bus stats row */}
                    {busStats && (
                        <div className="grid grid-cols-3 gap-3 mb-6">
                            <div className="bg-muted/50 rounded-2xl p-3 border border-border/50 text-center">
                                <p className="text-base font-black">#{busStats.number}</p>
                                <p className="text-[9px] font-black text-muted-foreground uppercase tracking-widest mt-0.5">Bus No.</p>
                            </div>
                            <div className="bg-muted/50 rounded-2xl p-3 border border-border/50 text-center">
                                <p className="text-base font-black">{busStats.speed} <span className="text-[9px]">km/h</span></p>
                                <p className="text-[9px] font-black text-muted-foreground uppercase tracking-widest mt-0.5">Speed</p>
                            </div>
                            <div className="bg-emerald-500/10 rounded-2xl p-3 border border-emerald-500/20 text-center">
                                <div className="flex items-center justify-center gap-1">
                                    <Zap size={12} className="text-emerald-500 fill-emerald-500" />
                                    <p className="text-[10px] font-black text-emerald-500 uppercase tracking-widest">Live GPS</p>
                                </div>
                                <p className="text-[9px] font-black text-muted-foreground uppercase tracking-widest mt-0.5">Verified</p>
                            </div>
                        </div>
                    )}

                    {/* Stop progression */}
                    {stops.length > 0 && (
                        <div className="space-y-1 mb-8">
                            <h3 className="text-[10px] font-black uppercase tracking-[0.2em] text-muted-foreground mb-4 px-1">
                                Stop Progression · {stops.length} stops
                            </h3>
                            {stops.map((stop, i) => {
                                const isPassed  = i < currentStopIndex;
                                const isCurrent = i === currentStopIndex;
                                const isLast    = i === stops.length - 1;
                                return (
                                    <div key={i} className="flex items-start gap-4 group">
                                        {/* Timeline dot + line */}
                                        <div className="flex flex-col items-center shrink-0 pt-0.5">
                                            <div className={cn(
                                                'w-3 h-3 rounded-full border-2 transition-all',
                                                isCurrent ? 'bg-primary border-primary shadow-[0_0_10px_rgba(59,130,246,0.6)]' :
                                                isPassed  ? 'bg-emerald-500 border-emerald-500' :
                                                i === 0   ? 'bg-emerald-500 border-emerald-500' :
                                                isLast    ? 'bg-red-500 border-red-500' :
                                                            'bg-muted border-muted-foreground/30'
                                            )} />
                                            {!isLast && (
                                                <div className={cn(
                                                    'w-0.5 h-8 mt-1',
                                                    isPassed ? 'bg-emerald-500/40' : 'bg-muted-foreground/10'
                                                )} />
                                            )}
                                        </div>

                                        {/* Stop info */}
                                        <div className="flex-1 flex justify-between items-start pb-1 min-w-0">
                                            <div className="min-w-0">
                                                <p className={cn(
                                                    'text-sm font-black leading-tight truncate',
                                                    isCurrent ? 'text-foreground' : isPassed ? 'text-muted-foreground line-through' : 'text-foreground/80'
                                                )}>
                                                    {stop.name}
                                                </p>
                                                {stop.sector && (
                                                    <p className="text-[9px] font-bold text-muted-foreground uppercase tracking-widest mt-0.5">{stop.sector}</p>
                                                )}
                                            </div>
                                            {stop.time && (
                                                <span className={cn(
                                                    'text-[9px] font-black px-2.5 py-1 rounded-full ml-2 shrink-0',
                                                    isCurrent ? 'bg-primary/10 text-primary' : 'bg-muted text-muted-foreground'
                                                )}>
                                                    {stop.time}
                                                </span>
                                            )}
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    )}

                    {/* Empty stops state */}
                    {!isLoading && stops.length === 0 && (
                        <div className="flex flex-col items-center py-8 gap-2 mb-6">
                            <MapPin size={28} className="text-muted-foreground/30" />
                            <p className="text-xs font-bold text-muted-foreground uppercase tracking-widest">No stop data available</p>
                        </div>
                    )}

                    {/* Action buttons */}
                    <div className="flex gap-3">
                        <button
                            onClick={() => navigate(`/track/${route?.busId?._id ?? route?.busId ?? id}`)}
                            className="flex-1 h-14 bg-primary text-primary-foreground rounded-2xl font-black text-[10px] uppercase tracking-widest flex items-center justify-center gap-2 active:scale-95 transition-all shadow-lg shadow-primary/20"
                        >
                            <Navigation size={15} /> Live Track
                        </button>
                        <button
                            onClick={() => navigate(`/chat/${id}`)}
                            className="h-14 px-5 bg-muted text-muted-foreground rounded-2xl font-black text-[10px] uppercase tracking-widest flex items-center justify-center gap-2 active:scale-95 transition-all border border-border"
                        >
                            <MessageSquare size={15} />
                        </button>
                    </div>
                </div>
            </DraggableBottomSheet>
        </div>
    );
};

export default RouteDetailsScreen;