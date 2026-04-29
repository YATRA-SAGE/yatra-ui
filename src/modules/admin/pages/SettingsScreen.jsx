import React, { useState } from 'react';
import { motion } from 'framer-motion';
import {
    User,
    Shield,
    Bell,
    Monitor,
    Lock,
    Save,
    Camera,
    Check,
    Globe,
    Database,
    Cpu,
    Zap,
    LogOut
} from 'lucide-react';
import { useAdmin } from '../contexts/useAdmin';
import { cn } from '../lib/utils';

const SettingsScreen = () => {
    const { admin } = useAdmin();
    const [activeSection, setActiveSection] = useState('Profile');

    const sections = [
        { name: 'Profile', icon: User },
        { name: 'Security', icon: Shield },
        { name: 'Notifications', icon: Bell },
        { name: 'System', icon: Cpu },
        { name: 'IoT Devices', icon: Zap },
        { name: 'Preferences', icon: Monitor },
    ];

    return (
        <div className="p-8 space-y-8 pb-12 h-[calc(100vh-80px)] flex flex-col oveflow-hidden">
            {/* Header */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 shrink-0">
                <div>
                    <h1 className="text-3xl font-black tracking-tighter text-foreground">Control Center</h1>
                    <p className="text-muted-foreground font-bold text-sm uppercase tracking-widest text-[10px]">Configure system parameters and admin identity</p>
                </div>
                <div className="flex items-center gap-3">
                    <button className="h-12 px-8 rounded-2xl bg-[#1E3A8A] text-white flex items-center gap-2 text-xs font-black uppercase tracking-widest hover:bg-[#1E3A8A]/90 transition-all shadow-xl shadow-[#1E3A8A]/20 active:scale-95">
                        <Save size={18} /> Save All Changes
                    </button>
                </div>
            </div>

            <div className="flex gap-8 flex-1 overflow-hidden">
                {/* Side Navigation */}
                <div className="w-64 space-y-2 shrink-0 overflow-y-auto no-scrollbar pb-6">
                    {sections.map((section) => (
                        <button
                            key={section.name}
                            onClick={() => setActiveSection(section.name)}
                            className={cn(
                                "w-full flex items-center gap-4 px-6 py-4 rounded-2xl text-[10px] font-black uppercase tracking-widest transition-all",
                                activeSection === section.name
                                    ? "bg-[#1E3A8A] text-white shadow-lg shadow-[#1E3A8A]/20"
                                    : "bg-card border border-transparent text-muted-foreground hover:bg-muted"
                            )}
                        >
                            <section.icon size={18} />
                            {section.name}
                        </button>
                    ))}
                    <div className="pt-6 border-t border-border mt-6">
                        <button className="w-full flex items-center gap-4 px-6 py-4 rounded-2xl text-[10px] font-black uppercase tracking-widest text-red-500 hover:bg-red-500/10 transition-all">
                            <LogOut size={18} />
                            Sign Out
                        </button>
                    </div>
                </div>

                {/* Main Settings Form Area */}
                <div className="flex-1 bg-card border border-border rounded-[2.5rem] shadow-sm overflow-y-auto no-scrollbar p-12">
                    <motion.div
                        key={activeSection}
                        initial={{ opacity: 0, x: 20 }}
                        animate={{ opacity: 1, x: 0 }}
                        className="max-w-3xl space-y-12"
                    >
                        {/* Profile Section */}
                        {activeSection === 'Profile' && (
                            <div className="space-y-10">
                                <div className="flex flex-col md:flex-row md:items-center gap-8">
                                    <div className="relative group">
                                        <div className="w-32 h-32 rounded-[3.5rem] bg-gradient-to-br from-[#1E3A8A] to-[#3B82F6] p-1 shadow-2xl overflow-hidden">
                                            <img
                                                src={admin?.avatar || "https://api.dicebear.com/7.x/avataaars/svg?seed=Admin"}
                                                className="w-full h-full rounded-[3.3rem] bg-white object-cover"
                                                alt="Avatar"
                                            />
                                        </div>
                                        <button className="absolute bottom-0 right-0 w-10 h-10 rounded-xl bg-white shadow-xl border border-border flex items-center justify-center text-[#1E3A8A] hover:scale-110 transition-all active:scale-95">
                                            <Camera size={18} />
                                        </button>
                                    </div>
                                    <div className="space-y-2">
                                        <h2 className="text-3xl font-black tracking-tighter">Identity Details</h2>
                                        <p className="text-sm font-bold text-muted-foreground uppercase tracking-widest">Update your administrative profile markers</p>
                                    </div>
                                </div>

                                <div className="grid grid-cols-2 gap-8">
                                    <div className="space-y-2">
                                        <label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground ml-2">Full Name</label>
                                        <input
                                            type="text"
                                            defaultValue={admin?.name || "Transit Administrator"}
                                            className="w-full h-14 bg-muted/50 border border-border rounded-2xl px-6 text-sm font-bold outline-none focus:border-[#1E3A8A] transition-all"
                                        />
                                    </div>
                                    <div className="space-y-2">
                                        <label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground ml-2">Email Address</label>
                                        <input
                                            type="email"
                                            defaultValue="admin@yatra-transit.com"
                                            className="w-full h-14 bg-muted/50 border border-border rounded-2xl px-6 text-sm font-bold outline-none focus:border-[#1E3A8A] transition-all"
                                        />
                                    </div>
                                    <div className="space-y-2 lg:col-span-2">
                                        <label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground ml-2">Public Admin ID</label>
                                        <div className="relative">
                                            <input
                                                type="text"
                                                disabled
                                                defaultValue="ADMIN-SYS-992-PX"
                                                className="w-full h-14 bg-muted/20 border border-border rounded-2xl px-6 text-sm font-bold text-muted-foreground"
                                            />
                                            <div className="absolute right-4 top-1/2 -translate-y-1/2 px-3 py-1 bg-emerald-500/10 text-emerald-600 rounded-lg text-[10px] font-black uppercase tracking-widest">Verified Badge</div>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        )}

                        {/* System Section */}
                        {activeSection === 'System' && (
                            <div className="space-y-10">
                                <div className="flex items-center gap-6">
                                    <div className="w-16 h-16 rounded-[2rem] bg-muted flex items-center justify-center text-[#1E3A8A] shadow-inner">
                                        <Cpu size={32} />
                                    </div>
                                    <div>
                                        <h2 className="text-3xl font-black tracking-tighter">System Health</h2>
                                        <p className="text-sm font-bold text-muted-foreground uppercase tracking-widest">Monitor system-wide services and performance</p>
                                    </div>
                                </div>

                                <div className="space-y-4">
                                    {[
                                        { label: 'Real-time Tracking Node', status: 'Operational', icon: Zap },
                                        { label: 'Cloud Storage Sync', status: 'Active', icon: Globe },
                                        { label: 'Database Integrity', status: 'Secured', icon: Database },
                                    ].map((item, i) => (
                                        <div key={i} className="flex items-center justify-between p-6 bg-muted/30 rounded-[2rem] border border-border/50 group hover:border-[#1E3A8A] transition-all">
                                            <div className="flex items-center gap-4">
                                                <div className="w-12 h-12 rounded-2xl bg-white shadow-sm flex items-center justify-center text-[#1E3A8A] group-hover:scale-110 transition-transform">
                                                    <item.icon size={22} />
                                                </div>
                                                <div>
                                                    <p className="text-sm font-black">{item.label}</p>
                                                    <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest">Uptime 99.9%</p>
                                                </div>
                                            </div>
                                            <div className="flex items-center gap-2 px-4 py-2 bg-emerald-500/10 text-emerald-600 rounded-xl text-[10px] font-black uppercase tracking-widest italic">
                                                <Check size={14} /> {item.status}
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        )}

                        {/* IoT Devices Section - Patent Requirement */}
                        {activeSection === 'IoT Devices' && (
                            <div className="space-y-10">
                                <div className="flex items-center gap-6">
                                    <div className="w-16 h-16 rounded-[2rem] bg-indigo-500/10 flex items-center justify-center text-indigo-600 shadow-inner">
                                        <Zap size={32} />
                                    </div>
                                    <div>
                                        <h2 className="text-3xl font-black tracking-tighter text-slate-900">Hardware Fleet</h2>
                                        <p className="text-sm font-bold text-muted-foreground uppercase tracking-widest leading-relaxed">Encrypted Telemetry Hardware Management</p>
                                    </div>
                                </div>

                                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                    {[
                                        { label: 'GPS Transceivers', active: 142, total: 145, health: '98%', status: 'Operational' },
                                        { label: 'SOS Panic Modules', active: 145, total: 145, health: '100%', status: 'Active' },
                                        { label: 'Speed Limiters', active: 128, total: 145, health: '88%', status: 'Maintenance' },
                                        { label: 'CCTV Neural Nodes', active: 110, total: 145, health: '75%', status: 'Degraded' },
                                    ].map((device, i) => (
                                        <div key={i} className="p-8 bg-card border border-border rounded-[2.5rem] shadow-xl shadow-slate-200/50 hover:border-indigo-500 transition-all group">
                                            <div className="flex items-center justify-between mb-6">
                                                <h4 className="text-sm font-black uppercase tracking-widest text-slate-900">{device.label}</h4>
                                                <div className={cn(
                                                    "px-3 py-1 rounded-lg text-[8px] font-black uppercase tracking-[0.2em]",
                                                    device.status === 'Operational' ? "bg-emerald-500/10 text-emerald-600" :
                                                    device.status === 'Active' ? "bg-blue-500/10 text-blue-600" :
                                                    device.status === 'Maintenance' ? "bg-amber-500/10 text-amber-600" : "bg-red-500/10 text-red-600"
                                                )}>
                                                    {device.status}
                                                </div>
                                            </div>
                                            
                                            <div className="space-y-6">
                                                <div className="flex justify-between items-end">
                                                    <div>
                                                        <p className="text-3xl font-black tracking-tighter text-slate-900">{device.active}/{device.total}</p>
                                                        <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest mt-1">Nodes Online</p>
                                                    </div>
                                                    <div className="text-right">
                                                        <p className={cn(
                                                            "text-xl font-black italic",
                                                            parseInt(device.health) > 90 ? "text-emerald-500" : "text-amber-500"
                                                        )}>{device.health}</p>
                                                        <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest mt-1">Health index</p>
                                                    </div>
                                                </div>
                                                
                                                <div className="h-2 w-full bg-slate-100 rounded-full overflow-hidden">
                                                    <motion.div 
                                                        initial={{ width: 0 }}
                                                        animate={{ width: `${(device.active / device.total) * 100}%` }}
                                                        className={cn(
                                                            "h-full rounded-full transition-all duration-1000",
                                                            device.status === 'Operational' ? "bg-emerald-500" :
                                                            device.status === 'Active' ? "bg-blue-500" :
                                                            device.status === 'Maintenance' ? "bg-amber-500" : "bg-red-500"
                                                        )}
                                                    />
                                                </div>
                                            </div>
                                            
                                            <button className="w-full mt-8 py-4 bg-slate-50 border border-slate-200 rounded-2xl font-black text-[10px] uppercase tracking-widest text-slate-500 hover:bg-slate-100 hover:text-indigo-600 transition-all opacity-0 group-hover:opacity-100">
                                                Initialize Calibration
                                            </button>
                                        </div>
                                    ))}
                                </div>
                                
                                <div className="p-8 bg-slate-900 rounded-[2.5rem] text-white flex items-center justify-between">
                                    <div className="flex items-center gap-5">
                                        <div className="w-12 h-12 bg-white/10 rounded-2xl flex items-center justify-center">
                                            <Shield size={24} className="text-blue-400" />
                                        </div>
                                        <div>
                                            <p className="text-[10px] font-black uppercase tracking-[0.2em] opacity-60">Global Hardware Protocol</p>
                                            <p className="text-sm font-bold tracking-tight">V4.0 Quantum Key Distribution (QKD) Enabled</p>
                                        </div>
                                    </div>
                                    <button className="px-6 py-3 bg-blue-600 rounded-xl font-black text-[10px] uppercase tracking-widest shadow-xl shadow-blue-600/20 active:scale-95 transition-all">
                                        Audit Registry
                                    </button>
                                </div>
                            </div>
                        )}
                    </motion.div>
                </div>
            </div>
        </div>
    );
};

export default SettingsScreen;
