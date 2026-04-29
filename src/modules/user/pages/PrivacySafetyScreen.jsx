import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import {
    ArrowLeft, Bell, Bus, MapPin, CreditCard,
    ShieldAlert, Megaphone, Loader2, CheckCircle2
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { cn } from '../lib/utils';
import { userApi } from '../../../lib/api';
import toast from 'react-hot-toast';

// Default prefs shape — mirrors your DB notificationPreferences field
const DEFAULT_PREFS = {
    busArrival:       true,
    routeDetour:      true,
    unusualStop:      true,
    sosAlerts:        true,
    feeReminders:     true,
    announcements:    true,
};

const prefConfig = [
    {
        key: 'busArrival',
        icon: Bus,
        label: 'Bus Arrival',
        description: 'Notify when bus is 5 min away from your stop',
        color: 'bg-blue-500/10 text-blue-500',
    },
    {
        key: 'routeDetour',
        icon: MapPin,
        label: 'Route Detour',
        description: 'Real-time deviation from scheduled route',
        color: 'bg-amber-500/10 text-amber-500',
    },
    {
        key: 'unusualStop',
        icon: ShieldAlert,
        label: 'Unusual Stop',
        description: 'Alerts for unauthorized or extended halts',
        color: 'bg-orange-500/10 text-orange-500',
    },
    {
        key: 'sosAlerts',
        icon: ShieldAlert,
        label: 'SOS Alerts',
        description: 'Emergency signals from your network',
        color: 'bg-red-500/10 text-red-500',
    },
    {
        key: 'feeReminders',
        icon: CreditCard,
        label: 'Fee Reminders',
        description: 'Payment due dates and status updates',
        color: 'bg-emerald-500/10 text-emerald-500',
    },
    {
        key: 'announcements',
        icon: Megaphone,
        label: 'Announcements',
        description: 'Route changes and admin notices',
        color: 'bg-purple-500/10 text-purple-500',
    },
];

const NotificationPreferencesScreen = () => {
    const navigate     = useNavigate();
    const [prefs,      setPrefs]      = useState(DEFAULT_PREFS);
    const [isLoading,  setIsLoading]  = useState(true);
    const [isSaving,   setIsSaving]   = useState(false);
    const [isDirty,    setIsDirty]    = useState(false);

    // Fetch saved prefs on mount
    useEffect(() => {
        const fetchPrefs = async () => {
            try {
                const res = await userApi.getNotifications();
                const data = res?.data?.notificationPreferences ?? res?.data;
                if (data) setPrefs({ ...DEFAULT_PREFS, ...data });
            } catch {
                // Silently fall back to defaults — non-critical
            } finally {
                setIsLoading(false);
            }
        };
        fetchPrefs();
    }, []);

    const toggle = (key) => {
        setPrefs(prev => ({ ...prev, [key]: !prev[key] }));
        setIsDirty(true);
    };

    const save = async () => {
        setIsSaving(true);
        try {
            await userApi.updateNotifications(prefs);
            setIsDirty(false);
            toast.success('Preferences saved');
        } catch {
            toast.error('Failed to save preferences');
        } finally {
            setIsSaving(false);
        }
    };

    const enabledCount = Object.values(prefs).filter(Boolean).length;

    return (
        <div className="flex flex-col min-h-screen bg-background pb-28">

            {/* Header */}
            <div className="bg-card border-b border-border p-5 pt-8 sticky top-0 z-20 shadow-sm">
                <div className="flex items-center gap-4">
                    <button
                        onClick={() => navigate(-1)}
                        className="p-2 -ml-2 text-muted-foreground hover:bg-muted rounded-xl transition-colors"
                    >
                        <ArrowLeft size={22} />
                    </button>
                    <div className="flex-1">
                        <h1 className="text-xl font-black tracking-tighter">Notifications</h1>
                        <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest">
                            {isLoading ? '...' : `${enabledCount} of ${prefConfig.length} enabled`}
                        </p>
                    </div>
                    {/* Save button — shows only when changes are pending */}
                    <AnimatePresence>
                        {isDirty && !isLoading && (
                            <motion.button
                                initial={{ opacity: 0, scale: 0.8 }}
                                animate={{ opacity: 1, scale: 1 }}
                                exit={{ opacity: 0, scale: 0.8 }}
                                onClick={save}
                                disabled={isSaving}
                                className="flex items-center gap-2 px-4 py-2 bg-primary text-primary-foreground rounded-xl text-[10px] font-black uppercase tracking-widest active:scale-95 transition-all disabled:opacity-70"
                            >
                                {isSaving
                                    ? <Loader2 size={13} className="animate-spin" />
                                    : <CheckCircle2 size={13} />
                                }
                                {isSaving ? 'Saving' : 'Save'}
                            </motion.button>
                        )}
                    </AnimatePresence>
                </div>
            </div>

            <div className="p-5 space-y-6">

                {/* Loading skeleton */}
                {isLoading && (
                    <div className="bg-card border border-border rounded-3xl overflow-hidden">
                        {[...Array(6)].map((_, i) => (
                            <div key={i} className="p-5 flex items-center gap-4 border-b border-border last:border-0">
                                <div className="w-11 h-11 rounded-2xl bg-muted/60 animate-pulse shrink-0" />
                                <div className="flex-1 space-y-2">
                                    <div className="h-4 bg-muted/60 rounded-lg w-28 animate-pulse" />
                                    <div className="h-3 bg-muted/40 rounded-lg w-44 animate-pulse" />
                                </div>
                                <div className="w-12 h-6 rounded-full bg-muted/60 animate-pulse shrink-0" />
                            </div>
                        ))}
                    </div>
                )}

                {!isLoading && (
                    <>
                        {/* Enable all / Disable all */}
                        <div className="flex gap-2">
                            <button
                                onClick={() => { setPrefs(Object.fromEntries(prefConfig.map(p => [p.key, true]))); setIsDirty(true); }}
                                className="flex-1 py-2.5 border-2 border-border rounded-xl text-[10px] font-black uppercase tracking-widest text-muted-foreground hover:border-primary hover:text-primary transition-all"
                            >
                                Enable All
                            </button>
                            <button
                                onClick={() => { setPrefs(Object.fromEntries(prefConfig.map(p => [p.key, false]))); setIsDirty(true); }}
                                className="flex-1 py-2.5 border-2 border-border rounded-xl text-[10px] font-black uppercase tracking-widest text-muted-foreground hover:border-destructive hover:text-destructive transition-all"
                            >
                                Disable All
                            </button>
                        </div>

                        {/* Toggle list */}
                        <div className="bg-card border border-border rounded-3xl overflow-hidden shadow-sm">
                            {prefConfig.map((pref, i) => (
                                <motion.div
                                    key={pref.key}
                                    initial={{ opacity: 0, y: 6 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    transition={{ delay: i * 0.04 }}
                                    className="flex items-center justify-between p-5 border-b border-border last:border-0 hover:bg-muted/20 transition-colors"
                                >
                                    <div className="flex items-center gap-4 flex-1 min-w-0">
                                        <div className={cn(
                                            'w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 transition-all',
                                            prefs[pref.key] ? pref.color : 'bg-muted text-muted-foreground/40'
                                        )}>
                                            <pref.icon size={20} />
                                        </div>
                                        <div className="min-w-0">
                                            <h4 className={cn(
                                                'text-sm font-black tracking-tight transition-colors',
                                                !prefs[pref.key] && 'text-muted-foreground'
                                            )}>
                                                {pref.label}
                                            </h4>
                                            <p className="text-[9px] font-bold text-muted-foreground uppercase tracking-widest mt-0.5 leading-snug">
                                                {pref.description}
                                            </p>
                                        </div>
                                    </div>

                                    {/* Toggle switch */}
                                    <button
                                        onClick={() => toggle(pref.key)}
                                        className={cn(
                                            'w-12 h-6 rounded-full p-1 transition-all duration-300 shadow-inner shrink-0 ml-3',
                                            prefs[pref.key] ? 'bg-primary' : 'bg-muted'
                                        )}
                                    >
                                        <motion.div
                                            animate={{ x: prefs[pref.key] ? 24 : 0 }}
                                            transition={{ type: 'spring', stiffness: 500, damping: 30 }}
                                            className="w-4 h-4 rounded-full bg-white shadow-xl"
                                        />
                                    </button>
                                </motion.div>
                            ))}
                        </div>

                        {/* Info note */}
                        <div className="p-5 bg-muted/20 rounded-3xl border border-dashed border-border flex items-start gap-3">
                            <Bell size={15} className="text-muted-foreground shrink-0 mt-0.5" />
                            <p className="text-[9px] font-black text-muted-foreground uppercase tracking-[0.1em] leading-relaxed">
                                Push notifications also depend on your device's system notification permission. Enable them in your phone settings if alerts aren't showing.
                            </p>
                        </div>
                    </>
                )}
            </div>
        </div>
    );
};

// Need this for AnimatePresence in header
import { AnimatePresence } from 'framer-motion';
export default NotificationPreferencesScreen;