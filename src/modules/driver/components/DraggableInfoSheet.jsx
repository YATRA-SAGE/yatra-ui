import React, { useRef, useState } from 'react';
import { motion } from 'framer-motion';

const SHEET_STATES = {
    collapsed: 'calc(100% - 180px)',
    half:      'calc(100% - 420px)',
    full:      '80px',
};

const DraggableInfoSheet = ({ children }) => {
    const [sheetState, setSheetState] = useState('half');
    const dragStartY  = useRef(null);
    const sheetRef    = useRef(null);

    const handleDragStart = (e) => {
        dragStartY.current = e.touches ? e.touches[0].clientY : e.clientY;
    };

    const handleDragEnd = (e) => {
        if (dragStartY.current === null) return;
        const endY = e.changedTouches ? e.changedTouches[0].clientY : e.clientY;
        const diff = endY - dragStartY.current;

        if (diff < -60) {
            setSheetState(prev =>
                prev === 'collapsed' ? 'half' :
                prev === 'half'      ? 'full' : 'full'
            );
        } else if (diff > 60) {
            setSheetState(prev =>
                prev === 'full' ? 'half' :
                prev === 'half' ? 'collapsed' : 'collapsed'
            );
        }
        dragStartY.current = null;
    };

    return (
        <motion.div
            ref={sheetRef}
            animate={{ top: SHEET_STATES[sheetState] }}
            transition={{ type: 'spring', damping: 30, stiffness: 300 }}
            className="absolute left-0 right-0 bottom-0 bg-background rounded-t-[2.5rem] shadow-2xl border-t border-border z-30 flex flex-col"
            style={{ top: SHEET_STATES[sheetState] }}
        >
            {/* ── Drag handle ──────────────────────────────────────────── */}
            <div
                className="flex-shrink-0 pt-4 pb-3 px-6 cursor-grab active:cursor-grabbing touch-none select-none"
                onMouseDown={handleDragStart}
                onMouseUp={handleDragEnd}
                onTouchStart={handleDragStart}
                onTouchEnd={handleDragEnd}
            >
                <div className="w-10 h-1 bg-border rounded-full mx-auto mb-3" />
                <div className="flex justify-center gap-1.5">
                    {['collapsed', 'half', 'full'].map(s => (
                        <div
                            key={s}
                            className={`rounded-full transition-all duration-300 ${
                                sheetState === s
                                    ? 'w-4 h-1.5 bg-driver-primary'
                                    : 'w-1.5 h-1.5 bg-border'
                            }`}
                        />
                    ))}
                </div>
            </div>

            {/* ── Scrollable content ───────────────────────────────────── */}
            <div
                className="flex-1 overflow-y-auto px-6 pb-32 overscroll-contain"
                style={{ WebkitOverflowScrolling: 'touch' }}
            >
                {children}
            </div>
        </motion.div>
    );
};

export default DraggableInfoSheet;