import React, { useState, useEffect } from 'react';
import { userApi, routeApi } from '../../../lib/api';
import { motion, AnimatePresence } from 'framer-motion';
import { ArrowLeft, Search, Star, MapPin, Check, Plus, Trash2 } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { cn } from '../lib/utils';
import toast from 'react-hot-toast';

const FavoriteStopsScreen = () => {
    const navigate = useNavigate();
    const [searchQuery, setSearchQuery] = useState('');
    const [favorites, setFavorites] = useState([]);
    const [allStops, setAllStops] = useState([]);
    const [isLoading, setIsLoading] = useState(true);

    useEffect(() => {
        const fetchData = async () => {
            try {
                const [favRes, routeRes] = await Promise.all([
                    userApi.getFavoriteStops(),
                    routeApi.getAll()
                ]);
                
                setFavorites(favRes.data.stops.map(s => ({
                    id: s.stopId,
                    name: s.stopName,
                    route: 'Institutional Route',
                    timing: 'Scheduled'
                })));

                // Extract all unique stops from all routes as suggestions
                const extractedStops = [];
                routeRes.data.routes.forEach(route => {
                    route.stops.forEach(stop => {
                        if (!extractedStops.some(s => s.id === stop._id)) {
                            extractedStops.push({
                                id: stop._id,
                                name: stop.Name,
                                route: route.busNumber ? `Bus ${route.busNumber}` : 'Transit',
                                routeId: route._id
                            });
                        }
                    });
                });
                setAllStops(extractedStops);
            } catch (err) {
                console.error('Failed to fetch stops', err);
            } finally {
                setIsLoading(false);
            }
        };
        fetchData();
    }, []);

    const filteredStops = allStops.filter(stop => 
        stop.name.toLowerCase().includes(searchQuery.toLowerCase()) &&
        !favorites.some(f => f.id === stop.id)
    );

    const toggleFavorite = async (stop) => {
        try {
            await userApi.addFavoriteStop({
                stopId: stop.id,
                stopName: stop.name,
                routeId: stop.routeId
            });
            setFavorites([...favorites, { ...stop, timing: 'Scheduled' }]);
            toast.success(`'${stop.name}' added to your preferred stops`);
        } catch (err) {
            toast.error('Failed to add favorite');
        }
    };

    const removeFavorite = async (id) => {
        try {
            await userApi.removeFavoriteStop(id);
            setFavorites(favorites.filter(f => f.id !== id));
            toast.success("Stop removed from preferences");
        } catch (err) {
            toast.error('Failed to remove favorite');
        }
    };

    return (
        <div className="flex flex-col min-h-screen bg-background p-5 pt-10">
            {/* Header */}
            <div className="flex items-center gap-4 mb-8">
                <button onClick={() => navigate(-1)} className="p-3 bg-muted rounded-2xl hover:bg-muted/80 transition-all">
                    <ArrowLeft size={20} />
                </button>
                <div>
                    <h1 className="text-2xl font-black tracking-tighter">Preferred Stops</h1>
                    <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest italic">Patent ID: YATRA-STOP-9Z</p>
                </div>
            </div>

            {/* Search Bar */}
            <div className="relative mb-8">
                <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-muted-foreground" size={18} />
                <input
                    type="text"
                    placeholder="Search all institutional stops..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-full h-14 bg-muted border border-border rounded-2xl pl-12 pr-4 text-sm font-bold outline-none focus:border-primary transition-all"
                />
            </div>

            {/* Favorites Section */}
            <div className="space-y-6 mb-10">
                <h2 className="text-[10px] font-black uppercase tracking-[0.2em] text-muted-foreground px-1">Active Preferences</h2>
                <div className="space-y-3">
                    <AnimatePresence mode="popLayout">
                        {favorites.map((stop) => (
                            <motion.div
                                key={stop.id}
                                layout
                                initial={{ opacity: 0, scale: 0.9 }}
                                animate={{ opacity: 1, scale: 1 }}
                                exit={{ opacity: 0, scale: 0.9 }}
                                className="bg-primary/5 border border-primary/20 p-5 rounded-[2rem] flex items-center justify-between group shadow-sm"
                            >
                                <div className="flex items-center gap-4">
                                    <div className="w-10 h-10 bg-primary/20 text-primary rounded-xl flex items-center justify-center">
                                        <Star size={20} className="fill-current" />
                                    </div>
                                    <div>
                                        <h4 className="text-sm font-black tracking-tight">{stop.name}</h4>
                                        <p className="text-[9px] font-bold text-muted-foreground uppercase tracking-widest">{stop.route} • {stop.timing}</p>
                                    </div>
                                </div>
                                <button 
                                    onClick={() => removeFavorite(stop.id)}
                                    className="w-10 h-10 bg-red-500/10 text-red-500 rounded-xl flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
                                >
                                    <Trash2 size={16} />
                                </button>
                            </motion.div>
                        ))}
                    </AnimatePresence>
                    {favorites.length === 0 && (
                        <div className="text-center py-10 bg-muted/30 rounded-3xl border-2 border-dashed border-border text-muted-foreground">
                            <MapPin size={32} className="mx-auto mb-2 opacity-30" />
                            <p className="text-[10px] font-bold uppercase tracking-widest">No stops selected</p>
                        </div>
                    )}
                </div>
            </div>

            {/* Suggestions */}
            <div className="space-y-4">
                <h2 className="text-[10px] font-black uppercase tracking-[0.2em] text-muted-foreground px-1">Suggested for you</h2>
                <div className="space-y-3">
                    {filteredStops.map((stop) => (
                        <div key={stop.id} className="bg-card border border-border p-5 rounded-[2rem] flex items-center justify-between hover:bg-muted/30 transition-all cursor-pointer">
                            <div className="flex items-center gap-4">
                                <div className="w-10 h-10 bg-muted rounded-xl flex items-center justify-center text-muted-foreground">
                                    <MapPin size={20} />
                                </div>
                                <div>
                                    <h4 className="text-sm font-black tracking-tight">{stop.name}</h4>
                                    <p className="text-[9px] font-bold text-muted-foreground uppercase tracking-widest">{stop.route}</p>
                                </div>
                            </div>
                            <button 
                                onClick={() => toggleFavorite(stop)}
                                className="w-8 h-8 rounded-full border-2 border-primary/20 text-primary flex items-center justify-center hover:bg-primary hover:text-white transition-all shadow-lg shadow-primary/10"
                            >
                                <Plus size={16} />
                            </button>
                        </div>
                    ))}
                </div>
            </div>

            {/* Bottom Info Banner */}
            <div className="mt-auto pt-10 pb-4">
                 <div className="bg-slate-900 text-white p-5 rounded-3xl flex items-center gap-4 shadow-xl">
                    <div className="w-10 h-10 bg-blue-500 rounded-2xl flex items-center justify-center shrink-0">
                        <Check size={20} />
                    </div>
                    <div>
                        <p className="text-[9px] font-black uppercase tracking-widest mb-1 text-blue-400">Proactive Alerts Active</p>
                        <p className="text-[11px] font-bold tracking-tight opacity-80 leading-snug">You'll be notified 5 minutes prior to arrival at your selected stops.</p>
                    </div>
                 </div>
            </div>
        </div>
    );
};

export default FavoriteStopsScreen;
