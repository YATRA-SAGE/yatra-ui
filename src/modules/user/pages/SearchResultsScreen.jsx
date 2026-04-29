import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
    ArrowLeft, SlidersHorizontal, Clock, MapPin,
    Search as SearchIcon, Hash, Map as MapIcon, X,
    Bus, Navigation
} from 'lucide-react';
import { useNavigate, useLocation } from 'react-router-dom';
import { cn } from '../lib/utils';
import { searchApi, historyApi } from '../../../lib/api';
import toast from 'react-hot-toast';

const filters = ['All', 'Active', 'Delayed', 'Not Started'];

const searchTypes = [
    { id: 'Route', apiType: 'route', icon: MapIcon,    label: 'Route' },
    { id: 'Stop',  apiType: 'stop',  icon: MapPin,     label: 'Stop'  },
    { id: 'Number',apiType: 'number',icon: Hash,       label: 'Bus No' }
];

// Icon per result type
const ResultIcon = ({ type }) => {
    if (type === 'stop')  return <MapPin size={26} />;
    if (type === 'bus')   return <Bus size={26} />;
    return <Navigation size={26} />;
};

// Badge colour based on status text
const statusColor = (badge) => {
    if (!badge) return null;
    const b = badge.toLowerCase();
    if (b === 'active')      return 'bg-emerald-500/10 text-emerald-500';
    if (b === 'delayed')     return 'bg-orange-500/10 text-orange-500';
    if (b.includes('not'))   return 'bg-muted text-muted-foreground';
    return 'bg-primary/10 text-primary';
};

