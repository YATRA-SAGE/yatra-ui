import React, { createContext, useContext, useState, useCallback } from 'react';
import { driverAuthApi, driverApi, busApi, scheduleApi } from '../../../lib/api';

const DriverContext = createContext();

export const useDriver = () => {
    const ctx = useContext(DriverContext);
    if (!ctx) throw new Error('useDriver must be used within DriverProvider');
    return ctx;
};

export const DriverProvider = ({ children }) => {

    // ── State ─────────────────────────────────────────────────────────────
    const [driver, setDriver] = useState(() => {
        try { return JSON.parse(localStorage.getItem('yatra_driver_auth')) ?? null; }
        catch { return null; }
    });

    const [schedule, setSchedule] = useState(null); // Today's schedule

    // ── Persist helper ────────────────────────────────────────────────────
    const persist = (d) => {
        localStorage.setItem('yatra_driver_auth', JSON.stringify(d));
        setDriver(d);
    };

    // ─────────────────────────────────────────────────────────────────────
    // AUTH
    // ─────────────────────────────────────────────────────────────────────

    // Login with licenseId — called from LoginScreen
    const login = async (licenseId) => {
        const res = await driverAuthApi.login(licenseId);
        const { token, driver: d } = res.data;
        localStorage.setItem('yatra_token', token);
        persist(d);
        return d;
    };

    // ✅ FIX 1: Rehydrate — called by SplashScreen on app open
    // Silently re-fetches driver from backend using stored token
    // If token expired/invalid → clears session → redirects to login
    const rehydrate = useCallback(async () => {
        const token = localStorage.getItem('yatra_token');
        if (!token) return false;

        try {
            const res = await driverAuthApi.me();
            const d = res.data.driver; // Already flattened by driver-auth.js
            persist(d);
            return true;
        } catch {
            // Token invalid or expired — clear everything
            setDriver(null);
            localStorage.removeItem('yatra_driver_auth');
            localStorage.removeItem('yatra_token');
            return false;
        }
    }, []);

    // ✅ FIX 2: refreshDriver — re-fetch after profile/image update
    // Backend now returns already-flattened driver so no manual flattening needed
    const refreshDriver = useCallback(async () => {
        try {
            const res = await driverApi.getMe();
            persist(res.data.driver);
        } catch (err) {
            console.error('refreshDriver failed:', err.message);
        }
    }, []);

    // ✅ FIX 3: logout — calls backend to mark Off-Duty in DB
    const logout = async () => {
        try {
            await driverAuthApi.logout(); // PATCH dutyStatus → Off-Duty in DB
        } catch {
            // Silently fail — still clear local session
        } finally {
            setDriver(null);
            setSchedule(null);
            localStorage.removeItem('yatra_driver_auth');
            localStorage.removeItem('yatra_token');
        }
    };

    // ─────────────────────────────────────────────────────────────────────
    // SCHEDULE — fetched once on dashboard load
    // ─────────────────────────────────────────────────────────────────────

    // ✅ FIX 4: fetch today's schedule into context
    // DashboardScreen calls this — avoids prop drilling
    const fetchSchedule = useCallback(async () => {
        if (!driver?.id) return null;
        try {
            const res = await scheduleApi.getMy();
            setSchedule(res.data.schedule);
            return res.data.schedule;
        } catch {
            setSchedule(null);
            return null;
        }
    }, [driver?.id]);

    // ─────────────────────────────────────────────────────────────────────
    // TRIP CONTROLS
    // ─────────────────────────────────────────────────────────────────────

    const startTrip = async () => {
        if (!driver?.busID) return;
        await busApi.setTripStatus(driver.busID, 'Started');
        // Optimistically update context — DashboardScreen re-fetches bus for full data
        setDriver(d => ({ ...d, tripStatus: 'Started', busStatus: 'Active' }));
        // Sync schedule status too
        if (schedule?._id) {
            try { await scheduleApi.updateStatus(schedule._id, 'Running'); }
            catch { /* non-blocking */ }
        }
    };

    const pauseTrip = async () => {
        if (!driver?.busID) return;
        await busApi.setTripStatus(driver.busID, 'Paused');
        setDriver(d => ({ ...d, tripStatus: 'Paused' }));
    };

    const endTrip = async () => {
        if (!driver?.busID) return;
        await busApi.setTripStatus(driver.busID, 'Ended');
        setDriver(d => ({ ...d, tripStatus: 'Ended', busStatus: 'Inactive' }));
        // Sync schedule status to Completed
        if (schedule?._id) {
            try { await scheduleApi.updateStatus(schedule._id, 'Completed'); }
            catch { /* non-blocking */ }
        }
    };

    // ─────────────────────────────────────────────────────────────────────
    // BUS STATUS  (On Time / Delayed / Breakdown / Off Duty)
    // Called from StatusUpdateScreen
    // ─────────────────────────────────────────────────────────────────────

    const updateStatus = async (status) => {
        if (!driver?.busID) return;
        await busApi.setStatus(driver.busID, status);
        setDriver(d => ({ ...d, busStatus: status }));
    };
    // ✅ Called from OTPScreen after verifyOtp succeeds
    // OTPScreen already has token + driver from API — just sync into context
    const loginWithData = (token, d) => {
        localStorage.setItem('yatra_token', token);
        persist(d); // sets localStorage + setDriver → isAuthenticated becomes true
    };

    // ─────────────────────────────────────────────────────────────────────
    // CONTEXT VALUE
    // ─────────────────────────────────────────────────────────────────────

    return (
        <DriverContext.Provider value={{
            // State
            driver,
            schedule,
            isAuthenticated: !!driver,

            // Auth
            login,
            loginWithData,   // ✅ ADD THIS
            logout,
            rehydrate,
            refreshDriver,

            // Schedule
            fetchSchedule,

            // Trip controls
            startTrip,
            pauseTrip,
            endTrip,

            // Bus status
            updateStatus,
        }}>
            {children}
        </DriverContext.Provider>
    );
};