import React from 'react';
import { useLocation } from 'react-router-dom';

const DriverLayout = ({ children }) => {
    const location = useLocation();
    const fullscreenRoutes = ['/driver/', '/driver/login', '/driver/otp'];
    const isFullscreen = fullscreenRoutes.includes(location.pathname) || location.pathname === '/driver';

    return (
        <div className="h-screen w-screen overflow-hidden bg-slate-900/5">
            <div className="h-full bg-background flex flex-col relative max-w-md mx-auto shadow-2xl">
                <main className={`flex-1 overflow-y-auto no-scrollbar ${!isFullscreen ? 'pb-24' : ''}`}>
                    {children}
                </main>
            </div>
        </div>
    );
};

export default DriverLayout;
