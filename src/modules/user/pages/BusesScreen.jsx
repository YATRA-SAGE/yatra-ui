import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { ArrowLeft, Bus, Search, RefreshCw, MapPin, ChevronRight } from 'lucide-react';
import { busApi } from '../../../lib/api';
import { cn } from '../lib/utils';
import toast from 'react-hot-toast';

const STATUS_COLORS = {
    'Active':   'bg-emerald-500/10 text-emerald-500',
    'Inactive': 'bg-muted text-muted-foreground',
};
const TRIP_COLORS = {
    'On Time':    'bg-emerald-500/10 text-emerald-500',
    'Delayed':    'bg-orange-500/10 text-orange-500',
    'Started':    'bg-blue-500/10 text-blue-500',
    'Not Started':'bg-muted text-muted-foreground',
    'Paused':     'bg-yellow-500/10 text-yellow-600',
    'Ended':      'bg-muted text-muted-foreground',
};
const Skeleton = ({ className }) => (
    <div className={cn('animate-pulse bg-muted/60 rounded-2xl', className)} />
);

const BusesScreen = () => {
    const navigate = useNavigate();
    const [buses,        setBuses]        = useState([]);
    const [filtered,     setFiltered]     = useState([]);
    const [search,       setSearch]       = useState('');
    const [statusFilter, setStatusFilter] = useState('All');
    const [isLoading,    setIsLoading]    = useState(true);
    const [isRefreshing, setIsRefreshing] = useState(false);

    const fetchBuses = async (silent = false) => {
        if (!silent) setIsLoading(true); else setIsRefreshing(true);
        try {
            const res = await busApi.getAll();
            setBuses(res?.data?.buses ?? []);
        } catch {
            toast.error('Failed to load buses');
        } finally {
            setIsLoading(false);
            setIsRefreshing(false);
        }
    };

    useEffect(() => { fetchBuses(); }, []);

    useEffect(() => {
        let list = [...buses];
        if (statusFilter !== 'All') list = list.filter(b => b.status === statusFilter);
        if (search.trim()) {
            const q = search.toLowerCase();
            list = list.filter(b =>
                String(b.busNumber).includes(q) ||
                b.registrationNumber?.toLowerCase().includes(q) ||
                b.routeID?.name?.toLowerCase().includes(q) ||
                b.routeID?.code?.toLowerCase().includes(q)
            );
        }
        setFiltered(list);
    }, [buses, search, statusFilter]);

    return (
        <div className="flex flex-col min-h-screen bg-background">
            {/* Header */}
            <div className="bg-card p-5 pb-4 shadow-sm border-b border-border sticky top-0 z-20">
                <div className="flex items-center gap-3 mb-5 pt-2">
                    <button onClick={() => navigate(-1)} className="p-2 -ml-2 text-muted-foreground hover:bg-muted rounded-xl transition-colors">
                        <ArrowLeft size={22} />
                    </button>
                    <div className="flex-1">
                        <h1 className="text-xl font-black tracking-tight">All Buses</h1>
                        <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest">
                            {isLoading ? '...' : `${filtered.length} of ${buses.length} buses`}
                        </p>
                    </div>
                    <button onClick={() => fetchBuses(true)} disabled={isRefreshing} className="p-2 text-muted-foreground hover:bg-muted rounded-xl transition-colors">
                        <RefreshCw size={18} className={cn(isRefreshing && 'animate-spin')} />
                    </button>
                </div>

                <div className="relative mb-4">
                    <Search size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-muted-foreground" />
                    <input
                        type="text" value={search} onChange={e => setSearch(e.target.value)}
                        placeholder="Search by bus number, route..."
                        className="w-full bg-muted/40 pl-10 pr-4 py-3 rounded-2xl text-sm font-semibold outline-none border border-transparent focus:border-primary transition-colors placeholder:text-muted-foreground/50"
                    />
                    {search && <button onClick={() => setSearch('')} className="absolute right-4 top-1/2 -translate-y-1/2 text-muted-foreground">✕</button>}
                </div>

                <div className="flex gap-2">
                    {['All', 'Active', 'Inactive'].map(tab => (
                        <button key={tab} onClick={() => setStatusFilter(tab)}
                            className={cn('flex-1 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest border-2 transition-all',
                                statusFilter === tab ? 'bg-foreground border-foreground text-background' : 'border-border text-muted-foreground'
                            )}>{tab}</button>
                    ))}
                </div>
            </div>

            {/* Content */}
            <div className="p-5 space-y-3 pb-28">
                {isLoading && [...Array(5)].map((_, i) => (
                    <div key={i} className="bg-card border border-border rounded-3xl p-5 flex items-center gap-4">
                        <Skeleton className="w-14 h-14 rounded-2xl" />
                        <div className="flex-1 space-y-2"><Skeleton className="h-5 w-24 rounded-lg" /><Skeleton className="h-3 w-40 rounded-lg" /></div>
                        <Skeleton className="h-6 w-16 rounded-full" />
                    </div>
                ))}

                {!isLoading && filtered.length === 0 && (
                    <div className="flex flex-col items-center py-20 gap-4">
                        <div className="w-20 h-20 bg-muted/30 rounded-full flex items-center justify-center text-muted-foreground/40"><Bus size={36} /></div>
                        <p className="text-sm font-bold text-muted-foreground uppercase tracking-widest text-center">
                            {search ? 'No buses match your search' : 'No buses found'}
                        </p>
                        {search && <button onClick={() => setSearch('')} className="text-xs font-black text-primary uppercase">Clear Search</button>}
                    </div>
                )}

                <AnimatePresence mode="popLayout">
                    {!isLoading && filtered.map((bus, i) => (
                        <motion.div key={bus._id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, scale: 0.97 }} transition={{ delay: i * 0.04 }}
                            onClick={() => navigate(`/route/${bus.routeID?._id ?? bus._id}`)}
                            className="bg-card border border-border rounded-3xl p-5 shadow-sm active:scale-[0.98] transition-all cursor-pointer"
                        >
                            <div className="flex items-center gap-4">
                                <div className={cn('w-14 h-14 rounded-2xl flex items-center justify-center shrink-0',
                                    bus.status === 'Active' ? 'bg-primary/10 text-primary' : 'bg-muted text-muted-foreground')}>
                                    <Bus size={26} />
                                </div>
                                <div className="flex-1 min-w-0">
                                    <div className="flex items-center gap-2 flex-wrap">
                                        <h3 className="text-xl font-black tracking-tighter">#{bus.busNumber}</h3>
                                        <span className={cn('text-[9px] font-black uppercase px-2 py-0.5 rounded-full tracking-widest', STATUS_COLORS[bus.status] ?? 'bg-muted text-muted-foreground')}>{bus.status}</span>
                                        {bus.tripStatus && <span className={cn('text-[9px] font-black uppercase px-2 py-0.5 rounded-full tracking-widest', TRIP_COLORS[bus.tripStatus] ?? 'bg-muted text-muted-foreground')}>{bus.tripStatus}</span>}
                                    </div>
                                    <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest mt-0.5 truncate">{bus.registrationNumber}</p>
                                    {bus.routeID && (
                                        <div className="flex items-center gap-1.5 mt-1.5">
                                            <MapPin size={10} className="text-primary shrink-0" />
                                            <span className="text-[10px] font-bold text-muted-foreground truncate">
                                                {bus.routeID.name}{bus.routeID.code && ` · ${bus.routeID.code}`}
                                            </span>
                                        </div>
                                    )}
                                </div>
                                <ChevronRight size={18} className="text-muted-foreground shrink-0" />
                            </div>
                            {bus.driverId?.name && (
                                <div className="mt-3 pt-3 border-t border-border/60 flex items-center gap-2">
                                    <div className="w-6 h-6 rounded-full bg-muted flex items-center justify-center text-[10px] font-black text-muted-foreground">{bus.driverId.name[0]}</div>
                                    <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest">{bus.driverId.name}</span>
                                </div>
                            )}
                        </motion.div>
                    ))}
                </AnimatePresence>
            </div>
        </div>
    );
};

export default BusesScreen;