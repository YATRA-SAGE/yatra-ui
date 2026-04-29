import React, { useState, useRef } from 'react';
import { motion } from 'framer-motion';
import { ArrowLeft, User, Mail, Phone, Save, Camera, ShieldCheck, BadgeCheck } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useDriver } from '../contexts/DriverContext';
import { driverApi } from '../../../lib/api';
import toast from 'react-hot-toast';

const EditProfileScreen = () => {
    const navigate = useNavigate();
    const { driver, refreshDriver } = useDriver(); // ✅ FIX: refreshDriver not login
    const [isLoading,  setIsLoading]  = useState(false);
    const [isDirty,    setIsDirty]    = useState(false);
    const fileInputRef = useRef(null);

    const [formData, setFormData] = useState({
        name:    driver?.name    ?? '',
        email:   driver?.email   ?? '',
        phoneNo: driver?.phoneNo ?? '',
    });

    const handleChange = (field) => (e) => {
        setFormData(prev => ({ ...prev, [field]: e.target.value }));
        setIsDirty(true);
    };

    // ── Avatar URL ────────────────────────────────────────────────────────
    const getImageUrl = (path) => {
        if (!path) return `https://api.dicebear.com/7.x/avataaars/svg?seed=${driver?.name ?? 'driver'}`;
        if (path.startsWith('http')) return path;
        return `${import.meta.env.VITE_API_URL?.replace('/api', '') ?? 'http://localhost:3000'}${path}`;
    };

    // ── Image upload ──────────────────────────────────────────────────────
    const handleImageUpload = async (e) => {
        const file = e.target.files[0];
        if (!file) return;

        if (!file.type.startsWith('image/')) {
            toast.error('Please select an image file');
            return;
        }
        if (file.size > 5 * 1024 * 1024) {
            toast.error('Image must be under 5 MB');
            return;
        }

        const uploadData = new FormData();
        uploadData.append('image', file);

        toast.loading('Uploading photo…', { id: 'upload' });
        try {
            await driverApi.updateImage(uploadData);
            // ✅ FIX: refreshDriver re-fetches and persists — no login() call needed
            await refreshDriver();
            toast.success('Profile photo updated', { id: 'upload' });
        } catch (err) {
            toast.error(
                err.response?.data?.error ?? 'Upload failed',
                { id: 'upload' }
            );
        }
    };

    // ── Save profile ──────────────────────────────────────────────────────
    const handleSave = async () => {
        // ✅ FIX: validate before hitting API
        if (!formData.name.trim()) {
            toast.error('Name cannot be empty');
            return;
        }
        if (formData.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) {
            toast.error('Enter a valid email address');
            return;
        }
        if (formData.phoneNo && !/^\d{10}$/.test(formData.phoneNo.replace(/\s/g, ''))) {
            toast.error('Enter a valid 10-digit phone number');
            return;
        }

        setIsLoading(true);
        try {
            await driverApi.updateProfile({
                name:    formData.name.trim(),
                email:   formData.email.trim(),
                phoneNo: formData.phoneNo.trim(),
            });
            // ✅ FIX: refreshDriver syncs context from backend
            await refreshDriver();
            setIsDirty(false);
            toast.success('Profile updated successfully');
            navigate('/driver/profile');
        } catch (err) {
            toast.error(err.response?.data?.error ?? 'Update failed');
        } finally {
            setIsLoading(false);
        }
    };

    // ─────────────────────────────────────────────────────────────────────
    // RENDER
    // ─────────────────────────────────────────────────────────────────────
    return (
        <div className="min-h-screen bg-background flex flex-col pt-8 pb-32">

            {/* ── Header ────────────────────────────────────────────────── */}
            <div className="px-6 flex items-center justify-between mb-8">
                <button
                    onClick={() => navigate(-1)}
                    className="p-2 -ml-2 text-muted-foreground hover:text-foreground active:scale-90 transition-transform"
                    aria-label="Go back"
                >
                    <ArrowLeft size={24} />
                </button>
                <h1 className="text-xl font-black uppercase tracking-tighter text-center flex-1">
                    Edit Profile
                </h1>
                <div className="w-10" />
            </div>

            {/* ── Avatar ────────────────────────────────────────────────── */}
            <div className="px-6 flex flex-col items-center mb-10">
                <div className="relative">
                    <input
                        type="file"
                        ref={fileInputRef}
                        onChange={handleImageUpload}
                        className="hidden"
                        accept="image/*"
                    />
                    <button
                        onClick={() => fileInputRef.current?.click()}
                        className="w-32 h-32 rounded-[2.5rem] bg-[#1E3A8A]/10 border-4 border-background shadow-2xl overflow-hidden cursor-pointer group relative active:scale-95 transition-transform"
                        aria-label="Change profile photo"
                    >
                        <img
                            src={getImageUrl(driver?.avatar)}
                            alt="Driver avatar"
                            className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
                        />
                        <div className="absolute inset-0 bg-black/40 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                            <Camera className="text-white" size={28} />
                        </div>
                    </button>

                    {/* Camera badge */}
                    <div className="absolute -bottom-2 -right-2 w-10 h-10 bg-[#1E3A8A] text-white rounded-2xl flex items-center justify-center border-4 border-background shadow-lg pointer-events-none">
                        <Camera size={16} />
                    </div>
                </div>

                <div className="mt-4 flex items-center gap-2 px-3 py-1 bg-muted rounded-full">
                    <ShieldCheck size={12} className="text-emerald-500" />
                    <span className="text-[9px] font-black uppercase tracking-widest text-muted-foreground">
                        Certified Operator Identity
                    </span>
                </div>
            </div>

            {/* ── Form ──────────────────────────────────────────────────── */}
            <div className="px-6 space-y-8">
                <div className="space-y-4">
                    <h3 className="text-[10px] font-black uppercase tracking-[0.2em] text-muted-foreground text-center">
                        Official Personnel Data
                    </h3>

                    <div className="space-y-3 bg-card border border-border rounded-[2rem] p-6 shadow-sm">

                        {/* Name */}
                        <div className="space-y-1.5">
                            <label className="text-[9px] font-black uppercase tracking-widest text-muted-foreground ml-1">
                                Full Name
                            </label>
                            <div className="relative">
                                <User className="absolute left-4 top-1/2 -translate-y-1/2 text-muted-foreground/50" size={18} />
                                <input
                                    type="text"
                                    value={formData.name}
                                    onChange={handleChange('name')}
                                    placeholder="Your full name"
                                    className="w-full h-14 bg-muted/30 border border-transparent focus:border-[#1E3A8A] rounded-2xl pl-12 pr-4 text-sm font-bold transition-all outline-none"
                                />
                            </div>
                        </div>

                        {/* Email */}
                        <div className="space-y-1.5">
                            <label className="text-[9px] font-black uppercase tracking-widest text-muted-foreground ml-1">
                                Email
                            </label>
                            <div className="relative">
                                <Mail className="absolute left-4 top-1/2 -translate-y-1/2 text-muted-foreground/50" size={18} />
                                <input
                                    type="email"
                                    value={formData.email}
                                    onChange={handleChange('email')}
                                    placeholder="driver@example.com"
                                    className="w-full h-14 bg-muted/30 border border-transparent focus:border-[#1E3A8A] rounded-2xl pl-12 pr-4 text-sm font-bold transition-all outline-none"
                                />
                            </div>
                        </div>

                        {/* Phone */}
                        <div className="space-y-1.5">
                            <label className="text-[9px] font-black uppercase tracking-widest text-muted-foreground ml-1">
                                Phone
                            </label>
                            <div className="relative">
                                <Phone className="absolute left-4 top-1/2 -translate-y-1/2 text-muted-foreground/50" size={18} />
                                <input
                                    type="tel"
                                    value={formData.phoneNo}
                                    onChange={handleChange('phoneNo')}
                                    placeholder="10-digit mobile number"
                                    inputMode="numeric"
                                    maxLength={10}
                                    className="w-full h-14 bg-muted/30 border border-transparent focus:border-[#1E3A8A] rounded-2xl pl-12 pr-4 text-sm font-bold transition-all outline-none"
                                />
                            </div>
                        </div>
                    </div>
                </div>

                {/* Verified badge */}
                <div className="bg-emerald-500/5 border border-emerald-500/10 p-5 rounded-3xl flex items-center gap-4">
                    <div className="w-12 h-12 bg-emerald-500 rounded-2xl flex items-center justify-center text-white shrink-0 shadow-lg shadow-emerald-500/20">
                        <BadgeCheck size={24} />
                    </div>
                    <div>
                        <p className="text-xs font-black tracking-tight text-emerald-600">
                            Verified Personnel Status
                        </p>
                        <p className="text-[9px] font-bold text-emerald-600/60 uppercase tracking-widest">
                            Employee Data Synced with Master DB
                        </p>
                    </div>
                </div>

                {/* Save button — only active when form is dirty */}
                <button
                    onClick={handleSave}
                    disabled={isLoading || !isDirty}
                    className="w-full h-16 bg-[#1E3A8A] text-white rounded-2xl font-black uppercase tracking-[0.2em] shadow-lg shadow-blue-900/20 flex items-center justify-center gap-2 active:scale-95 transition-all disabled:opacity-50 disabled:scale-100"
                >
                    {isLoading ? (
                        <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    ) : (
                        <><Save size={18} /> Save Changes</>
                    )}
                </button>
            </div>
        </div>
    );
};

export default EditProfileScreen;