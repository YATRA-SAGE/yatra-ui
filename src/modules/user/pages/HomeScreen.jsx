import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
    Bus, Map, MapPin, ArrowRight, Navigation,
    Loader2, WifiOff, AlertCircle, Clock,
    X, ChevronRight, Milestone, Map as MapIcon
} from 'lucide-react';
import SearchBar from '../components/SearchBar';
import { stopApi, routeApi } from '../../../lib/api';
import { cn } from '../lib/utils';
import toast from 'react-hot-toast';

// ─────────────────────────────────────────────────────────────────────────────
const haversine = (lat1, lng1, lat2, lng2) => {
    const R = 6371;
    const dLat = ((lat2 - lat1) * Math.PI) / 180;
    const dLng = ((lng2 - lng1) * Math.PI) / 180;
    const a =
        Math.sin(dLat / 2) ** 2 +
        Math.cos((lat1 * Math.PI) / 180) *
        Math.cos((lat2 * Math.PI) / 180) *
        Math.sin(dLng / 2) ** 2;
    return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
};

const NEARBY_RADIUS_KM = 2;

const getGreeting = () => {
    const h = new Date().getHours();
    if (h < 12) return 'Good Morning,';
    if (h < 17) return 'Good Afternoon,';
    return 'Good Evening,';
};

const getUser = () => {
    try { return JSON.parse(localStorage.getItem('yatra_user')) ?? {}; }
    catch { return {}; }
};

const Skeleton = ({ className }) => (
    <div className={cn('animate-pulse bg-muted/60 rounded-2xl', className)} />
);

const STATUS_COLORS = {
    Active:   'bg-emerald-500/15 text-emerald-500',
    Inactive: 'bg-muted text-muted-foreground',
};

