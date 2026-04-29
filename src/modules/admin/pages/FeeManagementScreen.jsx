import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
    Users, 
    CreditCard, 
    Search, 
    Filter, 
    Download, 
    CheckCircle2, 
    Clock, 
    AlertCircle, 
    ArrowUpRight,
    TrendingUp,
    ShieldCheck
} from 'lucide-react';
import { cn } from '../lib/utils';
import { feeApi } from '../../../lib/api';
import toast from 'react-hot-toast';

const FeeManagementScreen = () => {
    const [searchTerm, setSearchTerm] = useState('');
    const [filterStatus, setFilterStatus] = useState('All');
    const [fees, setFees] = useState([]);
    const [stats, setStats] = useState({
        totalRevenue: '₹0',
        collectionRate: '0%',
        pendingDues: '₹0',
        complianceIndex: 'High'
    });
    const [isLoading, setIsLoading] = useState(true);

    const fetchData = async () => {
        try {
            const [feeRes, sumRes] = await Promise.all([
                feeApi.getAll(),
                feeApi.getSummary()
            ]);
            
            setFees(feeRes.data.fees.map(f => ({
                id: f.studentID?.email || 'N/A',
                name: f.studentID?.name || 'Unknown Student',
                route: f.busID?.number ? `B-${f.busID.number}` : 'N/A',
                amount: `₹${f.amount}`,
                status: f.status.charAt(0).toUpperCase() + f.status.slice(1),
                date: f.paidDate ? new Date(f.paidDate).toLocaleDateString() : '-',
                _id: f._id
            })));

            const sum = sumRes.data;
            setStats({
                totalRevenue: `₹${sum.totalCollected?.toLocaleString() || 0}`,
                collectionRate: `${sum.collectionRate || 0}%`,
                pendingDues: `₹${sum.totalPending?.toLocaleString() || 0}`,
                complianceIndex: sum.collectionRate > 90 ? 'High' : 'Medium'
            });
        } catch (err) {
            console.error('Failed to fetch fees', err);
        } finally {
            setIsLoading(false);
        }
    };

    useEffect(() => {
        fetchData();
    }, []);

    const filteredData = fees.filter(item => {
        const matchesSearch = item.name.toLowerCase().includes(searchTerm.toLowerCase()) || item.id.includes(searchTerm);
        const matchesFilter = filterStatus === 'All' || item.status === filterStatus;
        return matchesSearch && matchesFilter;
    });

    const handleUpdateStatus = async (id, status) => {
        try {
            await feeApi.updateStatus(id, status);
            toast.success(`Fee marked as ${status}`);
            fetchData();
        } catch (err) {
            toast.error('Failed to update status');
        }
    };

    return (
        <div className="p-8 min-h-screen bg-slate-50">
            <div className="max-w-7xl mx-auto space-y-10">
                {/* Header */}
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
                    <div>
                        <h2 className="text-[10px] font-black text-slate-400 uppercase tracking-[0.3em] mb-1">Financial Operations</h2>
                        <h1 className="text-4xl font-black tracking-tighter text-slate-900">Fee Intelligence <span className="text-blue-600">Hub</span></h1>
                    </div>
                    <div className="flex items-center gap-3">
                        <button className="px-6 py-3 bg-white border border-slate-200 rounded-2xl font-black text-[10px] uppercase tracking-widest text-slate-600 hover:bg-slate-50 transition-all flex items-center gap-2">
                            <Download size={14} /> Export Audit Log
                        </button>
                        <button className="px-6 py-3 bg-blue-600 text-white rounded-2xl font-black text-[10px] uppercase tracking-widest shadow-xl shadow-blue-600/20 hover:scale-[1.02] active:scale-[0.98] transition-all">
                            Generate Invoices
                        </button>
                    </div>
                </div>

                {/* Dashboard Stats */}
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                    {[
                        { label: 'Total Revenue', value: stats.totalRevenue, sub: '+12% from last sem', icon: TrendingUp, color: 'text-emerald-500', bg: 'bg-emerald-500/10' },
                        { label: 'Collection Rate', value: stats.collectionRate, sub: 'Target: 98%', icon: CheckCircle2, color: 'text-blue-500', bg: 'bg-blue-500/10' },
                        { label: 'Pending Dues', value: stats.pendingDues, sub: 'Updated real-time', icon: Clock, color: 'text-amber-500', bg: 'bg-amber-500/10' },
                        { label: 'Compliance Index', value: stats.complianceIndex, sub: '98% Audit pass rate', icon: ShieldCheck, color: 'text-indigo-500', bg: 'bg-indigo-500/10' },
                    ].map((stat, i) => (
                        <motion.div
                            key={i}
                            initial={{ y: 20, opacity: 0 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ delay: i * 0.1 }}
                            className="bg-white p-6 rounded-[2.5rem] border border-slate-200 shadow-sm"
                        >
                            <div className={cn("w-12 h-12 rounded-2xl flex items-center justify-center mb-6", stat.bg, stat.color)}>
                                <stat.icon size={24} />
                            </div>
                            <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">{stat.label}</p>
                            <h3 className="text-3xl font-black tracking-tighter text-slate-900 mb-1">{stat.value}</h3>
                            <p className="text-[10px] font-bold text-slate-500 uppercase tracking-tight">{stat.sub}</p>
                        </motion.div>
                    ))}
                </div>

                {/* Data Table Area */}
                <div className="bg-white rounded-[3rem] border border-slate-200 overflow-hidden shadow-xl shadow-slate-200/50">
                    {/* Controls */}
                    <div className="p-8 border-b border-slate-100 flex flex-col md:flex-row md:items-center justify-between gap-6">
                        <div className="relative flex-1 max-w-md">
                            <Search className="absolute left-5 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
                            <input
                                type="text"
                                placeholder="Search by Student ID or Name..."
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                                className="w-full h-14 bg-slate-50 border border-slate-200 rounded-2xl pl-14 pr-6 text-sm font-bold outline-none focus:border-blue-500 transition-all"
                            />
                        </div>
                        <div className="flex gap-2 p-1 bg-slate-50 rounded-2xl">
                            {['All', 'Paid', 'Pending', 'Overdue'].map((status) => (
                                <button
                                    key={status}
                                    onClick={() => setFilterStatus(status)}
                                    className={cn(
                                        "px-6 py-2.5 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all",
                                        filterStatus === status ? "bg-white text-blue-600 shadow-sm border border-slate-200" : "text-slate-500"
                                    )}
                                >
                                    {status}
                                </button>
                            ))}
                        </div>
                    </div>

                    {/* Table */}
                    <div className="overflow-x-auto">
                        <table className="w-full text-left border-collapse">
                            <thead>
                                <tr className="bg-slate-50 text-[10px] font-black text-slate-400 uppercase tracking-[0.2em]">
                                    <th className="px-8 py-5">Student Identity</th>
                                    <th className="px-8 py-5">Transit Route</th>
                                    <th className="px-8 py-5">Amount Buried</th>
                                    <th className="px-8 py-5">Audit Status</th>
                                    <th className="px-8 py-5 text-right">Actions</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100">
                                <AnimatePresence mode="popLayout">
                                    {filteredData.map((item) => (
                                        <motion.tr
                                            key={item.id}
                                            layout
                                            initial={{ opacity: 0 }}
                                            animate={{ opacity: 1 }}
                                            exit={{ opacity: 0 }}
                                            className="hover:bg-slate-50/50 transition-colors group"
                                        >
                                            <td className="px-8 py-6">
                                                <div className="flex items-center gap-4">
                                                    <div className="w-10 h-10 bg-slate-100 rounded-xl flex items-center justify-center text-slate-400 font-black text-[10px]">
                                                        {item.name.charAt(0)}
                                                    </div>
                                                    <div>
                                                        <p className="text-sm font-black text-slate-900 group-hover:text-blue-600 transition-colors uppercase tracking-tight">{item.name}</p>
                                                        <p className="text-[10px] font-black text-slate-400 tracking-widest uppercase">{item.id}</p>
                                                    </div>
                                                </div>
                                            </td>
                                            <td className="px-8 py-6">
                                                <span className="px-3 py-1 bg-blue-50 text-blue-600 rounded-lg text-[10px] font-black uppercase tracking-widest">
                                                    {item.route}
                                                </span>
                                            </td>
                                            <td className="px-8 py-6">
                                                <p className="text-sm font-black text-slate-900">{item.amount}</p>
                                            </td>
                                            <td className="px-8 py-6">
                                                <div className="flex items-center gap-2">
                                                    <div className={cn(
                                                        "w-2 h-2 rounded-full",
                                                        item.status === 'Paid' ? "bg-emerald-500" : 
                                                        item.status === 'Pending' ? "bg-amber-500" : "bg-red-500"
                                                    )} />
                                                    <span className={cn(
                                                        "text-[10px] font-black uppercase tracking-widest",
                                                        item.status === 'Paid' ? "text-emerald-600" : 
                                                        item.status === 'Pending' ? "text-amber-600" : "text-red-600"
                                                    )}>
                                                        {item.status}
                                                    </span>
                                                </div>
                                            </td>
                                            <td className="px-8 py-6 text-right">
                                                <button className="p-2 text-slate-400 hover:text-blue-600 transition-colors">
                                                    <ArrowUpRight size={20} />
                                                </button>
                                            </td>
                                        </motion.tr>
                                    ))}
                                </AnimatePresence>
                            </tbody>
                        </table>
                    </div>
                </div>

                {/* Legend / Security Footer */}
                <div className="flex items-center justify-between px-8 py-6 bg-slate-900 rounded-[2rem] text-white">
                    <div className="flex items-center gap-4">
                        <ShieldCheck className="text-blue-400" size={24} />
                        <p className="text-[10px] font-black uppercase tracking-[0.2em] opacity-80">
                            Finance Gateway v4.0 Secured Encryption Bridge • Compliant with Patent ID #124
                        </p>
                    </div>
                    <div className="hidden md:flex items-center gap-3">
                        <div className="flex -space-x-3">
                            {[1,2,3].map(i => (
                                <div key={i} className="w-8 h-8 rounded-full bg-slate-800 border-2 border-slate-900 flex items-center justify-center text-[8px] font-black">
                                    OP
                                </div>
                            ))}
                        </div>
                        <span className="text-[10px] font-black uppercase tracking-widest opacity-60">3 Operators Active</span>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default FeeManagementScreen;
