import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { User, Mail, Lock, Phone, ArrowRight, ArrowLeft } from 'lucide-react';
import { authApi } from '../../../lib/api';
import { useAuth } from '../../../hooks/useAuth';

const steps = [
    {
        title: "Let's get started",
        subtitle: "Enter your phone number",
        icon: Phone,
    },
    {
        title: "Tell us about yourself",
        subtitle: "Name and email for account recovery",
        icon: User,
    },
    {
        title: "Create your password",
        subtitle: "Secure your YATRA account",
        icon: Lock,
    }
];

const RegisterScreen = () => {
    const [step, setStep] = useState(1);
    const [formData, setFormData] = useState({
        phone: '',
        name: '',
        email: '',
        password: '',
        confirmPassword: ''
    });
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState('');
    const navigate = useNavigate();
    const { login } = useAuth();

    const currentStep = steps[step - 1];
    const CurrentIcon = currentStep.icon;

    const handleInputChange = (e) => {
        const { name, value } = e.target;
        setFormData((prev) => ({
            ...prev,
            [name]: name === 'phone' ? value.replace(/\D/g, '') : value
        }));
        if (error) setError('');
    };

    const validateStep = () => {
        if (step === 1 && formData.phone.length < 10) {
            setError('Please enter a valid 10-digit phone number');
            return false;
        }
        if (step === 2 && (!formData.name.trim() || !formData.email.includes('@'))) {
            setError('Please enter your name and a valid email');
            return false;
        }
        if (step === 3) {
            if (formData.password.length < 6) {
                setError('Password must be at least 6 characters');
                return false;
            }
            if (formData.password !== formData.confirmPassword) {
                setError('Passwords do not match');
                return false;
            }
        }
        return true;
    };

    const handleNext = () => {
        if (validateStep()) setStep((prev) => prev + 1);
    };

    const handleBack = () => {
        setStep((prev) => prev - 1);
    };

    const handleRegister = async (e) => {
        e.preventDefault();
        if (!validateStep()) return;

        setIsLoading(true);
        setError('');

        try {
            const response = await authApi.register({
                phone: formData.phone,
                name: formData.name,
                email: formData.email,
                password: formData.password
            });

            login(response.data.token, response.data.user);
            navigate('/dashboard');
        } catch (err) {
            setError(err.response?.data?.error || 'Registration failed. Try again.');
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <div className="min-h-screen w-screen bg-background p-8 flex flex-col">
            <div className="flex justify-center items-center gap-2 mb-8 mt-12">
                {[1, 2, 3].map((dot) => (
                    <div
                        key={dot}
                        className={`w-3 h-3 rounded-full transition-all ${
                            step >= dot ? 'bg-primary scale-125' : 'bg-muted-foreground/50'
                        }`}
                    />
                ))}
            </div>

            <div className="flex-1 flex flex-col justify-center">
                <motion.div
                    initial={{ y: 20, opacity: 0 }}
                    animate={{ y: 0, opacity: 1 }}
                    className="mb-12"
                >
                    <div className="w-16 h-16 bg-primary rounded-2xl mb-8 flex items-center justify-center shadow-2xl shadow-primary/20 mx-auto">
                        <CurrentIcon size={32} className="text-white" />
                    </div>
                    <h1 className="text-4xl font-black tracking-tighter mb-2 text-center">
                        {currentStep.title}
                    </h1>
                    <p className="text-muted-foreground text-lg font-bold text-center">
                        {currentStep.subtitle}
                    </p>
                </motion.div>

                {error && (
                    <motion.div
                        initial={{ opacity: 0, scale: 0.95 }}
                        animate={{ opacity: 1, scale: 1 }}
                        className="bg-destructive/10 border border-destructive/30 text-destructive rounded-xl p-4 mb-6 text-sm"
                    >
                        {error}
                    </motion.div>
                )}

                {step === 1 && (
                    <div className="relative mb-6">
                        <div className="absolute left-4 top-1/2 -translate-y-1/2 text-muted-foreground flex items-center gap-2 border-r pr-3">
                            <span className="text-sm font-bold">+91</span>
                        </div>
                        <input
                            type="tel"
                            maxLength={10}
                            name="phone"
                            value={formData.phone}
                            onChange={handleInputChange}
                            placeholder="Phone Number"
                            className="w-full h-16 bg-muted/30 border-2 border-transparent focus:border-primary rounded-2xl pl-20 pr-4 text-xl font-bold tracking-widest placeholder:text-muted-foreground/50 transition-all outline-none"
                        />
                    </div>
                )}

                {step === 2 && (
                    <>
                        <div className="relative mb-6">
                            <div className="absolute left-4 top-1/2 -translate-y-1/2 text-muted-foreground p-1">
                                <User size={20} />
                            </div>
                            <input
                                type="text"
                                name="name"
                                value={formData.name}
                                onChange={handleInputChange}
                                placeholder="Full Name"
                                className="w-full h-16 bg-muted/30 border-2 border-transparent focus:border-primary rounded-2xl pl-16 pr-4 text-lg font-bold placeholder:text-muted-foreground/50 transition-all outline-none"
                            />
                        </div>

                        <div className="relative mb-6">
                            <div className="absolute left-4 top-1/2 -translate-y-1/2 text-muted-foreground p-1">
                                <Mail size={20} />
                            </div>
                            <input
                                type="email"
                                name="email"
                                value={formData.email}
                                onChange={handleInputChange}
                                placeholder="Email Address"
                                className="w-full h-16 bg-muted/30 border-2 border-transparent focus:border-primary rounded-2xl pl-16 pr-4 text-lg font-bold placeholder:text-muted-foreground/50 transition-all outline-none"
                            />
                        </div>
                    </>
                )}

                {step === 3 && (
                    <>
                        <div className="relative mb-6">
                            <div className="absolute left-4 top-1/2 -translate-y-1/2 text-muted-foreground p-1">
                                <Lock size={20} />
                            </div>
                            <input
                                type="password"
                                name="password"
                                value={formData.password}
                                onChange={handleInputChange}
                                placeholder="Password"
                                className="w-full h-16 bg-muted/30 border-2 border-transparent focus:border-primary rounded-2xl pl-16 pr-4 text-lg font-bold placeholder:text-muted-foreground/50 transition-all outline-none"
                            />
                        </div>

                        <div className="relative mb-6">
                            <div className="absolute left-4 top-1/2 -translate-y-1/2 text-muted-foreground p-1">
                                <Lock size={20} />
                            </div>
                            <input
                                type="password"
                                name="confirmPassword"
                                value={formData.confirmPassword}
                                onChange={handleInputChange}
                                placeholder="Confirm Password"
                                className="w-full h-16 bg-muted/30 border-2 border-transparent focus:border-primary rounded-2xl pl-16 pr-4 text-lg font-bold placeholder:text-muted-foreground/50 transition-all outline-none"
                            />
                        </div>
                    </>
                )}

                <div className="flex-1" />
            </div>

            <div className="space-y-4 mt-8">
                {step > 1 && (
                    <motion.button
                        whileHover={{ scale: 0.98 }}
                        whileTap={{ scale: 0.95 }}
                        onClick={handleBack}
                        className="w-full h-14 border border-border rounded-2xl text-muted-foreground font-bold uppercase tracking-wider flex items-center justify-center gap-2 hover:bg-muted transition-all"
                    >
                        <ArrowLeft size={18} />
                        Previous Step
                    </motion.button>
                )}

                <motion.button
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    disabled={isLoading}
                    onClick={step === 3 ? handleRegister : handleNext}
                    className="w-full h-16 bg-primary text-primary-foreground rounded-2xl font-black text-xs uppercase tracking-[0.2em] shadow-lg disabled:opacity-50 disabled:grayscale flex items-center justify-center gap-2 hover:shadow-xl transition-all"
                >
                    {isLoading ? (
                        <div className="w-6 h-6 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    ) : step === 3 ? (
                        <>
                            Create Account <ArrowRight size={20} />
                        </>
                    ) : (
                        'Continue'
                    )}
                </motion.button>
            </div>

            <div className="mt-auto text-center py-8">
                <motion.button
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    onClick={() => navigate('/login')}
                    className="text-sm font-bold text-primary hover:text-primary/80 underline transition-colors"
                >
                    Already have an account? Sign in
                </motion.button>
            </div>
        </div>
    );
};

export default RegisterScreen;