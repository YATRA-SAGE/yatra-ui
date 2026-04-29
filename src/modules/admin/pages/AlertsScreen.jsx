import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
    AlertTriangle,
    AlertCircle,
    Info,
    MessageSquare,
    Bell,
    Search,
    Filter,
    CheckCircle2,
    MoreVertical,
    History,
    Megaphone,
    ArrowRight,
    Clock,
    User,
    ShieldAlert
} from 'lucide-react';
import { cn } from '../lib/utils';
import { alertApi } from '../../../lib/api';
import { useSocket } from '../../../contexts/SocketContext';
import toast from 'react-hot-toast';

const AlertsScreen = () => {
    const [alerts, setAlerts] = useState([]);
    const [isLoading, setIsLoading] = useState(true);
    const [activeTab, setActiveTab] = useState('All Alerts');
    const [searchQuery, setSearchQuery] = useState('');
    const socket = useSocket();

    const fetchAlerts = async () => {
        try {
            const response = await alertApi.getAll();
            setAlerts(response.data.alerts || []);
        } catch (err) {
            console.error('Failed to fetch alerts', err);
        } finally {
            setIsLoading(false);
        }
    };

    useEffect(() => {
        fetchAlerts();
    }, []);

    useEffect(() => {
        if (!socket) return;

        socket.on('new_alert', (newAlert) => {
            setAlerts(prev => [newAlert, ...prev]);
            toast.error(`CRITICAL: ${newAlert.message}`, {
                duration: 6000,
                icon: <AlertTriangle className="text-red-500" />,
                style: {
                    borderRadius: '20px',
                    background: '#1E3A8A',
                    color: '#fff',
                    fontWeight: 'black',
                    fontSize: '12px',
                    textTransform: 'uppercase'
                }
            });
            // Play notification sound
            const audio = new Audio('/alert-sound.mp3'); 
            audio.play().catch(e => console.log('Audio play blocked'));
        });

        socket.on('alert_resolved', (resolvedAlert) => {
            setAlerts(prev => prev.filter(a => a._id !== resolvedAlert._id));
        });

        return () => {
            socket.off('new_alert');
            socket.off('alert_resolved');
        };
    }, [socket]);

    const handleResolve = async (id) => {
        try {
            await alertApi.resolve(id);
            toast.success('Incident resolved and archived');
        } catch (err) {
            toast.error('Failed to resolve alert');
        }
    };

    const tabs = ['All Alerts', 'Emergency', 'System', 'Messages'];

    const filteredAlerts = alerts.filter(alert => {
        const matchesSearch = (alert.message || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
                            (alert.busId?.busNumber || '').toString().includes(searchQuery);
        
        if (activeTab === 'All Alerts') return matchesSearch;
        if (activeTab === 'Emergency') return matchesSearch && (alert.severity === 'critical' || alert.type.includes('sos'));
        if (activeTab === 'System') return matchesSearch && (alert.type === 'deviation' || alert.type === 'unusual_stop');
        if (activeTab === 'Messages') return matchesSearch && alert.type === 'message';
        return matchesSearch;
    });

    return (
        <div className="p-8 space-y-8 pb-12">
            {/* Header */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                    <h1 className="text-3xl font-black tracking-tighter text-foreground text-red-600 flex items-center gap-3">
                        <ShieldAlert size={32} /> Incident Control
                    </h1>
                    <p className="text-muted-foreground font-bold text-sm uppercase tracking-widest text-[10px]">Real-time emergency monitoring and dispatch</p>
                </div>
                <div className="flex items-center gap-3">
                    <button className="h-12 px-6 rounded-2xl bg-card border border-border flex items-center gap-2 text-xs font-black uppercase tracking-widest hover:bg-muted transition-all active:scale-95 shadow-sm">
                        <History size={18} /> Archive
                    </button>
                    <button className="h-12 px-6 rounded-2xl bg-red-600 text-white flex items-center gap-2 text-xs font-black uppercase tracking-widest hover:bg-red-700 transition-all shadow-xl shadow-red-600/20 active:scale-95">
                        <Megaphone size={18} /> Broadcast Alert
                    </button>
                </div>
            </div>

            {/* Quick Actions & Tabs */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
                <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-2">
                    {tabs.map(tab => (
                        <button
                            key={tab}
                            onClick={() => setActiveTab(tab)}
                            className={cn(
                                "px-6 py-3 rounded-2xl text-[10px] font-black uppercase tracking-widest transition-all whitespace-nowrap border-2",
                                activeTab === tab
                                    ? "bg-red-600 border-red-600 text-white shadow-lg shadow-red-600/20"
                                    : "bg-card border-transparent text-muted-foreground hover:border-border"
                            )}
                        >
                            {tab}
                        </button>
                    ))}
                </div>
                <div className="relative min-w-[300px]">
                    <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-muted-foreground" size={16} />
                    <input
                        type="text"
                        placeholder="Search incidents by message or bus ID..."
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        className="w-full h-12 bg-card border border-border rounded-2xl pl-12 pr-4 text-xs font-bold outline-none focus:border-red-600 transition-all shadow-sm"
                    />
                </div>
            </div>

            {/* Alert Cards Container */}
            <div className="grid grid-cols-1 lg:grid-cols-2 2xl:grid-cols-3 gap-6">
                <AnimatePresence mode="popLayout">
                    {filteredAlerts.map((alert, i) => (
                        <motion.div
                            key={alert._id}
                            layout
                            initial={{ opacity: 0, scale: 0.9, y: 20 }}
                            animate={{ opacity: 1, scale: 1, y: 0 }}
                            exit={{ opacity: 0, scale: 0.8, x: -100 }}
                            transition={{ type: 'spring', stiffness: 300, damping: 30 }}
                            className={cn(
                                "bg-card border-l-8 rounded-[2rem] p-8 shadow-sm hover:shadow-xl transition-all group relative overflow-hidden",
                                alert.severity === 'critical' ? "border-red-600" : "border-amber-500"
                            )}
                        >
                            {/* Status Icon Decoration */}
                            <div className="absolute top-0 right-0 p-8 opacity-5 group-hover:scale-110 transition-transform">
                                {alert.severity === 'critical' ? <AlertTriangle size={80} /> : <AlertCircle size={80} />}
                            </div>

                            <div className="relative z-10 flex flex-col h-full">
                                <div className="flex items-center justify-between mb-4">
                                    <div className={cn(
                                        "px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-widest",
                                        alert.severity === 'critical' ? "bg-red-500/10 text-red-600" : "bg-amber-500/10 text-amber-600"
                                    )}>
                                        {alert.type.replace('_', ' ') || 'Alert'}
                                    </div>
                                    <span className="text-[10px] font-black text-muted-foreground flex items-center gap-1.5 uppercase tracking-widest">
                                        <Clock size={14} /> {new Date(alert.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                    </span>
                                </div>

                                <h3 className="text-xl font-black tracking-tighter mb-2 group-hover:text-red-700 transition-colors uppercase leading-tight">
                                    {alert.message}
                                </h3>
                                
                                {alert.userId && (
                                    <div className="flex items-center gap-2 mb-4">
                                        <User size={12} className="text-[#1E3A8A]" />
                                        <span className="text-[9px] font-black uppercase tracking-widest text-[#1E3A8A]">
                                            Reported by {alert.userId.name}
                                        </span>
                                    </div>
                                )}

                                <div className="flex items-center gap-4 mt-auto pt-6 border-t border-border/50">
                                    <div className="flex items-center gap-2">
                                        <div className="w-8 h-8 rounded-lg bg-muted flex items-center justify-center text-[#1E3A8A]">
                                            <Bell size={14} />
                                        </div>
                                        <div>
                                            <p className="text-[10px] font-black uppercase tracking-widest leading-none mb-1 text-muted-foreground italic">Source</p>
                                            <p className="text-xs font-black tracking-tight leading-none uppercase tracking-widest">Bus {alert.busId?.busNumber || 'N/A'}</p>
                                        </div>
                                    </div>
                                    <div className="flex-1" />
                                    <div className="flex gap-2">
                                        <button className="w-10 h-10 rounded-xl bg-muted text-muted-foreground hover:bg-[#1E3A8A] hover:text-white transition-all active:scale-95 shadow-sm flex items-center justify-center">
                                            <MessageSquare size={16} />
                                        </button>
                                        <button 
                                            onClick={() => handleResolve(alert._id)}
                                            className="h-10 px-4 rounded-xl bg-[#1E3A8A] text-white text-[10px] font-black uppercase tracking-widest hover:bg-[#1E3A8A]/90 transition-all active:scale-95 shadow-sm flex items-center gap-2"
                                        >
                                            Resolve <ArrowRight size={14} />
                                        </button>
                                    </div>
                                </div>
                            </div>
                        </motion.div>
                    ))}

                    {/* Information Card */}
                    <motion.div layout className="bg-[#1E3A8A] rounded-[2rem] p-8 text-white relative overflow-hidden group shadow-2xl">
                        <div className="absolute top-0 right-0 p-8 opacity-10 group-hover:scale-110 transition-transform">
                            <Info size={100} />
                        </div>
                        <div className="relative z-10 flex flex-col h-full">
                            <h4 className="text-2xl font-black tracking-tighter mb-4 pr-12">Total Active System Alerts</h4>
                            <div className="flex items-baseline gap-2 mb-8">
                                <span className="text-6xl font-black tracking-tighter">{filteredAlerts.length}</span>
                                <span className="text-xs font-bold uppercase tracking-widest text-blue-200">incidents pending</span>
                            </div>
                            <p className="text-blue-100/60 text-[10px] font-black uppercase tracking-widest leading-relaxed mt-auto">System health: Nominal</p>
                        </div>
                    </motion.div>
                </AnimatePresence>
            </div>

            {/* Bottom Alert Stats */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 pt-4">
                {[
                    { label: 'Unresolved', value: filteredAlerts.length.toString(), color: 'text-red-500', icon: AlertTriangle },
                    { label: 'Avg Resolution', value: '18m', color: 'text-amber-500', icon: Clock },
                    { label: 'System Guard', value: 'Active', color: 'text-emerald-500', icon: CheckCircle2 },
                ].map((stat, i) => (
                    <div key={i} className="bg-card border border-border p-6 rounded-2xl flex items-center justify-between shadow-sm">
                        <div className="flex items-center gap-3">
                            <div className={cn("w-10 h-10 rounded-xl flex items-center justify-center grayscale opacity-50", stat.color.replace('text-', 'bg-') + "/10", stat.color)}>
                                <stat.icon size={20} />
                            </div>
                            <span className="text-[10px] font-black uppercase tracking-widest text-muted-foreground">{stat.label}</span>
                        </div>
                        <span className={cn("text-2xl font-black tracking-tighter", stat.color)}>{stat.value}</span>
                    </div>
                ))}
            </div>
        </div>
    );
};

export default AlertsScreen;
