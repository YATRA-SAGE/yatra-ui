import { useState, useEffect } from 'react';
import { authApi } from '../lib/api';

export const useAuth = () => {
    const [user, setUser] = useState(() => {
        const savedUser = localStorage.getItem('yatra_user');
        if (!savedUser || savedUser === 'undefined') return null;
        try {
            return JSON.parse(savedUser);
        } catch (e) {
            console.error('User persistence corrupted:', e);
            return null;
        }
    });
    const [token, setToken] = useState(localStorage.getItem('yatra_token'));
    const [isLoading, setIsLoading] = useState(true);

    useEffect(() => {
        const validateToken = async () => {
            if (token && token !== 'null') {
                try {
                    const response = await authApi.getProfile();
                    const userData = response.data.user || response.data;
                    setUser(userData);
                    localStorage.setItem('yatra_user', JSON.stringify(userData));
                } catch (err) {
                    console.error('Session validation failed', err);
                    logout();
                }
            }
            setIsLoading(false);
        };

        validateToken();
    }, [token]);

    const login = (newToken, newUser) => {
        setToken(newToken);
        setUser(newUser);
        localStorage.setItem('yatra_token', newToken);
        localStorage.setItem('yatra_user', JSON.stringify(newUser));
    };

    const logout = () => {
        setToken(null);
        setUser(null);
        localStorage.removeItem('yatra_token');
        localStorage.removeItem('yatra_user');
        localStorage.removeItem('yatra_admin'); // Clear admin persistence too
        localStorage.removeItem('yatra_driver_auth'); // Clear driver persistence
    };

    return {
        user,
        token,
        isAuthenticated: !!token,
        isAdmin: user?.isAdmin || false,
        isLoading,
        login,
        logout
    };
};
