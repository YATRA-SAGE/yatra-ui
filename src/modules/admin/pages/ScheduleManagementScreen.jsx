import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
    Plus,
    Search,
    Calendar,
    Clock,
    Route as RouteIcon,
    ArrowRight,
    MoreVertical,
    Timer,
    CalendarDays,
    Settings,
    Play,
    StopCircle,
    X,
    Check,
    Trash2
} from 'lucide-react';
import { scheduleApi, routeApi, busApi, driverApi } from '../../../lib/api';
import { cn } from '../lib/utils';
import toast from 'react-hot-toast';

const ScheduleManagementScreen = () => {
    const [searchQuery, setSearchQuery] = useState('');
    const [selectedDay, setSelectedDay] = useState('Today');
    const [schedulesList, setSchedulesList] = useState([]);
    const [isLoading, setIsLoading] = useState(true);
    
    // Form & Data States
    const [isAddModalOpen, setIsAddModalOpen] = useState(false);
    const [routes, setRoutes] = useState([]);
    const [buses, setBuses] = useState([]);
    const [drivers, setDrivers] = useState([]);
    
    const [formData, setFormData] = useState({
        routeId: '',
        busId: '',
        driverId: '',
        startTime: '',
        endTime: '',
        days: ['Today'],
        frequency: 15
    });

    const days = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday', 'Today'];

    const fetchSchedules = async () => {
        try {
            setIsLoading(true);
            const response = await scheduleApi.getAll(selectedDay);
            setSchedulesList(response.data.schedules || []);
        } catch (err) {
            console.error('Failed to fetch schedules', err);
        } finally {
            setIsLoading(false);
        }
    };

    const fetchAssets = async () => {
        try {
            const [rRes, bRes, dRes] = await Promise.all([
                routeApi.getAll(),
                busApi.getAll(),
                driverApi.getAll()
            ]);
            setRoutes(rRes.data.routes || rRes.data || []);
            setBuses(bRes.data.buses || []);
            setDrivers(dRes.data.drivers || []);
        } catch (err) {
            console.error('Failed to fetch assets', err);
        }
    };

    useEffect(() => {
        fetchSchedules();
    }, [selectedDay]);

    useEffect(() => {
        fetchAssets();
    }, []);

    const handleCreateSchedule = async (e) => {
        e.preventDefault();
        try {
            await scheduleApi.create(formData);
            toast.success('Schedule created successfully');
            setIsAddModalOpen(false);
            setFormData({ routeId: '', busId: '', driverId: '', startTime: '', endTime: '', days: ['Today'], frequency: 15 });
            fetchSchedules();
        } catch (err) {
            toast.error(err.response?.data?.error || 'Failed to create schedule');
        }
    };

    const handleDelete = async (id) => {
        if (window.confirm('Delete this schedule?')) {
            try {
                await scheduleApi.delete(id);
                toast.success('Schedule removed');
                fetchSchedules();
            } catch (err) {
                toast.error('Failed to delete');
            }
        }
    };

    const schedules = schedulesList.filter(s =>
        (s.routeId?.name || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
        (s.routeId?.code || '').toLowerCase().includes(searchQuery.toLowerCase())
    );

    const toggleDay = (day) => {
        setFormData(prev => ({
            ...prev,
            days: prev.days.includes(day) 
                ? prev.days.filter(d => d !== day) 
                : [...prev.days, day]
        }));
    };

    return (
        <div className="p-8 space-y-8 pb-12">
            {/* Header */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                    <h1 className="text-3xl font-black tracking-tighter text-foreground">Trip Scheduling</h1>
                    <p className="text-muted-foreground font-bold text-sm uppercase tracking-widest text-[10px]">Coordinate trip timings and route frequencies</p>
                </div>
                <div className="flex items-center gap-3">
                    <button className="h-12 px-6 rounded-2xl bg-card border border-border flex items-center gap-2 text-xs font-black uppercase tracking-widest hover:bg-muted transition-all active:scale-95 shadow-sm">
                        <CalendarDays size={18} /> View Calendar
                    </button>
                    <button 
                        onClick={() => setIsAddModalOpen(true)}
                        className="h-12 px-6 rounded-2xl bg-[#1E3A8A] text-white flex items-center gap-2 text-xs font-black uppercase tracking-widest hover:bg-[#1E3A8A]/90 transition-all shadow-xl shadow-[#1E3A8A]/20 active:scale-95"
                    >
                        <Plus size={18} /> Create Schedule
                    </button>
                </div>
            </div>

            {/* Quick Select Days */}
            <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-2">
                {['Today', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'].map(day => (
                    <button
                        key={day}
                        onClick={() => setSelectedDay(day)}
                        className={cn(
                            "px-6 py-3 rounded-2xl text-[10px] font-black uppercase tracking-widest transition-all whitespace-nowrap border-2",
                            selectedDay === day
                                ? "bg-[#1E3A8A] border-[#1E3A8A] text-white shadow-lg shadow-[#1E3A8A]/20"
                                : "bg-card border-transparent text-muted-foreground hover:border-border"
                        )}
                    >
                        {day}
                    </button>
                ))}
            </div>

            {/* Content Container */}
            <div className="space-y-6">
                {/* Schedule Table */}
                <div className="bg-card border border-border rounded-[2.5rem] shadow-sm overflow-hidden flex flex-col min-h-[400px]">
                    <div className="p-6 border-b border-border bg-muted/20 flex flex-col md:flex-row md:items-center justify-between gap-4">
                        <div className="relative flex-1">
                            <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-muted-foreground" size={18} />
                            <input
                                type="text"
                                placeholder="Filter by route name or code..."
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                className="w-full h-12 bg-background border border-border rounded-2xl pl-12 pr-4 text-sm font-bold outline-none focus:border-[#1E3A8A] transition-all"
                            />
                        </div>
                    </div>

                    <div className="overflow-x-auto">
                        <table className="w-full">
                            <thead>
                                <tr className="border-b border-border bg-muted/10">
                                    <th className="px-8 py-6 text-left text-[10px] font-black uppercase tracking-[0.2em] text-muted-foreground">Route & Bus</th>
                                    <th className="px-8 py-6 text-left text-[10px] font-black uppercase tracking-[0.2em] text-muted-foreground">Timing</th>
                                    <th className="px-8 py-6 text-left text-[10px] font-black uppercase tracking-[0.2em] text-muted-foreground">Crew</th>
                                    <th className="px-8 py-6 text-left text-[10px] font-black uppercase tracking-[0.2em] text-muted-foreground">Status</th>
                                    <th className="px-8 py-6 text-right text-[10px] font-black uppercase tracking-[0.2em] text-muted-foreground">Actions</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-border/50">
                                {isLoading ? (
                                    <tr><td colSpan={5} className="py-20 text-center font-bold text-muted-foreground">Synchronizing schedules...</td></tr>
                                ) : schedules.length === 0 ? (
                                    <tr><td colSpan={5} className="py-20 text-center font-bold text-muted-foreground">No active schedules for this period.</td></tr>
                                ) : schedules.map((schedule, i) => (
                                    <motion.tr
                                        key={schedule._id}
                                        initial={{ opacity: 0, y: 10 }}
                                        animate={{ opacity: 1, y: 0 }}
                                        transition={{ delay: i * 0.05 }}
                                        className="hover:bg-muted/30 transition-colors group"
                                    >
                                        <td className="px-8 py-6">
                                            <div className="flex items-center gap-4">
                                                <div className="w-11 h-11 rounded-[1.2rem] bg-[#1E3A8A]/10 flex items-center justify-center text-[#1E3A8A] shadow-sm">
                                                    <RouteIcon size={18} />
                                                </div>
                                                <div>
                                                    <p className="text-sm font-black tracking-tight">{schedule.routeId?.name || 'N/A'}</p>
                                                    <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest">
                                                        Bus {schedule.busId?.busNumber || 'N/A'} • {schedule.routeId?.code}
                                                    </p>
                                                </div>
                                            </div>
                                        </td>
                                        <td className="px-8 py-6">
                                            <div className="flex items-center gap-3">
                                                <div className="px-2 py-1 bg-blue-500/10 text-[#1E3A8A] rounded-lg text-xs font-black">
                                                    {schedule.startTime}
                                                </div>
                                                <ArrowRight size={14} className="text-muted-foreground" />
                                                <div className="px-2 py-1 bg-blue-500/10 text-[#1E3A8A] rounded-lg text-xs font-black">
                                                    {schedule.endTime}
                                                </div>
                                            </div>
                                        </td>
                                        <td className="px-8 py-6">
                                            <p className="text-xs font-bold tracking-tight">{schedule.driverId?.name || 'Unassigned'}</p>
                                            <p className="text-[9px] font-black text-muted-foreground uppercase">{schedule.frequency}m Interval</p>
                                        </td>
                                        <td className="px-8 py-6">
                                            <div className={cn(
                                                "inline-flex items-center gap-2 px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-widest",
                                                schedule.status === 'Running' ? "bg-emerald-500/10 text-emerald-600" : "bg-blue-500/10 text-blue-600"
                                            )}>
                                                <div className={cn("w-1.5 h-1.5 rounded-full", schedule.status === 'Running' ? "bg-emerald-500" : "bg-blue-500")} />
                                                {schedule.status}
                                            </div>
                                        </td>
                                        <td className="px-8 py-6 text-right">
                                            <div className="flex items-center justify-end gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                                                <button className="w-10 h-10 rounded-xl bg-muted text-muted-foreground hover:bg-[#1E3A8A] hover:text-white transition-all flex items-center justify-center">
                                                    <Settings size={18} />
                                                </button>
                                                <button 
                                                    onClick={() => handleDelete(schedule._id)}
                                                    className="w-10 h-10 rounded-xl bg-muted text-muted-foreground hover:bg-red-500 hover:text-white transition-all flex items-center justify-center"
                                                >
                                                    <Trash2 size={18} />
                                                </button>
                                            </div>
                                        </td>
                                    </motion.tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>

            {/* Create Schedule Modal */}
            <AnimatePresence>
                {isAddModalOpen && (
                    <div className="fixed inset-0 z-[100] flex items-center justify-center p-6">
                        <motion.div 
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            onClick={() => setIsAddModalOpen(false)}
                            className="absolute inset-0 bg-black/60 backdrop-blur-md"
                        />
                        <motion.div 
                            initial={{ scale: 0.9, opacity: 0, y: 20 }}
                            animate={{ scale: 1, opacity: 1, y: 0 }}
                            exit={{ scale: 0.9, opacity: 0, y: 20 }}
                            className="bg-card border border-border w-full max-w-4xl max-h-[90vh] rounded-[3rem] shadow-2xl relative z-10 overflow-hidden flex flex-col"
                        >
                            <div className="p-8 border-b border-border flex items-center justify-between flex-shrink-0">
                                <div>
                                    <h2 className="text-2xl font-black tracking-tighter">Initialize Trip Schedule</h2>
                                    <p className="text-[10px] font-black text-muted-foreground uppercase tracking-widest">Coordinate timings for a new operational cycle</p>
                                </div>
                                <button onClick={() => setIsAddModalOpen(false)} className="w-10 h-10 rounded-full hover:bg-muted flex items-center justify-center">
                                    <X size={24} />
                                </button>
                            </div>

                            <form onSubmit={handleCreateSchedule} className="flex-1 overflow-hidden flex flex-col">
                                <div className="p-8 overflow-y-auto no-scrollbar flex-1 space-y-8">
                                    <div className="grid grid-cols-3 gap-6">
                                        <div className="space-y-2">
                                            <label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground">Select Route</label>
                                            <select 
                                                required
                                                value={formData.routeId} 
                                                onChange={(e) => setFormData({...formData, routeId: e.target.value})}
                                                className="w-full h-12 bg-muted/30 border border-border rounded-xl px-4 text-xs font-bold focus:border-[#1E3A8A] outline-none"
                                            >
                                                <option value="">Choose Route</option>
                                                {routes.map(r => <option key={r._id} value={r._id}>{r.name} ({r.code})</option>)}
                                            </select>
                                        </div>
                                        <div className="space-y-2">
                                            <label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground">Assign Bus</label>
                                            <select 
                                                required
                                                value={formData.busId} 
                                                onChange={(e) => setFormData({...formData, busId: e.target.value})}
                                                className="w-full h-12 bg-muted/30 border border-border rounded-xl px-4 text-xs font-bold focus:border-[#1E3A8A] outline-none"
                                            >
                                                <option value="">Choose Bus</option>
                                                {buses.map(b => <option key={b._id} value={b._id}>Bus {b.busNumber}</option>)}
                                            </select>
                                        </div>
                                        <div className="space-y-2">
                                            <label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground">Assign Driver</label>
                                            <select 
                                                required
                                                value={formData.driverId} 
                                                onChange={(e) => setFormData({...formData, driverId: e.target.value})}
                                                className="w-full h-12 bg-muted/30 border border-border rounded-xl px-4 text-xs font-bold focus:border-[#1E3A8A] outline-none"
                                            >
                                                <option value="">Choose Driver</option>
                                                {drivers.map(d => <option key={d._id} value={d._id}>{d.name}</option>)}
                                            </select>
                                        </div>
                                    </div>

                                    <div className="grid grid-cols-3 gap-6">
                                        <div className="space-y-2">
                                            <label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground">Departure Time</label>
                                            <input 
                                                required
                                                type="time"
                                                value={formData.startTime} 
                                                onChange={(e) => setFormData({...formData, startTime: e.target.value})}
                                                className="w-full h-12 bg-muted/30 border border-border rounded-xl px-4 text-xs font-bold focus:border-[#1E3A8A] outline-none"
                                            />
                                        </div>
                                        <div className="space-y-2">
                                            <label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground">Expected Arrival</label>
                                            <input 
                                                required
                                                type="time"
                                                value={formData.endTime} 
                                                onChange={(e) => setFormData({...formData, endTime: e.target.value})}
                                                className="w-full h-12 bg-muted/30 border border-border rounded-xl px-4 text-xs font-bold focus:border-[#1E3A8A] outline-none"
                                            />
                                        </div>
                                        <div className="space-y-2">
                                            <label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground">Interval (Mins)</label>
                                            <input 
                                                type="number"
                                                value={formData.frequency} 
                                                onChange={(e) => setFormData({...formData, frequency: e.target.value})}
                                                className="w-full h-12 bg-muted/30 border border-border rounded-xl px-4 text-xs font-bold focus:border-[#1E3A8A] outline-none"
                                            />
                                        </div>
                                    </div>

                                    <div className="space-y-4">
                                        <label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground">Recurring Days</label>
                                        <div className="flex flex-wrap gap-2">
                                            {days.map(day => (
                                                <button
                                                    key={day}
                                                    type="button"
                                                    onClick={() => toggleDay(day)}
                                                    className={cn(
                                                        "px-4 py-2 rounded-xl text-[10px] font-bold uppercase transition-all border",
                                                        formData.days.includes(day)
                                                            ? "bg-[#1E3A8A] border-[#1E3A8A] text-white shadow-md shadow-[#1E3A8A]/20"
                                                            : "bg-background border-border text-muted-foreground hover:border-[#1E3A8A]/50"
                                                    )}
                                                >
                                                    {day}
                                                </button>
                                            ))}
                                        </div>
                                    </div>
                                </div>

                                <div className="p-8 border-t border-border flex-shrink-0">
                                    <button 
                                        type="submit"
                                        className="w-full h-16 bg-[#1E3A8A] text-white rounded-2xl text-[10px] font-black uppercase tracking-[0.2em] shadow-xl shadow-[#1E3A8A]/30 flex items-center justify-center gap-2 hover:translate-y-[-2px] transition-all active:scale-95"
                                    >
                                        <Check size={20} /> Commit Schedule to Registry
                                    </button>
                                </div>
                            </form>
                        </motion.div>
                    </div>
                )}
            </AnimatePresence>
        </div>
    );
};

export default ScheduleManagementScreen;
