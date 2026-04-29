import React from 'react';
import { useLocation } from 'react-router-dom';
import BottomNavigation from './BottomNavigation';

const MobileLayout = ({ children }) => {
    const location = useLocation();
    const fullscreenRoutes = ['/', '/onboarding', '/login', '/otp'];
    const isFullscreen = fullscreenRoutes.includes(location.pathname);

    return (
        <div className="h-screen w-screen overflow-hidden bg-muted/30">
            <div className="h-full bg-background flex flex-col relative max-w-md mx-auto shadow-2xl">
                <main className={`flex-1 overflow-y-auto no-scrollbar ${!isFullscreen ? 'pb-24' : ''}`}>
                    {children}
                </main>
                {!isFullscreen && <BottomNavigation />}
            </div>
        </div>
    );
};

export default MobileLayout;
