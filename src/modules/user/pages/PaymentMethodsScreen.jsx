import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
    ArrowLeft, ShieldCheck, Receipt, Download,
    Calendar, IndianRupee, AlertCircle, Loader2
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { cn } from '../lib/utils';
import { feeApi } from '../../../lib/api';
import toast from 'react-hot-toast';

const PaymentMethodsScreen = () => {
    const navigate   = useNavigate();
    const [feeHistory, setFeeHistory] = useState([]);
    const [isLoading,  setIsLoading]  = useState(true);

    useEffect(() => {
        const fetchFees = async () => {
            try {
                const res = await feeApi.getMyFees();
                // ✅ FIX: Backend now returns { fees: [] }, handle both shapes safely
                const raw  = res?.data?.fees ?? res?.data?.fee ?? res?.data ?? [];
                const list = Array.isArray(raw) ? raw : [raw];

                setFeeHistory(
                    list.filter(Boolean).map(fee => ({
                        id:      fee._id,
                        label:   `${fee.academicYear ?? '—'} Bus Fee`,
                        amount:  fee.amount ?? 0,
                        date:    fee.paidDate
                                    ? new Date(fee.paidDate).toLocaleDateString('en-IN', {
                                        day: '2-digit', month: 'short', year: 'numeric'
                                      })
                                    : null,
                        dueDate: fee.dueDate
                                    ? new Date(fee.dueDate).toLocaleDateString('en-IN', {
                                        day: '2-digit', month: 'short', year: 'numeric'
                                      })
                                    : null,
                        status:  fee.status ?? 'pending',
                        semester: fee.semester ?? null,
                    }))
                );
            } catch (err) {
                console.error('Failed to fetch fees', err);
                toast.error('Failed to load fee records');
            } finally {
                setIsLoading(false);
            }
        };
        fetchFees();
    }, []);

    const pendingFees = feeHistory.filter(f => f.status !== 'paid');
    const paidFees    = feeHistory.filter(f => f.status === 'paid');
    const totalDue    = pendingFees.reduce((sum, f) => sum + f.amount, 0);

    const statusStyle = (status) => {
        if (status === 'paid')    return 'bg-emerald-500/10 text-emerald-600';
        if (status === 'overdue') return 'bg-red-500/10 text-red-500';
        return 'bg-amber-500/10 text-amber-600';
    };

    const statusLabel = (status) => {
        if (status === 'paid')    return 'Paid';
        if (status === 'overdue') return 'Overdue';
        return 'Pending';
    };

    return (
        <div className="flex flex-col min-h-screen bg-background pb-28">

            {/* Header */}
            <div className="bg-card border-b border-border p-5 pt-8 sticky top-0 z-20 shadow-sm">
                <div className="flex items-center gap-4">
                    <button
                        onClick={() => navigate(-1)}
                        className="p-2 -ml-2 text-muted-foreground hover:bg-muted rounded-xl transition-colors"
                    >
                        <ArrowLeft size={22} />
                    </button>
                    <div>
                        <h1 className="text-xl font-black tracking-tighter">Fee Records</h1>
                        <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest">
                            {isLoading ? '...' : `${feeHistory.length} record${feeHistory.length !== 1 ? 's' : ''}`}
                        </p>
                    </div>
                </div>
            </div>

            <div className="p-5 space-y-6">

                {/* Loading */}
                {isLoading && (
                    <div className="flex flex-col items-center py-24 gap-4">
                        <Loader2 size={28} className="text-primary animate-spin" />
                        <p className="text-[10px] font-black text-muted-foreground uppercase tracking-widest">
                            Fetching Records...
                        </p>
                    </div>
                )}

                <AnimatePresence>
                    {!isLoading && (
                        <motion.div
                            initial={{ opacity: 0, y: 16 }}
                            animate={{ opacity: 1, y: 0 }}
                            className="space-y-6"
                        >
                            {/* ── Pending / Due Banner ── */}
                            {pendingFees.length > 0 && (
                                <div className="bg-amber-500/10 border border-amber-500/20 p-6 rounded-[2.5rem] relative overflow-hidden">
                                    <div className="absolute top-4 right-4 px-3 py-1 bg-amber-500 text-white rounded-full text-[8px] font-black uppercase tracking-widest">
                                        Action Required
                                    </div>
                                    <div className="flex items-start gap-4 mb-5">
                                        <div className="p-3.5 bg-amber-500 text-white rounded-2xl shrink-0">
                                            <IndianRupee size={22} />
                                        </div>
                                        <div>
                                            <p className="text-[10px] font-black uppercase tracking-widest text-amber-600 mb-1">
                                                Total Due
                                            </p>
                                            <h3 className="text-3xl font-black tracking-tighter text-foreground">
                                                ₹{totalDue.toLocaleString('en-IN')}
                                            </h3>
                                            <p className="text-[10px] font-bold text-amber-700 mt-1">
                                                {pendingFees.length} pending fee{pendingFees.length !== 1 ? 's' : ''}
                                            </p>
                                        </div>
                                    </div>

                                    {pendingFees.map(fee => (
                                        <div key={fee.id} className="flex items-center justify-between mb-3 last:mb-0">
                                            <div>
                                                <p className="text-xs font-black">{fee.label}</p>
                                                {fee.dueDate && (
                                                    <div className="flex items-center gap-1.5 mt-0.5 text-amber-700">
                                                        <Calendar size={10} />
                                                        <span className="text-[9px] font-bold">Due {fee.dueDate}</span>
                                                    </div>
                                                )}
                                            </div>
                                            <span className="text-sm font-black">
                                                ₹{fee.amount.toLocaleString('en-IN')}
                                            </span>
                                        </div>
                                    ))}

                                    <button className="w-full py-4 bg-amber-500 text-white rounded-2xl font-black text-[10px] uppercase tracking-widest shadow-lg shadow-amber-500/20 active:scale-[0.98] transition-all mt-4">
                                        Pay Now — ₹{totalDue.toLocaleString('en-IN')}
                                    </button>
                                </div>
                            )}

                            {/* ── All Clear Banner ── */}
                            {pendingFees.length === 0 && feeHistory.length > 0 && (
                                <div className="bg-emerald-500/10 border border-emerald-500/20 p-6 rounded-[2.5rem] flex items-center gap-4">
                                    <div className="w-12 h-12 bg-emerald-500 text-white rounded-2xl flex items-center justify-center shrink-0">
                                        <ShieldCheck size={22} />
                                    </div>
                                    <div>
                                        <p className="text-sm font-black text-emerald-600">All Fees Cleared</p>
                                        <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest mt-0.5">
                                            No dues pending this semester
                                        </p>
                                    </div>
                                </div>
                            )}

                            {/* ── Fee History ── */}
                            {feeHistory.length > 0 && (
                                <div className="space-y-3">
                                    <h3 className="text-[10px] font-black uppercase tracking-[0.2em] text-muted-foreground px-1">
                                        Fee History · {feeHistory.length} record{feeHistory.length !== 1 ? 's' : ''}
                                    </h3>
                                    {feeHistory.map((item, i) => (
                                        <motion.div
                                            key={item.id}
                                            initial={{ opacity: 0, y: 8 }}
                                            animate={{ opacity: 1, y: 0 }}
                                            transition={{ delay: i * 0.05 }}
                                            className="p-5 bg-card border border-border rounded-3xl flex items-center justify-between shadow-sm"
                                        >
                                            <div className="flex items-center gap-4">
                                                <div className={cn(
                                                    'w-12 h-12 rounded-2xl flex items-center justify-center shrink-0',
                                                    item.status === 'paid'    ? 'bg-emerald-500/10 text-emerald-500' :
                                                    item.status === 'overdue' ? 'bg-red-500/10 text-red-500' :
                                                                                'bg-amber-500/10 text-amber-500'
                                                )}>
                                                    <Receipt size={22} />
                                                </div>
                                                <div>
                                                    <h4 className="text-sm font-black tracking-tight">{item.label}</h4>
                                                    <div className="flex items-center gap-2 mt-0.5 flex-wrap">
                                                        <span className={cn(
                                                            'text-[8px] font-black uppercase px-2 py-0.5 rounded-full tracking-widest',
                                                            statusStyle(item.status)
                                                        )}>
                                                            {statusLabel(item.status)}
                                                        </span>
                                                        {(item.date || item.dueDate) && (
                                                            <span className="text-[9px] font-bold text-muted-foreground">
                                                                {item.status === 'paid' ? item.date : `Due ${item.dueDate}`}
                                                            </span>
                                                        )}
                                                    </div>
                                                </div>
                                            </div>
                                            <div className="flex flex-col items-end gap-1.5 shrink-0 ml-2">
                                                <span className="text-sm font-black tracking-tight">
                                                    ₹{item.amount.toLocaleString('en-IN')}
                                                </span>
                                                {item.status === 'paid' && (
                                                    <button
                                                        className="p-1.5 hover:bg-primary/10 rounded-lg text-primary transition-colors"
                                                        title="Download receipt"
                                                    >
                                                        <Download size={14} />
                                                    </button>
                                                )}
                                            </div>
                                        </motion.div>
                                    ))}
                                </div>
                            )}

                            {/* ── Empty State ── */}
                            {feeHistory.length === 0 && (
                                <div className="flex flex-col items-center py-20 gap-4">
                                    <div className="w-20 h-20 bg-muted/30 rounded-full flex items-center justify-center text-muted-foreground/40">
                                        <Receipt size={36} />
                                    </div>
                                    <p className="text-sm font-bold text-muted-foreground uppercase tracking-widest text-center">
                                        No fee records yet
                                    </p>
                                    <p className="text-[10px] text-muted-foreground text-center max-w-[200px]">
                                        Fee records assigned by admin will appear here
                                    </p>
                                </div>
                            )}

                            {/* ── Compliance Footer ── */}
                            <div className="p-5 bg-muted/30 rounded-3xl border border-dashed border-border flex items-center gap-4">
                                <AlertCircle size={18} className="text-blue-500 shrink-0" />
                                <p className="text-[9px] font-black text-muted-foreground leading-relaxed uppercase tracking-[0.1em]">
                                    Fee records are managed by your institution. Contact admin for disputes.
                                </p>
                            </div>
                        </motion.div>
                    )}
                </AnimatePresence>
            </div>
        </div>
    );
};

export default PaymentMethodsScreen;