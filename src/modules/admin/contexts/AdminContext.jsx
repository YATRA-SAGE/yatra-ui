import React, { createContext, useContext, useState, useEffect } from 'react';
import { authApi } from '../../../lib/api';

const AdminContext = createContext();

export const AdminProvider = ({ children }) => {
    // Lazy initialization for better persistence handling
    const [admin, setAdmin] = useState(() => {
        try {
            const stored = localStorage.getItem('yatra_admin');
            return stored ? JSON.parse(stored) : null;
        } catch (e) {
            console.error('Failed to parse admin data from localStorage', e);
            localStorage.removeItem('yatra_admin');
            return null;
        }
    });

    // Derived state for authentication based on admin presence
    const [isAuthenticated, setIsAuthenticated] = useState(() => {
        return !!localStorage.getItem('yatra_admin');
    });

    const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);

    const login = async (email, password) => {
        try {
            const response = await authApi.login({ email, password });
            const { token, user } = response.data;

            if (user.isAdmin) {
                setAdmin(user);
                setIsAuthenticated(true);
                localStorage.setItem('yatra_admin', JSON.stringify(user));
                localStorage.setItem('yatra_token', token);
                return true;
            } else {
                throw new Error('Access denied. Administrator privileges required.');
            }
        } catch (err) {
            console.error('Admin login failed', err);
            return false;
        }
    };

    const logout = () => {
        setAdmin(null);
        setIsAuthenticated(false);
        localStorage.removeItem('yatra_admin');
        localStorage.removeItem('yatra_token');
    };

    const toggleSidebar = () => {
        setIsSidebarCollapsed(!isSidebarCollapsed);
    };

    return (
        <AdminContext.Provider value={{
            admin,
            isAuthenticated,
            isSidebarCollapsed,
            login,
            logout,
            toggleSidebar
        }}>
            {children}
        </AdminContext.Provider>
    );
};

export { AdminContext };