const SearchResultsScreen = () => {
    const navigate = useNavigate();
    const location = useLocation();
    const initialQuery = new URLSearchParams(location.search).get('q') || '';

    const [activeFilter, setActiveFilter]       = useState('All');
    const [activeSearchType, setActiveSearchType] = useState(searchTypes[0]);
    const [searchQuery, setSearchQuery]         = useState(initialQuery);
    const [history, setHistory]                 = useState([]);
    const [results, setResults]                 = useState([]);
    const [isSearching, setIsSearching]         = useState(false);

    // Load recent search history
    useEffect(() => {
        const fetchHistory = async () => {
            try {
                const res = await historyApi.getAll('search');
                console.log('[History] response:', res?.data);
                const items = res?.data?.history ?? [];
                setHistory(items.map(h => h.query).filter(Boolean));
            } catch (err) {
                console.error('Failed to load history', err);
            }
        };
        fetchHistory();
    }, []);

    // Debounced search
    useEffect(() => {
        const fetchResults = async () => {
            if (!searchQuery.trim()) { setResults([]); return; }
            setIsSearching(true);
            try {
                const response = await searchApi.search(searchQuery, activeSearchType.apiType);
                console.log('[Search] raw response:', response?.data);
                const fetched = response?.data?.results ?? [];
                console.log('[Search] parsed results:', fetched);
                setResults(fetched);

                await historyApi.add({ type: 'search', query: searchQuery, resultCount: fetched.length });
            } catch (err) {
                console.error('Search failed', err);
                toast.error('Failed to fetch results');
            } finally {
                setIsSearching(false);
            }
        };
        const t = setTimeout(fetchResults, 500);
        return () => clearTimeout(t);
    }, [searchQuery, activeSearchType]);

    const saveToHistory = (q) => {
        if (!q.trim()) return;
        setHistory(prev => [q, ...prev.filter(h => h !== q)].slice(0, 10));
    };

    const removeFromHistory = (e, item) => {
        e.stopPropagation();
        setHistory(prev => prev.filter(h => h !== item));
    };

    // Client-side filter by badge/status
    const filteredResults = activeFilter === 'All'
        ? results
        : results.filter(r => r.badge?.toLowerCase() === activeFilter.toLowerCase());

    // Navigate to correct detail screen based on result type
    const handleResultClick = (item) => {
        if (item.type === 'route') navigate(`/route/${item.id}`);
        else if (item.type === 'stop') navigate(`/stop/${item.id}`);
        else if (item.type === 'bus') navigate(`/bus/${item.id}`);
    };

    return (
        <div className="flex flex-col min-h-screen bg-background">

            {/* ── Sticky Header ── */}
            <div className="bg-card p-5 pb-4 shadow-sm border-b border-border sticky top-0 z-20">

                {/* Back + Input */}
                <div className="flex items-center gap-3 mb-5 pt-2">
                    <button
                        onClick={() => navigate(-1)}
                        className="p-2 -ml-2 text-muted-foreground hover:text-foreground hover:bg-muted rounded-xl transition-colors"
                    >
                        <ArrowLeft size={22} />
                    </button>
                    <div className="flex-1 relative">
                        <input
                            type="text"
                            value={searchQuery}
                            onChange={e => setSearchQuery(e.target.value)}
                            onBlur={() => saveToHistory(searchQuery)}
                            placeholder={`Search by ${activeSearchType.label.toLowerCase()}...`}
                            className="w-full bg-muted/40 border border-border outline-none text-sm font-semibold p-3 pl-4 rounded-2xl pr-10 focus:border-primary transition-colors"
                        />
                        {searchQuery
                            ? <button onClick={() => setSearchQuery('')} className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground">
                                <X size={16} />
                              </button>
                            : <SearchIcon size={16} className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
                        }
                    </div>
                </div>

                {/* Search Type Tabs */}
                <div className="flex gap-2 mb-4">
                    {searchTypes.map(type => (
                        <button
                            key={type.id}
                            onClick={() => { setActiveSearchType(type); setResults([]); }}
                            className={cn(
                                "flex-1 flex items-center justify-center gap-1.5 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest border-2 transition-all",
                                activeSearchType.id === type.id
                                    ? "bg-foreground border-foreground text-background"
                                    : "border-border text-muted-foreground hover:border-foreground/30"
                            )}
                        >
                            <type.icon size={13} />
                            {type.label}
                        </button>
                    ))}
                </div>

                {/* Status Filters — only shown when there are results */}
                {results.length > 0 && (
                    <div className="flex gap-2 overflow-x-auto no-scrollbar pb-1">
                        {filters.map(filter => (
                            <motion.button
                                key={filter}
                                whileTap={{ scale: 0.95 }}
                                onClick={() => setActiveFilter(filter)}
                                className={cn(
                                    "px-4 py-2 rounded-2xl text-[10px] font-black uppercase tracking-widest transition-all whitespace-nowrap border-2",
                                    activeFilter === filter
                                        ? "bg-primary border-primary text-primary-foreground"
                                        : "bg-transparent border-border text-muted-foreground"
                                )}
                            >
                                {filter}
                            </motion.button>
                        ))}
                    </div>
                )}
            </div>

            {/* ── Content ── */}
            <div className="p-5 space-y-6 pb-28">

                {/* Recent Searches */}
                {history.length > 0 && !searchQuery && (
                    <div className="space-y-3">
                        <h4 className="text-[10px] font-black uppercase tracking-[0.2em] text-muted-foreground px-1">
                            Recent Searches
                        </h4>
                        <div className="flex flex-wrap gap-2">
                            {history.map((item, i) => (
                                <div
                                    key={i}
                                    onClick={() => setSearchQuery(item)}
                                    className="flex items-center gap-2 px-3 py-2 bg-muted/50 rounded-xl border border-border cursor-pointer hover:bg-muted transition-colors"
                                >
                                    <Clock size={11} className="text-muted-foreground" />
                                    <span className="text-xs font-semibold">{item}</span>
                                    <button
                                        onClick={e => removeFromHistory(e, item)}
                                        className="p-0.5 rounded hover:bg-muted-foreground/10"
                                    >
                                        <X size={11} className="text-muted-foreground" />
                                    </button>
                                </div>
                            ))}
                        </div>
                    </div>
                )}

                {/* Results */}
                {searchQuery.trim() && (
                    <div className="space-y-3">
                        <h4 className="text-[10px] font-black uppercase tracking-[0.2em] text-muted-foreground px-1">
                            {isSearching
                                ? 'Searching...'
                                : `${filteredResults.length} result${filteredResults.length !== 1 ? 's' : ''} · ${activeSearchType.label}`
                            }
                        </h4>

                        {/* Skeleton */}
                        {isSearching && (
                            <div className="space-y-3">
                                {[...Array(4)].map((_, i) => (
                                    <div key={i} className="bg-card border border-border rounded-3xl p-5 animate-pulse">
                                        <div className="flex items-center gap-4">
                                            <div className="w-12 h-12 bg-muted rounded-2xl" />
                                            <div className="flex-1 space-y-2">
                                                <div className="h-4 bg-muted rounded w-28" />
                                                <div className="h-3 bg-muted rounded w-44" />
                                            </div>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}

                        {/* Result Cards */}
                        {!isSearching && (
                            <AnimatePresence mode="popLayout">
                                {filteredResults.map((item, i) => (
                                    <motion.div
                                        key={String(item.id)}
                                        initial={{ y: 16, opacity: 0 }}
                                        animate={{ y: 0, opacity: 1 }}
                                        exit={{ scale: 0.95, opacity: 0 }}
                                        transition={{ delay: i * 0.04 }}
                                        onClick={() => handleResultClick(item)}
                                        className="cursor-pointer"
                                    >
                                        <div className="bg-card border border-border rounded-3xl p-5 shadow-sm active:bg-muted/40 transition-all relative overflow-hidden">
                                            <div className="flex items-center gap-4">

                                                {/* Icon */}
                                                <div className="w-12 h-12 bg-primary/10 rounded-2xl flex items-center justify-center text-primary shrink-0">
                                                    <ResultIcon type={item.type} />
                                                </div>

                                                {/* Main Info */}
                                                <div className="flex-1 min-w-0">
                                                    <div className="flex items-center gap-2 mb-0.5">
                                                        <span className="text-lg font-black tracking-tight truncate">
                                                            {item.displayName}
                                                        </span>
                                                        {/* Bus/Route number pill */}
                                                        <span className="text-[10px] font-black text-primary bg-primary/10 px-2 py-0.5 rounded-full shrink-0">
                                                            #{item.displayNumber}
                                                        </span>
                                                    </div>
                                                    <div className="flex items-center gap-3 text-[11px] text-muted-foreground font-semibold">
                                                        <span>{item.subLabel}</span>
                                                        <span className="w-1 h-1 rounded-full bg-muted-foreground/40" />
                                                        <span>{item.meta}</span>
                                                    </div>
                                                </div>

                                                {/* Status Badge */}
                                                {item.badge && (
                                                    <span className={cn(
                                                        "text-[9px] font-black uppercase tracking-widest px-2.5 py-1 rounded-full shrink-0",
                                                        statusColor(item.badge)
                                                    )}>
                                                        {item.badge}
                                                    </span>
                                                )}
                                            </div>
                                        </div>
                                    </motion.div>
                                ))}
                            </AnimatePresence>
                        )}

                        {/* Empty State */}
                        {!isSearching && filteredResults.length === 0 && (
                            <div className="py-16 text-center space-y-3">
                                <div className="w-16 h-16 bg-muted/40 rounded-full flex items-center justify-center mx-auto text-muted-foreground">
                                    <SearchIcon size={32} />
                                </div>
                                <p className="text-xs font-bold text-muted-foreground uppercase tracking-widest">
                                    No {activeSearchType.label.toLowerCase()}s found for "{searchQuery}"
                                </p>
                            </div>
                        )}
                    </div>
                )}

                {/* Default empty prompt */}
                {!searchQuery && history.length === 0 && (
                    <div className="py-16 text-center space-y-3">
                        <div className="w-16 h-16 bg-muted/40 rounded-full flex items-center justify-center mx-auto text-muted-foreground">
                            <SearchIcon size={32} />
                        </div>
                        <p className="text-xs font-bold text-muted-foreground uppercase tracking-widest">
                            Search for routes, stops or bus numbers
                        </p>
                    </div>
                )}
            </div>

            {/* Floating Sort Button — only when results exist */}
            {filteredResults.length > 0 && (
                <div className="fixed bottom-24 left-1/2 -translate-x-1/2 z-30">
                    <motion.button
                        whileTap={{ scale: 0.95 }}
                        className="px-7 py-3.5 bg-foreground text-background rounded-full font-black text-[10px] uppercase tracking-widest shadow-2xl flex items-center gap-2"
                    >
                        <SlidersHorizontal size={13} /> Sort & Filter
                    </motion.button>
                </div>
            )}
        </div>
    );
};

export default SearchResultsScreen;