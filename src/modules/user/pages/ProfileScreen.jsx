import React, { useRef } from 'react';
import { motion } from 'framer-motion';
import {
    MapPin, History, CreditCard, Shield,
    HelpCircle, Settings, LogOut, ChevronRight, Camera
} from 'lucide-react';
import ThemeToggle from '../components/ThemeToggle';
import { useNavigate } from 'react-router-dom';
import { cn } from '../lib/utils';
import { userApi } from '../../../lib/api';
import { useAuth } from '../../../hooks/useAuth';
import toast from 'react-hot-toast';

const ProfileScreen = () => {
    const navigate    = useNavigate();
    const { user, logout, updateUser } = useAuth(); // ✅ FIX: use updateUser, not login
    const fileInputRef = useRef(null);

    const handleLogout = () => {
        logout();
        navigate('/login');
    };

    const handleImageUpload = async (e) => {
        const file = e.target.files?.[0];
        if (!file) return;

        // ✅ FIX: Validate file type client-side before uploading
        if (!file.type.startsWith('image/')) {
            toast.error('Please select a valid image file');
            return;
        }

        const formData = new FormData();
        formData.append('image', file);

        try {
            const response = await userApi.updateImage(formData);
            // ✅ FIX: Use updateUser (not login) — no token juggling needed
            if (response?.data?.user) updateUser(response.data.user);
            toast.success('Profile photo updated');
        } catch (err) {
            toast.error('Upload failed. Please try again.');
            console.error(err);
        }
    };

    const getImageUrl = (path) => {
        if (!path) return `https://api.dicebear.com/7.x/avataaars/svg?seed=${user?._id ?? 'default'}`;
        if (path.startsWith('http')) return path;
        return `${import.meta.env.VITE_API_URL?.replace('/api', '') ?? 'http://localhost:3000'}${path}`;
    };

    const menuItems = [
        // { icon: MapPin,       label: 'My Preferred Stops', color: 'bg-emerald-500/10 text-emerald-500', path: '/profile/stops'   },
        { icon: History,      label: 'Search History',     color: 'bg-blue-500/10 text-blue-500',       path: '/profile/history' },
        { icon: CreditCard,   label: 'Fee Records',        color: 'bg-indigo-500/10 text-indigo-500',   path: '/profile/payment' },
        { icon: Shield,       label: 'Privacy & Safety',   color: 'bg-purple-500/10 text-purple-500',   path: '/profile/privacy' },
        { icon: HelpCircle,   label: 'Help & Support',     color: 'bg-orange-500/10 text-orange-500',   path: '/profile/help'    },
    ];

    return (
        <div className="flex flex-col min-h-screen bg-background p-5 pt-10 pb-28">

            {/* Header */}
            <div className="flex items-center justify-between mb-8">
                <h1 className="text-xl font-black tracking-tighter">Profile</h1>
                <ThemeToggle />
            </div>

            {/* Avatar */}
            <div className="flex flex-col items-center mb-8">
                <div className="relative mb-4">
                    <div className="w-28 h-28 rounded-[2.5rem] bg-muted border-4 border-background shadow-xl overflow-hidden">
                        <img
                            src={getImageUrl(user?.profileImage)}
                            alt={user?.name ?? 'User avatar'}
                            className="w-full h-full object-cover"
                            onError={e => { e.target.src = `https://api.dicebear.com/7.x/avataaars/svg?seed=fallback`; }}
                        />
                    </div>
                    {/* ✅ Camera upload button */}
                    <button
                        onClick={() => fileInputRef.current?.click()}
                        className="absolute -bottom-2 -right-2 w-9 h-9 bg-primary text-primary-foreground rounded-xl flex items-center justify-center shadow-lg active:scale-95 transition-all"
                        title="Change photo"
                    >
                        <Camera size={15} />
                    </button>
                    <input
                        ref={fileInputRef}
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={handleImageUpload}
                    />
                </div>

                <h2 className="text-2xl font-black tracking-tighter">{user?.name ?? 'Guest User'}</h2>
                <p className="text-xs font-bold text-muted-foreground uppercase tracking-widest mt-1">
                    {user?.phone ?? user?.email ?? '—'}
                </p>

                <button
                    onClick={() => navigate('/settings')}
                    className="mt-5 px-6 h-11 bg-primary/10 text-primary border border-primary/20 rounded-2xl text-xs font-black uppercase tracking-widest active:scale-95 transition-all"
                >
                    Edit Profile
                </button>
            </div>

            {/* Menu */}
            <div className="bg-card border border-border rounded-[2rem] overflow-hidden shadow-sm mb-8">
                <div className="p-4 border-b border-border/50 flex items-center justify-between">
                    <div className="flex items-center gap-3">
                        <div className="w-10 h-10 bg-muted rounded-xl flex items-center justify-center text-muted-foreground">
                            <Settings size={18} />
                        </div>
                        <span className="text-sm font-black tracking-tight">Dark Mode</span>
                    </div>
                    <ThemeToggle />
                </div>

                {menuItems.map((item, i) => (
                    <button
                        key={i}
                        onClick={() => navigate(item.path)}
                        className="w-full p-4 border-b border-border/50 last:border-0 flex items-center justify-between hover:bg-muted/30 transition-colors active:bg-muted/50"
                    >
                        <div className="flex items-center gap-3">
                            <div className={cn('w-10 h-10 rounded-xl flex items-center justify-center', item.color)}>
                                <item.icon size={18} />
                            </div>
                            <span className="text-sm font-black tracking-tight">{item.label}</span>
                        </div>
                        <ChevronRight size={16} className="text-muted-foreground" />
                    </button>
                ))}
            </div>

            {/* Logout */}
            <button
                onClick={handleLogout}
                className="w-full h-14 bg-muted text-destructive rounded-2xl font-black text-sm uppercase tracking-widest flex items-center justify-center gap-2 hover:bg-destructive/10 transition-all border border-transparent hover:border-destructive/20 active:scale-[0.98]"
            >
                <LogOut size={18} /> Sign Out
            </button>

            <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-[0.2em] text-center mt-10 opacity-40">
                Yatra v1.0.4 · 2026
            </p>
        </div>
    );
};

export default ProfileScreen;