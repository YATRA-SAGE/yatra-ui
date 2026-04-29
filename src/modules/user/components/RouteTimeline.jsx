import React from 'react';
import { motion } from 'framer-motion';
import { CheckCircle2, MapPin, Navigation } from 'lucide-react';
import { cn } from '../lib/utils';

const RouteTimeline = ({ stops }) => {
    return (
        <div className="space-y-0">
            {stops.map((stop, i) => {
                const isFirst = i === 0;
                const isLast  = i === stops.length - 1;

                return (
                    <motion.div
                        key={i}
                        initial={{ opacity: 0, x: -10 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: i * 0.04 }}
                        className="flex gap-4 relative"
                    >
                        {/* ── Dot + Line ── */}
                        <div className="flex flex-col items-center shrink-0">
                            <div className={cn(
                                "w-5 h-5 rounded-full border-2 flex items-center justify-center z-10 transition-all",
                                stop.completed
                                    ? "bg-primary border-primary"
                                    : stop.current
                                    ? "bg-primary border-primary scale-125 shadow-lg shadow-primary/30"
                                    : isFirst
                                    ? "bg-primary/20 border-primary"
                                    : isLast
                                    ? "bg-emerald-500/20 border-emerald-500"
                                    : "bg-background border-border"
                            )}>
                                {stop.completed ? (
                                    <CheckCircle2 size={11} className="text-primary-foreground" />
                                ) : stop.current ? (
                                    <div className="w-2 h-2 rounded-full bg-primary-foreground animate-pulse" />
                                ) : isFirst ? (
                                    <Navigation size={10} className="text-primary" />
                                ) : isLast ? (
                                    <MapPin size={10} className="text-emerald-500" />
                                ) : (
                                    <div className="w-1.5 h-1.5 rounded-full bg-border" />
                                )}
                            </div>

                            {/* Connecting line */}
                            {!isLast && (
                                <div className={cn(
                                    "w-0.5 flex-1 min-h-[2rem] my-1",
                                    stop.completed ? "bg-primary" : "bg-border"
                                )} />
                            )}
                        </div>

                        {/* ── Stop Content ── */}
                        <div className={cn(
                            "flex-1 pb-6 min-w-0",
                            isLast && "pb-1"
                        )}>
                            <div className="flex items-start justify-between gap-2">

                                {/* Left — name + meta */}
                                <div className="min-w-0 flex-1">
                                    <h4 className={cn(
                                        "text-sm font-bold tracking-tight leading-tight",
                                        stop.completed
                                            ? "text-muted-foreground/50 line-through"
                                            : stop.current
                                            ? "text-primary"
                                            : isLast
                                            ? "text-emerald-500"
                                            : "text-foreground"
                                    )}>
                                        {stop.name}
                                    </h4>

                                    {/* Code + Sector */}
                                    <div className="flex items-center gap-2 mt-0.5 flex-wrap">
                                        {stop.code && (
                                            <span className="text-[9px] font-mono font-bold text-muted-foreground">
                                                {stop.code}
                                            </span>
                                        )}
                                        {stop.sector && (
                                            <>
                                                <span className="text-[9px] text-muted-foreground/40">·</span>
                                                <span className="text-[9px] font-semibold text-muted-foreground uppercase tracking-wide">
                                                    {stop.sector}
                                                </span>
                                            </>
                                        )}
                                    </div>

                                    {/* Distance from start */}
                                    {stop.distanceFromStart != null && stop.distanceFromStart > 0 && (
                                        <p className="text-[9px] text-muted-foreground/60 font-semibold mt-0.5">
                                            {stop.distanceFromStart.toFixed(1)} km from start
                                        </p>
                                    )}
                                </div>

                                {/* Right — ETA + "Bus here" badge */}
                                <div className="flex flex-col items-end gap-1 shrink-0">
                                    {stop.eta && (
                                        <span className={cn(
                                            "text-[10px] font-black font-mono tabular-nums px-2.5 py-1 rounded-full",
                                            stop.completed
                                                ? "bg-muted text-muted-foreground/50"
                                                : stop.current
                                                ? "bg-primary text-primary-foreground"
                                                : isFirst
                                                ? "bg-primary/10 text-primary"
                                                : isLast
                                                ? "bg-emerald-500/10 text-emerald-500"
                                                : "bg-muted text-muted-foreground"
                                        )}>
                                            {stop.eta}
                                        </span>
                                    )}

                                    {stop.current && (
                                        <span className="px-2 py-0.5 bg-primary/10 text-primary text-[8px] font-black uppercase tracking-widest rounded-md border border-primary/20 animate-pulse">
                                            Bus here
                                        </span>
                                    )}

                                    {isFirst && !stop.current && (
                                        <span className="text-[8px] font-black uppercase tracking-widest text-primary/60">
                                            Start
                                        </span>
                                    )}
                                    {isLast && !stop.current && (
                                        <span className="text-[8px] font-black uppercase tracking-widest text-emerald-500/70">
                                            Destination
                                        </span>
                                    )}
                                </div>
                            </div>
                        </div>
                    </motion.div>
                );
            })}
        </div>
    );
};

export default RouteTimeline;