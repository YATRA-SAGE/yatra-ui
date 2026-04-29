import React, { useState, useEffect, useRef } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowLeft, CheckCircle2, Mail } from 'lucide-react';
import { useDriver } from '../contexts/DriverContext';   // ✅ import context
import { driverAuthApi } from '../../../lib/api';
import toast from 'react-hot-toast';

const OTPScreen = () => {
    const [otp,       setOtp]       = useState(['', '', '', '', '', '']);
    const [timer,     setTimer]     = useState(30);
    const [isLoading, setIsLoading] = useState(false);
    const navigate        = useNavigate();
    const location        = useLocation();
    const inputs          = useRef([]);
    const { loginWithData } = useDriver();  // ✅ use context

    const { licenseId, email } = location.state ?? {};

    useEffect(() => {
        if (!licenseId) {
            toast.error('Session expired — please login again');
            navigate('/driver/login', { replace: true });
        }
    }, [licenseId, navigate]);

    useEffect(() => {
        if (timer <= 0) return;
        const id = setInterval(() => setTimer(t => t - 1), 1000);
        return () => clearInterval(id);
    }, [timer]);

    const handleChange = (index, value) => {
        if (value.length > 1) value = value[value.length - 1];
        const next = [...otp];
        next[index] = value;
        setOtp(next);
        if (value && index < 5) inputs.current[index + 1]?.focus();
    };

    const handleKeyDown = (index, e) => {
        if (e.key === 'Backspace' && !otp[index] && index > 0)
            inputs.current[index - 1]?.focus();
    };

    const handleVerify = async (e) => {
        e.preventDefault();
        const code = otp.join('');
        if (code.length < 6) { toast.error('Enter the 6-digit code'); return; }

        setIsLoading(true);
        try {
            const res = await driverAuthApi.verifyOtp(licenseId, code);
            const { token, driver: d } = res.data;

            // ✅ FIX: sync into context — isAuthenticated becomes true immediately
            loginWithData(token, d);

            toast.success('Terminal authenticated');
            navigate('/driver/dashboard', { replace: true });
        } catch (err) {
            toast.error(err.response?.data?.error ?? 'Invalid OTP — try again');
            setOtp(['', '', '', '', '', '']);
            inputs.current[0]?.focus();
        } finally {
            setIsLoading(false);
        }
    };

    const handleResend = async () => {
        try {
            const res = await driverAuthApi.sendOtp(licenseId);
            setTimer(30);
            toast.success(`New OTP sent to ${res.data.email}`);
        } catch (err) {
            toast.error(err.response?.data?.error ?? 'Could not resend — try again');
        }
    };

    return (
        <div className="h-screen w-screen bg-background p-8 flex flex-col">
            <button
                onClick={() => navigate(-1)}
                className="p-2 -ml-2 mb-8 w-fit text-muted-foreground hover:text-driver-primary active:scale-90 transition-transform"
                aria-label="Go back"
            >
                <ArrowLeft size={24} />
            </button>

            <motion.div
                initial={{ y: -20, opacity: 0 }}
                animate={{ y: 0,   opacity: 1 }}
                className="mb-12"
            >
                <h1 className="text-4xl font-black tracking-tighter mb-2 text-driver-primary">
                    Verify OTP
                </h1>
                <div className="flex items-center gap-2 text-muted-foreground">
                    <Mail size={14} />
                    <p className="font-bold text-sm tracking-tight">
                        Code sent to{' '}
                        <span className="text-driver-primary">{email ?? 'your email'}</span>
                    </p>
                </div>
            </motion.div>

            <motion.form
                initial={{ y: 20, opacity: 0 }}
                animate={{ y: 0,  opacity: 1 }}
                transition={{ delay: 0.2 }}
                onSubmit={handleVerify}
                className="space-y-12"
            >
                <div className="grid grid-cols-6 gap-2">
                    {otp.map((digit, i) => (
                        <input
                            key={i}
                            ref={el => inputs.current[i] = el}
                            type="tel"
                            inputMode="numeric"
                            maxLength={1}
                            value={digit}
                            onChange={e => handleChange(i, e.target.value)}
                            onKeyDown={e => handleKeyDown(i, e)}
                            autoFocus={i === 0}
                            className="w-full h-16 bg-muted/50 border-2 border-transparent focus:border-driver-primary rounded-2xl text-center text-2xl font-black transition-all outline-none"
                        />
                    ))}
                </div>

                <div className="space-y-6">
                    <button
                        type="submit"
                        disabled={otp.join('').length < 6 || isLoading}
                        className="w-full h-16 bg-driver-primary text-driver-primary-foreground rounded-2xl font-black text-xl shadow-2xl disabled:opacity-50 transition-all flex items-center justify-center gap-2 active:scale-95"
                    >
                        {isLoading ? (
                            <div className="w-6 h-6 border-[3px] border-white/30 border-t-white rounded-full animate-spin" />
                        ) : (
                            <>START DUTY <CheckCircle2 size={20} /></>
                        )}
                    </button>

                    <div className="text-center">
                        <p className="text-xs font-bold text-muted-foreground uppercase tracking-widest">
                            Didn't receive code?{' '}
                            {timer > 0 ? (
                                <span className="text-driver-primary">Resend in {timer}s</span>
                            ) : (
                                <button
                                    type="button"
                                    onClick={handleResend}
                                    className="text-driver-primary underline underline-offset-4"
                                >
                                    Resend Now
                                </button>
                            )}
                        </p>
                    </div>
                </div>
            </motion.form>
        </div>
    );
};

export default OTPScreen;