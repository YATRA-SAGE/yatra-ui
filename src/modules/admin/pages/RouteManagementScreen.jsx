import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
    Plus,
    Search,
    Route as RouteIcon,
    MapPin,
    ArrowRight,
    Clock,
    Navigation,
    MoreVertical,
    ChevronRight,
    Map,
    X,
    Check,
    Trash2,
    Settings
} from 'lucide-react';
import { routeApi, stopApi } from '../../../lib/api';
import { cn } from '../lib/utils';
import toast from 'react-hot-toast';

const RouteManagementScreen = () => {
    const [routeList, setRouteList] = useState([]);
    const [selectedRoute, setSelectedRoute] = useState(null);
    const [searchQuery, setSearchQuery] = useState('');
    const [isLoading, setIsLoading] = useState(true);
    
    // Modal & Selection States
    const [isAddModalOpen, setIsAddModalOpen] = useState(false);
    const [isEditModalOpen, setIsEditModalOpen] = useState(false);
    const [allStops, setAllStops] = useState([]);
    const [editingRoute, setEditingRoute] = useState(null);

    // Form State
    const [formData, setFormData] = useState({
        name: '',
        code: '',
        distance: '',
        totalTime: '',
        stops: [] // Array of { stopId, timeOffset }
    });

    const fetchRoutes = async () => {
        try {
            const response = await routeApi.getAll();
            const data = response.data.routes || response.data;
            const routes = Array.isArray(data) ? data : [];
            setRouteList(routes);
            if (routes.length > 0 && !selectedRoute) {
                setSelectedRoute(routes[0]);
            }
        } catch (err) {
            console.error('Failed to fetch routes', err);
        } finally {
            setIsLoading(false);
        }
    };

    const fetchStops = async () => {
        try {
            const response = await stopApi.getAll();
            setAllStops(response.data.stops || []);
        } catch (err) {
            console.error('Failed to fetch stops', err);
        }
    };

    useEffect(() => {
        fetchRoutes();
        fetchStops();
    }, []);

    const routes = routeList.filter(r =>
        (r.name || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
        (r.code || '').toLowerCase().includes(searchQuery.toLowerCase())
    );

    const handleAddRoute = async (e) => {
        e.preventDefault();
        try {
            await routeApi.create(formData);
            toast.success('Route created successfully');
            setIsAddModalOpen(false);
            setFormData({ name: '', code: '', distance: '', totalTime: '', stops: [] });
            fetchRoutes();
        } catch (err) {
            toast.error(err.response?.data?.error || 'Failed to create route');
        }
    };

    const handleEditRoute = async (e) => {
        e.preventDefault();
        try {
            await routeApi.update(editingRoute._id, formData);
            toast.success('Route updated successfully');
            setIsEditModalOpen(false);
            setEditingRoute(null);
            fetchRoutes();
        } catch (err) {
            toast.error(err.response?.data?.error || 'Failed to update route');
        }
    };

    const openEditModal = (route) => {
        setEditingRoute(route);
        setFormData({
            name: route.name,
            code: route.code,
            distance: route.distance || '',
            totalTime: route.totalTime || '',
            stops: route.stops ? route.stops.map(s => ({ stopId: s.stopId?._id || s.stopId, timeOffset: s.timeOffset || '' })) : []
        });
        setIsEditModalOpen(true);
    };

    const handleDelete = async (id) => {
        if (window.confirm('Are you sure you want to delete this route?')) {
            try {
                await routeApi.delete(id);
                toast.success('Route deleted successfully');
                fetchRoutes();
                if (selectedRoute?._id === id) setSelectedRoute(null);
            } catch (err) {
                toast.error('Failed to delete route');
            }
        }
    };

    const addStopToRoute = (stopId) => {
        if (!formData.stops.find(s => s.stopId === stopId)) {
            setFormData({
                ...formData,
                stops: [...formData.stops, { stopId, timeOffset: '' }]
            });
        }
    };

    const removeStopFromRoute = (stopId) => {
        setFormData({
            ...formData,
            stops: formData.stops.filter(s => s.stopId !== stopId)
        });
    };

    return (
        <div className="h-[calc(100vh-80px)] flex relative overflow-hidden">
            {/* Left Sidebar: Route List */}
            <div className="w-96 bg-card border-r border-border h-full flex flex-col z-10 shadow-xl overflow-hidden">
                <div className="p-8 border-b border-border bg-muted/20">
                    <div className="flex items-center justify-between mb-6">
                        <div>
                            <h2 className="text-2xl font-black tracking-tighter">Routes</h2>
                            <p className="text-[10px] font-black text-muted-foreground uppercase tracking-widest mt-1">Manage network lines</p>
                        </div>
                        <button 
                            onClick={() => {
                                setFormData({ name: '', code: '', distance: '', totalTime: '', stops: [] });
                                setIsAddModalOpen(true);
                            }}
                            className="w-10 h-10 rounded-xl bg-[#1E3A8A] text-white flex items-center justify-center shadow-lg hover:scale-110 transition-all active:scale-95"
                        >
                            <Plus size={20} />
                        </button>
                    </div>
                    <div className="relative">
                        <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-muted-foreground" size={16} />
                        <input
                            type="text"
                            placeholder="Search routes..."
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            className="w-full h-12 bg-background border border-border rounded-2xl pl-12 pr-4 text-xs font-bold outline-none focus:border-[#1E3A8A] transition-all"
                        />
                    </div>
                </div>

                <div className="flex-1 overflow-y-auto p-4 space-y-3 no-scrollbar pb-20">
                    {routes.map((route) => (
                        <motion.button
                            key={route._id}
                            onClick={() => setSelectedRoute(route)}
                            className={cn(
                                "w-full text-left p-6 rounded-[2rem] border transition-all duration-300 group relative overflow-hidden",
                                selectedRoute?._id === route._id
                                    ? "bg-[#1E3A8A] border-[#1E3A8A] shadow-xl shadow-[#1E3A8A]/20"
                                    : "bg-background border-border hover:bg-muted/50"
                            )}
                        >
                            {selectedRoute?._id === route._id && (
                                <div className="absolute top-0 right-0 p-4 opacity-10">
                                    <RouteIcon size={60} className="text-white" />
                                </div>
                            )}

                            <div className="flex items-center justify-between mb-4">
                                <div className={cn(
                                    "px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-widest",
                                    selectedRoute?._id === route._id ? "bg-white/20 text-white" : "bg-[#1E3A8A]/10 text-[#1E3A8A]"
                                )}>
                                    {route.code}
                                </div>
                                <div className={cn(
                                    "flex items-center gap-1 text-[10px] font-bold uppercase",
                                    selectedRoute?._id === route._id ? "text-blue-200" : "text-muted-foreground"
                                )}>
                                    <Clock size={12} /> {route.totalTime || 'N/A'}
                                </div>
                            </div>

                            <h3 className={cn(
                                "text-lg font-black tracking-tight mb-2",
                                selectedRoute?._id === route._id ? "text-white" : "text-foreground"
                            )}>
                                {route.name}
                            </h3>

                            <div className="flex items-center gap-3">
                                <div className={cn(
                                    "flex items-center gap-1 text-[10px] font-bold uppercase",
                                    selectedRoute?._id === route._id ? "text-white/60" : "text-muted-foreground"
                                )}>
                                    <MapPin size={12} /> {route.stops?.length || 0} Stops
                                </div>
                                <div className={cn("w-1 h-1 rounded-full", selectedRoute?._id === route._id ? "bg-white/30" : "bg-border")} />
                                <div className={cn(
                                    "flex items-center gap-1 text-[10px] font-bold uppercase",
                                    selectedRoute?._id === route._id ? "text-white/60" : "text-muted-foreground"
                                )}>
                                    <Navigation size={12} /> {route.distance || 'N/A'}
                                </div>
                            </div>
                        </motion.button>
                    ))}
                </div>
            </div>

            {/* Right Side: Route Details & Timeline */}
            <div className="flex-1 overflow-y-auto bg-muted/10 p-12 space-y-8 no-scrollbar">
                <AnimatePresence mode="wait">
                    {selectedRoute ? (
                        <motion.div
                            key={selectedRoute._id}
                            initial={{ opacity: 0, x: 20 }}
                            animate={{ opacity: 1, x: 0 }}
                            exit={{ opacity: 0, x: -20 }}
                            className="space-y-12"
                        >
                            {/* Route Overview Header */}
                            <div className="flex items-end justify-between">
                                <div>
                                    <div className="flex items-center gap-4 mb-4">
                                        <div className="w-16 h-16 rounded-[2rem] bg-[#1E3A8A] flex items-center justify-center text-white shadow-2xl">
                                            <RouteIcon size={32} />
                                        </div>
                                        <div>
                                            <h2 className="text-4xl font-black tracking-tighter">{selectedRoute.name}</h2>
                                            <p className="text-sm font-bold text-muted-foreground uppercase tracking-[0.2em]">{selectedRoute.code} Dashboard</p>
                                        </div>
                                    </div>
                                    <div className="flex items-center gap-6 text-sm">
                                        <div className="flex items-center gap-2">
                                            <span className="text-muted-foreground font-black text-[10px] uppercase tracking-widest text-xs">Origin:</span>
                                            <span className="font-bold">{selectedRoute.stops?.[0]?.stopId?.name || 'Start Point'}</span>
                                        </div>
                                        <ArrowRight className="text-muted-foreground" size={16} />
                                        <div className="flex items-center gap-2">
                                            <span className="text-muted-foreground font-black text-[10px] uppercase tracking-widest text-xs">Destination:</span>
                                            <span className="font-bold">{selectedRoute.stops?.[selectedRoute.stops.length - 1]?.stopId?.name || 'End Point'}</span>
                                        </div>
                                    </div>
                                </div>
                                <div className="flex items-center gap-4 pb-2">
                                    <button 
                                        onClick={() => openEditModal(selectedRoute)}
                                        className="h-14 px-8 rounded-2xl bg-white border border-border font-black text-xs uppercase tracking-widest hover:bg-muted transition-all active:scale-95 shadow-sm"
                                    >
                                        Edit Alignment
                                    </button>
                                    <button 
                                        onClick={() => handleDelete(selectedRoute._id)}
                                        className="h-14 w-14 rounded-2xl bg-red-50 text-red-600 border border-red-100 flex items-center justify-center hover:bg-red-600 hover:text-white transition-all active:scale-95"
                                    >
                                        <Trash2 size={20} />
                                    </button>
                                </div>
                            </div>

                            {/* Stop Timeline */}
                            <div className="bg-card border border-border rounded-[3rem] p-12 shadow-sm">
                                <h3 className="text-sm font-black uppercase tracking-widest text-muted-foreground mb-12 flex items-center gap-3">
                                    <div className="w-8 h-8 rounded-xl bg-[#1E3A8A]/10 flex items-center justify-center text-[#1E3A8A]">
                                        <MapPin size={18} />
                                    </div>
                                    Stop Sequence & Timing
                                </h3>

                                <div className="relative">
                                    <div className="absolute left-6 top-2 bottom-2 w-1 bg-gradient-to-b from-[#1E3A8A] via-blue-400 to-[#1E3A8A]/20 rounded-full" />

                                    <div className="space-y-12 relative z-10">
                                        {Array.isArray(selectedRoute.stops) && selectedRoute.stops.map((item, i) => (
                                            <motion.div
                                                key={i}
                                                initial={{ opacity: 0, x: -20 }}
                                                animate={{ opacity: 1, x: 0 }}
                                                transition={{ delay: i * 0.1 }}
                                                className="flex items-start gap-8 group"
                                            >
                                                <div className="relative">
                                                    <div className={cn(
                                                        "w-12 h-12 rounded-2xl flex items-center justify-center shadow-lg transition-all duration-300 group-hover:scale-110",
                                                        i === 0 ? "bg-[#1E3A8A] text-white scale-110" : "bg-card border-4 border-white dark:border-slate-900 shadow-md text-muted-foreground group-hover:bg-[#1E3A8A] group-hover:text-white"
                                                    )}>
                                                        {i === 0 ? <Navigation size={20} /> : <span className="text-xs font-black">{i + 1}</span>}
                                                    </div>
                                                </div>

                                                <div className="flex-1 bg-muted/30 hover:bg-muted/50 border border-border/50 rounded-[2rem] p-6 transition-all group-hover:shadow-md flex items-center justify-between">
                                                    <div>
                                                        <h4 className="text-xl font-black tracking-tight mb-1">{item.stopId?.name || 'Station Point'}</h4>
                                                        <div className="flex items-center gap-4">
                                                            <p className="text-[10px] font-black text-muted-foreground uppercase tracking-widest flex items-center gap-1.5">
                                                                <Clock size={12} /> ATA: {item.timeOffset || '+0m'}
                                                            </p>
                                                            <span className="w-1 h-1 rounded-full bg-border" />
                                                            <p className="text-[10px] font-black text-blue-600 uppercase tracking-widest">
                                                                Station: {item.stopId?.code || 'S-XX'}
                                                            </p>
                                                        </div>
                                                    </div>
                                                </div>
                                            </motion.div>
                                        ))}
                                    </div>
                                </div>
                            </div>
                        </motion.div>
                    ) : (
                        <div className="h-full flex flex-col items-center justify-center text-center py-20">
                            <div className="w-24 h-24 rounded-[2rem] bg-muted/50 flex items-center justify-center text-muted-foreground mb-6">
                                <RouteIcon size={48} />
                            </div>
                            <h3 className="text-2xl font-black tracking-tighter mb-2">Select a Route</h3>
                            <p className="text-muted-foreground font-bold text-sm max-w-xs uppercase tracking-widest text-[10px]">Pick a route from the list to manage its configuration</p>
                        </div>
                    )}
                </AnimatePresence>
            </div>

            {/* Modals */}
            <AnimatePresence>
                {(isAddModalOpen || isEditModalOpen) && (
                    <div className="fixed inset-0 z-[100] flex items-center justify-center p-6">
                        <motion.div 
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            onClick={() => {
                                setIsAddModalOpen(false);
                                setIsEditModalOpen(false);
                            }}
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
                                    <h2 className="text-2xl font-black tracking-tighter">
                                        {isAddModalOpen ? 'New Route Alignment' : 'Edit Route Configuration'}
                                    </h2>
                                    <p className="text-[10px] font-black text-muted-foreground uppercase tracking-widest">
                                        {isAddModalOpen ? 'Define a new path in the network' : `Updating ${editingRoute?.name}`}
                                    </p>
                                </div>
                                <button onClick={() => {
                                    setIsAddModalOpen(false);
                                    setIsEditModalOpen(false);
                                }} className="w-10 h-10 rounded-full hover:bg-muted flex items-center justify-center">
                                    <X size={24} />
                                </button>
                            </div>

                            <form onSubmit={isAddModalOpen ? handleAddRoute : handleEditRoute} className="flex-1 overflow-hidden flex flex-col">
                                <div className="p-8 overflow-y-auto no-scrollbar flex-1 space-y-8">
                                    {/* Basic Info */}
                                    <div className="grid grid-cols-2 gap-6">
                                        <div className="space-y-2">
                                            <label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground pl-1">Route Name</label>
                                            <input 
                                                required
                                                value={formData.name}
                                                onChange={(e) => setFormData({...formData, name: e.target.value})}
                                                className="w-full h-12 bg-muted/30 border border-border rounded-xl px-4 text-sm font-bold focus:border-[#1E3A8A] outline-none transition-all"
                                                placeholder="e.g. North Loop Express"
                                            />
                                        </div>
                                        <div className="space-y-2">
                                            <label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground pl-1">Route Code</label>
                                            <input 
                                                required
                                                value={formData.code}
                                                onChange={(e) => setFormData({...formData, code: e.target.value})}
                                                className="w-full h-12 bg-muted/30 border border-border rounded-xl px-4 text-sm font-bold focus:border-[#1E3A8A] outline-none transition-all"
                                                placeholder="e.g. NL-101"
                                            />
                                        </div>
                                        <div className="space-y-2">
                                            <label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground pl-1">Distance (km)</label>
                                            <input 
                                                value={formData.distance}
                                                onChange={(e) => setFormData({...formData, distance: e.target.value})}
                                                className="w-full h-12 bg-muted/30 border border-border rounded-xl px-4 text-sm font-bold focus:border-[#1E3A8A] outline-none transition-all"
                                                placeholder="12.5km"
                                            />
                                        </div>
                                        <div className="space-y-2">
                                            <label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground pl-1">Total Duration</label>
                                            <input 
                                                value={formData.totalTime}
                                                onChange={(e) => setFormData({...formData, totalTime: e.target.value})}
                                                className="w-full h-12 bg-muted/30 border border-border rounded-xl px-4 text-sm font-bold focus:border-[#1E3A8A] outline-none transition-all"
                                                placeholder="45m"
                                            />
                                        </div>
                                    </div>

                                    {/* Stop Management */}
                                    <div className="space-y-6">
                                        <div className="flex items-center justify-between">
                                            <h3 className="text-xs font-black uppercase tracking-widest text-[#1E3A8A] mb-2 flex items-center gap-2">
                                                <MapPin size={16} /> Selected Stops Sequence
                                            </h3>
                                        </div>

                                        <div className="space-y-4">
                                            {formData.stops.map((stopItem, index) => {
                                                const stopDetails = allStops.find(s => s._id === stopItem.stopId);
                                                return (
                                                    <div key={index} className="flex items-center gap-4 p-4 bg-muted/20 border border-border rounded-2xl group">
                                                        <div className="w-8 h-8 rounded-lg bg-[#1E3A8A] text-white flex items-center justify-center text-xs font-black">
                                                            {index + 1}
                                                        </div>
                                                        <div className="flex-1">
                                                            <p className="text-sm font-bold">{stopDetails?.name || 'Unknown Stop'}</p>
                                                            <p className="text-[10px] text-muted-foreground font-black uppercase">{stopDetails?.code}</p>
                                                        </div>
                                                        <div className="flex items-center gap-2">
                                                            <div className="flex items-center bg-background border border-border rounded-lg px-2">
                                                                <Clock size={12} className="text-muted-foreground mr-1" />
                                                                <input 
                                                                    placeholder="+0m"
                                                                    value={stopItem.timeOffset}
                                                                    onChange={(e) => {
                                                                        const newStops = [...formData.stops];
                                                                        newStops[index].timeOffset = e.target.value;
                                                                        setFormData({...formData, stops: newStops});
                                                                    }}
                                                                    className="w-16 h-8 text-xs font-bold outline-none bg-transparent"
                                                                />
                                                            </div>
                                                            <button 
                                                                type="button"
                                                                onClick={() => removeStopFromRoute(stopItem.stopId)}
                                                                className="w-8 h-8 rounded-lg bg-red-50 text-red-500 flex items-center justify-center hover:bg-red-500 hover:text-white transition-all"
                                                            >
                                                                <Trash2 size={14} />
                                                            </button>
                                                        </div>
                                                    </div>
                                                );
                                            })}
                                        </div>

                                        {/* Dropdown to add more stops */}
                                        <div className="space-y-2 pt-2">
                                            <label className="text-[10px] font-black uppercase tracking-widest text-[#1E3A8A] pl-1">Add Station to Path</label>
                                            <select 
                                                onChange={(e) => {
                                                    if (e.target.value) {
                                                        addStopToRoute(e.target.value);
                                                        e.target.value = '';
                                                    }
                                                }}
                                                className="w-full h-12 bg-background border-2 border-dashed border-border rounded-2xl px-4 text-xs font-black text-muted-foreground uppercase tracking-widest cursor-pointer hover:border-[#1E3A8A] hover:text-[#1E3A8A] transition-all outline-none"
                                            >
                                                <option value="">Select a station to insert...</option>
                                                {allStops.filter(s => !formData.stops.find(fs => fs.stopId === s._id)).map(stop => (
                                                    <option key={stop._id} value={stop._id}>{stop.name} ({stop.code})</option>
                                                ))}
                                            </select>
                                        </div>
                                    </div>
                                </div>

                                <div className="p-8 border-t border-border flex-shrink-0">
                                    <button 
                                        type="submit"
                                        className="w-full h-14 bg-[#1E3A8A] text-white rounded-2xl text-[10px] font-black uppercase tracking-[0.2em] shadow-xl shadow-[#1E3A8A]/20 flex items-center justify-center gap-2 hover:translate-y-[-2px] transition-all active:scale-95"
                                    >
                                        <Check size={20} /> {isAddModalOpen ? 'Initialize Route Alignment' : 'Commit Configuration Changes'}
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

export default RouteManagementScreen;
