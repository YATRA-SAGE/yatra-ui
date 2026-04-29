import React, { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
    ArrowLeft, MapPin, Clock, CheckCircle2,
    Circle, Navigation, ChevronRight, AlertCircle,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useDriver } from '../contexts/DriverContext';
import { routeApi } from '../../../lib/api';
import BottomNavigation from '../components/BottomNavigation';
import { cn } from '../lib/utils';
import toast from 'react-hot-toast';

// ── Stop status helpers ───────────────────────────────────────────────────
const getStopState = (index, currentIndex) => {
    if (index < currentIndex)  return 'completed';
    if (index === currentIndex) return 'current';
    return 'upcoming';
};

const stopColors = {
    completed: {
        dot:   'bg-emerald-500 border-emerald-400',
        line:  'bg-emerald-400',
        card:  'bg-emerald-500/5 border-emerald-500/20',
        text:  'text-emerald-600',
        label: 'Passed',
    },
    current: {
        dot:   'bg-driver-primary border-driver-primary animate-pulse',
        line:  'bg-border',
        card:  'bg-driver-primary/5 border-driver-primary/40 shadow-lg',
        text:  'text-driver-primary',
        label: 'Current Stop',
    },
    upcoming: {
        dot:   'bg-muted border-border',
        line:  'bg-border',
        card:  'bg-card border-border',
        text:  'text-muted-foreground',
        label: 'Upcoming',
    },
};

