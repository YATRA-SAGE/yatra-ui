import React, { useState, useEffect, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
    ArrowLeft, Send, Users, Shield, MessageSquare,
    AlertCircle, Hash, Bus, Loader2, WifiOff
} from 'lucide-react';
import { useNavigate, useParams } from 'react-router-dom';
import { cn } from '../lib/utils';
import { chatApi } from '../../../lib/api';
import toast from 'react-hot-toast';

const getUser = () => {
    try { return JSON.parse(localStorage.getItem('yatra_user')) ?? {}; }
    catch { return {}; }
};

const fmtTime = (iso) =>
    new Date(iso).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

const bubbleStyle = (role) => {
    const r = role?.toLowerCase() ?? '';
    if (r === 'driver') return 'bg-emerald-500 text-white shadow-md shadow-emerald-500/20 rounded-tl-none';
    if (r === 'system') return 'bg-muted text-muted-foreground border border-border italic text-xs rounded-tl-none';
    return 'bg-card border border-border rounded-tl-none';
};

const RouteChatScreen = () => {
    const navigate = useNavigate();

    // ✅ FIX: destructure whatever param name your App.jsx uses
    // If route is /chat/:id  → use { id: routeId }
    // If route is /chat/:routeId → use { routeId }
    const params = useParams();
    const routeId = params.id ?? params.routeId;   // handles both naming conventions

    const [messages,  setMessages]  = useState([]);
    const [chatInfo,  setChatInfo]  = useState(null);
    const [message,   setMessage]   = useState('');
    const [isLoading, setIsLoading] = useState(true);
    const [isSending, setIsSending] = useState(false);
    const [hasError,  setHasError]  = useState(false);

    const scrollRef   = useRef(null);
    const inputRef    = useRef(null);
    const currentUser = useRef(getUser());
    const pollRef     = useRef(null);

    const normalise = useCallback((msg) => ({
        id:      msg._id,
        user:    msg.senderName || 'Unknown',
        text:    msg.text,
        time:    fmtTime(msg.createdAt),
        isMe:    msg.senderId?.toString() === currentUser.current?.id?.toString(),
        role:    msg.role ?? 'Student',
        pending: false,
    }), []);

    const scrollToBottom = useCallback((smooth = false) => {
        scrollRef.current?.scrollTo({
            top:      scrollRef.current.scrollHeight,
            behavior: smooth ? 'smooth' : 'auto'
        });
    }, []);

    const fetchMessages = useCallback(async (silent = false) => {
        // ✅ FIX: clear loading even if routeId is undefined
        if (!routeId) {
            setIsLoading(false);
            setHasError(true);
            return;
        }
        try {
            const res = await chatApi.getMessages(routeId);
            const { messages: raw, chatInfo: info } = res.data;
            setMessages(raw.map(normalise));
            if (info) setChatInfo(info);
            setHasError(false);
        } catch (err) {
            console.error('[Chat] fetch failed', err);
            setHasError(true);
            if (!silent) toast.error('Could not load messages');
        } finally {
            setIsLoading(false);
        }
    }, [routeId, normalise]);

    useEffect(() => {
        fetchMessages(false);
        pollRef.current = setInterval(() => fetchMessages(true), 5000);
        return () => clearInterval(pollRef.current);
    }, [fetchMessages]);

    useEffect(() => {
        scrollToBottom(messages.length > 1);
    }, [messages.length, scrollToBottom]);

    const handleSend = async (e) => {
        e.preventDefault();
        const text = message.trim();
        if (!text || isSending || !routeId) return;

        setMessage('');
        setIsSending(true);

        const optimisticId = `opt-${Date.now()}`;
        setMessages(prev => [...prev, {
            id:      optimisticId,
            user:    currentUser.current?.name || 'Me',
            text,
            time:    fmtTime(new Date().toISOString()),
            isMe:    true,
            role:    'Student',
            pending: true,
        }]);

        try {
            const res   = await chatApi.sendMessage(routeId, text);
            const saved = normalise(res.data.message);
            setMessages(prev => prev.map(m => m.id === optimisticId ? saved : m));
        } catch (err) {
            console.error('[Chat] send failed', err);
            toast.error('Failed to send message');
            setMessages(prev => prev.filter(m => m.id !== optimisticId));
            setMessage(text);
            inputRef.current?.focus();
        } finally {
            setIsSending(false);
        }
    };

    // ── Loading ─────────────────────────────────────────────────────
    if (isLoading) return (
        <div className="flex flex-col h-screen bg-background items-center justify-center gap-3">
            <Loader2 size={32} className="text-primary animate-spin" />
            <p className="text-xs font-black uppercase tracking-widest text-muted-foreground">
                Loading chat...
            </p>
        </div>
    );

    // ── Error / bad routeId ─────────────────────────────────────────
    if (hasError && !messages.length) return (
        <div className="flex flex-col h-screen bg-background items-center justify-center gap-4 p-8">
            <div className="w-16 h-16 bg-destructive/10 rounded-full flex items-center justify-center text-destructive">
                <WifiOff size={28} />
            </div>
            <p className="text-sm font-bold text-muted-foreground text-center uppercase tracking-widest">
                {!routeId ? 'Invalid route — no ID found in URL' : 'Could not connect to chat'}
            </p>
            <button
                onClick={() => navigate(-1)}
                className="px-6 py-3 bg-foreground text-background rounded-2xl text-xs font-black uppercase tracking-widest"
            >
                Go Back
            </button>
        </div>
    );

    return (
        <div className="flex flex-col h-screen bg-background">

            {/* ── Header ──────────────────────────────────────────── */}
            <div className="px-4 py-3 bg-card border-b border-border flex items-center justify-between z-10 shadow-sm">
                <div className="flex items-center gap-3">
                    <button
                        onClick={() => navigate(-1)}
                        className="p-2 -ml-2 text-muted-foreground hover:bg-muted rounded-xl transition-all"
                    >
                        <ArrowLeft size={22} />
                    </button>
                    <div className="flex items-center gap-3">
                        <div className="w-10 h-10 bg-primary/10 text-primary rounded-2xl flex items-center justify-center shrink-0">
                            <Bus size={20} />
                        </div>
                        <div>
                            <div className="flex items-center gap-2 flex-wrap">
                                <h2 className="text-sm font-black tracking-tight leading-none">
                                    {chatInfo?.routeCode ? `Route ${chatInfo.routeCode}` : 'Route Chat'}
                                </h2>
                                {chatInfo?.busNumber && (
                                    <span className="text-[9px] font-black uppercase px-2 py-0.5 bg-primary/10 text-primary rounded-full">
                                        {chatInfo.busNumber}
                                    </span>
                                )}
                                <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                            </div>
                            <div className="flex items-center gap-1.5 mt-0.5">
                                <Users size={9} className="text-muted-foreground" />
                                <span className="text-[9px] font-black text-muted-foreground uppercase tracking-widest">
                                    {chatInfo?.memberCount ?? 0} online
                                </span>
                                {chatInfo?.routeName && (
                                    <>
                                        <span className="text-[9px] text-muted-foreground/40">·</span>
                                        <span className="text-[9px] text-muted-foreground font-semibold truncate max-w-[110px]">
                                            {chatInfo.routeName}
                                        </span>
                                    </>
                                )}
                            </div>
                        </div>
                    </div>
                </div>
                <button className="p-2 text-muted-foreground hover:bg-muted rounded-xl transition-all">
                    <Shield size={20} />
                </button>
            </div>

            {/* ── Moderation Banner ─────────────────────────────────── */}
            <div className="bg-primary/5 px-5 py-1.5 border-b border-primary/10 flex items-center justify-center gap-2">
                <AlertCircle size={9} className="text-primary" />
                <span className="text-[8px] font-black uppercase tracking-widest text-primary">
                    Moderated Channel · YATRA Safety Standards
                </span>
            </div>

            {/* ── Messages ──────────────────────────────────────────── */}
            <div
                ref={scrollRef}
                className="flex-1 overflow-y-auto px-4 py-5 space-y-5 no-scrollbar"
            >
                <div className="flex justify-center mb-2">
                    <span className="px-4 py-1.5 bg-muted/50 rounded-full text-[8px] font-black uppercase tracking-widest text-muted-foreground border border-border">
                        Today
                    </span>
                </div>

                {messages.length === 0 && (
                    <div className="flex flex-col items-center justify-center py-16 gap-3">
                        <div className="w-14 h-14 bg-muted/50 rounded-full flex items-center justify-center text-muted-foreground/40">
                            <MessageSquare size={28} />
                        </div>
                        <p className="text-xs font-bold text-muted-foreground uppercase tracking-widest text-center">
                            No messages yet
                        </p>
                        <p className="text-[10px] text-muted-foreground text-center">
                            Be the first to say something!
                        </p>
                    </div>
                )}

                <AnimatePresence initial={false}>
                    {messages.map((msg) => (
                        <motion.div
                            key={msg.id}
                            initial={{ opacity: 0, scale: 0.95, y: 8 }}
                            animate={{ opacity: 1, scale: 1, y: 0 }}
                            transition={{ duration: 0.15 }}
                            className={cn(
                                "flex flex-col max-w-[82%]",
                                msg.isMe ? "ml-auto items-end" : "items-start"
                            )}
                        >
                            {/* Name + role */}
                            <div className="flex items-center gap-1.5 mb-1 px-1">
                                {!msg.isMe && (
                                    <span className={cn(
                                        "text-[8px] font-black uppercase tracking-widest px-1.5 py-0.5 rounded-md",
                                        msg.role === 'Driver'
                                            ? "bg-emerald-500/10 text-emerald-500"
                                            : "bg-primary/10 text-primary"
                                    )}>
                                        {msg.role}
                                    </span>
                                )}
                                <span className={cn(
                                    "text-[9px] font-black uppercase tracking-wide",
                                    msg.isMe ? "text-primary" : "text-muted-foreground"
                                )}>
                                    {msg.isMe ? 'You' : msg.user}
                                </span>
                            </div>

                            {/* Bubble */}
                            <div className={cn(
                                "px-4 py-3 rounded-3xl text-sm font-semibold leading-relaxed max-w-full break-words",
                                msg.pending && "opacity-60",
                                msg.isMe
                                    ? "bg-primary text-primary-foreground rounded-tr-none"
                                    : bubbleStyle(msg.role)
                            )}>
                                {msg.text}
                            </div>

                            {/* Time + pending */}
                            <div className="flex items-center gap-1 mt-1 px-1">
                                <span className="text-[7px] font-black text-muted-foreground uppercase">
                                    {msg.time}
                                </span>
                                {msg.pending && (
                                    <Loader2 size={8} className="text-muted-foreground animate-spin" />
                                )}
                            </div>
                        </motion.div>
                    ))}
                </AnimatePresence>
            </div>

            {/* ── Input ─────────────────────────────────────────────── */}
            <div className="p-4 pb-8 bg-card border-t border-border">
                <form
                    onSubmit={handleSend}
                    className="flex items-center gap-3 bg-muted/50 p-2 rounded-[2rem] border border-border focus-within:border-primary transition-all"
                >
                    <div className="w-9 h-9 rounded-full bg-muted flex items-center justify-center text-muted-foreground shrink-0">
                        <Hash size={16} />
                    </div>
                    <input
                        ref={inputRef}
                        type="text"
                        value={message}
                        onChange={(e) => setMessage(e.target.value)}
                        placeholder={chatInfo?.routeCode
                            ? `Message Route ${chatInfo.routeCode}...`
                            : 'Type a message...'}
                        className="flex-1 bg-transparent border-none outline-none text-sm font-semibold py-2 placeholder:text-muted-foreground/40"
                    />
                    <button
                        type="submit"
                        disabled={!message.trim() || isSending}
                        className="w-9 h-9 rounded-full bg-primary text-white flex items-center justify-center shadow-lg shadow-primary/20 disabled:grayscale disabled:opacity-50 active:scale-95 transition-all shrink-0"
                    >
                        {isSending
                            ? <Loader2 size={16} className="animate-spin" />
                            : <Send size={16} />
                        }
                    </button>
                </form>
            </div>
        </div>
    );
};

export default RouteChatScreen;