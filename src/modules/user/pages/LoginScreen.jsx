import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Phone, ArrowRight, Chrome, UserPlus } from 'lucide-react';

const LoginScreen = () => {
    const [phone, setPhone] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const [isGoogleLoading, setIsGoogleLoading] = useState(false);
    const navigate = useNavigate();

    const handleSendOTP = (e) => {
        e.preventDefault();
        if (phone.length < 10) return;

        setIsLoading(true);
        // Simulate API call
        setTimeout(() => {
            setIsLoading(false);
            navigate('/otp', { state: { phone } });
        }, 1500);
    };

    const handleGoogleLogin = () => {
        setIsGoogleLoading(true);
        setTimeout(() => {
            setIsGoogleLoading(false);
            navigate('/');
        }, 2000);
    };

    const handleRegister = () => {
        navigate('/register');
    };

    return (
        <div className="min-h-screen w-screen bg-background p-8 flex flex-col pt-20">
            <motion.div
                initial={{ y: -20, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                className="mb-12"
            >
                <div className="w-16 h-16 bg-primary rounded-2xl mb-8 flex items-center justify-center shadow-2xl shadow-primary/20">
                    <Chrome size={32} className="text-white" />
                </div>
                <h1 className="text-4xl font-black tracking-tighter mb-2">Welcome Back!</h1>
                <p className="text-muted-foreground text-lg font-bold">Sign in to sync your transit history.</p>
            </motion.div>

            <motion.form
                initial={{ y: 20, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                transition={{ delay: 0.2 }}
                onSubmit={handleSendOTP}
                className="space-y-6"
            >
                <div className="relative">
                    <div className="absolute left-4 top-1/2 -translate-y-1/2 text-muted-foreground flex items-center gap-2 border-r pr-3">
                        <span className="text-sm font-bold">+91</span>
                    </div>
                    <input
                        type="tel"
                        maxLength={10}
                        value={phone}
                        onChange={(e) => setPhone(e.target.value.replace(/\D/g, ''))}
                        placeholder="Phone Number"
                        className="w-full h-16 bg-muted/30 border-2 border-transparent focus:border-primary rounded-2xl pl-20 pr-4 text-xl font-bold tracking-widest placeholder:text-muted-foreground/50 transition-all outline-none"
                        required
                    />
                </div>

                <button
                    disabled={phone.length < 10 || isLoading || isGoogleLoading}
                    className="w-full h-16 bg-primary text-primary-foreground rounded-2xl font-black text-xs uppercase tracking-[0.2em] shadow-lg disabled:opacity-50 disabled:grayscale transition-all flex items-center justify-center gap-2"
                >
                    {isLoading ? (
                        <div className="w-6 h-6 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    ) : (
                        <>
                            Receive Verification Code <ArrowRight size={20} />
                        </>
                    )}
                </button>
            </motion.form>

            <div className="relative my-10">
                <div className="absolute inset-0 flex items-center">
                    <div className="w-full border-t border-border"></div>
                </div>
                <div className="relative flex justify-center text-xs font-black uppercase tracking-widest">
                    <span className="bg-background px-4 text-muted-foreground">Secure Identity Protocol</span>
                </div>
            </div>

            <motion.button
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 0.4 }}
                disabled={isLoading || isGoogleLoading}
                onClick={handleGoogleLogin}
                className="w-full h-16 bg-card border border-border rounded-2xl font-black text-xs uppercase tracking-[0.2em] flex items-center justify-center gap-4 hover:bg-muted transition-all active:scale-95 shadow-sm"
            >
                {isGoogleLoading ? (
                    <div className="w-6 h-6 border-2 border-primary/30 border-t-primary rounded-full animate-spin" />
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
                        Continue with Google
                    </>
                )}
            </motion.button>

            {/* NEW REGISTER BUTTON */}
            <motion.button
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: 0.6 }}
                onClick={handleRegister}
                disabled={isLoading || isGoogleLoading}
                className="w-full h-16 bg-gradient-to-r from-secondary to-primary/80 border border-transparent rounded-2xl font-black text-xs uppercase tracking-[0.2em] flex items-center justify-center gap-3 hover:from-secondary/90 hover:to-primary text-primary-foreground shadow-lg hover:shadow-xl transition-all active:scale-95 disabled:opacity-50 disabled:grayscale mt-4"
            >
                <UserPlus size={20} />
                Create New Account
            </motion.button>

            <div className="mt-auto text-center">
                <p className="text-[10px] font-black uppercase tracking-widest text-muted-foreground mb-8">
                    Authenticated by YATRA v4.0 • <span className="text-primary font-black">Legal Compliance</span>
                </p>
            </div>
        </div>
    );
};

export default LoginScreen;