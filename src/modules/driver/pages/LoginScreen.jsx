import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { IdCard, ArrowRight, ShieldCheck } from 'lucide-react';
import { driverAuthApi } from '../../../lib/api';
import toast from 'react-hot-toast';

const LoginScreen = () => {
    const [licenseId,       setLicenseId]       = useState('');
    const [isLoading,       setIsLoading]       = useState(false);
    const [isGoogleLoading, setIsGoogleLoading] = useState(false);
    const navigate = useNavigate();

    const handleLogin = async (e) => {
        e.preventDefault();
        if (!licenseId.trim()) return;

        setIsLoading(true);
        try {
            // ✅ Step 1 — send OTP to driver's registered email
            const res = await driverAuthApi.sendOtp(licenseId.trim());

            toast.success(`OTP sent to ${res.data.email}`);

            // ✅ Step 2 — go to OTP screen with licenseId + masked email
            navigate('/driver/otp', {
                state: {
                    licenseId: licenseId.trim(),
                    email:     res.data.email,
                },
            });
        } catch (err) {
            const message = err.response?.data?.error
                         ?? err.message
                         ?? 'Login failed — check your License ID';
            toast.error(message);
        } finally {
            setIsLoading(false);
        }
    };

    const handleGoogleLogin = () => {
        setIsGoogleLoading(true);
        setTimeout(() => {
            setIsGoogleLoading(false);
            toast('Google login not configured yet', { icon: '⚠️' });
        }, 1000);
    };

    return (
        <div className="h-screen w-screen bg-background p-8 flex flex-col justify-between overflow-hidden">
            <div className="pt-12">

                {/* ── Logo ──────────────────────────────────────────────── */}
                <motion.div
                    initial={{ scale: 0.9, opacity: 0 }}
                    animate={{ scale: 1,   opacity: 1 }}
                    className="w-16 h-16 bg-driver-primary rounded-2xl flex items-center justify-center text-driver-primary-foreground shadow-xl shadow-driver-primary/20 mb-8"
                >
                    <svg width="32" height="32" viewBox="0 0 24 24" fill="none"
                        stroke="currentColor" strokeWidth="2.5"
                        strokeLinecap="round" strokeLinejoin="round">
                        <path d="M19 17h2c.6 0 1-.4 1-1v-3c0-.9-.7-1.7-1.5-1.9C18.7 10.6 16 10 16 10s-1.3-1.4-2.2-2.3c-.5-.4-1.1-.7-1.8-.7H5c-1.1 0-2 .9-2 2v7h2" />
                        <circle cx="7"  cy="17" r="2" />
                        <circle cx="17" cy="17" r="2" />
                    </svg>
                </motion.div>

                {/* ── Heading ───────────────────────────────────────────── */}
                <motion.div
                    initial={{ y: 20, opacity: 0 }}
                    animate={{ y: 0,  opacity: 1 }}
                    transition={{ delay: 0.1 }}
                >
                    <h1 className="text-4xl font-black tracking-tighter mb-2 text-driver-primary">
                        Pilot Portal
                    </h1>
                    <p className="text-muted-foreground font-bold text-sm tracking-tight leading-relaxed">
                        Secure terminal for verified YATRA transit operators.
                    </p>
                </motion.div>

                {/* ── Form ──────────────────────────────────────────────── */}
                <motion.form
                    initial={{ y: 20, opacity: 0 }}
                    animate={{ y: 0,  opacity: 1 }}
                    transition={{ delay: 0.2 }}
                    onSubmit={handleLogin}
                    className="mt-12 space-y-6"
                >
                    <div className="relative">
                        <div className="absolute left-5 top-1/2 -translate-y-1/2 text-muted-foreground">
                            <IdCard size={20} />
                        </div>
                        <input
                            type="text"
                            placeholder="License ID  e.g. LIC-9999"
                            value={licenseId}
                            onChange={(e) => setLicenseId(e.target.value)}
                            autoCapitalize="characters"
                            autoCorrect="off"
                            spellCheck={false}
                            className="w-full h-16 bg-muted/50 border-2 border-transparent focus:border-driver-primary rounded-2xl pl-14 pr-6 text-lg font-bold outline-none transition-all placeholder:text-muted-foreground/50"
                        />
                    </div>

                    <button
                        type="submit"
                        disabled={!licenseId.trim() || isLoading || isGoogleLoading}
                        className="w-full h-16 bg-driver-primary text-driver-primary-foreground rounded-2xl font-black text-[10px] uppercase tracking-[0.2em] shadow-2xl flex items-center justify-center gap-2 active:scale-95 transition-all disabled:opacity-50 disabled:scale-100"
                    >
                        {isLoading ? (
                            <div className="w-6 h-6 border-[3px] border-white/30 border-t-white rounded-full animate-spin" />
                        ) : (
                            <>SEND OTP <ArrowRight size={20} /></>
                        )}
                    </button>
                </motion.form>

                {/* ── Divider ───────────────────────────────────────────── */}
                <div className="relative my-10">
                    <div className="absolute inset-0 flex items-center">
                        <div className="w-full border-t border-border" />
                    </div>
                    <div className="relative flex justify-center text-[8px] font-black uppercase tracking-widest">
                        <span className="bg-background px-4 text-muted-foreground">
                            Encryption Bridge
                        </span>
                    </div>
                </div>

                {/* ── Google login ──────────────────────────────────────── */}
                <motion.button
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ delay: 0.4 }}
                    type="button"
                    disabled={isLoading || isGoogleLoading}
                    onClick={handleGoogleLogin}
                    className="w-full h-16 bg-card border border-border rounded-2xl font-black text-xs uppercase tracking-[0.2em] flex items-center justify-center gap-4 hover:bg-muted transition-all active:scale-95 shadow-sm disabled:opacity-50"
                >
                    {isGoogleLoading ? (
                        <div className="w-6 h-6 border-2 border-driver-primary/30 border-t-driver-primary rounded-full animate-spin" />
                    ) : (
                        <>
                            <div className="w-6 h-6 bg-white rounded-full flex items-center justify-center border border-border">
                                <svg width="14" height="14" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                                    <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4"/>
                                    <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/>
                                    <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l3.66-2.84z" fill="#FBBC05"/>
                                    <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/>
                                </svg>
                            </div>
                            Continue via Fleet Identity
                        </>
                    )}
                </motion.button>
            </div>

            {/* ── Footer ────────────────────────────────────────────────── */}
            <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 0.5 }}
                className="flex items-center justify-center gap-2 text-muted-foreground pb-8"
            >
                <ShieldCheck size={16} className="text-driver-primary" />
                <span className="text-[9px] font-black uppercase tracking-[0.2em]">
                    Pilot Compliance Required · YATRA v4.0
                </span>
            </motion.div>
        </div>
    );
};

export default LoginScreen;