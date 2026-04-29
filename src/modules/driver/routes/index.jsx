import React, { lazy, Suspense } from 'react';
import { Routes, Route, Navigate, Outlet } from 'react-router-dom';
import { DriverProvider, useDriver } from '../contexts/DriverContext';

// ── Critical path — not lazy ──────────────────────────────────────────────
import SplashScreen    from '../pages/SplashScreen';
import LoginScreen     from '../pages/LoginScreen';
import OTPScreen       from '../pages/OTPScreen';        // ✅ ADD
import DashboardScreen from '../pages/DashboardScreen';
import DriverLayout    from '../components/DriverLayout';

// ── Lazy — non-critical screens ───────────────────────────────────────────
const LiveTrackingScreen    = lazy(() => import('../pages/LiveTrackingScreen'));
const StatusUpdateScreen    = lazy(() => import('../pages/StatusUpdateScreen'));
const NotificationsScreen   = lazy(() => import('../pages/NotificationsScreen'));
const ProfileScreen         = lazy(() => import('../pages/ProfileScreen'));
const SecurityScreen        = lazy(() => import('../pages/SecurityScreen'));
const DutyPreferencesScreen = lazy(() => import('../pages/DutyPreferencesScreen'));
const SupportScreen         = lazy(() => import('../pages/SupportScreen'));
const EditProfileScreen     = lazy(() => import('../pages/EditProfileScreen'));
const RouteScreen           = lazy(() => import('../pages/RouteScreen'));  // ✅ ADD

// ── Loading fallback ──────────────────────────────────────────────────────
const Spinner = () => (
    <div className="min-h-screen w-full flex items-center justify-center bg-background">
        <div className="w-8 h-8 border-[3px] border-driver-primary border-t-transparent rounded-full animate-spin" />
    </div>
);

// ── Auth guard ────────────────────────────────────────────────────────────
const ProtectedRoutes = () => {
    const { isAuthenticated } = useDriver();
    return isAuthenticated
        ? <DriverLayout><Outlet /></DriverLayout>
        : <Navigate to="/driver/login" replace />;
};

// ── Public guard ──────────────────────────────────────────────────────────
const PublicRoutes = () => {
    const { isAuthenticated } = useDriver();
    return isAuthenticated
        ? <Navigate to="/driver/dashboard" replace />
        : <Outlet />;
};

// ─────────────────────────────────────────────────────────────────────────
const DriverRoutes = () => {
    return (
        <DriverProvider>
            <Suspense fallback={<Spinner />}>
                <Routes>

                    {/* ── Splash ─────────────────────────────────────── */}
                    <Route path="/" element={<SplashScreen />} />

                    {/* ── Public routes ──────────────────────────────── */}
                    <Route element={<PublicRoutes />}>
                        <Route path="/login" element={<LoginScreen />} />
                        <Route path="/otp"   element={<OTPScreen />} />  {/* ✅ ADD */}
                    </Route>

                    {/* ── Protected routes ───────────────────────────── */}
                    <Route element={<ProtectedRoutes />}>
                        <Route path="/dashboard"           element={<DashboardScreen />} />
                        <Route path="/tracking"            element={<LiveTrackingScreen />} />
                        <Route path="/status"              element={<StatusUpdateScreen />} />
                        <Route path="/notifications"       element={<NotificationsScreen />} />
                        <Route path="/profile"             element={<ProfileScreen />} />
                        <Route path="/profile/edit"        element={<EditProfileScreen />} />
                        <Route path="/profile/security"    element={<SecurityScreen />} />
                        <Route path="/profile/preferences" element={<DutyPreferencesScreen />} />
                        <Route path="/profile/support"     element={<SupportScreen />} />
                        <Route path="/route"               element={<RouteScreen />} />  {/* ✅ ADD */}
                    </Route>

                    {/* ── Fallback ────────────────────────────────────── */}
                    <Route path="*" element={<Navigate to="/driver/" replace />} />

                </Routes>
            </Suspense>
        </DriverProvider>
    );
};

export default DriverRoutes;