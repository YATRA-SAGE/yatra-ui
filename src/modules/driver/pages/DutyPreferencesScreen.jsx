import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { ArrowLeft, Settings, Clock, MapPin, Bell, AlertCircle } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { scheduleApi } from '../../../lib/api';
import { cn } from '../lib/utils';

const DutyPreferencesScreen = () => {
    const navigate = useNavigate();
    const [schedules, setSchedules] = useState([]);
    const [isLoading, setIsLoading] = useState(true);

    // ✅ FIX: real API call — driver's all assigned schedules
    useEffect(() => {
        scheduleApi.getMyAll()
            .then(res => setSchedules(res.data.schedules ?? []))
            .catch(() => setSchedules([]))
            .finally(() => setIsLoading(false));
    }, []);

    const today = new Date().toLocaleDateString('en-US', { weekday: 'long' });

    return (
        <div className="min-h-screen bg-background p-5 pt-12 pb-16">

            {/* Header */}
            <div className="flex items-center gap-4 mb-10">
                <button
                    onClick={() => navigate(-1)}
                    className="w-12 h-12 rounded-2xl bg-muted/50 flex items-center justify-center active:scale-95 transition-all"
                >
                    <ArrowLeft size={20} />
                </button>
                <h1 className="text-2xl font-black tracking-tighter">Duty Preferences</h1>
            </div>

            {/* Hero card */}
            <div className="bg-driver-primary p-8 rounded-[2.5rem] text-driver-primary-foreground shadow-2xl mb-10 relative overflow-hidden">
                <div className="absolute top-0 right-0 p-8 opacity-10" aria-hidden>
                    <Settings size={100} />
                </div>
                <div className="relative z-10">
                    <h2 className="text-lg font-black tracking-tight mb-1">Work Configuration</h2>
                    <p className="text-xs font-bold opacity-70 uppercase tracking-widest">
                        Your assigned shift schedule
                    </p>
                </div>
            </div>

            {/* Schedule list */}
            <div className="space-y-4">
                {isLoading ? (
                    [...Array(3)].map((_, i) => (
                        <div key={i} className="h-28 bg-muted/40 rounded-[2rem] animate-pulse" />
                    ))
                ) : schedules.length === 0 ? (
                    <div className="flex flex-col items-center gap-3 py-16 text-center">
                        <div className="w-14 h-14 bg-muted rounded-3xl flex items-center justify-center">
                            <AlertCircle size={28} className="text-muted-foreground" />
                        </div>
                        <p className="font-black text-base">No Duties Assigned</p>
                        <p className="text-sm text-muted-foreground max-w-[220px]">
                            Contact your depot manager to get schedules assigned.
                        </p>
                    </div>
                ) : (
                    schedules.map((sch, i) => {
                        const isToday = sch.days === today || sch.days === 'Today';
                        return (
                            <motion.div
                                key={sch._id}
                                initial={{ opacity: 0, y: 10 }}
                                animate={{ opacity: 1, y: 0 }}
                                transition={{ delay: i * 0.07 }}
                                className={cn(
                                    'bg-card border rounded-[2rem] p-6 shadow-sm transition-all',
                                    isToday
                                        ? 'border-driver-primary/40 ring-2 ring-driver-primary/10'
                                        : 'border-border'
                                )}
                            >
                                {/* Top row */}
                                <div className="flex items-center justify-between mb-4">
                                    <div className="flex items-center gap-2 flex-wrap">
                                        {isToday && (
                                            <span className="px-2 py-0.5 bg-driver-primary text-white text-[8px] font-black uppercase tracking-widest rounded-full">
                                                Today
                                            </span>
                                        )}
                                        <span className={cn(
                                            'text-[9px] font-black uppercase tracking-widest px-2 py-0.5 rounded-full',
                                            sch.status === 'Running'   && 'bg-emerald-500/10 text-emerald-600',
                                            sch.status === 'Scheduled' && 'bg-blue-500/10 text-blue-600',
                                            sch.status === 'Completed' && 'bg-muted text-muted-foreground',
                                            sch.status === 'Delayed'   && 'bg-amber-500/10 text-amber-600',
                                        )}>
                                            {sch.status ?? 'Scheduled'}
                                        </span>
                                    </div>
                                    <span className="text-[9px] font-black text-muted-foreground uppercase tracking-widest">
                                        {sch.days}
                                    </span>
                                </div>

                                {/* Details */}
                                <div className="space-y-2.5">
                                    <div className="flex items-center gap-3">
                                        <Clock size={14} className="text-muted-foreground shrink-0" />
                                        <span className="text-sm font-black">
                                            {sch.startTime ?? '--'} — {sch.endTime ?? '--'}
                                        </span>
                                    </div>
                                    {sch.routeId?.name && (
                                        <div className="flex items-center gap-3">
                                            <MapPin size={14} className="text-muted-foreground shrink-0" />
                                            <span className="text-sm font-bold">{sch.routeId.name}</span>
                                        </div>
                                    )}
                                    {sch.frequency && (
                                        <div className="flex items-center gap-3">
                                            <Bell size={14} className="text-muted-foreground shrink-0" />
                                            <span className="text-sm font-bold">
                                                Every {sch.frequency} min
                                            </span>
                                        </div>
                                    )}
                                </div>
                            </motion.div>
                        );
                    })
                )}
            </div>

            {/* Info note */}
            <div className="mt-10 p-6 bg-amber-500/10 border border-amber-500/20 rounded-[2.5rem] flex items-start gap-4">
                <div className="w-10 h-10 bg-amber-500 rounded-xl flex items-center justify-center text-white shadow-lg shadow-amber-500/20 shrink-0">
                    <Clock size={20} />
                </div>
                <div>
                    <h4 className="font-black text-sm tracking-tight text-amber-600 mb-1">Request Changes</h4>
                    <p className="text-[10px] font-bold text-amber-700/60 leading-relaxed uppercase tracking-widest">
                        Submit shift change requests 48 hours in advance through the depot portal.
                    </p>
                </div>
            </div>
        </div>
    );
};

export default DutyPreferencesScreen;