import React, { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
    Bell, Info, Clock, CheckCircle2,
    ShieldAlert, Zap, AlertTriangle,
} from 'lucide-react';
import { cn } from '../lib/utils';                       // ✅ FIX: top of file
import BottomNavigation from '../components/BottomNavigation';
import { useSocket } from '../../../contexts/SocketContext';
import { alertApi } from '../../../lib/api';
import toast from 'react-hot-toast';

// ── Helpers ───────────────────────────────────────────────────────────────
const getTimeAgo = (date) => {
    const s = Math.floor((Date.now() - new Date(date)) / 1000);
    if (s < 60)  return `${s}s`;
    const m = Math.floor(s / 60);
    if (m < 60)  return `${m}m`;
    return `${Math.floor(m / 60)}h`;
};

const alertConfig = {
    sos_driver:    { icon: ShieldAlert,   color: 'bg-red-500',    label: 'SOS' },
    sos_passenger: { icon: ShieldAlert,   color: 'bg-red-500',    label: 'Passenger SOS' },
    deviation:     { icon: Zap,           color: 'bg-amber-500',  label: 'Deviation' },
    unusual_stop:  { icon: AlertTriangle, color: 'bg-orange-500', label: 'Unusual Stop' },
    info:          { icon: Info,          color: 'bg-blue-500',   label: 'Info' },
};

const getConfig = (type) => alertConfig[type] ?? alertConfig.info;

// ─────────────────────────────────────────────────────────────────────────
const NotificationsScreen = () => {
    const [alerts,    setAlerts]    = useState([]);
    const [isLoading, setIsLoading] = useState(true);
    const socket = useSocket();

    const fetchAlerts = useCallback(async () => {
        try {
            const res = await alertApi.getAll();
            setAlerts(res.data.alerts ?? []);
        } catch {
            // silently fail — socket keeps it live
        } finally {
            setIsLoading(false);
        }
    }, []);

    useEffect(() => { fetchAlerts(); }, [fetchAlerts]);

    // ✅ FIX: named handlers so socket.off() removes the correct listener
    useEffect(() => {
        if (!socket) return;

        const onNewAlert = (newAlert) => {
            setAlerts(prev => [newAlert, ...prev]);
            if (newAlert.severity === 'critical') {
                toast.error(`DISPATCH: ${newAlert.message}`, {
                    duration: 8000,
                    style: {
                        borderRadius: '24px',
                        background:   '#1E3A8A',
                        color:        '#fff',
                        fontWeight:   '900',
                        fontSize:     '11px',
                        padding:      '16px',
                        textTransform:'uppercase',
                    },
                });
                new Audio('/dispatch-alert.mp3').play().catch(() => {});
            }
        };

        const onResolved = (resolved) => {
            setAlerts(prev =>
                prev.map(a => a._id === resolved._id ? { ...a, status: 'resolved' } : a)
            );
        };

        socket.on('new_alert',      onNewAlert);
        socket.on('alert_resolved', onResolved);

        // ✅ FIX: pass same handler reference to .off()
        return () => {
            socket.off('new_alert',      onNewAlert);
            socket.off('alert_resolved', onResolved);
        };
    }, [socket]);

    return (
        <div className="min-h-screen bg-background p-5 pb-32">

            {/* Header */}
            <div className="flex items-center justify-between mb-8 pt-2">
                <div>
                    <h1 className="text-3xl font-black tracking-tighter">Dispatch Alerts</h1>
                    <p className="text-[10px] font-black text-muted-foreground uppercase tracking-widest mt-1">
                        Real-time route &amp; safety updates
                    </p>
                </div>
                <button
                    onClick={fetchAlerts}
                    className="text-[10px] font-bold text-driver-primary uppercase tracking-widest bg-driver-primary/10 px-4 py-2 rounded-xl active:scale-95 transition-transform border border-driver-primary/20"
                >
                    Sync Feed
                </button>
            </div>

            {/* List */}
            <div className="space-y-4">
                <AnimatePresence mode="popLayout">
                    {isLoading ? (
                        [...Array(3)].map((_, i) => (
                            <div key={i} className="h-24 bg-muted/40 rounded-[2.5rem] animate-pulse" />
                        ))
                    ) : alerts.length === 0 ? (
                        <div className="py-20 text-center flex flex-col items-center opacity-40">
                            <CheckCircle2 size={40} className="text-emerald-500 mb-4" />
                            <h4 className="text-xs font-black uppercase tracking-widest text-muted-foreground">
                                Clear Sky Protocol
                            </h4>
                            <p className="text-[10px] font-bold text-muted-foreground/60 mt-1 uppercase text-center max-w-[200px]">
                                No active route disruptions or emergencies reported
                            </p>
                        </div>
                    ) : (
                        alerts.map((alert, i) => {
                            const cfg        = getConfig(alert.type);
                            const Icon       = cfg.icon;
                            const isResolved = alert.status === 'resolved';

                            return (
                                <motion.div
                                    key={alert._id ?? i}
                                    layout
                                    initial={{ opacity: 0, scale: 0.9, y: 10 }}
                                    animate={{ opacity: 1, scale: 1,   y: 0  }}
                                    exit={{   opacity: 0, scale: 0.8         }}
                                    className={cn(
                                        'p-5 rounded-[2.5rem] border-2 transition-all relative overflow-hidden',
                                        !isResolved
                                            ? 'bg-card border-driver-primary/20 shadow-lg'
                                            : 'bg-muted/30 border-transparent opacity-70 grayscale'
                                    )}
                                >
                                    {/* Live dot */}
                                    {!isResolved && (
                                        <div className="absolute top-4 right-4">
                                            <div className="w-2 h-2 rounded-full bg-red-500 shadow-lg shadow-red-500/50 animate-pulse" />
                                        </div>
                                    )}

                                    <div className="flex gap-4">
                                        <div className={cn(
                                            'w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 text-white shadow-lg',
                                            cfg.color
                                        )}>
                                            <Icon size={24} />
                                        </div>

                                        <div className="flex-1 min-w-0">
                                            <div className="flex justify-between items-start mb-1">
                                                <h3 className="text-sm font-black tracking-tight uppercase leading-none truncate pr-4">
                                                    {cfg.label}
                                                </h3>
                                                <div className="flex items-center gap-1 text-[8px] font-bold text-muted-foreground uppercase shrink-0">
                                                    <Clock size={10} />
                                                    {getTimeAgo(alert.createdAt)} ago
                                                </div>
                                            </div>
                                            <p className="text-xs font-bold text-muted-foreground leading-relaxed pr-2">
                                                {alert.message}
                                            </p>
                                            <div className="mt-3 flex items-center justify-between">
                                                <span className="text-[8px] font-black uppercase text-muted-foreground/60 px-3 py-1 bg-black/5 rounded-full">
                                                    Bus {alert.busId?.busNumber ?? 'N/A'}
                                                </span>
                                                {isResolved && (
                                                    <span className="text-[8px] font-black uppercase text-emerald-600 tracking-widest">
                                                        Resolved ✓
                                                    </span>
                                                )}
                                            </div>
                                        </div>
                                    </div>
                                </motion.div>
                            );
                        })
                    )}
                </AnimatePresence>
            </div>

            <BottomNavigation />
        </div>
    );
};

export default NotificationsScreen;