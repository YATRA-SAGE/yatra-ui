import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Search, Filter, Layers, Navigation, BusFront, Info, User, ShieldCheck, MapPin } from 'lucide-react';
import { MapContainer, TileLayer, Marker, Popup, useMap } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import BusInfoCard from '../components/tracking/BusInfoCard';
import { cn } from '../lib/utils';
import { trackingApi, busApi } from '../../../lib/api';
import toast from 'react-hot-toast';

const createBusIcon = (isActive) => L.divIcon({
    className: 'custom-bus-icon',
    html: `
        <div class="relative flex items-center justify-center">
            <div class="w-10 h-10 rounded-2xl ${isActive ? 'bg-[#1E3A8A] border-white' : 'bg-emerald-600 border-white/40'} border-2 shadow-2xl flex items-center justify-center text-white transition-all duration-500 scale-${isActive ? '110' : '100'}">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
                    <path d="M19 17h2c.6 0 1-.4 1-1v-3c0-.9-.7-1.7-1.5-1.9C18.7 10.6 16 10 16 10s-1.3-1.4-2.2-2.3c-.5-.4-1.1-.7-1.8-.7H5c-1.1 0-2 .9-2 2v7h2" />
                    <circle cx="7" cy="17" r="2" />
                    <circle cx="17" cy="17" r="2" />
                </svg>
            </div>
            ${isActive ? '<div class="absolute -top-1 -right-1 w-4 h-4 bg-red-500 rounded-full border-2 border-white animate-pulse"></div>' : ''}
        </div>
    `,
    iconSize: [40, 40],
    iconAnchor: [20, 20]
});

// Map View Controller
const MapCenterController = ({ center }) => {
    const map = useMap();
    useEffect(() => {
        if (center) {
            map.flyTo(center, 15, { duration: 2 });
        }
    }, [center, map]);
    return null;
};

