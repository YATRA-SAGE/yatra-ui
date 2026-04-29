import React, { lazy, Suspense } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import MobileLayout from '../components/MobileLayout';

// Standard imports for critical path
import SplashScreen from '../pages/SplashScreen';
import OnboardingScreen from '../pages/OnboardingScreen';
import LoginScreen from '../pages/LoginScreen';
import OTPScreen from '../pages/OTPScreen';
import HomeScreen from '../pages/HomeScreen';
import RegisterScreen from '../pages/RegisterScreen';

// const SplashScreen = lazy(() => import('../pages/SplashScreen'));
// const OnboardingScreen = lazy(() => import('../pages/OnboardingScreen'));
// const LoginScreen = lazy(() => import('../pages/LoginScreen'));
// const OTPScreen = lazy(() => import('../pages/OTPScreen'));
// const HomeScreen = lazy(() => import('../pages/HomeScreen'));
const SearchResultsScreen = lazy(() => import('../pages/SearchResultsScreen'));
const RouteDetailsScreen = lazy(() => import('../pages/RouteDetailsScreen'));
const LiveTrackingScreen = lazy(() => import('../pages/LiveTrackingScreen'));
const TimetableScreen = lazy(() => import('../pages/TimetableScreen'));
const FavoritesScreen = lazy(() => import('../pages/FavoritesScreen'));
const NotificationsScreen = lazy(() => import('../pages/NotificationsScreen'));
const ProfileScreen = lazy(() => import('../pages/ProfileScreen'));
// ✅ Add these 3 lazy imports
const BusesScreen = lazy(() => import('../pages/BusesScreen'));
const RoutesScreen = lazy(() => import('../pages/RoutesScreen'));
const StopsScreen = lazy(() => import('../pages/StopsScreen'));


// Profile Subpages
const TravelHistoryScreen = lazy(() => import('../pages/TravelHistoryScreen'));
const PaymentMethodsScreen = lazy(() => import('../pages/PaymentMethodsScreen'));
const PrivacySafetyScreen = lazy(() => import('../pages/PrivacySafetyScreen'));
const HelpSupportScreen = lazy(() => import('../pages/HelpSupportScreen'));

// Novel Features
const RouteChatScreen = lazy(() => import('../pages/RouteChatScreen'));
const SearchHistoryScreen = lazy(() => import('../pages/SearchHistoryScreen'));
const FavoriteStopsScreen = lazy(() => import('../pages/FavoriteStopsScreen'));
const SettingsScreen = lazy(() => import('../pages/SettingsScreen'));

const UserRoutes = () => {
    return (
        <Suspense fallback={<div className="h-screen w-screen flex items-center justify-center bg-background">Loading...</div>}>
            <MobileLayout>
                <Routes>
                    <Route path="/" element={<SplashScreen />} />
                    <Route path="/onboarding" element={<OnboardingScreen />} />
                    <Route path="/login" element={<LoginScreen />} />
                    <Route path="/register" element={<RegisterScreen />} />
                    <Route path="/otp" element={<OTPScreen />} />

                    {/* Core App Routes */}
                    <Route path="/home" element={<HomeScreen />} />
                    <Route path="/search" element={<SearchResultsScreen />} />
                    <Route path="/route/:id" element={<RouteDetailsScreen />} />
                    <Route path="/track/:id" element={<LiveTrackingScreen />} />
                    <Route path="/chat/:routeId" element={<RouteChatScreen />} />

                        <Route path="/buses" element={<BusesScreen />} />
                        <Route path="/routes" element={<RoutesScreen />} />
                        <Route path="/stops" element={<StopsScreen />} />

                        {/* Tab Based Routes */}
                        <Route path="/timetable" element={<TimetableScreen />} />
                        <Route path="/favorites" element={<FavoritesScreen />} />
                        <Route path="/notifications" element={<NotificationsScreen />} />
                        <Route path="/profile" element={<ProfileScreen />} />
                        <Route path="/profile/history" element={<TravelHistoryScreen />} />
                        <Route path="/profile/payment" element={<PaymentMethodsScreen />} />
                        <Route path="/profile/privacy" element={<PrivacySafetyScreen />} />
                        <Route path="/profile/help" element={<HelpSupportScreen />} />
                        <Route path="/profile/search-history" element={<SearchHistoryScreen />} />
                        <Route path="/profile/favorite-stops" element={<FavoriteStopsScreen />} />
                        <Route path="/settings" element={<SettingsScreen />} />

                        {/* Fallback */}
                        <Route path="*" element={<Navigate to="/home" replace />} />
                    </Routes>
            </MobileLayout>
        </Suspense>
    );
};

export default UserRoutes;