// ─────────────────────────────────────────────────────────────────────────────
// STOP ROUTES BOTTOM SHEET
// ─────────────────────────────────────────────────────────────────────────────
const StopRoutesSheet = ({ stop, onClose, onNavigate }) => {
    const [routes,    setRoutes]    = useState([]);
    const [isLoading, setIsLoading] = useState(true);

    useEffect(() => {
        if (!stop) return;
        setRoutes([]);
        setIsLoading(true);
        const fetchRoutes = async () => {
            try {
                const res = await routeApi.getAll();
                const all = res?.data?.routes ?? [];
                const passing = all.filter(route =>
                    route.stops?.some(s => {
                        const sid = s.stopId?._id ?? s.stopId;
                        return sid?.toString() === stop._id?.toString();
                    })
                );
                setRoutes(passing);
            } catch {
                toast.error('Failed to load routes for this stop');
            } finally {
                setIsLoading(false);
            }
        };
        fetchRoutes();
    }, [stop]);

    if (!stop) return null;

    return (
        <AnimatePresence>
            {stop && (
                <>
                    {/* Backdrop */}
                    <motion.div
                        key="backdrop"
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        onClick={onClose}
                        className="fixed inset-0 bg-black/60 z-40 backdrop-blur-sm"
                    />

                    {/* Sheet */}
                    <motion.div
                        key="sheet"
                        initial={{ y: '100%' }}
                        animate={{ y: 0 }}
                        exit={{ y: '100%' }}
                        transition={{ type: 'spring', damping: 32, stiffness: 280 }}
                        onClick={e => e.stopPropagation()}
                        className="fixed bottom-0 left-0 right-0 z-50 bg-card rounded-t-[2rem] shadow-2xl flex flex-col"
                        style={{ maxHeight: '85vh', minHeight: '50vh' }}
                    >
                        {/* Drag handle */}
                        <div className="flex justify-center pt-3 pb-1 shrink-0">
                            <div className="w-10 h-1.5 rounded-full bg-muted-foreground/20" />
                        </div>

                        {/* Stop Info Header */}
                        <div className="px-5 pt-3 pb-4 border-b border-border shrink-0">
                            <div className="flex items-start gap-3">
                                <div className={cn(
                                    'w-10 h-10 rounded-2xl flex items-center justify-center shrink-0 mt-0.5',
                                    stop.status === 'Active'
                                        ? 'bg-emerald-500/10 text-emerald-500'
                                        : 'bg-muted text-muted-foreground'
                                )}>
                                    <MapPin size={18} />
                                </div>

                                <div className="flex-1 min-w-0">
                                    <h2 className="text-lg font-black tracking-tight leading-tight break-words">
                                        {stop.name}
                                    </h2>
                                    <div className="flex items-center gap-2 mt-1.5 flex-wrap">
                                        {stop.code && (
                                            <span className="text-[10px] font-black uppercase px-2.5 py-1 bg-muted text-foreground rounded-lg tracking-widest">
                                                {stop.code}
                                            </span>
                                        )}
                                        <span className={cn(
                                            'text-[10px] font-black uppercase px-2.5 py-1 rounded-lg tracking-widest',
                                            STATUS_COLORS[stop.status] ?? 'bg-muted text-muted-foreground'
                                        )}>
                                            {stop.status ?? 'Unknown'}
                                        </span>
                                        {stop.sector && (
                                            <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest">
                                                {stop.sector}
                                            </span>
                                        )}
                                        {stop.dist !== undefined && stop.dist !== Infinity && (
                                            <span className="text-[10px] font-black uppercase px-2.5 py-1 bg-primary/10 text-primary rounded-lg tracking-widest">
                                                {stop.dist < 1
                                                    ? `${Math.round(stop.dist * 1000)}m away`
                                                    : `${stop.dist.toFixed(1)}km away`}
                                            </span>
                                        )}
                                    </div>
                                </div>

                                <button
                                    onClick={onClose}
                                    className="w-9 h-9 bg-muted hover:bg-muted/80 rounded-xl flex items-center justify-center transition-colors shrink-0"
                                >
                                    <X size={16} className="text-muted-foreground" />
                                </button>
                            </div>

                            {stop.latitude && stop.longitude && (
                                <div className="flex items-center gap-2 mt-3 px-3 py-2.5 bg-muted/40 rounded-xl border border-border">
                                    <Navigation size={11} className="text-primary shrink-0" />
                                    <span className="text-[11px] font-bold text-muted-foreground font-mono tracking-wide">
                                        {stop.latitude.toFixed(5)},&nbsp;{stop.longitude.toFixed(5)}
                                    </span>
                                </div>
                            )}
                        </div>

                        {/* Routes */}
                        <div className="flex-1 overflow-y-auto overscroll-contain">
                            <div className="flex items-center justify-between px-5 pt-4 pb-3">
                                <h3 className="text-[10px] font-black uppercase tracking-[0.2em] text-muted-foreground">
                                    {isLoading
                                        ? 'Loading routes...'
                                        : `${routes.length} route${routes.length !== 1 ? 's' : ''} from this stop`
                                    }
                                </h3>
                                {!isLoading && routes.length > 0 && (
                                    <div className="flex items-center gap-1.5">
                                        <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                                        <span className="text-[9px] font-black text-emerald-500 uppercase tracking-widest">Live</span>
                                    </div>
                                )}
                            </div>

                            {/* Skeletons */}
                            {isLoading && (
                                <div className="px-5 space-y-3 pb-8">
                                    {[...Array(2)].map((_, i) => (
                                        <div key={i} className="bg-muted/30 border border-border rounded-2xl p-4">
                                            <div className="flex items-center gap-3 mb-3">
                                                <Skeleton className="w-11 h-11 rounded-xl" />
                                                <div className="flex-1 space-y-2">
                                                    <Skeleton className="h-4 w-32 rounded-lg" />
                                                    <Skeleton className="h-3 w-48 rounded-lg" />
                                                </div>
                                            </div>
                                            <Skeleton className="h-8 w-full rounded-xl" />
                                        </div>
                                    ))}
                                </div>
                            )}

                            {/* Route cards */}
                            {!isLoading && routes.length > 0 && (
                                <div className="px-5 pb-10 space-y-3">
                                    {routes.map((route, i) => {
                                        const stopCount = route.stops?.length ?? 0;
                                        const firstStop = route.stops?.[0]?.stopId?.name ?? null;
                                        const lastStop  = route.stops?.[stopCount - 1]?.stopId?.name ?? null;

                                        const stopIndex = route.stops?.findIndex(s => {
                                            const sid = s.stopId?._id ?? s.stopId;
                                            return sid?.toString() === stop._id?.toString();
                                        }) ?? -1;
                                        const stopPos = stopIndex >= 0 ? stopIndex + 1 : null;

                                        return (
                                            <motion.button
                                                key={route._id}
                                                initial={{ opacity: 0, y: 8 }}
                                                animate={{ opacity: 1, y: 0 }}
                                                transition={{ delay: i * 0.06 }}
                                                onClick={() => onNavigate(`/route/${route._id}`)}
                                                className="w-full bg-background border border-border rounded-2xl p-4 shadow-sm active:scale-[0.98] transition-all text-left"
                                            >
                                                <div className="flex items-center gap-3 mb-3">
                                                    <div className="w-11 h-11 bg-primary/10 text-primary rounded-xl flex items-center justify-center shrink-0">
                                                        <MapIcon size={20} />
                                                    </div>
                                                    <div className="flex-1 min-w-0">
                                                        <div className="flex items-center gap-2 flex-wrap">
                                                            <span className="text-base font-black tracking-tight">
                                                                {route.name}
                                                            </span>
                                                            <span className="text-[9px] font-black uppercase px-2 py-0.5 bg-primary/10 text-primary rounded-full tracking-widest shrink-0">
                                                                {route.code}
                                                            </span>
                                                        </div>
                                                    </div>
                                                    <ChevronRight size={16} className="text-muted-foreground shrink-0" />
                                                </div>

                                                <div className="flex items-center gap-2 flex-wrap mb-3">
                                                    {route.distance && (
                                                        <div className="flex items-center gap-1.5 px-2.5 py-1.5 bg-muted rounded-xl">
                                                            <Milestone size={11} className="text-muted-foreground" />
                                                            <span className="text-[10px] font-bold text-foreground">{route.distance}</span>
                                                        </div>
                                                    )}
                                                    {route.totalTime && (
                                                        <div className="flex items-center gap-1.5 px-2.5 py-1.5 bg-muted rounded-xl">
                                                            <Clock size={11} className="text-muted-foreground" />
                                                            <span className="text-[10px] font-bold text-foreground">{route.totalTime}</span>
                                                        </div>
                                                    )}
                                                    {stopCount > 0 && (
                                                        <div className="flex items-center gap-1.5 px-2.5 py-1.5 bg-muted rounded-xl">
                                                            <Bus size={11} className="text-muted-foreground" />
                                                            <span className="text-[10px] font-bold text-foreground">{stopCount} stops</span>
                                                        </div>
                                                    )}
                                                    {stopPos && (
                                                        <div className="flex items-center gap-1.5 px-2.5 py-1.5 bg-blue-500/10 rounded-xl">
                                                            <MapPin size={11} className="text-blue-500" />
                                                            <span className="text-[10px] font-black text-blue-500">Stop #{stopPos}</span>
                                                        </div>
                                                    )}
                                                </div>

                                                {firstStop && lastStop && (
                                                    <div className="flex items-center gap-2 px-3 py-2.5 bg-muted/40 rounded-xl border border-border">
                                                        <div className="w-2 h-2 rounded-full bg-emerald-500 shrink-0" />
                                                        <span className="text-[10px] font-bold text-foreground flex-1 min-w-0 truncate">
                                                            {firstStop}
                                                        </span>
                                                        <div className="w-8 border-t border-dashed border-muted-foreground/30 shrink-0" />
                                                        <span className="text-[10px] font-bold text-foreground flex-1 min-w-0 truncate text-right">
                                                            {lastStop}
                                                        </span>
                                                        <div className="w-2 h-2 rounded-full bg-red-500 shrink-0" />
                                                    </div>
                                                )}
                                            </motion.button>
                                        );
                                    })}
                                </div>
                            )}

                            {/* Empty state */}
                            {!isLoading && routes.length === 0 && (
                                <div className="flex flex-col items-center py-14 gap-3 px-5">
                                    <div className="w-16 h-16 bg-muted/30 rounded-full flex items-center justify-center text-muted-foreground/40">
                                        <Bus size={28} />
                                    </div>
                                    <p className="text-sm font-bold text-muted-foreground uppercase tracking-widest text-center">
                                        No routes at this stop
                                    </p>
                                    <p className="text-[10px] text-muted-foreground text-center max-w-[200px]">
                                        Routes that include this stop will appear here
                                    </p>
                                </div>
                            )}
                        </div>
                    </motion.div>
                </>
            )}
        </AnimatePresence>
    );
};

