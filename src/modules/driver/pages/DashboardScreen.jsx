import React, { useState, useEffect, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
    MapPin, Clock, Users, Play, Pause, Square,
    AlertCircle, Bell, ChevronRight, Shield,
    ShieldAlert, ShieldCheck, Navigation,
} from 'lucide-react';
import { useDriver } from '../contexts/DriverContext';
import { useNavigate } from 'react-router-dom';
import BottomNavigation from '../components/BottomNavigation';
import { cn } from '../lib/utils';
import { trackingApi, alertApi, busApi } from '../../../lib/api';
import toast from 'react-hot-toast';

// ── Helpers ───────────────────────────────────────────────────────────────
const getCurrentPosition = () =>
    new Promise((resolve, reject) =>
        navigator.geolocation.getCurrentPosition(resolve, reject, {
            enableHighAccuracy: true,
            timeout: 8000,
        })
    );

const DashboardScreen = () => {
    const {
        driver,
        schedule,
        fetchSchedule,
        startTrip:  contextStartTrip,
        pauseTrip:  contextPauseTrip,
        endTrip:    contextEndTrip,
    } = useDriver();

    const navigate       = useNavigate();
    const [bus,          setBus]       = useState(null);
    const [isLoading,    setIsLoading] = useState(true);
    const [lastAlert,    setLastAlert] = useState(null);
    const [speed,        setSpeed]     = useState(0);
    const gpsIntervalRef = useRef(null);

    // ─────────────────────────────────────────────────────────────────────
    // FETCH BUS + SCHEDULE on mount
    // ─────────────────────────────────────────────────────────────────────
    const fetchBus = useCallback(async () => {
        if (!driver?.busID) { setIsLoading(false); return; }
        try {
            const res = await busApi.getOne(driver.busID);
            // ✅ FIX 2: backend returns { bus } — use bus.busNumber not bus.number
            setBus(res.data.bus ?? res.data);
        } catch (err) {
            console.error('fetchBus failed:', err.message);
            toast.error('Could not load bus data');
        } finally {
            setIsLoading(false);
        }
    }, [driver?.busID]);

    useEffect(() => {
        fetchBus();
        fetchSchedule(); // ✅ FIX 3: load today's schedule into context
    }, [fetchBus, fetchSchedule]);

    // ─────────────────────────────────────────────────────────────────────
    // GPS UPDATE LOOP — only when trip is running
    // ✅ FIX 5: uses real geolocation, not hardcoded Delhi coords
    // ─────────────────────────────────────────────────────────────────────
    useEffect(() => {
        const isRunning = bus?.tripStatus === 'Started';

        if (isRunning && !gpsIntervalRef.current) {
            gpsIntervalRef.current = setInterval(async () => {
                try {
                    const pos = await getCurrentPosition();
                    const { latitude, longitude, speed: gpsSpeed } = pos.coords;
                    setSpeed(Math.round(gpsSpeed ?? 0));

                    await trackingApi.updateGps({
                        busId:    bus._id,
                        deviceId: bus.deviceID,
                        latitude,
                        longitude,
                        speed:   Math.round(gpsSpeed ?? 0),
                        heading: pos.coords.heading ?? 0,
                    });
                } catch {
                    // Geolocation can fail silently — don't spam errors
                }
            }, 5000);
        }

        // Clear interval when trip stops
        if (!isRunning && gpsIntervalRef.current) {
            clearInterval(gpsIntervalRef.current);
            gpsIntervalRef.current = null;
            setSpeed(0);
        }

        return () => {
            if (gpsIntervalRef.current) {
                clearInterval(gpsIntervalRef.current);
                gpsIntervalRef.current = null;
            }
        };
    }, [bus?._id, bus?.tripStatus, bus?.deviceID]);

    // ─────────────────────────────────────────────────────────────────────
    // TRIP CONTROLS
    // ✅ FIX 1: use PATCH endpoints, not full PUT
    // ─────────────────────────────────────────────────────────────────────
    const startTrip = async () => {
        if (!bus?._id) return;
        try {
            await busApi.setTripStatus(bus._id, 'Started');
            await contextStartTrip();
            setBus(b => ({ ...b, tripStatus: 'Started', status: 'Active' }));
            toast.success('Trip started — GPS tracking active');
        } catch {
            toast.error('Failed to start trip');
        }
    };

    const pauseTrip = async () => {
        if (!bus?._id) return;
        try {
            await busApi.setTripStatus(bus._id, 'Paused');
            await contextPauseTrip();
            setBus(b => ({ ...b, tripStatus: 'Paused' }));
            toast('Trip paused', { icon: '⏸️' });
        } catch {
            toast.error('Failed to pause trip');
        }
    };

    const endTrip = async () => {
        if (!bus?._id) return;
        try {
            await busApi.setTripStatus(bus._id, 'Ended');
            await contextEndTrip();
            setBus(b => ({ ...b, tripStatus: 'Ended', status: 'Inactive' }));
            toast.success('Trip completed ✓');
        } catch {
            toast.error('Failed to end trip');
        }
    };

    // ─────────────────────────────────────────────────────────────────────
    // ALERTS
    // ─────────────────────────────────────────────────────────────────────
    const handleAlert = async (type, message) => {
        const typeMap = { sos: 'sos_driver', delay: 'deviation', breakdown: 'unusual_stop' };
        try {
            let latitude = 0, longitude = 0;
            try {
                const pos = await getCurrentPosition();
                latitude  = pos.coords.latitude;
                longitude = pos.coords.longitude;
            } catch { /* use 0,0 if geolocation denied */ }

            await alertApi.triggerSOS({
                busId: bus?._id,
                type:  typeMap[type] ?? 'sos_driver',
                message,
                coordinates: { latitude, longitude },
            });

            setLastAlert(message);
            setTimeout(() => setLastAlert(null), 4000);
            toast.success('Alert broadcasted to all passengers');
        } catch {
            toast.error('Failed to send alert');
        }
    };

    // ─────────────────────────────────────────────────────────────────────
    // DERIVED STATE
    // ─────────────────────────────────────────────────────────────────────
    const tripStatus = bus?.tripStatus ?? 'Idle';
    const isRunning  = tripStatus === 'Started';
    const isPaused   = tripStatus === 'Paused';

    // ✅ FIX 3: real schedule shift label
    const shiftLabel = schedule
        ? `${schedule.days ?? 'Today'} • ${schedule.startTime ?? '--'} - ${schedule.endTime ?? '--'}`
        : 'No schedule for today';

    const stats = [
        {
            label: 'Schedule',
            value: schedule?.status ?? 'Idle',
            icon:  Clock,
            color: 'text-blue-500',
        },
        {
            label: 'Passengers',
            value: '–',           // Real value needs a separate endpoint
            icon:  Users,
            color: 'text-emerald-500',
        },
        {
            label: 'Speed',
            value: isRunning ? `${speed} km/h` : '0 km/h',
            icon:  Navigation,
            color: 'text-orange-500',
        },
    ];

    // ─────────────────────────────────────────────────────────────────────
    // RENDER
    // ─────────────────────────────────────────────────────────────────────
    return (
        <div className="min-h-screen bg-background max-w-md mx-auto relative">
            <div className="p-5 pb-32">

                {/* ── Header ────────────────────────────────────────────── */}
                <div className="flex items-center justify-between mb-8 pt-2">
                    <div>
                        <h2 className="text-[10px] font-black text-muted-foreground uppercase tracking-[0.2em] mb-1">
                            Active Duty
                        </h2>
                        <h1 className="text-2xl font-black tracking-tighter">
                            Hi, {driver?.name?.split(' ')[0] ?? 'Driver'}
                        </h1>
                    </div>
                    <button
                        onClick={() => navigate('/driver/notifications')}
                        className="w-12 h-12 rounded-2xl bg-muted/50 border border-border flex items-center justify-center relative active:scale-90 transition-transform"
                        aria-label="Notifications"
                    >
                        <Bell size={20} />
                        <div className="absolute top-3 right-3 w-2.5 h-2.5 bg-red-500 border-2 border-background rounded-full" />
                    </button>
                </div>

                {/* ── Bus Card ──────────────────────────────────────────── */}
                <motion.div
                    initial={{ y: 20, opacity: 0 }}
                    animate={{ y: 0,  opacity: 1 }}
                    className="bg-driver-primary text-driver-primary-foreground p-6 rounded-[2.5rem] shadow-2xl mb-8 relative overflow-hidden"
                >
                    {/* Watermark bus icon */}
                    <div className="absolute top-0 right-0 p-8 opacity-10" aria-hidden>
                        <svg width="120" height="120" viewBox="0 0 24 24" fill="none"
                            stroke="currentColor" strokeWidth="2">
                            <path d="M19 17h2c.6 0 1-.4 1-1v-3c0-.9-.7-1.7-1.5-1.9C18.7 10.6 16 10 16 10s-1.3-1.4-2.2-2.3c-.5-.4-1.1-.7-1.8-.7H5c-1.1 0-2 .9-2 2v7h2" />
                            <circle cx="7"  cy="17" r="2" />
                            <circle cx="17" cy="17" r="2" />
                        </svg>
                    </div>

                    <div className="relative z-10">
                        <div className="flex items-center gap-2 mb-4">
                            {/* ✅ FIX 2: bus.busNumber not bus.number */}
                            <span className="px-3 py-1 bg-white/20 backdrop-blur-md rounded-full text-[10px] font-black uppercase tracking-widest">
                                Bus {isLoading ? '…' : (bus?.busNumber ?? '—')}
                            </span>
                            <div className={cn(
                                'flex items-center gap-1 px-3 py-1 backdrop-blur-md rounded-full text-[10px] font-black uppercase tracking-widest',
                                bus?.status === 'Active'
                                    ? 'bg-emerald-500/30'
                                    : 'bg-white/10'
                            )}>
                                <div className={cn(
                                    'w-1.5 h-1.5 rounded-full',
                                    bus?.status === 'Active' ? 'bg-emerald-400 animate-pulse' : 'bg-white/50'
                                )} />
                                {bus?.status ?? 'Offline'}
                            </div>
                        </div>

                        <h2 className="text-3xl font-black tracking-tighter mb-1">
                            {bus?.routeID?.name ?? driver?.routeName ?? 'Assigned Route'}
                        </h2>

                        {/* ✅ FIX 3: real schedule shift label */}
                        <p className="text-blue-100/60 text-sm font-bold uppercase tracking-wider">
                            {shiftLabel}
                        </p>
                    </div>
                </motion.div>

                {/* ── Stats Grid ────────────────────────────────────────── */}
                <div className="grid grid-cols-3 gap-3 mb-6">
                    {stats.map((stat, i) => (
                        <div key={i} className="bg-card border border-border p-4 rounded-3xl shadow-sm">
                            <stat.icon size={18} className={`${stat.color} mb-3`} />
                            <p className="text-[8px] font-bold text-muted-foreground uppercase tracking-widest mb-1">
                                {stat.label}
                            </p>
                            <p className="text-sm font-black tracking-tight">{stat.value}</p>
                        </div>
                    ))}
                </div>

                {/* ── Route Integrity ───────────────────────────────────── */}
                {/* ✅ FIX 4: based on real tripStatus, not undefined .progress */}
                <div className={cn(
                    'mb-10 p-5 rounded-[2.5rem] border-2 flex items-center gap-4 shadow-lg transition-all',
                    tripStatus === 'Paused'
                        ? 'bg-amber-50 border-amber-200 text-amber-600 dark:bg-amber-950/30 dark:border-amber-800 dark:text-amber-400'
                        : 'bg-emerald-50 border-emerald-200 text-emerald-600 dark:bg-emerald-950/30 dark:border-emerald-800 dark:text-emerald-400'
                )}>
                    <div className={cn(
                        'w-12 h-12 rounded-2xl flex items-center justify-center shrink-0',
                        tripStatus === 'Paused' ? 'bg-amber-100 dark:bg-amber-900/40' : 'bg-emerald-100 dark:bg-emerald-900/40'
                    )}>
                        {tripStatus === 'Paused' ? <ShieldAlert size={24} /> : <ShieldCheck size={24} />}
                    </div>
                    <div>
                        <p className="text-[10px] font-black uppercase tracking-widest opacity-70">
                            Trip Status
                        </p>
                        <h4 className="text-sm font-black tracking-tight uppercase">
                            {tripStatus === 'Started' && 'Running — On Route'}
                            {tripStatus === 'Paused'  && 'Trip Paused'}
                            {tripStatus === 'Ended'   && 'Trip Completed'}
                            {tripStatus === 'Idle'    && 'Awaiting Start'}
                        </h4>
                    </div>
                </div>

                {/* ── Trip Controls ─────────────────────────────────────── */}
                <div className="space-y-4">
                    <h3 className="text-[10px] font-black uppercase tracking-[0.2em] text-muted-foreground px-1">
                        Trip Management
                    </h3>

                    {!isRunning && !isPaused ? (
                        <motion.button
                            whileTap={{ scale: 0.98 }}
                            onClick={startTrip}
                            disabled={isLoading || tripStatus === 'Ended'}
                            className="w-full h-20 bg-driver-primary text-driver-primary-foreground rounded-[2rem] shadow-xl flex items-center justify-between px-8 group overflow-hidden relative disabled:opacity-50"
                        >
                            <div className="absolute inset-0 bg-white/10 translate-x-[-100%] group-hover:translate-x-0 transition-transform duration-500" />
                            <span className="text-xl font-black tracking-tighter z-10">
                                {tripStatus === 'Ended' ? 'TRIP COMPLETED' : 'START NEW TRIP'}
                            </span>
                            <div className="w-10 h-10 bg-white/20 rounded-full flex items-center justify-center z-10">
                                <Play size={20} fill="white" />
                            </div>
                        </motion.button>
                    ) : (
                        <div className="grid grid-cols-2 gap-4">
                            <motion.button
                                whileTap={{ scale: 0.95 }}
                                onClick={isRunning ? pauseTrip : startTrip}
                                className={cn(
                                    'h-20 rounded-[2rem] shadow-lg flex items-center justify-center gap-3 font-black text-lg tracking-tighter border-2',
                                    isRunning
                                        ? 'bg-amber-500 text-white border-amber-400'
                                        : 'bg-emerald-500 text-white border-emerald-400'
                                )}
                            >
                                {isRunning
                                    ? <><Pause size={24} fill="white" /> PAUSE</>
                                    : <><Play  size={24} fill="white" /> RESUME</>
                                }
                            </motion.button>

                            <motion.button
                                whileTap={{ scale: 0.95 }}
                                onClick={endTrip}
                                className="h-20 bg-red-500 text-white rounded-[2rem] shadow-lg flex items-center justify-center gap-3 font-black text-lg tracking-tighter border-2 border-red-400"
                            >
                                <Square size={20} fill="white" /> END
                            </motion.button>
                        </div>
                    )}
                </div>

                {/* ── Quick Updates ─────────────────────────────────────── */}
                <div className="mt-10 space-y-4">
                    <div className="flex items-center justify-between px-1">
                        <h3 className="text-[10px] font-black uppercase tracking-[0.2em] text-muted-foreground">
                            Quick Updates
                        </h3>
                        <ChevronRight size={14} className="text-muted-foreground" />
                    </div>

                    <div className="space-y-3">
                        <motion.button
                            whileTap={{ scale: 0.95 }}
                            onClick={() => handleAlert('delay', 'Heavy traffic — expect +10 min delay')}
                            className="w-full h-16 bg-card border border-border rounded-2xl flex items-center gap-4 px-6 hover:bg-muted/50 transition-all active:scale-95"
                        >
                            <div className="w-10 h-10 bg-amber-500/10 text-amber-500 rounded-xl flex items-center justify-center">
                                <Clock size={20} />
                            </div>
                            <span className="font-bold text-sm tracking-tight">Report Delay</span>
                        </motion.button>

                        <motion.button
                            whileTap={{ scale: 0.95 }}
                            onClick={() => handleAlert('breakdown', 'Engine issue — stopping vehicle')}
                            className="w-full h-16 bg-card border border-border rounded-2xl flex items-center gap-4 px-6 hover:bg-muted/50 transition-all active:scale-95"
                        >
                            <div className="w-10 h-10 bg-red-500/10 text-red-500 rounded-xl flex items-center justify-center">
                                <AlertCircle size={20} />
                            </div>
                            <span className="font-bold text-sm tracking-tight">Mechanical Issue</span>
                        </motion.button>
                    </div>
                </div>

                {/* ── SOS / Emergency ───────────────────────────────────── */}
                <div className="mt-12">
                    <h3 className="text-[10px] font-black uppercase tracking-[0.2em] text-red-500 px-1 mb-4 flex items-center gap-2">
                        <Shield size={14} /> Panic Protocol
                    </h3>
                    <motion.button
                        whileTap={{ scale: 0.95 }}
                        onClick={() => handleAlert('sos', 'SOS: Emergency signal broadcasted to local authorities')}
                        className="w-full h-24 bg-red-600 text-white rounded-[2.5rem] shadow-[0_20px_50px_-12px_rgba(220,38,38,0.5)] flex items-center justify-between px-10 relative overflow-hidden group active:bg-red-700 transition-all border-b-4 border-red-800"
                    >
                        <div className="absolute inset-0 bg-white/10 animate-pulse" aria-hidden />
                        <div className="flex flex-col items-start z-10">
                            <span className="text-2xl font-black tracking-tighter">TRIGGER SOS</span>
                            <span className="text-[8px] font-black uppercase tracking-[0.3em] opacity-80">
                                Notify Police &amp; Hospital
                            </span>
                        </div>
                        <div className="w-14 h-14 bg-white/20 rounded-2xl flex items-center justify-center z-10 ring-4 ring-white/10">
                            <ShieldAlert size={32} strokeWidth={3} />
                        </div>
                    </motion.button>
                </div>

            </div>

            {/* ── Alert Toast ───────────────────────────────────────────── */}
            <AnimatePresence>
                {lastAlert && (
                    <motion.div
                        initial={{ y: 100, opacity: 0 }}
                        animate={{ y: 0,   opacity: 1 }}
                        exit={{   y: 100, opacity: 0 }}
                        className={cn(
                            'fixed bottom-24 left-1/2 -translate-x-1/2 w-[calc(100%-40px)] max-w-[360px] p-5 rounded-[2rem] shadow-2xl z-[60] flex items-center gap-4 border-2 border-white/20 backdrop-blur-xl',
                            lastAlert.startsWith('SOS')
                                ? 'bg-red-600 text-white border-red-400'
                                : 'bg-driver-primary text-white'
                        )}
                    >
                        <div className="w-10 h-10 rounded-2xl bg-white/20 flex items-center justify-center shrink-0">
                            {lastAlert.startsWith('SOS') ? <ShieldAlert size={20} /> : <Bell size={20} />}
                        </div>
                        <div className="flex-1">
                            <p className="text-[10px] font-black uppercase tracking-[0.2em] opacity-70">
                                {lastAlert.startsWith('SOS') ? 'EMERGENCY PROTOCOL ACTIVE' : 'Alert Broadcasted'}
                            </p>
                            <p className="text-sm font-black leading-tight tracking-tight">{lastAlert}</p>
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>

            <BottomNavigation />
        </div>
    );
};

export default DashboardScreen;