const LiveTrackingScreen = () => {
    const [selectedBus, setSelectedBus] = useState(null);
    const [searchQuery, setSearchQuery] = useState('');
    const [mapCenter, setMapCenter] = useState([18.5204, 73.8567]);
    const [buses, setBuses] = useState([]);
    const [isLoading, setIsLoading] = useState(true);

    const fetchInitialData = async () => {
        try {
            const response = await busApi.getAll();
            setBuses(response.data.buses.map(b => ({
                id: b._id,
                number: b.number,
                registration: b.registration,
                status: b.status,
                driver: b.driver?.name || 'No Driver',
                route: b.routeID?.name || 'Unassigned',
                location: null // Initial position null
            })));
        } catch (err) {
            console.error('Failed to fetch fleet info', err);
        } finally {
            setIsLoading(false);
        }
    };

    const pollLiveTracking = async () => {
        try {
            const response = await trackingApi.getLive();
            const liveData = response.data; // Array of { _id: busId, lastSnapshot: { latitude, longitude, ... } }
            
            setBuses(prevBuses => prevBuses.map(bus => {
                const livePos = liveData.find(ld => ld._id === bus.id);
                if (livePos) {
                    return {
                        ...bus,
                        location: {
                            lat: livePos.lastSnapshot.latitude,
                            lng: livePos.lastSnapshot.longitude,
                            speed: livePos.lastSnapshot.speed,
                            heading: livePos.lastSnapshot.heading
                        }
                    };
                }
                return bus;
            }));
        } catch (err) {
            console.error('Failed to fetch live positions', err);
        }
    };

    useEffect(() => {
        fetchInitialData();
    }, []);

    useEffect(() => {
        const interval = setInterval(pollLiveTracking, 5000); // 5s polling
        return () => clearInterval(interval);
    }, []);

    const filteredBuses = buses.filter(bus =>
        (bus.number?.toString() || '').includes(searchQuery) ||
        (bus.driver?.toLowerCase() || '').includes(searchQuery.toLowerCase())
    );

    const handleSelectBus = (bus) => {
        setSelectedBus(bus);
        if (bus.location) {
            setMapCenter([bus.location.lat, bus.location.lng]);
        }
    };

    return (
        <div className="h-[calc(100vh-80px)] flex relative overflow-hidden bg-slate-900">
            {/* Sidebar / Bus List */}
            <div className="w-80 bg-card border-r border-border h-full flex flex-col z-[1000] shadow-2xl overflow-hidden relative">
                <div className="p-8 border-b border-border bg-muted/30">
                    <h2 className="text-xl font-black tracking-tighter mb-1 uppercase tracking-widest text-[#1E3A8A]">Global Fleet</h2>
                    <p className="text-[10px] font-black text-muted-foreground uppercase tracking-[0.2em] mb-6 opacity-60">Status: Calibration Active</p>
                    
                    <div className="relative mb-4">
                        <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-muted-foreground" size={16} />
                        <input
                            type="text"
                            placeholder="Find ID or Pilot..."
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            className="w-full h-12 bg-background border border-border rounded-2xl pl-12 pr-4 text-xs font-bold outline-none focus:border-[#1E3A8A] transition-all"
                        />
                    </div>
                    <div className="flex items-center gap-3">
                        <span className="text-[9px] font-black text-white bg-[#1E3A8A] px-3 py-1 rounded-full uppercase tracking-widest shadow-lg shadow-[#1E3A8A]/20">
                            {filteredBuses.length} Active Nodes
                        </span>
                        <div className="flex-1 h-px bg-border opacity-50" />
                    </div>
                </div>

                <div className="flex-1 overflow-y-auto p-4 space-y-3 no-scrollbar pb-32">
                    {filteredBuses.map((bus) => (
                        <motion.button
                            initial={{ opacity: 0, x: -10 }}
                            animate={{ opacity: 1, x: 0 }}
                            key={bus.id}
                            onClick={() => handleSelectBus(bus)}
                            className={cn(
                                "w-full text-left p-5 rounded-[2rem] border transition-all duration-300 group relative",
                                selectedBus?.id === bus.id
                                    ? "bg-[#1E3A8A] border-[#1E3A8A] shadow-[0_20px_40px_-12px_rgba(30,58,138,0.4)]"
                                    : "bg-background border-border hover:bg-muted/50 hover:border-slate-300"
                            )}
                        >
                            <div className="flex items-center gap-4 mb-3">
                                <div className={cn(
                                    "w-10 h-10 rounded-2xl flex items-center justify-center transition-all shadow-sm",
                                    selectedBus?.id === bus.id ? "bg-white text-[#1E3A8A] scale-110" : "bg-muted text-muted-foreground group-hover:bg-[#1E3A8A]/10 group-hover:text-[#1E3A8A]"
                                )}>
                                    <BusFront size={20} />
                                </div>
                                <div className="flex-1 min-w-0">
                                    <p className={cn(
                                        "text-base font-black tracking-tighter",
                                        selectedBus?.id === bus.id ? "text-white" : "text-foreground"
                                    )}>
                                        {bus.number}
                                    </p>
                                    <div className="flex items-center gap-2">
                                        <MapPin size={10} className={selectedBus?.id === bus.id ? "text-white/60" : "text-muted-foreground"} />
                                        <p className={cn(
                                            "text-[9px] font-bold uppercase tracking-widest",
                                            selectedBus?.id === bus.id ? "text-white/60" : "text-muted-foreground"
                                        )}>
                                            {bus.route}
                                        </p>
                                    </div>
                                </div>
                                <div className={cn(
                                    "px-2 py-0.5 rounded-lg text-[8px] font-black uppercase tracking-widest border",
                                    bus.status === 'Active'
                                        ? "bg-emerald-500/10 text-emerald-500 border-emerald-500/20"
                                        : "bg-red-500/10 text-red-500 border-red-500/20"
                                )}>
                                    {bus.status}
                                </div>
                            </div>
                            <div className="flex items-center justify-between">
                                <div className="flex items-center gap-2 bg-black/5 px-3 py-1.5 rounded-xl">
                                    <User size={12} className={selectedBus?.id === bus.id ? "text-white/60" : "text-muted-foreground"} />
                                    <span className={cn(
                                        "text-[10px] font-black uppercase tracking-tight",
                                        selectedBus?.id === bus.id ? "text-white/80" : "text-muted-foreground"
                                    )}>
                                        {bus.driver}
                                    </span>
                                </div>
                                {selectedBus?.id === bus.id && (
                                    <motion.div layoutId="active-indicator" className="w-2 h-2 rounded-full bg-white shadow-[0_0_10px_white]" />
                                )}
                            </div>
                        </motion.button>
                    ))}
                </div>

                <div className="absolute bottom-0 left-0 w-full p-6 bg-gradient-to-t from-background to-transparent pt-12">
                     <div className="bg-slate-900 text-white p-4 rounded-[1.5rem] border border-white/10 flex items-center justify-center gap-3">
                        <ShieldCheck size={18} className="text-blue-400" />
                        <span className="text-[9px] font-black uppercase tracking-[0.2em] opacity-80">Encrypted Telemetry Feed</span>
                     </div>
                </div>
            </div>

            {/* Map Area */}
            <div className="flex-1 relative bg-slate-100 overflow-hidden">
                <MapContainer
                    center={mapCenter}
                    zoom={15}
                    className="h-full w-full grayscale-[0.5] contrast-[1.2]"
                    zoomControl={false}
                >
                    <TileLayer
                        url="https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png"
                        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
                    />
                    
                    {buses.map((bus) => (
                        bus.location && (
                            <Marker
                                key={bus.id}
                                position={[bus.location.lat, bus.location.lng]}
                                icon={createBusIcon(selectedBus?.id === bus.id)}
                                eventHandlers={{
                                    click: () => handleSelectBus(bus),
                                }}
                            >
                                <Popup className="custom-popup">
                                    <div className="p-2">
                                        <p className="font-black text-sm tracking-tighter uppercase">{bus.number}</p>
                                        <p className="text-[10px] font-bold text-muted-foreground uppercase">{bus.driver}</p>
                                    </div>
                                </Popup>
                            </Marker>
                        )
                    ))}
                    
                    <MapCenterController center={mapCenter} />
                </MapContainer>

                {/* Map Controls */}
                <div className="absolute top-8 right-8 flex flex-col gap-4 z-[1000]">
                    <button className="w-14 h-14 rounded-2xl bg-white border border-slate-200 shadow-2xl flex items-center justify-center text-slate-600 hover:text-[#1E3A8A] transition-all active:scale-90 bg-white/90 backdrop-blur-md">
                        <Layers size={24} />
                    </button>
                    <button className="w-14 h-14 rounded-2xl bg-[#1E3A8A] text-white shadow-2xl shadow-[#1E3A8A]/30 flex items-center justify-center transition-all active:scale-90">
                        <Navigation size={24} />
                    </button>
                </div>

                {/* Selected Bus Info Card Overlay */}
                <AnimatePresence>
                    {selectedBus && (
                        <motion.div 
                            initial={{ x: 100, opacity: 0 }}
                            animate={{ x: 0, opacity: 1 }}
                            exit={{ x: 100, opacity: 0 }}
                            className="absolute right-8 bottom-8 z-[1000]"
                        >
                            <BusInfoCard
                                bus={selectedBus}
                                onClose={() => setSelectedBus(null)}
                            />
                        </motion.div>
                    )}
                </AnimatePresence>

                {/* Map Center Coordinate Display */}
                <div className="absolute bottom-8 left-1/2 -translate-x-1/2 bg-slate-900/90 text-white text-[9px] font-black uppercase tracking-[0.4em] px-8 py-3 rounded-[1.5rem] backdrop-blur-xl z-[1000] flex items-center gap-6 border border-white/10 shadow-2xl">
                    <div className="flex items-center gap-2">
                        <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                        <span>LIVE SATELLITE BRIDGE</span>
                    </div>
                    <div className="w-px h-4 bg-white/20" />
                    <span className="opacity-60">GRID: 18.5204° N, 73.8567° E</span>
                    <div className="w-px h-4 bg-white/20" />
                    <span className="text-blue-400">PUNE OPS CENTER</span>
                </div>
            </div>
        </div>
    );
};

export default LiveTrackingScreen;
