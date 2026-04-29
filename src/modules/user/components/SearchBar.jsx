import React, { useState, useEffect } from 'react';
import { Search, MapPin, Navigation, Clock, X, Hash, Map as MapIcon } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { cn } from '../lib/utils';

const SearchBar = () => {
    const navigate = useNavigate();
    const [searchType, setSearchType] = useState('Route'); // Route, Stop, Number
    const [isExpanded, setIsExpanded] = useState(false);
    const [history, setHistory] = useState([]);

    useEffect(() => {
        const savedHistory = localStorage.getItem('yatra_search_history');
        if (savedHistory) {
            setHistory(JSON.parse(savedHistory));
        }
    }, []);

    const clearHistory = (e) => {
        e.stopPropagation();
        localStorage.removeItem('yatra_search_history');
        setHistory([]);
    };

    const tabs = [
        { id: 'Route', icon: MapIcon, label: 'Route' },
        { id: 'Stop', icon: MapPin, label: 'Stop' },
        { id: 'Number', icon: Hash, label: 'Number' },
    ];

    return (
        <div className="relative z-30">
            <motion.div
                initial={{ y: -20, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                onClick={() => setIsExpanded(!isExpanded)}
                className={cn(
                    "bg-card shadow-xl rounded-[2.5rem] p-4 space-y-4 border border-border/50 transition-all duration-500",
                    isExpanded ? "rounded-3xl" : ""
                )}
            >
                {/* Search Type Tabs */}
                <div className="flex gap-2 p-1 bg-muted/30 rounded-2xl">
                    {tabs.map((tab) => (
                        <button
                            key={tab.id}
                            onClick={(e) => {
                                e.stopPropagation();
                                setSearchType(tab.id);
                            }}
                            className={cn(
                                "flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all",
                                searchType === tab.id 
                                    ? "bg-primary text-primary-foreground shadow-lg" 
                                    : "text-muted-foreground hover:bg-muted/50"
                            )}
                        >
                            <tab.icon size={14} />
                            {tab.label}
                        </button>
                    ))}
                </div>

                <div className="space-y-3">
                    <div 
                        onClick={() => navigate('/search')}
                        className="flex items-center gap-3 p-4 bg-muted/30 rounded-2xl hover:bg-muted/50 transition-colors group"
                    >
                        <Search size={20} className={cn(
                            "transition-colors",
                            searchType === 'Route' ? "text-primary" : 
                            searchType === 'Stop' ? "text-emerald-500" : "text-amber-500"
                        )} />
                        <span className="text-sm font-bold text-muted-foreground/70">
                            {searchType === 'Route' ? 'Search by route name...' : 
                             searchType === 'Stop' ? 'Search by stop name...' : 'Search by bus number...'}
                        </span>
                    </div>
                </div>

                <AnimatePresence>
                    {isExpanded && history.length > 0 && (
                        <motion.div
                            initial={{ height: 0, opacity: 0 }}
                            animate={{ height: 'auto', opacity: 1 }}
                            exit={{ height: 0, opacity: 0 }}
                            className="overflow-hidden pt-2"
                        >
                            <div className="flex items-center justify-between mb-3 px-2">
                                <h4 className="text-[10px] font-black uppercase tracking-[0.2em] text-muted-foreground">Recent Searches</h4>
                                <button 
                                    onClick={clearHistory}
                                    className="text-[10px] font-black uppercase text-primary hover:underline"
                                >
                                    Clear
                                </button>
                            </div>
                            <div className="space-y-1">
                                {history.map((item, i) => (
                                    <div 
                                        key={i}
                                        onClick={(e) => {
                                            e.stopPropagation();
                                            navigate('/search?q=' + item);
                                        }}
                                        className="flex items-center gap-3 p-3 hover:bg-muted/50 rounded-xl transition-all cursor-pointer group"
                                    >
                                        <Clock size={14} className="text-muted-foreground group-hover:text-primary transition-colors" />
                                        <span className="text-xs font-bold">{item}</span>
                                    </div>
                                ))}
                            </div>
                        </motion.div>
                    )}
                </AnimatePresence>
            </motion.div>
        </div>
    );
};

export default SearchBar;
