import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
    ArrowLeft, MapPin, Search, RefreshCw, Navigation,
    Bus, Loader2, X, Clock, Milestone, ChevronRight, Map
} from 'lucide-react';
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

const Skeleton = ({ className }) => (
    <div className={cn('animate-pulse bg-muted/60 rounded-2xl', className)} />
);

const STATUS_COLORS = {
    Active:   'bg-emerald-500/15 text-emerald-500',
    Inactive: 'bg-muted text-muted-foreground',
};

const fmtDist = (dist) => {
    if (!dist || dist === Infinity) return null;
    return dist < 1 ? `${Math.round(dist * 1000)}m` : `${dist.toFixed(1)}km`;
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

                        {/* ── STOP INFO HEADER ── */}
                        <div className="px-5 pt-3 pb-4 border-b border-border shrink-0">

                            {/* Top row: icon + name + close */}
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
                                    {/* Stop name */}
                                    <h2 className="text-lg font-black tracking-tight leading-tight break-words">
                                        {stop.name}
                                    </h2>
                                    {/* Badges row */}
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
                                    </div>
                                </div>

                                {/* Close */}
                                <button
                                    onClick={onClose}
                                    className="w-9 h-9 bg-muted hover:bg-muted/80 rounded-xl flex items-center justify-center transition-colors shrink-0"
                                >
                                    <X size={16} className="text-muted-foreground" />
                                </button>
                            </div>

                            {/* Coordinates */}
                            {stop.latitude && stop.longitude && (
                                <div className="flex items-center gap-2 mt-3 px-3 py-2.5 bg-muted/40 rounded-xl border border-border">
                                    <Navigation size={11} className="text-primary shrink-0" />
                                    <span className="text-[11px] font-bold text-muted-foreground font-mono tracking-wide">
                                        {stop.latitude.toFixed(5)},&nbsp;{stop.longitude.toFixed(5)}
                                    </span>
                                </div>
                            )}
                        </div>

                        {/* ── ROUTES SECTION ── */}
                        <div className="flex-1 overflow-y-auto overscroll-contain">

                            {/* Section title */}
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
                                        <span className="text-[9px] font-black text-emerald-500 uppercase tracking-widest">
                                            Live
                                        </span>
                                    </div>
                                )}
                            </div>

                            {/* Loading skeletons */}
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
                                                {/* Route name + code row */}
                                                <div className="flex items-center gap-3 mb-3">
                                                    <div className="w-11 h-11 bg-primary/10 text-primary rounded-xl flex items-center justify-center shrink-0">
                                                        <Map size={20} />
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

                                                {/* Stat pills */}
                                                <div className="flex items-center gap-2 flex-wrap mb-3">
                                                    {route.distance && (
                                                        <div className="flex items-center gap-1.5 px-2.5 py-1.5 bg-muted rounded-xl">
                                                            <Milestone size={11} className="text-muted-foreground" />
                                                            <span className="text-[10px] font-bold text-foreground">
                                                                {route.distance}
                                                            </span>
                                                        </div>
                                                    )}
                                                    {route.totalTime && (
                                                        <div className="flex items-center gap-1.5 px-2.5 py-1.5 bg-muted rounded-xl">
                                                            <Clock size={11} className="text-muted-foreground" />
                                                            <span className="text-[10px] font-bold text-foreground">
                                                                {route.totalTime}
                                                            </span>
                                                        </div>
                                                    )}
                                                    {stopCount > 0 && (
                                                        <div className="flex items-center gap-1.5 px-2.5 py-1.5 bg-muted rounded-xl">
                                                            <Bus size={11} className="text-muted-foreground" />
                                                            <span className="text-[10px] font-bold text-foreground">
                                                                {stopCount} stops
                                                            </span>
                                                        </div>
                                                    )}
                                                    {stopPos && (
                                                        <div className="flex items-center gap-1.5 px-2.5 py-1.5 bg-blue-500/10 rounded-xl">
                                                            <MapPin size={11} className="text-blue-500" />
                                                            <span className="text-[10px] font-black text-blue-500">
                                                                Stop #{stopPos}
                                                            </span>
                                                        </div>
                                                    )}
                                                </div>

                                                {/* Origin → Destination */}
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
// MAIN STOPS SCREEN
// ─────────────────────────────────────────────────────────────────────────────
const StopsScreen = () => {
    const navigate = useNavigate();
    const [stops,        setStops]        = useState([]);
    const [filtered,     setFiltered]     = useState([]);
    const [search,       setSearch]       = useState('');
    const [statusFilter, setStatusFilter] = useState('All');
    const [sortBy,       setSortBy]       = useState('name');
    const [isLoading,    setIsLoading]    = useState(true);
    const [isRefreshing, setIsRefreshing] = useState(false);
    const [userCoords,   setUserCoords]   = useState(null);
    const [geoLoading,   setGeoLoading]   = useState(false);
    const [selectedStop, setSelectedStop] = useState(null);

    const fetchStops = async (silent = false) => {
        if (!silent) setIsLoading(true); else setIsRefreshing(true);
        try {
            const res = await stopApi.getAll();
            setStops(res?.data?.stops ?? []);
        } catch {
            toast.error('Failed to load stops');
        } finally {
            setIsLoading(false);
            setIsRefreshing(false);
        }
    };

    useEffect(() => { fetchStops(); }, []);

    const getLocation = useCallback(() => {
        if (!navigator.geolocation) return;
        setGeoLoading(true);
        navigator.geolocation.getCurrentPosition(
            ({ coords }) => {
                setUserCoords({ lat: coords.latitude, lng: coords.longitude });
                setSortBy('distance');
                setGeoLoading(false);
            },
            () => { toast.error('Location access denied'); setGeoLoading(false); },
            { timeout: 8000 }
        );
    }, []);

    useEffect(() => {
        let list = [...stops];
        if (statusFilter !== 'All') list = list.filter(s => s.status === statusFilter);
        if (search.trim()) {
            const q = search.toLowerCase();
            list = list.filter(s =>
                s.name?.toLowerCase().includes(q) ||
                s.code?.toLowerCase().includes(q) ||
                s.sector?.toLowerCase().includes(q)
            );
        }
        if (sortBy === 'distance' && userCoords) {
            list = list
                .map(s => ({
                    ...s,
                    dist: s.latitude && s.longitude
                        ? haversine(userCoords.lat, userCoords.lng, s.latitude, s.longitude)
                        : Infinity
                }))
                .sort((a, b) => a.dist - b.dist);
        } else if (sortBy === 'routes') {
            list = list.sort((a, b) => (b.activeRoutes ?? 0) - (a.activeRoutes ?? 0));
        } else {
            list = list.sort((a, b) => (a.name ?? '').localeCompare(b.name ?? ''));
        }
        setFiltered(list);
    }, [stops, search, statusFilter, sortBy, userCoords]);

    return (
        <>
            <div className="flex flex-col min-h-screen bg-background">

                {/* Header */}
                <div className="bg-card p-5 pb-4 shadow-sm border-b border-border sticky top-0 z-20">
                    <div className="flex items-center gap-3 mb-5 pt-2">
                        <button
                            onClick={() => navigate(-1)}
                            className="p-2 -ml-2 text-muted-foreground hover:bg-muted rounded-xl transition-colors"
                        >
                            <ArrowLeft size={22} />
                        </button>
                        <div className="flex-1">
                            <h1 className="text-xl font-black tracking-tight">All Stops</h1>
                            <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest">
                                {isLoading ? '...' : `${filtered.length} of ${stops.length} stops`}
                            </p>
                        </div>
                        <button
                            onClick={getLocation}
                            disabled={geoLoading}
                            title="Sort by distance"
                            className="p-2 text-muted-foreground hover:bg-muted rounded-xl transition-colors"
                        >
                            {geoLoading
                                ? <Loader2 size={18} className="animate-spin" />
                                : <Navigation size={18} className={cn(userCoords && 'text-primary')} />
                            }
                        </button>
                        <button
                            onClick={() => fetchStops(true)}
                            disabled={isRefreshing}
                            className="p-2 text-muted-foreground hover:bg-muted rounded-xl transition-colors"
                        >
                            <RefreshCw size={18} className={cn(isRefreshing && 'animate-spin')} />
                        </button>
                    </div>

                    {/* Search */}
                    <div className="relative mb-4">
                        <Search size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-muted-foreground" />
                        <input
                            type="text"
                            value={search}
                            onChange={e => setSearch(e.target.value)}
                            placeholder="Search by name, code, sector..."
                            className="w-full bg-muted/40 pl-10 pr-10 py-3 rounded-2xl text-sm font-semibold outline-none border border-transparent focus:border-primary transition-colors placeholder:text-muted-foreground/50"
                        />
                        {search && (
                            <button
                                onClick={() => setSearch('')}
                                className="absolute right-4 top-1/2 -translate-y-1/2 text-muted-foreground"
                            >
                                <X size={16} />
                            </button>
                        )}
                    </div>

                    {/* Status filter */}
                    <div className="flex gap-2 mb-3">
                        {['All', 'Active', 'Inactive'].map(tab => (
                            <button
                                key={tab}
                                onClick={() => setStatusFilter(tab)}
                                className={cn(
                                    'flex-1 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest border-2 transition-all',
                                    statusFilter === tab
                                        ? 'bg-foreground border-foreground text-background'
                                        : 'border-border text-muted-foreground'
                                )}
                            >
                                {tab}
                            </button>
                        ))}
                    </div>

                    {/* Sort tabs */}
                    <div className="flex gap-2">
                        {[
                            { id: 'name',     label: 'A–Z'     },
                            { id: 'distance', label: 'Nearest' },
                            { id: 'routes',   label: 'Routes'  },
                        ].map(tab => (
                            <button
                                key={tab.id}
                                onClick={() => {
                                    if (tab.id === 'distance' && !userCoords) { getLocation(); return; }
                                    setSortBy(tab.id);
                                }}
                                className={cn(
                                    'flex-1 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all',
                                    sortBy === tab.id
                                        ? 'bg-primary text-primary-foreground'
                                        : 'bg-muted/40 text-muted-foreground'
                                )}
                            >
                                {tab.label}
                            </button>
                        ))}
                    </div>
                </div>

                {/* Content */}
                <div className="p-5 space-y-3 pb-28">

                    {/* Loading skeletons */}
                    {isLoading && [...Array(6)].map((_, i) => (
                        <div key={i} className="bg-card border border-border rounded-3xl p-5 flex items-center gap-4">
                            <Skeleton className="w-12 h-12 rounded-2xl" />
                            <div className="flex-1 space-y-2">
                                <Skeleton className="h-4 w-32 rounded-lg" />
                                <Skeleton className="h-3 w-20 rounded-lg" />
                            </div>
                            <Skeleton className="h-6 w-14 rounded-full" />
                        </div>
                    ))}

                    {/* Empty state */}
                    {!isLoading && filtered.length === 0 && (
                        <div className="flex flex-col items-center py-20 gap-4">
                            <div className="w-20 h-20 bg-muted/30 rounded-full flex items-center justify-center text-muted-foreground/40">
                                <MapPin size={36} />
                            </div>
                            <p className="text-sm font-bold text-muted-foreground uppercase tracking-widest text-center">
                                {search ? 'No stops match your search' : 'No stops found'}
                            </p>
                            {search && (
                                <button
                                    onClick={() => setSearch('')}
                                    className="text-xs font-black text-primary uppercase"
                                >
                                    Clear Search
                                </button>
                            )}
                        </div>
                    )}

                    {/* Stop cards */}
                    <AnimatePresence mode="popLayout">
                        {!isLoading && filtered.map((stop, i) => (
                            <motion.button
                                key={stop._id}
                                initial={{ opacity: 0, y: 10 }}
                                animate={{ opacity: 1, y: 0 }}
                                exit={{ opacity: 0, scale: 0.97 }}
                                transition={{ delay: Math.min(i * 0.03, 0.3) }}
                                onClick={() => setSelectedStop(stop)}
                                className="w-full bg-card border border-border rounded-3xl p-5 shadow-sm text-left active:scale-[0.98] transition-all"
                            >
                                <div className="flex items-center gap-4">
                                    <div className={cn(
                                        'w-12 h-12 rounded-2xl flex items-center justify-center shrink-0',
                                        stop.status === 'Active'
                                            ? 'bg-emerald-500/10 text-emerald-500'
                                            : 'bg-muted text-muted-foreground'
                                    )}>
                                        <MapPin size={22} />
                                    </div>

                                    <div className="flex-1 min-w-0">
                                        <div className="flex items-center gap-2 flex-wrap">
                                            <h3 className="text-sm font-black tracking-tight truncate">
                                                {stop.name}
                                            </h3>
                                            <span className="text-[9px] font-black uppercase px-2 py-0.5 bg-muted text-muted-foreground rounded-full tracking-widest shrink-0">
                                                {stop.code}
                                            </span>
                                            <span className={cn(
                                                'text-[9px] font-black uppercase px-2 py-0.5 rounded-full tracking-widest shrink-0',
                                                STATUS_COLORS[stop.status] ?? 'bg-muted text-muted-foreground'
                                            )}>
                                                {stop.status}
                                            </span>
                                        </div>
                                        <div className="flex items-center gap-3 mt-1 flex-wrap">
                                            {stop.sector && (
                                                <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest">
                                                    {stop.sector}
                                                </span>
                                            )}
                                            {stop.activeRoutes > 0 && (
                                                <div className="flex items-center gap-1">
                                                    <Bus size={10} className="text-primary" />
                                                    <span className="text-[10px] font-bold text-primary">
                                                        {stop.activeRoutes} route{stop.activeRoutes !== 1 ? 's' : ''}
                                                    </span>
                                                </div>
                                            )}
                                        </div>
                                    </div>

                                    <div className="flex flex-col items-end gap-1 shrink-0">
                                        {stop.dist !== undefined && stop.dist !== Infinity && (
                                            <>
                                                <span className="text-xs font-black text-foreground">
                                                    {fmtDist(stop.dist)}
                                                </span>
                                                <span className="text-[9px] font-bold text-muted-foreground">away</span>
                                            </>
                                        )}
                                        <ChevronRight size={15} className="text-muted-foreground mt-1" />
                                    </div>
                                </div>

                                {stop.latitude && stop.longitude && (
                                    <div className="mt-3 flex items-center gap-2 px-3 py-2 bg-muted/30 rounded-2xl">
                                        <Navigation size={10} className="text-muted-foreground shrink-0" />
                                        <span className="text-[9px] font-bold text-muted-foreground font-mono">
                                            {stop.latitude.toFixed(5)}, {stop.longitude.toFixed(5)}
                                        </span>
                                    </div>
                                )}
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

export default StopsScreen;