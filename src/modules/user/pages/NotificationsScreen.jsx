import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { 
    AlertTriangle, 
    CheckCircle2, 
    Bell, 
    Clock, 
    ShieldAlert, 
    MapPin, 
    Zap, 
    Settings2, 
    Eye, 
    EyeOff, 
    ShieldCheck, 
    Info 
} from 'lucide-react';
import { cn } from '../lib/utils';
import { alertApi } from '../../../lib/api';
import { useSocket } from '../../../contexts/SocketContext';

const getTimeAgo = (date) => {
    const seconds = Math.floor((new Date() - new Date(date)) / 1000);
    if (seconds < 60) return `${seconds}s`;
    const minutes = Math.floor(seconds / 60);
    if (minutes < 60) return `${minutes}m`;
    const hours = Math.floor(minutes / 60);
    return `${hours}h`;
};

const categories = ['All', 'sos_passenger', 'sos_driver', 'deviation', 'unusual_stop'];

const NotificationsScreen = () => {
    const navigate = useNavigate();
    const [activeCategory, setActiveCategory] = useState('All');
    const [showSettings, setShowSettings] = useState(false);
    const [notifications, setNotifications] = useState([]);
    const [isLoading, setIsLoading] = useState(true);
    const socket = useSocket();

    const fetchNotifications = async () => {
        try {
            const response = await alertApi.getAll();
            setNotifications(response.data.alerts || []);
        } catch (err) {
            console.error('Failed to fetch notifications', err);
        } finally {
            setIsLoading(false);
        }
    };

    useEffect(() => {
        fetchNotifications();
    }, []);

    useEffect(() => {
        if (!socket) return;

        socket.on('new_alert', (newAlert) => {
            setNotifications(prev => [newAlert, ...prev]);
        });

        socket.on('alert_resolved', (resolvedAlert) => {
            setNotifications(prev => prev.map(n => 
                n._id === resolvedAlert._id ? { ...n, status: 'resolved' } : n
            ));
        });

        return () => {
            socket.off('new_alert');
            socket.off('alert_resolved');
        };
    }, [socket]);

    const getIcon = (type) => {
        switch (type) {
            case 'sos_passenger':
            case 'sos_driver': return ShieldAlert;
            case 'deviation': return Zap;
            case 'unusual_stop': return AlertTriangle;
            default: return Bell;
        }
    };

    const getColor = (type) => {
        switch (type) {
            case 'sos_passenger':
            case 'sos_driver': return 'bg-red-500';
            case 'deviation': return 'bg-amber-500';
            case 'unusual_stop': return 'bg-orange-500';
            default: return 'bg-blue-500';
        }
    };

    const filteredNotifications = notifications.filter(n => 
        activeCategory === 'All' || n.type === activeCategory
    );

    return (
        <div className="flex flex-col min-h-screen bg-background pb-20">
            <div className="p-5 space-y-8">
                <div className="flex items-center justify-between pt-2">
                    <div>
                        <h1 className="text-3xl font-black tracking-tighter">Alert Center</h1>
                        <p className="text-[10px] font-black text-muted-foreground uppercase tracking-widest mt-1">Real-time network security logs</p>
                    </div>
                    <button 
                        onClick={() => setShowSettings(!showSettings)}
                        className="p-3 bg-muted rounded-2xl text-muted-foreground hover:text-foreground transition-colors shadow-sm"
                    >
                        <Settings2 size={24} />
                    </button>
                </div>

                {/* Category Picker */}
                <div className="flex gap-2 overflow-x-auto no-scrollbar pb-1">
                    {categories.map((cat) => (
                        <motion.button
                            key={cat}
                            whileTap={{ scale: 0.95 }}
                            onClick={() => setActiveCategory(cat)}
                            className={cn(
                                "px-5 py-2.5 rounded-2xl text-[10px] font-black uppercase tracking-widest transition-all whitespace-nowrap border-2",
                                activeCategory === cat
                                    ? "bg-foreground border-foreground text-background"
                                    : "bg-transparent border-border text-muted-foreground"
                            )}
                        >
                            {cat.replace('_', ' ')}
                        </motion.button>
                    ))}
                </div>

                <AnimatePresence>
                    {showSettings && (
                        <motion.div
                            initial={{ height: 0, opacity: 0 }}
                            animate={{ height: 'auto', opacity: 1 }}
                            exit={{ height: 0, opacity: 0 }}
                            className="overflow-hidden"
                        >
                            <div className="bg-muted/30 border border-border rounded-[2.5rem] p-6 space-y-6">
                                <div className="flex items-center justify-between">
                                    <h4 className="text-[10px] font-black uppercase tracking-[0.2em] text-muted-foreground">Alert Preferences</h4>
                                    <span className="text-[8px] font-black uppercase tracking-widest text-emerald-500 bg-emerald-500/10 px-2 py-1 rounded">System Active</span>
                                </div>
                                <div className="grid grid-cols-1 gap-4">
                                    {['SOS Signals', 'Pre-Arrival', 'Route Deviations', 'Unusual Stops'].map((pref, i) => (
                                        <div key={i} className="flex items-center justify-between p-4 bg-card rounded-2xl border border-border/50">
                                            <span className="text-xs font-bold">{pref}</span>
                                            <div className="w-10 h-6 bg-emerald-500 rounded-full relative p-1 flex items-center justify-end shadow-inner">
                                                <div className="w-4 h-4 bg-white rounded-full shadow-sm" />
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        </motion.div>
                    )}
                </AnimatePresence>

                <div className="space-y-4">
                    {isLoading ? (
                        <div className="py-20 text-center font-black text-muted-foreground uppercase text-[10px] tracking-widest">Bridging secure connection...</div>
                    ) : filteredNotifications.length === 0 ? (
                        <div className="py-20 text-center space-y-4 opacity-50">
                            <ShieldCheck size={48} className="mx-auto text-emerald-500" />
                            <p className="font-black text-[10px] uppercase tracking-widest">No active threats detected. All systems green.</p>
                        </div>
                    ) : (
                        filteredNotifications.map((notif, i) => {
                            const Icon = getIcon(notif.type);
                            const colorClass = getColor(notif.type);
                            const isResolved = notif.status === 'resolved';

                            return (
                                <motion.div
                                    key={notif._id}
                                    initial={{ opacity: 0, x: 20 }}
                                    animate={{ opacity: 1, x: 0 }}
                                    transition={{ delay: i * 0.05 }}
                                    className={cn(
                                        "p-6 rounded-[2.5rem] border transition-all relative overflow-hidden cursor-pointer",
                                        !isResolved ? "bg-card border-primary/20 shadow-xl" : "bg-muted/30 border-border opacity-70 grayscale"
                                    )}
                                >
                                    {!isResolved && (
                                        <div className="absolute top-0 right-0 w-10 h-10 flex items-center justify-center p-3">
                                            <div className="w-2 h-2 rounded-full bg-red-500 animate-pulse" />
                                        </div>
                                    )}

                                    <div className="flex gap-5">
                                        <div className={cn(
                                            "w-14 h-14 rounded-2xl flex items-center justify-center shrink-0 shadow-lg text-white",
                                            colorClass
                                        )}>
                                            <Icon size={28} />
                                        </div>

                                        <div className="flex-1">
                                            <div className="flex justify-between items-start mb-2">
                                                <h3 className="text-sm font-black tracking-tight leading-tight uppercase">
                                                    {notif.type.replace('_', ' ')}
                                                </h3>
                                                <span className="text-[8px] font-bold text-muted-foreground uppercase">
                                                    {getTimeAgo(notif.createdAt)} ago
                                                </span>
                                            </div>
                                            <p className="text-[11px] font-bold text-muted-foreground leading-relaxed">
                                                {notif.message}
                                            </p>
                                            <div className="flex items-center gap-2 mt-3">
                                                <Info size={10} className="text-muted-foreground" />
                                                <p className="text-[8px] font-black text-muted-foreground uppercase tracking-widest">
                                                    Source: Bus {notif.busId?.busNumber || 'N/A'} • Status: {notif.status}
                                                </p>
                                            </div>
                                        </div>
                                    </div>
                                </motion.div>
                            );
                        })
                    )}
                </div>

                <div className="text-center pt-8">
                    <button className="text-[10px] font-black text-muted-foreground uppercase tracking-widest flex items-center gap-2 mx-auto hover:text-foreground transition-all">
                        Encrypted Data Archive <Clock size={16} />
                    </button>
                </div>
            </div>
        </div>
    );
};

export default NotificationsScreen;
