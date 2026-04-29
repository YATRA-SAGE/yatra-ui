import React, { useRef } from 'react';
import { motion } from 'framer-motion';
import {
    User, Shield, Phone, MapPin, LogOut,
    ChevronRight, Settings, Moon, HelpCircle,
} from 'lucide-react';
import { useDriver } from '../contexts/DriverContext';
import { useTheme } from '../../user/contexts/ThemeContext';
import { useNavigate } from 'react-router-dom';
import BottomNavigation from '../components/BottomNavigation';
import { cn } from '../lib/utils';
import { driverApi } from '../../../lib/api';
import toast from 'react-hot-toast';

const ProfileScreen = () => {
    const { driver, logout, refreshDriver } = useDriver(); // ✅ FIX 1: refreshDriver not login
    const { theme, toggleTheme }            = useTheme();
    const navigate    = useNavigate();
    const fileInputRef = useRef(null);

    // ── Logout ────────────────────────────────────────────────────────────
    const handleLogout = async () => {
        await logout(); // calls backend → marks Off-Duty
        navigate('/driver/login', { replace: true });
    };

    // ── Image upload ──────────────────────────────────────────────────────
    const handleImageUpload = async (e) => {
        const file = e.target.files[0];
        if (!file) return;

        // Validate type + size (max 5 MB)
        if (!file.type.startsWith('image/')) {
            toast.error('Please select an image file');
            return;
        }
        if (file.size > 5 * 1024 * 1024) {
            toast.error('Image must be under 5 MB');
            return;
        }

        const formData = new FormData();
        formData.append('image', file);

        const loadingToast = toast.loading('Uploading photo…');
        try {
            await driverApi.updateImage(formData);
            // ✅ FIX 1: refreshDriver re-fetches & persists — no need to call login()
            await refreshDriver();
            toast.success('Profile photo updated', { id: loadingToast });
        } catch (err) {
            toast.error(
                err.response?.data?.error ?? 'Upload failed',
                { id: loadingToast }
            );
        }
    };

    // ── Avatar URL ────────────────────────────────────────────────────────
    const getImageUrl = (path) => {
        if (!path) return `https://api.dicebear.com/7.x/avataaars/svg?seed=${driver?.name ?? 'driver'}`;
        if (path.startsWith('http')) return path;
        return `${import.meta.env.VITE_API_URL?.replace('/api', '') ?? 'http://localhost:3000'}${path}`;
    };

    // ── Menu sections ─────────────────────────────────────────────────────
    const sections = [
        {
            label:   'Security & Access',
            icon:    Shield,
            onClick: () => navigate('/driver/profile/security'),
        },
        {
            label:   'Duty Preferences',
            icon:    Settings,
            onClick: () => navigate('/driver/profile/preferences'),
        },
        {
            label:   'Dark Mode',
            icon:    Moon,
            toggle:  true,
            active:  theme === 'dark',
            onClick: toggleTheme,
        },
        {
            label:   'Help & Support',
            icon:    HelpCircle,
            onClick: () => navigate('/driver/profile/support'),
        },
    ];

    return (
        <div className="min-h-screen bg-background pb-28">

            {/* ── Hero header ───────────────────────────────────────────── */}
            <div className="bg-[#1E3A8A] p-8 pt-12 rounded-b-[3.5rem] text-white shadow-2xl relative overflow-hidden">
                <div className="absolute top-0 right-0 p-8 opacity-10" aria-hidden>
                    <User size={120} />
                </div>

                <div className="flex items-center gap-6 relative z-10">

                    {/* Avatar with upload trigger */}
                    <button
                        onClick={() => fileInputRef.current?.click()}
                        className="relative w-24 h-24 rounded-[2rem] bg-white p-1 shadow-2xl skew-y-1 active:scale-95 transition-transform"
                        aria-label="Change profile photo"
                    >
                        <div className="w-full h-full rounded-[1.8rem] bg-blue-100 overflow-hidden">
                            <img
                                src={getImageUrl(driver?.avatar)}
                                alt="Profile"
                                className="w-full h-full object-cover"
                            />
                        </div>
                        {/* Camera badge */}
                        <div className="absolute -bottom-1.5 -right-1.5 w-8 h-8 bg-white rounded-xl shadow-lg flex items-center justify-center border-2 border-[#1E3A8A]">
                            <svg width="14" height="14" viewBox="0 0 24 24" fill="none"
                                stroke="#1E3A8A" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                                <path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/>
                                <circle cx="12" cy="13" r="4"/>
                            </svg>
                        </div>
                    </button>

                    {/* Hidden file input */}
                    <input
                        ref={fileInputRef}
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={handleImageUpload}
                    />

                    <div className="flex-1">
                        <h1 className="text-2xl font-black tracking-tighter mb-1 leading-tight">
                            {driver?.name ?? 'Driver'}
                        </h1>
                        <div className="flex items-center gap-2 mb-3">
                            {/* ✅ FIX 2: licenseId not employeeId */}
                            <div className="inline-flex items-center gap-1.5 px-3 py-1 bg-white/20 backdrop-blur-md rounded-full text-[9px] font-black uppercase tracking-widest">
                                <div className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                                {driver?.licenseId ?? driver?.employeeId ?? '—'}
                            </div>
                        </div>
                        <button
                            onClick={() => navigate('/driver/profile/edit')}
                            className="h-10 px-5 bg-white text-[#1E3A8A] rounded-xl text-[10px] font-black uppercase tracking-widest shadow-lg active:scale-95 transition-all"
                        >
                            Edit Profile
                        </button>
                    </div>
                </div>

                {/* Stats row */}
                <div className="grid grid-cols-2 gap-4 mt-8 relative z-10">
                    <div className="bg-white/10 backdrop-blur-md rounded-2xl p-4 border border-white/5">
                        <p className="text-[8px] font-bold text-blue-200 uppercase tracking-widest mb-1">
                            Assigned Depot
                        </p>
                        <p className="text-xs font-black">
                            {driver?.depot ?? driver?.busNumber ?? '—'}
                        </p>
                    </div>
                    <div className="bg-white/10 backdrop-blur-md rounded-2xl p-4 border border-white/5">
                        <p className="text-[8px] font-bold text-blue-200 uppercase tracking-widest mb-1">
                            Total Trips
                        </p>
                        {/* ✅ FIX 3: real value from driver document */}
                        <p className="text-xs font-black">
                            {driver?.totalTrips != null
                                ? `${driver.totalTrips.toLocaleString()} Trips`
                                : '—'}
                        </p>
                    </div>
                </div>
            </div>

            {/* ── Menu items ────────────────────────────────────────────── */}
            <div className="p-5 mt-4 space-y-3">
                {sections.map((section, i) => (
                    <button
                        key={i}
                        onClick={section.onClick}
                        className="w-full bg-card border border-border rounded-3xl p-5 flex items-center justify-between active:scale-[0.98] transition-all"
                    >
                        <div className="flex items-center gap-4">
                            <div className="w-10 h-10 bg-muted rounded-xl flex items-center justify-center text-muted-foreground">
                                <section.icon
                                    size={20}
                                    className={section.active ? 'text-primary' : ''}
                                />
                            </div>
                            <span className="font-bold text-sm tracking-tight">{section.label}</span>
                        </div>

                        {section.toggle ? (
                            <div className={cn(
                                'w-10 h-6 rounded-full relative p-1 transition-colors duration-200',
                                section.active ? 'bg-primary' : 'bg-muted'
                            )}>
                                <motion.div
                                    animate={{ x: section.active ? 16 : 0 }}
                                    transition={{ type: 'spring', stiffness: 500, damping: 30 }}
                                    className="w-4 h-4 bg-white rounded-full shadow-sm"
                                />
                            </div>
                        ) : (
                            <ChevronRight size={18} className="text-muted-foreground" />
                        )}
                    </button>
                ))}

                {/* Logout */}
                <button
                    onClick={handleLogout}
                    className="w-full bg-red-500/10 border border-red-500/20 rounded-3xl p-5 flex items-center justify-between active:scale-[0.98] transition-all mt-6"
                >
                    <div className="flex items-center gap-4">
                        <div className="w-10 h-10 bg-red-500 rounded-xl flex items-center justify-center text-white shadow-lg shadow-red-500/20">
                            <LogOut size={20} />
                        </div>
                        <span className="font-black text-sm tracking-tighter text-red-500 uppercase italic">
                            Logout System
                        </span>
                    </div>
                    <ChevronRight size={18} className="text-red-300" />
                </button>
            </div>

            {/* ── Footer ────────────────────────────────────────────────── */}
            <div className="text-center mt-8 px-8 pb-4">
                <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest leading-loose">
                    Yatra Driver Console v4.0<br />
                    Powered by Yatra Infrastructure Solutions
                </p>
            </div>

            <BottomNavigation />
        </div>
    );
};

export default ProfileScreen;