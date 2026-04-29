import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
    Plus,
    Search,
    User,
    ShieldCheck,
    Phone,
    Mail,
    LayoutGrid,
    List,
    Filter,
    MoreHorizontal,
    Star,
    Bus as BusIcon,
    AlertCircle,
    Trash2,
    Edit,
    X,
    Check,
    Calendar
} from 'lucide-react';
import { cn } from '../lib/utils';
import { driverApi, busApi, routeApi } from '../../../lib/api';
import toast from 'react-hot-toast';

const DriverManagementScreen = () => {
    const [viewMode, setViewMode] = useState('grid');
    const [searchQuery, setSearchQuery] = useState('');
    const [driverList, setDriverList] = useState([]);
    const [isLoading, setIsLoading] = useState(true);
    
    // Modal & Selection States
    const [isAddModalOpen, setIsAddModalOpen] = useState(false);
    const [buses, setBuses] = useState([]);
    const [routes, setRoutes] = useState([]);

    // Form State
    const [formData, setFormData] = useState({
        name: '',
        licenseId: '',
        email: '',
        phone: '',
        busID: '',
        routeID: ''
    });

    const fetchDrivers = async () => {
        try {
            const response = await driverApi.getAll();
            setDriverList(response.data.drivers || []);
        } catch (err) {
            console.error('Failed to fetch drivers', err);
        } finally {
            setIsLoading(false);
        }
    };

    const fetchAssets = async () => {
        try {
            const [busRes, routeRes] = await Promise.all([
                busApi.getAll(),
                routeApi.getAll()
            ]);
            setBuses(busRes.data.buses || []);
            setRoutes(routeRes.data.routes || routeRes.data || []);
        } catch (err) {
            console.error('Failed to fetch assets', err);
        }
    };

    useEffect(() => {
        fetchDrivers();
        fetchAssets();
    }, []);

    const drivers = driverList.filter(d =>
        (d.name || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
        (d.licenseId || '').toLowerCase().includes(searchQuery.toLowerCase())
    );

    const handleAddDriver = async (e) => {
        e.preventDefault();
        try {
            await driverApi.create(formData);
            toast.success('Driver registered successfully');
            setIsAddModalOpen(false);
            setFormData({ name: '', licenseId: '', email: '', phone: '', busID: '', routeID: '' });
            fetchDrivers();
        } catch (err) {
            toast.error(err.response?.data?.error || 'Failed to add driver');
        }
    };

    const toggleDuty = async (driver) => {
        try {
            const newStatus = driver.dutyStatus === 'On-Duty' ? 'Off-Duty' : 'On-Duty';
            await driverApi.update(driver._id, { dutyStatus: newStatus });
            toast.success(`Driver set to ${newStatus}`);
            fetchDrivers();
        } catch (err) {
            toast.error('Failed to update duty status');
        }
    };

    const handleDelete = async (id) => {
        if (window.confirm('Are you sure you want to delete this driver?')) {
            try {
                await driverApi.delete(id);
                toast.success('Driver removed from registry');
                fetchDrivers();
            } catch (err) {
                toast.error('Failed to remove driver');
            }
        }
    };

    return (
        <div className="p-8 space-y-8 pb-12">
            {/* Header */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                    <h1 className="text-3xl font-black tracking-tighter text-foreground">Personnel Directory</h1>
                    <p className="text-muted-foreground font-bold text-sm uppercase tracking-widest text-[10px]">Manage driver registry and certification status</p>
                </div>
                <div className="flex items-center gap-3">
                    <div className="bg-card border border-border rounded-xl p-1 flex gap-1">
                        <button
                            onClick={() => setViewMode('grid')}
                            className={cn(
                                "p-2 rounded-lg transition-all",
                                viewMode === 'grid' ? "bg-[#1E3A8A] text-white shadow-md" : "text-muted-foreground hover:bg-muted"
                            )}
                        >
                            <LayoutGrid size={20} />
                        </button>
                        <button
                            onClick={() => setViewMode('list')}
                            className={cn(
                                "p-2 rounded-lg transition-all",
                                viewMode === 'list' ? "bg-[#1E3A8A] text-white shadow-md" : "text-muted-foreground hover:bg-muted"
                            )}
                        >
                            <List size={20} />
                        </button>
                    </div>
                    <button 
                        onClick={() => setIsAddModalOpen(true)}
                        className="h-12 px-6 rounded-2xl bg-[#1E3A8A] text-white flex items-center gap-2 text-xs font-black uppercase tracking-widest hover:bg-[#1E3A8A]/90 transition-all shadow-xl shadow-[#1E3A8A]/20 active:scale-95"
                    >
                        <Plus size={18} /> Add Driver
                    </button>
                </div>
            </div>

            {/* Filter Bar */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-card border border-border p-6 rounded-[2rem] shadow-sm">
                <div className="relative flex-1 max-w-md">
                    <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-muted-foreground" size={18} />
                    <input
                        type="text"
                        placeholder="Search drivers by name or license..."
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        className="w-full h-12 bg-background border border-border rounded-2xl pl-12 pr-4 text-sm font-bold outline-none focus:border-[#1E3A8A] transition-all"
                    />
                </div>
                <div className="flex items-center gap-4">
                    <select className="h-12 px-4 bg-background border border-border rounded-2xl text-xs font-bold outline-none focus:border-[#1E3A8A] transition-all">
                        <option>All Status</option>
                        <option>On-Duty</option>
                        <option>Off-Duty</option>
                    </select>
                    <button className="h-12 w-12 rounded-2xl border border-border flex items-center justify-center text-muted-foreground hover:text-[#1E3A8A] transition-all">
                        <Filter size={18} />
                    </button>
                </div>
            </div>

            {/* Content View */}
            <AnimatePresence mode="wait">
                {viewMode === 'grid' ? (
                    <motion.div
                        key="grid"
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -20 }}
                        className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4 gap-6"
                    >
                        {drivers.map((driver, i) => (
                            <motion.div
                                key={driver._id}
                                initial={{ opacity: 0, scale: 0.95 }}
                                animate={{ opacity: 1, scale: 1 }}
                                transition={{ delay: i * 0.05 }}
                                className="bg-card border border-border rounded-[2.5rem] p-6 shadow-sm hover:shadow-xl transition-all group relative overflow-hidden"
                            >
                                <div className="absolute top-0 right-0 p-6 opacity-0 group-hover:opacity-100 transition-opacity">
                                    <button 
                                        onClick={() => handleDelete(driver._id)}
                                        className="w-10 h-10 rounded-xl bg-muted/50 flex items-center justify-center text-red-500 hover:bg-red-500 hover:text-white transition-all shadow-sm"
                                    >
                                        <Trash2 size={16} />
                                    </button>
                                </div>

                                <div className="flex flex-col items-center text-center space-y-4">
                                    <div className="relative">
                                        <div className="w-24 h-24 rounded-[2rem] bg-gradient-to-br from-[#1E3A8A] to-[#3B82F6] p-1 shadow-2xl group-hover:rotate-6 transition-transform duration-500">
                                            <img
                                                src={`https://api.dicebear.com/7.x/avataaars/svg?seed=${driver.name}`}
                                                className="w-full h-full rounded-[1.8rem] bg-white object-cover"
                                                alt={driver.name}
                                            />
                                        </div>
                                        <div className={cn(
                                            "absolute -bottom-1 -right-1 w-6 h-6 rounded-lg border-4 border-card flex items-center justify-center shadow-lg transition-colors",
                                            driver.dutyStatus === 'On-Duty' ? "bg-emerald-500" : "bg-slate-400"
                                        )} />
                                    </div>

                                    <div>
                                        <h3 className="text-xl font-black tracking-tighter">{driver.name}</h3>
                                        <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest">{driver.licenseId}</p>
                                    </div>

                                    <div className="flex items-center gap-2 px-3 py-1 bg-muted/50 rounded-full text-[9px] font-black uppercase tracking-widest">
                                        <ShieldCheck size={12} className="text-blue-600" /> Authorized Driver
                                    </div>

                                    <div className="w-full grid grid-cols-2 gap-3 pt-4">
                                        <div className="p-3 bg-muted/30 rounded-2xl border border-border/50 text-left">
                                            <div className="flex items-center gap-1.5 text-blue-600 mb-1">
                                                <BusIcon size={12} />
                                                <span className="text-[8px] font-black uppercase tracking-widest">Bus</span>
                                            </div>
                                            <p className="text-xs font-black">{driver.busID?.number ? `B-${driver.busID.number}` : 'Unassigned'}</p>
                                        </div>
                                        <div className="p-3 bg-muted/30 rounded-2xl border border-border/50 text-left">
                                            <div className="flex items-center gap-1.5 text-amber-500 mb-1">
                                                <Star size={12} />
                                                <span className="text-[8px] font-black uppercase tracking-widest">Rating</span>
                                            </div>
                                            <p className="text-xs font-black">{driver.rating || '4.8'}</p>
                                        </div>
                                    </div>

                                    <div className="w-full flex items-center justify-center gap-2 pt-2">
                                        <button 
                                            onClick={() => toggleDuty(driver)}
                                            className={cn(
                                                "flex-1 h-11 rounded-xl text-[10px] font-black uppercase tracking-widest shadow-lg transition-all active:scale-95",
                                                driver.dutyStatus === 'On-Duty' ? "bg-red-500/10 text-red-600 shadow-red-500/5 hover:bg-red-500 hover:text-white" : "bg-[#1E3A8A] text-white shadow-[#1E3A8A]/10 hover:scale-105"
                                            )}
                                        >
                                            {driver.dutyStatus === 'On-Duty' ? 'End Duty' : 'Manage Duty'}
                                        </button>
                                        <a 
                                            href={`tel:${driver.phone || driver.phoneNo}`}
                                            className="w-11 h-11 bg-muted rounded-xl flex items-center justify-center text-muted-foreground hover:bg-blue-600 hover:text-white transition-all active:scale-95"
                                        >
                                            <Phone size={16} />
                                        </a>
                                    </div>
                                </div>
                            </motion.div>
                        ))}
                    </motion.div>
                ) : (
                    <motion.div
                        key="list"
                        initial={{ opacity: 0, x: 20 }}
                        animate={{ opacity: 1, x: 0 }}
                        exit={{ opacity: 0, x: -20 }}
                        className="bg-card border border-border rounded-[2.5rem] shadow-sm overflow-hidden"
                    >
                        <table className="w-full">
                            <thead>
                                <tr className="border-b border-border bg-muted/10">
                                    <th className="px-8 py-6 text-left text-[10px] font-black uppercase tracking-[0.2em] text-muted-foreground">Driver Profile</th>
                                    <th className="px-8 py-6 text-left text-[10px] font-black uppercase tracking-[0.2em] text-muted-foreground">Contact</th>
                                    <th className="px-8 py-6 text-left text-[10px] font-black uppercase tracking-[0.2em] text-muted-foreground">Current Duty</th>
                                    <th className="px-8 py-6 text-left text-[10px] font-black uppercase tracking-[0.2em] text-muted-foreground">Rating</th>
                                    <th className="px-8 py-6 text-right text-[10px] font-black uppercase tracking-[0.2em] text-muted-foreground">Actions</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-border/50">
                                 {drivers.map((driver) => (
                                    <tr key={driver._id} className="hover:bg-muted/30 transition-colors group">
                                        <td className="px-8 py-6">
                                            <div className="flex items-center gap-4">
                                                <div className="w-11 h-11 rounded-xl overflow-hidden shadow-md">
                                                    <img src={`https://api.dicebear.com/7.x/avataaars/svg?seed=${driver.name}`} alt="" />
                                                </div>
                                                <div>
                                                    <p className="text-sm font-black tracking-tight">{driver.name}</p>
                                                    <p className="text-[10px] font-bold text-muted-foreground uppercase">{driver.licenseId}</p>
                                                </div>
                                            </div>
                                        </td>
                                        <td className="px-8 py-6">
                                            <div className="space-y-1">
                                                <div className="flex items-center gap-2 text-xs font-bold">
                                                    <Phone size={12} className="text-muted-foreground" /> {driver.phone || driver.phoneNo}
                                                </div>
                                                <div className="flex items-center gap-2 text-[10px] font-bold text-muted-foreground">
                                                    <Mail size={12} /> {driver.email || 'driver@yatra.com'}
                                                </div>
                                            </div>
                                        </td>
                                        <td className="px-8 py-6">
                                            <div className="flex flex-col gap-1">
                                                <span className={cn(
                                                    "inline-flex items-center gap-2 px-2 py-0.5 rounded-full text-[9px] font-black uppercase tracking-widest w-fit",
                                                    driver.dutyStatus === 'On-Duty' ? "bg-emerald-500/10 text-emerald-600" : "bg-slate-500/10 text-slate-500"
                                                )}>
                                                    <div className={cn("w-1.5 h-1.5 rounded-full", driver.dutyStatus === 'On-Duty' ? "bg-emerald-500" : "bg-slate-500")} />
                                                    {driver.dutyStatus || 'Off-Duty'}
                                                </span>
                                                <p className="text-xs font-bold tracking-tight pl-2">{driver.busID?.number ? `Bus ${driver.busID.number}` : 'No Bus'}</p>
                                            </div>
                                        </td>
                                        <td className="px-8 py-6">
                                            <div className="flex items-center gap-1">
                                                <Star size={16} className="text-amber-500 fill-amber-500" />
                                                <span className="text-sm font-black tracking-tight">{driver.rating || '4.8'}</span>
                                            </div>
                                        </td>
                                        <td className="px-8 py-6 text-right">
                                            <div className="flex items-center justify-end gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                                                <button className="w-9 h-9 rounded-xl bg-muted flex items-center justify-center text-muted-foreground hover:bg-[#1E3A8A] hover:text-white transition-all shadow-sm">
                                                    <Edit size={16} />
                                                </button>
                                                <button 
                                                    onClick={() => handleDelete(driver._id)}
                                                    className="w-9 h-9 rounded-xl bg-muted flex items-center justify-center text-muted-foreground hover:bg-red-500 hover:text-white transition-all shadow-sm"
                                                >
                                                    <Trash2 size={16} />
                                                </button>
                                            </div>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </motion.div>
                )}
            </AnimatePresence>

            {/* Add Driver Modal */}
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
                            className="bg-card border border-border w-full max-w-2xl rounded-[3rem] shadow-2xl relative z-10 overflow-hidden"
                        >
                            <div className="p-8 border-b border-border flex items-center justify-between bg-muted/20">
                                <div>
                                    <h2 className="text-2xl font-black tracking-tighter">Add New Personnel</h2>
                                    <p className="text-[10px] font-black text-muted-foreground uppercase tracking-widest">Register a new driver to the fleet</p>
                                </div>
                                <button onClick={() => setIsAddModalOpen(false)} className="w-12 h-12 rounded-full hover:bg-muted flex items-center justify-center transition-colors">
                                    <X size={24} />
                                </button>
                            </div>

                            <form onSubmit={handleAddDriver} className="p-8 space-y-6 max-h-[70vh] overflow-y-auto no-scrollbar">
                                <div className="grid grid-cols-2 gap-6">
                                    <div className="space-y-2 col-span-2 sm:col-span-1">
                                        <label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground px-1">Full Name</label>
                                        <input 
                                            required
                                            value={formData.name}
                                            onChange={(e) => setFormData({...formData, name: e.target.value})}
                                            className="w-full h-12 bg-muted/30 border border-border rounded-xl px-4 text-sm font-bold focus:border-[#1E3A8A] outline-none transition-all"
                                            placeholder="John Doe"
                                        />
                                    </div>
                                    <div className="space-y-2 col-span-2 sm:col-span-1">
                                        <label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground px-1">License ID</label>
                                        <input 
                                            required
                                            value={formData.licenseId}
                                            onChange={(e) => setFormData({...formData, licenseId: e.target.value})}
                                            className="w-full h-12 bg-muted/30 border border-border rounded-xl px-4 text-sm font-bold focus:border-[#1E3A8A] outline-none transition-all"
                                            placeholder="DL-1234567890"
                                        />
                                    </div>
                                    <div className="space-y-2 col-span-2 sm:col-span-1">
                                        <label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground px-1">Email Address</label>
                                        <input 
                                            required
                                            type="email"
                                            value={formData.email}
                                            onChange={(e) => setFormData({...formData, email: e.target.value})}
                                            className="w-full h-12 bg-muted/30 border border-border rounded-xl px-4 text-sm font-bold focus:border-[#1E3A8A] outline-none transition-all"
                                            placeholder="john@yatra.com"
                                        />
                                    </div>
                                    <div className="space-y-2 col-span-2 sm:col-span-1">
                                        <label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground px-1">Phone Number</label>
                                        <input 
                                            required
                                            value={formData.phone}
                                            onChange={(e) => setFormData({...formData, phone: e.target.value})}
                                            className="w-full h-12 bg-muted/30 border border-border rounded-xl px-4 text-sm font-bold focus:border-[#1E3A8A] outline-none transition-all"
                                            placeholder="9876543210"
                                        />
                                    </div>
                                    <div className="space-y-2 col-span-2 sm:col-span-1">
                                        <label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground px-1">Assign Bus</label>
                                        <select 
                                            value={formData.busID}
                                            onChange={(e) => setFormData({...formData, busID: e.target.value})}
                                            className="w-full h-12 bg-muted/30 border border-border rounded-xl px-4 text-sm font-bold focus:border-[#1E3A8A] outline-none transition-all appearance-none"
                                        >
                                            <option value="">Select Bus</option>
                                            {buses.map(bus => (
                                                <option key={bus._id} value={bus._id}>Bus {bus.number}</option>
                                            ))}
                                        </select>
                                    </div>
                                    <div className="space-y-2 col-span-2 sm:col-span-1">
                                        <label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground px-1">Assign Route</label>
                                        <select 
                                            value={formData.routeID}
                                            onChange={(e) => setFormData({...formData, routeID: e.target.value})}
                                            className="w-full h-12 bg-muted/30 border border-border rounded-xl px-4 text-sm font-bold focus:border-[#1E3A8A] outline-none transition-all appearance-none"
                                        >
                                            <option value="">Select Route</option>
                                            {routes.map(route => (
                                                <option key={route._id} value={route._id}>{route.name || route.code}</option>
                                            ))}
                                        </select>
                                    </div>
                                </div>

                                <button 
                                    type="submit"
                                    className="w-full h-16 bg-[#1E3A8A] text-white rounded-2xl text-[10px] font-black uppercase tracking-[0.2em] shadow-2xl shadow-[#1E3A8A]/30 flex items-center justify-center gap-3 hover:translate-y-[-2px] transition-all active:scale-95 mt-4"
                                >
                                    <Check size={20} /> Register Driver
                                </button>
                            </form>
                        </motion.div>
                    </div>
                )}
            </AnimatePresence>
        </div>
    );
};

export default DriverManagementScreen;
