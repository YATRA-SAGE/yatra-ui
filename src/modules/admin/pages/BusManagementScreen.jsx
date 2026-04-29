import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
    Plus,
    Search,
    Filter,
    MoreVertical,
    Edit,
    Trash2,
    Settings2,
    CheckCircle2,
    XCircle,
    Bus as BusIcon,
    ArrowUpDown,
    Download,
    X,
    Check
} from 'lucide-react';
import { cn } from '../lib/utils';
import { busApi, routeApi } from '../../../lib/api';
import toast from 'react-hot-toast';

const BusManagementScreen = () => {
    const [busList, setBusList] = useState([]);
    const [isLoading, setIsLoading] = useState(true);
    const [searchQuery, setSearchQuery] = useState('');
    const [selectedRows, setSelectedRows] = useState([]);
    
    // Modal States
    const [isAddModalOpen, setIsAddModalOpen] = useState(false);
    const [isEditModalOpen, setIsEditModalOpen] = useState(false);
    const [editingBus, setEditingBus] = useState(null);
    const [routes, setRoutes] = useState([]);

    // Form State
    const [formData, setFormData] = useState({
        busNumber: '',
        registrationNumber: '',
        deviceID: '',
        routeID: '',
        status: 'Active'
    });

    const fetchBuses = async () => {
        try {
            const response = await busApi.getAll();
            setBusList(response.data.buses || []);
        } catch (err) {
            console.error('Failed to fetch buses', err);
        } finally {
            setIsLoading(false);
        }
    };

    const fetchRoutes = async () => {
        try {
            const response = await routeApi.getAll();
            setRoutes(response.data.routes || response.data || []);
        } catch (err) {
            console.error('Failed to fetch routes', err);
        }
    };

    useEffect(() => {
        fetchBuses();
        fetchRoutes();
    }, []);

    const buses = busList.filter(bus =>
        (bus.busNumber?.toString() || '').includes(searchQuery) ||
        (bus.registrationNumber?.toLowerCase() || '').includes(searchQuery.toLowerCase())
    );

    const toggleRow = (id) => {
        if (selectedRows.includes(id)) {
            setSelectedRows(selectedRows.filter(rowId => rowId !== id));
        } else {
            setSelectedRows([...selectedRows, id]);
        }
    };

    const toggleAll = () => {
        if (selectedRows.length === buses.length) {
            setSelectedRows([]);
        } else {
            setSelectedRows(buses.map(b => b._id));
        }
    };

    const handleAddBus = async (e) => {
        e.preventDefault();
        try {
            await busApi.create(formData);
            toast.success('Bus added to fleet');
            setIsAddModalOpen(false);
            setFormData({ busNumber: '', registrationNumber: '', deviceID: '', routeID: '', status: 'Active' });
            fetchBuses();
        } catch (err) {
            toast.error(err.response?.data?.error || 'Failed to add bus');
        }
    };

    const handleEditBus = async (e) => {
        e.preventDefault();
        try {
            await busApi.update(editingBus._id, formData);
            toast.success('Bus information updated');
            setIsEditModalOpen(false);
            setEditingBus(null);
            fetchBuses();
        } catch (err) {
            toast.error(err.response?.data?.error || 'Failed to update bus');
        }
    };

    const openEditModal = (bus) => {
        setEditingBus(bus);
        setFormData({
            busNumber: bus.busNumber,
            registrationNumber: bus.registrationNumber,
            deviceID: bus.deviceID,
            routeID: bus.routeID?._id || bus.routeID || '',
            status: bus.status || 'Active'
        });
        setIsEditModalOpen(true);
    };

    const handleDelete = async (id) => {
        if (window.confirm('Are you sure you want to delete this bus?')) {
            try {
                await busApi.delete(id);
                toast.success('Bus deleted successfully');
                fetchBuses();
            } catch (err) {
                toast.error('Failed to delete bus');
            }
        }
    };

    return (
        <div className="p-8 space-y-8 pb-12">
            {/* Header */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                    <h1 className="text-3xl font-black tracking-tighter text-foreground">Bus Fleet</h1>
                    <p className="text-muted-foreground font-bold text-sm uppercase tracking-widest text-[10px]">Manage system assets and service status</p>
                </div>
                <div className="flex items-center gap-3">
                    <button className="h-12 px-6 rounded-2xl bg-card border border-border flex items-center gap-2 text-xs font-black uppercase tracking-widest hover:bg-muted transition-all active:scale-95 shadow-sm">
                        <Download size={16} /> Export
                    </button>
                    <button 
                        onClick={() => {
                            setFormData({ busNumber: '', registrationNumber: '', deviceID: '', routeID: '', status: 'Active' });
                            setIsAddModalOpen(true);
                        }}
                        className="h-12 px-6 rounded-2xl bg-[#1E3A8A] text-white flex items-center gap-2 text-xs font-black uppercase tracking-widest hover:bg-[#1E3A8A]/90 transition-all shadow-xl shadow-[#1E3A8A]/20 active:scale-95"
                    >
                        <Plus size={18} /> Add New Bus
                    </button>
                </div>
            </div>

            {/* Content Card */}
            <div className="bg-card border border-border rounded-[2.5rem] shadow-sm overflow-hidden flex flex-col">
                {/* Table Controls */}
                <div className="p-6 border-b border-border bg-muted/20 flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div className="relative flex-1 max-w-md">
                        <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-muted-foreground" size={18} />
                        <input
                            type="text"
                            placeholder="Search by bus number or registration..."
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            className="w-full h-12 bg-background border border-border rounded-2xl pl-12 pr-4 text-sm font-bold outline-none focus:border-[#1E3A8A] transition-all"
                        />
                    </div>
                    <div className="flex items-center gap-3">
                        <button className="h-12 w-12 rounded-2xl bg-background border border-border flex items-center justify-center text-muted-foreground hover:text-[#1E3A8A] transition-all">
                            <Filter size={18} />
                        </button>
                        <button className="h-12 w-12 rounded-2xl bg-background border border-border flex items-center justify-center text-muted-foreground hover:text-[#1E3A8A] transition-all">
                            <Settings2 size={18} />
                        </button>
                    </div>
                </div>

                {/* Table */}
                <div className="overflow-x-auto">
                    <table className="w-full">
                        <thead>
                            <tr className="border-b border-border bg-muted/10">
                                <th className="px-6 py-5 text-left w-12">
                                    <div
                                        onClick={toggleAll}
                                        className={cn(
                                            "w-5 h-5 rounded-md border-2 cursor-pointer flex items-center justify-center transition-all",
                                            selectedRows.length === buses.length && buses.length > 0 ? "bg-[#1E3A8A] border-[#1E3A8A]" : "border-border hover:border-[#1E3A8A]"
                                        )}
                                    >
                                        {selectedRows.length === buses.length && buses.length > 0 && <div className="w-2 h-2 bg-white rounded-sm" />}
                                    </div>
                                </th>
                                <th className="px-6 py-5 text-left">
                                    <div className="flex items-center gap-2 text-[10px] font-black uppercase tracking-[0.2em] text-muted-foreground">
                                        Bus Details <ArrowUpDown size={12} />
                                    </div>
                                </th>
                                <th className="px-6 py-5 text-left">
                                    <div className="flex items-center gap-2 text-[10px] font-black uppercase tracking-[0.2em] text-muted-foreground">
                                        Active Route
                                    </div>
                                </th>
                                <th className="px-6 py-5 text-left">
                                    <div className="flex items-center gap-2 text-[10px] font-black uppercase tracking-[0.2em] text-muted-foreground">
                                        Current Driver
                                    </div>
                                </th>
                                <th className="px-6 py-5 text-left">
                                    <div className="flex items-center gap-2 text-[10px] font-black uppercase tracking-[0.2em] text-muted-foreground">
                                        Status
                                    </div>
                                </th>
                                <th className="px-6 py-5 text-right">
                                    <div className="text-[10px] font-black uppercase tracking-[0.2em] text-muted-foreground pr-4">
                                        Actions
                                    </div>
                                </th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-border/50">
                            {buses.length === 0 && !isLoading ? (
                                <tr>
                                    <td colSpan={6} className="px-6 py-20 text-center text-muted-foreground font-bold">
                                        No buses found in fleet.
                                    </td>
                                </tr>
                            ) : buses.map((bus, i) => (
                                <motion.tr
                                    initial={{ opacity: 0, y: 10 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    transition={{ delay: i * 0.05 }}
                                    key={bus._id}
                                    className={cn(
                                        "group hover:bg-muted/30 transition-colors",
                                        selectedRows.includes(bus._id) ? "bg-[#1E3A8A]/5 shadow-inner" : ""
                                    )}
                                >
                                    <td className="px-6 py-6">
                                        <div
                                            onClick={() => toggleRow(bus._id)}
                                            className={cn(
                                                "w-5 h-5 rounded-md border-2 cursor-pointer flex items-center justify-center transition-all",
                                                selectedRows.includes(bus._id) ? "bg-[#1E3A8A] border-[#1E3A8A]" : "border-border group-hover:border-[#1E3A8A]"
                                            )}
                                        >
                                            {selectedRows.includes(bus._id) && <div className="w-2 h-2 bg-white rounded-sm" />}
                                        </div>
                                    </td>
                                    <td className="px-6 py-6">
                                        <div className="flex items-center gap-4">
                                            <div className="w-10 h-10 rounded-xl bg-[#1E3A8A]/10 flex items-center justify-center text-[#1E3A8A]">
                                                <BusIcon size={20} />
                                            </div>
                                            <div>
                                                <p className="text-sm font-black tracking-tight">Bus {bus.busNumber}</p>
                                                <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest">{bus.registrationNumber || 'N/A'}</p>
                                            </div>
                                        </div>
                                    </td>
                                    <td className="px-6 py-6">
                                        <div className="flex items-center gap-2">
                                            <div className="w-2 h-2 rounded-full bg-blue-500/30" />
                                            <span className="text-xs font-bold tracking-tight">{bus.routeID?.name || 'Unassigned'}</span>
                                        </div>
                                    </td>
                                    <td className="px-6 py-6">
                                        <p className="text-xs font-bold tracking-tight">{bus.driverId?.name || 'No Driver'}</p>
                                    </td>
                                    <td className="px-6 py-6">
                                        <div className={cn(
                                            "inline-flex items-center gap-2 px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-widest",
                                            bus.status === 'Active' ? "bg-emerald-500/10 text-emerald-600" : "bg-red-500/10 text-red-600"
                                        )}>
                                            <div className={cn(
                                                "w-1.5 h-1.5 rounded-full",
                                                bus.status === 'Active' ? "bg-emerald-500" : "bg-red-500"
                                            )} />
                                            {bus.status || 'Active'}
                                        </div>
                                    </td>
                                    <td className="px-6 py-6 text-right">
                                        <div className="flex items-center justify-end gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                                            <button 
                                                onClick={() => openEditModal(bus)}
                                                className="w-8 h-8 rounded-lg flex items-center justify-center bg-muted text-muted-foreground hover:bg-[#1E3A8A] hover:text-white transition-all shadow-sm"
                                            >
                                                <Edit size={14} />
                                            </button>
                                            <button 
                                                onClick={() => handleDelete(bus._id)}
                                                className="w-8 h-8 rounded-lg flex items-center justify-center bg-muted text-muted-foreground hover:bg-red-500 hover:text-white transition-all shadow-sm"
                                            >
                                                <Trash2 size={14} />
                                            </button>
                                            <button className="w-8 h-8 rounded-lg flex items-center justify-center bg-muted text-muted-foreground hover:bg-muted-foreground hover:text-white transition-all shadow-sm">
                                                <MoreVertical size={14} />
                                            </button>
                                        </div>
                                    </td>
                                </motion.tr>
                            ))}
                        </tbody>
                    </table>
                </div>

                {/* Pagination */}
                <div className="p-6 border-t border-border bg-muted/10 flex items-center justify-between">
                    <p className="text-[10px] font-black text-muted-foreground uppercase tracking-widest">
                        Showing <span className="text-foreground">{buses.length}</span> of <span className="text-foreground">{buses.length}</span> buses
                    </p>
                    <div className="flex items-center gap-2">
                        <button className="h-10 px-4 rounded-xl border border-border bg-background text-[10px] font-black uppercase tracking-widest disabled:opacity-50" disabled>
                            Previous
                        </button>
                        <div className="flex items-center gap-1 mx-2">
                            <span className="w-8 h-8 rounded-lg bg-[#1E3A8A] text-white flex items-center justify-center text-[10px] font-black">1</span>
                        </div>
                        <button className="h-10 px-4 rounded-xl border border-border bg-background text-[10px] font-black uppercase tracking-widest disabled:opacity-50" disabled>
                            Next
                        </button>
                    </div>
                </div>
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
                            className="bg-card border border-border w-full max-w-lg rounded-[3rem] shadow-2xl relative z-10 overflow-hidden"
                        >
                            <div className="p-8 border-b border-border flex items-center justify-between">
                                <div>
                                    <h2 className="text-2xl font-black tracking-tighter">
                                        {isAddModalOpen ? 'Add New Bus' : 'Edit Bus Fleet'}
                                    </h2>
                                    <p className="text-[10px] font-black text-muted-foreground uppercase tracking-widest">
                                        {isAddModalOpen ? 'Register a new vehicle' : `Updating Bus ${editingBus?.busNumber}`}
                                    </p>
                                </div>
                                <button onClick={() => {
                                    setIsAddModalOpen(false);
                                    setIsEditModalOpen(false);
                                }} className="w-10 h-10 rounded-full hover:bg-muted flex items-center justify-center transition-colors">
                                    <X size={20} />
                                </button>
                            </div>

                            <form onSubmit={isAddModalOpen ? handleAddBus : handleEditBus} className="p-8 space-y-6">
                                <div className="grid grid-cols-2 gap-4">
                                    <div className="space-y-2">
                                        <label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground px-1">Bus Number</label>
                                        <input 
                                            required
                                            type="number"
                                            value={formData.busNumber}
                                            onChange={(e) => setFormData({...formData, busNumber: e.target.value})}
                                            className="w-full h-12 bg-muted/30 border border-border rounded-xl px-4 text-sm font-bold focus:border-[#1E3A8A] outline-none transition-all"
                                            placeholder="e.g. 102"
                                        />
                                    </div>
                                    <div className="space-y-2">
                                        <label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground px-1">Registration</label>
                                        <input 
                                            required
                                            value={formData.registrationNumber}
                                            onChange={(e) => setFormData({...formData, registrationNumber: e.target.value})}
                                            className="w-full h-12 bg-muted/30 border border-border rounded-xl px-4 text-sm font-bold focus:border-[#1E3A8A] outline-none transition-all"
                                            placeholder="UP-32-XX-XXXX"
                                        />
                                    </div>
                                    <div className="space-y-2 col-span-2">
                                        <label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground px-1">IoT Device ID</label>
                                        <input 
                                            required
                                            value={formData.deviceID}
                                            onChange={(e) => setFormData({...formData, deviceID: e.target.value})}
                                            className="w-full h-12 bg-muted/30 border border-border rounded-xl px-4 text-sm font-bold focus:border-[#1E3A8A] outline-none transition-all"
                                            placeholder="YATRA-GPS-XXXX"
                                        />
                                    </div>
                                    <div className="space-y-2">
                                        <label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground px-1">Active Route</label>
                                        <select 
                                            value={formData.routeID}
                                            onChange={(e) => setFormData({...formData, routeID: e.target.value})}
                                            className="w-full h-12 bg-muted/30 border border-border rounded-xl px-4 text-sm font-bold focus:border-[#1E3A8A] outline-none transition-all"
                                        >
                                            <option value="">Unassigned</option>
                                            {routes.map(route => (
                                                <option key={route._id} value={route._id}>{route.name || route.code}</option>
                                            ))}
                                        </select>
                                    </div>
                                    <div className="space-y-2">
                                        <label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground px-1">Status</label>
                                        <select 
                                            value={formData.status}
                                            onChange={(e) => setFormData({...formData, status: e.target.value})}
                                            className="w-full h-12 bg-muted/30 border border-border rounded-xl px-4 text-sm font-bold focus:border-[#1E3A8A] outline-none transition-all"
                                        >
                                            <option value="Active">Active</option>
                                            <option value="Inactive">Inactive</option>
                                        </select>
                                    </div>
                                </div>

                                <button 
                                    type="submit"
                                    className="w-full h-14 bg-[#1E3A8A] text-white rounded-2xl text-[10px] font-black uppercase tracking-[0.2em] shadow-xl shadow-[#1E3A8A]/20 flex items-center justify-center gap-2 hover:translate-y-[-2px] transition-all active:scale-95 mt-4"
                                >
                                    <Check size={18} /> {isAddModalOpen ? 'Register Vehicle' : 'Save Changes'}
                                </button>
                            </form>
                        </motion.div>
                    </div>
                )}
            </AnimatePresence>
        </div>
    );
};

export default BusManagementScreen;
