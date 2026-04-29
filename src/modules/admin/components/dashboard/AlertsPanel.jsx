import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { AlertTriangle, AlertCircle, Info, ChevronRight, Bell, ArrowRight } from 'lucide-react';
import { cn } from '../../lib/utils';
import { alertApi } from '../../../../lib/api';
import { useSocket } from '../../../../contexts/SocketContext';
import { useNavigate } from 'react-router-dom';

const AlertsPanel = () => {
    const [alerts, setAlerts] = useState([]);
    const [isLoading, setIsLoading] = useState(true);
    const socket = useSocket();
    const navigate = useNavigate();

    const fetchAlerts = async () => {
        try {
            const response = await alertApi.getAll();
            const activeOnly = (response.data.alerts || []).filter(a => a.status === 'active');
            setAlerts(activeOnly.slice(0, 5)); // Show top 5
        } catch (err) {
            console.error('Failed to fetch dashboard alerts', err);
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
            setAlerts(prev => [newAlert, ...prev.slice(0, 4)]);
        });

        socket.on('alert_resolved', (resolvedAlert) => {
            setAlerts(prev => prev.filter(a => a._id !== resolvedAlert._id));
        });

        return () => {
            socket.off('new_alert');
            socket.off('alert_resolved');
        };
    }, [socket]);

    return (
        <div className="bg-card border border-border rounded-[2rem] p-6 shadow-sm">
            <div className="flex items-center justify-between mb-6">
                <h3 className="text-sm font-black uppercase tracking-widest text-muted-foreground flex items-center gap-2">
                    <AlertTriangle size={16} className={alerts.length > 0 ? "text-red-500 animate-pulse" : "text-muted-foreground"} /> 
                    Live Security Feed
                </h3>
                {alerts.length > 0 && (
                    <span className="bg-red-500 text-white text-[10px] font-black px-2 py-0.5 rounded-full shadow-lg shadow-red-500/20">
                        {alerts.length} ACTIVE
                    </span>
                )}
            </div>

            <div className="space-y-4">
                <AnimatePresence mode="popLayout">
                    {isLoading ? (
                        <div className="py-10 text-center font-black text-muted-foreground uppercase text-[8px] tracking-[0.2em] opacity-50">Syncing incidents...</div>
                    ) : alerts.length === 0 ? (
                        <div className="py-10 text-center flex flex-col items-center gap-2 opacity-30 group">
                            <Bell size={32} className="text-muted-foreground group-hover:rotate-12 transition-transform" />
                            <p className="text-[10px] font-black uppercase tracking-widest">No active threats</p>
                        </div>
                    ) : (
                        alerts.map((alert, i) => (
                            <motion.div
                                initial={{ opacity: 0, x: 20 }}
                                animate={{ opacity: 1, x: 0 }}
                                exit={{ opacity: 0, scale: 0.95 }}
                                key={alert._id}
                                onClick={() => navigate('/admin/alerts')}
                                className={cn(
                                    "p-4 rounded-2xl border flex flex-col gap-2 group cursor-pointer hover:shadow-md transition-all active:scale-98",
                                    alert.severity === 'critical'
                                        ? "bg-red-500/5 border-red-500/10 hover:bg-red-500/10"
                                        : "bg-amber-500/5 border-amber-500/10 hover:bg-amber-500/10"
                                )}
                            >
                                <div className="flex items-center justify-between">
                                    <div className="flex items-center gap-2">
                                        <div className={cn(
                                            "w-2 h-2 rounded-full",
                                            alert.severity === 'critical' ? "bg-red-500 animate-pulse" : "bg-amber-500"
                                        )} />
                                        <span className="text-[10px] font-black uppercase tracking-widest text-[#1E3A8A]">
                                            Bus {alert.busId?.busNumber || 'N/A'}
                                        </span>
                                    </div>
                                    <span className="text-[8px] font-bold text-muted-foreground uppercase">
                                        {new Date(alert.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                    </span>
                                </div>

                                <p className="text-xs font-bold leading-relaxed pr-6 relative text-foreground/80 lowercase italic">
                                    {alert.message}
                                    <ChevronRight size={14} className="absolute right-0 top-1/2 -translate-y-1/2 opacity-0 group-hover:opacity-100 transition-opacity" />
                                </p>
                            </motion.div>
                        ))
                    )}
                </AnimatePresence>
            </div>

            <button 
                onClick={() => navigate('/admin/alerts')}
                className="w-full mt-6 py-4 bg-slate-900 text-white rounded-2xl text-[10px] font-black uppercase tracking-widest hover:bg-[#1E3A8A] transition-all shadow-xl shadow-slate-900/10 active:scale-95 flex items-center justify-center gap-2"
            >
                Incident Control Center <ArrowRight size={14} />
            </button>
        </div>
    );
};

export default AlertsPanel;
