import React, { useState, useEffect } from 'react';
import { Search, Bell, User, LogOut, Settings, AlertTriangle } from 'lucide-react';
import { useAdmin } from '../../contexts/useAdmin';
import { motion, AnimatePresence } from 'framer-motion';
import { useSocket } from '../../../../contexts/SocketContext';
import { alertApi } from '../../../../lib/api';

const TopBar = () => {
    const { admin, logout } = useAdmin();
    const socket = useSocket();
    const [alertCount, setAlertCount] = useState(0);

    const fetchActiveCount = async () => {
        try {
            const response = await alertApi.getAll();
            const active = (response.data.alerts || []).filter(a => a.status === 'active').length;
            setAlertCount(active);
        } catch (err) {
            console.error('Failed to fetch alert count', err);
        }
    };

    useEffect(() => {
        fetchActiveCount();
    }, []);

    useEffect(() => {
        if (!socket) return;

        socket.on('new_alert', () => {
            setAlertCount(prev => prev + 1);
        });

        socket.on('alert_resolved', () => {
            setAlertCount(prev => Math.max(0, prev - 1));
        });

        return () => {
            socket.off('new_alert');
            socket.off('alert_resolved');
        };
    }, [socket]);

    return (
        <header className="h-20 bg-background/80 backdrop-blur-md border-b border-border px-8 flex items-center justify-between sticky top-0 z-40">
            {/* Search Bar */}
            <div className="flex-1 max-w-md">
                <div className="relative group">
                    <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-muted-foreground group-focus-within:text-[#1E3A8A] transition-colors" size={18} />
                    <input
                        type="text"
                        placeholder="Search buses, drivers, routes..."
                        className="w-full h-11 bg-muted/50 border-transparent focus:bg-background focus:border-[#1E3A8A] rounded-2xl pl-12 pr-4 text-sm transition-all outline-none border-2"
                    />
                </div>
            </div>

            {/* Actions */}
            <div className="flex items-center gap-4">
                {/* Notifications */}
                <button className="w-11 h-11 rounded-2xl bg-muted/50 flex items-center justify-center text-muted-foreground hover:bg-muted hover:text-red-600 transition-all relative group">
                    <Bell size={20} className={alertCount > 0 ? "text-red-600" : ""} />
                    <AnimatePresence>
                        {alertCount > 0 && (
                            <motion.span 
                                initial={{ scale: 0 }}
                                animate={{ scale: 1 }}
                                exit={{ scale: 0 }}
                                className="absolute -top-1 -right-1 min-w-[20px] h-5 px-1 bg-red-600 text-white rounded-full border-2 border-background text-[10px] font-black flex items-center justify-center shadow-lg shadow-red-600/20"
                            >
                                {alertCount > 9 ? '9+' : alertCount}
                            </motion.span>
                        )}
                    </AnimatePresence>
                </button>

                {/* Profile Toggle */}
                <div className="flex items-center gap-3 pl-4 border-l border-border ml-2">
                    <div className="text-right hidden sm:block text-[#1E3A8A]">
                        <p className="text-sm font-black tracking-tight">{admin?.name || 'Super Admin'}</p>
                        <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest leading-none mt-0.5">Fleet Oversight</p>
                    </div>
                    <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-[#1E3A8A] to-[#3B82F6] p-0.5 shadow-lg group cursor-pointer hover:scale-105 transition-all active:scale-95">
                        <img
                            src={admin?.avatar || `https://api.dicebear.com/7.x/avataaars/svg?seed=${admin?.name || 'Admin'}`}
                            alt="Admin"
                            className="w-full h-full rounded-[0.9rem] object-cover bg-white"
                        />
                    </div>
                </div>
            </div>
        </header>
    );
};

export default TopBar;