// ─────────────────────────────────────────────────────────────────────────────
// HOME SCREEN
// ─────────────────────────────────────────────────────────────────────────────
const HomeScreen = () => {
    const navigate = useNavigate();
    const user     = getUser();

    // ✅ REMOVED: Live action from quick actions
    const quickActions = [
        { icon: Bus,    label: 'Buses',  color: 'bg-yellow-500',  path: '/buses'  },
        { icon: Map,    label: 'Routes', color: 'bg-blue-500',    path: '/routes' },
        { icon: MapPin, label: 'Stops',  color: 'bg-emerald-500', path: '/stops'  },
    ];

    const [nearbyStops,  setNearbyStops]  = useState([]);
    const [geoState,     setGeoState]     = useState('idle');
    const [stopsLoading, setStopsLoading] = useState(false);
    const [selectedStop, setSelectedStop] = useState(null);

    const locateAndFetch = useCallback(async () => {
        if (!navigator.geolocation) { setGeoState('error'); return; }
        setGeoState('locating');
        navigator.geolocation.getCurrentPosition(
            async ({ coords: { latitude: lat, longitude: lng } }) => {
                setGeoState('done');
                setStopsLoading(true);
                try {
                    const res = await stopApi.getAll();
                    const allStops = res?.data?.stops ?? [];
                    const nearby = allStops
                        .filter(s => s.latitude && s.longitude && s.status === 'Active')
                        .map(s => ({ ...s, dist: haversine(lat, lng, s.latitude, s.longitude) }))
                        .filter(s => s.dist <= NEARBY_RADIUS_KM)
                        .sort((a, b) => a.dist - b.dist)
                        .slice(0, 6);
                    setNearbyStops(nearby);
                } catch {
                    toast.error('Could not fetch nearby stops');
                } finally {
                    setStopsLoading(false);
                }
            },
            (err) => setGeoState(err.code === 1 ? 'denied' : 'error'),
            { timeout: 10000, maximumAge: 60000 }
        );
    }, []);

    useEffect(() => { locateAndFetch(); }, [locateAndFetch]);

    const walkMinutes = (km) => Math.max(1, Math.round((km / 5) * 60));

    return (
        <>
            <div className="min-h-screen bg-background flex flex-col p-5 pt-8 pb-32">

                {/* Header */}
                <div className="flex items-center justify-between mb-8 pt-2">
                    <div>
                        <h2 className="text-sm font-bold text-muted-foreground uppercase tracking-widest mb-1">
                            {getGreeting()}
                        </h2>
                        <h1 className="text-3xl font-black tracking-tighter">
                            {user?.name ? user.name.split(' ')[0] : 'Ready for Your Trip?'}
                        </h1>
                    </div>
                    <button
                        onClick={() => navigate('/profile')}
                        className="w-12 h-12 rounded-2xl bg-muted flex items-center justify-center border border-border overflow-hidden shadow-sm"
                    >
                        <img
                            src={user?.avatar || `https://api.dicebear.com/7.x/avataaars/svg?seed=${user?.name || 'Yatra'}`}
                            alt="Avatar"
                            className="w-full h-full object-cover"
                            onError={e => { e.target.src = `https://api.dicebear.com/7.x/initials/svg?seed=${user?.name || 'U'}`; }}
                        />
                    </button>
                </div>

                {/* Search */}
                <div className="relative mb-10">
                    <SearchBar />
                </div>

                {/* Quick Actions — 3 items, centered */}
                <div className="grid grid-cols-3 gap-4 mb-10">
                    {quickActions.map((item, i) => (
                        <motion.button
                            key={i}
                            whileTap={{ scale: 0.9 }}
                            onClick={() => navigate(item.path)}
                            className="flex flex-col items-center gap-2"
                        >
                            <div className={cn('w-14 h-14 rounded-2xl flex items-center justify-center text-white shadow-lg', item.color)}>
                                <item.icon size={24} />
                            </div>
                            <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                                {item.label}
                            </span>
                        </motion.button>
                    ))}
                </div>

                {/* Nearby Stops */}
                <div className="space-y-4">
                    <div className="flex items-center justify-between">
                        <h2 className="text-xl font-black tracking-tight">Nearby Stops</h2>
                        <button
                            onClick={() => navigate('/stops')}
                            className="text-sm font-bold text-primary flex items-center gap-1"
                        >
                            See All <ArrowRight size={14} />
                        </button>
                    </div>

                    {/* Locating state */}
                    {geoState === 'locating' && (
                        <div className="flex items-center gap-3 p-4 bg-primary/5 border border-primary/20 rounded-2xl">
                            <Loader2 size={16} className="text-primary animate-spin shrink-0" />
                            <p className="text-xs font-bold text-primary">Locating you...</p>
                        </div>
                    )}

                    {/* Denied state */}
                    {geoState === 'denied' && (
                        <div className="flex items-center gap-3 p-4 bg-orange-500/5 border border-orange-500/20 rounded-2xl">
                            <WifiOff size={16} className="text-orange-500 shrink-0" />
                            <div className="flex-1">
                                <p className="text-xs font-bold text-orange-500">Location access denied</p>
                                <p className="text-[10px] text-muted-foreground mt-0.5">
                                    Enable location in settings to see nearby stops
                                </p>
                            </div>
                            <button
                                onClick={() => navigate('/stops')}
                                className="text-[10px] font-black text-primary uppercase"
                            >
                                All Stops
                            </button>
                        </div>
                    )}

                    {/* Error state */}
                    {geoState === 'error' && (
                        <div className="flex items-center gap-3 p-4 bg-destructive/5 border border-destructive/20 rounded-2xl">
                            <AlertCircle size={16} className="text-destructive shrink-0" />
                            <p className="text-xs font-bold text-destructive">Could not get location</p>
                            <button
                                onClick={locateAndFetch}
                                className="ml-auto text-[10px] font-black text-primary uppercase"
                            >
                                Retry
                            </button>
                        </div>
                    )}

                    {/* Loading skeletons */}
                    {stopsLoading && (
                        <div className="space-y-3">
                            {[1, 2, 3].map(i => (
                                <div key={i} className="flex items-center gap-4 p-4 bg-card border border-border rounded-2xl">
                                    <Skeleton className="w-12 h-12 rounded-xl" />
                                    <div className="flex-1 space-y-2">
                                        <Skeleton className="h-4 w-32 rounded-lg" />
                                        <Skeleton className="h-3 w-20 rounded-lg" />
                                    </div>
                                    <Skeleton className="h-6 w-14 rounded-full" />
                                </div>
                            ))}
                        </div>
                    )}

                    {/* No results */}
                    {!stopsLoading && geoState === 'done' && nearbyStops.length === 0 && (
                        <div className="flex flex-col items-center py-10 gap-3">
                            <div className="w-14 h-14 bg-muted/50 rounded-full flex items-center justify-center text-muted-foreground/40">
                                <MapPin size={28} />
                            </div>
                            <p className="text-xs font-bold text-muted-foreground uppercase tracking-widest">
                                No stops within {NEARBY_RADIUS_KM}km
                            </p>
                            <button
                                onClick={() => navigate('/stops')}
                                className="text-xs font-black text-primary uppercase tracking-widest"
                            >
                                Browse All Stops
                            </button>
                        </div>
                    )}

                    {/* Nearby stop cards */}
                    <AnimatePresence>
                        {!stopsLoading && nearbyStops.map((stop, i) => (
                            <motion.button
                                key={stop._id}
                                initial={{ opacity: 0, y: 12 }}
                                animate={{ opacity: 1, y: 0 }}
                                transition={{ delay: i * 0.06 }}
                                onClick={() => setSelectedStop(stop)}
                                className="w-full flex items-center gap-4 p-4 bg-card border border-border rounded-2xl shadow-sm active:scale-[0.98] transition-all text-left"
                            >
                                <div className="w-12 h-12 bg-emerald-500/10 rounded-xl flex items-center justify-center text-emerald-500 shrink-0">
                                    <MapPin size={22} />
                                </div>
                                <div className="flex-1 min-w-0">
                                    <h3 className="text-sm font-black tracking-tight truncate">{stop.name}</h3>
                                    <div className="flex items-center gap-2 mt-0.5 flex-wrap">
                                        {stop.sector && (
                                            <span className="text-[9px] font-black uppercase text-muted-foreground tracking-widest">
                                                {stop.sector}
                                            </span>
                                        )}
                                        {stop.activeRoutes > 0 && (
                                            <>
                                                <span className="text-muted-foreground/30 text-[9px]">·</span>
                                                <span className="text-[9px] font-black text-primary uppercase tracking-widest">
                                                    {stop.activeRoutes} route{stop.activeRoutes !== 1 ? 's' : ''}
                                                </span>
                                            </>
                                        )}
                                    </div>
                                </div>
                                <div className="flex flex-col items-end gap-1 shrink-0">
                                    <span className="text-xs font-black text-foreground">
                                        {stop.dist < 1 ? `${Math.round(stop.dist * 1000)}m` : `${stop.dist.toFixed(1)}km`}
                                    </span>
                                    <div className="flex items-center gap-1 text-muted-foreground">
                                        <Clock size={10} />
                                        <span className="text-[9px] font-bold">{walkMinutes(stop.dist)} min walk</span>
                                    </div>
                                </div>
                            </motion.button>
                        ))}
                    </AnimatePresence>
                </div>

            </div>

            {/* Bottom sheet */}
            <StopRoutesSheet
                stop={selectedStop}
                onClose={() => setSelectedStop(null)}
                onNavigate={(path) => {
                    setSelectedStop(null);
                    navigate(path);
                }}
            />
        </>
    );
};

export default HomeScreen;