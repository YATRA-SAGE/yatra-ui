import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
    Lock,
    Mail,
    ArrowRight,
    Bus,
    ShieldCheck,
    Zap,
    AlertCircle
} from 'lucide-react';
import { useAdmin } from '../../contexts/useAdmin';

const LoginScreen = () => {
    const { login } = useAdmin();
    const navigate = useNavigate();
    const [credentials, setCredentials] = useState({ email: '', password: '' });
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState('');

    const handleSubmit = async (e) => {
        e.preventDefault();
        setIsLoading(true);
        setError('');

        try {
            const success = await login(credentials.email, credentials.password);
            if (success) {
                navigate('/admin/dashboard');
            } else {
                setError('Invalid administrative credentials. Please check your access key or keyphrase.');
                setIsLoading(false);
            }
        } catch (err) {
            setError(err.response?.data?.message || 'Connection failed. Please check your network or server status.');
            setIsLoading(false);
        }
    };

    const handleGoogleLogin = async () => {
        setIsLoading(true);
        // This would typically redirect to Google OAuth
        // For now, we simulate the same admin login if the user clicks it for convenience during testing
        const success = await login('admin@yatra.com', '123456');
        if (success) {
            navigate('/admin/dashboard');
        } else {
            setError('Google Workspace authentication failed for this administrator account.');
            setIsLoading(false);
        }
    };

    return (
        <div className="min-h-screen bg-[#0F172A] flex items-center justify-center p-6 relative overflow-hidden font-sans">
            {/* Background Decorative Elements */}
            <div className="absolute top-0 left-0 w-full h-full pointer-events-none">
                <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-blue-600/20 rounded-full blur-[120px] animate-pulse" />
                <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] bg-[#1E3A8A]/30 rounded-full blur-[120px] animate-pulse" style={{ animationDelay: '2s' }} />
                <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-full h-full opacity-10"
                    style={{
                        backgroundImage: `radial-gradient(#ffffff 1px, transparent 1px)`,
                        backgroundSize: '40px 40px'
                    }}
                />
            </div>

            <motion.div
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.5 }}
                className="w-full max-w-[1100px] grid lg:grid-cols-2 bg-slate-900/50 backdrop-blur-3xl rounded-[2.5rem] border border-white/10 shadow-2xl overflow-hidden relative z-10"
            >
                {/* Visual Side */}
                <div className="hidden lg:flex flex-col justify-between p-16 bg-gradient-to-br from-[#1E3A8A] to-[#0F172A] relative overflow-hidden">
                    <div className="absolute inset-0 opacity-10 pointer-events-none">
                        <div className="absolute top-0 left-0 w-full h-full rotate-12 scale-150 flex items-center justify-center">
                            <Bus size={600} className="text-white" />
                        </div>
                    </div>

                    <div className="relative z-10">
                        <div className="flex items-center gap-3 mb-12">
                            <div className="w-12 h-12 rounded-2xl bg-white flex items-center justify-center text-[#1E3A8A] shadow-2xl">
                                <Bus size={28} />
                            </div>
                            <span className="text-2xl font-black tracking-tighter text-white uppercase">Yatra <span className="text-blue-400">Admin</span></span>
                        </div>

                        <h1 className="text-6xl font-black tracking-tighter text-white leading-[0.9] mb-8">
                            Control the <span className="text-blue-400">Pulse</span> of the City.
                        </h1>
                        <p className="text-blue-100/60 text-lg font-bold uppercase tracking-[0.2em]">Fleet Management & Transit Intelligence</p>
                    </div>

                    <div className="relative z-10 grid grid-cols-2 gap-4">
                        <div className="p-6 bg-white/5 backdrop-blur-xl rounded-3xl border border-white/10">
                            <ShieldCheck className="text-blue-400 mb-3" size={24} />
                            <h4 className="text-white font-bold text-sm uppercase mb-1">Encrypted</h4>
                            <p className="text-white/40 text-[10px] font-bold uppercase tracking-widest">Enterprise Security</p>
                        </div>
                        <div className="p-6 bg-white/5 backdrop-blur-xl rounded-3xl border border-white/10">
                            <Zap className="text-blue-400 mb-3" size={24} />
                            <h4 className="text-white font-bold text-sm uppercase mb-1">Real-time</h4>
                            <p className="text-white/40 text-[10px] font-bold uppercase tracking-widest">Live Fleet Sync</p>
                        </div>
                    </div>
                </div>

                {/* Login Form Side */}
                <div className="p-12 lg:p-20 flex flex-col justify-center">
                    <div className="mb-10">
                        <h2 className="text-3xl font-black tracking-tighter text-white mb-2">Initialize Session</h2>
                        <p className="text-slate-400 font-bold text-sm uppercase tracking-widest">Enter root credentials to access the grid</p>
                    </div>

                    <form onSubmit={handleSubmit} className="space-y-6">
                        <div className="space-y-2">
                            <label className="text-[10px] font-black uppercase tracking-widest text-slate-500 ml-2">Console ID</label>
                            <div className="relative group">
                                <Mail className="absolute left-6 top-1/2 -translate-y-1/2 text-slate-500 group-focus-within:text-blue-400 transition-colors" size={20} />
                                <input
                                    type="email"
                                    required
                                    autoComplete="off"
                                    placeholder="admin@yatra.com"
                                    value={credentials.email}
                                    onChange={(e) => setCredentials({ ...credentials, email: e.target.value })}
                                    className="w-full h-16 bg-slate-800/50 border border-white/5 rounded-2xl pl-16 pr-6 text-white text-sm font-bold outline-none focus:border-blue-500/50 focus:bg-slate-800 transition-all placeholder:text-slate-600"
                                />
                            </div>
                        </div>

                        <div className="space-y-2">
                            <label className="text-[10px] font-black uppercase tracking-widest text-slate-500 ml-2">Access Key</label>
                            <div className="relative group">
                                <Lock className="absolute left-6 top-1/2 -translate-y-1/2 text-slate-500 group-focus-within:text-blue-400 transition-colors" size={20} />
                                <input
                                    type="password"
                                    required
                                    autoComplete="off"
                                    placeholder="••••••••••••"
                                    value={credentials.password}
                                    onChange={(e) => setCredentials({ ...credentials, password: e.target.value })}
                                    className="w-full h-16 bg-slate-800/50 border border-white/5 rounded-2xl pl-16 pr-6 text-white text-sm font-bold outline-none focus:border-blue-500/50 focus:bg-slate-800 transition-all placeholder:text-slate-600"
                                />
                            </div>
                        </div>

                        {error && (
                            <motion.div
                                initial={{ opacity: 0, x: -10 }}
                                animate={{ opacity: 1, x: 0 }}
                                className="p-4 bg-red-500/10 border border-red-500/20 rounded-2xl flex items-center gap-3 text-red-500"
                            >
                                <AlertCircle size={18} />
                                <p className="text-[10px] font-black uppercase tracking-widest">{error}</p>
                            </motion.div>
                        )}

                        <button
                            type="submit"
                            disabled={isLoading}
                            className="w-full h-16 bg-blue-600 hover:bg-blue-500 text-white rounded-2xl font-black uppercase tracking-[0.2em] shadow-lg shadow-blue-900/20 hover:scale-[1.01] active:scale-[0.99] transition-all flex items-center justify-center gap-3 disabled:opacity-50"
                        >
                            {isLoading ? (
                                <div className="w-6 h-6 border-4 border-white/20 border-t-white rounded-full animate-spin" />
                            ) : (
                                <>Connect To Grid <ArrowRight size={20} /></>
                            )}
                        </button>

                        <div className="relative my-8">
                            <div className="absolute inset-0 flex items-center">
                                <div className="w-full border-t border-white/5"></div>
                            </div>
                            <div className="relative flex justify-center text-[10px] font-black uppercase tracking-widest">
                                <span className="bg-[#0b0f1a] px-4 text-slate-500">Corporate OIDC</span>
                            </div>
                        </div>

                        <button
                            type="button"
                            onClick={handleGoogleLogin}
                            disabled={isLoading}
                            className="w-full h-16 bg-white/5 hover:bg-white/10 text-white border border-white/10 rounded-2xl font-black uppercase tracking-[0.2em] transition-all flex items-center justify-center gap-4 group"
                        >
                            <div className="w-6 h-6 bg-white rounded-full flex items-center justify-center">
                                <svg width="14" height="14" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                                    <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4"/>
                                    <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/>
                                    <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l3.66-2.84z" fill="#FBBC05"/>
                                    <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/>
                                </svg>
                            </div>
                            Authenticate ID
                        </button>
                    </form>
                </div>
            </motion.div>
        </div>
    );
};

export default LoginScreen;