const RouteScreen = () => {
    const navigate = useNavigate();
    const { driver } = useDriver();

    const [route,        setRoute]        = useState(null);
    const [isLoading,    setIsLoading]    = useState(true);
    const [currentStop,  setCurrentStop]  = useState(0);
    const [hasError,     setHasError]     = useState(false);

    // ── Fetch route ───────────────────────────────────────────────────────
    const fetchRoute = useCallback(async () => {
        const routeId = driver?.routeID?._id ?? driver?.routeID;
        if (!routeId) { setIsLoading(false); return; }

        try {
            const res  = await routeApi.getOne(routeId);
            const data = res.data?.route ?? res.data;
            setRoute(data);
            setHasError(false);
        } catch (err) {
            console.error('fetchRoute failed:', err.message);
            setHasError(true);
            toast.error('Could not load route data');
        } finally {
            setIsLoading(false);
        }
    }, [driver?.routeID]);

    useEffect(() => { fetchRoute(); }, [fetchRoute]);

    // ── Derived ───────────────────────────────────────────────────────────
    const stops        = route?.stops ?? [];
    const totalStops   = stops.length;
    const nextStop     = stops[currentStop + 1];
    const progress     = totalStops > 1
        ? Math.round((currentStop / (totalStops - 1)) * 100)
        : 0;

    // ── Advance stop (driver taps "Mark Arrived") ─────────────────────────
    const markArrived = () => {
        if (currentStop < totalStops - 1) {
            setCurrentStop(i => i + 1);
            toast.success(`Arrived at ${stops[currentStop + 1]?.stopId?.name ?? 'next stop'}`);
        } else {
            toast('You have reached the last stop', { icon: '🏁' });
        }
    };

    // ─────────────────────────────────────────────────────────────────────
    // LOADING
    // ─────────────────────────────────────────────────────────────────────
    if (isLoading) {
        return (
            <div className="min-h-screen bg-background flex flex-col">
                <div className="p-6 flex items-center gap-4 pt-10">
                    <button onClick={() => navigate(-1)} className="p-2 -ml-2">
                        <ArrowLeft size={24} />
                    </button>
                    <h1 className="text-xl font-black tracking-tighter uppercase">Route Map</h1>
                </div>
                <div className="flex-1 flex items-center justify-center">
                    <div className="flex flex-col items-center gap-4">
                        <div className="w-10 h-10 border-[3px] border-driver-primary/30 border-t-driver-primary rounded-full animate-spin" />
                        <p className="text-sm font-bold text-muted-foreground uppercase tracking-widest">
                            Loading Route…
                        </p>
                    </div>
                </div>
            </div>
        );
    }

    // ─────────────────────────────────────────────────────────────────────
    // ERROR / NO ROUTE
    // ─────────────────────────────────────────────────────────────────────
    if (hasError || !route) {
        return (
            <div className="min-h-screen bg-background flex flex-col">
                <div className="p-6 flex items-center gap-4 pt-10">
                    <button onClick={() => navigate(-1)} className="p-2 -ml-2">
                        <ArrowLeft size={24} />
                    </button>
                    <h1 className="text-xl font-black tracking-tighter uppercase">Route Map</h1>
                </div>
                <div className="flex-1 flex items-center justify-center px-8">
                    <div className="flex flex-col items-center gap-4 text-center">
                        <div className="w-16 h-16 bg-muted rounded-3xl flex items-center justify-center">
                            <AlertCircle size={32} className="text-muted-foreground" />
                        </div>
                        <h3 className="font-black text-lg tracking-tight">No Route Assigned</h3>
                        <p className="text-sm text-muted-foreground font-medium leading-relaxed">
                            Your account doesn't have a route assigned yet.
                            Contact your depot manager to get assigned.
                        </p>
                        <button
                            onClick={fetchRoute}
                            className="mt-2 h-12 px-6 bg-driver-primary text-white rounded-2xl font-black text-sm uppercase tracking-widest active:scale-95 transition-all"
                        >
                            Retry
                        </button>
                    </div>
                </div>
                <BottomNavigation />
            </div>
        );
    }

    // ─────────────────────────────────────────────────────────────────────
    // MAIN RENDER
    // ─────────────────────────────────────────────────────────────────────
    return (
        <div className="min-h-screen bg-background max-w-md mx-auto">
            <div className="p-5 pb-36">

                {/* ── Header ────────────────────────────────────────────── */}
                <div className="flex items-center gap-4 pt-6 mb-6">
                    <button
                        onClick={() => navigate(-1)}
                        className="p-2 -ml-2 text-muted-foreground active:scale-90 transition-transform"
                        aria-label="Go back"
                    >
                        <ArrowLeft size={24} />
                    </button>
                    <div className="flex-1">
                        <p className="text-[9px] font-black uppercase tracking-[0.2em] text-muted-foreground">
                            Assigned Route
                        </p>
                        <h1 className="text-xl font-black tracking-tighter leading-tight">
                            {route.name ?? 'Route'}
                        </h1>
                    </div>
                    <div className="px-3 py-1.5 bg-driver-primary/10 rounded-full">
                        <span className="text-[10px] font-black text-driver-primary uppercase tracking-widest">
                            {route.code ?? '--'}
                        </span>
                    </div>
                </div>

                {/* ── Progress card ─────────────────────────────────────── */}
                <motion.div
                    initial={{ y: 16, opacity: 0 }}
                    animate={{ y: 0,  opacity: 1 }}
                    className="bg-driver-primary text-white p-6 rounded-[2.5rem] shadow-2xl mb-8 relative overflow-hidden"
                >
                    {/* BG decoration */}
                    <div className="absolute -right-6 -top-6 w-32 h-32 bg-white/5 rounded-full" aria-hidden />
                    <div className="absolute -right-2 -bottom-8 w-24 h-24 bg-white/5 rounded-full" aria-hidden />

                    <div className="relative z-10">
                        {/* Route endpoints */}
                        <div className="flex items-center justify-between mb-5">
                            <div>
                                <p className="text-[8px] font-black uppercase tracking-widest text-blue-200/70 mb-0.5">
                                    Origin
                                </p>
                                <p className="text-sm font-black leading-tight">
                                    {stops[0]?.stopId?.name ?? '—'}
                                </p>
                            </div>
                            <ChevronRight size={16} className="text-white/40 mx-2 shrink-0" />
                            <div className="text-right">
                                <p className="text-[8px] font-black uppercase tracking-widest text-blue-200/70 mb-0.5">
                                    Destination
                                </p>
                                <p className="text-sm font-black leading-tight">
                                    {stops[totalStops - 1]?.stopId?.name ?? '—'}
                                </p>
                            </div>
                        </div>

                        {/* Progress bar */}
                        <div className="w-full h-2 bg-white/20 rounded-full overflow-hidden mb-3">
                            <motion.div
                                className="h-full bg-white rounded-full"
                                initial={{ width: 0 }}
                                animate={{ width: `${progress}%` }}
                                transition={{ duration: 0.6, ease: 'easeOut' }}
                            />
                        </div>

                        {/* Stats row */}
                        <div className="flex items-center justify-between">
                            <p className="text-[10px] font-black text-blue-200/70 uppercase tracking-wider">
                                Stop {currentStop + 1} of {totalStops}
                            </p>
                            <p className="text-[10px] font-black text-white uppercase tracking-wider">
                                {progress}% Complete
                            </p>
                        </div>
                    </div>
                </motion.div>

                {/* ── Next stop CTA ─────────────────────────────────────── */}
                {currentStop < totalStops - 1 && (
                    <div className="mb-8 flex items-center justify-between bg-card border border-border rounded-[2rem] p-5 shadow-sm">
                        <div className="flex items-center gap-3">
                            <div className="w-10 h-10 bg-driver-primary/10 rounded-2xl flex items-center justify-center">
                                <Navigation size={18} className="text-driver-primary" />
                            </div>
                            <div>
                                <p className="text-[8px] font-black uppercase tracking-widest text-muted-foreground mb-0.5">
                                    Next Stop
                                </p>
                                <p className="text-sm font-black tracking-tight">
                                    {nextStop?.stopId?.name ?? '—'}
                                </p>
                                {nextStop?.timeOffset && (
                                    <p className="text-[10px] text-muted-foreground font-bold">
                                        ETA +{nextStop.timeOffset} min
                                    </p>
                                )}
                            </div>
                        </div>
                        <button
                            onClick={markArrived}
                            className="h-11 px-4 bg-driver-primary text-white rounded-2xl font-black text-[10px] uppercase tracking-widest active:scale-95 transition-all shadow-lg"
                        >
                            Arrived
                        </button>
                    </div>
                )}

                {/* ── Route meta ────────────────────────────────────────── */}
                <div className="grid grid-cols-3 gap-3 mb-8">
                    {[
                        {
                            label: 'Total Stops',
                            value: totalStops,
                            icon:  MapPin,
                            color: 'text-blue-500',
                        },
                        {
                            label: 'Distance',
                            value: route.distance ? `${route.distance} km` : '—',
                            icon:  Navigation,
                            color: 'text-emerald-500',
                        },
                        {
                            label: 'Total Time',
                            value: route.totalTime ? `${route.totalTime} min` : '—',
                            icon:  Clock,
                            color: 'text-orange-500',
                        },
                    ].map((stat, i) => (
                        <div key={i} className="bg-card border border-border p-4 rounded-3xl shadow-sm">
                            <stat.icon size={18} className={`${stat.color} mb-3`} />
                            <p className="text-[8px] font-bold text-muted-foreground uppercase tracking-widest mb-1">
                                {stat.label}
                            </p>
                            <p className="text-sm font-black tracking-tight">{stat.value}</p>
                        </div>
                    ))}
                </div>

                {/* ── Stop timeline ─────────────────────────────────────── */}
                <div className="mb-4">
                    <h3 className="text-[10px] font-black uppercase tracking-[0.2em] text-muted-foreground px-1 mb-4">
                        Stop Timeline
                    </h3>

                    <div className="relative">
                        {stops.map((stop, index) => {
                            const state   = getStopState(index, currentStop);
                            const colors  = stopColors[state];
                            const isLast  = index === totalStops - 1;
                            const stopName = stop.stopId?.name     ?? `Stop ${index + 1}`;
                            const sector   = stop.stopId?.sector   ?? '';
                            const offset   = stop.timeOffset;

                            return (
                                <motion.div
                                    key={index}
                                    initial={{ opacity: 0, x: -12 }}
                                    animate={{ opacity: 1, x: 0 }}
                                    transition={{ delay: index * 0.04, duration: 0.3 }}
                                    className="flex gap-4 relative"
                                >
                                    {/* Timeline spine */}
                                    <div className="flex flex-col items-center shrink-0 w-6">
                                        {/* Dot */}
                                        <div className={cn(
                                            'w-6 h-6 rounded-full border-2 flex items-center justify-center shrink-0 z-10',
                                            colors.dot
                                        )}>
                                            {state === 'completed' && (
                                                <CheckCircle2 size={14} className="text-white" strokeWidth={3} />
                                            )}
                                            {state === 'current' && (
                                                <div className="w-2 h-2 bg-white rounded-full" />
                                            )}
                                            {state === 'upcoming' && (
                                                <Circle size={10} className="text-muted-foreground/50" />
                                            )}
                                        </div>
                                        {/* Connector line */}
                                        {!isLast && (
                                            <div className={cn('w-0.5 flex-1 my-1 min-h-[32px]', colors.line)} />
                                        )}
                                    </div>

                                    {/* Stop card */}
                                    <div className={cn(
                                        'flex-1 mb-3 p-4 rounded-[1.5rem] border transition-all',
                                        colors.card,
                                        state === 'current' && 'ring-2 ring-driver-primary/20'
                                    )}>
                                        <div className="flex items-start justify-between gap-2">
                                            <div className="flex-1 min-w-0">
                                                <p className={cn(
                                                    'text-[8px] font-black uppercase tracking-widest mb-0.5',
                                                    colors.text
                                                )}>
                                                    {colors.label}
                                                </p>
                                                <h4 className="text-sm font-black tracking-tight leading-snug truncate">
                                                    {stopName}
                                                </h4>
                                                {sector && (
                                                    <p className="text-[10px] text-muted-foreground font-bold mt-0.5">
                                                        {sector}
                                                    </p>
                                                )}
                                            </div>
                                            {offset != null && (
                                                <div className="flex items-center gap-1 shrink-0">
                                                    <Clock size={11} className="text-muted-foreground" />
                                                    <span className="text-[10px] font-black text-muted-foreground">
                                                        +{offset}m
                                                    </span>
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                </motion.div>
                            );
                        })}
                    </div>
                </div>

                {/* ── Completed state ───────────────────────────────────── */}
                <AnimatePresence>
                    {currentStop === totalStops - 1 && totalStops > 0 && (
                        <motion.div
                            initial={{ opacity: 0, y: 16 }}
                            animate={{ opacity: 1, y: 0 }}
                            className="mt-4 p-6 bg-emerald-500/10 border border-emerald-500/20 rounded-[2rem] flex items-center gap-4"
                        >
                            <div className="w-12 h-12 bg-emerald-500 rounded-2xl flex items-center justify-center text-white shrink-0 shadow-lg shadow-emerald-500/20">
                                <CheckCircle2 size={24} strokeWidth={3} />
                            </div>
                            <div>
                                <p className="text-xs font-black text-emerald-600 tracking-tight">
                                    Route Completed!
                                </p>
                                <p className="text-[9px] font-bold text-emerald-600/60 uppercase tracking-widest">
                                    All {totalStops} stops covered
                                </p>
                            </div>
                        </motion.div>
                    )}
                </AnimatePresence>

            </div>
            <BottomNavigation />
        </div>
    );
};

export default RouteScreen;