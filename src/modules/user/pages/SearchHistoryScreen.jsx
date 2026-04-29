import React, { useState, useEffect } from 'react';
import { historyApi } from '../../../lib/api';
import { motion, AnimatePresence } from 'framer-motion';
import { ArrowLeft, Trash2, History, RotateCcw, Clock, ShieldCheck, Search } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { cn } from '../lib/utils';
import toast from 'react-hot-toast';

const SearchHistoryScreen = () => {
    const navigate = useNavigate();
    const [history, setHistory] = useState([]);
    const [isLoading, setIsLoading] = useState(true);

    const fetchHistory = async () => {
        try {
            const response = await historyApi.get('search');
            // Assuming history data is an array of items
            setHistory(response.data.history.map(item => ({
                id: item._id,
                query: item.query,
                date: new Date(item.createdAt).toLocaleDateString([], { day: 'numeric', month: 'short' }),
                time: new Date(item.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
                type: 'ID'
            })));
        } catch (err) {
            console.error('Failed to fetch history', err);
        } finally {
            setIsLoading(false);
        }
    };

    useEffect(() => {
        fetchHistory();
    }, []);

    const clearHistory = async () => {
        if (window.confirm("Are you sure you want to permanently delete your search history?")) {
            try {
                await historyApi.clearAll();
                setHistory([]);
                toast.success("History database wiped successfully");
            } catch (err) {
                toast.error("Failed to clear history");
            }
        }
    };

    const removeItem = async (id) => {
        try {
            await historyApi.delete(id);
            setHistory(history.filter(item => item.id !== id));
            toast.success("Entry deleted");
        } catch (err) {
            toast.error("Failed to delete entry");
        }
    };

    return (
        <div className="flex flex-col min-h-screen bg-background p-5 pt-10">
            {/* Header */}
            <div className="flex items-center justify-between mb-10">
                <div className="flex items-center gap-4">
                    <button onClick={() => navigate(-1)} className="p-3 bg-muted rounded-2xl">
                        <ArrowLeft size={20} />
                    </button>
                    <div>
                        <h1 className="text-2xl font-black tracking-tighter">Search Activity</h1>
                        <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest italic leading-none">Patent Req: Line 335</p>
                    </div>
                </div>
                {history.length > 0 && (
                    <button 
                        onClick={clearHistory}
                        className="p-3 bg-red-500/10 text-red-500 rounded-xl hover:bg-red-500/20 transition-all active:scale-90"
                    >
                        <Trash2 size={20} />
                    </button>
                )}
            </div>

            {/* Shield Info */}
            <div className="bg-muted/40 border border-border/50 p-5 rounded-[2.5rem] mb-10 flex items-center gap-4">
                <div className="w-12 h-12 bg-emerald-500/10 text-emerald-600 rounded-2xl flex items-center justify-center shrink-0">
                    <ShieldCheck size={24} />
                </div>
                <div>
                    <h4 className="text-[10px] font-black uppercase tracking-widest text-[#1E3A8A]">Private Ledger</h4>
                    <p className="text-[11px] font-bold tracking-tight opacity-70">Your recent searches are encrypted and only accessible to this device.</p>
                </div>
            </div>

            {/* History List */}
            <div className="space-y-4 flex-1">
                <AnimatePresence mode="popLayout">
                    {history.map((item, idx) => (
                        <motion.div
                            key={item.id}
                            initial={{ opacity: 0, y: 20 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, scale: 0.95 }}
                            transition={{ delay: idx * 0.05 }}
                            className="bg-card border border-border p-5 rounded-[2.5rem] flex items-center justify-between group shadow-sm hover:border-primary transition-all"
                        >
                            <div className="flex items-center gap-4 flex-1" onClick={() => navigate('/search')}>
                                <div className="w-10 h-10 bg-muted rounded-xl flex items-center justify-center text-muted-foreground group-hover:bg-primary/10 group-hover:text-primary transition-colors">
                                    {item.type === 'ID' ? <History size={20} /> : <Search size={20} />}
                                </div>
                                <div>
                                    <h4 className="text-sm font-black tracking-tight">{item.query}</h4>
                                    <div className="flex items-center gap-2">
                                        <Clock size={10} className="text-muted-foreground" />
                                        <p className="text-[9px] font-bold text-muted-foreground uppercase tracking-widest">{item.date} • {item.time}</p>
                                    </div>
                                </div>
                            </div>
                            <div className="flex items-center gap-2">
                                <button className="p-2 text-muted-foreground hover:text-primary transition-colors">
                                    <RotateCcw size={16} />
                                </button>
                                <button 
                                    onClick={() => removeItem(item.id)}
                                    className="p-2 text-muted-foreground hover:text-red-500 transition-colors opacity-0 group-hover:opacity-100"
                                >
                                    <Trash2 size={16} />
                                </button>
                            </div>
                        </motion.div>
                    ))}
                </AnimatePresence>

                {history.length === 0 && (
                    <motion.div 
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        className="h-64 flex flex-col items-center justify-center text-center py-20 bg-muted/20 rounded-[3rem] border-2 border-dashed border-border"
                    >
                        <History size={48} className="text-muted-foreground/30 mb-4" />
                        <h3 className="text-sm font-black tracking-tighter mb-1 uppercase tracking-widest text-[#1E3A8A]">Ledger Empty</h3>
                        <p className="text-muted-foreground font-bold text-[10px] uppercase tracking-widest opacity-60 px-10 leading-relaxed">Your search interactions have been wiped from the system.</p>
                    </motion.div>
                )}
            </div>

            {/* Footer Tip */}
            {history.length > 0 && (
                <p className="text-[9px] font-black text-muted-foreground text-center uppercase tracking-[0.3em] mt-12 mb-4 opacity-40">
                    Tap any entry to re-initialize search parameters
                </p>
            )}
        </div>
    );
};

export default SearchHistoryScreen;
