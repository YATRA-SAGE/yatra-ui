import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
    Plus,
    Search,
    MapPin,
    Navigation,
    MoreVertical,
    Edit,
    Trash2,
    ExternalLink,
    Map as MapIcon,
    Layers,
    Link as LinkIcon,
    X,
    Check
} from 'lucide-react';
import { cn } from '../lib/utils';
import { stopApi } from '../../../lib/api';
import toast from 'react-hot-toast';

const StopManagementScreen = () => {
    const [searchQuery, setSearchQuery] = useState('');
    const [stopsList, setStopsList] = useState([]);
    const [selectedStop, setSelectedStop] = useState(null);
    const [isLoading, setIsLoading] = useState(true);
    
    // Modal States
    const [isAddModalOpen, setIsAddModalOpen] = useState(false);
    const [isEditModalOpen, setIsEditModalOpen] = useState(false);
    const [editingStop, setEditingStop] = useState(null);

    // Form State
    const [formData, setFormData] = useState({
        name: '',
        code: '',
        latitude: '',
        longitude: '',
        sector: ''
    });

    const fetchStops = async () => {
        try {
            const response = await stopApi.getAll();
            const data = response.data.stops || [];
            setStopsList(data);
            if (data.length > 0 && !selectedStop) {
                setSelectedStop(data[0]);
            }
        } catch (err) {
            console.error('Failed to fetch stops', err);
            toast.error('Failed to load stops');
        } finally {
            setIsLoading(false);
        }
    };

    useEffect(() => {
        fetchStops();
    }, []);

    const stops = stopsList.filter(stop =>
        (stop.name || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
        (stop.code || '').toLowerCase().includes(searchQuery.toLowerCase())
    );

    const handleAddStop = async (e) => {
        e.preventDefault();
        try {
            const payload = {
                ...formData,
                latitude: parseFloat(formData.latitude),
                longitude: parseFloat(formData.longitude)
            };
            await stopApi.create(payload);
            toast.success('Stop added successfully');
            setIsAddModalOpen(false);
            setFormData({ name: '', code: '', latitude: '', longitude: '', sector: '' });
            fetchStops();
        } catch (err) {
            toast.error(err.response?.data?.error || 'Failed to add stop');
        }
    };

    const handleEditStop = async (e) => {
        e.preventDefault();
        try {
            const payload = {
                ...formData,
                latitude: parseFloat(formData.latitude),
                longitude: parseFloat(formData.longitude)
            };
            await stopApi.update(editingStop._id, payload);
            toast.success('Stop updated successfully');
            setIsEditModalOpen(false);
            setEditingStop(null);
            setFormData({ name: '', code: '', latitude: '', longitude: '', sector: '' });
            fetchStops();
        } catch (err) {
            toast.error(err.response?.data?.error || 'Failed to update stop');
        }
    };

    const openEditModal = (stop) => {
        setEditingStop(stop);
        setFormData({
            name: stop.name,
            code: stop.code,
            latitude: stop.latitude,
            longitude: stop.longitude,
            sector: stop.sector || ''
        });
        setIsEditModalOpen(true);
    };

    const handleDelete = async (id) => {
        if (window.confirm('Are you sure you want to delete this stop?')) {
            try {
                await stopApi.delete(id);
                toast.success('Stop deleted successfully');
                fetchStops();
                if (selectedStop?._id === id) {
                    setSelectedStop(null);
                }
            } catch (err) {
                toast.error('Failed to delete stop');
            }
        }
    };

    return (
        <div className="p-8 space-y-8 pb-12">
            {/* Header */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                    <h1 className="text-3xl font-black tracking-tighter text-foreground">Stop Management</h1>
                    <p className="text-muted-foreground font-bold text-sm uppercase tracking-widest text-[10px]">Configure geo-coordinates and station linking</p>
                </div>
                <div className="flex items-center gap-3">
                    <button 
                        onClick={() => {
                            setFormData({ name: '', code: '', latitude: '', longitude: '', sector: '' });
                            setIsAddModalOpen(true);
                        }}
                        className="h-12 px-6 rounded-2xl bg-[#1E3A8A] text-white flex items-center gap-2 text-xs font-black uppercase tracking-widest hover:bg-[#1E3A8A]/90 transition-all shadow-xl shadow-[#1E3A8A]/20 active:scale-95"
                    >
                        <Plus size={18} /> Add New Stop
                    </button>
                </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                {/* Left Column: List and Management */}
                <div className="lg:col-span-2 space-y-6">
                    <div className="bg-card border border-border rounded-[2.5rem] shadow-sm overflow-hidden flex flex-col">
                        <div className="p-6 border-b border-border bg-muted/20 flex flex-col md:flex-row md:items-center justify-between gap-4">
                            <div className="relative flex-1">
                                <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-muted-foreground" size={18} />
                                <input
                                    type="text"
                                    placeholder="Search stops by name or code..."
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
                                        <th className="px-6 py-5 text-left text-[10px] font-black uppercase tracking-[0.2em] text-muted-foreground">Stop Details</th>
                                        <th className="px-6 py-5 text-left text-[10px] font-black uppercase tracking-[0.2em] text-muted-foreground">Coordinates</th>
                                        <th className="px-6 py-5 text-left text-[10px] font-black uppercase tracking-[0.2em] text-muted-foreground">Routes</th>
                                        <th className="px-6 py-5 text-right text-[10px] font-black uppercase tracking-[0.2em] text-muted-foreground">Actions</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-border/50">
                                    {stops.length === 0 && !isLoading ? (
                                        <tr>
                                            <td colSpan={4} className="px-6 py-20 text-center text-muted-foreground font-bold">
                                                No stops found. Add your first stop!
                                            </td>
                                        </tr>
                                    ) : stops.map((stop, i) => (
                                        <motion.tr
                                            key={stop._id}
                                            initial={{ opacity: 0, y: 10 }}
                                            animate={{ opacity: 1, y: 0 }}
                                            transition={{ delay: i * 0.05 }}
                                            onClick={() => setSelectedStop(stop)}
                                            className={cn(
                                                "group cursor-pointer transition-all",
                                                selectedStop?._id === stop._id ? "bg-[#1E3A8A]/5" : "hover:bg-muted/30"
                                            )}
                                        >
                                            <td className="px-6 py-6">
                                                <div className="flex items-center gap-4">
                                                    <div className={cn(
                                                        "w-10 h-10 rounded-xl flex items-center justify-center transition-colors",
                                                        selectedStop?._id === stop._id ? "bg-[#1E3A8A] text-white" : "bg-muted text-muted-foreground"
                                                    )}>
                                                        <MapPin size={20} />
                                                    </div>
                                                    <div>
                                                        <p className="text-sm font-black tracking-tight">{stop.name}</p>
                                                        <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest">{stop.code}</p>
                                                    </div>
                                                </div>
                                            </td>
                                            <td className="px-6 py-6">
                                                <p className="text-xs font-bold text-muted-foreground tracking-tight">{stop.latitude}, {stop.longitude}</p>
                                            </td>
                                            <td className="px-6 py-6">
                                                <div className="flex flex-wrap gap-1">
                                                    <span className="px-2 py-0.5 rounded-md bg-[#1E3A8A]/10 text-[#1E3A8A] text-[9px] font-black">
                                                        {stop.activeRoutes || 0} Routes
                                                    </span>
                                                </div>
                                            </td>
                                            <td className="px-6 py-6 text-right">
                                                <div className="flex items-center justify-end gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                                                    <button 
                                                        onClick={(e) => { e.stopPropagation(); openEditModal(stop); }}
                                                        className="w-8 h-8 rounded-lg flex items-center justify-center bg-muted text-muted-foreground hover:bg-[#1E3A8A] hover:text-white transition-all shadow-sm active:scale-90"
                                                    >
                                                        <Edit size={14} />
                                                    </button>
                                                    <button 
                                                        onClick={(e) => { e.stopPropagation(); handleDelete(stop._id); }}
                                                        className="w-8 h-8 rounded-lg flex items-center justify-center bg-muted text-muted-foreground hover:bg-red-500 hover:text-white transition-all shadow-sm active:scale-90"
                                                    >
                                                        <Trash2 size={14} />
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

                {/* Right Column: Preview & Details */}
                <div className="space-y-6">
                    <AnimatePresence mode="wait">
                        {selectedStop ? (
                            <motion.div
                                key={selectedStop._id}
                                initial={{ opacity: 0, scale: 0.95 }}
                                animate={{ opacity: 1, scale: 1 }}
                                exit={{ opacity: 0, scale: 0.95 }}
                                className="space-y-6 sticky top-28"
                            >
                                {/* Mini Map Preview */}
                                <div className="bg-card border border-border rounded-[2.5rem] overflow-hidden shadow-xl aspect-square relative group">
                                    <div className="absolute inset-0 bg-slate-100 dark:bg-slate-900 overflow-hidden">
                                        <div className="absolute inset-0 opacity-20 dark:opacity-10"
                                            style={{
                                                backgroundImage: `radial-gradient(#1E3A8A 1px, transparent 1px)`,
                                                backgroundSize: '30px 30px'
                                            }}
                                        />
                                        <div className="absolute inset-0 flex items-center justify-center">
                                            <div className="relative">
                                                <div className="absolute inset-0 bg-blue-500/20 rounded-full animate-ping scale-[3]" />
                                                <div className="w-12 h-12 rounded-[1.5rem] bg-[#1E3A8A] shadow-2xl flex items-center justify-center text-white relative z-10 border-4 border-white dark:border-slate-800">
                                                    <MapPin size={24} />
                                                </div>
                                            </div>
                                        </div>
                                    </div>

                                    <div className="absolute top-6 left-6 right-6 flex items-center justify-between pointer-events-none">
                                        <div className="px-4 py-2 bg-black/80 backdrop-blur-md rounded-xl text-white text-[10px] font-black uppercase tracking-[0.2em]">
                                            Live Coordinates
                                        </div>
                                        <button className="w-12 h-12 rounded-2xl bg-white shadow-xl flex items-center justify-center text-[#1E3A8A] pointer-events-auto hover:scale-110 transition-all active:scale-95">
                                            <ExternalLink size={20} />
                                        </button>
                                    </div>

                                    <div className="absolute bottom-0 left-0 right-0 p-8 bg-gradient-to-t from-black/80 to-transparent text-white pt-20">
                                        <h3 className="text-2xl font-black tracking-tighter mb-1">{selectedStop.name}</h3>
                                        <p className="text-xs font-bold text-white/60 tracking-widest uppercase">{selectedStop.code} Sector</p>
                                    </div>
                                </div>

                                {/* Station Configuration */}
                                <div className="bg-card border border-border rounded-[2.5rem] p-8 shadow-sm space-y-8">
                                    <div className="flex items-center justify-between">
                                        <h4 className="text-[10px] font-black text-muted-foreground uppercase tracking-widest flex items-center gap-2">
                                            <LinkIcon size={14} className="text-[#1E3A8A]" /> Network Links
                                        </h4>
                                        <button className="text-[10px] font-black text-[#1E3A8A] uppercase hover:underline">Configure</button>
                                    </div>

                                    <div className="space-y-4">
                                        {['Primary Hub', 'Verified Station', 'ADA Compliant'].map(tag => (
                                            <div key={tag} className="flex items-center justify-between p-4 bg-muted/50 rounded-2xl border border-border/50">
                                                <span className="text-xs font-bold text-foreground">{tag}</span>
                                                <div className={cn(
                                                    "w-10 h-6 rounded-full relative p-1 flex items-center shadow-inner",
                                                    tag === 'ADA Compliant' ? "bg-emerald-500 justify-end" : "bg-muted justify-start"
                                                )}>
                                                    <div className="w-4 h-4 bg-white rounded-full shadow-sm" />
                                                </div>
                                            </div>
                                        ))}
                                    </div>

                                    <button 
                                        onClick={() => openEditModal(selectedStop)}
                                        className="w-full py-4 bg-[#1E3A8A] text-white rounded-2xl text-[10px] font-black uppercase tracking-[0.2em] shadow-lg shadow-[#1E3A8A]/20 hover:scale-102 transition-all active:scale-98"
                                    >
                                        Update Geo-Properties
                                    </button>
                                </div>
                            </motion.div>
                        ) : (
                            <div className="h-full flex flex-col items-center justify-center text-center py-20 grayscale opacity-50">
                                <div className="w-24 h-24 rounded-[2rem] bg-muted/50 flex items-center justify-center text-muted-foreground mb-6">
                                    <MapPin size={48} />
                                </div>
                                <h3 className="text-2xl font-black tracking-tighter mb-2">Select a Stop</h3>
                                <p className="text-muted-foreground font-bold text-sm max-w-xs uppercase tracking-widest text-[10px]">Pick a stop from the list to view its geo-location and details</p>
                            </div>
                        )}
                    </AnimatePresence>
                </div>
            </div>

            {/* Modal Components */}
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
                                setEditingStop(null);
                            }}
                            className="absolute inset-0 bg-black/60 backdrop-blur-md"
                        />
                        <motion.div 
                            initial={{ scale: 0.9, opacity: 0, y: 20 }}
                            animate={{ scale: 1, opacity: 1, y: 0 }}
                            exit={{ scale: 0.9, opacity: 0, y: 20 }}
                            className="bg-card border border-border w-full max-w-lg rounded-[3rem] shadow-2xl relative z-10 overflow-hidden"
                        >
                            <div className="p-8 border-b border-border flex items-center justify-between">
                                <div>
                                    <h2 className="text-2xl font-black tracking-tighter">
                                        {isAddModalOpen ? 'Add New Stop' : 'Edit Stop Properties'}
                                    </h2>
                                    <p className="text-[10px] font-black text-muted-foreground uppercase tracking-widest">
                                        {isAddModalOpen ? 'Register a new station point' : `Updating ${editingStop?.name}`}
                                    </p>
                                </div>
                                <button 
                                    onClick={() => {
                                        setIsAddModalOpen(false);
                                        setIsEditModalOpen(false);
                                        setEditingStop(null);
                                    }} 
                                    className="w-10 h-10 rounded-full hover:bg-muted flex items-center justify-center transition-colors"
                                >
                                    <X size={20} />
                                </button>
                            </div>

                            <form onSubmit={isAddModalOpen ? handleAddStop : handleEditStop} className="p-8 space-y-6">
                                <div className="grid grid-cols-2 gap-4">
                                    <div className="space-y-2 col-span-2">
                                        <label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground px-1">Stop Name</label>
                                        <input 
                                            required
                                            value={formData.name}
                                            onChange={(e) => setFormData({...formData, name: e.target.value})}
                                            className="w-full h-12 bg-muted/30 border border-border rounded-xl px-4 text-sm font-bold focus:border-[#1E3A8A] outline-none transition-all"
                                            placeholder="e.g. City Center Mall"
                                        />
                                    </div>
                                    <div className="space-y-2">
                                        <label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground px-1">Station Code</label>
                                        <input 
                                            required
                                            value={formData.code}
                                            onChange={(e) => setFormData({...formData, code: e.target.value})}
                                            className="w-full h-12 bg-muted/30 border border-border rounded-xl px-4 text-sm font-bold focus:border-[#1E3A8A] outline-none transition-all"
                                            placeholder="e.g. CCM-01"
                                        />
                                    </div>
                                    <div className="space-y-2">
                                        <label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground px-1">Sector/Area</label>
                                        <input 
                                            value={formData.sector}
                                            onChange={(e) => setFormData({...formData, sector: e.target.value})}
                                            className="w-full h-12 bg-muted/30 border border-border rounded-xl px-4 text-sm font-bold focus:border-[#1E3A8A] outline-none transition-all"
                                            placeholder="e.g. Downtown"
                                        />
                                    </div>
                                    <div className="space-y-2">
                                        <label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground px-1">Latitude</label>
                                        <input 
                                            required
                                            type="number"
                                            step="any"
                                            value={formData.latitude}
                                            onChange={(e) => setFormData({...formData, latitude: e.target.value})}
                                            className="w-full h-12 bg-muted/30 border border-border rounded-xl px-4 text-sm font-bold focus:border-[#1E3A8A] outline-none transition-all"
                                            placeholder="28.1234"
                                        />
                                    </div>
                                    <div className="space-y-2">
                                        <label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground px-1">Longitude</label>
                                        <input 
                                            required
                                            type="number"
                                            step="any"
                                            value={formData.longitude}
                                            onChange={(e) => setFormData({...formData, longitude: e.target.value})}
                                            className="w-full h-12 bg-muted/30 border border-border rounded-xl px-4 text-sm font-bold focus:border-[#1E3A8A] outline-none transition-all"
                                            placeholder="77.5678"
                                        />
                                    </div>
                                </div>

                                <button 
                                    type="submit"
                                    className="w-full h-14 bg-[#1E3A8A] text-white rounded-2xl text-xs font-black uppercase tracking-[0.2em] shadow-xl shadow-[#1E3A8A]/20 flex items-center justify-center gap-2 hover:translate-y-[-2px] transition-all active:scale-95 mt-4"
                                >
                                    <Check size={18} /> {isAddModalOpen ? 'Confirm Registration' : 'Save Changes'}
                                </button>
                            </form>
                        </motion.div>
                    </div>
                )}
            </AnimatePresence>
        </div>
    );
};

export default StopManagementScreen;
