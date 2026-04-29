import React, { useState, useRef } from 'react';
import { motion } from 'framer-motion';
import { ArrowLeft, User, Mail, Phone, Shield, Bell, ChevronRight, Save, Camera } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../../hooks/useAuth';
import { userApi } from '../../../lib/api';
import toast from 'react-hot-toast';

const SettingsScreen = () => {
    const navigate = useNavigate();
    const { user, login } = useAuth();
    const [isLoading, setIsLoading] = useState(false);
    const fileInputRef = useRef(null);
    const [formData, setFormData] = useState({
        name: user?.name || '',
        email: user?.email || '',
        phone: user?.phone || ''
    });

    const getImageUrl = (path) => {
        if (!path) return "https://api.dicebear.com/7.x/avataaars/svg?seed=Felix";
        if (path.startsWith('http')) return path;
        return `${import.meta.env.VITE_API_URL?.replace('/api', '') || 'http://localhost:3000'}${path}`;
    };

    const handleImageUpload = async (e) => {
        const file = e.target.files[0];
        if (!file) return;

        const uploadData = new FormData();
        uploadData.append('image', file);

        try {
            toast.loading('Uploading identity asset...', { id: 'upload' });
            const response = await userApi.updateImage(uploadData);
            const userData = response.data.user || response.data;
            const currentToken = localStorage.getItem('yatra_token');
            login(currentToken, userData);
            toast.success('Visual identity updated', { id: 'upload' });
        } catch (err) {
            toast.error('Asset upload failed', { id: 'upload' });
            console.error(err);
        }
    };

    const handleSave = async () => {
        setIsLoading(true);
        try {
            const response = await userApi.updateProfile(formData);
            const currentToken = localStorage.getItem('yatra_token');
            login(currentToken, response.data);
            toast.success('System profile updated successfully');
            navigate('/profile');
        } catch (err) {
            toast.error('Identity update failed');
            console.error(err);
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <div className="min-h-screen bg-background flex flex-col pt-8 pb-32">
            <div className="px-6 flex items-center justify-between mb-8">
                <button onClick={() => navigate(-1)} className="p-2 -ml-2 text-muted-foreground hover:text-foreground">
                    <ArrowLeft size={24} />
                </button>
                <h1 className="text-xl font-black uppercase tracking-tighter text-center flex-1">Edit Profile</h1>
                <div className="w-10" />
            </div>

            <div className="px-6 flex flex-col items-center mb-10">
                <div className="relative">
                    <input 
                        type="file" 
                        ref={fileInputRef} 
                        onChange={handleImageUpload} 
                        className="hidden" 
                        accept="image/*"
                    />
                    <div 
                        onClick={() => fileInputRef.current?.click()}
                        className="w-32 h-32 rounded-[40px] bg-muted border-4 border-background shadow-2xl overflow-hidden cursor-pointer group relative"
                    >
                        <img
                            src={getImageUrl(user?.profileImage)}
                            alt="User avatar"
                            className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
                        />
                        <div className="absolute inset-0 bg-black/40 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                            <Camera className="text-white" size={28} />
                        </div>
                    </div>
                    <div className="absolute -bottom-2 -right-2 w-10 h-10 bg-primary text-white rounded-2xl flex items-center justify-center border-4 border-background shadow-lg">
                        <Camera size={16} />
                    </div>
                </div>
                <p className="mt-4 text-[10px] font-black uppercase tracking-widest text-muted-foreground">Tap to change avatar</p>
            </div>

            <div className="px-6 space-y-8">
                {/* Profile Section */}
                <div className="space-y-4">
                    <h3 className="text-[10px] font-black uppercase tracking-[0.2em] text-muted-foreground ml-2">Personal Identity</h3>
                    <div className="space-y-3 bg-card border border-border rounded-[2rem] p-6 shadow-sm">
                        <div className="space-y-1.5">
                            <label className="text-[9px] font-black uppercase tracking-widest text-muted-foreground ml-1">Full Name</label>
                            <div className="relative">
                                <User className="absolute left-4 top-1/2 -translate-y-1/2 text-muted-foreground/50" size={18} />
                                <input 
                                    type="text" 
                                    value={formData.name}
                                    onChange={(e) => setFormData({...formData, name: e.target.value})}
                                    className="w-full h-14 bg-muted/30 border border-transparent focus:border-primary rounded-2xl pl-12 pr-4 text-sm font-bold transition-all outline-none"
                                />
                            </div>
                        </div>
                        <div className="space-y-1.5">
                            <label className="text-[9px] font-black uppercase tracking-widest text-muted-foreground ml-1">Email Terminal</label>
                            <div className="relative">
                                <Mail className="absolute left-4 top-1/2 -translate-y-1/2 text-muted-foreground/50" size={18} />
                                <input 
                                    type="email" 
                                    value={formData.email}
                                    onChange={(e) => setFormData({...formData, email: e.target.value})}
                                    className="w-full h-14 bg-muted/30 border border-transparent focus:border-primary rounded-2xl pl-12 pr-4 text-sm font-bold transition-all outline-none"
                                />
                            </div>
                        </div>
                        <div className="space-y-1.5">
                            <label className="text-[9px] font-black uppercase tracking-widest text-muted-foreground ml-1">Phone Link</label>
                            <div className="relative">
                                <Phone className="absolute left-4 top-1/2 -translate-y-1/2 text-muted-foreground/50" size={18} />
                                <input 
                                    type="tel" 
                                    value={formData.phone}
                                    onChange={(e) => setFormData({...formData, phone: e.target.value})}
                                    className="w-full h-14 bg-muted/30 border border-transparent focus:border-primary rounded-2xl pl-12 pr-4 text-sm font-bold transition-all outline-none"
                                />
                            </div>
                        </div>
                    </div>
                </div>

                {/* Save Button */}
                <button 
                    onClick={handleSave}
                    disabled={isLoading}
                    className="w-full h-16 bg-primary text-primary-foreground rounded-2xl font-black uppercase tracking-[0.2em] shadow-lg shadow-primary/20 flex items-center justify-center gap-2 active:scale-95 transition-all"
                >
                    {isLoading ? (
                        <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    ) : (
                        <><Save size={18} /> Save Profile</>
                    )}
                </button>
            </div>
        </div>
    );
};

export default SettingsScreen;
