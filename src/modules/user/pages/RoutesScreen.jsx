import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { ArrowLeft, Map, Search, RefreshCw, Clock, Milestone, Bus, MessageSquare, ChevronRight } from 'lucide-react';
import { routeApi } from '../../../lib/api';
import { cn } from '../lib/utils';
import toast from 'react-hot-toast';

const Skeleton = ({ className }) => (
    <div className={cn('animate-pulse bg-muted/60 rounded-2xl', className)} />
);

const RoutesScreen = () => {
    const navigate = useNavigate();
    const [routes,       setRoutes]       = useState([]);
    const [filtered,     setFiltered]     = useState([]);
    const [search,       setSearch]       = useState('');
    const [isLoading,    setIsLoading]    = useState(true);
    const [isRefreshing, setIsRefreshing] = useState(false);

    const fetchRoutes = async (silent = false) => {
        if (!silent) setIsLoading(true); else setIsRefreshing(true);
        try {
            const res = await routeApi.getAll();
            setRoutes(res?.data?.routes ?? []);
        } catch {
            toast.error('Failed to load routes');
        } finally {
            setIsLoading(false);
            setIsRefreshing(false);
        }
    };

    useEffect(() => { fetchRoutes(); }, []);

    useEffect(() => {
        if (!search.trim()) { setFiltered(routes); return; }
        const q = search.toLowerCase();
        setFiltered(routes.filter(r =>
            r.name?.toLowerCase().includes(q) || r.code?.toLowerCase().includes(q)
        ));
    }, [routes, search]);

    return (
        <div className="flex flex-col min-h-screen bg-background">
            {/* Header */}
            <div className="bg-card p-5 pb-4 shadow-sm border-b border-border sticky top-0 z-20">
                <div className="flex items-center gap-3 mb-5 pt-2">
                    <button onClick={() => navigate(-1)} className="p-2 -ml-2 text-muted-foreground hover:bg-muted rounded-xl transition-colors">
                        <ArrowLeft size={22} />
                    </button>
                    <div className="flex-1">
                        <h1 className="text-xl font-black tracking-tight">All Routes</h1>
                        <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest">
                            {isLoading ? '...' : `${filtered.length} route${filtered.length !== 1 ? 's' : ''}`}
                        </p>
                    </div>
                    <button onClick={() => fetchRoutes(true)} disabled={isRefreshing} className="p-2 text-muted-foreground hover:bg-muted rounded-xl transition-colors">
                        <RefreshCw size={18} className={cn(isRefreshing && 'animate-spin')} />
                    </button>
                </div>
                <div className="relative">
                    <Search size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-muted-foreground" />
                    <input type="text" value={search} onChange={e => setSearch(e.target.value)}
                        placeholder="Search routes by name or code..."
                        className="w-full bg-muted/40 pl-10 pr-4 py-3 rounded-2xl text-sm font-semibold outline-none border border-transparent focus:border-primary transition-colors placeholder:text-muted-foreground/50"
                    />
                    {search && <button onClick={() => setSearch('')} className="absolute right-4 top-1/2 -translate-y-1/2 text-muted-foreground">✕</button>}
                </div>
            </div>

            {/* Content */}
            <div className="p-5 space-y-3 pb-28">
                {isLoading && [...Array(4)].map((_, i) => (
                    <div key={i} className="bg-card border border-border rounded-3xl p-5">
                        <div className="flex items-center gap-4 mb-4">
                            <Skeleton className="w-14 h-14 rounded-2xl" />
                            <div className="flex-1 space-y-2"><Skeleton className="h-5 w-28 rounded-lg" /><Skeleton className="h-3 w-20 rounded-lg" /></div>
                        </div>
                        <Skeleton className="h-12 w-full rounded-2xl" />
                    </div>
                ))}

                {!isLoading && filtered.length === 0 && (
                    <div className="flex flex-col items-center py-20 gap-4">
                        <div className="w-20 h-20 bg-muted/30 rounded-full flex items-center justify-center text-muted-foreground/40"><Map size={36} /></div>
                        <p className="text-sm font-bold text-muted-foreground uppercase tracking-widest text-center">
                            {search ? 'No routes match your search' : 'No routes found'}
                        </p>
                        {search && <button onClick={() => setSearch('')} className="text-xs font-black text-primary uppercase">Clear Search</button>}
                    </div>
                )}

                <AnimatePresence mode="popLayout">
                    {!isLoading && filtered.map((route, i) => {
                        const stopCount = route.stops?.length ?? 0;
                        const firstStop = route.stops?.[0]?.stopId?.name ?? null;
                        const lastStop  = route.stops?.[stopCount - 1]?.stopId?.name ?? null;
                        return (
                            <motion.div key={route._id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, scale: 0.97 }} transition={{ delay: i * 0.04 }}
                                className="bg-card border border-border rounded-3xl p-5 shadow-sm"
                            >
                                <div className="flex items-start gap-4 mb-4">
                                    <div className="w-14 h-14 bg-blue-500/10 text-blue-500 rounded-2xl flex items-center justify-center shrink-0"><Map size={26} /></div>
                                    <div className="flex-1 min-w-0">
                                        <div className="flex items-center gap-2 flex-wrap">
                                            <h3 className="text-lg font-black tracking-tight truncate">{route.name}</h3>
                                            <span className="text-[9px] font-black uppercase px-2 py-0.5 bg-primary/10 text-primary rounded-full tracking-widest shrink-0">{route.code}</span>
                                        </div>
                                        <div className="flex items-center gap-3 mt-1 flex-wrap">
                                            {route.distance && <div className="flex items-center gap-1"><Milestone size={10} className="text-muted-foreground" /><span className="text-[10px] font-bold text-muted-foreground">{route.distance}</span></div>}
                                            {route.totalTime && <div className="flex items-center gap-1"><Clock size={10} className="text-muted-foreground" /><span className="text-[10px] font-bold text-muted-foreground">{route.totalTime}</span></div>}
                                            {stopCount > 0 && <div className="flex items-center gap-1"><Bus size={10} className="text-muted-foreground" /><span className="text-[10px] font-bold text-muted-foreground">{stopCount} stops</span></div>}
                                        </div>
                                    </div>
                                </div>

                                {firstStop && lastStop && (
                                    <div className="flex items-center gap-2 bg-muted/30 rounded-2xl p-3 mb-4">
                                        <div className="w-2 h-2 rounded-full bg-emerald-500 shrink-0" />
                                        <span className="text-[10px] font-bold truncate flex-1">{firstStop}</span>
                                        <div className="flex-1 border-t border-dashed border-border mx-1" />
                                        <span className="text-[10px] font-bold truncate flex-1 text-right">{lastStop}</span>
                                        <div className="w-2 h-2 rounded-full bg-red-500 shrink-0" />
                                    </div>
                                )}

                                <div className="flex gap-2">
                                    <button onClick={() => navigate(`/route/${route._id}`)}
                                        className="flex-1 flex items-center justify-center gap-2 py-2.5 bg-primary/10 text-primary rounded-2xl text-[10px] font-black uppercase tracking-widest active:scale-95 transition-all">
                                        <Map size={13} /> View Route
                                    </button>
                                    <button onClick={() => navigate(`/chat/${route._id}`)}
                                        className="flex items-center justify-center gap-2 px-4 py-2.5 bg-muted text-muted-foreground rounded-2xl text-[10px] font-black uppercase tracking-widest active:scale-95 transition-all">
                                        <MessageSquare size={13} /> Chat
                                    </button>
                                   
                                </div>
                            </motion.div>
                        );
                    })}
                </AnimatePresence>
            </div>
        </div>
    );
};

export default RoutesScreen;